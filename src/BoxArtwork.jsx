import { Gift } from "lucide-react";

export default function BoxArtwork({ revealing = false, onRevealComplete, inactive = false, boxCount, className = "" }) {
  return <div className={"box-stage original-box-artwork custom-gift-art " + className + (revealing ? " revealing" : "") + (inactive ? " inactive" : "")} role="img" aria-label={revealing ? "BOX EARN mystery gift opening" : "Original BOX EARN emerald and gold mystery gift"} onAnimationEnd={revealing ? onRevealComplete : undefined}>
    <span className="box-art-glow" aria-hidden="true" />
    <span className="custom-gift-shadow" aria-hidden="true" />
    <div className="custom-gift" aria-hidden="true">
      <span className="custom-gift-side" />
      <span className="custom-gift-body"><i className="custom-gift-ribbon" /><i className="custom-gift-emblem"><Gift size={23}/></i>{boxCount !== undefined && <span className="home-box-count" aria-label={boxCount + " boxes available"}>{boxCount}</span>}</span>
      <span className="custom-gift-lid"><i className="custom-lid-ribbon" /></span>
      <span className="custom-bow"><i /><i /><b /></span>
      <span className="custom-gift-spark custom-spark-a">✦</span><span className="custom-gift-spark custom-spark-b">✧</span>
    </div>
  </div>;
}
