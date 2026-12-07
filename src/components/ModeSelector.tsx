"use client";

import { Button } from "@/components/ui/button";

export type Mode = "public" | "researcher";

const modes: Mode[] = ["public", "researcher"];

export function ModeSelector({ mode, onChange }: { mode: Mode; onChange: (mode: Mode) => void }) {
  const handleKeyDown = (event: React.KeyboardEvent<HTMLButtonElement>, index: number) => {
    let nextIndex: number | null = null;
    if (event.key === "ArrowRight" || event.key === "ArrowDown") nextIndex = (index + 1) % modes.length;
    if (event.key === "ArrowLeft" || event.key === "ArrowUp") nextIndex = (index - 1 + modes.length) % modes.length;
    if (event.key === "Home") nextIndex = 0;
    if (event.key === "End") nextIndex = modes.length - 1;
    if (nextIndex === null) return;
    event.preventDefault();
    onChange(modes[nextIndex]);
    event.currentTarget.parentElement?.querySelectorAll<HTMLButtonElement>('[role="radio"]')[nextIndex]?.focus();
  };

  return <div className="mode-selector" role="radiogroup" aria-label="Reading level">{modes.map((item, index) => <Button type="button" key={item} role="radio" aria-checked={mode === item} tabIndex={mode === item ? 0 : -1} onClick={() => onChange(item)} onKeyDown={(event) => handleKeyDown(event, index)} className={mode === item ? "active" : ""}><span>0{index + 1}</span>{item}</Button>)}</div>;
}
