type Tracking = {
  visibility: { start: number; end: number };
  arrow: { tail: number[]; shaftWidth: number; headWidth: number; headLength: number };
  keyframes: { time: number; tip: number[] }[];
};

type GuideTracking = Tracking & {
  dottedGuides: {
    referenceGauge: number[];
    referenceLines: number[][][];
    gaugeKeyframes: { time: number; bounds: number[] }[];
  };
};

/** Transfer the reference's guide pattern within its reviewed gauge bounds. */
export function shearBandGuidesAt(tracking: GuideTracking, time: number) {
  if (!Number.isFinite(time) || time < tracking.visibility.start || time > tracking.visibility.end) return [];
  const { referenceGauge: source, referenceLines, gaugeKeyframes: keys } = tracking.dottedGuides;
  if (!keys.length || time < keys[0].time || time > keys.at(-1)!.time) return [];
  const right = keys.find((key) => key.time >= time)!;
  const left = keys[Math.max(0, keys.indexOf(right) - 1)];
  const fraction = right.time === left.time ? 0 : (time - left.time) / (right.time - left.time);
  const bounds = left.bounds.map((value, axis) => value + (right.bounds[axis] - value) * fraction);
  return referenceLines.map((line) => line.map(([x, y]) => [
    bounds[0] + (x - source[0]) / (source[2] - source[0]) * (bounds[2] - bounds[0]),
    bounds[1] + (y - source[1]) / (source[3] - source[1]) * (bounds[3] - bounds[1]),
  ]));
}

/** Reproduce the reference's outlined arrow only in reviewed video intervals. */
export function shearBandCalloutAt(tracking: Tracking, time: number) {
  const frames = tracking.keyframes;
  if (!Number.isFinite(time) || time < tracking.visibility.start || time > tracking.visibility.end || !frames.length || time < frames[0].time || time > frames.at(-1)!.time) return null;
  const right = frames.find((frame) => frame.time >= time)!;
  const left = frames[Math.max(0, frames.indexOf(right) - 1)];
  const fraction = right.time === left.time ? 0 : (time - left.time) / (right.time - left.time);
  const tip = left.tip.map((value, axis) => value + (right.tip[axis] - value) * fraction);
  const { tail, shaftWidth, headWidth, headLength } = tracking.arrow;
  const dx = tip[0] - tail[0], dy = tip[1] - tail[1];
  const length = Math.hypot(dx, dy);
  const ux = dx / length, uy = dy / length;
  const nx = -uy, ny = ux;
  const neck = [tip[0] - ux * headLength, tip[1] - uy * headLength];
  const side = (point: number[], offset: number) => [point[0] + nx * offset, point[1] + ny * offset];
  return { tip, points: [side(tail, shaftWidth / 2), side(neck, shaftWidth / 2), side(neck, headWidth / 2), tip, side(neck, -headWidth / 2), side(neck, -shaftWidth / 2), side(tail, -shaftWidth / 2)] };
}
