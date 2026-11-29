"use client";

import { useState } from "react";
import type { Figure3OverlayState } from "@/content/figure3";
import { InteractiveFigure3 } from "./InteractiveFigure3";

const publicOverlays: Figure3OverlayState = { base: "solidification", experimental: false, gradient: true };

export function PublicFigure3() {
  const [overlays, setOverlays] = useState(publicOverlays);
  return <div className="public-figure3"><InteractiveFigure3 overlays={overlays} onChange={setOverlays} publicMode /></div>;
}
