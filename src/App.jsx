import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  ArrowDownToLine, ArrowRight, ArrowUpRight, Bell, Briefcase, CalendarCheck2, Check,
  CheckCircle2, ChevronRight, CircleHelp, Coins, Copy, Droplet, Gift, History, Home, Infinity,
  Link2, LockKeyhole, LogOut, Megaphone, PlayCircle, Rocket, Settings, ShieldCheck, Sparkles,
  Target, Ticket, UserRound, Users, Wallet, X, Facebook, Send, Youtube, Instagram, Volume2, VolumeX
} from "lucide-react";
import { apiRequest, authenticate } from "./api.js";
import OnboardingFlow from "./Onboarding.jsx";
import BoxArtwork from "./BoxArtwork.jsx";
import confetti from "canvas-confetti";
import { hasMonetagZone, playRewardedAd } from "./monetag.js";

export function CreatorCreditsPopup() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => setOpen(true), 10000);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!open) return undefined;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = event => {
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  if (!open) return null;

  const services = [
    { title: "Telegram bots & Mini Apps", description: "Custom Telegram experiences built around your idea." },
    { title: "Websites & web applications", description: "Modern, responsive websites and useful web platforms." },
    { title: "Automation & integrations", description: "Connect tools and simplify repetitive work." },
    { title: "Custom development & source code", description: "Purpose-built software and project source code." }
  ];

  return createPortal(
    <div className="creator-credits-backdrop">
      <style>{`
        .creator-credits-backdrop{position:fixed;inset:0;z-index:2147483000;display:grid;place-items:center;padding:16px;background:rgba(2,10,7,.82);backdrop-filter:blur(13px);-webkit-backdrop-filter:blur(13px);overflow-y:auto}
        .creator-credits-card{position:relative;box-sizing:border-box;width:min(100%,440px);max-height:calc(100dvh - 32px);overflow-y:auto;padding:25px 23px 22px;border:1px solid rgba(220,190,116,.55);border-radius:26px;background:radial-gradient(ellipse at 100% 0%,rgba(201,165,83,.17),transparent 38%),linear-gradient(145deg,#172d24 0%,#0b1713 58%,#101f19 100%);color:#f5f4eb;box-shadow:0 28px 90px rgba(0,0,0,.68),inset 0 1px rgba(255,255,255,.07);animation:creatorCreditsIn .32s cubic-bezier(.2,.8,.2,1)}
        @keyframes creatorCreditsIn{from{opacity:0;transform:translateY(15px) scale(.975)}to{opacity:1;transform:translateY(0) scale(1)}}
        .creator-credits-close{position:absolute;top:13px;right:13px;width:36px;height:36px;display:grid;place-items:center;border:1px solid rgba(255,255,255,.12);border-radius:12px;background:rgba(255,255,255,.06);color:#e8e2d2;cursor:pointer}
        .creator-credits-accent{height:4px;margin:0 48px 21px 0;border-radius:9px;background:linear-gradient(90deg,#45c58a,#d8b76c,#f0dfaa)}
        .creator-credits-brand{display:flex;align-items:center;gap:13px}
        .creator-credits-mark{width:49px;height:49px;flex:0 0 49px;display:grid;place-items:center;border:1px solid rgba(232,199,125,.45);border-radius:16px;background:linear-gradient(145deg,#f0d58c,#a77b37);color:#14251c;box-shadow:0 8px 24px rgba(204,164,85,.2)}
        .creator-credits-kicker{display:block;margin-bottom:4px;color:#e6c77e;font-size:10px;font-weight:800;letter-spacing:1.55px}
        .creator-credits-title{margin:0;font-size:23px;line-height:1.16;letter-spacing:-.55px}
        .creator-credits-intro{margin:21px 0 17px;color:#d7e0d8;font-size:14px;line-height:1.55}
        .creator-credits-intro strong{color:#fff5dc}
        .creator-credits-services{display:grid;gap:9px;margin:0 0 19px}
        .creator-credits-service{display:flex;gap:11px;align-items:flex-start;padding:11px 12px;border:1px solid rgba(185,211,190,.12);border-radius:14px;background:rgba(255,255,255,.035)}
        .creator-credits-check{width:23px;height:23px;flex:0 0 23px;display:grid;place-items:center;border-radius:8px;background:rgba(76,194,135,.14);color:#7fe0a9;font-size:14px;font-weight:900}
        .creator-credits-service b{display:block;margin:1px 0 3px;color:#f3e8c9;font-size:13px}
        .creator-credits-service span{display:block;color:#b8c8bd;font-size:11.5px;line-height:1.4}
        .creator-credits-cta{display:flex;min-height:49px;box-sizing:border-box;align-items:center;justify-content:center;gap:10px;padding:13px 16px;border:0;border-radius:15px;background:#229ED9;color:white;text-decoration:none;font-size:14px;font-weight:800;box-shadow:0 8px 24px rgba(34,158,217,.22);transition:transform .18s,filter .18s}
        .creator-credits-cta:hover{filter:brightness(1.08);transform:translateY(-1px)}
        .creator-credits-foot{margin:13px 0 0;text-align:center;color:#94a99b;font-size:11px;line-height:1.45}
        @media(max-width:380px){.creator-credits-card{padding:21px 17px 18px;border-radius:22px}.creator-credits-title{font-size:21px}.creator-credits-intro{font-size:13px}}
        @media(prefers-reduced-motion:reduce){.creator-credits-card{animation:none}.creator-credits-cta{transition:none}}
      `}</style>
      <section className="creator-credits-card" role="dialog" aria-modal="true" aria-labelledby="creator-credits-title">
        <button className="creator-credits-close" type="button" aria-label="Close creator information" onClick={() => setOpen(false)}>
          <X size={19}/>
        </button>
        <div className="creator-credits-accent"/>
        <div className="creator-credits-brand">
          <span className="creator-credits-mark"><Gift size={25}/></span>
          <div>
            <span className="creator-credits-kicker">BOX EARN · CREATOR</span>
            <h2 className="creator-credits-title" id="creator-credits-title">This Telegram bot is built by @dondeev</h2>
          </div>
        </div>
        <p className="creator-credits-intro"><strong>Have an idea you want to bring to life?</strong><br/>I build digital products and custom technology for people and businesses.</p>
        <div className="creator-credits-services">
          {services.map(service => <div className="creator-credits-service" key={service.title}>
            <span className="creator-credits-check">✓</span>
            <div><b>{service.title}</b><span>{service.description}</span></div>
          </div>)}
        </div>
        <a className="creator-credits-cta" href="https://t.me/dondeev" target="_blank" rel="noopener noreferrer">
          <svg width="19" height="19" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path fill="currentColor" d="M21.8 4.3 18.6 20c-.24 1.1-.88 1.36-1.78.85l-4.93-3.63-2.38 2.3c-.27.27-.5.5-1.02.5l.36-5.02 9.14-8.26c.4-.36-.09-.56-.62-.2L6.07 13.7l-4.82-1.5c-1.05-.33-1.07-1.05.22-1.56L20.3 3.2c.87-.32 1.63.21 1.5 1.1Z"/></svg>
          Message me on Telegram
          <ArrowUpRight size={16}/>
        </a>
        <p className="creator-credits-foot">Let’s build something great together.</p>
      </section>
    </div>,
    document.body
  );
}

function AirdropIcon({ size = 20, className = "" }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
    <path d="M3.2 9.1a8.8 8.8 0 0 1 17.6 0"/>
    <path d="M3.2 9.1c2.1 0 3.2-1.1 4.4-2.1 1.2 1 2.8 1.7 4.4 1.7s3.2-.7 4.4-1.7c1.2 1 2.3 2.1 4.4 2.1"/>
    <path d="m5.2 9.1 5.1 6.1M18.8 9.1l-5.1 6.1M12 9v6.2"/>
    <path d="M8 15.3h8v6H8zM8 17.7h8M12 15.3v6"/>
    <path d="m10 15.3-.8-1.2a1.6 1.6 0 0 1 2.8-.1 1.6 1.6 0 0 1 2.8.1l-.8 1.2"/>
  </svg>;
}

function GramIcon({ size = 18, className = "" }) {
  return <img className={"gram-token-icon "+className} src="/assets/gram/gram_diamond_mark.svg" width={size} height={size} alt="GRAM token logo" loading="lazy"/>;
}

function getAvailableDailySpins(spinInfo) {
  if (!spinInfo?.canSpin) return 0;
  const extraSpins = Math.max(0, Number(spinInfo.testSpinsRemaining || 0));
  const dailySpin = spinInfo.lastSpin ? 0 : 1;
  return extraSpins + dailySpin;
}
function formatSlotGram(value) {
  return Number(value).toFixed(3).replace(/\.?0+$/, "");
}
function createDailySpinSymbols() {
  return [{type:"gram"},{type:"bex"},{type:"box"},{type:"none"}];
}
function SlotPrizeSymbol({ symbol, result = false }) {
  if (!symbol) return null;
  if (symbol.type === "none") return <span className={"slot-prize-none"+(result?" is-result":"")}>NO WIN</span>;
  const icon = symbol.type === "gram" ? <GramIcon size={result?34:29}/> : symbol.type === "bex" ? <Coins size={result?34:29} strokeWidth={2.2}/> : <Gift size={result?34:29} strokeWidth={2.2}/>;
  return <span className={"slot-prize-symbol slot-prize-"+symbol.type+(result?" is-result":"")}>{icon}</span>;
}
function DailySpinReel({ symbols, reelRef, column }) {
  return <div className="daily-spin-reel-column" aria-label={'Reel ' + (column + 1)}>
    <div className="daily-spin-reel-track" ref={reelRef}>
      {symbols.map((symbol,index)=><div className={'daily-spin-reel-track-cell ' + (index===symbols.length-2?'is-winning-row':'')} key={index}><SlotPrizeSymbol symbol={symbol}/></div>)}
    </div>
  </div>;
}
const navItems = [
  { id: "home", label: "Home", Icon: Home },
  { id: "tasks", label: "Tasks", Icon: Target },
  { id: "boxes", label: "Boxes", Icon: Gift },
  { id: "invite", label: "Invite", Icon: Users },
  { id: "airdrop", label: "Airdrop", Icon: AirdropIcon }
];

function Brand() {
  return <div className="brand" aria-label="BOX EARN"><img src="/assets/boxearn/310112-removebg-preview.png" alt="BOX EARN" /></div>;
}
function NotificationCenter({ notifications, unreadCount, open, onToggle, onRead, onDismiss, onNavigate, loading }) {
  function activateNotification(item) {
    if (!item.readAt) onRead(item.id);
    if (item.type === "boxes" || item.type === "daily_reminder" || item.title === "Daily Spin available" || item.title === "Daily check-in available") {
      onToggle();
      onNavigate(item.type === "boxes" || item.title === "Daily Spin available" ? "boxes" : "home");
    }
  }
  return <div className="notification-center">
    <button className={"topbar-notification-button"+(unreadCount?" has-unread":"")} type="button" aria-label={"Notifications"+(unreadCount?", "+unreadCount+" unread":"")} aria-expanded={open} onClick={onToggle}>
      <Bell size={21}/>{unreadCount>0&&<span className="notification-count">{unreadCount>99?"99+":unreadCount}</span>}
    </button>
    {open&&<div className="notification-panel" role="dialog" aria-label="Notifications">
      <div className="notification-panel-head"><div><span className="eyebrow">BOX EARN UPDATES</span><h2>Notifications</h2></div><button type="button" aria-label="Close notifications" onClick={onToggle}><X size={17}/></button></div>
      <div className="notification-list">
        {loading?<div className="notification-empty">Loading notifications…</div>:notifications.length===0?<div className="notification-empty"><Bell size={22}/><b>You’re all caught up</b><span>New BOX EARN updates will appear here.</span></div>:notifications.map(item=><div key={item.id} className="notification-item-row">
          <button type="button" className={"notification-item"+(!item.readAt?" is-unread":"")} onClick={()=>activateNotification(item)}>
            <span className="notification-item-icon">{item.type==="boxes"||item.type==="welcome_gift"?<Gift size={17}/>:<Megaphone size={17}/>}</span><span className="notification-item-copy"><b>{item.title}</b><span>{item.body}</span>{(item.type==="boxes"||item.type==="daily_reminder"||item.title==="Daily Spin available"||item.title==="Daily check-in available")&&<strong className="notification-item-action">{item.type==="boxes"?"OPEN BOXES":"OPEN ACTIVITY"} <ArrowRight size={13}/></strong>}<small>{new Date(item.createdAt).toLocaleString("en-NG",{dateStyle:"medium",timeStyle:"short"})}</small></span>{!item.readAt&&<i aria-label="Unread"/>}
          </button>
          <button type="button" className="notification-dismiss" aria-label="Dismiss notification" title="Dismiss notification" onClick={()=>onDismiss(item.id)}><X size={14}/></button>
        </div>)}
      </div>
    </div>}
  </div>;
}


function SectionTitle({ eyebrow, title, action, onAction }) {
  return <div className="section-title"><div><span className="eyebrow">{eyebrow}</span><h2>{title}</h2></div>{action && <button className="text-action" onClick={onAction}>{action}<ArrowRight size={15}/></button>}</div>;
}

function HomePage({ user, referralStats, checkedIn, checkinDay, onNavigate, onCheckIn, checkingIn, spinInfo, adStats, onOpenWithdraw }) {
  const nextDay = checkinDay;
  const weekStart=Math.floor((nextDay-1)/7)*7+1;
  const visibleDays=Array.from({length:Math.min(7,41-weekStart)},(_,i)=>weekStart+i);
  const bexReward=day=>25+(day-1)*5;
  const boxReward=day=>day%5===0?1:0;
  const todayBoxes=boxReward(nextDay);
  const localHour=new Date().getHours();
  const timeGreeting=localHour>=5&&localHour<12?"morning":localHour>=12&&localHour<17?"afternoon":"evening";
  const displayName=String(user?.firstName||"").trim().split(/\\s+/)[0];
  return <div className="page-content home-page">
    <div className="welcome-row"><div><h1>Good {timeGreeting}{displayName&&<>, <span className="welcome-name">{displayName}</span></>}<span className="green-dot">.</span></h1><p className="muted">Welcome back.</p>{(referralStats?.qualified||0)>=5&&<span className={"home-status-badge "+((referralStats?.qualified||0)>=10?"legend":"partner")}>{(referralStats?.qualified||0)>=10?"BOX N LEGEND":"GROWTH PARTNER"}</span>}</div></div>
    <section className="balance-card" aria-label="Your token balances">
      <div className="balance-card-top"><span className="balance-caption"><Wallet size={14}/> YOUR TOKEN BALANCES</span><span className="secure-label"><ShieldCheck size={13}/> SECURE WALLET</span></div>
      <div className="balance-assets">
        <div className="balance-asset balance-asset-bex">
          <span className="balance-asset-label">BEX BALANCE</span>
          <div className="balance-asset-value"><span className="balance-bex-icon"><Coins size={21} strokeWidth={2.1}/></span><strong>{Number(user?.balanceBex || 0).toLocaleString()}</strong><span className="balance-asset-unit">BEX</span></div>
        </div>
        <span className="balance-assets-divider" aria-hidden="true"/>
        <div className="balance-asset balance-asset-gram">
          <span className="balance-asset-label">GRAM BALANCE</span>
          <div className="balance-asset-value"><GramIcon size={25}/><strong>{Number(user?.balanceGram || 0).toLocaleString(undefined,{minimumFractionDigits:0,maximumFractionDigits:3})}</strong><span className="balance-asset-unit">GRAM</span></div>
        </div>
      </div>
      <div className="balance-withdraw-row">
        <span><LockKeyhole size={13}/> WALLET DISTRIBUTION SCHEDULED</span>
        <button type="button" className="balance-withdraw-button" onClick={onOpenWithdraw}><LockKeyhole size={14}/> Withdraw <ArrowRight size={14}/></button>
      </div>
      <div className="balance-orb" />
    </section>
    <section className="checkin-card"><div className="checkin-head"><div className="checkin-icon"><CalendarCheck2 size={18}/></div><div><span className="eyebrow">DAILY REWARD</span><h3>Daily check-in</h3></div><span className="streak-pill">DAY {nextDay} OF 40</span></div>
      <div className="checkin-reward-summary"><span>DAILY BEX <b>+{bexReward(nextDay)} BEX</b></span><span>BOX MILESTONE <b>{todayBoxes?"+"+todayBoxes+" BOX"+(todayBoxes===1?"":"ES"):"1 BOX EVERY 5 DAYS"}</b></span></div>
      <div className="checkin-days">{visibleDays.map(day=><div className={"day-reward "+(day===nextDay?"today ":"")+(checkedIn&&day===nextDay?"claimed":"")+(day<nextDay||(checkedIn&&day===nextDay)?" completed":"")} key={day}><span>DAY {day}</span><strong>+{bexReward(day)}</strong><small>BEX</small>{boxReward(day)>0&&<em>+{boxReward(day)} BOX{boxReward(day)===1?"":"ES"}</em>}{(day<nextDay||(checkedIn&&day===nextDay))&&<i><Check size={11}/></i>}</div>)}</div>
      <button className={"primary-button checkin-button "+(checkedIn?"button-done":"")} onClick={onCheckIn} disabled={checkedIn||checkingIn}>{checkedIn?<><CheckCircle2 size={17}/> Checked in today</>:checkingIn?"Claiming reward…":<>Claim +{bexReward(nextDay)} BEX{todayBoxes>0?" + "+todayBoxes+" "+(todayBoxes===1?"box":"boxes"):""} <ArrowRight size={16}/></>}</button>
      <p className="fine-print">Keep your streak for 40 days. Box bonuses unlock every 5 days.</p>
    </section>
    <section className="mystery-section"><SectionTitle eyebrow="A LITTLE MYSTERY. A REAL REWARD." title="Your mystery boxes" action="View all" onAction={() => onNavigate("boxes")}/>
      <div className="mystery-card"><div className="mystery-copy"><span className="limited-tag"><Sparkles size={12}/> THE BOX EXPERIENCE</span><h3>Something good<br/>is inside.</h3><p>Open a box to reveal your reward.</p><button className="dark-button" onClick={() => onNavigate("boxes")}>Explore boxes <ArrowUpRight size={15}/></button></div><BoxArtwork boxCount={user?.boxes ?? 0}/></div>
    </section>
    <section className="earn-section"><SectionTitle eyebrow="KEEP YOUR MOMENTUM" title="Ways to earn" action="All tasks" onAction={() => onNavigate("tasks")}/>
      {adStats && Number(adStats.verifiedViews||0)<2&&<div className="earn-row"><span className="earn-icon cyan-bg"><Target size={19}/></span><div><b>Start earning</b><small>Verified ad views: {Number(adStats.verifiedViews||0)} of 2. Approved tasks also count toward referral qualification.</small></div><button className="dark-button" onClick={()=>onNavigate("tasks")}>Tasks <ArrowRight size={14}/></button></div>}
      <div className="earn-row" onClick={() => onNavigate("tasks")} role="button" tabIndex={0}><span className="earn-icon"><Target size={19}/></span><div><b>Complete tasks</b><small>Complete tasks to earn BEX.</small></div><ArrowRight size={17}/></div>
      <div className="earn-row" onClick={() => onNavigate("tasks")} role="button" tabIndex={0}><span className="earn-icon cyan-bg"><PlayCircle size={19}/></span><div><b>Watch an ad</b><small>Earn 30 BEX + 1 mystery box. Up to 3 daily.</small></div><ArrowRight size={17}/></div>
    </section>

  </div>;
}

function TasksPage({ user, tasks, hiddenTaskIds = [], onSubmit, submitting, onWatchAd, watchingAd, adCooldown, adStats, onNavigate, onOpenSnapshotShare, airdrop, onAirdropUpdate, channelJoinStarted, setChannelJoinStarted, channelVerifying, setChannelVerifying, channelVerifyOpen, setChannelVerifyOpen, channelVerifyMessage, setChannelVerifyMessage }) {
  const visibleTasks = tasks.filter(task => !hiddenTaskIds.includes(task.id));
  const [walletModalOpen,setWalletModalOpen]=useState(false);
  const [walletInput,setWalletInput]=useState(airdrop?.tonWallet||"");
  const [savingWallet,setSavingWallet]=useState(false);
  const [walletMessage,setWalletMessage]=useState("");
  const [profileModalOpen,setProfileModalOpen]=useState(false);
  const [profileCopied,setProfileCopied]=useState(false);
  const [profileVerifying,setProfileVerifying]=useState(false);
  const [profileMessage,setProfileMessage]=useState("");
  const [profileMessageType,setProfileMessageType]=useState("success");
  const [shareOpen,setShareOpen]=useState(false);
  const [shareLaunch,setShareLaunch]=useState("");
  const [shareBusy,setShareBusy]=useState("");
  const [shareError,setShareError]=useState("");
  const referralLink=user?.referralLink||"";
  const referralFirstName=String(user?.firstName||user?.first_name||"Your friend").trim().split(/\s+/)[0];
  const referralShareText=`🎁 ${referralFirstName} saved a gift for you! 💚\n\nHey! Your friend invites you to join BOX EARN!\n\nEarn BEX & GRAM, open mystery boxes and spin for exciting rewards. 🎰\n\n📸 SNAPSHOT: 01 JAN 2027\n\n💎 TON LISTING: 20 JAN 2027\n\n💎 18,000 GRAM up for grabs in our referral rewards campaign! 🏆\n\n🎁 Your gift is waiting. Tap below to open BOX EARN! 🚀`;
  async function launchTelegramShare(){
    if(!referralLink||shareBusy)return;
    const webApp=window.Telegram?.WebApp;
    setShareError("");
    if(typeof webApp?.shareMessage!=="function"){
      setShareError("Telegram's prepared-message sharing is unavailable. Please update Telegram and reopen BOX EARN.");
      return;
    }
    setShareBusy("telegram");
    try{
      const prepared=await apiRequest("/api/airdrop/prepare-telegram-share",{method:"POST"});
      if(!prepared?.messageId)throw new Error("Telegram could not prepare your invitation. Please try again.");
      let handled=false;
      webApp.shareMessage(prepared.messageId,async sent=>{
        if(handled)return;
        handled=true;
        setShareBusy("");
        if(!sent){
          setShareError("Sharing was cancelled. Choose a friend to send your BOX EARN gift.");
          return;
        }
        try{
          await apiRequest("/api/airdrop/share-confirmation",{method:"POST",body:JSON.stringify({platform:"telegram"})});
          const refreshed=await apiRequest("/api/airdrop");
          onAirdropUpdate?.(refreshed.airdrop);
          setShareOpen(false);
        }catch(error){setShareError(error.message||"Your invitation was sent, but BOX EARN could not update the share status.");}
      });
    }catch(error){
      setShareBusy("");
      setShareError(error?.message||"Telegram could not open the recipient picker.");
    }
  }
  function launchXShare(){
    if(!referralLink||shareBusy)return;
    setShareError("");
    const postText=referralShareText+"\n\n"+referralLink;
    const target="https://twitter.com/intent/tweet?text="+encodeURIComponent(postText);
    const popup=window.open(target,"_blank","noopener,noreferrer");
    if(!popup){setShareError("X could not be opened. Please allow pop-ups and try again.");return;}
    setShareOpen(false);
    confirmShare("social");
  }
  async function confirmShare(platform){
    setShareBusy(platform);setShareError("");
    try{
      await apiRequest("/api/airdrop/share-confirmation",{method:"POST",body:JSON.stringify({platform})});
      const refreshed=await apiRequest("/api/airdrop");
      onAirdropUpdate?.(refreshed.airdrop);
      setShareLaunch("");
    }catch(error){setShareError(error.message||"Could not save your share confirmation.");}
    finally{setShareBusy("");}
  }
  useEffect(()=>{
    if(!shareOpen)return;
    const closeOnEscape=event=>{if(event.key==="Escape"&&!shareBusy)setShareOpen(false);};
    window.addEventListener("keydown",closeOnEscape);
    return()=>window.removeEventListener("keydown",closeOnEscape);
  },[shareOpen,shareBusy]);
  const profileNameDraft=[user?.firstName,user?.lastName].filter(Boolean).join(" ").trim();
  const suggestedProfileName=(profileNameDraft && !/box\s*earn/i.test(profileNameDraft)) ? profileNameDraft+" BOX EARN" : (profileNameDraft || "BOX EARN");
  useEffect(()=>{setWalletInput(airdrop?.tonWallet||"");},[airdrop?.tonWallet]);
  useEffect(()=>{
    if(!walletModalOpen)return;
    const onKeyDown=e=>{if(e.key==="Escape"&&!savingWallet)setWalletModalOpen(false);};
    window.addEventListener("keydown",onKeyDown);
    return()=>window.removeEventListener("keydown",onKeyDown);
  },[walletModalOpen,savingWallet]);
  async function submitSnapshotWallet(event){
    event.preventDefault();
    if(savingWallet||!walletInput.trim())return;
    setSavingWallet(true);setWalletMessage("");
    try{
      const result=await apiRequest("/api/airdrop/wallet",{method:"POST",body:JSON.stringify({tonWallet:walletInput.trim()})});
      onAirdropUpdate?.(result.airdrop);
      setWalletInput(result.airdrop?.tonWallet||walletInput.trim());
      setWalletMessage("Your TON wallet has been submitted successfully.");
      setWalletModalOpen(false);
    }catch(error){setWalletMessage(error.message||"Could not submit your TON wallet.");}
    finally{setSavingWallet(false);}
  }
  const socialTaskMeta = {
    facebook: { Icon: Facebook, action: "Follow" },
    youtube: { Icon: Youtube, action: "Subscribe" },
    instagram: { Icon: Instagram, action: "Follow" }
  };
  const communityTaskTypes = ["facebook", "telegram", "youtube", "instagram"];
  const communityTasks = visibleTasks.filter(task => communityTaskTypes.includes(String(task.task_type || "").toLowerCase()));
  const socialTasks = communityTasks.filter(task => Object.prototype.hasOwnProperty.call(socialTaskMeta, task.task_type));
  const communityTaskIds = communityTasks.map(task => task.id);
  const generalTasks = visibleTasks.filter(task => !communityTaskIds.includes(task.id));
  const completionButton=(task,actionLabel)=><button type="button" className="action-task-button withdraw-button task-cta" disabled={submitting===task.id} onClick={()=>onSubmit(task.id)}>{submitting===task.id?"Sending…":actionLabel}</button>;
  async function copyProfileName(){
    try{
      if(navigator.clipboard?.writeText) await navigator.clipboard.writeText(suggestedProfileName);
      else {
        const field=document.createElement("textarea");
        field.value=suggestedProfileName;field.setAttribute("readonly","");
        field.style.position="fixed";field.style.opacity="0";
        document.body.appendChild(field);field.select();
        const copied=document.execCommand("copy");document.body.removeChild(field);
        if(!copied)throw new Error("Clipboard access is unavailable.");
      }
      setProfileCopied(true);
      setProfileMessageType("success");
      setProfileMessage("Copied. Add it to your Telegram name.");
    }catch{
      setProfileCopied(false);
      setProfileMessageType("error");
      setProfileMessage("Copy unavailable. Select and copy the name above.");
    }
  }
  const refreshAirdrop=async()=>{
    if(profileVerifying)return;
    setProfileVerifying(true);setProfileMessage("");setProfileMessageType("success");
    try{
      const result=await apiRequest("/api/airdrop");
      onAirdropUpdate?.(result.airdrop);
      if(result.airdrop?.profileNameValid){
        setProfileMessage("Your Telegram name has been verified.");
        setProfileModalOpen(false);
      }else{
        setProfileMessageType("error");
        setProfileMessage("Add BOX EARN to your first or last name, then verify again.");
      }
    }catch(error){setProfileMessageType("error");setProfileMessage("Could not verify. Please try again.");}
    finally{setProfileVerifying(false);}
  };
  return <div className="page-content subpage tasks-page">
    
    <section className="snapshot-tasks-section" id="snapshot-requirements">
      <div className="snapshot-unified-card">
        <div className="snapshot-unified-header">
          <div className="snapshot-unified-kicker"><span className="snapshot-live-dot"/> BEX AIRDROP CHECKLIST <span className="snapshot-date-chip">01 JAN 2027</span></div>
          <div className="snapshot-unified-title-row"><div><h2>Snapshot requirements</h2><p>Complete all four to qualify.</p></div><span className="snapshot-check-count">{[airdrop?.channelJoined,airdrop?.profileNameValid,airdrop?.walletSubmitted,airdrop?.telegramShared&&airdrop?.socialShared&&(airdrop?.referralCount||0)>=2].filter(Boolean).length}<i>/4</i></span></div>
          <div className="snapshot-unified-progress"><i style={{width:([airdrop?.channelJoined,airdrop?.profileNameValid,airdrop?.walletSubmitted,airdrop?.telegramShared&&airdrop?.socialShared&&(airdrop?.referralCount||0)>=2].filter(Boolean).length/4*100)+"%"}}/></div>
        </div>
        <div className="snapshot-unified-bonus"><span className="snapshot-bonus-icon"><Gift size={20}/></span><div><span className="eyebrow">COMPLETE THE CHECKLIST</span><strong><Coins size={16} className="bex-reward-coin"/> 560 BEX <i>+</i> 3 mystery boxes</strong><p>{airdrop?.snapshotRewardAwarded?"Your bonus has been credited.":"Your snapshot reward is waiting."}</p></div><span className="snapshot-bonus-sheen" aria-hidden="true"/></div>
        <div className="snapshot-unified-list">
          <article className={"action-task snapshot-checkpoint-row community-action community-telegram "+(airdrop?.channelJoined?"snapshot-done":"")}>
            <span className="action-task-icon community-icon telegram-icon"><Send size={18}/></span>
            <div className="action-task-copy"><div className="action-task-title"><b>Join our Telegram</b></div><p>Join our official channel.</p><span className="task-box-reward">{airdrop?.channelJoined?"✓ Channel verified":(airdrop?.channelCheckError?"Verification unavailable · "+airdrop.channelCheckError:"Channel membership")}</span></div>
            {airdrop?.channelJoined?<span className="snapshot-status-pill"><Check size={11}/> Done</span>:<button type="button" className="action-task-button withdraw-button task-cta" disabled={channelVerifying} onClick={async()=>{if(!channelJoinStarted){setChannelJoinStarted(true);window.sessionStorage.setItem("boxearn_channel_join_started","1");window.open(airdrop?.channelUrl||"https://t.me/boxearnofficial","_blank","noopener,noreferrer");return;}setChannelVerifying(true);try{const result=await apiRequest("/api/airdrop");const status=result?.airdrop||null;onAirdropUpdate?.(status);if(status?.channelJoined){window.sessionStorage.removeItem("boxearn_channel_join_started");setChannelJoinStarted(false);setChannelVerifyMessage("Your membership has been verified successfully.");}else{setChannelVerifyMessage(status?.channelCheckError?("Telegram could not verify your membership: "+status.channelCheckError):"You have not joined the official BOX EARN Telegram channel yet. Join the channel, then return here and tap Verify again.");}setChannelVerifyOpen(true);}catch(e){setChannelVerifyMessage(e?.message||"Membership verification failed. Please try again.");setChannelVerifyOpen(true);}finally{setChannelVerifying(false);}}}>{channelVerifying?"Checking…":channelJoinStarted?"Verify":"Join"}</button>}
          </article>
          <article className={"action-task snapshot-checkpoint-row community-action snapshot-profile-action "+(airdrop?.profileNameValid?"snapshot-done":"")}>
            <span className="action-task-icon"><UserRound size={18}/></span>
            <div className="action-task-copy"><div className="action-task-title"><b>Add BOX EARN to your name</b></div><p>Add BOX EARN to your name.</p><span className="task-box-reward">{airdrop?.profileNameValid?"✓ Name verified":"Telegram profile name"}</span></div>
            {airdrop?.profileNameValid?<span className="snapshot-status-pill"><Check size={11}/> Done</span>:<button type="button" className="action-task-button withdraw-button task-cta" onClick={()=>{setProfileMessage("");setProfileCopied(false);setProfileModalOpen(true);}}>Add</button>}
          </article>
          <article className={"action-task snapshot-checkpoint-row community-action snapshot-wallet-action "+(airdrop?.walletSubmitted?"snapshot-done":"")}>
            <span className="action-task-icon ton-task-mark"><svg viewBox="0 0 56 56" aria-hidden="true"><circle cx="28" cy="28" r="28" fill="#0098EA"/><path d="M37.56 15.63H18.44c-3.52 0-5.75 3.79-3.98 6.86l11.8 20.45c.77 1.34 2.7 1.34 3.47 0l11.8-20.45c1.77-3.06-.46-6.86-3.97-6.86ZM26.25 36.81 17.48 20.74c-.41-.71.1-1.62.96-1.62h7.81v17.69Zm3.49 0V19.12h7.82c.86 0 1.37.91.95 1.62l-8.77 16.07Z" fill="#fff"/></svg></span>
            <div className="action-task-copy"><div className="action-task-title"><b>Submit TON wallet</b>{airdrop?.walletSubmitted&&<span className="snapshot-inline-complete"><Check size={11}/> SAVED</span>}</div><p>{airdrop?.walletSubmitted?"Wallet saved.":"Add your TON address."}</p><span className="task-box-reward">{airdrop?.walletSubmitted?"Wallet details saved":"Airdrop destination"}</span></div>
            {airdrop?.walletSubmitted?<span className="snapshot-status-pill"><Check size={11}/> Done</span>:<button type="button" className="action-task-button withdraw-button task-cta" onClick={()=>{setWalletInput(airdrop?.tonWallet||"");setWalletMessage("");setWalletModalOpen(true);}}>Submit</button>}
          </article>
          <article className={"action-task snapshot-checkpoint-row snapshot-referral-task "+(airdrop?.telegramShared&&airdrop?.socialShared&&(airdrop?.referralCount||0)>=2?"snapshot-done":"")}>
            <span className="action-task-icon snapshot-gift-icon"><Gift size={18}/></span>
            <div className="action-task-copy snapshot-referral-copy"><div className="action-task-title"><b>Share a gift</b>{airdrop?.telegramShared&&airdrop?.socialShared&&(airdrop?.referralCount||0)>=2&&<span className="snapshot-inline-complete"><Check size={11}/> DONE</span>}</div>
              <p>{airdrop?.telegramShared&&airdrop?.socialShared&&(airdrop?.referralCount||0)>=2?"Requirement complete.":"Share on Telegram and invite 2 FRENDS."}</p>
              <div className="snapshot-referral-progress"><div className="snapshot-referral-progress-track"><i style={{width:(Math.min(airdrop?.referralCount||0,2)/2*100)+"%"}}/></div><span>{Math.min(airdrop?.referralCount||0,2)} of 2 FRENDS</span></div>
            </div>
            <button type="button" className="action-task-button withdraw-button task-cta" onClick={()=>{setShareError("");setShareLaunch("");setShareOpen(true);}}>Share</button>
          </article>
        </div>
      </div>
    </section>
    <SectionTitle eyebrow="QUICK WAYS TO EARN" title="More ways to earn"/>
    <div className="action-task-list">
      <article className="action-task ad-action-task">
        <span className="action-task-icon"><PlayCircle size={19}/></span>
        <div className="action-task-copy">
          <div className="action-task-title"><b>Watch an ad</b><span className="coming-soon-pill">3 PER DAY</span></div>
          <p>Earn 30 BEX + 1 box per ad.</p>
          <small className="ad-cooldown-label">Today: {Math.min(adStats?.dailyAdsUsed||0,3)} / 3 ads used</small>
          {adCooldown>0&&<small className="ad-cooldown-label">Next ad available in {Math.floor(adCooldown/60)}:{String(adCooldown%60).padStart(2,"0")}</small>}
          <span className="task-box-reward"><Coins size={14}/> 30 BEX <i>·</i> <Gift size={13}/> 1 mystery box</span>
        </div>
        <button className="action-task-button withdraw-button task-cta" disabled={watchingAd||(adStats?.dailyAdsUsed||0)>=3} onClick={onWatchAd}>{watchingAd?"Loading…":(adStats?.dailyAdsUsed||0)>=3?"Daily limit reached":adCooldown>0?"Wait":"Watch ad"}</button>
      </article>
      {socialTasks.map(task => {
        const meta = socialTaskMeta[task.task_type];
        const Icon = meta.Icon;
        return <article className={"action-task community-action community-" + task.task_type} key={task.id}>
          <span className={"action-task-icon community-icon " + task.task_type + "-icon"}><Icon size={19}/></span>
          <div className="action-task-copy"><div className="action-task-title"><b>{task.title}</b></div><p>{task.description}</p><span className="task-box-reward"><Coins size={14}/> {task.reward_bex || 0} BEX</span></div>
          {completionButton(task, "Submit")}
        </article>;
      })}
      {generalTasks.map(task=><article className="action-task" key={task.id}>
        <span className="action-task-icon"><Target size={19}/></span><div className="action-task-copy"><div className="action-task-title"><b>{task.title}</b></div><p>{task.description}</p><span className="task-box-reward"><Coins size={14}/> {task.reward_bex||0} BEX</span></div>{completionButton(task)}
      </article>)}
    </div>
    <div className="notice-card"><ShieldCheck size={18}/><p>Tasks are reviewed before rewards are added.</p></div>
    {shareOpen&&createPortal(<div className="referral-share-backdrop" role="presentation" onClick={()=>{if(!shareBusy)setShareOpen(false);}}>
      <section className="referral-share-dialog" role="dialog" aria-modal="true" aria-labelledby="referral-share-title" onClick={event=>event.stopPropagation()}>
        <button type="button" className="referral-share-close" aria-label="Close sharing options" onClick={()=>setShareOpen(false)} disabled={Boolean(shareBusy)}><X size={19}/></button>
        <div className="referral-share-heading">
          <span className="referral-share-emblem"><Gift size={23}/></span>
          <span className="eyebrow">GIVE A GIFT. EARN TOGETHER.</span>
          <h2 id="referral-share-title">Share with your <em>FRENDS</em></h2>
          <p>Send a BOX EARN invitation and let your FRENDS join the rewards.</p>
        </div>
        <div className="referral-share-options-label">CHOOSE WHERE TO SHARE</div>
        <button type="button" className="referral-share-option telegram" onClick={launchTelegramShare} disabled={Boolean(shareBusy)}>
          <span className="referral-share-option-icon"><Send size={21}/></span>
          <span className="referral-share-option-copy"><b>Share with FRENDS on Telegram</b><small>Send your personal gift invitation</small></span>
          {shareBusy==="telegram"?<span className="referral-share-option-status">Preparing…</span>:<span className="referral-share-option-arrow"><ArrowUpRight size={17}/></span>}
        </button>
        <button type="button" className="referral-share-option x" onClick={launchXShare} disabled={Boolean(shareBusy)}>
          <span className="referral-share-option-icon"><span className="referral-share-x-mark">𝕏</span></span>
          <span className="referral-share-option-copy"><b>Share with FRENDS on X</b><small>Post your invitation on X</small></span>
          <span className="referral-share-option-arrow"><ArrowUpRight size={17}/></span>
        </button>
        <div className="referral-share-footnote"><Gift size={14}/><span>Your invitation includes your personal referral link.</span></div>
        {shareError&&<p className="referral-share-error" role="alert">{shareError}</p>}
      </section>
    </div>,document.body)}
    {channelVerifyOpen&&createPortal(<div className="modal-backdrop snapshot-wallet-backdrop" role="presentation" onClick={()=>setChannelVerifyOpen(false)}>
      <section className="snapshot-wallet-modal" role="dialog" aria-modal="true" aria-labelledby="channel-verify-title" onClick={e=>e.stopPropagation()}>
        <button type="button" className="snapshot-wallet-close" aria-label="Close verification message" onClick={()=>setChannelVerifyOpen(false)}><X size={18}/></button>
        <span className="eyebrow">BOX EARN · TELEGRAM MEMBERSHIP</span>
        <h2 id="channel-verify-title" style={{color:airdrop?.channelJoined?"#35d28d":"#ff5b68"}}>{airdrop?.channelJoined?"Membership verified":"Membership not verified"}</h2>
        <p style={{color:airdrop?.channelJoined?"#d8e6dc":"#ff7b85"}}>{channelVerifyMessage}</p>
        {!airdrop?.channelJoined&&<button type="button" className="primary-button" onClick={()=>{setChannelVerifyOpen(false);setChannelJoinStarted(true);window.sessionStorage.setItem("boxearn_channel_join_started","1");window.open(airdrop?.channelUrl||"https://t.me/boxearnofficial","_blank","noopener,noreferrer");}}>Join Telegram channel <ArrowRight size={16}/></button>}
        {airdrop?.channelJoined&&<button type="button" className="primary-button" onClick={()=>setChannelVerifyOpen(false)}>Continue <Check size={16}/></button>}
      </section>
    </div>,document.body)}
    {walletModalOpen&&createPortal(<div className="modal-backdrop snapshot-wallet-backdrop" role="presentation" onClick={()=>{if(!savingWallet)setWalletModalOpen(false);}}>
      <form className="snapshot-wallet-modal" role="dialog" aria-modal="true" aria-labelledby="snapshot-wallet-title" onSubmit={submitSnapshotWallet} onClick={e=>e.stopPropagation()}>
        <button type="button" className="snapshot-wallet-close" aria-label="Close wallet submission" onClick={()=>setWalletModalOpen(false)} disabled={savingWallet}><X size={18}/></button>
        <div className="snapshot-wallet-brand"><svg viewBox="0 0 56 56" aria-hidden="true"><circle cx="28" cy="28" r="28" fill="#0098EA"/><path d="M37.56 15.63H18.44c-3.52 0-5.75 3.79-3.98 6.86l11.8 20.45c.77 1.34 2.7 1.34 3.47 0l11.8-20.45c1.77-3.06-.46-6.86-3.97-6.86ZM26.25 36.81 17.48 20.74c-.41-.71.1-1.62.96-1.62h7.81v17.69Zm3.49 0V19.12h7.82c.86 0 1.37.91.95 1.62l-8.77 16.07Z" fill="#fff"/></svg><span>TON NETWORK</span></div>
        <span className="eyebrow">BEX SNAPSHOT · WALLET DETAILS</span><h2 id="snapshot-wallet-title">{airdrop?.walletSubmitted?"Update your TON wallet":"Submit your TON wallet"}</h2><p className="snapshot-wallet-intro">Enter a TON wallet address you control. Your eligible BEX airdrop will be sent to this wallet.</p>
        <label className="snapshot-wallet-label" htmlFor="snapshot-ton-address">TON wallet address</label>
        <div className="snapshot-wallet-input-wrap"><Wallet size={17}/><input id="snapshot-ton-address" type="text" value={walletInput} onChange={e=>setWalletInput(e.target.value)} placeholder="Paste your TON wallet address" autoComplete="off" autoCapitalize="none" spellCheck="false" required/></div>
        <div className="snapshot-wallet-security"><ShieldCheck size={15}/><span>Double-check your address before submitting. Only submit a wallet you control.</span></div>
        {walletMessage&&<p className="snapshot-wallet-error" role="alert">{walletMessage}</p>}
        <button className="snapshot-wallet-submit" type="submit" disabled={savingWallet||!walletInput.trim()}>{savingWallet?"Submitting…":"Submit wallet"} <ArrowRight size={16}/></button>
      </form>
    </div>,document.body)}
    {profileModalOpen&&createPortal(<div className="modal-backdrop snapshot-profile-backdrop" role="presentation" onClick={()=>setProfileModalOpen(false)}>
      <section className="snapshot-profile-modal" role="dialog" aria-modal="true" aria-labelledby="snapshot-profile-title" onClick={e=>e.stopPropagation()}>
        <button type="button" className="snapshot-wallet-close" aria-label="Close profile name instructions" onClick={()=>setProfileModalOpen(false)}><X size={18}/></button>
        <span className="snapshot-profile-icon"><UserRound size={23}/></span>
        <span className="eyebrow">BEX SNAPSHOT · PROFILE NAME</span>
        <h2 id="snapshot-profile-title">Add BOX EARN to your Telegram name</h2>
        <p className="snapshot-profile-intro">Copy the name below, open your Telegram profile, and add BOX EARN to your first or last name.</p>
        <label className="snapshot-profile-label">Your Telegram profile name</label>
        <div className="snapshot-profile-copy-row"><strong>{suggestedProfileName}</strong><button type="button" onClick={copyProfileName}><Copy size={15}/>{profileCopied?"Copied":"Copy"}</button></div>
        <p className="snapshot-profile-hint">Return here after saving the change. Keep this window open and tap Verify below. If you closed the Mini App, open it again, tap Add, then Verify.</p>
        {profileMessage&&<p className={"snapshot-profile-message "+(profileMessageType==="error"?"is-error":"is-success")} role={profileMessageType==="error"?"alert":"status"}>{profileMessage}</p>}
        <button className="snapshot-wallet-submit snapshot-profile-verify" type="button" onClick={refreshAirdrop} disabled={profileVerifying}>{profileVerifying?"Checking…":"Verify profile name"} <Check size={16}/></button>
      </section>
    </div>,document.body)}
  </div>;
}
function BoxesPage({ user, boxCountOverride, onOpen, opening, revealing, reward, onRevealComplete, rewardModalOpen, onClaimReward, claimSuccessOpen, onDismissReward, soundOn, onToggleSound, spinInfo, spinResult, spinning, onSpin, onSpinComplete }) {
  const [spinGameOpen,setSpinGameOpen]=useState(false);
  const [slotSpinning,setSlotSpinning]=useState(false);
  const [localSpinResult,setLocalSpinResult]=useState(null);
  const [spinRevealOpen,setSpinRevealOpen]=useState(false);
  const reelRefs=useRef([null,null,null]);
  const spinDialogRef=useRef(null);
  const animationRefs=useRef([]);
  const stopRequestedRef=useRef(false);
  const stoppedReelsRef=useRef(0);
  const timerRefs=useRef([]);
  const slotAudioRef=useRef(null);
  const spinRunIdRef=useRef(0);
  const [campaignNow,setCampaignNow]=useState(()=>Date.now());
  const [reelStrips,setReelStrips]=useState(()=>Array.from({length:3},(_,col)=>Array.from({length:27},(_,i)=>createDailySpinSymbols()[(i+col)%4])));
  const [spinStartPending,setSpinStartPending]=useState(false);
  const previousSpin=spinInfo?.lastSpin?{
    rewardType:spinInfo.lastSpin.reward_type,
    rewardValue:spinInfo.lastSpin.reward_type==="gram"?(spinInfo.lastSpin.reward_gram_micro/1000000).toFixed(3):spinInfo.lastSpin.reward_type==="bex"?String(spinInfo.lastSpin.reward_bex):spinInfo.lastSpin.reward_type==="box"?String(spinInfo.lastSpin.boxes_delta||1):"0",
    boxesDelta:spinInfo.lastSpin.boxes_delta||0
  }:null;
  const visibleSpinResult=localSpinResult||previousSpin;
  const visibleSpinSymbol=!visibleSpinResult?null:{type:visibleSpinResult.rewardType};
  const visibleSpinAmount=!visibleSpinResult?0:visibleSpinResult.rewardType==="gram"?formatSlotGram(visibleSpinResult.rewardGramMicro!=null?Number(visibleSpinResult.rewardGramMicro)/1000000:visibleSpinResult.rewardValue):visibleSpinResult.rewardType==="bex"?Number(visibleSpinResult.rewardBex||visibleSpinResult.rewardValue):visibleSpinResult.rewardType==="box"?Number(visibleSpinResult.boxesDelta||1):0;
  const spinsRemaining=getAvailableDailySpins(spinInfo);
  const campaignEndsAt=spinInfo?.campaign?.endsAt;
  const campaignRemaining=campaignEndsAt?Math.max(0,Date.parse(campaignEndsAt)-campaignNow):0;
  const campaignEnded=Boolean(campaignEndsAt)&&campaignRemaining<=0;
  const campaignCountdown=campaignEndsAt?(()=>{
    const seconds=Math.floor(campaignRemaining/1000);
    const days=Math.floor(seconds/86400);
    const hours=Math.floor((seconds%86400)/3600);
    const minutes=Math.floor((seconds%3600)/60);
    const secs=seconds%60;
    return days>0?`${days}d ${String(hours).padStart(2,"0")}h ${String(minutes).padStart(2,"0")}m`:`${String(hours).padStart(2,"0")}h ${String(minutes).padStart(2,"0")}m ${String(secs).padStart(2,"0")}s`;
  })():"12-DAY EVENT";
  useEffect(()=>{
    const timer=window.setInterval(()=>setCampaignNow(Date.now()),1000);
    return()=>window.clearInterval(timer);
  },[]);
  useEffect(()=>()=>{
    timerRefs.current.forEach(timer=>window.clearTimeout(timer));
  },[]);
  useEffect(()=>{
    if(!spinGameOpen)return;
    const frame=requestAnimationFrame(()=>{
      if(spinDialogRef.current)spinDialogRef.current.scrollTop=0;
      const backdrop=spinDialogRef.current?.parentElement;
      if(backdrop)backdrop.scrollTop=0;
    });
    return ()=>cancelAnimationFrame(frame);
  },[spinGameOpen]);
  useEffect(()=>{
    if(!spinGameOpen)return;
    const closeOnEscape=event=>{if(event.key==="Escape"&&!slotSpinning)setSpinGameOpen(false);};
    window.addEventListener("keydown",closeOnEscape);
    return()=>window.removeEventListener("keydown",closeOnEscape);
  },[spinGameOpen,slotSpinning]);
  function clearSpinTimers(){timerRefs.current.forEach(timer=>window.clearTimeout(timer));timerRefs.current=[];}
  function settleSpin(runId){
    if(runId!==spinRunIdRef.current||stopRequestedRef.current)return;
    stopRequestedRef.current=true;
    animationRefs.current.forEach((animation,index)=>{try{animation?.cancel();}catch{} const node=reelRefs.current[index];if(node)node.style.transform='translate3d(0,'+(-24*63)+'px,0)';});
    animationRefs.current=[];clearSpinTimers();
    if(slotAudioRef.current&&slotAudioRef.current.state!=='closed'){try{slotAudioRef.current.suspend();}catch{}}
    setSlotSpinning(false);if(localSpinResult?.rewardType==="none")setSpinRevealOpen(true);onSpinComplete?.(localSpinResult);
  }
  useEffect(()=>{
    if(!spinStartPending)return;
    setSpinStartPending(false);clearSpinTimers();
    const runId=++spinRunIdRef.current;stopRequestedRef.current=false;stoppedReelsRef.current=0;
    const reduceMotion=window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const finishOne=()=>{if(runId!==spinRunIdRef.current||stopRequestedRef.current)return;stoppedReelsRef.current+=1;if(stoppedReelsRef.current===3)settleSpin(runId);};
    const animations=[];
    reelRefs.current.forEach((node,col)=>{
      if(!node){finishOne();return;}
      const targetY=-24*63;
      if(reduceMotion||typeof node.animate!=='function'){node.style.transform='translate3d(0,'+targetY+'px,0)';finishOne();return;}
      try{
        const animation=node.animate([{transform:'translate3d(0,0,0)'},{transform:'translate3d(0,'+targetY+'px,0)'}],{duration:2400+col*420,delay:col*420,easing:'cubic-bezier(.12,.72,.16,1)',fill:'forwards'});
        animations[col]=animation;animation.finished.then(finishOne).catch(()=>{});
      }catch{node.style.transform='translate3d(0,'+targetY+'px,0)';finishOne();}
    });
    animationRefs.current=animations;
    let tick=0;const tickLoop=()=>{if(runId!==spinRunIdRef.current||stopRequestedRef.current)return;playSlotTick(tick%4===0?1.25:.8);tick++;timerRefs.current.push(window.setTimeout(tickLoop,165));};
    timerRefs.current.push(window.setTimeout(tickLoop,80));
    timerRefs.current.push(window.setTimeout(()=>{if(runId===spinRunIdRef.current&&!stopRequestedRef.current)playReelLock();},2700));
    timerRefs.current.push(window.setTimeout(()=>{if(runId===spinRunIdRef.current&&!stopRequestedRef.current)playReelLock();},3120));
    timerRefs.current.push(window.setTimeout(()=>settleSpin(runId),4600));
    const onVisibility=()=>{if(document.visibilityState==='hidden')settleSpin(runId);};document.addEventListener('visibilitychange',onVisibility);
    return()=>{document.removeEventListener('visibilitychange',onVisibility);};
  },[spinStartPending]);

  useEffect(()=>()=>{
    spinRunIdRef.current+=1;stopRequestedRef.current=true;clearSpinTimers();
    animationRefs.current.forEach(animation=>{try{animation?.cancel();}catch{}});
    if(slotAudioRef.current&&slotAudioRef.current.state!=='closed'){try{slotAudioRef.current.suspend();}catch{}}
  },[]);
  function getSlotAudio(){
    if(!soundOn)return null;
    try{const AudioCtx=window.AudioContext||window.webkitAudioContext;if(!AudioCtx)return null;if(!slotAudioRef.current)slotAudioRef.current=new AudioCtx();if(slotAudioRef.current.state==="suspended")slotAudioRef.current.resume();return slotAudioRef.current;}catch{return null;}
  }
  function playSlotTick(intensity=1){
    const ctx=getSlotAudio();if(!ctx)return;const at=ctx.currentTime;const osc=ctx.createOscillator();const gain=ctx.createGain();
    osc.type="square";osc.frequency.setValueAtTime(1180,at);osc.frequency.exponentialRampToValueAtTime(620,at+.025);
    gain.gain.setValueAtTime(.0001,at);gain.gain.exponentialRampToValueAtTime(.025*intensity,at+.003);gain.gain.exponentialRampToValueAtTime(.0001,at+.035);
    osc.connect(gain);gain.connect(ctx.destination);osc.start(at);osc.stop(at+.04);
  }
  function playReelLock(){
    const ctx=getSlotAudio();if(!ctx)return;const at=ctx.currentTime;
    [185,740].forEach((frequency,index)=>{const osc=ctx.createOscillator();const gain=ctx.createGain();osc.type=index===0?"triangle":"sine";osc.frequency.value=frequency;gain.gain.setValueAtTime(.0001,at+index*.045);gain.gain.exponentialRampToValueAtTime(index===0?.055:.035,at+index*.045+.008);gain.gain.exponentialRampToValueAtTime(.0001,at+index*.045+.16);osc.connect(gain);gain.connect(ctx.destination);osc.start(at+index*.045);osc.stop(at+index*.045+.18);});
  }
  async function startDailySpin(){
    if(slotSpinning||spinning||!spinInfo?.canSpin||campaignEnded)return;
    getSlotAudio();
    setLocalSpinResult(null);
    setSpinRevealOpen(false);
    const result=await onSpin();
    if(!result)return;
    const symbols=createDailySpinSymbols();
    const symbolIndex={gram:0,bex:1,box:2,none:3}[result.rewardType]??3;
    const matchCount=Number(result.matchCount||0);
    const otherIndex=(symbolIndex+1+(Math.floor(Math.random()*2)))%3;
    const matrix=Array.from({length:3},(_,row)=>Array.from({length:3},(_,col)=>{if(row!==1)return symbols[Math.floor(Math.random()*symbols.length)];if(matchCount===3)return symbols[symbolIndex];if(matchCount===2)return symbols[col<2?symbolIndex:otherIndex];return symbols[(symbolIndex+col+1)%symbols.length];}));
    const strips=Array.from({length:3},(_,col)=>{const filler=Array.from({length:24},(_,i)=>symbols[(Math.floor(Math.random()*symbols.length)+i+col)%symbols.length]);return filler.concat([matrix[0][col],matrix[1][col],matrix[2][col]]);});
    setReelStrips(strips);setLocalSpinResult(result);stopRequestedRef.current=false;stoppedReelsRef.current=0;setSlotSpinning(true);setSpinStartPending(true);
  }
  const count = boxCountOverride ?? (user?.boxes ?? 0);
  const busy = opening || revealing;
  return <div className={"page-content subpage boxes-page"+(spinGameOpen?" is-daily-spin":"")}>
    {!spinGameOpen&&<>
    <div className="boxes-heading"><span className="eyebrow">A GIFT, JUST FOR YOU</span><h1>The Mystery Box<span className="green-dot">.</span></h1><p className="muted">Open your mystery boxes.</p></div>
    <section className={"boxes-hero premium-box-hero" + (busy ? " is-opening" : "") + (count ? " has-boxes" : " is-empty")}>
      <div className="gift-halo" aria-hidden="true"></div>
      <div className="box-counter"><span className="counter-label">YOUR GIFTS</span><strong>{count.toString()}</strong><span className="counter-caption">{count===1?"BOX WAITING FOR YOU":"BOXES WAITING FOR YOU"}</span></div>
      <button className="sound-toggle" type="button" onClick={onToggleSound} aria-label={soundOn?"Mute reward sound":"Enable reward sound"}><span>{soundOn?"SOUND ON":"SOUND OFF"}</span><i>{soundOn?"♪":"×"}</i></button>
      <div className="premium-box-stage">
        <BoxArtwork revealing={revealing} onRevealComplete={onRevealComplete} inactive={!count && !revealing} boxCount={count}/>
      </div>
      <div className="box-invitation">{count>0 ? <><h2>Your present is waiting.</h2><p>Tap below to reveal your reward.</p></> : <><h2>Your gift shelf is resting.</h2><p>Earn boxes to open gifts.</p></>}</div>
      <button className={"primary-button premium-open-button" + (!count?" is-disabled":"")} onClick={onOpen} disabled={busy || count===0}>{opening?"Preparing your gift…":revealing?"Unwrapping your surprise…":count>0?"Unwrap your gift":"No boxes available"}{count>0&&!busy&&<Sparkles size={16}/>}</button>
      <span className="box-footnote">{count>0?"Each box reveals BEX or GRAM.":"Earn boxes through snapshot tasks, daily check-ins and Daily Spin."}</span>
    </section>
    <section className="daily-spin-card" aria-label="Daily Spin">
      <div className="daily-spin-card-top"><span className="daily-spin-tag">DAILY SPIN</span><span className="daily-spin-countdown">{campaignEnded?"ENDED":<><span className="daily-spin-countdown-prefix">TIME LEFT</span> {campaignCountdown}</>}</span></div>
      <div className="daily-spin-card-main">
        <div className="daily-spin-card-copy">
          <div className="daily-spin-card-title">Spin &amp; win your share of</div>
          <div className="daily-spin-pool"><GramIcon size={31}/><strong>3,500</strong></div>
          <div className="daily-spin-card-subtitle">BEX rewards <i/> Mystery boxes</div>
          <div className={"daily-spin-card-availability "+(spinsRemaining?"is-ready":"is-used")}><Bell size={13}/>{spinsRemaining?`${spinsRemaining} SPIN${spinsRemaining===1?"":"S"} AVAILABLE TODAY`:"NO SPINS LEFT TODAY"}</div>
        </div>
        <button className="daily-spin-card-cta" type="button" onClick={()=>setSpinGameOpen(true)} disabled={campaignEnded} aria-label={spinsRemaining>0?`Spin, ${spinsRemaining} spins available today`:"Daily Spin"}>Spin <ArrowRight size={15}/>{spinsRemaining>0&&!campaignEnded&&<span className="daily-spin-notification-badge" aria-label={`${spinsRemaining} spins available`}>{spinsRemaining>99?"99+":spinsRemaining}</span>}</button>
      </div>
    </section>
    </>}

    {spinGameOpen&&<div className="daily-spin-page">
      <section ref={spinDialogRef} className="daily-spin-page-panel" aria-label="Daily Spin game" aria-labelledby="daily-spin-title">
        <header className="daily-spin-page-header"><button type="button" className="daily-spin-page-back" onClick={()=>{if(!slotSpinning&&!spinning)setSpinGameOpen(false);}} disabled={slotSpinning||spinning}><ArrowRight size={17}/><span>BACK TO BOXES</span></button><div><span className="eyebrow">BOX EARN · LUCKY REELS</span><h1>Daily Spin<span className="green-dot">.</span></h1></div><span className="daily-spin-page-mark"><Gift size={20}/></span></header>
        <div className="daily-spin-dialog-head"><span className="daily-spin-tag">DAILY SPIN</span><h2 id="daily-spin-title">Your chance to win.</h2><div className={"daily-spin-dialog-availability "+(spinsRemaining?"is-ready":"is-used")}><Gift size={15}/><b>{spinsRemaining}</b><span>{spinsRemaining===1?"SPIN LEFT TODAY":"SPINS LEFT TODAY"}</span></div></div>
        <div className="daily-spin-machine-frame">
          <div className="daily-spin-cabinet-head"><span className="daily-spin-cabinet-brand"><i/> BOX EARN <b>LUCKY REELS</b></span><span className="daily-spin-cabinet-live">DAILY PLAY</span></div>
          <div className="daily-spin-reel-surround"><div className="daily-spin-reel-grid daily-spin-machine-grid">
            {Array.from({length:3},(_,col)=><div className="daily-spin-cell-frame daily-spin-reel-column-frame" key={col}><DailySpinReel column={col} symbols={reelStrips[col]} reelRef={node=>{reelRefs.current[col]=node;}}/></div>)}
          </div><div className="daily-spin-payline" aria-hidden="true"/></div>
          <div className="daily-spin-machine-caption"><span>3 REELS · 1 CHANCE</span><span>GOOD LUCK</span></div>
          <div className="daily-spin-cabinet-foot"><span><i/> PRIZE LINE</span><button type="button" onClick={onToggleSound} disabled={slotSpinning||spinning} aria-label={soundOn?"Mute slot machine sound":"Enable slot machine sound"}>{soundOn?<Volume2 size={14}/>:<VolumeX size={14}/>} SOUND {soundOn?"ON":"OFF"}</button></div>
        </div>
        {visibleSpinResult&&!spinRevealOpen&&<div className={"daily-spin-result "+(visibleSpinResult.rewardType==="none"?"is-empty":"is-won")}>
          <span>{visibleSpinResult.rewardType==="none"?"YOUR LAST SPIN":"LAST REWARD"}</span>
          <strong><SlotPrizeSymbol symbol={visibleSpinSymbol} result/>{visibleSpinResult.rewardType!=="none"&&<b>+{visibleSpinAmount} {visibleSpinResult.rewardType==="gram"?"GRAM":visibleSpinResult.rewardType==="bex"?"BEX":"BOX"+(visibleSpinAmount===1?"":"ES")}</b>}</strong>
          <p>{visibleSpinResult.rewardType==="none"?"Your next free play is available tomorrow.":"Your reward has been credited to your BOX EARN balance."}</p>
        </div>}
        {spinRevealOpen&&localSpinResult&&createPortal(<div className="spin-win-backdrop" role="presentation" onClick={()=>setSpinRevealOpen(false)}>
          <section className={"spin-win-popup "+(localSpinResult.rewardType==="none"?"is-empty":"is-winner")} role="dialog" aria-modal="true" aria-labelledby="spin-win-title" onClick={event=>event.stopPropagation()}>
            <button type="button" className="spin-win-close" aria-label="Close reward" onClick={()=>setSpinRevealOpen(false)}><X size={19}/></button>
            <div className="spin-win-orbit" aria-hidden="true"/>
            <span className="spin-win-eyebrow">{localSpinResult.rewardType==="none"?"TODAY'S SPIN":"A BOX EARN WIN"}</span>
            <div className="spin-win-icon"><SlotPrizeSymbol symbol={visibleSpinSymbol} result/></div>
            <h2 id="spin-win-title">{localSpinResult.rewardType==="none"?"Almost there!":"Congratulations!"}</h2>
            <p className="spin-win-match">{localSpinResult.rewardType==="none"?"No matching prize this time":localSpinResult.matchCount===3?"THREE MATCHES · BIG WIN":"TWO MATCHES · NICE WIN"}</p>
            {localSpinResult.rewardType!=="none"&&<div className="spin-win-amount"><strong>+{visibleSpinAmount}</strong><span>{localSpinResult.rewardType==="gram"?<><GramIcon size={22}/> GRAM</>:localSpinResult.rewardType==="bex"?"BEX":"MYSTERY BOX"+(visibleSpinAmount===1?"":"ES")}</span></div>}
            <p className="spin-win-credit">{localSpinResult.rewardType==="none"?"Your next free play is available tomorrow.":"Your reward has been credited to your BOX EARN balance."}</p>
            <button type="button" className="spin-win-continue" onClick={()=>setSpinRevealOpen(false)}>Continue</button>
          </section>
        </div>,document.body)}
        <button className="daily-spin-action" type="button" onClick={startDailySpin} disabled={slotSpinning||spinning||!spinInfo?.canSpin||campaignEnded}>
          {slotSpinning||spinning?"Reels spinning…":campaignEnded?"Campaign ended":spinInfo?.canSpin?"SPIN":"Today's spin used"}
        </button>
        <div className="daily-spin-dialog-countdown">{campaignEnded?"THIS EVENT HAS ENDED":`EVENT ENDS IN ${campaignCountdown}`}</div>
        <div className="daily-spin-footer"><span><Coins size={13}/> BEX</span><span><GramIcon size={14}/> GRAM</span><span><Gift size={13}/> Mystery boxes</span></div>
      </section>
    </div>}
    
    {rewardModalOpen && createPortal(<div className="reward-backdrop" role="dialog" aria-modal="true" aria-label="Your mystery box reward">
      <div className="reward-popup">
        <div className="reward-popup-glow"></div><span className="reward-kicker"><Sparkles size={13}/> A LITTLE SOMETHING FOR YOU</span>
        <div className="reward-gift-mark"><Gift size={30}/></div><h2>You found a reward!</h2><p>Your mystery gift contained</p>
        <strong className="reward-amount">+{reward?.value||"—"} <small>{reward?.type==="gram"?<><GramIcon size={15}/> GRAM</>:"BEX"}</small></strong>
        <span className="reward-added"><CheckCircle2 size={14}/> Added to your balance</span>
        <button className="primary-button" onClick={onClaimReward}>Claim my gift <Sparkles size={15}/></button>
      </div>
    </div>,document.body)}
    {claimSuccessOpen && createPortal(<div className="reward-backdrop" role="dialog" aria-modal="true" aria-label="Gift successfully claimed"><div className="reward-popup"><div className="reward-popup-glow"></div><span className="reward-kicker"><CheckCircle2 size={13}/> GIFT SUCCESSFULLY CLAIMED</span><div className="reward-gift-mark"><Gift size={30}/></div><h2>Congratulations!</h2><p>You successfully claimed your mystery gift</p><strong className="reward-amount">+{reward?.value||"—"} <small>{reward?.type==="gram"?<><GramIcon size={15}/> GRAM</>:"BEX"}</small></strong><span className="reward-added"><CheckCircle2 size={14}/> Reward credited successfully</span><button className="primary-button" onClick={onDismissReward}>OK</button></div></div>,document.body)}
  </div>;
}

function InvitePage({ user, stats, referrals, campaign, onNavigate }) {
  const [copied,setCopied]=useState(false);
  const [showLegendInfo,setShowLegendInfo]=useState(false);
  const [showGrowthInfo,setShowGrowthInfo]=useState(false);
  const [shareOpen,setShareOpen]=useState(false);
  const [shareBusy,setShareBusy]=useState("");
  const [shareError,setShareError]=useState("");
  const link=user?.referralLink||"";
  const senderFirstName=String(user?.firstName||[user?.firstName,user?.lastName].filter(Boolean).join(" ")||"Your friend").trim().split(/\s+/)[0];
  const referralShareText=`🎁 ${senderFirstName} saved a gift for you! 💚\n\nHey! Your friend invites you to join BOX EARN!\n\nEarn BEX & GRAM, open mystery boxes and spin for exciting rewards. 🎰\n\n📸 SNAPSHOT: 01 JAN 2027\n\n💎 TON LISTING: 20 JAN 2027\n\n💎 18,000 GRAM up for grabs in our referral rewards campaign! 🏆\n\n🎁 Your gift is waiting. Tap below to open BOX EARN! 🚀`;
  async function launchTelegramShare(){
    if(!link||shareBusy)return;const webApp=window.Telegram?.WebApp;setShareError("");
    if(typeof webApp?.shareMessage!=="function"){setShareError("Telegram's prepared-message sharing is unavailable. Please update Telegram and reopen BOX EARN.");return;}
    setShareBusy("telegram");
    try{const prepared=await apiRequest("/api/airdrop/prepare-telegram-share",{method:"POST"});if(!prepared?.messageId)throw new Error("Telegram could not prepare your invitation. Please try again.");let handled=false;
      webApp.shareMessage(prepared.messageId,async sent=>{if(handled)return;handled=true;setShareBusy("");if(!sent){setShareError("Sharing was cancelled. Choose a friend to send your BOX EARN gift.");return;}
        try{await apiRequest("/api/airdrop/share-confirmation",{method:"POST",body:JSON.stringify({platform:"telegram"})});setShareOpen(false);}catch(error){setShareError(error.message||"Your invitation was sent, but BOX EARN could not update the share status.");}});
    }catch(error){setShareBusy("");setShareError(error?.message||"Telegram could not open the recipient picker.");}
  }
  async function launchXShare(){
    if(!link||shareBusy)return;setShareError("");const popup=window.open("https://twitter.com/intent/tweet?text="+encodeURIComponent(referralShareText+"\n\n"+link),"_blank","noopener,noreferrer");
    if(!popup){setShareError("X could not be opened. Please allow pop-ups and try again.");return;}setShareBusy("social");
    try{await apiRequest("/api/airdrop/share-confirmation",{method:"POST",body:JSON.stringify({platform:"social"})});setShareOpen(false);}catch(error){setShareError(error.message||"Could not save your share confirmation.");}finally{setShareBusy("");}
  }
  async function copyLink(){
    if(!link)return;const copyText=referralShareText+"\n\n"+link;
    try{if(navigator.clipboard?.writeText)await navigator.clipboard.writeText(copyText);else{const field=document.createElement("textarea");field.value=copyText;field.setAttribute("readonly","");field.style.position="fixed";field.style.opacity="0";document.body.appendChild(field);field.select();const ok=document.execCommand("copy");document.body.removeChild(field);if(!ok)throw new Error("Clipboard unavailable");}setCopied(true);window.setTimeout(()=>setCopied(false),2200);}catch{setCopied(false);}
  }
  useEffect(()=>{if(!shareOpen)return;const closeOnEscape=event=>{if(event.key==="Escape"&&!shareBusy)setShareOpen(false);};window.addEventListener("keydown",closeOnEscape);return()=>window.removeEventListener("keydown",closeOnEscape);},[shareOpen,shareBusy]);
  const qualified=stats?.qualified||0;
  const growthPartner=qualified>=5;
  const legendEligible=qualified>=10;
  const earnedMicro=(stats?.gramEarnedMicro||0)+(campaign?.milestones||[]).filter(m=>m.claimed).reduce((sum,m)=>sum+Math.round(m.reward*1000000),0);
  const earned=(earnedMicro/1000000).toFixed(3);
  const allocation=(Number(campaign?.budgetMicro??18000000000)/1000000).toLocaleString("en-US",{maximumFractionDigits:0});
  const progress=Math.min(100,qualified/10*100);
  const partnerProgress=Math.min(100,qualified/5*100);
  return <div className="page-content subpage invite-page gifting-invite-page">
    <header className="gifting-intro">
      <span className="gifting-eyebrow"><Gift size={15}/> THE JOY OF SHARING</span>
      <h1>Share a gift.<br/><em>Grow together.</em></h1>
      <p>Bring your FRENDS into BOX EARN.</p>
    </header>

    <section className="gifting-share-panel">
      <div className="gifting-panel-top"><span>YOUR GIFT INVITATION</span><span className="gifting-live"><i/> READY TO SHARE</span></div>
      <div className="gifting-share-art"><span className="gift-orbit gift-orbit-one"/><span className="gift-orbit gift-orbit-two"/><div className="gifting-present"><Gift size={36}/></div></div>
      <h2>Invite your FRENDS</h2>
      <p>Share your BOX EARN invite.</p>
      <div className="gifting-link-box"><Link2 size={17}/><span>{link||"Your invite link will appear here."}</span></div>
      <div className="gifting-share-buttons">
        <button className="primary-button" disabled={!link} onClick={()=>{setShareError("");setShareOpen(true);}}><Gift size={17}/> Share a gift</button>
        <button className="gifting-telegram-button" disabled={!link} onClick={copyLink}>{copied?<><Check size={17}/> Copied</>:<><Copy size={17}/> Copy invite</>}</button>
      </div>
      <div className="gifting-promise"><Gift size={15}/> Your FRENDS can earn BEX and open mystery boxes.</div>
    </section>

    {shareOpen&&createPortal(<div className="referral-share-backdrop" role="presentation" onClick={()=>{if(!shareBusy)setShareOpen(false);}}>
      <section className="referral-share-dialog" role="dialog" aria-modal="true" aria-labelledby="invite-referral-share-title" onClick={event=>event.stopPropagation()}>
        <button type="button" className="referral-share-close" aria-label="Close sharing options" onClick={()=>setShareOpen(false)} disabled={Boolean(shareBusy)}><X size={19}/></button>
        <div className="referral-share-heading"><span className="referral-share-emblem"><Gift size={23}/></span><span className="eyebrow">GIVE A GIFT. EARN TOGETHER.</span><h2 id="invite-referral-share-title">Share with your <em>FRENDS</em></h2><p>Send a BOX EARN invitation and let your FRENDS join the rewards.</p></div>
        <div className="referral-share-options-label">CHOOSE WHERE TO SHARE</div>
        <button type="button" className="referral-share-option telegram" onClick={launchTelegramShare} disabled={Boolean(shareBusy)}><span className="referral-share-option-icon"><Send size={21}/></span><span className="referral-share-option-copy"><b>Share with FRENDS on Telegram</b><small>Send your personal gift invitation</small></span>{shareBusy==="telegram"?<span className="referral-share-option-status">Preparing…</span>:<span className="referral-share-option-arrow"><ArrowUpRight size={17}/></span>}</button>
        <button type="button" className="referral-share-option x" onClick={launchXShare} disabled={Boolean(shareBusy)}><span className="referral-share-option-icon"><span className="referral-share-x-mark">𝕏</span></span><span className="referral-share-option-copy"><b>Share with FRENDS on X</b><small>Post your invitation on X</small></span>{shareBusy==="social"?<span className="referral-share-option-status">Opening…</span>:<span className="referral-share-option-arrow"><ArrowUpRight size={17}/></span>}</button>
        <div className="referral-share-footnote"><Gift size={14}/><span>Your invitation includes your personal referral link.</span></div>
        {shareError&&<p className="referral-share-error" role="alert">{shareError}</p>}
      </section>
    </div>,document.body)}
    {stats&&<section aria-label="Referral totals" style={{padding:"12px 14px",marginBottom:12,border:"1px solid rgba(218,185,112,.38)",borderRadius:18,background:"linear-gradient(120deg,#252a20,#10231e)",color:"#f5f3e9",display:"flex",alignItems:"center",gap:12}}>
      <Users size={24} style={{color:"#e8c77d",flexShrink:0}}/>
      <div style={{flex:1,minWidth:0}}>
        <span style={{display:"block",fontSize:12,color:"#c0c9c1"}}>Total FRENDS</span>
        <strong style={{fontSize:23,lineHeight:1.2,color:"#f4d58c"}}>{stats.total||0}</strong>
      </div>
      <div style={{flex:1,minWidth:0,borderLeft:"1px solid rgba(218,185,112,.25)",paddingLeft:12}}>
        <span style={{display:"block",fontSize:12,color:"#c0c9c1"}}>Qualified</span>
        <strong style={{fontSize:23,lineHeight:1.2,color:"#9be4c3"}}>{stats.qualified||0}</strong>
      </div>
    </section>}
    <section
      className={"growth-partner-status-card "+(growthPartner?"is-active":"")}
      role="button"
      tabIndex={0}
      aria-label="Growth Partner rewards and requirements"
      onClick={()=>setShowGrowthInfo(true)}
      onKeyDown={event=>{if(event.key==="Enter"||event.key===" "){event.preventDefault();setShowGrowthInfo(true);}}}
    >
      <div className="growth-partner-card-topline">
        <span className="eyebrow">GROWTH PARTNER</span>
        <span className="growth-partner-card-hint">REFERRAL REWARDS</span>
      </div>
      <div className="growth-partner-rate"><GramIcon size={25}/><b>0.08 GRAM</b><small>PER QUALIFIED FREND</small></div>
      <strong>{growthPartner?"Growth Partner unlocked":"Unlock Growth Partner"}</strong>
      <p>{growthPartner?"Keep inviting FRENDS to earn 0.08 GRAM per qualified referral.":"Invite 5 qualified FRENDS to earn 0.08 GRAM per referral."}</p>
      <div className="growth-partner-bottom">
        <div className="growth-partner-progress"><b>{Math.min(qualified,5)} / 5</b><i><span style={{width:partnerProgress+"%"}}/></i></div>
        <span className="growth-partner-card-action">VIEW DETAILS <ArrowRight size={14}/></span>
      </div>
    </section>
    {showGrowthInfo&&createPortal(<div className="growth-info-backdrop" role="presentation" onClick={()=>setShowGrowthInfo(false)}>
      <section className="growth-info-dialog" role="dialog" aria-modal="true" aria-labelledby="growth-info-title" onClick={event=>event.stopPropagation()}>
        <button type="button" className="growth-info-close" aria-label="Close Growth Partner details" onClick={()=>setShowGrowthInfo(false)}><X size={20}/></button>
        <span className="growth-info-eyebrow"><Users size={15}/> BOX EARN REFERRAL REWARDS</span>
        <h2 id="growth-info-title">{growthPartner?"You’re a Growth Partner":"Become a Growth Partner"}</h2>
        <div className="growth-info-rate"><GramIcon size={42}/><strong>0.08</strong><span>GRAM<br/>PER QUALIFIED FREND</span></div>
        <p>{growthPartner?"Your Growth Partner reward is active. Keep inviting FRENDS to earn 0.08 GRAM automatically for every qualified referral.":"Invite 5 qualified FRENDS to unlock automatic earnings of 0.08 GRAM for every qualified referral. This reward is separate from the BOX EARN Legend community reward pool and its milestones."}</p>
        <div className="growth-info-steps">
          <div><span>01</span><p><b>Share your invite</b>Send your personal BOX EARN invitation to your FRENDS.</p></div>
          <div><span>02</span><p><b>Help 5 FRENDS get started</b>Each FREND counts after completing two verified earning actions.</p></div>
          <div><span>03</span><p><b>Earn GRAM automatically</b>Once you reach 5 qualified FRENDS, receive 0.08 GRAM for each qualified referral.</p></div>
        </div>
        <div className="growth-info-progress"><span>Your progress</span><strong>{Math.min(qualified,5)} / 5 qualified FRENDS</strong></div>
        <button className="growth-info-done" type="button" onClick={()=>setShowGrowthInfo(false)}>Got it</button>
      </section>
    </div>,document.body)}

    <section
      className={"legend-share-card "+(legendEligible?"is-unlocked":"")}
      aria-label="BOX EARN Community Rewards"
      onClick={()=>setShowLegendInfo(true)}
      onKeyDown={event=>{if(event.key==="Enter"||event.key===" "){event.preventDefault();setShowLegendInfo(true);}}}
      role="button"
      tabIndex={0}
    >
      <div className="legend-card-kicker">BOX EARN COMMUNITY REWARDS</div>
      <div className="legend-card-copy">
        <h2>BOX EARN <em>Legend</em></h2>
      </div>
      <div className="legend-prize">
        <div className="legend-prize-label">COMMUNITY REWARD POOL</div>
        <div className="legend-prize-value"><GramIcon size={43} className="legend-gram-logo"/><strong>{allocation}</strong><span>GRAM</span></div>
      </div>
      <div className="legend-progress-area">
        <div className="legend-progress-top">
          <span><Users size={16}/> QUALIFIED FRENDS</span>
          <strong>{Math.min(qualified,10)}<i>/10</i></strong>
        </div>
        <div className="legend-progress-track" role="progressbar" aria-label="Qualified FRENDS progress" aria-valuemin={0} aria-valuemax={10} aria-valuenow={Math.min(qualified,10)}>
          <i style={{width:progress+"%"}}/>
        </div>
        <span className="legend-progress-caption">{legendEligible?"10 qualified FRENDS reached":"10 qualified referrals to unlock"}</span>
      </div>
      <div className="legend-card-footer">
        <button type="button" className="legend-cta" onClick={event=>{event.stopPropagation();setShowLegendInfo(true);}}>
          {legendEligible?<><span>View rewards</span><ArrowRight size={16}/></>:<><LockKeyhole size={15}/><span>Unlock access</span></>}
        </button>
      </div>
    </section>
    {showLegendInfo&&createPortal(<div className="legend-info-backdrop" role="presentation" onClick={()=>setShowLegendInfo(false)}>
      <section className="legend-info-dialog" role="dialog" aria-modal="true" aria-labelledby="legend-info-title" onClick={event=>event.stopPropagation()}>
        <button type="button" className="legend-info-close" aria-label="Close explanation" onClick={()=>setShowLegendInfo(false)}><X size={20}/></button>
        <span className="legend-info-eyebrow"><Gift size={15}/> BOX EARN COMMUNITY REWARDS</span>
        <h2 id="legend-info-title">{legendEligible?<>Welcome to BOX EARN <em>Legend</em></>:<>Unlock BOX EARN <em>Legend</em></>}</h2>
        {!legendEligible?<>
          <div className="legend-info-locked"><LockKeyhole size={23}/><strong>{Math.min(qualified,10)} / 10 qualified FRENDS</strong><span>{Math.max(0,10-qualified)} more to unlock access</span><i><b style={{width:progress+"%"}}/></i></div>
          <p>Reach 5 qualified FRENDS to activate Growth Partner and earn 0.08 GRAM per qualified referral. Continue to 10 qualified FRENDS to unlock BOX N LEGEND. Each FREND qualifies after completing two verified earning actions.</p>
        </>:<>
          <div className="legend-info-pool"><GramIcon size={38}/><strong>{allocation}</strong><span>GRAM</span><small>Community reward pool</small></div>
          <p>You’ve unlocked BOX N LEGEND. Your Growth Partner earnings remain active, and you can keep growing the community to reach referral milestones.</p>
          <div className="legend-info-steps">
            <div><span>01</span><p><b>Invite your FRENDS</b>Share your personal invitation link.</p></div>
            <div><span>02</span><p><b>Build your qualified count</b>Each FREND qualifies after two verified earning actions.</p></div>
            <div><span>03</span><p><b>Reach the milestones</b>Earn the listed GRAM bonuses as your community grows.</p></div>
          </div>
        </>}
        <div className="legend-info-progress"><span>Your progress</span><strong>{Math.min(qualified,10)} / 10 qualified FRENDS</strong></div>
        <button type="button" className="legend-info-done" onClick={()=>setShowLegendInfo(false)}>Got it</button>
      </section>
    </div>,document.body)}

    {legendEligible&&<section className="gifting-milestones">
      <div className="gifting-section-head"><div><span className="eyebrow">KEEP GROWING</span><h2>Referral milestones</h2></div><span>ONE-TIME BONUSES</span></div>
      {(campaign?.milestones||[{count:200,reward:20},{count:500,reward:50},{count:1000,reward:100},{count:5000,reward:500},{count:10000,reward:1000}]).map(m=>{const reached=(stats?.total||0)>=m.count,bar=Math.min(100,(stats?.total||0)/m.count*100);return <article className={"gifting-milestone "+(m.claimed?"claimed":reached?"reached":"")} key={m.count}><span className="gifting-milestone-gift">{m.claimed?<Check size={17}/>:<Gift size={17}/>}</span><div><b>{m.count.toLocaleString()} FRENDS</b><div className="gifting-milestone-track"><i style={{width:bar+"%"}}/></div><small>{m.claimed?"REWARD RECEIVED":reached?"MILESTONE REACHED":"KEEP SHARING"}</small></div><strong><GramIcon size={25}/>{m.reward} GRAM</strong></article>;})}
    </section>}

    <section className="gifting-friends-section">
      <div className="gifting-section-head"><div><span className="eyebrow">YOUR INVITATIONS</span><h2>Your FRENDS</h2></div><span>{referrals.length} SHOWN</span></div>
      {referrals.length?<div className="task-list">{referrals.map(r=><article className="task-card gifting-friend-row" key={r.telegram_id}><span className="gifting-friend-avatar"><Users size={18}/></span><div><h3>{r.username?"@"+r.username:r.first_name||"BOX EARN FREND"}</h3><p>Joined {new Date(r.created_at).toLocaleDateString()}</p></div><span className={"growth-referral-status "+(r.status==="qualified"?"qualified":"pending")}>{r.status==="qualified"?"Qualified":"In progress"}</span></article>)}</div>:<div className="gifting-empty"><Gift size={27}/><b>Your first FREND is one invite away.</b></div>}
    </section>
  </div>;
}
function ProfilePage({ user, referralStats, onWithdraw }) {
  return <div className="page-content subpage profile-page"><div className="page-intro"><span className="eyebrow">YOUR ACCOUNT</span><h1>Profile<span className="green-dot">.</span></h1><p className="muted">Manage your account.</p></div>
    <div className="profile-card"><div className="avatar"><UserRound size={25}/></div><div><b>{user?.firstName||"BOX EARN member"}</b><span>{user?.username?"@"+user.username:"Telegram account"}</span></div><span className={"member-pill "+((referralStats?.qualified||0)>=10?"legend-member":(referralStats?.qualified||0)>=5?"growth-member":"")}>{(referralStats?.qualified||0)>=10?"BOX N LEGEND":(referralStats?.qualified||0)>=5?"GROWTH PARTNER":"MEMBER"}</span></div>
    <div className="wallet-panel"><div className="wallet-panel-head"><span><Wallet size={16}/> WALLET BALANCE</span><span className="secure-label"><LockKeyhole size={12}/> SECURE</span></div><b>{Number(user?.balanceUsdt||0).toFixed(2)} <small>USDT</small></b><p>Minimum withdrawal: $0.10 USDT · BEP20</p><button className="primary-button" onClick={onWithdraw}><ArrowDownToLine size={16}/> Withdraw funds</button></div>
    <SectionTitle eyebrow="ACCOUNT" title="Account settings"/>
    <div className="settings-list"><button><span><History size={18}/> Transaction history</span><ChevronRight size={17}/></button><button><Wallet size={18}/><span>Withdrawal history</span><ChevronRight size={17}/></button><button><Settings size={18}/><span>Preferences</span><ChevronRight size={17}/></button><button><CircleHelp size={18}/><span>Help & support</span><ChevronRight size={17}/></button><button><LogOut size={18}/><span>Sign out</span><ChevronRight size={17}/></button></div>
    <div className="notice-card"><ShieldCheck size={18}/><p>Withdrawals are reviewed before payment.</p></div>
  </div>;
}


function AirdropPage({ user, airdrop, onAirdropUpdate, onNavigate }) {
  const [now,setNow]=useState(Date.now());
  useEffect(()=>{
    const timer=window.setInterval(()=>setNow(Date.now()),1000);
    return ()=>window.clearInterval(timer);
  },[]);
  const snapshotAt=Date.parse("2027-01-02T00:00:00+01:00");
  const total=Math.max(0,snapshotAt-now);
  const snapshot={days:Math.floor(total/86400000),hours:Math.floor(total/3600000)%24,minutes:Math.floor(total/60000)%60,seconds:Math.floor(total/1000)%60};
  const referralSharingComplete=Boolean(airdrop?.telegramShared&&airdrop?.socialShared);
  const referralRequirementComplete=referralSharingComplete&&(airdrop?.referralCount||0)>=2;
  const requirements=[
    {key:"channelJoined",number:"01",title:"Join the official BOX EARN channel",detail:"Join the official Telegram channel."},
    {key:"profileNameValid",number:"02",title:"Update your Telegram profile name",detail:'Add “BOX EARN” to your first or last name.'},
    {key:"walletSubmitted",number:"03",title:"Submit your TON wallet",detail:"Submit a TON wallet you control."},
    {key:"referralRequirement",number:"04",title:"Share and invite 2 FRENDS",detail:"Share on Telegram + another social app; invite 2 FRENDS.",count:true}
  ];
  const completed=requirements.filter(item=>item.key==="referralRequirement"?referralRequirementComplete:Boolean(airdrop?.[item.key])).length;
  return <div className="page-content subpage airdrop-page">
    <header className="airdrop-page-heading"><span className="airdrop-page-mark"><AirdropIcon size={43}/></span><div><span className="eyebrow">BOX EARN · BEX CAMPAIGN</span><h1>Your BEX Airdrop<span className="green-dot">.</span></h1><p>Complete the checklist before snapshot day.</p></div></header>
    <section className="snapshot-feature">
      <div className="snapshot-feature-top"><span className="snapshot-live-indicator"><i/> UPCOMING MILESTONE</span><span className="snapshot-season">2026 / 2027</span></div>
      <div className="snapshot-feature-main">
        <div className="snapshot-feature-copy"><span className="snapshot-overline">THE BEX AIRDROP SNAPSHOT</span><h2>Be ready<br/>when it counts.</h2><p>Your eligibility is checked on snapshot day.</p></div>
        <div className="snapshot-date-lockup"><strong>01</strong><span>JANUARY</span><small>2027</small></div>
      </div>
      <div className="snapshot-countdown-block"><div className="snapshot-countdown-label"><span>TIME UNTIL SNAPSHOT</span><span>AFRICA / LAGOS</span></div><div className="snapshot-countdown-values">{Object.entries(snapshot).map(([label,value])=><div key={label}><b>{String(value).padStart(2,"0")}</b><small>{label}</small></div>)}</div></div>
      <button className="snapshot-jump-button" type="button" onClick={()=>document.getElementById("bex-eligibility")?.scrollIntoView({behavior:"smooth",block:"start"})}>Review eligibility requirements <ArrowDownToLine size={16}/></button>
    </section>
    <section className="listing-milestone">
      <span className="listing-ton-logo" aria-label="TON logo"><svg viewBox="0 0 56 56" aria-hidden="true"><circle cx="28" cy="28" r="28" fill="#0098EA"/><path d="M37.56 15.63H18.44c-3.52 0-5.75 3.79-3.98 6.86l11.8 20.45c.77 1.34 2.7 1.34 3.47 0l11.8-20.45c1.77-3.06-.46-6.86-3.97-6.86ZM26.25 36.81 17.48 20.74c-.41-.71.1-1.62.96-1.62h7.81v17.69Zm3.49 0V19.12h7.82c.86 0 1.37.91.95 1.62l-8.77 16.07Z" fill="#fff"/></svg></span>
      <div className="listing-milestone-copy"><span className="eyebrow">NEXT MILESTONE</span><h2>BEX listing on TON</h2><p>20 January 2027</p></div><span className="listing-milestone-status">AFTER SNAPSHOT</span>
    </section>
    <section className="supply-feature">
      <div className="supply-feature-top"><div><span className="eyebrow">BUILT WITH A FIXED LIMIT</span><h2>BEX supply</h2></div><span className="supply-lock-mark"><LockKeyhole size={19}/></span></div>
      <div className="supply-number-line"><strong>9.2B</strong><span>BEX<br/><small>TOTAL SUPPLY</small></span></div>
      <div className="supply-feature-rule"><i/></div>
      <div className="supply-feature-foot"><span><Infinity size={17}/> No additional minting</span><span>9,200,000,000 BEX</span></div>
    </section>
    <section className="distribution-section">
      <div className="distribution-heading"><span className="eyebrow">HOW BEX IS ALLOCATED</span><h2>Token distribution</h2><p>Fixed supply: 9.2 billion BEX.</p></div>
      <div className="distribution-total"><span>COMMUNITY-LED DISTRIBUTION</span><b>65% <small>to the community</small></b></div>
      <div className="distribution-bars">
        <div className="distribution-row"><div className="distribution-label"><span className="dist-icon dist-community"><Users size={18} fill="currentColor" strokeWidth={1.7}/></span><b>Community</b><strong>65%</strong></div><div className="distribution-track"><i className="dist-community-fill" style={{width:"65%"}}/></div><small>5.98 billion BEX</small></div>
        <div className="distribution-row"><div className="distribution-label"><span className="dist-icon dist-liquidity"><Droplet size={18} fill="currentColor" strokeWidth={1.7}/></span><b>Liquidity</b><strong>20%</strong></div><div className="distribution-track"><i className="dist-liquidity-fill" style={{width:"20%"}}/></div><small>1.84 billion BEX</small></div>
        <div className="distribution-row"><div className="distribution-label"><span className="dist-icon dist-marketing"><Megaphone size={18} fill="currentColor" strokeWidth={1.7}/></span><b>Marketing</b><strong>5%</strong></div><div className="distribution-track"><i className="dist-marketing-fill" style={{width:"5%"}}/></div><small>460 million BEX</small></div>
        <div className="distribution-row"><div className="distribution-label"><span className="dist-icon dist-future"><Rocket size={18} fill="currentColor" strokeWidth={1.7}/></span><b>Future Projects</b><strong>5%</strong></div><div className="distribution-track"><i className="dist-future-fill" style={{width:"5%"}}/></div><small>460 million BEX</small></div>
        <div className="distribution-row"><div className="distribution-label"><span className="dist-icon dist-team"><Briefcase size={18} fill="currentColor" strokeWidth={1.7}/></span><b>Team</b><strong>5%</strong></div><div className="distribution-track"><i className="dist-team-fill" style={{width:"5%"}}/></div><small>460 million BEX</small></div>
      </div>
      <div className="distribution-footer"><span className="ton-mini-logo"><svg viewBox="0 0 56 56" aria-hidden="true"><circle cx="28" cy="28" r="28" fill="#0098EA"/><path d="M37.56 15.63H18.44c-3.52 0-5.75 3.79-3.98 6.86l11.8 20.45c.77 1.34 2.7 1.34 3.47 0l11.8-20.45c1.77-3.06-.46-6.86-3.97-6.86ZM26.25 36.81 17.48 20.74c-.41-.71.1-1.62.96-1.62h7.81v17.69Zm3.49 0V19.12h7.82c.86 0 1.37.91.95 1.62l-8.77 16.07Z" fill="#fff"/></svg></span><span><b>TON ecosystem</b><small>Planned listing network for BEX</small></span></div>
    </section>
    <section className="eligibility-redesign" id="bex-eligibility">
      <div className="eligibility-redesign-head">
        <div><span className="eyebrow">YOUR SNAPSHOT CHECKLIST</span><h2>Snapshot eligibility</h2><p>4 steps · Snapshot 1 January 2027</p></div>
        <div className="eligibility-score"><b>{completed}<small>/4</small></b><span>DONE</span></div>
      </div>
      <div className="eligibility-meter"><i style={{width:(completed/4*100)+"%"}}/></div>
      <div className="eligibility-redesign-list">{requirements.map(item=>{
        const done=item.key==="referralRequirement"?referralRequirementComplete:Boolean(airdrop?.[item.key]);
        return <article className={"eligibility-redesign-item "+(done?"complete":"")} key={item.key}>
          <div className="eligibility-number" aria-label={done?"Completed":"Not completed"}>{done?<Check size={15}/>:item.number}</div>
          <div className="eligibility-item-main">
            <div className="eligibility-item-title"><h3>{item.title}</h3><span>{done?"DONE":"REQUIRED"}</span></div>
            <p>{item.detail}</p>
            {item.count&&<div className="snapshot-referral-checks compact">
              <div className={airdrop?.telegramShared?"is-done":""}><span>{airdrop?.telegramShared?<Check size={10}/>:<Send size={10}/>}</span><b>Telegram</b><small>{airdrop?.telegramShared?"Shared":"Share"}</small></div>
              <div className={airdrop?.socialShared?"is-done":""}><span>{airdrop?.socialShared?<Check size={10}/>:<Megaphone size={10}/>}</span><b>Other app</b><small>{airdrop?.socialShared?"Shared":"Share"}</small></div>
              <div className={(airdrop?.referralCount||0)>=2?"is-done":""}><span><Users size={10}/></span><b>{Math.min(airdrop?.referralCount||0,2)}/2 FRENDS</b><small>Joined</small></div>
            </div>}
          </div>
        </article>;
      })}</div>
      <div className={"eligibility-final-state compact "+(completed===4?"ready":"")}>{completed===4?<CheckCircle2 size={16}/>:<ShieldCheck size={16}/>}<b>{completed===4?"You're eligible for the snapshot.":"Complete the remaining steps to qualify."}</b></div>
      <div className="snapshot-completion-reward compact"><div><span className="eyebrow">SNAPSHOT REWARD</span><strong><Coins size={17} className="bex-reward-coin"/> 560 BEX <i>·</i> 3 boxes</strong><p>{airdrop?.snapshotRewardAwarded?"Reward credited.":"Earn this when all 4 steps are complete."}</p></div><span className="snapshot-reward-gift"><Gift size={19}/></span></div>
      <button className="snapshot-complete-cta" type="button" onClick={()=>{onNavigate("tasks");window.setTimeout(()=>document.getElementById("snapshot-requirements")?.scrollIntoView({behavior:"smooth",block:"start"}),120);}}>Complete checklist <ArrowRight size={16}/></button>
    </section>
    <p className="airdrop-disclaimer">Eligibility does not guarantee a specific BEX allocation.</p>
  </div>;
}

function RewardCelebration({ reward, claimed, onClaim, onDismiss, referralLink }) {
  const [shareError,setShareError]=useState("");
  function shareReward(){
    if(!claimed||!referralLink)return;
    const summary=(reward.items||[]).filter(item=>Number(item.value)>0).map(item=>`${item.value} ${item.label}`).join(", ");
    const message=`🎁 I just earned ${summary} on BOX EARN! Join me to open mystery boxes and earn rewards. 💚`;
    const url="https://t.me/share/url?url="+encodeURIComponent(referralLink)+"&text="+encodeURIComponent(message);
    try{const webApp=window.Telegram?.WebApp;if(webApp?.openTelegramLink)webApp.openTelegramLink(url);else window.open(url,"_blank","noopener,noreferrer");}catch{setShareError("Could not open Telegram sharing. Please try again.");}
  }
  if (!reward) return null;
  const items = (reward.items || []).filter(item => Number(item.value) > 0);
  return createPortal(<div className="reward-backdrop" role="presentation">
    <div className="reward-popup" role="dialog" aria-modal="true" aria-labelledby="earned-reward-title">
      <div className="reward-popup-glow"></div>
      <span className="reward-kicker">{claimed?<><CheckCircle2 size={13}/> REWARD SUCCESSFULLY CLAIMED</>:<><Sparkles size={13}/> A LITTLE SOMETHING FOR YOU</>}</span>
      <div className="reward-gift-mark">{claimed?<CheckCircle2 size={30}/>:<Gift size={30}/>}</div>
      <h2 id="earned-reward-title">{claimed?"Congratulations!":(reward.title||"You earned a reward!")}</h2>
      <p>{claimed?"Your reward has been credited successfully.":(reward.description||"Your reward is ready to claim.")}</p>
      <div className="earned-reward-items">{items.map((item,index)=><strong className="reward-amount" key={item.label+index}>+{item.value} <small>{item.label==="GRAM"?<><GramIcon size={15}/> GRAM</>:item.label}</small></strong>)}</div>
      <span className="reward-added"><CheckCircle2 size={14}/>{claimed?"Reward credited successfully":"Added to your balance"}</span>
      {claimed&&referralLink&&<button className="primary-button" type="button" onClick={shareReward}><Send size={15}/> Share with FRENDS</button>}
      {shareError&&<p role="status">{shareError}</p>}
      {claimed?<button className="primary-button" type="button" onClick={onDismiss}>OK</button>:<button className="primary-button" type="button" onClick={onClaim}>Claim my reward <Sparkles size={15}/></button>}
    </div>
  </div>,document.body);
}

export default function App() {
  const [active,setActive]=useState("home");
  const [user,setUser]=useState(null);
  const [onboardingOpen,setOnboardingOpen]=useState(false);
  const [stats,setStats]=useState(null);
  const [referralCampaign,setReferralCampaign]=useState(null);
  const [spinInfo,setSpinInfo]=useState(null);
  const [spinResult,setSpinResult]=useState(null);
  const [spinning,setSpinning]=useState(false);
  const [referrals,setReferrals]=useState([]);
  const [tasks,setTasks]=useState([]);
  const [airdrop,setAirdrop]=useState(null);
  const [channelJoinStarted,setChannelJoinStarted]=useState(()=>Boolean(window.sessionStorage.getItem("boxearn_channel_join_started")));
  const [channelVerifying,setChannelVerifying]=useState(false);
  const [channelVerifyMessage,setChannelVerifyMessage]=useState("");
  const [channelVerifyOpen,setChannelVerifyOpen]=useState(false);
  const [hiddenTaskIds,setHiddenTaskIds]=useState([]);
  const [adStats,setAdStats]=useState(null);
  const [adCooldown,setAdCooldown]=useState(0);
  const [activity,setActivity]=useState([]);
  const [activityStats,setActivityStats]=useState(null);
  const [loading,setLoading]=useState(true);
  const [error,setError]=useState("");
  const [notice,setNotice]=useState("");
  const [notifications,setNotifications]=useState([]);
  const [notificationsOpen,setNotificationsOpen]=useState(false);
  const [notificationsLoading,setNotificationsLoading]=useState(false);
  const [checkingIn,setCheckingIn]=useState(false);
  const [submitting,setSubmitting]=useState("");
  const [opening,setOpening]=useState(false);
  const [watchingAd,setWatchingAd]=useState(false);
  const [lastReward,setLastReward]=useState("");
  const [revealing,setRevealing]=useState(false);
  const [pendingReward,setPendingReward]=useState("");
  const [rewardModalOpen,setRewardModalOpen]=useState(false);
  const [claimSuccessOpen,setClaimSuccessOpen]=useState(false);
  const [earnedReward,setEarnedReward]=useState(null);
  const [earnedRewardClaimed,setEarnedRewardClaimed]=useState(false);
  const [boxCountOverride,setBoxCountOverride]=useState(null);
  const [soundOn,setSoundOn]=useState(true);
  const rewardAudio=useRef(null);
  const activityRef=useRef(null);
  const [withdrawOpen,setWithdrawOpen]=useState(false);
  const current=useMemo(()=>navItems.find(n=>n.id===active),[active]);



  async function refreshData() {
    const results=await Promise.all([apiRequest("/api/me"),apiRequest("/api/referrals"),apiRequest("/api/tasks"),apiRequest("/api/ads/stats"),apiRequest("/api/activity"),apiRequest("/api/airdrop"),apiRequest("/api/spin"),apiRequest("/api/notifications")]);
    setUser(results[0].user); setOnboardingOpen(!results[0].onboardingCompleted); setStats(results[1].stats); setReferralCampaign(results[1].campaign||null); setSpinInfo(results[6]||null); setReferrals(results[1].referrals||[]); setTasks(results[2].tasks||[]); setAdStats(results[3].stats); setAdCooldown(results[3].stats?.cooldownRemainingSeconds||0); const nextActivity=results[4].activity||[]; if(activityRef.current){const known=new Set(activityRef.current.map(item=>item.reference||item.event_type+":"+item.created_at));const fresh=nextActivity.filter(item=>!known.has(item.reference||item.event_type+":"+item.created_at)&&["task_approved","referral_milestone","referral_snapshot_bonus","referral_welcome_gift","welcome_bonus"].includes(item.event_type));if(fresh.length){const bex=fresh.reduce((sum,item)=>sum+Number(item.amount_bex||0),0);const gram=fresh.reduce((sum,item)=>sum+Number(item.amount_gram_micro||0),0)/1000000;const boxes=fresh.reduce((sum,item)=>sum+Number(item.boxes_delta||0),0);const spins=fresh.reduce((sum,item)=>sum+Number(item.spins_delta||0),0);const items=[...(bex>0?[{value:bex,label:"BEX"}]:[]),...(gram>0?[{value:formatSlotGram(gram),label:"GRAM"}]:[]),...(boxes>0?[{value:boxes,label:boxes===1?"MYSTERY BOX":"MYSTERY BOXES"}]:[]),...(spins>0?[{value:spins,label:spins===1?"DAILY SPIN":"DAILY SPINS"}]:[])];if(items.length){setEarnedReward({title:"New rewards credited",description:"Your BOX EARN rewards are ready to claim.",items});setEarnedRewardClaimed(false);}}} activityRef.current=nextActivity; setActivity(nextActivity); setActivityStats(results[4].stats||null); const nextAirdrop=results[5].airdrop||null; if(nextAirdrop?.snapshotRewardAwarded&&!airdrop?.snapshotRewardAwarded){setEarnedReward({title:"Snapshot reward unlocked",description:"You completed the BOX EARN snapshot requirements.",items:[{value:560,label:"BEX"},{value:3,label:"MYSTERY BOXES"}]});setEarnedRewardClaimed(false);} setAirdrop(nextAirdrop);
    setNotifications(results[7]?.notifications||[]);
  }
  useEffect(()=>{
    const refreshOnReturn=()=>{
      if(document.visibilityState==="visible") refreshData().catch(()=>{});
    };
    window.addEventListener("focus",refreshOnReturn);
    document.addEventListener("visibilitychange",refreshOnReturn);
    return ()=>{
      window.removeEventListener("focus",refreshOnReturn);
      document.removeEventListener("visibilitychange",refreshOnReturn);
    };
  },[]);
  useEffect(()=>{
    let live=true;
    (async()=>{
      try {
        const auth=await authenticate();
        if(!live)return;
        setUser(auth.user);
        setOnboardingOpen(!auth.onboardingCompleted);
        await refreshData();
      } catch(e) { if(live)setError(e.message||"Unable to connect."); }
      finally { if(live)setLoading(false); }
    })();
    return ()=>{live=false;};
  },[]);

  async function loadNotifications() {
    setNotificationsLoading(true);
    try { const result=await apiRequest("/api/notifications"); setNotifications(result.notifications||[]); }
    catch(e) { setNotice(e.message||"Notifications could not be loaded."); }
    finally { setNotificationsLoading(false); }
  }
  async function markNotificationRead(id) {
    try {
      await apiRequest("/api/notifications/read",{method:"POST",body:JSON.stringify({id})});
      setNotifications(items=>items.map(item=>item.id===id?{...item,readAt:new Date().toISOString()}:item));
    } catch(e) { setNotice(e.message||"Could not update notification."); }
  }
  async function dismissNotification(id) {
    try {
      await apiRequest("/api/notifications/dismiss",{method:"POST",body:JSON.stringify({id})});
      setNotifications(items=>items.filter(item=>item.id!==id));
    } catch(e) { setNotice(e.message||"Could not dismiss notification."); }
  }
  function toggleNotifications() {
    const next=!notificationsOpen;
    setNotificationsOpen(next);
    if(next) loadNotifications();
  }
  useEffect(()=>{
    const timer=window.setInterval(()=>apiRequest("/api/notifications").then(result=>setNotifications(result.notifications||[])).catch(()=>{}),30000);
    return ()=>window.clearInterval(timer);
  },[]);

  useEffect(()=>{
    if(adCooldown<=0)return undefined;
    const timer=window.setInterval(()=>setAdCooldown(value=>Math.max(0,value-1)),1000);
    return ()=>window.clearInterval(timer);
  },[adCooldown>0]);

  const dateParts=Object.fromEntries(new Intl.DateTimeFormat("en-GB",{timeZone:"Africa/Lagos",year:"numeric",month:"2-digit",day:"2-digit"}).formatToParts(new Date()).map(p=>[p.type,p.value]));
  const today=dateParts.year+"-"+dateParts.month+"-"+dateParts.day;
  const yesterdayDate=new Date(today+"T12:00:00Z"); yesterdayDate.setUTCDate(yesterdayDate.getUTCDate()-1);
  const yesterday=yesterdayDate.toISOString().slice(0,10);
  const checkedIn=user?.lastCheckinDate===today;
  const previousCheckinDay=user?.lastCheckinDate===yesterday?(user?.checkinProgressDay||user?.checkinDay||0):0;
  const checkinDay=checkedIn?(user?.checkinProgressDay||user?.checkinDay||1):(previousCheckinDay>=40?1:previousCheckinDay+1);
  async function perform(action,success) {
    setNotice("");
    try { const result=await action(); await refreshData(); if(success)setNotice(success); return result; }
    catch(e) { setNotice(e.message||"Something went wrong."); return null; }
  }
  async function checkIn() {
    if(checkedIn||checkingIn)return;
    setCheckingIn(true);
    const result=await perform(()=>apiRequest("/api/checkin",{method:"POST",body:"{}"}));
    if(result){setEarnedReward({title:"Daily reward unlocked",description:"Your daily check-in reward is ready.",items:[{value:result.bexAwarded,label:"BEX"},...(result.boxesAwarded>0?[{value:result.boxesAwarded,label:result.boxesAwarded===1?"MYSTERY BOX":"MYSTERY BOXES"}]:[])]});setEarnedRewardClaimed(false);}
    setCheckingIn(false);
  }
  function playRewardChime() {
    if (!soundOn || !rewardAudio.current) return;
    const ctx=rewardAudio.current;
    const now=ctx.currentTime;
    [659.25,783.99,987.77,1318.51].forEach((frequency,index)=>{
      const oscillator=ctx.createOscillator();
      const gain=ctx.createGain();
      oscillator.type="sine"; oscillator.frequency.value=frequency;
      gain.gain.setValueAtTime(0.0001,now+index*0.105);
      gain.gain.exponentialRampToValueAtTime(0.12,now+index*0.105+0.025);
      gain.gain.exponentialRampToValueAtTime(0.0001,now+index*0.105+0.34);
      oscillator.connect(gain); gain.connect(ctx.destination);
      oscillator.start(now+index*0.105); oscillator.stop(now+index*0.105+0.36);
    });
  }
  function finishReveal() {
    if (!pendingReward) return;
    setLastReward(pendingReward);
    setPendingReward("");
    setRevealing(false);
    setRewardModalOpen(true);
    playRewardChime();
  }
  useEffect(() => {
    if (!claimSuccessOpen && !earnedRewardClaimed) return undefined;
    const colors = ["#12b875", "#e6bd68", "#f4e7c5", "#68dce4", "#a88be8", "#ffffff"];
    const timers = [];
    const burst = (origin,count,spread,velocity) => confetti({particleCount:count,spread,startVelocity:velocity,gravity:.82,ticks:260,decay:.91,scalar:1.08,origin,colors,shapes:["square","circle"],zIndex:10000});
    burst({x:.5,y:.56},170,115,58);
    timers.push(window.setTimeout(()=>burst({x:.18,y:.62},75,85,52),180));
    timers.push(window.setTimeout(()=>burst({x:.82,y:.62},75,85,52),280));
    timers.push(window.setTimeout(()=>confetti({particleCount:45,spread:360,startVelocity:34,gravity:1.05,ticks:220,scalar:1.25,origin:{x:.5,y:.42},colors,shapes:["star","circle"],zIndex:10000}),620));
    let frameId;
    const end=Date.now()+2100;
    const sideCannons=()=>{burst({x:0,y:.68},4,48,34);burst({x:1,y:.68},4,48,34);if(Date.now()<end)frameId=requestAnimationFrame(sideCannons);};
    frameId=requestAnimationFrame(sideCannons);
    return ()=>{timers.forEach(window.clearTimeout);cancelAnimationFrame(frameId);confetti.reset();};
  }, [claimSuccessOpen, earnedRewardClaimed]);
  useEffect(() => {
    if (!revealing || !pendingReward) return undefined;
    // Fallback for devices that fail to dispatch animationend (e.g. a tab resumes late).
    const fallback = window.setTimeout(finishReveal, 5000);
    return () => window.clearTimeout(fallback);
  }, [revealing, pendingReward]);
  async function openBox() {
    if(opening||revealing||!(user?.boxes>0))return;
    setOpening(true);setBoxCountOverride(user?.boxes ?? 0);setLastReward("");setPendingReward("");setRewardModalOpen(false);setClaimSuccessOpen(false);
    try { const AudioCtx=window.AudioContext||window.webkitAudioContext; if(AudioCtx){ if(!rewardAudio.current) rewardAudio.current=new AudioCtx(); if(rewardAudio.current.state==="suspended") rewardAudio.current.resume(); } } catch {}
    try {
      // The API commits the box deduction, reward and ledger entry before any reveal begins.
      const result=await apiRequest("/api/boxes/open",{method:"POST",body:"{}"});
      if (!result?.ok || !result?.rewardValue) throw new Error("The server did not confirm this box opening.");
      await refreshData().catch(()=>{});
      setPendingReward({type:result.rewardType,value:result.rewardValue});
      setRevealing(true);
    } catch(e) {
      setNotice(e.message||"The box could not be opened. Please try again.");
    } finally { setOpening(false); }
  }
  async function spinPrizeDrop() {
    if(spinning||spinInfo?.canSpin===false)return null;
    setSpinning(true);setSpinResult(null);setNotice("");
    try{
      const result=await apiRequest("/api/spin",{method:"POST",body:"{}"});
      setSpinResult(result.spin);
      await refreshData().catch(()=>{});
      return result.spin;
    }catch(e){
      setSpinning(false);
      setNotice(e.message||"Daily Spin could not start. Please try again.");
      return null;
    }
  }
  async function watchAd() {
    if (watchingAd) return;
    if ((adStats?.dailyAdsUsed||0)>=3) { setNotice("You have reached your limit of 3 ads today. Come back tomorrow."); return; }
    if (!hasMonetagZone) { setNotice("Rewarded ads are being configured. Please try again soon."); return; }
    if (adCooldown>0) { setNotice("Your next ad is available in "+Math.floor(adCooldown/60)+":"+String(adCooldown%60).padStart(2,"0")+"."); return; }
    setWatchingAd(true); setNotice("");
    const viewsBefore=adStats?.verifiedViews||0;
    try {
      const session=await apiRequest("/api/ads/session",{method:"POST",body:"{}"});
      await playRewardedAd(session.ymid);
      let verified=false;
      for(let attempt=0;attempt<12;attempt++){
        await new Promise(resolve=>window.setTimeout(resolve,1000));
        const result=await apiRequest("/api/ads/stats");
        if((result.stats?.verifiedViews||0)>viewsBefore){verified=true;break;}
      }
      await refreshData();
      if(verified){setEarnedReward({title:"Ad reward unlocked",description:"Thanks for watching. Your verified ad reward is ready.",items:[{value:30,label:"BEX"},{value:1,label:"MYSTERY BOX"}]});setEarnedRewardClaimed(false);}else setNotice("Your ad is awaiting confirmation. Your 30 BEX and mystery box will be credited automatically once the view is verified.");
    } catch(e) {
      if(e?.status===429 || e?.code==="ad_cooldown") {
        const seconds=e.retryAfterSeconds||1500;
        setAdCooldown(seconds);
        setNotice("Please wait "+Math.ceil(seconds/60)+" minute(s) before watching another ad.");
      } else setNotice(e.message || "The ad could not be started. Please try again later.");
    } finally { try { await refreshData(); } catch {} setWatchingAd(false); }
  }
  async function finishOnboarding() {
    await apiRequest("/api/onboarding/complete",{method:"POST",body:"{}"});
    await refreshData();
    setOnboardingOpen(false);
    setActive("tasks");
    window.setTimeout(()=>document.getElementById("snapshot-requirements")?.scrollIntoView({behavior:"smooth",block:"start"}),220);
  }
  async function submitTask(taskId) {
    setSubmitting(taskId);
    const result=await perform(()=>apiRequest("/api/tasks/submit",{method:"POST",body:JSON.stringify({taskId})}),"Task submitted for review. Your reward will be credited after approval.");
    if(result?.ok) setHiddenTaskIds(ids=>ids.includes(taskId)?ids:[...ids,taskId]);
    setSubmitting("");
    return result;
  }
  if(loading)return <div className="app-shell loading-screen">
    <div className="loading-orbit loading-orbit-one" aria-hidden="true"></div>
    <div className="loading-orbit loading-orbit-two" aria-hidden="true"></div>
    <div className="loading-logo-pulse"><Brand/><span className="loading-heartbeat" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></span></div>
    <div className="loading-copy"><b>BOX EARN</b><span>Connecting securely</span><div className="loading-progress"><i></i></div></div>
  </div>;
  if(error&&!user)return <div className="app-shell"><header className="topbar"><Brand/><NotificationCenter notifications={notifications} unreadCount={notifications.filter(item=>!item.readAt).length} open={notificationsOpen} onToggle={toggleNotifications} onRead={markNotificationRead} onDismiss={dismissNotification} onNavigate={setActive} loading={notificationsLoading}/></header><div className="page-content subpage"><div className="empty-state"><ShieldCheck size={24}/><b>Telegram sign-in required</b><span>{error}</span><p>Open the BOX EARN Mini App from @boxearnrobot in Telegram.</p></div></div></div>;

  return <div className="app-shell">
    <header className="topbar"><Brand/><NotificationCenter notifications={notifications} unreadCount={notifications.filter(item=>!item.readAt).length} open={notificationsOpen} onToggle={toggleNotifications} onRead={markNotificationRead} onNavigate={setActive} loading={notificationsLoading}/></header>
    <main key={active} className="main-view">
      {active==="home"&&<HomePage adStats={adStats} user={user} referralStats={stats} onNavigate={setActive} checkedIn={checkedIn} checkinDay={checkinDay} onCheckIn={checkIn} checkingIn={checkingIn} spinInfo={spinInfo} onOpenWithdraw={()=>setWithdrawOpen(true)}/>}
      {active==="tasks"&&<TasksPage user={user} tasks={tasks} hiddenTaskIds={hiddenTaskIds} onSubmit={submitTask} submitting={submitting} onWatchAd={watchAd} watchingAd={watchingAd} adCooldown={adCooldown} adStats={adStats} onNavigate={setActive} airdrop={airdrop} onAirdropUpdate={async next=>{if(next)setAirdrop(next);else{const result=await apiRequest("/api/airdrop");setAirdrop(result.airdrop);}}} channelJoinStarted={channelJoinStarted} setChannelJoinStarted={setChannelJoinStarted} channelVerifying={channelVerifying} setChannelVerifying={setChannelVerifying} channelVerifyOpen={channelVerifyOpen} setChannelVerifyOpen={setChannelVerifyOpen} channelVerifyMessage={channelVerifyMessage} setChannelVerifyMessage={setChannelVerifyMessage}/>}
      {active==="boxes"&&<BoxesPage user={user} boxCountOverride={boxCountOverride} onOpen={openBox} opening={opening} revealing={revealing} reward={lastReward} onRevealComplete={finishReveal} rewardModalOpen={rewardModalOpen} onClaimReward={()=>{setRewardModalOpen(false);setClaimSuccessOpen(true);}} claimSuccessOpen={claimSuccessOpen} onDismissReward={()=>{setClaimSuccessOpen(false);setBoxCountOverride(null);}} soundOn={soundOn} onToggleSound={()=>setSoundOn(v=>!v)} spinInfo={spinInfo} spinResult={spinResult} spinning={spinning} onSpin={spinPrizeDrop} onSpinComplete={result=>{setSpinning(false);if(result&&result.rewardType!=="none"){const items=result.rewardType==="gram"?[{value:formatSlotGram(Number(result.rewardGramMicro||0)/1000000),label:"GRAM"}]:result.rewardType==="bex"?[{value:Number(result.rewardBex||0),label:"BEX"}]:[{value:Number(result.boxesDelta||1),label:Number(result.boxesDelta||1)===1?"MYSTERY BOX":"MYSTERY BOXES"}];setEarnedReward({title:"Daily Spin reward unlocked",description:"Your winning spin has been confirmed. Congratulations!",items});setEarnedRewardClaimed(false);}}}/>}
      {active==="invite"&&<InvitePage user={user} stats={stats} referrals={referrals} campaign={referralCampaign} onNavigate={setActive}/>}
      {active==="airdrop"&&<AirdropPage user={user} airdrop={airdrop} onAirdropUpdate={setAirdrop} onNavigate={setActive}/>}
    </main>
    {earnedReward&&<RewardCelebration referralLink={user?.referralLink} reward={earnedReward} claimed={earnedRewardClaimed} onClaim={()=>setEarnedRewardClaimed(true)} onDismiss={()=>{setEarnedReward(null);setEarnedRewardClaimed(false);}}/>}
    {onboardingOpen&&<OnboardingFlow user={user} onUserUpdate={setUser} onComplete={finishOnboarding}/>}
    {notice&&<div className="toast-message" role="status">{notice}<button onClick={()=>setNotice("")} aria-label="Dismiss"><X size={14}/></button></div>}
    <nav className="bottom-nav" aria-label="Main navigation">{navItems.map(({id,label,Icon})=><button key={id} className={active===id?"active":""} onClick={()=>setActive(id)}><Icon size={20} strokeWidth={active===id?2.2:1.7}/><span>{label}</span></button>)}</nav>
    {withdrawOpen&&createPortal(<div className="modal-backdrop distribution-backdrop" onClick={()=>setWithdrawOpen(false)}><section className="distribution-modal" role="dialog" aria-modal="true" aria-labelledby="distribution-title" onClick={e=>e.stopPropagation()}>
      <button type="button" className="modal-close" aria-label="Close withdrawal information" onClick={()=>setWithdrawOpen(false)}>×</button>
      <div className="distribution-lock-art"><span className="distribution-lock-glow"/><LockKeyhole size={30}/></div>
      <span className="distribution-kicker"><ShieldCheck size={13}/> SECURE TOKEN DISTRIBUTION</span>
      <h2 id="distribution-title">Your tokens are<br/><em>on their way.</em></h2>
      <p className="distribution-intro">Your rewards are being prepared for delivery. Withdrawals are temporarily locked while we get your wallet allocation ready.</p>
      <div className="distribution-timeline">
        <div className="distribution-date-row"><span className="distribution-date-icon bex"><Coins size={18}/></span><div><small>18 JANUARY 2027</small><b>BEX allocation</b><span>Your BEX tokens are scheduled to be sent to your wallet.</span></div><span className="distribution-status"><LockKeyhole size={12}/> LOCKED</span></div>
        <div className="distribution-date-row"><span className="distribution-date-icon gram"><GramIcon size={20}/></span><div><small>19 JANUARY 2027</small><b>GRAM distribution</b><span>Your GRAM tokens are scheduled to arrive in your wallet.</span></div><span className="distribution-status"><LockKeyhole size={12}/> LOCKED</span></div>
        <div className="distribution-date-row listing"><span className="distribution-date-icon listing"><Rocket size={18}/></span><div><small>20 JANUARY 2027</small><b>Official TON listing</b><span>The next milestone in the BOX EARN journey.</span></div><span className="distribution-status upcoming">UP NEXT</span></div>
      </div>
      <div className="distribution-note"><ShieldCheck size={16}/><span><b>No action is needed right now.</b> Keep your wallet details safe and watch BOX EARN announcements for official distribution updates.</span></div>
      <button type="button" className="distribution-close-button" onClick={()=>setWithdrawOpen(false)}>Got it <ArrowRight size={16}/></button>
    </section></div>,document.body)}

  </div>;
}
