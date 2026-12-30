import Link from "next/link";
import { ArrowRight, CalendarDays, Images, Link2 } from "lucide-react";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { FigureViewer } from "@/components/FigureViewer";
import { figures, paper } from "@/content/paper";
import { features, featuredPaperHref, siteText } from "@/content/features";
import { RichText } from "@/components/RichText";
import { featureIcons } from "@/components/feature-icons";
import { Marker, MarkerContent, MarkerIcon } from "@/components/ui/marker";

const featuredFigure = figures.find(([number]) => number === 3)!;

export default function Home() {
  const text = siteText.homePage;
  return <>
    <SiteHeader />
    <main>
      <section className="home-hero">
        <div className="home-hero-copy">
          <h1>{text.title.split("\n").map((line, index) => <span key={index}>{index > 0 && <br />}{line}</span>)}</h1>
          <RichText text={text.introduction} />
          <div className="home-hero-actions">
            <Link className="button primary lg" href={featuredPaperHref}>{text.mainButton} <ArrowRight size={16} aria-hidden="true" /></Link>
            <Link className="button outline lg" href="#key-features-title">{text.secondButton}</Link>
          </div>
        </div>
      </section>

      <section className="home-section" aria-labelledby="key-features-title">
        <div className="home-section-head">
          <h2 className="section-title" id="key-features-title">{text.keyFeaturesHeading}</h2>
          <p className="section-lead">{text.keyFeaturesIntroduction}</p>
        </div>
        <div className="bento">{features.map(({ slug, title, description }) => {
          const Icon = featureIcons[slug];
          return <Link key={slug} href={`/features/${slug}`} className="bento-card" aria-labelledby={`feature-${slug}`}>
            <span className="bento-icon" aria-hidden="true"><Icon size={18} /></span>
            <h3 id={`feature-${slug}`}>{title}</h3>
            <p>{description}</p>
            <span className="text-link">{text.featureCardLink} <ArrowRight size={15} aria-hidden="true" /></span>
          </Link>;
        })}</div>
      </section>

      <section className="home-section" aria-labelledby="featured-paper-title">
        <div className="home-section-head"><h2 className="section-title" id="featured-paper-title">{text.featuredPaperHeading}</h2></div>
        <div className="paper-feature">
          <div>
            <div className="journal-line"><strong>{paper.journal}</strong> · {text.featuredPaperLabel}</div>
            <h3><Link href={featuredPaperHref}>{paper.title}</Link></h3>
            <p className="authors">{paper.authors.join(" · ")}</p>
            <p className="abstract-preview">{paper.abstract.slice(0, 300).trimEnd()}…</p>
            <div className="detail-markers">
              <Marker variant="border"><MarkerIcon><CalendarDays /></MarkerIcon><MarkerContent><b>Published</b>{paper.published}</MarkerContent></Marker>
              <Marker variant="border"><MarkerIcon><Link2 /></MarkerIcon><MarkerContent><b>DOI</b><a href={`https://doi.org/${paper.doi}`} target="_blank" rel="noopener noreferrer">{paper.doi}</a></MarkerContent></Marker>
              <Marker variant="border"><MarkerIcon><Images /></MarkerIcon><MarkerContent><b>Figures</b>{figures.length}</MarkerContent></Marker>
            </div>
            <Link className="button primary" href={featuredPaperHref}>{text.featuredPaperLink} <ArrowRight size={16} aria-hidden="true" /></Link>
          </div>
          <div className="featured-interactive-figure">
            <Marker className="featured-figure-intro"><MarkerIcon><Images /></MarkerIcon><MarkerContent>{text.featuredFigureNote}</MarkerContent></Marker>
            <FigureViewer number={3} page={featuredFigure[1]} caption={featuredFigure[2]} />
          </div>
        </div>
      </section>
    </main>
    <SiteFooter />
  </>;
}
