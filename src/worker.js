const JSON_HEADERS = { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" };
const MICRO = 1_000_000;
const MAX_INIT_AGE_SECONDS = 86_400;

function json(data, status = 200, headers = {}) {
  return new Response(JSON.stringify(data), { status, headers: { ...JSON_HEADERS, ...headers } });
}
function fail(message, status = 400, code = "bad_request") {
  return json({ ok: false, error: { code, message } }, status);
}
function randomHex(bytes = 12) {
  const data = new Uint8Array(bytes);
  crypto.getRandomValues(data);
  return [...data].map((v) => v.toString(16).padStart(2, "0")).join("");
}
function randomInt(max) { const value=new Uint32Array(1); crypto.getRandomValues(value); return value[0] % max; }
function safeEqual(a, b) {
  if (typeof a !== "string" || typeof b !== "string" || a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}
async function hmac(keyBytes, message) {
  const key = await crypto.subtle.importKey("raw", keyBytes, { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return new Uint8Array(await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(message)));
}
function hex(bytes) {
  return [...bytes].map((v) => v.toString(16).padStart(2, "0")).join("");
}
async function validateTelegramInitData(raw, botToken) {
  if (!raw || !botToken) throw new Error("Telegram authentication is not configured.");
  const params = new URLSearchParams(raw);
  const hash = params.get("hash");
  const authDate = Number(params.get("auth_date"));
  if (!hash || !Number.isFinite(authDate)) throw new Error("Invalid Telegram launch data.");
  const now = Math.floor(Date.now() / 1000);
  if (authDate > now + 60 || now - authDate > MAX_INIT_AGE_SECONDS) throw new Error("Telegram launch data has expired. Reopen the app.");
  const dataCheck = [...params.entries()]
    .filter(([key]) => key !== "hash")
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([key, value]) => `${key}=${value}`)
    .join("\n");
  const secretKey = await hmac(new TextEncoder().encode("WebAppData"), botToken);
  const expected = hex(await hmac(secretKey, dataCheck));
  if (!safeEqual(expected, hash.toLowerCase())) throw new Error("Telegram launch verification failed.");
  const userRaw = params.get("user");
  if (!userRaw) throw new Error("Telegram user information is missing.");
  const user = JSON.parse(userRaw);
  if (!user?.id) throw new Error("Telegram user ID is missing.");
  return { user, startParam: params.get("start_param") || "" };
}
function lagosDate() {
  const parts = new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Lagos", year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(new Date());
  const values = Object.fromEntries(parts.map((p) => [p.type, p.value]));
  return `${values.year}-${values.month}-${values.day}`;
}
function yesterday(date) {
  const d = new Date(`${date}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() - 1);
  return d.toISOString().slice(0, 10);
}
async function authenticate(request, env) {
  const header = request.headers.get("authorization") || "";
  const raw = header.startsWith("tma ") ? header.slice(4) : "";
  if (!raw) throw Object.assign(new Error("Open BOX EARN inside Telegram to continue."), { status: 401, code: "telegram_auth_required" });
  try {
    const verified = await validateTelegramInitData(raw, env.TELEGRAM_BOT_TOKEN);
    return verified;
  } catch (error) {
    throw Object.assign(error, { status: env.TELEGRAM_BOT_TOKEN ? 401 : 503, code: env.TELEGRAM_BOT_TOKEN ? "telegram_auth_failed" : "telegram_not_configured" });
  }
}
async function getUser(db, telegramId) {
  return db.prepare("SELECT u.telegram_id, u.username, u.first_name, u.last_name, u.photo_url, u.referral_code, u.balance_micro, u.balance_bex, u.balance_gram_micro, u.referral_gram_started_at, u.boxes, u.checkin_cycle, u.checkin_day, u.checkin_progress_day, u.last_checkin_date, u.created_at, (SELECT first_name FROM users inviter WHERE inviter.telegram_id=u.referred_by) AS inviter_first_name FROM users u WHERE u.telegram_id = ?").bind(String(telegramId)).first();
}
function presentUser(user) {
  if (!user) return null;
  return {
    id: user.telegram_id, username: user.username, firstName: user.first_name, lastName: user.last_name, inviterFirstName: user.inviter_first_name || "",
    photoUrl: user.photo_url, referralCode: user.referral_code,
    referralLink: `https://t.me/boxearnbot?start=ref_${user.telegram_id}`,
    balanceUsdt: (user.balance_micro / MICRO).toFixed(6), balanceMicro: user.balance_micro,
    balanceBex: user.balance_bex || 0,
    balanceGram: ((user.balance_gram_micro || 0) / MICRO).toFixed(6),
    balanceGramMicro: user.balance_gram_micro || 0,
    boxes: user.boxes, checkinCycle: user.checkin_cycle, checkinDay: user.checkin_progress_day || 0, checkinProgressDay: user.checkin_progress_day || 0, lastCheckinDate: user.last_checkin_date
  };
}
async function authUser(request, env) {
  const verified = await authenticate(request, env);
  const user = await getUser(env.DB, verified.user.id);
  if (!user) throw Object.assign(new Error("Account not found. Please reopen the Mini App."), { status: 401, code: "account_not_found" });
  return { ...verified, account: user };
}
async function getAirdropChannelStatus(env, telegramId) {
  const channelId = env.AIRDROP_CHANNEL_ID || "@boxearnofficial";
  const channelUrl = env.AIRDROP_CHANNEL_URL || "https://t.me/boxearnofficial";
  let channelJoined = false;
  let channelCheckError = "";
  let channelCheckCode = "";
  if (!env.TELEGRAM_BOT_TOKEN) {
    channelCheckError = "The Telegram bot token is not configured on the Worker.";
    channelCheckCode = "telegram_not_configured";
  } else {
    try {
      const response = await fetch("https://api.telegram.org/bot" + env.TELEGRAM_BOT_TOKEN + "/getChatMember", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ chat_id: channelId, user_id: String(telegramId) })
      });
      const data = await response.json();
      if (!response.ok || !data?.ok) {
        channelCheckError = data?.description || "Telegram could not verify channel membership.";
        channelCheckCode = String(data?.error_code || response.status || "telegram_api_error");
      } else {
        const member = data.result;
        channelJoined = ["member", "administrator", "creator"].includes(member?.status) || (member?.status === "restricted" && member?.is_member === true);
      }
    } catch (error) {
      channelCheckError = error?.message || "Could not reach Telegram to verify channel membership.";
      channelCheckCode = "telegram_network_error";
    }
  }
  return { channelJoined, channelConfigured: Boolean(channelId && channelUrl), channelUrl, channelCheckError, channelCheckCode };
}

async function readJson(request) {
  try { return await request.json(); } catch { throw Object.assign(new Error("Request body must be valid JSON."), { status: 400 }); }
}
async function qualifyReferral(db, inviteeId) {
  const activity=await db.prepare("SELECT COALESCE((SELECT COUNT(*) FROM task_submissions WHERE telegram_id=? AND status='approved'),0)+COALESCE(verified_ad_views,0) AS total FROM users WHERE telegram_id=?").bind(inviteeId,inviteeId).first();
  if((activity?.total||0)<2)return {qualified:false,gramAwardedMicro:0};
  const qualified=await db.prepare("UPDATE referrals SET status='qualified',rewarded_at=strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE invitee_id=? AND status='pending'").bind(inviteeId).run();
  if(!qualified.meta?.changes)return {qualified:false,gramAwardedMicro:0};
  const referral=await db.prepare("SELECT inviter_id FROM referrals WHERE invitee_id=?").bind(inviteeId).first();
  if(!referral?.inviter_id)return {qualified:true,gramAwardedMicro:0};
  const inviterId=referral.inviter_id;
  const totalRow=await db.prepare("SELECT COUNT(*) AS total FROM referrals WHERE inviter_id=? AND status='qualified'").bind(inviterId).first();
  const total=totalRow?.total||0;
  await activateGrowthPartner(db,inviterId,total);
  let awarded=0;
  const milestoneRewards={200:20000000,500:50000000,1000:100000000,5000:500000000,10000:1000000000};
  for(const [milestoneText,amount] of Object.entries(milestoneRewards)){
    const milestone=Number(milestoneText);
    if(total<milestone)continue;
    const bonus=await db.batch([
      db.prepare("INSERT OR IGNORE INTO referral_milestone_rewards (inviter_id,milestone,reward_gram_micro) SELECT ?,?,? WHERE EXISTS (SELECT 1 FROM gram_campaign_budget WHERE campaign_key='referral_marketing' AND spent_micro+?<=budget_micro)").bind(inviterId,milestone,amount,amount),
      db.prepare("UPDATE gram_campaign_budget SET spent_micro=spent_micro+?,updated_at=strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE campaign_key='referral_marketing' AND changes()=1").bind(amount),
      db.prepare("UPDATE users SET balance_gram_micro=balance_gram_micro+? WHERE telegram_id=? AND changes()=1").bind(amount,inviterId),
      db.prepare("INSERT INTO ledger (id,telegram_id,event_type,amount_gram_micro,reference,metadata) SELECT ?,?,'referral_milestone',?,?,? WHERE changes()=1").bind(crypto.randomUUID(),inviterId,`referral-milestone:${milestone}`,amount,JSON.stringify({milestone}))
    ]);
    if(bonus[3]?.meta?.changes)awarded+=amount;
  }
  return {qualified:true,gramAwardedMicro:awarded,qualifiedReferrals:total};
}
async function activateGrowthPartner(db,inviterId,total) {
  if(total<5)return 0;
  await db.prepare("UPDATE users SET referral_gram_started_at=COALESCE(referral_gram_started_at,strftime('%Y-%m-%dT%H:%M:%fZ','now')) WHERE telegram_id=?").bind(inviterId).run();
  await db.prepare("INSERT INTO notifications (id,telegram_id,type,title,body,dedupe_key) VALUES (lower(hex(randomblob(16))),?,'growth_partner','Growth Partner unlocked!','You have 5 qualified FRENDS. You now earn 0.08 GRAM per qualified referral.','growth_partner') ON CONFLICT(telegram_id,dedupe_key) WHERE dedupe_key IS NOT NULL DO NOTHING").bind(inviterId).run();
  if(total>=10)await db.prepare("INSERT INTO notifications (id,telegram_id,type,title,body,dedupe_key) VALUES (lower(hex(randomblob(16))),?,'box_n_legend','BOX N LEGEND unlocked!','Congratulations! You have reached 10 qualified FRENDS. Your BOX N LEGEND access is now unlocked.','box_n_legend') ON CONFLICT(telegram_id,dedupe_key) WHERE dedupe_key IS NOT NULL DO NOTHING").bind(inviterId).run();
  const unpaid=await db.prepare("SELECT COUNT(*) AS total FROM referrals WHERE inviter_id=? AND status='qualified' AND gram_rewarded_at IS NULL").bind(inviterId).first();
  const rewardCount=unpaid?.total||0;
  if(!rewardCount)return 0;
  const amount=rewardCount*80000;
  const results=await db.batch([
    db.prepare("UPDATE gram_campaign_budget SET spent_micro=spent_micro+?,updated_at=strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE campaign_key='referral_marketing' AND spent_micro+?<=budget_micro").bind(amount,amount),
    db.prepare("UPDATE referrals SET gram_rewarded_at=strftime('%Y-%m-%dT%H:%M:%fZ','now'),gram_reward_micro=80000 WHERE inviter_id=? AND status='qualified' AND gram_rewarded_at IS NULL AND changes()>0").bind(inviterId),
    db.prepare("UPDATE users SET balance_gram_micro=balance_gram_micro+? WHERE telegram_id=? AND changes()>0").bind(amount,inviterId),
    db.prepare("INSERT INTO ledger (id,telegram_id,event_type,amount_gram_micro,reference,metadata) SELECT ?,?,'referral_gram',?,?,? WHERE changes()>0").bind(crypto.randomUUID(),inviterId,'referral-gram-batch:'+total,amount,JSON.stringify({qualifiedReferralsCredited:rewardCount,rateGram:0.08,activationThreshold:5}))
  ]);
  return results[3]?.meta?.changes?amount:0;
}
async function monetagPostback(request, env) {
  if (!env.MONETAG_POSTBACK_SECRET) return fail("Monetag postback secret is not configured.", 503, "monetag_not_configured");
  const params = new URL(request.url).searchParams;
  if (!safeEqual(params.get("secret") || "", env.MONETAG_POSTBACK_SECRET)) return fail("Invalid postback secret.", 403, "invalid_postback_secret");
  const eventType = params.get("event_type") || "";
  const rewardType = params.get("reward_event_type") || "";
  if (!["impression", "click"].includes(eventType) || rewardType !== "valued") return json({ ok: true, ignored: true });
  const ymid = params.get("ymid") || "";
  const telegramId = params.get("telegram_id") || "";
  const match = ymid.match(/^be_(\d+)_([a-f0-9]{16,64})$/);
  if (!match || !telegramId || match[1] !== telegramId) return fail("Invalid Monetag event identifiers.", 400, "invalid_event");
  const results = await env.DB.batch([
    env.DB.prepare(`INSERT OR IGNORE INTO ad_events (event_id, telegram_id, provider, verified_views)
      SELECT ?, ?, 'monetag', 1 WHERE EXISTS (
        SELECT 1 FROM ad_sessions WHERE ymid = ? AND telegram_id = ? AND expires_at > strftime('%Y-%m-%dT%H:%M:%fZ','now')
      ) AND (SELECT COUNT(*) FROM ad_events WHERE telegram_id=? AND date(created_at,'+1 hours')=date('now','+1 hours'))<3`).bind(ymid, telegramId, ymid, telegramId, telegramId),
    env.DB.prepare(`UPDATE users SET
      verified_ad_views = verified_ad_views + 1,
      balance_bex = balance_bex + 30,
      boxes = boxes + 1,
      updated_at = strftime('%Y-%m-%dT%H:%M:%fZ','now')
      WHERE telegram_id = ? AND changes() = 1`).bind(telegramId),
    env.DB.prepare(`INSERT OR IGNORE INTO ledger (id, telegram_id, event_type, amount_bex, boxes_delta, reference, metadata)
      SELECT ?, telegram_id, 'monetag_ads_reward', 30, 1, 'monetag:' || ?, ?
      FROM users WHERE telegram_id = ? AND changes() = 1`)
      .bind(crypto.randomUUID(), ymid, JSON.stringify({ provider: "rewarded_ad", rewardRule: "30_bex_plus_1_mystery_box_per_verified_ad" }), telegramId)
  ]);
  if (!results[0]?.meta?.changes) {
    const session = await env.DB.prepare("SELECT ymid FROM ad_sessions WHERE ymid = ? AND telegram_id = ?").bind(ymid, telegramId).first();
    if (!session) return fail("Unknown or expired ad session.", 403, "unknown_ad_session");
    const dailyCount=await env.DB.prepare("SELECT COUNT(*) AS total FROM ad_events WHERE telegram_id=? AND date(created_at,'+1 hours')=date('now','+1 hours')").bind(telegramId).first();
    if ((dailyCount?.total||0)>=3) return fail("You have reached the limit of 3 rewarded ads today.",429,"ad_daily_limit");
    return json({ ok: true, duplicate: true });
  }
  const referralQualification=await qualifyReferral(env.DB,telegramId);
  return json({ok:true,accepted:true,referralQualified:referralQualification.qualified});
}


async function answerTelegramInlineQuery(inlineQuery, env) {
  const queryId = inlineQuery?.id;
  const senderId = inlineQuery?.from?.id;
  if (!queryId || !senderId) return json({ ok: true, ignored: true });
  const sender = await env.DB.prepare("SELECT telegram_id, first_name FROM users WHERE telegram_id = ?").bind(String(senderId)).first();
  if (!sender) {
    const emptyResponse = await fetch("https://api.telegram.org/bot" + env.TELEGRAM_BOT_TOKEN + "/answerInlineQuery", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ inline_query_id: queryId, results: [], cache_time: 0, is_personal: true }) });
    const emptyResult = await emptyResponse.json();
    if (!emptyResponse.ok || !emptyResult?.ok) throw new Error(emptyResult?.description || "Telegram could not answer the inline invitation query.");
    return json({ ok: true, noAccount: true });
  }
  const firstName = String(inlineQuery.from?.first_name || sender.first_name || "Your friend").trim().split(/\s+/)[0].replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  const caption = "<b>🎁 " + firstName + " saved a gift for you! 💚</b>\n\nHey! Your friend invites you to join BOX EARN!\n\nEarn <b>BEX &amp; GRAM</b>, open mystery boxes and spin for exciting rewards. 🎰\n\n📸 <b>SNAPSHOT: 01 JAN 2027</b>\n\n💎 <b>TON LISTING: 20 JAN 2027</b>\n\n💎 <b>18,000 GRAM</b> up for grabs in our referral rewards campaign! 🏆\n\n🎁 Your gift is waiting. Tap below to open BOX EARN! 🚀";
  const animationUrl = "https://boxearnrobot.switchgisty.workers.dev/assets/boxearn/boxearn-welcome.gif";
  const resultItem = { type: "gif", id: "boxearn-gift-" + String(sender.telegram_id), gif_url: animationUrl, thumbnail_url: animationUrl, title: "A personalised BOX EARN gift", caption, parse_mode: "HTML", reply_markup: { inline_keyboard: [[{ text: "🎁 Open BOX EARN", url: "https://t.me/boxearnbot?start=ref_" + encodeURIComponent(String(sender.telegram_id)) }]] } };
  const response = await fetch("https://api.telegram.org/bot" + env.TELEGRAM_BOT_TOKEN + "/answerInlineQuery", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ inline_query_id: queryId, results: [resultItem], cache_time: 0, is_personal: true }) });
  const result = await response.json();
  if (!response.ok || !result?.ok) throw new Error(result?.description || "Telegram could not return the BOX EARN invitation.");
  return json({ ok: true, inlineResult: true });
}
async function telegramWebhook(request, env) {
  if (!env.DB) return fail("Database is not configured.", 503, "database_not_configured");
  if (!env.TELEGRAM_BOT_TOKEN) {
    return fail("Telegram bot token is not configured.", 503, "telegram_not_configured");
  }
  let update;
  try { update = await request.json(); }
  catch { return fail("Invalid Telegram update payload.", 400, "invalid_telegram_update"); }

  if (update?.inline_query) return answerTelegramInlineQuery(update.inline_query, env);

  const message = update?.message;
  const text = typeof message?.text === "string" ? message.text.trim() : "";
  const startMatch = text.match(/^\/start(?:@boxearnbot)?(?:\s+([A-Za-z0-9_-]{1,64}))?$/i);
  if (!startMatch || message?.chat?.type !== "private" || !message?.chat?.id || !Number.isSafeInteger(update?.update_id)) {
    return json({ ok: true, ignored: true });
  }

  const updateId = String(update.update_id);
  const claimed = await env.DB.prepare("INSERT OR IGNORE INTO telegram_webhook_updates (update_id) VALUES (?)").bind(updateId).run();
  if (!claimed.meta?.changes) return json({ ok: true, duplicate: true });

  try {
    const inviteeId = String(message.from?.id || message.chat.id);
    const rawStart = startMatch[1] || "";
    if (rawStart === "share_gift") {
      const shareMarkup = { inline_keyboard: [[{ text: "👥 Choose a friend", switch_inline_query_chosen_chat: { query: "gift", allow_user_chats: true, allow_group_chats: true } }]] };
      const shareResponse = await fetch("https://api.telegram.org/bot" + env.TELEGRAM_BOT_TOKEN + "/sendMessage", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ chat_id: message.chat.id, text: "🎁 <b>Share a BOX EARN gift!</b>\n\nChoose a friend or group. Telegram will prepare your personalised BOX EARN invitation with the welcome animation and your own referral button.\n\nTap below to select who receives it.", parse_mode: "HTML", reply_markup: shareMarkup, disable_web_page_preview: true }) });
      const shareResult = await shareResponse.json();
      if (!shareResponse.ok || !shareResult?.ok) throw new Error(shareResult?.description || "Telegram could not open the gift-sharing step.");
      await env.DB.prepare("UPDATE telegram_webhook_updates SET processed_at = CURRENT_TIMESTAMP WHERE update_id = ?").bind(updateId).run();
      return json({ ok: true, sharePickerReady: true });
    }
    const referralIdentifier = rawStart.match(/^ref_(\d{5,20})$/i)?.[1] || "";
    const legacyReferralCode = /^ref_[a-f0-9]{16}$/i.test(rawStart) ? rawStart.slice(4).toLowerCase() : "";
    let referralInviterName = "";

    // Capture referral attribution during /start, before the Mini App is launched.
    // The first valid inviter wins; existing accounts and self-referrals are ignored.
    if (referralIdentifier || legacyReferralCode) {
      const inviter = referralIdentifier
        ? await env.DB.prepare("SELECT telegram_id, first_name FROM users WHERE telegram_id = ?").bind(referralIdentifier).first()
        : await env.DB.prepare("SELECT telegram_id, first_name FROM users WHERE referral_code = ?").bind(legacyReferralCode).first();
      if (inviter?.telegram_id && String(inviter.telegram_id) !== inviteeId) {
        referralInviterName = String(inviter.first_name || "your friend").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;");
        await env.DB.prepare("INSERT OR IGNORE INTO telegram_referral_starts (invitee_id, inviter_id) SELECT ?, ? WHERE NOT EXISTS (SELECT 1 FROM users WHERE telegram_id = ?)")
          .bind(inviteeId, String(inviter.telegram_id), inviteeId).run();
      }
    }

    const recipientFirstName = String(message.from?.first_name || "there").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;");
    const referralCaption = referralInviterName
      ? `<b>🎁 ${referralInviterName} saved a gift for you! 💚</b>\n\nHey! Your friend invites you to join BOX EARN!\n\nEarn <b>BEX &amp; GRAM</b>, open mystery boxes and spin for exciting rewards. 🎰\n\n📸 <b>SNAPSHOT: 01 JAN 2027</b>\n\n💎 <b>TON LISTING: 20 JAN 2027</b>\n\n💎 <b>18,000 GRAM</b> up for grabs in our referral rewards campaign! 🏆\n\n🎁 Your gift is waiting. Tap below to open BOX EARN! 🚀`
      : `<b>🎁 Welcome to BOX EARN! 💚</b>\n\nHey ${recipientFirstName}! Earn <b>BEX &amp; GRAM</b>, open mystery boxes and spin for exciting rewards. 🎰\n\n📸 <b>SNAPSHOT: 01 JAN 2027</b>\n\n💎 <b>TON LISTING: 20 JAN 2027</b>\n\n💎 <b>18,000 GRAM</b> up for grabs in our referral rewards campaign! 🏆\n\n🎁 Your gift is waiting. Tap below to open BOX EARN! 🚀`;
    const replyMarkup = {
      inline_keyboard: [[{
        text: "🎁 Open BOX EARN",
        web_app: { url: "https://boxearnrobot.switchgisty.workers.dev" }
      }]]
    };
    const animationUrl = "https://boxearnrobot.switchgisty.workers.dev/assets/boxearn/boxearn-welcome.gif";
    let sentWithAnimation = false;
    let animationError = "";

    // Upload the GIF from this Worker’s own static asset binding. This avoids
    // depending on Telegram being able to download the asset from its URL.
    try {
      const assetResponse = await env.ASSETS.fetch(new Request(animationUrl));
      const contentType = assetResponse.headers.get("content-type") || "";
      if (!assetResponse.ok || !contentType.toLowerCase().includes("image/gif")) {
        throw new Error("Welcome GIF asset is unavailable (" + assetResponse.status + ", " + contentType + ").");
      }
      const form = new FormData();
      form.append("chat_id", String(message.chat.id));
      form.append("animation", await assetResponse.blob(), "boxearn-welcome.gif");
      form.append("caption", referralCaption);
      form.append("parse_mode", "HTML");
      form.append("reply_markup", JSON.stringify(replyMarkup));
      const animationResponse = await fetch("https://api.telegram.org/bot" + env.TELEGRAM_BOT_TOKEN + "/sendAnimation", {
        method: "POST",
        body: form
      });
      const animationResult = await animationResponse.json();
      if (!animationResponse.ok || !animationResult?.ok) {
        throw new Error(animationResult?.description || "Telegram rejected the welcome GIF.");
      }
      sentWithAnimation = true;
    } catch (error) {
      animationError = error?.message || "Welcome GIF delivery failed.";
      console.error("BOX EARN welcome GIF failed; falling back to text message:", animationError);
    }

    // The welcome text and Open BOX EARN button must still arrive even if
    // the GIF asset or Telegram animation endpoint has a problem.
    if (!sentWithAnimation) {
      const textResponse = await fetch("https://api.telegram.org/bot" + env.TELEGRAM_BOT_TOKEN + "/sendMessage", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          chat_id: message.chat.id,
          text: referralCaption,
          parse_mode: "HTML",
          reply_markup: replyMarkup,
          disable_web_page_preview: true
        })
      });
      const textResult = await textResponse.json();
      if (!textResponse.ok || !textResult?.ok) {
        throw new Error(textResult?.description || "Telegram could not send the welcome text. " + animationError);
      }
    }
    await env.DB.prepare("UPDATE telegram_webhook_updates SET processed_at=strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE update_id=?").bind(updateId).run();
    return json({ ok: true, sent: true, referralRecorded: Boolean(referralIdentifier || legacyReferralCode) });
  } catch (error) {
    await env.DB.prepare("DELETE FROM telegram_webhook_updates WHERE update_id=?").bind(updateId).run();
    throw error;
  }
}
async function awardSnapshotReward(db, telegramId, eligible) {
  if(!eligible)return false;
  const results=await db.batch([
    db.prepare("UPDATE airdrop_participants SET rewarded_at=strftime('%Y-%m-%dT%H:%M:%fZ','now'),updated_at=strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE telegram_id=? AND rewarded_at IS NULL").bind(telegramId),
    db.prepare("UPDATE users SET balance_bex=balance_bex+560,boxes=boxes+3,updated_at=strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE telegram_id=? AND changes()=1").bind(telegramId),
    db.prepare("INSERT INTO ledger (id,telegram_id,event_type,amount_bex,boxes_delta,reference,metadata) SELECT ?,?,'airdrop_snapshot_reward',560,3,?,? WHERE changes()=1").bind(crypto.randomUUID(),telegramId,`airdrop-snapshot:${telegramId}`,JSON.stringify({rewardBex:560,rewardBoxes:3}))
  ]);
  return Boolean(results[0]?.meta?.changes);
}

async function awardReferralSnapshotReward(db, inviteeId, eligible) {
  if(!eligible)return false;
  const referral=await db.prepare("SELECT inviter_id FROM referrals WHERE invitee_id=?").bind(inviteeId).first();
  if(!referral?.inviter_id)return false;
  const inviterId=String(referral.inviter_id);
  const results=await db.batch([
    db.prepare("INSERT OR IGNORE INTO referral_snapshot_rewards (invitee_id,inviter_id,reward_bex) VALUES (?,?,25)").bind(inviteeId,inviterId),
    db.prepare("UPDATE users SET balance_bex=balance_bex+25,updated_at=strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE telegram_id=? AND changes()=1").bind(inviterId),
    db.prepare("INSERT INTO ledger (id,telegram_id,event_type,amount_bex,reference,metadata) SELECT ?,?,'referral_snapshot_bonus',25,?,? WHERE changes()=1")
      .bind(crypto.randomUUID(),inviterId,"referral-snapshot:"+inviteeId,JSON.stringify({inviteeId,rewardBex:25}))
  ]);
  return Boolean(results[0]?.meta?.changes);
}

async function api(request, env) {
  const url = new URL(request.url);
  const path = url.pathname;
  if (path === "/api/health" && request.method === "GET") {
    return json({ ok: true, service: "boxearnrobot", databaseConfigured: Boolean(env.DB), telegramConfigured: Boolean(env.TELEGRAM_BOT_TOKEN), version: "3", monetagConfigured: Boolean(env.MONETAG_POSTBACK_SECRET) });
  }
  if (path === "/api/auth" && request.method === "POST") {
    if (!env.DB) return fail("Database is not configured.", 503, "database_not_configured");
    const body = await readJson(request);
    let verified;
    try { verified = await validateTelegramInitData(body.initData, env.TELEGRAM_BOT_TOKEN); }
    catch (error) { return fail(error.message, env.TELEGRAM_BOT_TOKEN ? 401 : 503, env.TELEGRAM_BOT_TOKEN ? "telegram_auth_failed" : "telegram_not_configured"); }
    const t = verified.user;
    const id = String(t.id);
    const legacyReferral = verified.startParam.startsWith("ref_") ? verified.startParam.slice(4) : "";
    const code = randomHex(8);
    const authInsertResults = await env.DB.batch([
      env.DB.prepare(`INSERT OR IGNORE INTO users (telegram_id, username, first_name, last_name, photo_url, referral_code, referred_by, boxes)
        VALUES (?, ?, ?, ?, ?, ?, COALESCE(
          (SELECT inviter_id FROM telegram_referral_starts WHERE invitee_id = ? AND inviter_id <> ?),
          (SELECT telegram_id FROM users WHERE referral_code = ? AND telegram_id <> ?)
        ), 0)`)
        .bind(id, t.username || null, t.first_name || "Telegram user", t.last_name || null, t.photo_url || null, code, id, id, legacyReferral || "__none__", id),
      env.DB.prepare(`INSERT OR IGNORE INTO ledger (id, telegram_id, event_type, boxes_delta, reference, metadata)
        SELECT ?, ?, 'welcome_bonus', (SELECT boxes FROM users WHERE telegram_id=?), ?, '{"reason":"new_account"}' FROM users WHERE telegram_id=? AND changes() = 1`)
        .bind(crypto.randomUUID(), id, id, `welcome:${id}`, id)
    ]);
    await env.DB.prepare(`INSERT OR IGNORE INTO referrals (invitee_id, inviter_id)
      SELECT telegram_id, referred_by FROM users WHERE telegram_id = ? AND referred_by IS NOT NULL`).bind(id).run();
    if (authInsertResults[0]?.meta?.changes) {
      await env.DB.batch([
        env.DB.prepare("INSERT OR IGNORE INTO welcome_gift_claims (telegram_id,status) VALUES (?,'pending')").bind(id),
        env.DB.prepare("INSERT OR IGNORE INTO referral_welcome_gifts (invitee_id,inviter_id) SELECT telegram_id,referred_by FROM users WHERE telegram_id=? AND referred_by IS NOT NULL").bind(id)
      ]);
    }
    await env.DB.prepare("UPDATE users SET username = ?, first_name = ?, last_name = ?, photo_url = ?, updated_at = strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE telegram_id = ?")
      .bind(t.username || null, t.first_name || "Telegram user", t.last_name || null, t.photo_url || null, id).run();
    const user = await getUser(env.DB, id);
    const onboarding = await env.DB.prepare("SELECT completed_at FROM onboarding_state WHERE telegram_id=?").bind(id).first();
    const welcomeGift = await env.DB.prepare("SELECT invitee_id FROM referral_welcome_gifts WHERE invitee_id=?").bind(id).first();
    return json({ ok: true, user: { ...presentUser(user), referralWelcomeGift:Boolean(welcomeGift) }, onboardingCompleted:Boolean(onboarding?.completed_at), isNewUser: Boolean(authInsertResults[0]?.meta?.changes) });
  }
  if (!path.startsWith("/api/")) return null;
  if (!env.DB) return fail("Database is not configured.", 503, "database_not_configured");
  if (path === "/api/webhooks/monetag" && request.method === "GET") return monetagPostback(request, env);

  const { account, user } = await authUser(request, env);
  const uid = String(user.id);

  if (path === "/api/notifications" && request.method === "GET") {
    const freshUser = await env.DB.prepare("SELECT boxes FROM users WHERE telegram_id=?").bind(uid).first();
    const boxCount = Math.max(0, Math.trunc(Number(freshUser?.boxes || 0)));
    if (boxCount > 0) {
      await env.DB.prepare(`INSERT INTO notifications (id,telegram_id,type,title,body,dedupe_key)
        VALUES (lower(hex(randomblob(16))),?,'boxes',CASE WHEN ?=1 THEN '1 Mystery Box Ready!' ELSE CAST(? AS INTEGER) || ' Mystery Boxes Ready!' END,'Open your boxes now.','boxes_available')
        ON CONFLICT(telegram_id,dedupe_key) WHERE dedupe_key IS NOT NULL
        DO UPDATE SET title=excluded.title,body=excluded.body,created_at=CASE WHEN notifications.title<>excluded.title OR notifications.body<>excluded.body THEN strftime('%Y-%m-%dT%H:%M:%fZ','now') ELSE notifications.created_at END,
          read_at=CASE WHEN notifications.title<>excluded.title OR notifications.body<>excluded.body THEN NULL ELSE notifications.read_at END`).bind(uid,boxCount,boxCount).run();
    }
    else {
      await env.DB.prepare("UPDATE notifications SET title='Mystery boxes opened',body='You have no mystery boxes waiting right now.',read_at=COALESCE(read_at,strftime('%Y-%m-%dT%H:%M:%fZ','now')) WHERE telegram_id=? AND dedupe_key='boxes_available' AND body<>'You have no mystery boxes waiting right now.'").bind(uid).run();
    }
    // In-app daily reminders only; no Telegram messages are sent.
    const dailyDate=lagosDate();
    const dailyState=await env.DB.prepare("SELECT last_checkin_date, EXISTS(SELECT 1 FROM daily_spins WHERE telegram_id=? AND spin_date=?) AS spun FROM users WHERE telegram_id=?").bind(uid,dailyDate,uid).first();
    if(dailyState){
      const reminders=[];
      if(dailyState.last_checkin_date!==dailyDate) reminders.push(["checkin","Daily check-in available","Visit Home to claim your daily check-in."]);
      if(!dailyState.spun) reminders.push(["spin","Daily Spin available","Visit Boxes to check your daily spin availability."]);
      for(const [kind,title,body] of reminders){
        await env.DB.prepare("INSERT INTO notifications (id,telegram_id,type,title,body,dedupe_key) VALUES (lower(hex(randomblob(16))),?,'daily_reminder',?,?,?) ON CONFLICT(telegram_id,dedupe_key) WHERE dedupe_key IS NOT NULL DO NOTHING").bind(uid,title,body,"daily_"+kind+"_"+dailyDate).run();
      }
    }
    const rows=await env.DB.prepare("SELECT id,type,title,body,created_at,read_at FROM notifications WHERE telegram_id=? ORDER BY created_at DESC LIMIT 50").bind(uid).all();
    return json({ok:true,notifications:(rows.results||[]).map(row=>({id:row.id,type:row.type,title:row.title,body:row.body,createdAt:row.created_at,readAt:row.read_at}))});
  }
  if (path === "/api/notifications/read" && request.method === "POST") {
    const body=await readJson(request);
    const result=await env.DB.prepare("UPDATE notifications SET read_at=COALESCE(read_at,strftime('%Y-%m-%dT%H:%M:%fZ','now')) WHERE id=? AND telegram_id=?").bind(String(body.id||""),uid).run();
    if(!result.meta?.changes)return fail("Notification not found.",404,"notification_not_found");
    return json({ok:true,read:true});
  }
  if (path === "/api/notifications/dismiss" && request.method === "POST") {
    const body=await readJson(request);
    const result=await env.DB.prepare("DELETE FROM notifications WHERE id=? AND telegram_id=?").bind(String(body.id||""),uid).run();
    if(!result.meta?.changes)return fail("Notification not found.",404,"notification_not_found");
    return json({ok:true,dismissed:true});
  }

  if (path === "/api/ads/session" && request.method === "POST") {
    const daily = await env.DB.prepare("SELECT COUNT(*) AS total FROM ad_sessions WHERE telegram_id=? AND date(created_at,'+1 hours')=date('now','+1 hours')").bind(uid).first();
    if ((daily?.total||0)>=3) return fail("You have reached the limit of 3 rewarded ads today.",429,"ad_daily_limit");
    const ymid = "be_" + uid + "_" + randomHex(16);
    const created = await env.DB.prepare(`INSERT INTO ad_sessions (ymid, telegram_id, expires_at)
      SELECT ?, ?, strftime('%Y-%m-%dT%H:%M:%fZ','now','+48 hours')
      WHERE NOT EXISTS (
        SELECT 1 FROM ad_sessions
        WHERE telegram_id = ?
          AND created_at > strftime('%Y-%m-%dT%H:%M:%fZ','now','-25 minutes')
      )`).bind(ymid, uid, uid).run();
    if (!created.meta?.changes) {
      const cooldown = await env.DB.prepare(`SELECT MAX(0, CAST((julianday(MAX(created_at)) + (25.0 / 1440) - julianday('now')) * 86400 AS INTEGER)) AS remaining
        FROM ad_sessions WHERE telegram_id = ?`).bind(uid).first();
      return json({ ok: false, error: { code: "ad_cooldown", message: "Please wait before watching another ad." }, retryAfterSeconds: Math.max(1, cooldown?.remaining || 1) }, 429);
    }
    return json({ ok: true, ymid });
  }
  if (path === "/api/ads/stats" && request.method === "GET") {
    const [stats, lastSession, dailyAds, dailyViews] = await Promise.all([
      env.DB.prepare("SELECT verified_ad_views FROM users WHERE telegram_id = ?").bind(uid).first(),
      env.DB.prepare("SELECT MAX(created_at) AS created_at FROM ad_sessions WHERE telegram_id = ?").bind(uid).first(),
      env.DB.prepare("SELECT COUNT(*) AS total FROM ad_sessions WHERE telegram_id=? AND date(created_at,'+1 hours')=date('now','+1 hours')").bind(uid).first(),
      env.DB.prepare("SELECT COUNT(*) AS total FROM ad_events WHERE telegram_id=? AND date(created_at,'+1 hours')=date('now','+1 hours')").bind(uid).first()
    ]);
    const views = stats?.verified_ad_views || 0;
    const remaining = lastSession?.created_at
      ? Math.max(0, Math.ceil((Date.parse(lastSession.created_at) + 1500000 - Date.now()) / 1000))
      : 0;
    const dailyAdsUsed=dailyAds?.total||0;
    const verifiedToday=dailyViews?.total||0;
    return json({ ok: true, stats: { verifiedViews: views, bexEarned: views * 30, dailyViews:verifiedToday, dailyAdsUsed, dailyLimit:3, remainingAds:Math.max(0,3-dailyAdsUsed), cooldownRemainingSeconds: remaining } });
  }
  if (path === "/api/me" && request.method === "GET") {
    // Record authenticated app opens once per UTC day, starting at rollout.
    await env.DB.batch([
      env.DB.prepare("CREATE TABLE IF NOT EXISTS app_daily_visits (telegram_id TEXT NOT NULL, day TEXT NOT NULL, PRIMARY KEY(telegram_id,day))"),
      env.DB.prepare("INSERT OR IGNORE INTO app_daily_visits (telegram_id,day) VALUES (?,date('now'))").bind(uid)
    ]);
    const [fresh,onboarding,welcomeGift] = await Promise.all([
      getUser(env.DB, uid),
      env.DB.prepare("SELECT completed_at FROM onboarding_state WHERE telegram_id=?").bind(uid).first(),
      env.DB.prepare("SELECT invitee_id FROM referral_welcome_gifts WHERE invitee_id=?").bind(uid).first()
    ]);
    return json({ ok: true, user: { ...presentUser(fresh), referralWelcomeGift:Boolean(welcomeGift) }, onboardingCompleted:Boolean(onboarding?.completed_at) });
  }
  if (path === "/api/onboarding/claim-gift" && request.method === "POST") {
    const results = await env.DB.batch([
      env.DB.prepare("INSERT OR IGNORE INTO welcome_gift_claims (telegram_id,status,reward_bex,reward_spins,reward_boxes) SELECT ?, 'pending',55,1,2 WHERE EXISTS (SELECT 1 FROM users WHERE telegram_id=?) AND NOT EXISTS (SELECT 1 FROM ledger WHERE telegram_id=? AND event_type='welcome_gift')").bind(uid,uid,uid),
      env.DB.prepare("UPDATE welcome_gift_claims SET status='claimed',claimed_at=strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE telegram_id=? AND status='pending' AND NOT EXISTS (SELECT 1 FROM ledger WHERE telegram_id=? AND event_type='welcome_gift')").bind(uid,uid),
      env.DB.prepare("INSERT INTO ledger (id,telegram_id,event_type,amount_bex,boxes_delta,spins_delta,reference,metadata) SELECT ?,?,'welcome_gift',55,2,1,?,? WHERE changes()=1").bind(crypto.randomUUID(),uid,"welcome-gift:"+uid,JSON.stringify({rewardBex:55,rewardSpins:1,rewardBoxes:2})),
      env.DB.prepare("UPDATE users SET balance_bex=balance_bex+55,boxes=boxes+2,updated_at=strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE telegram_id=? AND changes()=1").bind(uid),
      env.DB.prepare("INSERT INTO daily_spin_test_credits (telegram_id,spins_remaining) SELECT ?,1 WHERE changes()=1 ON CONFLICT(telegram_id) DO UPDATE SET spins_remaining=daily_spin_test_credits.spins_remaining+1,updated_at=strftime('%Y-%m-%dT%H:%M:%fZ','now')").bind(uid),
      env.DB.prepare("INSERT INTO notifications (id,telegram_id,type,title,body,dedupe_key) SELECT lower(hex(randomblob(16))),?,'welcome_gift','Your welcome gift has arrived!','You received 55 BEX, 2 Mystery Boxes and 1 Daily Spin. Your rewards are now in your account.','welcome_gift' WHERE changes()=1 ON CONFLICT(telegram_id,dedupe_key) WHERE dedupe_key IS NOT NULL DO NOTHING").bind(uid)
    ]);
    if (!results[1]?.meta?.changes) {
      const existing = await env.DB.prepare("SELECT status FROM welcome_gift_claims WHERE telegram_id=?").bind(uid).first();
      if (existing?.status === "claimed") return json({ok:true,alreadyClaimed:true,user:presentUser(await getUser(env.DB,uid))});
      const priorReward = await env.DB.prepare("SELECT id FROM ledger WHERE telegram_id=? AND event_type='welcome_gift' LIMIT 1").bind(uid).first();
      if (priorReward) return json({ok:true,alreadyClaimed:true,user:presentUser(await getUser(env.DB,uid))});
      return fail("Your welcome gift could not be found. Please try again or contact support.",404,"welcome_gift_not_found");
    }
    return json({ok:true,claimed:true,rewards:{bex:55,spins:1,boxes:2},user:presentUser(await getUser(env.DB,uid))});
  }
  if (path === "/api/onboarding/complete" && request.method === "POST") {
    const gift = await env.DB.prepare("SELECT status FROM welcome_gift_claims WHERE telegram_id=?").bind(uid).first();
    if (gift?.status === "pending") return fail("Please claim your welcome gift before continuing.",409,"welcome_gift_not_claimed");
    await env.DB.prepare("INSERT INTO onboarding_state (telegram_id,current_step,completed_at) VALUES (?,4,strftime('%Y-%m-%dT%H:%M:%fZ','now')) ON CONFLICT(telegram_id) DO UPDATE SET current_step=4,completed_at=COALESCE(onboarding_state.completed_at,excluded.completed_at),updated_at=strftime('%Y-%m-%dT%H:%M:%fZ','now')").bind(uid).run();
    return json({ok:true,completed:true});
  }
  if (path === "/api/tasks" && request.method === "GET") {
    const result = await env.DB.prepare(`SELECT id, title, description, reward_bex, task_type
      FROM tasks
      WHERE active = 1
      ORDER BY created_at`).all();
    return json({ ok: true, tasks: result.results || [] });
  }
  if (path === "/api/tasks/submit" && request.method === "POST") {
    const body = await readJson(request);
    if (!body.taskId || typeof body.taskId !== "string") return fail("A valid task ID is required.");
    const task = await env.DB.prepare("SELECT id FROM tasks WHERE id = ? AND active = 1").bind(body.taskId).first();
    if (!task) return fail("This task is not currently available.", 404, "task_not_found");
    const submissionId = crypto.randomUUID();
    try {
      await env.DB.prepare("INSERT INTO task_submissions (id, telegram_id, task_id, proof) VALUES (?, ?, ?, ?)")
        .bind(submissionId, uid, body.taskId, typeof body.proof === "string" ? body.proof.slice(0, 1000) : null).run();
    } catch {
      return fail("You have already submitted this task.", 409, "task_already_submitted");
    }
    return json({ ok: true, submissionId, status: "pending" }, 201);
  }
  if (path === "/api/checkin" && request.method === "POST") {
    const today = lagosDate();
    const current = await getUser(env.DB, uid);
    if (current.last_checkin_date === today) return fail("You have already checked in today.", 409, "already_checked_in");
    const previousDay = current.last_checkin_date === yesterday(today) ? (current.checkin_progress_day || 0) : 0;
    const nextDay = previousDay >= 40 ? 1 : previousDay + 1;
    const bexReward = 25 + (nextDay - 1) * 5;
    const boxReward = nextDay % 5 === 0 ? 1 : 0;
    const results = await env.DB.batch([
      env.DB.prepare("UPDATE users SET balance_bex = balance_bex + ?, boxes = boxes + ?, checkin_progress_day = ?, checkin_day = ?, checkin_cycle = ?, last_checkin_date = ?, updated_at = strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE telegram_id = ? AND (last_checkin_date IS NULL OR last_checkin_date <> ?)")
        .bind(bexReward, boxReward, nextDay, Math.min(nextDay, 7), (nextDay - 1) % 3, today, uid, today),
      env.DB.prepare("INSERT INTO ledger (id, telegram_id, event_type, amount_bex, boxes_delta, reference, metadata) SELECT ?, ?, 'daily_checkin', ?, ?, ?, ? WHERE changes() = 1")
        .bind(crypto.randomUUID(), uid, bexReward, boxReward, `checkin:${uid}:${today}`, JSON.stringify({ day: nextDay, date: today, rewardBex: bexReward, rewardBoxes: boxReward, cycleLength: 40 }))
    ]);
    if (!results[0]?.meta?.changes) return fail("You have already checked in today.", 409, "already_checked_in");
    return json({ ok: true, checkinDay: nextDay, bexAwarded: bexReward, boxesAwarded: boxReward, user: presentUser(await getUser(env.DB, uid)) });
  }
  if (path === "/api/boxes/open" && request.method === "POST") {
    const roll=randomInt(10000);let rewardType,rewardBex=0,rewardGramMicro=0;
    // Mystery boxes: 85% BEX and 15% total GRAM probability.
    if(roll<8500){rewardType="bex";rewardBex=randomInt(2)===0?25:50;}
    else if(roll<9333){rewardType="gram";rewardGramMicro=300000;}
    else if(roll<9993){rewardType="gram";rewardGramMicro=300000+randomInt(36)*10000;}
    else{rewardType="gram";rewardGramMicro=660000+randomInt(285)*10000;}
    const results=await env.DB.batch([
      env.DB.prepare("UPDATE users SET boxes=boxes-1,balance_bex=balance_bex+?,balance_gram_micro=balance_gram_micro+?,updated_at=strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE telegram_id=? AND boxes>0").bind(rewardBex,rewardGramMicro,uid),
      env.DB.prepare("INSERT INTO ledger (id,telegram_id,event_type,amount_bex,amount_gram_micro,boxes_delta,reference,metadata) SELECT ?,?,'box_opened',?,?, -1,?,? WHERE changes()=1").bind(crypto.randomUUID(),uid,rewardBex,rewardGramMicro,crypto.randomUUID(),JSON.stringify({rewardType,rewardBex,rewardGramMicro}))
    ]);
    if(!results[0]?.meta?.changes)return fail("You do not have any mystery boxes available.",409,"no_boxes");
    const rewardValue=rewardType==="bex"?String(rewardBex):(rewardGramMicro/MICRO).toFixed(2);
    return json({ok:true,rewardType,rewardBex,rewardGramMicro,rewardValue,user:presentUser(await getUser(env.DB,uid))});
  }
  if(path==="/api/spin"&&request.method==="GET"){
    const spinDate=lagosDate();
    const [lastSpin,campaign,windowRow,testCredits]=await Promise.all([
      env.DB.prepare("SELECT reward_type,reward_bex,reward_gram_micro,boxes_delta,created_at FROM daily_spins WHERE telegram_id=? AND spin_date=?").bind(uid,spinDate).first(),
      env.DB.prepare("SELECT budget_gram_micro,spent_gram_micro FROM daily_spin_campaign WHERE campaign_key='daily_spin'").first(),
      env.DB.prepare("SELECT starts_at,ends_at FROM daily_spin_campaign_window WHERE campaign_key='daily_spin'").first(),
      env.DB.prepare("SELECT spins_remaining FROM daily_spin_test_credits WHERE telegram_id=?").bind(uid).first()
    ]);
    const budgetGramMicro=campaign?.budget_gram_micro??3500000000,spentGramMicro=campaign?.spent_gram_micro??0;
    const now=Date.now(),startsAt=windowRow?.starts_at||null,endsAt=windowRow?.ends_at||null;
    const active=Boolean(startsAt&&endsAt&&Date.parse(startsAt)<=now&&Date.parse(endsAt)>now);
    const testSpinsRemaining=Number(testCredits?.spins_remaining||0);
    return json({ok:true,canSpin:testSpinsRemaining>0||(!lastSpin&&active),testSpinsRemaining,spinDate,lastSpin:lastSpin||null,campaign:{budgetGram:budgetGramMicro/MICRO,spentGram:spentGramMicro/MICRO,remainingGram:Math.max(0,budgetGramMicro-spentGramMicro)/MICRO,startsAt,endsAt,active}});
  }
  if(path==="/api/spin"&&request.method==="POST"){
    const spinDate=lagosDate();
    const testCredit=await env.DB.prepare("SELECT spins_remaining FROM daily_spin_test_credits WHERE telegram_id=?").bind(uid).first();
    const isTestSpin=Number(testCredit?.spins_remaining||0)>0;
    const campaignWindow=await env.DB.prepare("SELECT starts_at,ends_at FROM daily_spin_campaign_window WHERE campaign_key='daily_spin'").first();
    const campaignActive=Boolean(campaignWindow&&Date.parse(campaignWindow.starts_at)<=Date.now()&&Date.parse(campaignWindow.ends_at)>Date.now());
    if(!campaignActive&&!isTestSpin)return fail("The Daily Spin event has ended.",410,"daily_spin_ended");
    const roll=randomInt(10000);let rewardType="none",rewardBex=0,rewardGramMicro=0,boxesDelta=0,matchCount=0;
    if(roll<4500){
      rewardType="none";
    }else if(roll<5500){
      rewardType="box";
      matchCount=randomInt(10)<9?2:3;
      boxesDelta=matchCount===2?1:2;
    }else if(roll<8500){
      rewardType="bex";
      rewardBex=randomInt(2)?25:50;
      matchCount=rewardBex===25?2:3;
    }else if(roll<9970){
      rewardType="gram";
      matchCount=2;
      rewardGramMicro=50000+randomInt(600001);
    }else{
      rewardType="gram";
      matchCount=3;
      rewardGramMicro=660000+randomInt(2840001);
    }
    const spinId=crypto.randomUUID();
    const spinRecordDate=isTestSpin?`${spinDate}:test:${spinId}`:spinDate;
    const results=await env.DB.batch([
      env.DB.prepare("UPDATE daily_spin_test_credits SET spins_remaining=spins_remaining-1,updated_at=strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE telegram_id=? AND spins_remaining>0 AND ?=1").bind(uid,isTestSpin?1:0),
      env.DB.prepare("UPDATE daily_spin_campaign SET spent_gram_micro=spent_gram_micro+? WHERE campaign_key='daily_spin' AND spent_gram_micro+?<=budget_gram_micro AND EXISTS (SELECT 1 FROM daily_spin_campaign_window WHERE campaign_key='daily_spin' AND starts_at<=strftime('%Y-%m-%dT%H:%M:%fZ','now') AND ends_at>strftime('%Y-%m-%dT%H:%M:%fZ','now')) AND (?=1 OR NOT EXISTS (SELECT 1 FROM daily_spins WHERE telegram_id=? AND spin_date=?)) AND (?=0 OR changes()=1)").bind(rewardGramMicro,rewardGramMicro,isTestSpin?1:0,uid,spinDate,isTestSpin?1:0),
      env.DB.prepare("INSERT INTO daily_spins (id,telegram_id,spin_date,reward_type,reward_bex,reward_gram_micro,boxes_delta) SELECT ?,?,?,?,?,?,? WHERE ?=1 OR changes()=1").bind(spinId,uid,spinRecordDate,rewardType,rewardBex,rewardGramMicro,boxesDelta,isTestSpin?1:0),
      env.DB.prepare("UPDATE users SET balance_bex=balance_bex+?,balance_gram_micro=balance_gram_micro+?,boxes=boxes+?,updated_at=strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE telegram_id=? AND changes()=1").bind(rewardBex,rewardGramMicro,boxesDelta,uid),
      env.DB.prepare("INSERT INTO ledger (id,telegram_id,event_type,amount_bex,amount_gram_micro,boxes_delta,reference,metadata) SELECT ?,?,'daily_spin',?,?,?,?,? WHERE changes()=1").bind(crypto.randomUUID(),uid,rewardBex,rewardGramMicro,boxesDelta,`spin:${uid}:${spinRecordDate}`,JSON.stringify({spinId,rewardType,matchCount,testSpin:isTestSpin}))
    ]);
    if(!results[2]?.meta?.changes){
      const alreadyUsed=await env.DB.prepare("SELECT 1 FROM daily_spins WHERE telegram_id=? AND spin_date=?").bind(uid,spinDate).first();
      if(alreadyUsed)return fail("You have already used today's Daily Spin.",409,"daily_spin_used");
      return fail("Daily Spin rewards are being updated. Please try again.",503,"daily_spin_unavailable");
    }
    const rewardValue=rewardType==="bex"?String(rewardBex):rewardType==="gram"?(rewardGramMicro/MICRO).toFixed(3):rewardType==="box"?"1":"0";
    return json({ok:true,spin:{rewardType,rewardBex,rewardGramMicro,boxesDelta,rewardValue,matchCount,testSpin:isTestSpin},user:presentUser(await getUser(env.DB,uid))});
  }
  if (path === "/api/referrals" && request.method === "GET") {
    const [rows,stats,budget,milestoneRows]=await Promise.all([
      env.DB.prepare("SELECT r.invitee_id AS telegram_id,u.username,u.first_name,r.status,r.created_at,r.gram_reward_micro FROM referrals r LEFT JOIN users u ON u.telegram_id=r.invitee_id WHERE r.inviter_id=? ORDER BY r.created_at DESC").bind(uid).all(),
      env.DB.prepare("SELECT COUNT(*) AS total,SUM(CASE WHEN status='qualified' THEN 1 ELSE 0 END) AS qualified,COALESCE(SUM(gram_reward_micro),0) AS gram_earned FROM referrals WHERE inviter_id=?").bind(uid).first(),
      env.DB.prepare("SELECT budget_micro,spent_micro FROM gram_campaign_budget WHERE campaign_key='referral_marketing'").first(),
      env.DB.prepare("SELECT milestone,reward_gram_micro FROM referral_milestone_rewards WHERE inviter_id=? ORDER BY milestone").bind(uid).all()
    ]);
    const qualified=stats?.qualified||0,budgetTotal=budget?.budget_micro||18000000000,spent=budget?.spent_micro||0;
    const growthPartner=qualified>=5,legendEligible=qualified>=10;
    if(growthPartner)await activateGrowthPartner(env.DB,uid,qualified);
    const activityTable=await env.DB.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='app_daily_visits'").first();
   const activity=activityTable?await env.DB.prepare("SELECT (SELECT COUNT(*) FROM app_daily_visits WHERE day=date('now')) dau,(SELECT COUNT(*) FROM app_daily_visits WHERE day=date('now','-1 day')) yesterday,(SELECT COUNT(*) FROM app_daily_visits a JOIN app_daily_visits b ON a.telegram_id=b.telegram_id WHERE a.day=date('now') AND b.day=date('now','-1 day')) AS returning_users,(SELECT MIN(day) FROM app_daily_visits) tracking_since").first():null;
   const retention=activityTable?await env.DB.prepare("SELECT COUNT(*) eligible, SUM(CASE WHEN EXISTS(SELECT 1 FROM app_daily_visits v WHERE v.telegram_id=u.telegram_id AND v.day=date(u.created_at,'+1 day')) THEN 1 ELSE 0 END) d1, SUM(CASE WHEN date(u.created_at,'+7 days')<date('now') AND EXISTS(SELECT 1 FROM app_daily_visits v WHERE v.telegram_id=u.telegram_id AND v.day=date(u.created_at,'+7 days')) THEN 1 ELSE 0 END) d7, SUM(CASE WHEN date(u.created_at,'+7 days')<date('now') THEN 1 ELSE 0 END) eligible7 FROM users u WHERE date(u.created_at)>=(SELECT MIN(day) FROM app_daily_visits) AND date(u.created_at,'+1 day')<date('now')").first():null;
   const funnel=await env.DB.prepare("SELECT COUNT(*) AS pending, SUM(CASE WHEN COALESCE(u.verified_ad_views,0)+(SELECT COUNT(*) FROM task_submissions t WHERE t.telegram_id=r.invitee_id AND t.status='approved')=0 THEN 1 ELSE 0 END) AS zero_actions, SUM(CASE WHEN COALESCE(u.verified_ad_views,0)+(SELECT COUNT(*) FROM task_submissions t WHERE t.telegram_id=r.invitee_id AND t.status='approved')=1 THEN 1 ELSE 0 END) AS one_action FROM referrals r LEFT JOIN users u ON u.telegram_id=r.invitee_id WHERE r.inviter_id=? AND r.status='pending'").bind(uid).first();
    return json({ok:true,referrals:rows.results||[],stats:{pending:funnel?.pending||0,oneAction:funnel?.one_action||0,total:stats?.total||0,qualified,growthPartner,legendEligible,eligible:legendEligible,qualifiedUntilGrowthPartner:Math.max(0,5-qualified),qualifiedUntilLegend:Math.max(0,10-qualified),...(growthPartner?{gramEarnedMicro:stats?.gram_earned||0}:{})},campaign:{budgetMicro:budgetTotal,spentMicro:spent,remainingMicro:Math.max(0,budgetTotal-spent),...(legendEligible?{milestones:[200,500,1000,5000,10000].map((count,i)=>({count,reward:[20,50,100,500,1000][i],claimed:(milestoneRows.results||[]).some(row=>row.milestone===count)}))}:{})}});
  }
  if (path === "/api/activity" && request.method === "GET") {
    const [rows, totals] = await Promise.all([
      env.DB.prepare("SELECT event_type, amount_bex, amount_gram_micro, amount_micro, boxes_delta, spins_delta, reference, metadata, created_at FROM ledger WHERE telegram_id = ? ORDER BY created_at DESC LIMIT 50").bind(uid).all(),
      env.DB.prepare("SELECT COALESCE(SUM(CASE WHEN boxes_delta > 0 THEN boxes_delta ELSE 0 END), 0) AS boxes_earned, COUNT(CASE WHEN event_type = 'box_opened' THEN 1 END) AS boxes_opened FROM ledger WHERE telegram_id = ?").bind(uid).first()
    ]);
    return json({ ok: true, activity: rows.results || [], stats: { boxesEarned: totals?.boxes_earned || 0, boxesOpened: totals?.boxes_opened || 0 } });
  }

  if (path === "/api/airdrop" && request.method === "GET") {
    const [participant, referralTotal, shareState] = await Promise.all([
      env.DB.prepare("SELECT ton_wallet,rewarded_at FROM airdrop_participants WHERE telegram_id = ?").bind(uid).first(),
      env.DB.prepare("SELECT COUNT(*) AS total FROM referrals WHERE inviter_id = ?").bind(uid).first(),
      env.DB.prepare("SELECT telegram_shared_at,social_shared_at FROM airdrop_share_confirmations WHERE telegram_id = ?").bind(uid).first()
    ]);
    const channelStatus = await getAirdropChannelStatus(env, uid);
    const { channelJoined } = channelStatus;
    const profileName = [account.first_name, account.last_name].filter(Boolean).join(" ").toLowerCase();
    const airdrop = {
      tonWallet: participant?.ton_wallet || "",
      walletSubmitted: Boolean(participant?.ton_wallet),
      channelJoined,
      channelConfigured: channelStatus.channelConfigured,
      channelUrl: channelStatus.channelUrl,
      channelCheckError: channelStatus.channelCheckError,
      channelCheckCode: channelStatus.channelCheckCode,
      profileNameValid: profileName.includes("box earn"),
      profileName,
      referralCount: referralTotal?.total || 0,
      telegramShared: Boolean(shareState?.telegram_shared_at),
      socialShared: Boolean(shareState?.social_shared_at)
    };
    airdrop.eligible = lagosDate() <= "2027-01-01" && airdrop.channelJoined && airdrop.profileNameValid && airdrop.walletSubmitted && airdrop.telegramShared && airdrop.socialShared && airdrop.referralCount >= 2;
    const snapshotAwarded=await awardSnapshotReward(env.DB,uid,airdrop.eligible);
    const referralRewardAwarded=await awardReferralSnapshotReward(env.DB,uid,airdrop.eligible);
    airdrop.snapshotRewardAwarded=Boolean(participant?.rewarded_at)||snapshotAwarded;
    airdrop.referralCompletionRewardAwarded=referralRewardAwarded;
    return json({ok:true,airdrop});
  }
  if (path === "/api/airdrop/prepare-telegram-share" && request.method === "POST") {
    if (!env.TELEGRAM_BOT_TOKEN) return fail("Telegram bot is not configured.", 503, "telegram_not_configured");
    const sender = await env.DB.prepare("SELECT telegram_id, first_name FROM users WHERE telegram_id = ?").bind(uid).first();
    if (!sender) return fail("Your BOX EARN account could not be found.", 404, "user_not_found");
    const firstName = String(sender.first_name || "Your friend").trim().split(/\s+/)[0]
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
    const caption = "<b>🎁 " + firstName + " saved a gift for you! 💚</b>\n\nHey! Your friend invites you to join BOX EARN!\n\nEarn <b>BEX &amp; GRAM</b>, open mystery boxes and spin for exciting rewards. 🎰\n\n📸 <b>SNAPSHOT: 01 JAN 2027</b>\n\n💎 <b>TON LISTING: 20 JAN 2027</b>\n\n💎 <b>18,000 GRAM</b> up for grabs in our referral rewards campaign! 🏆\n\n🎁 Your gift is waiting. Tap below to open BOX EARN! 🚀";
    const animationUrl = "https://boxearnrobot.switchgisty.workers.dev/assets/boxearn/boxearn-welcome.gif";
    const preparedResult = {
      type: "gif",
      id: "boxearn-gift-" + uid,
      gif_url: animationUrl,
      thumbnail_url: animationUrl,
      title: "A personalised BOX EARN gift",
      caption,
      parse_mode: "HTML",
      reply_markup: {
        inline_keyboard: [[{
          text: "🎁 Open BOX EARN",
          url: "https://t.me/boxearnbot?start=ref_" + encodeURIComponent(uid)
        }]]
      }
    };
    const telegramResponse = await fetch("https://api.telegram.org/bot" + env.TELEGRAM_BOT_TOKEN + "/savePreparedInlineMessage", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        user_id: Number(uid),
        result: preparedResult,
        allow_user_chats: true,
        allow_group_chats: true
      })
    });
    const telegramResult = await telegramResponse.json();
    if (!telegramResponse.ok || !telegramResult?.ok || !telegramResult?.result?.id) {
      return fail(telegramResult?.description || "Telegram could not prepare your invitation.", 502, "telegram_prepare_failed");
    }
    return json({ ok: true, messageId: telegramResult.result.id, expirationDate: telegramResult.result.expiration_date });
  }
  if (path === "/api/airdrop/share-confirmation" && request.method === "POST") {
    const body = await readJson(request);
    const platform = String(body.platform || "");
    if (!["telegram","social"].includes(platform)) return fail("Choose a valid sharing step.");
    const column = platform === "telegram" ? "telegram_shared_at" : "social_shared_at";
    await env.DB.prepare(`INSERT INTO airdrop_share_confirmations (telegram_id, ${column})
      VALUES (?, strftime('%Y-%m-%dT%H:%M:%fZ','now'))
      ON CONFLICT(telegram_id) DO UPDATE SET ${column}=COALESCE(airdrop_share_confirmations.${column},excluded.${column}), updated_at=strftime('%Y-%m-%dT%H:%M:%fZ','now')`)
      .bind(uid).run();
    const shareState = await env.DB.prepare("SELECT telegram_shared_at,social_shared_at FROM airdrop_share_confirmations WHERE telegram_id=?").bind(uid).first();
    const referralTotal = await env.DB.prepare("SELECT COUNT(*) AS total FROM referrals WHERE inviter_id=?").bind(uid).first();
    return json({ok:true,shareStatus:{telegramShared:Boolean(shareState?.telegram_shared_at),socialShared:Boolean(shareState?.social_shared_at)},referralCount:referralTotal?.total||0});
  }
  if (path === "/api/airdrop/wallet" && request.method === "POST") {
    const body = await readJson(request);
    const tonWallet = String(body.tonWallet || "").trim();
    if (!/^(?:0:[a-fA-F0-9]{64}|[A-Za-z0-9_-]{48})$/.test(tonWallet)) {
      return fail("Enter a valid TON wallet address (friendly address or raw 0: address).");
    }
    await env.DB.prepare(`INSERT INTO airdrop_participants (telegram_id, ton_wallet)
      VALUES (?, ?)
      ON CONFLICT(telegram_id) DO UPDATE SET ton_wallet=excluded.ton_wallet, updated_at=strftime('%Y-%m-%dT%H:%M:%fZ','now')`)
      .bind(uid, tonWallet).run();
    const [participant, referralTotal, shareState] = await Promise.all([
      env.DB.prepare("SELECT ton_wallet,rewarded_at FROM airdrop_participants WHERE telegram_id = ?").bind(uid).first(),
      env.DB.prepare("SELECT COUNT(*) AS total FROM referrals WHERE inviter_id = ?").bind(uid).first(),
      env.DB.prepare("SELECT telegram_shared_at,social_shared_at FROM airdrop_share_confirmations WHERE telegram_id = ?").bind(uid).first()
    ]);
    const channelStatus = await getAirdropChannelStatus(env, uid);
    const { channelJoined } = channelStatus;
    const profileName = [account.first_name, account.last_name].filter(Boolean).join(" ").toLowerCase();
    const airdrop = {
      tonWallet: participant?.ton_wallet || "",
      walletSubmitted: Boolean(participant?.ton_wallet),
      channelJoined,
      channelConfigured: channelStatus.channelConfigured,
      channelUrl: channelStatus.channelUrl,
      channelCheckError: channelStatus.channelCheckError,
      channelCheckCode: channelStatus.channelCheckCode,
      profileNameValid: profileName.includes("box earn"),
      profileName,
      referralCount: referralTotal?.total || 0,
      telegramShared: Boolean(shareState?.telegram_shared_at),
      socialShared: Boolean(shareState?.social_shared_at)
    };
    airdrop.eligible = lagosDate() <= "2027-01-01" && airdrop.channelJoined && airdrop.profileNameValid && airdrop.walletSubmitted && airdrop.telegramShared && airdrop.socialShared && airdrop.referralCount >= 2;
    const snapshotAwarded=await awardSnapshotReward(env.DB,uid,airdrop.eligible);
    const referralRewardAwarded=await awardReferralSnapshotReward(env.DB,uid,airdrop.eligible);
    airdrop.snapshotRewardAwarded=Boolean(participant?.rewarded_at)||snapshotAwarded;
    airdrop.referralCompletionRewardAwarded=referralRewardAwarded;
    return json({ok:true,airdrop});
  }
  if (path === "/api/withdrawals" && request.method === "POST") {
    const body = await readJson(request);
    const amount = Number(body.amountUsdt);
    if (!Number.isFinite(amount) || !Number.isInteger(Math.round(amount * MICRO)) || amount < 0.1 || amount > 1000000) return fail("Minimum withdrawal is 0.10 USDT. Enter a valid amount.");
    const amountMicro = Math.round(amount * MICRO);
    const address = String(body.walletAddress || "").trim();
    if (!/^0x[a-fA-F0-9]{40}$/.test(address)) return fail("Enter a valid BEP20 wallet address.");
    const withdrawalId = crypto.randomUUID();
    const results = await env.DB.batch([
      env.DB.prepare("UPDATE users SET balance_micro = balance_micro - ?, updated_at = strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE telegram_id = ? AND balance_micro >= ?")
        .bind(amountMicro, uid, amountMicro),
      env.DB.prepare("INSERT INTO withdrawals (id, telegram_id, amount_micro, wallet_address) SELECT ?, ?, ?, ? WHERE changes() = 1")
        .bind(withdrawalId, uid, amountMicro, address),
      env.DB.prepare("INSERT INTO ledger (id, telegram_id, event_type, amount_micro, reference, metadata) SELECT ?, ?, 'withdrawal_requested', ?, ?, ? WHERE changes() = 1")
        .bind(crypto.randomUUID(), uid, -amountMicro, `withdrawal:${withdrawalId}`, JSON.stringify({ withdrawalId, network: "BEP20" }))
    ]);
    if (!results[0]?.meta?.changes) return fail("Your available balance is too low for this withdrawal.", 409, "insufficient_balance");
    return json({ ok: true, withdrawalId, status: "pending", user: presentUser(await getUser(env.DB, uid)) }, 201);
  }
  return fail("API route not found.", 404, "not_found");
}

const ADMIN_SESSION_COOKIE="boxearn_admin_session",ADMIN_SESSION_SECONDS=43200;
function adminCookie(request){const raw=request.headers.get("cookie")||"",item=raw.split(";").map(x=>x.trim()).find(x=>x.startsWith(ADMIN_SESSION_COOKIE+"="));return item?decodeURIComponent(item.slice(ADMIN_SESSION_COOKIE.length+1)):"";}
function adminCookieHeader(token,maxAge=ADMIN_SESSION_SECONDS){return ADMIN_SESSION_COOKIE+"="+encodeURIComponent(token)+"; Path=/api/admin; HttpOnly; Secure; SameSite=Strict; Max-Age="+maxAge;}
async function sha256Hex(value){return hex(new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(value))));}
// Cloudflare Workers production Web Crypto rejects PBKDF2 calls above 100,000 iterations.
// Keep this aligned with the hosted runtime, not Node.js/local workerd behavior.
const ADMIN_PASSWORD_ITERATIONS = 100000;
async function passwordHash(password,salt){const key=await crypto.subtle.importKey("raw",new TextEncoder().encode(password),"PBKDF2",false,["deriveBits"]);const bits=await crypto.subtle.deriveBits({name:"PBKDF2",salt:new TextEncoder().encode(salt),iterations:ADMIN_PASSWORD_ITERATIONS,hash:"SHA-256"},key,256);return hex(new Uint8Array(bits));}
async function createAdminSession(db,adminId){const token=randomHex(32),hash=await sha256Hex(token);await db.prepare("INSERT INTO admin_sessions (token_hash,admin_id,expires_at) VALUES (?,?,datetime('now','+12 hours'))").bind(hash,adminId).run();return token;}
async function currentAdmin(request,db){const token=adminCookie(request);if(!token)return null;const hash=await sha256Hex(token);return await db.prepare("SELECT a.id,a.username,a.email,a.role,a.created_at,a.last_login_at FROM admin_sessions s JOIN admin_accounts a ON a.id=s.admin_id WHERE s.token_hash=? AND s.expires_at>datetime('now') AND a.is_active=1").bind(hash).first()||null;}
async function adminAuthApi(request,env,path){
 const row=await env.DB.prepare("SELECT COUNT(*) AS total FROM admin_accounts").first(),setupRequired=(row?.total||0)===0;
 if(path==="/api/admin/auth/status"&&request.method==="GET")return json({ok:true,setupRequired});
 if(path==="/api/admin/auth/setup"&&request.method==="POST"){
  if(!setupRequired)return fail("Initial setup has already been completed.",409,"setup_closed");
  const b=await readJson(request),username=String(b.username||"").trim().toLowerCase(),email=String(b.email||"").trim().toLowerCase(),password=String(b.password||"");
  if(!/^[a-z0-9_.-]{3,32}$/.test(username))return fail("Username must be 3–32 characters and use letters, numbers, dots, underscores or hyphens.");
  if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)||email.length>254)return fail("Enter a valid email address.");
  if(password.length<12||password.length>128)return fail("Password must be at least 12 characters.");
  const salt=randomHex(16),hash=await passwordHash(password,salt),id=crypto.randomUUID();
  const result=await env.DB.prepare("INSERT INTO admin_accounts (id,username,email,password_hash,password_salt,role) SELECT ?,?,?,?,?,'super_admin' WHERE NOT EXISTS (SELECT 1 FROM admin_accounts)").bind(id,username,email,hash,salt).run();
  if(!result.meta?.changes)return fail("Initial setup has already been completed.",409,"setup_closed");
  const token=await createAdminSession(env.DB,id);return json({ok:true,admin:{id,username,email,role:"super_admin"}},201,{"set-cookie":adminCookieHeader(token)});
 }
 if(path==="/api/admin/auth/login"&&request.method==="POST"){
  const b=await readJson(request),username=String(b.username||"").trim().toLowerCase(),password=String(b.password||"");if(!username||!password)return fail("Enter your username and password.");
  const attempt=await env.DB.prepare("SELECT failed_attempts,locked_until FROM admin_login_attempts WHERE username=?").bind(username).first();
  if(attempt?.locked_until&&new Date(attempt.locked_until+"Z").getTime()>Date.now())return fail("Too many failed attempts. Try again in 15 minutes.",429,"login_locked");
  const a=await env.DB.prepare("SELECT id,username,email,password_hash,password_salt,role,is_active FROM admin_accounts WHERE username=? COLLATE NOCASE").bind(username).first();
  const candidate=await passwordHash(password,a?.password_salt||"fixed-dummy-salt");
  if(!a||!a.is_active||!safeEqual(candidate,a.password_hash)){await env.DB.prepare("INSERT INTO admin_login_attempts (username,failed_attempts,locked_until) VALUES (?,1,NULL) ON CONFLICT(username) DO UPDATE SET failed_attempts=failed_attempts+1,locked_until=CASE WHEN failed_attempts+1>=5 THEN datetime('now','+15 minutes') ELSE NULL END").bind(username).run();return fail("Incorrect username or password.",401,"invalid_credentials");}
  await env.DB.prepare("DELETE FROM admin_login_attempts WHERE username=?").bind(username).run();await env.DB.prepare("UPDATE admin_accounts SET last_login_at=strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE id=?").bind(a.id).run();
  const token=await createAdminSession(env.DB,a.id);return json({ok:true,admin:{id:a.id,username:a.username,email:a.email,role:a.role}},200,{"set-cookie":adminCookieHeader(token)});
 }
 if(path==="/api/admin/auth/logout"&&request.method==="POST"){const token=adminCookie(request);if(token)await env.DB.prepare("DELETE FROM admin_sessions WHERE token_hash=?").bind(await sha256Hex(token)).run();return json({ok:true},200,{"set-cookie":adminCookieHeader("",0)});}
 if(path==="/api/admin/auth/me"&&request.method==="GET"){const a=await currentAdmin(request,env.DB);return a?json({ok:true,admin:a}):fail("Please sign in.",401,"admin_unauthorized");}
 return null;
}

async function adminApi(request, env, path) {
  if(path.startsWith("/api/admin/auth/")){const response=await adminAuthApi(request,env,path);if(response)return response;}
  const admin=await currentAdmin(request,env.DB);
  if(!admin)return fail("Please sign in.",401,"admin_unauthorized");
  if (path === "/api/admin/notifications" && request.method === "GET") {
    const rows=await env.DB.prepare("SELECT title,body,created_at,COUNT(*) AS recipients FROM notifications WHERE type='announcement' GROUP BY title,body,created_at ORDER BY created_at DESC LIMIT 30").all();
    return json({ok:true,announcements:rows.results||[]});
  }
  if (path === "/api/admin/notifications/send" && request.method === "POST") {
    const body=await readJson(request);
    const title=String(body.title||"").trim();
    const message=String(body.body||"").trim();
    if(!title||title.length>120||!message||message.length>1000)return fail("Enter a title (max 120 characters) and message (max 1,000 characters).");
    const result=await env.DB.prepare(`INSERT INTO notifications (id,telegram_id,type,title,body)
      SELECT lower(hex(randomblob(16))),telegram_id,'announcement',?,? FROM users`).bind(title,message).run();
    return json({ok:true,sent:true,recipientCount:result.meta?.changes||0});
  }

  if(path==="/api/admin/broadcasts"&&request.method==="GET"){
    const rows=await env.DB.prepare("SELECT id,target,message,status,recipient_total,sent_count,failed_count,last_error,created_at,completed_at FROM telegram_broadcasts ORDER BY created_at DESC LIMIT 30").all();
    return json({ok:true,broadcasts:rows.results||[]});
  }
  if(path==="/api/admin/broadcasts"&&request.method==="POST"){
    if(!env.TELEGRAM_BOT_TOKEN)return fail("Telegram bot token is not configured.",503,"telegram_not_configured");
    const b=await readJson(request),target=String(b.target||""),message=String(b.message||"").trim();
    if(!["bot","channel"].includes(target))return fail("Choose a valid broadcast destination.");
    if(!message||message.length>4096)return fail("Enter a message between 1 and 4,096 characters.");
    const id=crypto.randomUUID();
    if(target==="channel"){
      const chatId=env.AIRDROP_CHANNEL_ID||"@boxearnofficial";
      const response=await fetch("https://api.telegram.org/bot"+env.TELEGRAM_BOT_TOKEN+"/sendMessage",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({chat_id:chatId,text:message,disable_web_page_preview:false})});
      const result=await response.json();
      if(!response.ok||!result?.ok)return fail(result?.description||"Telegram could not publish to the channel.",502,"telegram_broadcast_failed");
      await env.DB.prepare("INSERT INTO telegram_broadcasts (id,target,message,status,recipient_total,sent_count,created_by,completed_at) VALUES (?,'channel',?,'completed',1,1,?,strftime('%Y-%m-%dT%H:%M:%fZ','now'))").bind(id,message,admin.id).run();
      return json({ok:true,broadcast:{id,target,status:"completed",sentCount:1}});
    }
    const total=await env.DB.prepare("SELECT COUNT(*) AS total FROM users").first();
    await env.DB.prepare("INSERT INTO telegram_broadcasts (id,target,message,status,cursor_telegram_id,recipient_total,created_by) VALUES (?,'bot',?,'queued','0',?,?)").bind(id,message,total?.total||0,admin.id).run();
    return json({ok:true,broadcast:{id,target,status:"queued",recipientTotal:total?.total||0}});
  }

  if(path==="/api/admin/dashboard"&&request.method==="GET"){
   const [u,pt,pw,bal,ref,spin,air,active,series,recent]=await Promise.all([
    env.DB.prepare("SELECT COUNT(*) total,SUM(CASE WHEN date(created_at)=date('now') THEN 1 ELSE 0 END) today FROM users").first(),
    env.DB.prepare("SELECT COUNT(*) total FROM task_submissions WHERE status='pending'").first(),
    env.DB.prepare("SELECT COUNT(*) total FROM withdrawals WHERE status='pending'").first(),
    env.DB.prepare("SELECT COALESCE(SUM(balance_micro),0) micro,COALESCE(SUM(balance_bex),0) bex,COALESCE(SUM(balance_gram_micro),0) gram,COALESCE(SUM(boxes),0) boxes FROM users").first(),
    env.DB.prepare("SELECT COUNT(*) total,SUM(CASE WHEN status='qualified' THEN 1 ELSE 0 END) qualified FROM referrals").first(),
    env.DB.prepare("SELECT COUNT(*) total FROM daily_spins WHERE spin_date=?").bind(lagosDate()).first(),
    env.DB.prepare("SELECT COUNT(*) total FROM airdrop_participants").first(),
    env.DB.prepare("SELECT COUNT(*) total FROM tasks WHERE active=1").first(),
    env.DB.prepare("SELECT date(created_at) day,COUNT(*) total FROM users WHERE created_at>=datetime('now','-6 days') GROUP BY date(created_at) ORDER BY day").all(),
    env.DB.prepare("SELECT telegram_id,username,first_name,last_name,balance_bex,balance_gram_micro,boxes,created_at FROM users ORDER BY created_at DESC LIMIT 6").all()
   ]);
   return json({ok:true,dashboard:{users:u?.total||0,newUsersToday:u?.today||0,pendingTasks:pt?.total||0,pendingWithdrawals:pw?.total||0,balanceMicro:bal?.micro||0,balanceBex:bal?.bex||0,balanceGramMicro:bal?.gram||0,boxesOutstanding:bal?.boxes||0,referrals:ref?.total||0,qualifiedReferrals:ref?.qualified||0,spinsToday:spin?.total||0,airdropParticipants:air?.total||0,activeTasks:active?.total||0,userGrowth:series.results||[],recentUsers:recent.results||[]}});
  }
  if(path==="/api/admin/users"&&request.method==="GET"){
   const term=String(new URL(request.url).searchParams.get("q")||"").trim().replace(/[%_]/g,"");
   const q="%"+term+"%";
   const rows=await env.DB.prepare("SELECT telegram_id,username,first_name,last_name,balance_micro,balance_bex,balance_gram_micro,boxes,created_at FROM users WHERE (?='' OR telegram_id LIKE ? OR username LIKE ? OR first_name LIKE ? OR last_name LIKE ?) ORDER BY created_at DESC LIMIT 150").bind(term,q,q,q,q).all();
   return json({ok:true,users:rows.results||[]});
  }
  if(path==="/api/admin/referrals"&&request.method==="GET"){
   const term=String(new URL(request.url).searchParams.get("q")||"").trim().replace(/[%_]/g,"");
   const q="%"+term+"%";
   const [leaders,rows,summary]=await Promise.all([
    env.DB.prepare("SELECT i.telegram_id inviter_id,i.username inviter_username,i.first_name inviter_name,i.last_name inviter_last_name,i.created_at inviter_joined_at,COUNT(r.invitee_id) total_referrals,SUM(CASE WHEN r.status='qualified' THEN 1 ELSE 0 END) qualified_referrals,SUM(CASE WHEN r.status='pending' THEN 1 ELSE 0 END) pending_referrals,MAX(r.created_at) latest_referral FROM referrals r JOIN users i ON i.telegram_id=r.inviter_id WHERE (?='' OR i.telegram_id LIKE ? OR i.username LIKE ? OR i.first_name LIKE ? OR i.last_name LIKE ?) GROUP BY i.telegram_id ORDER BY qualified_referrals DESC,total_referrals DESC,latest_referral DESC LIMIT 250").bind(term,q,q,q,q).all(),
    env.DB.prepare("SELECT r.inviter_id,r.invitee_id,r.status,r.created_at,i.username inviter_username,i.first_name inviter_name,u.username invitee_username,u.first_name invitee_name,u.last_name invitee_last_name,u.created_at invitee_joined_at FROM referrals r LEFT JOIN users i ON i.telegram_id=r.inviter_id LEFT JOIN users u ON u.telegram_id=r.invitee_id WHERE (?='' OR r.inviter_id LIKE ? OR r.invitee_id LIKE ? OR i.username LIKE ? OR i.first_name LIKE ? OR u.username LIKE ? OR u.first_name LIKE ?) ORDER BY r.created_at DESC LIMIT 1000").bind(term,q,q,q,q,q,q).all(),
    env.DB.prepare("SELECT COUNT(*) total,SUM(CASE WHEN status='qualified' THEN 1 ELSE 0 END) qualified,SUM(CASE WHEN status='pending' THEN 1 ELSE 0 END) pending,COUNT(DISTINCT inviter_id) inviters FROM referrals").first()
   ]);
   return json({ok:true,leaders:leaders.results||[],referrals:rows.results||[],stats:{total:summary?.total||0,qualified:summary?.qualified||0,pending:summary?.pending||0,activeReferrers:summary?.inviters||0}});
  }
  if(path==="/api/admin/growth"&&request.method==="GET"){
   const [totals,daily,programs,tasks,spins,boxes]=await Promise.all([
    env.DB.prepare("SELECT (SELECT COUNT(*) FROM users) users,(SELECT COUNT(*) FROM referrals) referrals,(SELECT COUNT(*) FROM referrals WHERE status='qualified') qualified,(SELECT COUNT(*) FROM users WHERE referred_by IS NULL) direct_users,(SELECT COUNT(DISTINCT inviter_id) FROM referrals) active_referrers").first(),
    env.DB.prepare("SELECT date(u.created_at) day,COUNT(*) users,SUM(CASE WHEN u.referred_by IS NOT NULL THEN 1 ELSE 0 END) referred,SUM(CASE WHEN u.referred_by IS NULL THEN 1 ELSE 0 END) direct FROM users u WHERE u.created_at>=datetime('now','-29 days') GROUP BY date(u.created_at) ORDER BY day").all(),
    env.DB.prepare("SELECT (SELECT COUNT(*) FROM ad_events) ad_views,(SELECT COUNT(DISTINCT telegram_id) FROM ad_events) ad_users,(SELECT COUNT(*) FROM task_submissions WHERE status='approved') approved_tasks,(SELECT COUNT(DISTINCT telegram_id) FROM task_submissions WHERE status='approved') task_users,(SELECT COUNT(*) FROM daily_spins) spins,(SELECT COUNT(DISTINCT telegram_id) FROM daily_spins) spin_users,(SELECT COUNT(*) FROM ledger WHERE event_type='box_opened') boxes_opened").first(),
    env.DB.prepare("SELECT t.id,t.title,COUNT(s.id) submissions,SUM(CASE WHEN s.status='approved' THEN 1 ELSE 0 END) approved,COUNT(DISTINCT s.telegram_id) participants FROM tasks t LEFT JOIN task_submissions s ON s.task_id=t.id GROUP BY t.id,t.title ORDER BY participants DESC,approved DESC LIMIT 20").all(),
    env.DB.prepare("SELECT reward_type,COUNT(*) total FROM daily_spins GROUP BY reward_type ORDER BY total DESC").all(),
    env.DB.prepare("SELECT COUNT(*) total,COUNT(DISTINCT telegram_id) users FROM ledger WHERE event_type='box_opened'").first()
   ]);
   const funnel=await env.DB.prepare("SELECT SUM(CASE WHEN COALESCE(u.verified_ad_views,0)+(SELECT COUNT(*) FROM task_submissions t WHERE t.telegram_id=r.invitee_id AND t.status='approved')=0 THEN 1 ELSE 0 END) zero_actions, SUM(CASE WHEN COALESCE(u.verified_ad_views,0)+(SELECT COUNT(*) FROM task_submissions t WHERE t.telegram_id=r.invitee_id AND t.status='approved')=1 THEN 1 ELSE 0 END) one_action FROM referrals r LEFT JOIN users u ON u.telegram_id=r.invitee_id WHERE r.status='pending'").first();
   const total=totals?.users||0,qualified=totals?.qualified||0,referrals=totals?.referrals||0;
   return json({ok:true,growth:{activity,retention,users:total,referrals,qualified,funnel:{zeroActions:funnel?.zero_actions||0,oneAction:funnel?.one_action||0},directUsers:totals?.direct_users||0,activeReferrers:totals?.active_referrers||0,referralConversion:referrals?qualified/referrals*100:0,referralShare:total?(referrals/total)*100:0,daily:daily.results||[],programs:{...(programs||{}),boxesOpened:boxes?.total||0,boxOpeners:boxes?.users||0},tasks:tasks.results||[],spinBreakdown:spins.results||[]}});
  }
  if(path==="/api/admin/ledger"&&request.method==="GET"){
   const rows=await env.DB.prepare("SELECT l.id,l.telegram_id,l.event_type,l.amount_micro,l.amount_bex,l.amount_gram_micro,l.boxes_delta,l.spins_delta,l.reference,l.created_at,u.username,u.first_name FROM ledger l LEFT JOIN users u ON u.telegram_id=l.telegram_id ORDER BY l.created_at DESC LIMIT 100").all();return json({ok:true,entries:rows.results||[]});
  }
  if(path==="/api/admin/admins"&&request.method==="GET"){
   if(admin.role!=="super_admin")return fail("Only the Super Admin can manage admin accounts.",403,"forbidden");
   const rows=await env.DB.prepare("SELECT id,username,email,role,is_active,created_at,last_login_at FROM admin_accounts ORDER BY created_at").all();return json({ok:true,admins:rows.results||[]});
  }
  if(path==="/api/admin/admins"&&request.method==="POST"){
   if(admin.role!=="super_admin")return fail("Only the Super Admin can create admin accounts.",403,"forbidden");
   const b=await readJson(request),username=String(b.username||"").trim().toLowerCase(),email=String(b.email||"").trim().toLowerCase(),password=String(b.password||"");
   if(!/^[a-z0-9_.-]{3,32}$/.test(username)||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)||password.length<12||password.length>128)return fail("Enter a valid username, email and password (minimum 12 characters).");
   const salt=randomHex(16),hash=await passwordHash(password,salt),id=crypto.randomUUID();
   try{await env.DB.prepare("INSERT INTO admin_accounts (id,username,email,password_hash,password_salt,role) VALUES (?,?,?,?,?,'admin')").bind(id,username,email,hash,salt).run();}catch{return fail("That username or email address is already in use.",409,"admin_exists");}
   return json({ok:true,admin:{id,username,email,role:"admin",is_active:1}},201);
  }
  if(path==="/api/admin/admins/status"&&request.method==="POST"){
   if(admin.role!=="super_admin")return fail("Only the Super Admin can manage admin accounts.",403,"forbidden");
   const b=await readJson(request);if(b.id===admin.id)return fail("You cannot disable your own account.");
   const target=await env.DB.prepare("SELECT role FROM admin_accounts WHERE id=?").bind(b.id||"").first();
   if(!target||target.role==="super_admin"||typeof b.active!=="boolean")return fail("Admin account not found or cannot be changed.",404);
   await env.DB.prepare("UPDATE admin_accounts SET is_active=? WHERE id=?").bind(b.active?1:0,b.id).run();if(!b.active)await env.DB.prepare("DELETE FROM admin_sessions WHERE admin_id=?").bind(b.id).run();return json({ok:true});
  }
  if (path === "/api/admin/tasks/status" && request.method === "POST") {
    const body = await readJson(request);
    const id = String(body.id || "").trim();
    if (!/^[a-z0-9_-]{3,60}$/.test(id) || typeof body.active !== "boolean") return fail("Choose a valid task and status.");
    const result = await env.DB.prepare("UPDATE tasks SET active=? WHERE id=?").bind(body.active ? 1 : 0, id).run();
    if (!result.meta?.changes) return fail("Task not found.", 404, "task_not_found");
    const task = await env.DB.prepare("SELECT id,title,description,reward_bex,task_type,active FROM tasks WHERE id=?").bind(id).first();
    return json({ ok: true, task });
  }
  if (path === "/api/admin/tasks" && request.method === "GET") {
    const rows = await env.DB.prepare("SELECT id,title,description,reward_bex,task_type,active,created_at FROM tasks ORDER BY created_at DESC").all();
    return json({ ok: true, tasks: rows.results || [] });
  }
  if (path === "/api/admin/tasks" && request.method === "POST") {
    const body = await readJson(request);
    const id = String(body.id || "").trim().toLowerCase();
    const title = String(body.title || "").trim();
    const description = String(body.description || "").trim();
    const rewardBex=Number(body.rewardBex??body.reward_boxes??body.rewardBoxes);
    if(!/^[a-z0-9_-]{3,60}$/.test(id)||!title||title.length>120||!description||description.length>600||!Number.isInteger(rewardBex)||rewardBex<1||rewardBex>1000000)return fail("Provide a valid task ID, title, description and BEX reward between 1 and 1,000,000.");
    await env.DB.prepare("INSERT INTO tasks (id,title,description,reward_bex,reward_boxes,task_type,active) VALUES (?,?,?,?,1,?,1) ON CONFLICT(id) DO UPDATE SET title=excluded.title,description=excluded.description,reward_bex=excluded.reward_bex,reward_boxes=1,task_type=excluded.task_type,active=1").bind(id,title,description,rewardBex,String(body.taskType||"manual").slice(0,30)).run();
    return json({ok:true,task:{id,title,description,rewardBex,active:true}},201);
  }
  if (path === "/api/admin/tasks/reject" && request.method === "POST") {
    const body = await readJson(request);
    const result = await env.DB.prepare("UPDATE task_submissions SET status='rejected', reviewed_at=strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE id=? AND status='pending'")
      .bind(body.submissionId || "").run();
    if (!result.meta?.changes) return fail("Pending submission not found or already reviewed.", 404, "submission_not_found");
    return json({ ok: true, rejected: true });
  }
  if (path === "/api/admin/submissions" && request.method === "GET") {
    const rows = await env.DB.prepare("SELECT s.id, s.telegram_id, s.task_id, s.proof, s.created_at, t.title, t.reward_bex FROM task_submissions s JOIN tasks t ON t.id=s.task_id WHERE s.status='pending' ORDER BY s.created_at LIMIT 100").all();
    return json({ ok: true, submissions: rows.results || [] });
  }
  if (path === "/api/admin/withdrawals" && request.method === "GET") {
    const rows = await env.DB.prepare("SELECT id, telegram_id, amount_micro, wallet_address, network, created_at FROM withdrawals WHERE status='pending' ORDER BY created_at LIMIT 100").all();
    return json({ ok: true, withdrawals: rows.results || [] });
  }
  if (path === "/api/admin/tasks/approve" && request.method === "POST") {
    const body = await readJson(request);
    const submission=await env.DB.prepare("SELECT s.id,s.telegram_id,s.task_id,t.reward_bex FROM task_submissions s JOIN tasks t ON t.id=s.task_id WHERE s.id=? AND s.status='pending'").bind(body.submissionId||"").first();
    if(!submission)return fail("Pending submission not found.",404,"submission_not_found");
    const results=await env.DB.batch([
      env.DB.prepare("UPDATE task_submissions SET status='approved',reviewed_at=strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE id=? AND status='pending'").bind(submission.id),
      env.DB.prepare("UPDATE users SET balance_bex=balance_bex+? WHERE telegram_id=? AND changes()=1").bind(submission.reward_bex,submission.telegram_id),
      env.DB.prepare("INSERT INTO ledger (id,telegram_id,event_type,amount_bex,reference,metadata) SELECT ?,?,'task_approved',?,?,? WHERE changes()=1").bind(crypto.randomUUID(),submission.telegram_id,submission.reward_bex,`task:${submission.id}`,JSON.stringify({taskId:submission.task_id}))
    ]);
    if(!results[0]?.meta?.changes)return fail("This submission was already reviewed.",409,"already_reviewed");
    const referralQualification=await qualifyReferral(env.DB,submission.telegram_id);
    return json({ok:true,approved:true,bexAwarded:submission.reward_bex,referralQualified:referralQualification.qualified,referralGramAwardedMicro:referralQualification.gramAwardedMicro||0});
  }
  if (path === "/api/admin/withdrawals/decision" && request.method === "POST") {
    const body = await readJson(request);
    if (!["approved", "rejected"].includes(body.decision)) return fail("Decision must be approved or rejected.");
    const withdrawal = await env.DB.prepare("SELECT id,telegram_id,amount_micro FROM withdrawals WHERE id=? AND status='pending'").bind(body.withdrawalId || "").first();
    if (!withdrawal) return fail("Pending withdrawal not found.", 404, "withdrawal_not_found");
    const statements = [env.DB.prepare("UPDATE withdrawals SET status=?, reviewed_at=strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE id=? AND status='pending'").bind(body.decision, withdrawal.id)];
    if (body.decision === "rejected") {
      statements.push(env.DB.prepare("UPDATE users SET balance_micro=balance_micro+? WHERE telegram_id=? AND changes()=1").bind(withdrawal.amount_micro, withdrawal.telegram_id));
      statements.push(env.DB.prepare("INSERT INTO ledger (id,telegram_id,event_type,amount_micro,reference,metadata) SELECT ?,?,'withdrawal_refund',?,?,? WHERE changes()=1")
        .bind(crypto.randomUUID(), withdrawal.telegram_id, withdrawal.amount_micro, `withdrawal-refund:${withdrawal.id}`, JSON.stringify({ withdrawalId: withdrawal.id })));
    }
    const results = await env.DB.batch(statements);
    if (!results[0]?.meta?.changes) return fail("This withdrawal was already reviewed.", 409, "already_reviewed");
    return json({ ok: true, status: body.decision });
  }
  return fail("Admin route not found.", 404, "not_found");
}
async function processTelegramBroadcasts(env) {
  if(!env.DB||!env.TELEGRAM_BOT_TOKEN)return;
  const job=await env.DB.prepare("SELECT * FROM telegram_broadcasts WHERE target='bot' AND status IN ('queued','sending') ORDER BY created_at LIMIT 1").first();
  if(!job)return;
  await env.DB.prepare("UPDATE telegram_broadcasts SET status='sending' WHERE id=?").bind(job.id).run();
  const batch=await env.DB.prepare("SELECT telegram_id FROM users WHERE CAST(telegram_id AS INTEGER)>CAST(? AS INTEGER) ORDER BY CAST(telegram_id AS INTEGER) LIMIT 20").bind(job.cursor_telegram_id||"0").all();
  const recipients=batch.results||[];
  if(!recipients.length){
    await env.DB.prepare("UPDATE telegram_broadcasts SET status='completed',completed_at=strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE id=?").bind(job.id).run();
    return;
  }
  const outcomes=await Promise.all(recipients.map(async user=>{
    try{
      const response=await fetch("https://api.telegram.org/bot"+env.TELEGRAM_BOT_TOKEN+"/sendMessage",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({chat_id:user.telegram_id,text:job.message,disable_web_page_preview:false})});
      const result=await response.json();
      return {ok:response.ok&&result?.ok===true,error:result?.description||""};
    }catch(error){return {ok:false,error:error?.message||"Telegram request failed."};}
  }));
  const sent=outcomes.filter(x=>x.ok).length,failed=outcomes.length-sent;
  const lastError=outcomes.find(x=>!x.ok)?.error||null;
  const cursor=recipients[recipients.length-1].telegram_id;
  await env.DB.prepare("UPDATE telegram_broadcasts SET cursor_telegram_id=?,sent_count=sent_count+?,failed_count=failed_count+?,last_error=? WHERE id=?").bind(cursor,sent,failed,lastError,job.id).run();
}

async function ensureTelegramWebhook(env) {
  if (!env.TELEGRAM_BOT_TOKEN) {
    console.warn("BOX EARN Telegram webhook auto-registration skipped: bot token is not configured.");
    return { ok: false, reason: "telegram_not_configured" };
  }
  const webhookUrl = "https://boxearnrobot.switchgisty.workers.dev/api/webhooks/telegram";
  const apiBase = "https://api.telegram.org/bot" + env.TELEGRAM_BOT_TOKEN + "/";
  // Inline mode is enabled manually in BotFather with /setinline; this Worker
  // only registers the inline_query update type and answers those queries.
  const infoResponse = await fetch(apiBase + "getWebhookInfo");
  const info = await infoResponse.json();
  if (!infoResponse.ok || !info?.ok) {
    throw new Error(info?.description || "Telegram getWebhookInfo failed.");
  }
  const allowedUpdates = info.result?.allowed_updates;
  const receivesMessages = !Array.isArray(allowedUpdates) || (allowedUpdates.includes("message") && allowedUpdates.includes("inline_query"));
  if (info.result?.url === webhookUrl && receivesMessages) {
    return { ok: true, configured: true, changed: false, pendingUpdateCount: info.result.pending_update_count || 0 };
  }
  const setResponse = await fetch(apiBase + "setWebhook", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      url: webhookUrl,
      allowed_updates: ["message", "inline_query"],
      max_connections: 20
    })
  });
  const setResult = await setResponse.json();
  if (!setResponse.ok || !setResult?.ok) {
    throw new Error(setResult?.description || "Telegram setWebhook failed.");
  }
  console.log("BOX EARN Telegram webhook registered:", webhookUrl);
  return { ok: true, configured: true, changed: true };
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === "/api/webhooks/telegram" && request.method === "POST") {
      try { return await telegramWebhook(request, env); }
      catch (error) { return fail(error.message || "Telegram webhook failed.", 500, "telegram_webhook_error"); }
    }
    if (url.pathname.startsWith("/api/admin/")) {
      if (!env.DB) return fail("Database is not configured.", 503, "database_not_configured");
      try { return await adminApi(request, env, url.pathname); }
      catch (error) { return fail(error.message || "Admin request failed.", error.status || 500, error.code || "admin_error"); }
    }
    if (url.pathname.startsWith("/api/")) {
      try {
        const response = await api(request, env);
        if (response) return response;
      } catch (error) {
        return fail(error.message || "Request failed.", error.status || 500, error.code || "server_error");
      }
    }
    return env.ASSETS.fetch(request);
  },
  async scheduled(controller, env, ctx) {
    ctx.waitUntil(Promise.all([
      ensureTelegramWebhook(env).catch((error) => {
        console.error("BOX EARN Telegram webhook auto-registration failed:", error?.message || error);
      }),
      processTelegramBroadcasts(env).catch((error) => {
        console.error("BOX EARN Telegram broadcast processing failed:", error?.message || error);
      })
    ]));
  }
};
