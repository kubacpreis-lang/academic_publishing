"use client";

import { useEffect, useId, useState } from "react";
import capture from "../../public/media/review-discussion/capture.json";

export function DiscussionPreview() {
  const stageId = useId();
  const [animated, setAnimated] = useState(false);
  const [mobile, setMobile] = useState(false);
  useEffect(() => {
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setAnimated(!preference.matches);
    sync(); preference.addEventListener("change", sync);
    return () => preference.removeEventListener("change", sync);
  }, []);
  useEffect(() => {
    const screen = window.matchMedia("(max-width: 600px)");
    const sync = () => setMobile(screen.matches);
    sync(); screen.addEventListener("change", sync);
    return () => screen.removeEventListener("change", sync);
  }, []);
  const stem = mobile ? "discussion-mobile" : "discussion";
  const layout = capture.layouts[mobile ? "mobile" : "desktop"];
  return <figure className="discussion-feature-preview" aria-label="Academic discussion demonstration">
    <div id={stageId} className="discussion-animation-stage">
    {animated ? <video key={stem} autoPlay muted loop playsInline disablePictureInPicture disableRemotePlayback controlsList="nodownload nofullscreen noremoteplayback" preload="metadata" width={layout.width} height={layout.height} poster={`/media/review-discussion/${stem}-poster.png`} aria-label="Continuously scrolling demonstration of the LDED-process discussion appearing and disappearing">
      <source src={`/media/review-discussion/${stem}.mp4`} type="video/mp4" />
      Your browser does not support the preview. Use the link below to explore the featured paper.
    </video> : <img src={`/media/review-discussion/${stem}-poster.png`} alt="Jane Doe’s M450 powder-use question and Jakub Preis’s author reply, with disclosed demonstration verification badges, beside their paragraph in 2.3. LDED process." width={layout.width} height={layout.height} />}
    </div>
    <details><summary>Animation options</summary><button type="button" className="button" aria-controls={stageId} onClick={() => setAnimated((value) => !value)}>{animated ? "Use static preview" : "Play animation"}</button></details>
  </figure>;
}
