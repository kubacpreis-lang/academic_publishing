import Link from "next/link";
import { ArrowRight, CalendarDays, FlaskConical, Images, Link2, Rocket, Smartphone } from "lucide-react";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { FigureViewer } from "@/components/FigureViewer";
import { figures, paper } from "@/content/paper";
import { features, featuredPaperHref, siteText } from "@/content/features";
import { Inline, RichText } from "@/components/RichText";
import { featureIcons } from "@/components/feature-icons";
import { Marker, MarkerContent, MarkerIcon } from "@/components/ui/marker";

const featuredFigure = figures.find(([number]) => number === 3)!;

function HeroPreview() {
  return <Link href={featuredPaperHref} className="hero-preview" aria-label={`Open the featured paper: ${paper.title}`}>
    <div className="hero-preview-card">
      <div className="hero-preview-tabs" aria-hidden="true"><span>Public</span><span>Researcher</span></div>
      <h3>{paper.title}</h3>
      <p className="authors-line">{paper.authors.join(" · ")}</p>
      <div className="hero-preview-lines" aria-hidden="true"><i /><i /><i /></div>
      <img src="/figures/figure-3.png" alt="" loading="eager" />
      <span className="figure-chip"><Images size={13} aria-hidden="true" /> {figures.length} figures</span>
    </div>
    <div className="hero-preview-phone">
      <img src="/media/npi-study-summary-poster.png" alt="" />
      <Marker><MarkerIcon><Smartphone /></MarkerIcon><MarkerContent>Public edition video</MarkerContent></Marker>
    </div>
  </Link>;
}

function FeatureVisual({ slug }: { slug: string }) {
  if (slug === "adaptive-articles") return <div className="bento-visual visual-editions" aria-hidden="true">
    <img src="/media/npi-study-summary-poster.png" alt="" />
    <img src="/figures/figure-2.png" alt="" />
  </div>;
  if (slug === "interactive-figures") return <div className="bento-visual visual-figure" aria-hidden="true"><img src="/figures/figure-4.png" alt="" /></div>;
  return <div className="bento-visual visual-review" aria-hidden="true">
    <div><Marker><MarkerIcon><FlaskConical /></MarkerIcon><MarkerContent>Reviewer 1 · Methods</MarkerContent></Marker><span className="line" /><span className="line short" /></div>
    <div><Marker><MarkerIcon><ArrowRight /></MarkerIcon><MarkerContent>Author response</MarkerContent></Marker><span className="line" /><span className="line short" /></div>
  </div>;
}

export default function Home() {
  const text = siteText.homePage;
  return <>
    <SiteHeader />
    <main>
      <section className="home-hero">
        <div className="home-hero-copy">
          <Marker className="pill-marker"><MarkerIcon><Rocket /></MarkerIcon><MarkerContent><Inline text={text.announcement} /></MarkerContent></Marker>
          <h1>{text.title.split("\n").map((line, index) => <span key={index}>{index > 0 && <br />}{line}</span>)}</h1>
          <RichText text={text.introduction} />
          <div className="home-hero-actions">
            <Link className="button primary lg" href={featuredPaperHref}>{text.mainButton} <ArrowRight size={16} aria-hidden="true" /></Link>
            <Link className="button outline lg" href="#key-features-title">{text.secondButton}</Link>
          </div>
        </div>
        <HeroPreview />
      </section>

      <section className="home-section" aria-labelledby="key-features-title">
        <div className="home-section-head">
          <h2 className="section-title" id="key-features-title">{text.keyFeaturesHeading}</h2>
          <p className="section-lead">{text.keyFeaturesIntroduction}</p>
        </div>
        <div className="bento">{features.map(({ slug, title, description }, index) => {
          const Icon = featureIcons[slug];
          return <Link key={slug} href={`/features/${slug}`} className={`bento-card${index !== 1 ? " wide" : ""}`} aria-labelledby={`feature-${slug}`}>
            <div style={{ display: "flex", flexDirection: "column", minWidth: 0 }}>
              <span className="bento-icon" aria-hidden="true"><Icon size={18} /></span>
              <h3 id={`feature-${slug}`}>{title}</h3>
              <p>{description}</p>
              <span className="text-link">{text.featureCardLink} <ArrowRight size={15} aria-hidden="true" /></span>
            </div>
            <FeatureVisual slug={slug} />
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
