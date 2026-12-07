import Link from "next/link";
import { ArrowRight, BookOpen, MessagesSquare, ScanSearch } from "lucide-react";
import { SiteHeader } from "@/components/SiteHeader";
import { FigureViewer } from "@/components/FigureViewer";
import { figures, paper } from "@/content/paper";
import { features } from "@/content/features";
import { Card } from "@/components/ui/card";
import { buttonVariants } from "@/components/ui/button";

const featuredFigure = figures.find(([number]) => number === 3)!;

const featureIcons = [BookOpen, ScanSearch, MessagesSquare];

export default function Home() {
  return <main>
    <SiteHeader />
    <section className="hero">
      <div className="hero-kicker">New Publishing Initiative</div>
      <h1>Scientific publishing<br /><span>for the 21st century</span></h1>
      <p>Journal-based scientific communication has been the norm since the mid-20th century and has not substantially changed since then. Most researchers still use a static PDF as the means of conveying new scientific ideas.</p>
      <p>The New Publishing Initiative (NPI) is an effort to bring the advantages of web-based paper hosting to scientific communication.</p>
      <Link className={buttonVariants({ className: "hero-action mt-2", size: "lg" })} href={`/article/${paper.slug}`}>Explore the featured paper <ArrowRight size={17} /></Link>
    </section>

    <section className="key-features" aria-labelledby="key-features-title">
      <div className="features-heading"><span>What changes</span><h2 id="key-features-title">Key features</h2></div>
      <div className="features-grid">{features.map(({ slug, title, description }, index) => {
        const Icon = featureIcons[index];
        return <article key={slug}><Card className="feature-card-shell h-full gap-0 py-0 shadow-none ring-0"><Link className="feature-card" href={`/features/${slug}`} aria-labelledby={`feature-${slug}`}>
          <div className="feature-card-top"><span>0{index + 1}</span><Icon aria-hidden="true" /></div>
          <h3 id={`feature-${slug}`}>{title}</h3>
          <p>{description}</p>
          <span className="feature-card-action">Explore this feature <ArrowRight size={15} aria-hidden="true" /></span>
        </Link></Card></article>;
      })}</div>
    </section>

    <section className="featured">
      <div className="featured-label">Featured publication · Materials science</div>
      <div className="featured-grid"><div>
        <div className="journal-lockup"><span>M&D</span><div><strong>{paper.journal}</strong><small>Original publication · independent presentation</small></div></div>
        <h2>{paper.title}</h2>
        <p className="authors">{paper.authors.join(" · ")}</p>
        <p className="abstract-preview">{paper.abstract.slice(0, 330)}…</p>
        <div className="featured-meta"><span>Published {paper.published}</span><span>DOI {paper.doi}</span><span>13 figures</span></div>
        <Link className="text-link" href={`/article/${paper.slug}`}>Explore the article <ArrowRight size={16} /></Link>
      </div><div className="featured-interactive-figure"><div className="featured-figure-intro"><span>Interactive evidence</span><p>Explore the thermodynamic map, switch its layers, or open the full viewer.</p></div><FigureViewer number={3} page={featuredFigure[1]} caption={featuredFigure[2]} /></div></div>
    </section>
    <footer>New Publishing Initiative · Independent scientific communication prototype</footer>
  </main>;
}
