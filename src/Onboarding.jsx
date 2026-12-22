import { useEffect, useState } from "react";
import { apiRequest } from "./api.js";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, CalendarDays, CheckCircle2, Coins, Gift, PlayCircle, Ticket, Users } from "lucide-react";
import confetti from "canvas-confetti";
import BoxArtwork from "./BoxArtwork.jsx";

const scenes = [
  { eyebrow: "YOUR WELCOME GIFT", title: "Welcome to BOX EARN!", caption: "Your welcome gifts are in your account. Explore earning tasks, daily spins and mystery boxes to make the most of them.", action: "Explore BOX EARN" },
  { eyebrow: "MAKE EVERY MOVE COUNT", title: "Put your rewards to work", caption: "Check in, try a task or use your free spins. Every little action moves you forward.", action: "Show Me How" },
  { eyebrow: "PASS THE GOODNESS ON", title: "Share gifts with your friends!", caption: "Invite friends to BOX EARN. When they qualify, you unlock more rewards together.", action: "Continue to Snapshot" },
  { eyebrow: "YOUR NEXT MILESTONE", title: "Get ready for the snapshot", caption: "Complete your snapshot requirements before 30 December 2026 to put yourself in the best position for the airdrop.", action: "Complete Snapshot Tasks" }
];

function SceneArtwork({step}) {
  if(step===0) return <div className="box-onboarding-art box-onboarding-gift-art box-onboarding-welcome-box"><BoxArtwork/></div>;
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
  const [giftStage,setGiftStage]=useState("closed");
  const [claimBusy,setClaimBusy]=useState(false);
  const [firstGoal,setFirstGoal]=useState("");
  const inviter=(user?.inviterFirstName||"").trim();
  const referred=Boolean(user?.referralWelcomeGift);
  const giftBoxes=1;
  useEffect(()=>{if(giftStage!=="opening")return;const timer=window.setTimeout(()=>setGiftStage("revealed"),4800);return()=>window.clearTimeout(timer);},[giftStage]);
  useEffect(()=>{if(giftStage!=="revealed"&&giftStage!=="claimed")return;confetti({particleCount:giftStage==="claimed"?150:105,spread:giftStage==="claimed"?95:78,startVelocity:giftStage==="claimed"?42:34,origin:{x:.5,y:.58},colors:["#e9c879","#35d28d","#f8f1d9","#70d9c0"],zIndex:2200});},[giftStage]);
  async function claimGift(){if(claimBusy)return;setClaimBusy(true);setError("");try{await apiRequest("/api/onboarding/claim-gift",{method:"POST",body:"{}"});setGiftStage("claimed");}catch(e){setError(e?.message||"Your gift could not be claimed. Please try again.");}finally{setClaimBusy(false);}}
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
      {step===-1?<motion.section key="invitation" className={"box-onboarding-scene invitation-scene "+(giftStage!=="closed"?"invitation-gift-opened":"")} initial={{opacity:0,y:18}} animate={{opacity:1,y:0}} exit={{opacity:0,y:-12}} transition={{duration:.42,ease:"easeOut"}}>
        <span className="box-onboarding-eyebrow">{giftStage==="closed"?"A PERSONAL GIFT INVITATION":giftStage==="opening"?"YOUR GIFT IS OPENING":giftStage==="revealed"?"YOUR GIFTS HAVE ARRIVED":"GIFT SUCCESSFULLY CLAIMED"}</span>
        <div className="box-onboarding-gift-sender">
          <span className="box-onboarding-sender-icon"><Gift size={16}/></span>
          <span>GIFT FROM <b>{referred?(inviter||"YOUR FRIEND"):"BOX EARN TEAM"}</b></span>
        </div>
        <div className="box-onboarding-art box-onboarding-invitation-art">
          <BoxArtwork revealing={giftStage!=="closed"} />
          {(giftStage==="revealed"||giftStage==="claimed")&&<motion.div className="box-onboarding-reward-burst" initial={{opacity:0,y:58,scale:.55}} animate={{opacity:1,y:0,scale:1}} transition={{duration:.78,ease:[.16,1,.3,1]}}>
            <motion.span animate={{y:[0,-7,0],rotate:[0,-5,0]}} transition={{duration:2.2,repeat:Infinity}}><Coins size={25}/><b>55 BEX</b></motion.span>
            <motion.span animate={{y:[0,-10,0],rotate:[0,4,0]}} transition={{duration:2.4,repeat:Infinity}}><Ticket size={25}/><b>2 SPINS</b></motion.span>
            <motion.span animate={{y:[0,-6,0],rotate:[0,-3,0]}} transition={{duration:2.1,repeat:Infinity}}><Gift size={25}/><b>1 BOX</b></motion.span>
          </motion.div>}
          {giftStage==="claimed"&&<motion.div className="box-onboarding-claimed-stamp" initial={{scale:.5,opacity:0,rotate:-12}} animate={{scale:1,opacity:1,rotate:0}} transition={{type:"spring",stiffness:220,damping:15}}><CheckCircle2 size={22}/> GIFT CLAIMED</motion.div>}
          <span className="box-onboarding-art-glow"/>
        </div>
        {giftStage==="closed"?<><h1>{referred?(inviter?inviter+" saved a gift just for you!":"Your friend saved a gift just for you!"):"We've saved a gift just for you!"}</h1>
          <p>Accept your gift to see what's inside.</p>
          <button className="box-onboarding-cta" onClick={()=>setGiftStage("opening")}>Accept My Gift <Gift size={18}/></button>
        </>:giftStage==="opening"?<>
          <h1>Opening your gift…</h1>
          <p className="box-onboarding-gift-confirmation">A little surprise is on its way.</p>
          <div className="box-onboarding-opening-hint"><span/> YOUR REWARDS ARE WAITING INSIDE</div>
        </>:giftStage==="revealed"?<>
          <h1>Your gifts have arrived!</h1>
          <p className="box-onboarding-gift-confirmation">A little something to help you get started. Claim your gifts below.</p>
          <button className="box-onboarding-cta" onClick={claimGift} disabled={claimBusy}>{claimBusy?"Claiming…":"Claim My Gifts"} <Gift size={18}/></button>
        </>:<>
          <h1>Your gifts are yours!</h1>
          <p className="box-onboarding-gift-confirmation">Your welcome rewards have been added to your BOX EARN account.</p>
          <button className="box-onboarding-cta" onClick={next}>Continue <ArrowRight size={18}/></button>
        </>}
      </motion.section>:<motion.section key={"scene-"+step} className="box-onboarding-scene" initial={{opacity:0,y:20,scale:.985}} animate={{opacity:1,y:0,scale:1}} exit={{opacity:0,y:-16,scale:.99}} transition={{duration:.38,ease:"easeOut"}}>
        <span className="box-onboarding-eyebrow">{scene.eyebrow}</span>
        {step===0&&<><h1>{scene.title}</h1><p>Earn rewards, open surprises and share gifts with friends.</p></>}
        <SceneArtwork step={step}/>
        {step!==0&&<><h1>{scene.title}</h1><p>{scene.caption}</p></>}
        {step===0&&<div className="box-onboarding-first-goal">
          <div className="box-onboarding-question-heading"><span>QUICK QUESTION</span><b>What makes a gift worth sharing?</b></div>
          <div className="box-onboarding-goal-options">
            <button type="button" className={firstGoal==="receiving"?"is-selected":""} aria-pressed={firstGoal==="receiving"} onClick={()=>setFirstGoal("receiving")}><Gift/><span><b>The joy of receiving it.</b></span><i>{firstGoal==="receiving"?"✓":""}</i></button>
            <button type="button" className={firstGoal==="sharing"?"is-selected":""} aria-pressed={firstGoal==="sharing"} onClick={()=>setFirstGoal("sharing")}><Users/><span><b>The joy of sharing it.</b></span><i>{firstGoal==="sharing"?"✓":""}</i></button>
          </div>
        </div>}
        {step===2&&<div className="box-onboarding-referral-rewards"><div><Coins/><b>25 BEX</b><small>When your invited friend completes the snapshot</small></div><div><img src="/assets/gram/gram_diamond_mark.svg" alt="GRAM"/><b>Growth Partner</b><small>Unlock 0.08 GRAM per qualified referral after 5 FRENDS</small></div></div>}
        {step===3?<button className="box-onboarding-cta" onClick={finish} disabled={busy}>{busy?"Saving…":scene.action}<ArrowRight size={18}/></button>:step===0?(firstGoal&&<button className="box-onboarding-cta" onClick={next}>{scene.action}<ArrowRight size={18}/></button>):<button className="box-onboarding-cta" onClick={next}>{scene.action}<ArrowRight size={18}/></button>}
        {error&&<p className="box-onboarding-error" role="alert">{error}</p>}
      </motion.section>}
    </AnimatePresence>
    {giftStage==="claimed"&&step===-1&&<motion.div className="box-onboarding-claim-backdrop" initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}}><motion.div className="box-onboarding-claim-dialog" role="dialog" aria-modal="true" aria-labelledby="box-gift-claimed-title" initial={{opacity:0,scale:.82,y:18}} animate={{opacity:1,scale:1,y:0}} transition={{type:"spring",stiffness:240,damping:20}}><span className="box-onboarding-claim-icon"><CheckCircle2 size={34}/></span><span className="box-onboarding-claim-kicker">SUCCESSFULLY CLAIMED</span><h2 id="box-gift-claimed-title">Your gifts are yours!</h2><p>Your welcome rewards have been added to your BOX EARN account.</p><button className="box-onboarding-cta" onClick={next}>Continue <ArrowRight size={18}/></button></motion.div></motion.div>}
    {step>=0&&<div className="box-onboarding-step-note"><span>{step+1} / 4</span><span>BOX EARN · SHARE THE GIFTS</span></div>}
  </div>;
}
