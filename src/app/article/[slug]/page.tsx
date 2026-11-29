import { notFound, redirect } from "next/navigation";
import { ArticleExperience } from "@/components/ArticleExperience";
import { SiteHeader } from "@/components/SiteHeader";
import { paper } from "@/content/paper";
import type { Mode } from "@/components/ModeSelector";

export default async function ArticlePage({ params, searchParams }: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ view?: string | string[] }>;
}) {
  const [{ slug }, query] = await Promise.all([params, searchParams]);
  if (slug !== paper.slug) notFound();
  const requestedView = Array.isArray(query.view) ? query.view[0] : query.view;
  if (requestedView === "student") redirect(`/article/${slug}?view=public`);
  const initialMode: Mode = requestedView === "researcher" ? "researcher" : "public";

  return <main><SiteHeader/><header className="article-hero"><div className="journal-lockup"><span>M&D</span><div><strong>{paper.journal}</strong><small>Volume {paper.volume} · Article {paper.articleNumber}</small></div></div><div className="article-type">Research article · Additive manufacturing</div><h1>{paper.title}</h1><p className="article-authors">{paper.authors.map((a,i)=><span key={a}>{a}{i===3&&<sup>*</sup>}</span>)}</p><div className="affiliations">{paper.affiliations.map((a,i)=><p key={a}><sup>{String.fromCharCode(97+i)}</sup>{a}</p>)}</div><div className="article-meta"><span>Published {paper.published}</span><a href={`https://doi.org/${paper.doi}`} target="_blank">doi:{paper.doi}</a><span>{paper.license}</span></div><p className="independence-note">Independent reader-experience prototype. No partnership with Materials & Design or Elsevier is implied.</p></header><ArticleExperience initialMode={initialMode}/><footer>Source article © 2025 the authors · Prototype presentation by the New Publishing Initiative</footer></main>;
}
