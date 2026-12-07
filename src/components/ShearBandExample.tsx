"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Pause, Play, ScanLine } from "lucide-react";
import { Button } from "./ui/button";
import { ExampleColumn, useMatchedFrame } from "./InteractiveFigureExamples";
import { shearBandCalloutAt, shearBandGuidesAt } from "@/lib/shear-band-tracking";
import tracking from "@/content/shear-band-callout.json";
import media from "../../public/media/shear-bands/manifest.json";

const directory = "/media/shear-bands";

function ShearBandVideo() {
  const video = useRef<HTMLVideoElement>(null);
  const stageId = useId();
  const descriptionId = useId();
  const [enabled, setEnabled] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [annotations, setAnnotations] = useState(true);
  const [time, setTime] = useState(tracking.posterTime);

  useEffect(() => {
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => {
      if (preference.matches) {
        video.current?.pause(); setPlaying(false); setTime(tracking.posterTime);
      }
      setEnabled(!preference.matches);
    };
    sync(); preference.addEventListener("change", sync);
    return () => preference.removeEventListener("change", sync);
  }, []);

  useEffect(() => {
    const element = video.current;
    if (!enabled || !element) return;
    let callback = 0;
    let disposed = false;
    const paint = (_now: number, frame: VideoFrameCallbackMetadata) => {
      if (disposed) return;
      setTime(frame.mediaTime);
      callback = element.requestVideoFrameCallback(paint);
    };
    if ("requestVideoFrameCallback" in element) callback = element.requestVideoFrameCallback(paint);
    element.muted = true;
    void element.play().catch(() => { if (!disposed) setPlaying(false); });
    return () => {
      disposed = true;
      if (callback) element.cancelVideoFrameCallback(callback);
    };
  }, [enabled]);

  const togglePlayback = () => {
    if (!enabled) { setEnabled(true); return; }
    if (!video.current) return;
    if (video.current.paused) void video.current.play().catch(() => setPlaying(false));
    else video.current.pause();
  };
  const callout = annotations ? shearBandCalloutAt(tracking, time) : null;
  const guides = annotations ? shearBandGuidesAt(tracking, time) : [];

  return <figure className="shear-band-player" aria-label="Annotated shear-band video">
    <div className="shear-band-frame">
      <div className="shear-band-stage" id={stageId} data-media-time={time.toFixed(3)} data-annotations={annotations}>
        {enabled ? <video ref={video} autoPlay muted loop playsInline preload="metadata" width={media.width} height={media.height} poster={`${directory}/poster.png`} aria-label="Deformation strain-map video with optional shear-band callout" aria-describedby={descriptionId}
          onLoadedMetadata={(event) => setTime(event.currentTarget.currentTime)}
          onTimeUpdate={(event) => setTime(event.currentTarget.currentTime)}
          onSeeked={(event) => setTime(event.currentTarget.currentTime)}
          onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)}>
          <source src={`${directory}/deformation.mp4`} type="video/mp4" />
          Your browser cannot play this video. The original figure and static preview describe the example.
        </video> : <img src={`${directory}/poster.png`} width={media.width} height={media.height} alt="Static strain map at ten seconds; an optional lower-left callout identifies a representative localized feature." />}
        {callout && <svg className="shear-band-overlay" viewBox={`0 0 ${tracking.width} ${tracking.height}`} aria-hidden="true">
          {guides.map((points, index) => <path key={index} data-shear-band-guide={index} className="shear-band-dotted" d={`M ${points[0].join(" ")} L ${points[1].join(" ")}`} />)}
          <polygon className="shear-band-arrow" data-shear-band="callout" points={callout.points.map((point) => point.join(",")).join(" ")} />
          <g className="shear-band-label" transform={`translate(${tracking.label.box[0]} ${tracking.label.box[1]})`}><rect width={tracking.label.box[2]} height={tracking.label.box[3]} /><text x={tracking.label.box[2] / 2} y={tracking.label.box[3] / 2} dominantBaseline="middle" textAnchor="middle">{tracking.label.text}</text></g>
        </svg>}
      </div>
    </div>
    <figcaption className="shear-band-controls">
      <Button type="button" variant="outline" size="sm" aria-pressed={annotations} aria-controls={stageId} className={`shear-band-toggle${annotations ? " active" : ""}`} onClick={() => setAnnotations((visible) => !visible)}><ScanLine size={15} />Show shear bands</Button>
      <Button type="button" variant="ghost" size="sm" aria-controls={stageId} onClick={togglePlayback}>{playing ? <Pause size={15} /> : <Play size={15} />}{playing ? "Pause animation" : "Play animation"}</Button>
    </figcaption>
    <p className="sr-only" id={descriptionId}>The supplied silent deformation video preserves its strain legend and timing. The toggle controls the black diagonal dotted guides, lower-left label and outlined arrow together. The guides transfer the original figure's pattern into the changing gauge region from four to twenty-two seconds. They are illustrative; correspondence to the same physical bands between the still and video is uncertain.</p>
  </figure>;
}

export function ShearBandExample() {
  const pair = useMatchedFrame(".figure-original-frame");
  return <div data-example="video" ref={pair}><div className="figure-comparison">
    <ExampleColumn title="Original figure">
      <figure className="figure-example-original"><div className="figure-original-frame"><img src={`${directory}/original.png`} width={media.originalImageSize[0]} height={media.originalImageSize[1]} alt="Original low-travel-speed figure showing five strain-map stills, their strain legends, build direction, and a shear-band annotation." /></div><figcaption><a href={`${directory}/original.png`} target="_blank" rel="noreferrer">Open original resolution</a></figcaption></figure>
    </ExampleColumn>
    <ExampleColumn title="Interactive figure" instruction="Follow deformation over time. Toggle the reference-based dotted shear-band guides and callout; the guides are illustrative.">
      <ShearBandVideo />
    </ExampleColumn>
  </div></div>;
}
