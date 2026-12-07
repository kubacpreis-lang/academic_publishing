"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import { ChevronDown } from "lucide-react";
import { features } from "@/content/features";
import { Button } from "@/components/ui/button";

export function SiteHeader() {
  const pathname = usePathname().replace(/\/$/, "") || "/";
  const [expanded, setExpanded] = useState(false);
  const dropdown = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const panelId = useId();
  const featureActive = features.some(({ slug }) => pathname === `/features/${slug}`);
  const paperActive = pathname === "/papers" || pathname.startsWith("/article/");

  useEffect(() => {
    if (!expanded) return;
    const dismissOutside = (event: Event) => {
      if (event.target instanceof Node && !dropdown.current?.contains(event.target)) setExpanded(false);
    };
    document.addEventListener("pointerdown", dismissOutside);
    document.addEventListener("focusin", dismissOutside);
    return () => {
      document.removeEventListener("pointerdown", dismissOutside);
      document.removeEventListener("focusin", dismissOutside);
    };
  }, [expanded]);

  const onDropdownKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "Escape" && expanded) {
      event.preventDefault();
      event.stopPropagation();
      setExpanded(false);
      trigger.current?.focus();
      return;
    }
    if (!["ArrowDown", "ArrowUp", "Home", "End"].includes(event.key)) return;
    const fromTrigger = event.target === trigger.current;
    if (fromTrigger && !["ArrowDown", "ArrowUp"].includes(event.key)) return;
    event.preventDefault();
    const focusLink = () => {
      const links = Array.from(dropdown.current?.querySelectorAll<HTMLAnchorElement>(".feature-nav-panel a") ?? []);
      const index = links.indexOf(document.activeElement as HTMLAnchorElement);
      const next = event.key === "Home" || (fromTrigger && event.key === "ArrowDown") ? 0
        : event.key === "End" || (fromTrigger && event.key === "ArrowUp") ? links.length - 1
        : (index + (event.key === "ArrowDown" ? 1 : -1) + links.length) % links.length;
      links[next]?.focus();
    };
    if (!expanded) { setExpanded(true); requestAnimationFrame(focusLink); }
    else focusLink();
  };

  return <header className="site-header">
    <Link href="/" className="brand" aria-label="NPI — New Publishing Initiative home" aria-current={pathname === "/" ? "page" : undefined}><strong>NPI</strong><span>New Publishing Initiative</span></Link>
    <nav aria-label="Main navigation">
      <div className="feature-nav" ref={dropdown} onKeyDown={onDropdownKeyDown}>
        <Button ref={trigger} type="button" variant="ghost" className="feature-nav-trigger" aria-expanded={expanded} aria-controls={panelId} data-active={featureActive || undefined} onClick={() => setExpanded((current) => !current)}>Key features <ChevronDown size={14} aria-hidden="true" /></Button>
        <div className="feature-nav-panel" id={panelId} hidden={!expanded}>{features.map(({ slug, title }) => <Link key={slug} href={`/features/${slug}`} aria-current={pathname === `/features/${slug}` ? "page" : undefined} onClick={() => setExpanded(false)}>{title}</Link>)}</div>
      </div>
      <Link href="/papers" aria-current={paperActive ? "page" : undefined} onClick={() => setExpanded(false)}>Papers</Link>
      <Link href="/about" aria-current={pathname === "/about" ? "page" : undefined} onClick={() => setExpanded(false)}>About</Link>
    </nav>
  </header>;
}
