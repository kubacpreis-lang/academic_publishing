import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ArticleExperience } from "@/components/ArticleExperience";
import { SiteHeader } from "@/components/SiteHeader";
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

  return <main><SiteHeader/><header className="article-hero"><div className="journal-lockup"><span>M&D</span><div><strong>{paper.journal}</strong><small>Volume {paper.volume} · Article {paper.articleNumber}</small></div></div><div className="article-type">Research article · Additive manufacturing</div><h1>{paper.title}</h1><p className="article-authors">{paper.authors.map((a,i)=><span key={a}>{a}{i===3&&<sup>*</sup>}</span>)}</p><div className="affiliations">{paper.affiliations.map((a,i)=><p key={a}><sup>{String.fromCharCode(97+i)}</sup>{a}</p>)}</div><div className="article-meta"><span>Published {paper.published}</span><a href={`https://doi.org/${paper.doi}`} target="_blank" rel="noopener noreferrer">doi:{paper.doi}</a><span>{paper.license}</span></div><p className="independence-note">Independent reader-experience prototype. No partnership with Materials & Design or Elsevier is implied.</p></header><ArticleExperience/><footer>Source article © 2025 the authors · Prototype presentation by the New Publishing Initiative</footer></main>;
}
