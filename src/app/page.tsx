import Link from "next/link";
import { ArrowRight, BookOpen, MessagesSquare, ScanSearch } from "lucide-react";
import { SiteHeader } from "@/components/SiteHeader";
import { FigureViewer } from "@/components/FigureViewer";
import { figures, paper } from "@/content/paper";
import { features, siteText } from "@/content/features";
import { RichText } from "@/components/RichText";
import { Card } from "@/components/ui/card";
import { buttonVariants } from "@/components/ui/button";

const featuredFigure = figures.find(([number]) => number === 3)!;

const featureIcons = [BookOpen, ScanSearch, MessagesSquare];

export default function Home() {
  const text = siteText.homePage;
  return <main>
    <SiteHeader />
    <section className="hero">
      <div className="hero-kicker">{text.smallLabelAboveTitle}</div>
      <h1>{text.title.split("\n").map((line, index) => <span key={index}>{index > 0 && <br />}{line}</span>)}</h1>
      <RichText text={text.introduction} />
      <Link className={buttonVariants({ className: "hero-action mt-2", size: "lg" })} href={`/article/${paper.slug}`}>{text.mainButton} <ArrowRight size={17} /></Link>
    </section>

    <section className="key-features" aria-labelledby="key-features-title">
      <div className="features-heading"><h2 id="key-features-title">{text.keyFeaturesHeading}</h2></div>
      <div className="features-grid">{features.map(({ slug, title, description }, index) => {
        const Icon = featureIcons[index];
        return <article key={slug}><Card className="feature-card-shell h-full gap-0 py-0 shadow-none ring-0"><Link className="feature-card" href={`/features/${slug}`} aria-labelledby={`feature-${slug}`}>
          <div className="feature-card-top"><span>0{index + 1}</span><Icon aria-hidden="true" /></div>
          <h3 id={`feature-${slug}`}>{title}</h3>
          <p>{description}</p>
          <span className="feature-card-action">{text.featureCardLink} <ArrowRight size={15} aria-hidden="true" /></span>
        </Link></Card></article>;
      })}</div>
    </section>

    <section className="featured">
      <div className="featured-label">{text.featuredPaperLabel}</div>
      <div className="featured-grid"><div>
        <div className="journal-lockup"><span>M&D</span><div><strong>{paper.journal}</strong><small>Original publication · independent presentation</small></div></div>
        <h2>{paper.title}</h2>
        <p className="authors">{paper.authors.join(" · ")}</p>
        <p className="abstract-preview">{paper.abstract.slice(0, 330)}…</p>
        <div className="featured-meta"><span>Published {paper.published}</span><span>DOI {paper.doi}</span><span>13 figures</span></div>
        <Link className="text-link" href={`/article/${paper.slug}`}>{text.featuredPaperLink} <ArrowRight size={16} /></Link>
      </div><div className="featured-interactive-figure"><div className="featured-figure-intro"><span>Interactive evidence</span><p>{text.featuredFigureNote}</p></div><FigureViewer number={3} page={featuredFigure[1]} caption={featuredFigure[2]} /></div></div>
    </section>
    <footer>{siteText.wholeSite.footer}</footer>
  </main>;
}
