"use client";

export type Mode = "public" | "student" | "researcher";
export function ModeSelector({ mode, onChange }: { mode: Mode; onChange: (mode: Mode) => void }) {
  return <div className="mode-selector" role="radiogroup" aria-label="Reading level">{(["public", "student", "researcher"] as Mode[]).map((item, index) => <button key={item} role="radio" aria-checked={mode === item} onClick={() => onChange(item)} className={mode === item ? "active" : ""}><span>0{index + 1}</span>{item}</button>)}</div>;
}
