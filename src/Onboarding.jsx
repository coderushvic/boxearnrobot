import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, CalendarDays, CheckCircle2, Coins, Gift, PlayCircle, Share2, Ticket, Users } from "lucide-react";

const scenes = [
  { eyebrow: "YOUR WELCOME GIFT", title: "Look what you've just unlocked!", caption: "Your BOX EARN adventure comes with BEX, free spins and a mystery box. Your welcome gifts are ready to be unwrapped!", action: "Explore My Rewards" },
  { eyebrow: "MAKE EVERY MOVE COUNT", title: "Put your rewards to work", caption: "Check in today, complete an earning task and use your free spins. Start with one activity and build your rewards.", action: "Show Me How" },
  { eyebrow: "PASS THE GOODNESS ON", title: "The best gifts are shared!", caption: "Invite your friends, complete activities and unlock more opportunities to earn. Share the BOX EARN experience and let the rewards keep going around!", action: "Continue to Snapshot" },
  { eyebrow: "YOUR NEXT MILESTONE", title: "Your BOX EARN snapshot journey starts here!", caption: "The snapshot is on 30 December 2026. Complete your snapshot requirements now to qualify for the airdrop.", action: "Complete Snapshot Tasks" }
];

export default function OnboardingFlow({ user, onComplete }) {
  const [step,setStep]=useState(-1);
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState("");
  const inviter=(user?.inviterFirstName||"").trim();
  const referred=Boolean(user?.referralWelcomeGift);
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
      {step===-1?<motion.section key="invitation" className="box-onboarding-scene invitation-scene" initial={{opacity:0,y:18}} animate={{opacity:1,y:0}} exit={{opacity:0,y:-12}} transition={{duration:.42,ease:"easeOut"}}>
        <span className="box-onboarding-eyebrow">A PERSONAL INVITATION</span>
        <div className="box-onboarding-art"><motion.img src="/assets/boxearn/box-sequence.webp" alt="Emerald BOX EARN gift box with gold details" initial={{scale:.88,opacity:0}} animate={{scale:1,opacity:1}} transition={{duration:.7,ease:[.16,1,.3,1]}}/><span className="box-onboarding-art-glow"/></div>
        <h1>{inviter?inviter+" has a gift for you!":"A special gift is waiting for you!"}</h1>
        <p>{inviter?inviter+" saved you a place in BOX EARN. Come unwrap your rewards!":"Come unwrap your BOX EARN welcome gifts, discover rewards and share the experience with your friends!"}</p>
        <button className="box-onboarding-cta" onClick={next}>Accept My Gift <Gift size={18}/></button>
      </motion.section>:<motion.section key={"scene-"+step} className="box-onboarding-scene" initial={{opacity:0,y:20,scale:.985}} animate={{opacity:1,y:0,scale:1}} exit={{opacity:0,y:-16,scale:.99}} transition={{duration:.38,ease:"easeOut"}}>
        <span className="box-onboarding-eyebrow">{scene.eyebrow}</span>
        <div className={"box-onboarding-art "+(step===0?"gift-reveal-art":"")}>
          <motion.img src="/assets/boxearn/box-sequence.webp" alt="BOX EARN emerald gift box" animate={step===0?{y:[0,-7,0],scale:[1,1.025,1]}:{y:[0,-4,0]}} transition={{duration:step===0?2.4:3.2,repeat:Infinity,ease:"easeInOut"}}/>
          <span className="box-onboarding-art-glow"/>
          {step===0&&<motion.div className="box-onboarding-reward-spark" initial={{scale:.7,opacity:0}} animate={{scale:1,opacity:1}} transition={{delay:.35,duration:.5}}><CheckCircle2 size={24}/></motion.div>}
        </div>
        <h1>{scene.title}</h1><p>{scene.caption}</p>
        {step===0&&<div className="box-onboarding-rewards">{referred?<><div><Coins/><b>55 BEX</b><small>Welcome balance</small></div><div><Ticket/><b>2 Spins</b><small>Ready to use</small></div><div><Gift/><b>1 Mystery Box</b><small>Yours to open</small></div></>:<div className="box-onboarding-generic-gift"><Gift/><b>Your welcome mystery boxes are ready.</b><small>Open them from the Boxes tab.</small></div>}</div>}
        {step===1&&<div className="box-onboarding-action-icons"><span><CalendarDays/><b>Daily check-in</b></span><span><PlayCircle/><b>Earn BEX</b></span><span><Ticket/><b>Use your spins</b></span></div>}
        {step===2&&<div className="box-onboarding-action-icons"><span><Users/><b>Invite FRENDS</b></span><span><Share2/><b>Share gifts</b></span><span><Coins/><b>Earn together</b></span></div>}
        {step===2&&<div className="box-onboarding-referral-rewards"><div><Coins/><b>25 BEX</b><small>When your invited friend completes the snapshot</small></div><div><img src="/assets/gram/gram_diamond_mark.svg" alt="GRAM"/><b>Growth Partner</b><small>Unlock GRAM referral rewards after 3 qualified FRENDS</small></div></div>}
        {step===3?<button className="box-onboarding-cta" onClick={finish} disabled={busy}>{busy?"Saving…":scene.action}<ArrowRight size={18}/></button>:<button className="box-onboarding-cta" onClick={next}>{scene.action}<ArrowRight size={18}/></button>}
        {error&&<p className="box-onboarding-error" role="alert">{error}</p>}
      </motion.section>}
    </AnimatePresence>
    {step>=0&&<div className="box-onboarding-step-note"><span>{step+1} / 4</span><span>BOX EARN · SHARE THE GIFTS</span></div>}
  </div>;
}
