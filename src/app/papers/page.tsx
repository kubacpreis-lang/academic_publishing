import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, BookMarked, CalendarDays, Link2 } from "lucide-react";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { Marker, MarkerContent, MarkerIcon } from "@/components/ui/marker";
import { paper } from "@/content/paper";
import { siteText } from "@/content/features";

export const metadata: Metadata = {
  title: "Papers | NPI",
  description: "Explore research published in the New Publishing Initiative prototype.",
};

export default function PapersPage() {
  const href = `/article/${paper.slug}`;
  const text = siteText.papersPage;
  return <>
    <SiteHeader />
    <main className="feature-page papers-page">
      <header className="feature-page-heading"><h1>{text.heading}</h1></header>
      <section aria-label="Published papers">
        <article className="paper-card" aria-labelledby="listed-paper-title">
          <div className="journal-line"><strong>{paper.journal}</strong> · {text.featuredPaperLabel}</div>
          <h2 id="listed-paper-title"><Link href={href}>{paper.title}</Link></h2>
          <p className="paper-card-authors">{paper.authors.join(" · ")}</p>
          <div className="detail-markers">
            <Marker variant="border"><MarkerIcon><BookMarked /></MarkerIcon><MarkerContent><b>Journal</b>{paper.journal}, volume {paper.volume}, article {paper.articleNumber}</MarkerContent></Marker>
            <Marker variant="border"><MarkerIcon><CalendarDays /></MarkerIcon><MarkerContent><b>Published</b>{paper.published}</MarkerContent></Marker>
            <Marker variant="border"><MarkerIcon><Link2 /></MarkerIcon><MarkerContent><b>DOI</b><a href={`https://doi.org/${paper.doi}`} target="_blank" rel="noopener noreferrer">{paper.doi}</a></MarkerContent></Marker>
          </div>
          <div><Link className="button primary" href={href}>{text.button} <ArrowRight size={16} aria-hidden="true" /></Link></div>
        </article>
      </section>
      <Marker variant="separator" className="papers-coming-soon"><MarkerContent>{text.noteBelowTheList}</MarkerContent></Marker>
    </main>
    <SiteFooter />
  </>;
}
