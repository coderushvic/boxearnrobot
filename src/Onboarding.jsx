import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, CalendarDays, CheckCircle2, Coins, Gift, PlayCircle, Share2, Ticket, Users } from "lucide-react";

const scenes = [
  { eyebrow: "YOUR WELCOME GIFT", title: "Look what you've just unlocked!", caption: "Your BOX EARN adventure comes with BEX, free spins and a mystery box. Your welcome gifts are ready to be unwrapped!", action: "Explore My Rewards" },
  { eyebrow: "MAKE EVERY MOVE COUNT", title: "Put your rewards to work", caption: "Check in today, complete an earning task and use your free spins. Start with one activity and build your rewards.", action: "Show Me How" },
  { eyebrow: "PASS THE GOODNESS ON", title: "The best gifts are shared!", caption: "Invite your friends, complete activities and unlock more opportunities to earn. Share the BOX EARN experience and let the rewards keep going around!", action: "Continue to Snapshot" },
  { eyebrow: "YOUR NEXT MILESTONE", title: "Your BOX EARN snapshot journey starts here!", caption: "The snapshot is on 30 December 2026. Complete your snapshot requirements now to qualify for the airdrop.", action: "Complete Snapshot Tasks" }
];

function SceneArtwork({step}) {
  if(step===0) return <div className="box-onboarding-art box-onboarding-gift-art"><motion.img src="/assets/boxearn/box-sequence.webp" alt="BOX EARN emerald gift box" initial={{scale:.82,opacity:0,y:16}} animate={{scale:1,opacity:1,y:0}} transition={{duration:.72,ease:[.16,1,.3,1]}}/><span className="box-onboarding-art-glow"/><motion.div className="box-onboarding-reward-spark" initial={{scale:.65,opacity:0}} animate={{scale:1,opacity:1}} transition={{delay:.45,duration:.45}}><CheckCircle2 size={24}/></motion.div></div>;
  if(step===1) return <div className="box-onboarding-art box-onboarding-activity-art">
    <motion.div className="onboarding-activity-main" animate={{y:[0,-7,0],rotate:[0,-2,0]}} transition={{duration:3,repeat:Infinity,ease:"easeInOut"}}><PlayCircle size={43}/><b>MAKE IT COUNT</b></motion.div>
    <motion.div className="onboarding-activity-float activity-checkin" animate={{y:[0,-8,0]}} transition={{duration:2.5,repeat:Infinity,ease:"easeInOut"}}><CalendarDays size={24}/><span>DAILY</span></motion.div>
    <motion.div className="onboarding-activity-float activity-spin" animate={{y:[0,8,0]}} transition={{duration:2.8,repeat:Infinity,ease:"easeInOut"}}><Ticket size={24}/><span>SPIN</span></motion.div>
    <span className="box-onboarding-art-glow"/>
  </div>;
  if(step===2) return <div className="box-onboarding-art box-onboarding-sharing-art">
    <motion.div className="onboarding-share-node share-friends" animate={{y:[0,-6,0]}} transition={{duration:2.6,repeat:Infinity,ease:"easeInOut"}}><Users size={30}/></motion.div>
    <motion.div className="onboarding-share-node share-gift" animate={{scale:[1,1.06,1],rotate:[0,3,0]}} transition={{duration:2.8,repeat:Infinity,ease:"easeInOut"}}><Gift size={38}/></motion.div>
    <motion.div className="onboarding-share-node share-coins" animate={{y:[0,7,0]}} transition={{duration:2.4,repeat:Infinity,ease:"easeInOut"}}><Coins size={29}/></motion.div>
    <span className="box-onboarding-art-glow"/>
  </div>;
  return <div className="box-onboarding-art box-onboarding-snapshot-art">
    <motion.div className="onboarding-snapshot-calendar" initial={{scale:.88,opacity:0}} animate={{scale:1,opacity:1}} transition={{duration:.55,ease:"easeOut"}}>
      <CalendarDays size={34}/><b>30</b><span>DECEMBER 2026</span>
    </motion.div>
    <motion.div className="onboarding-snapshot-check" initial={{scale:.5,opacity:0}} animate={{scale:1,opacity:1}} transition={{delay:.3,duration:.35}}><CheckCircle2 size={26}/></motion.div>
    <span className="box-onboarding-art-glow"/>
  </div>;
}

export default function OnboardingFlow({ user, onComplete }) {
  const [step,setStep]=useState(-1);
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState("");
  const [giftOpened,setGiftOpened]=useState(false);
  const inviter=(user?.inviterFirstName||"").trim();
  const referred=Boolean(user?.referralWelcomeGift);
  const giftBoxes=Math.max(0,Math.trunc(Number(user?.boxes ?? (referred?1:2))));
  const next=()=>{setError("");setStep(value=>Math.min(3,value+1));};
  async function finish(){
    if(busy)return;
    setBusy(true);setError("");
    try{await onComplete?.();}
    catch(e){setError(e?.message||"We couldn't save your progress. Please try again.");}
    finally{setBusy(false);}
  }
  const scene=step>=0?scenes[step]:null;
  return <div className="box-onboarding" role="dialog" aria-modal="true" aria-label="BOX EARN welcome experience">
    <div className="box-onboarding-top"><img src="/assets/boxearn/boxearn-logo.webp" alt="BOX EARN"/><span>{step<0?"YOUR GIFT IS HERE":"STEP "+(step+1)+" OF 4"}</span></div>
    <div className="box-onboarding-progress" aria-hidden="true">{[0,1,2,3].map(item=><i key={item} className={step>=item?"is-active":""}/>)}</div>
    <AnimatePresence mode="wait">
      {step===-1?<motion.section key={giftOpened?"gift-opened":"invitation"} className={"box-onboarding-scene invitation-scene "+(giftOpened?"invitation-gift-opened":"")} initial={{opacity:0,y:18}} animate={{opacity:1,y:0}} exit={{opacity:0,y:-12}} transition={{duration:.42,ease:"easeOut"}}>
        <span className="box-onboarding-eyebrow">{giftOpened?"YOUR GIFT HAS BEEN OPENED":"A PERSONAL GIFT INVITATION"}</span>
        <div className="box-onboarding-gift-sender">
          <span className="box-onboarding-sender-icon"><Gift size={16}/></span>
          <span>GIFT FROM <b>{referred&&inviter?inviter:"BOX EARN TEAM"}</b></span>
        </div>
        <div className="box-onboarding-art box-onboarding-invitation-art">
          {giftOpened
            ? <motion.img key="opened-gift-animation" src="/assets/boxearn/boxearn-welcome.gif" alt="Your BOX EARN gift box opening and revealing rewards" initial={{scale:.78,opacity:0,y:18}} animate={{scale:1,opacity:1,y:0}} transition={{duration:.7,ease:[.16,1,.3,1]}}/>
            : <motion.img key="closed-gift-box" src="/assets/boxearn/box-sequence.webp" alt="BOX EARN emerald mystery gift box" initial={{scale:.86,opacity:0,y:14}} animate={{scale:1,opacity:1,y:0}} transition={{duration:.65,ease:[.16,1,.3,1]}}/>}
          <span className="box-onboarding-art-glow"/>
        </div>
        {!giftOpened?<><h1>{referred&&inviter?inviter+" sent you a gift!":"A welcome gift from BOX EARN!"}</h1>
          <p>Your gift is ready. Accept it to open your BOX EARN rewards.</p>
          <button className="box-onboarding-cta" onClick={()=>setGiftOpened(true)}>Accept My Gift <Gift size={18}/></button>
        </>:<>
          <h1>Your gifts are inside!</h1>
          <p className="box-onboarding-gift-confirmation">These rewards have been added to your account.</p>
          <div className={"box-onboarding-gift-contents "+(referred?"is-referral-gift":"")}>
            {referred&&<><div><Coins/><b>55 BEX</b><small>Welcome balance</small></div><div><Ticket/><b>2 Spins</b><small>Ready to use</small></div></>}
            <div><Gift/><b>{giftBoxes} {giftBoxes===1?"Mystery Box":"Mystery Boxes"}</b><small>Ready to open</small></div>
          </div>
          <button className="box-onboarding-cta" onClick={next}>Continue <ArrowRight size={18}/></button>
        </>}
      </motion.section>:<motion.section key={"scene-"+step} className="box-onboarding-scene" initial={{opacity:0,y:20,scale:.985}} animate={{opacity:1,y:0,scale:1}} exit={{opacity:0,y:-16,scale:.99}} transition={{duration:.38,ease:"easeOut"}}>
        <span className="box-onboarding-eyebrow">{scene.eyebrow}</span>
        <SceneArtwork step={step}/>
        <h1>{scene.title}</h1><p>{scene.caption}</p>
        {step===0&&<div className="box-onboarding-rewards">{referred?<><div><Coins/><b>55 BEX</b><small>Welcome balance</small></div><div><Ticket/><b>2 Spins</b><small>Ready to use</small></div><div><Gift/><b>1 Mystery Box</b><small>Yours to open</small></div></>:<div className="box-onboarding-generic-gift"><Gift/><b>Your welcome mystery boxes are ready.</b><small>Open them from the Boxes tab.</small></div>}</div>}
        {step===2&&<div className="box-onboarding-referral-rewards"><div><Coins/><b>25 BEX</b><small>When your invited friend completes the snapshot</small></div><div><img src="/assets/gram/gram_diamond_mark.svg" alt="GRAM"/><b>Growth Partner</b><small>Unlock GRAM referral rewards after 3 qualified FRENDS</small></div></div>}
        {step===3?<button className="box-onboarding-cta" onClick={finish} disabled={busy}>{busy?"Saving…":scene.action}<ArrowRight size={18}/></button>:<button className="box-onboarding-cta" onClick={next}>{scene.action}<ArrowRight size={18}/></button>}
        {error&&<p className="box-onboarding-error" role="alert">{error}</p>}
      </motion.section>}
    </AnimatePresence>
    {step>=0&&<div className="box-onboarding-step-note"><span>{step+1} / 4</span><span>BOX EARN · SHARE THE GIFTS</span></div>}
  </div>;
}
