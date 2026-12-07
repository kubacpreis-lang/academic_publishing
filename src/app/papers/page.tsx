import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { SiteHeader } from "@/components/SiteHeader";
import { Card } from "@/components/ui/card";
import { buttonVariants } from "@/components/ui/button";
import { paper } from "@/content/paper";

export const metadata: Metadata = {
  title: "Papers | NPI",
  description: "Explore research published in the New Publishing Initiative prototype.",
};

export default function PapersPage() {
  const href = `/article/${paper.slug}`;
  return <>
    <SiteHeader />
    <main className="feature-page papers-page">
      <header className="feature-page-heading"><h1>Papers</h1></header>
      <section aria-label="Published papers">
        <article aria-labelledby="listed-paper-title"><Card className="paper-card shadow-none ring-0">
          <div className="section-eyebrow">Featured paper</div>
          <h2 id="listed-paper-title"><Link href={href}>{paper.title}</Link></h2>
          <p className="paper-card-authors">{paper.authors.join(" · ")}</p>
          <p className="paper-card-meta">{paper.journal} · Volume {paper.volume} · {paper.articleNumber}<br />Published {paper.published} · DOI: {paper.doi}</p>
          <div><Link className={buttonVariants({ size: "lg", className: "paper-read-link" })} href={href}>Read the paper <ArrowRight size={16} aria-hidden="true" /></Link></div>
        </Card></article>
      </section>
      <p className="papers-coming-soon">More papers coming soon.</p>
    </main>
    <footer>New Publishing Initiative · Independent scientific communication prototype</footer>
  </>;
}
