import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, CalendarDays, CheckCircle2, Coins, Gift, PlayCircle, Ticket, Users } from "lucide-react";

const scenes = [
  { eyebrow: "YOUR WELCOME GIFT", title: "Welcome to BOX EARN!", caption: "Your welcome gifts are in your account. Explore earning tasks, daily spins and mystery boxes to make the most of them.", action: "Explore BOX EARN" },
  { eyebrow: "MAKE EVERY MOVE COUNT", title: "Put your rewards to work", caption: "Check in, try a task or use your free spins. Every little action moves you forward.", action: "Show Me How" },
  { eyebrow: "PASS THE GOODNESS ON", title: "Share gifts with your friends!", caption: "Invite friends to BOX EARN. When they qualify, you unlock more rewards together.", action: "Continue to Snapshot" },
  { eyebrow: "YOUR NEXT MILESTONE", title: "Get ready for the snapshot", caption: "Complete your snapshot requirements before 30 December 2026 to put yourself in the best position for the airdrop.", action: "Complete Snapshot Tasks" }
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
  const [giftOpened,setGiftOpened]=useState(false);\n  const [firstGoal,setFirstGoal]=useState("");
  const inviter=(user?.inviterFirstName||"").trim();
  const referred=Boolean(user?.referralWelcomeGift);
  const giftBoxes=1;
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
          <span>GIFT FROM <b>{referred?(inviter||"YOUR FRIEND"):"BOX EARN TEAM"}</b></span>
        </div>
        <div className="box-onboarding-art box-onboarding-invitation-art">
          {giftOpened
            ? <motion.img key="opened-gift-animation" src="/assets/boxearn/boxearn-welcome.gif" alt="Your BOX EARN gift box opening and revealing rewards" initial={{scale:.78,opacity:0,y:18}} animate={{scale:1,opacity:1,y:0}} transition={{duration:.7,ease:[.16,1,.3,1]}}/>
            : <motion.img key="closed-gift-box" src="/assets/boxearn/box-sequence.webp" alt="BOX EARN emerald mystery gift box" initial={{scale:.86,opacity:0,y:14}} animate={{scale:1,opacity:1,y:0}} transition={{duration:.65,ease:[.16,1,.3,1]}}/>}
          <span className="box-onboarding-art-glow"/>
        </div>
        {!giftOpened?<><h1>{referred?(inviter?inviter+" sent you a gift!":"Your friend sent you a gift!"):"A welcome gift from BOX EARN!"}</h1>
          <p>Your gift is ready. Accept it to open your BOX EARN rewards.</p>
          <button className="box-onboarding-cta" onClick={()=>setGiftOpened(true)}>Accept My Gift <Gift size={18}/></button>
        </>:<>
          <h1>Your gifts are inside!</h1>
          <p className="box-onboarding-gift-confirmation">These rewards have been added to your account.</p>
          <div className="box-onboarding-gift-reveal">
            <div className="box-onboarding-gift-reveal-heading"><span>YOUR WELCOME REWARDS</span><b>3 gifts unlocked</b></div>
            <div className="box-onboarding-gift-contents is-referral-gift">
              <motion.div initial={{opacity:0,y:18,scale:.9}} animate={{opacity:1,y:0,scale:1}} transition={{delay:.48,duration:.42,ease:[.16,1,.3,1]}}><span className="onboarding-reward-icon"><Coins/></span><b>55 BEX</b><small>Added to balance</small></motion.div>
              <motion.div initial={{opacity:0,y:18,scale:.9}} animate={{opacity:1,y:0,scale:1}} transition={{delay:.65,duration:.42,ease:[.16,1,.3,1]}}><span className="onboarding-reward-icon"><Ticket/></span><b>2 Spins</b><small>Ready to play</small></motion.div>
              <motion.div initial={{opacity:0,y:18,scale:.9}} animate={{opacity:1,y:0,scale:1}} transition={{delay:.82,duration:.42,ease:[.16,1,.3,1]}}><span className="onboarding-reward-icon"><Gift/></span><b>{giftBoxes} Mystery Box</b><small>Ready to open</small></motion.div>
            </div>
            <div className="box-onboarding-gift-reveal-note"><CheckCircle2 size={14}/> Your welcome gifts are safely in your account.</div>
          </div>
          <button className="box-onboarding-cta" onClick={next}>Continue <ArrowRight size={18}/></button>
        </>}
      </motion.section>:<motion.section key={"scene-"+step} className="box-onboarding-scene" initial={{opacity:0,y:20,scale:.985}} animate={{opacity:1,y:0,scale:1}} exit={{opacity:0,y:-16,scale:.99}} transition={{duration:.38,ease:"easeOut"}}>
        <span className="box-onboarding-eyebrow">{scene.eyebrow}</span>
        <SceneArtwork step={step}/>
        <h1>{scene.title}</h1><p>{scene.caption}</p>
        {step===0&&<div className="box-onboarding-first-goal">
          <div className="box-onboarding-question-heading"><span>QUICK QUESTION</span><b>What would you like to do first?</b><small>Choose what excites you most. You can do everything later.</small></div>
          <div className="box-onboarding-goal-options">
            <button type="button" className={firstGoal==="earn"?"is-selected":""} aria-pressed={firstGoal==="earn"} onClick={()=>setFirstGoal("earn")}><Coins/><span><b>Earn BEX</b><small>Complete tasks and check in</small></span><i>{firstGoal==="earn"?"✓":""}</i></button>
            <button type="button" className={firstGoal==="boxes"?"is-selected":""} aria-pressed={firstGoal==="boxes"} onClick={()=>setFirstGoal("boxes")}><Gift/><span><b>Open mystery boxes</b><small>See what rewards I get</small></span><i>{firstGoal==="boxes"?"✓":""}</i></button>
            <button type="button" className={firstGoal==="friends"?"is-selected":""} aria-pressed={firstGoal==="friends"} onClick={()=>setFirstGoal("friends")}><Users/><span><b>Invite my friends</b><small>Share gifts and earn together</small></span><i>{firstGoal==="friends"?"✓":""}</i></button>
          </div>
          {firstGoal&&<p className="box-onboarding-goal-feedback">Great choice! You can start with that as soon as onboarding is complete.</p>}
        </div>}
        {step===2&&<div className="box-onboarding-referral-rewards"><div><Coins/><b>25 BEX</b><small>When your invited friend completes the snapshot</small></div><div><img src="/assets/gram/gram_diamond_mark.svg" alt="GRAM"/><b>Growth Partner</b><small>Unlock 0.08 GRAM per qualified referral after 5 FRENDS</small></div></div>}
        {step===3?<button className="box-onboarding-cta" onClick={finish} disabled={busy}>{busy?"Saving…":scene.action}<ArrowRight size={18}/></button>:<button className="box-onboarding-cta" onClick={next}>{scene.action}<ArrowRight size={18}/></button>}
        {error&&<p className="box-onboarding-error" role="alert">{error}</p>}
      </motion.section>}
    </AnimatePresence>
    {step>=0&&<div className="box-onboarding-step-note"><span>{step+1} / 4</span><span>BOX EARN · SHARE THE GIFTS</span></div>}
  </div>;
}
