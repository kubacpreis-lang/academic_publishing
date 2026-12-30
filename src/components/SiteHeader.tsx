"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import { ChevronDown, Menu, X, FileText, Info } from "lucide-react";
import { features, featuredPaperHref, siteText } from "@/content/features";
import { featureIcons } from "./feature-icons";

export function SiteHeader() {
  const pathname = usePathname().replace(/\/$/, "") || "/";
  const [expanded, setExpanded] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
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
      const links = Array.from(dropdown.current?.querySelectorAll<HTMLAnchorElement>(".nav-panel a") ?? []);
      const index = links.indexOf(document.activeElement as HTMLAnchorElement);
      const next = event.key === "Home" || (fromTrigger && event.key === "ArrowDown") ? 0
        : event.key === "End" || (fromTrigger && event.key === "ArrowUp") ? links.length - 1
        : (index + (event.key === "ArrowDown" ? 1 : -1) + links.length) % links.length;
      links[next]?.focus();
    };
    if (!expanded) { setExpanded(true); requestAnimationFrame(focusLink); }
    else focusLink();
  };

  useEffect(() => { setMenuOpen(false); setExpanded(false); }, [pathname]);
  useEffect(() => {
    if (!menuOpen) return;
    const close = (event: globalThis.KeyboardEvent) => { if (event.key === "Escape") setMenuOpen(false); };
    document.addEventListener("keydown", close);
    return () => document.removeEventListener("keydown", close);
  }, [menuOpen]);

  return <header className="site-header">
    <div className="site-header-inner">
      <Link href="/" className="brand" aria-label="NPI — New Publishing Initiative home" aria-current={pathname === "/" ? "page" : undefined}><span className="brand-mark" aria-hidden="true">NPI</span><span className="brand-name">New Publishing Initiative</span></Link>
      <nav className="site-nav" aria-label="Main navigation">
        <div className="nav-dropdown" ref={dropdown} onKeyDown={onDropdownKeyDown}>
          <button ref={trigger} type="button" className="nav-trigger" aria-expanded={expanded} aria-controls={panelId} data-active={featureActive || undefined} onClick={() => setExpanded((current) => !current)}>Key features <ChevronDown size={14} aria-hidden="true" /></button>
          <div className="nav-panel" id={panelId} hidden={!expanded}>{features.map(({ slug, title, description }) => {
            const Icon = featureIcons[slug];
            return <Link key={slug} href={`/features/${slug}`} aria-current={pathname === `/features/${slug}` ? "page" : undefined} onClick={() => setExpanded(false)}><span className="nav-panel-icon" aria-hidden="true"><Icon size={17} /></span><strong>{title}</strong><small>{description}</small></Link>;
          })}</div>
        </div>
        <Link href="/papers" aria-current={paperActive ? "page" : undefined} onClick={() => setExpanded(false)}>Papers</Link>
        <Link href="/about" aria-current={pathname === "/about" ? "page" : undefined} onClick={() => setExpanded(false)}>About</Link>
      </nav>
      <Link className="button primary header-cta" href={featuredPaperHref}>{siteText.wholeSite.headerButton}</Link>
      <button type="button" className="menu-button" aria-expanded={menuOpen} aria-controls={`${panelId}-mobile`} aria-label={menuOpen ? "Close menu" : "Open menu"} onClick={() => setMenuOpen((open) => !open)}>{menuOpen ? <X size={18} /> : <Menu size={18} />}</button>
    </div>
    <nav className="mobile-menu" id={`${panelId}-mobile`} aria-label="Main navigation" hidden={!menuOpen}>
      <p>Key features</p>
      {features.map(({ slug, title }) => { const Icon = featureIcons[slug]; return <Link key={slug} href={`/features/${slug}`} aria-current={pathname === `/features/${slug}` ? "page" : undefined}><Icon size={18} aria-hidden="true" />{title}</Link>; })}
      <p>Site</p>
      <Link href="/papers" aria-current={paperActive ? "page" : undefined}><FileText size={18} aria-hidden="true" />Papers</Link>
      <Link href="/about" aria-current={pathname === "/about" ? "page" : undefined}><Info size={18} aria-hidden="true" />About</Link>
      <Link className="button primary lg" href={featuredPaperHref}>{siteText.wholeSite.headerButton}</Link>
    </nav>
  </header>;
}
