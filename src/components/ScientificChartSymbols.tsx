export function BuildDirectionSymbol({ x, y, scale = 1 }: { x: number; y: number; scale?: number }) {
  return <g className="build-direction-symbol" role="img" aria-label="Build direction points upward" transform={`translate(${x} ${y}) scale(${scale})`}>
    <title>Build direction (BD), upward</title>
    <rect width="54" height="92" />
    <path d="M27 8 L47 29 L37 29 L37 56 L17 56 L17 29 L7 29 Z" />
    <text x="27" y="82" textAnchor="middle">BD</text>
  </g>;
}
