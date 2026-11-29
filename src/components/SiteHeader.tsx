"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { features, featuredPaperHref } from "@/content/features";

export function SiteHeader() {
  const pathname = usePathname();
  const links = [...features.map(({ slug, title }) => ({ href: `/features/${slug}`, label: title })), { href: featuredPaperHref, label: "Featured paper" }];
  return <header className="site-header">
    <Link href="/" className="brand" aria-label="NPI — New Publishing Initiative home" aria-current={pathname === "/" ? "page" : undefined}><strong>NPI</strong><span>New Publishing Initiative</span></Link>
    <nav aria-label="Main navigation">{links.map(({ href, label }) => <Link key={href} href={href} aria-current={pathname === href ? "page" : undefined}>{label}</Link>)}</nav>
    <span className="prototype-badge">Prototype</span>
  </header>;
}
