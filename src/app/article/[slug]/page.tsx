import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ArticleExperience } from "@/components/ArticleExperience";
import { CalendarDays, Info, Link2, Scale } from "lucide-react";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { Marker, MarkerContent, MarkerIcon } from "@/components/ui/marker";
import { paper } from "@/content/paper";
export function generateStaticParams() { return [{ slug: paper.slug }]; }
export const dynamicParams = false;

export const metadata: Metadata = {
  title: `${paper.title} | NPI`,
  description: `${paper.abstract.slice(0, 155).trimEnd()}…`,
};

export default async function ArticlePage({ params }: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  if (slug !== paper.slug) notFound();

  return <>
    <SiteHeader />
    <main>
      <header className="article-hero">
        <div className="journal-line"><strong>{paper.journal}</strong> · Volume {paper.volume} · Article {paper.articleNumber}</div>
        <div className="article-type">Research article · Additive manufacturing</div>
        <h1>{paper.title}</h1>
        <p className="article-authors">{paper.authors.map((a, i) => <span key={a}>{a}{i === 3 && <sup>*</sup>}</span>)}</p>
        <div className="affiliations">{paper.affiliations.map((a, i) => <p key={a}><sup>{String.fromCharCode(97 + i)}</sup>{a}</p>)}</div>
        <div className="detail-markers inline">
          <Marker><MarkerIcon><CalendarDays /></MarkerIcon><MarkerContent>Published {paper.published}</MarkerContent></Marker>
          <Marker><MarkerIcon><Link2 /></MarkerIcon><MarkerContent><a href={`https://doi.org/${paper.doi}`} target="_blank" rel="noopener noreferrer">doi:{paper.doi}</a></MarkerContent></Marker>
          <Marker><MarkerIcon><Scale /></MarkerIcon><MarkerContent>{paper.license}</MarkerContent></Marker>
        </div>
        <Marker className="independence-note"><MarkerIcon><Info /></MarkerIcon><MarkerContent>Independent reader-experience prototype. No partnership with Materials &amp; Design or Elsevier is implied.</MarkerContent></Marker>
      </header>
      <ArticleExperience />
    </main>
    <SiteFooter note="Source article © 2025 the authors" />
  </>;
}
