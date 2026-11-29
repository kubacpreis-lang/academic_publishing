"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import captures from "../../public/media/edition-preview/manifest.json";

const cycle = 12000;

export function EditionPreview() {
  // A static comparison is also the server-rendered/no-JavaScript fallback.
  const [playing, setPlaying] = useState(false);
  const [staticComparison, setStaticComparison] = useState(true);
  const [elapsed, setElapsed] = useState(0);
  const clock = useRef(0);

  useEffect(() => {
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => { setPlaying(!preference.matches); setStaticComparison(preference.matches); };
    sync();
    preference.addEventListener("change", sync);
    return () => preference.removeEventListener("change", sync);
  }, []);

  useEffect(() => {
    if (!playing) return;
    let frame: number;
    let last = performance.now();
    let lastPaint = last;
    const tick = (now: number) => {
      clock.current = (clock.current + now - last) % cycle;
      last = now;
      if (now - lastPaint >= 50) { setElapsed(clock.current); lastPaint = now; }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [playing]);

  const researcher = elapsed >= 3200 && elapsed < 9200;
  const clicking = (elapsed >= 3000 && elapsed < 3370) || (elapsed >= 9000 && elapsed < 9370);
  const travel = elapsed < 2200 ? 0 : elapsed < 3000 ? (elapsed - 2200) / 800 : elapsed < 8200 ? 1 : elapsed < 9000 ? 1 - (elapsed - 8200) / 800 : 0;
  const toggle = () => {
    setStaticComparison(playing);
    setPlaying((value) => !value);
  };

  return <figure className="edition-demo" aria-labelledby="edition-demo-title" data-playing={playing} data-edition={staticComparison ? "comparison" : researcher ? "researcher" : "public"}>
    <figcaption className="edition-demo-heading">
      <span id="edition-demo-title">One study, two ways to read.</span>
      <details className="edition-demo-settings"><summary>Animation options</summary>
        <button type="button" onClick={toggle} aria-controls="edition-demo-stage">{playing ? "Use static preview" : "Animate preview"}</button>
      </details>
    </figcaption>
    <div id="edition-demo-stage" className={`edition-demo-stage${staticComparison ? " is-comparison" : ""}`} role="img" aria-label={staticComparison ? "Static comparison: Public edition with a visual summary; Researcher edition with detailed scientific text and margin discussions." : "Animated preview of the actual featured paper switching from Public to Researcher and back to Public."}>
      {(["desktop", "mobile"] as const).map((size) => {
        const capture = captures[size];
        const x = capture.buttons.public.x + (capture.buttons.researcher.x - capture.buttons.public.x) * travel;
        const y = capture.buttons.public.y;
        return <div key={size} className={`edition-demo-size edition-demo-${size}`} style={{ "--capture-ratio": `${capture.width} / ${capture.height}` } as CSSProperties} aria-hidden="true">
          {staticComparison ? <div className="edition-demo-comparison">{(["public", "researcher"] as const).map((edition) => <div key={edition}><b>{edition === "public" ? "Public" : "Researcher"}</b><img src={`/media/edition-preview/${size}-${edition}.png`} alt="" width={capture.width} height={capture.height} /></div>)}</div> : <div className="edition-demo-plane">
            <img src={`/media/edition-preview/${size}-public.png`} alt="" width={capture.width} height={capture.height} />
            <img className="edition-demo-researcher" style={{ opacity: researcher ? 1 : 0 }} src={`/media/edition-preview/${size}-researcher.png`} alt="" width={capture.width} height={capture.height} />
            <div className={`edition-demo-pointer${clicking ? " is-clicking" : ""}`} style={{ left: `${x}%`, top: `${y}%` }}><svg width="24" height="32" viewBox="0 0 24 32" aria-hidden="true"><path d="M1 1V24L7 18L12 29L17 26L12 16H22Z" fill="white" stroke="#17221f" strokeWidth="1.2" strokeLinejoin="round" /></svg><span /></div>
          </div>}
        </div>;
      })}
    </div>
    <p className="edition-demo-note">{staticComparison ? "Public: a visual introduction. Researcher: the detailed paper." : "Demonstration: Public → Researcher → Public. Your reading view stays unchanged."}</p>
  </figure>;
}
