"use client";

import { useEffect, useState } from "react";

export function DiscussionPreview() {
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
  return <figure className="discussion-feature-preview">
    {animated ? <video key={stem} controls autoPlay muted loop playsInline preload="metadata" width={mobile ? 640 : 1086} height={mobile ? 1200 : 700} poster={`/media/review-discussion/${stem}-poster.png`} aria-label="Demonstration of paragraph comments appearing and disappearing as the Researcher article scrolls">
      <source src={`/media/review-discussion/${stem}.mp4`} type="video/mp4" />
      Your browser does not support the preview. Use the description below or explore the featured paper.
    </video> : <>
      <img src={`/media/review-discussion/${stem}-poster.png`} alt="A Researcher article paragraph and the margin discussion associated with that paragraph." width={mobile ? 640 : 1087} height={mobile ? 1200 : 700} />
      <button type="button" className="button primary" onClick={() => setAnimated(true)}>Play scrolling demonstration</button>
    </>}
    <figcaption>Demonstration using anonymized, existing test comments. As paragraphs move out of the reading area, their margin discussions disappear; discussions for newly visible paragraphs appear. On small screens, the captured article and margin excerpts are stacked for readability. The recording is silent and does not post comments.</figcaption>
  </figure>;
}
