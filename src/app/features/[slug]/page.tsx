import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { SiteHeader } from "@/components/SiteHeader";
import { features, featuredPaperHref, siteText } from "@/content/features";
import { RichText } from "@/components/RichText";
import { EditionPreview } from "@/components/EditionPreview";
import { ReviewFeatureSections } from "@/components/ReviewFeatureSections";
import { InteractiveFeatureSections } from "@/components/InteractiveFeatureSections";

type Props = { params: Promise<{ slug: string }> };

export function generateStaticParams() {
  return features.map(({ slug }) => ({ slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const feature = features.find((item) => item.slug === slug);
  return feature ? { title: `${feature.heading} | NPI`, description: feature.description } : {};
}

export default async function FeaturePage({ params }: Props) {
  const { slug } = await params;
  const feature = features.find((item) => item.slug === slug);
  if (!feature) notFound();
  const shared = siteText.featurePagesShared;

  return <>
    <SiteHeader />
    <main className={`feature-page${slug === "interactive-figures" ? " figure-feature-page" : ""}`}>
      <Link className="feature-back" href="/#key-features-title"><ArrowLeft size={16} aria-hidden="true" /> {shared.backLink}</Link>
      <header className="feature-page-heading">
        <div className="section-eyebrow">{shared.smallLabelAboveHeading}</div>
        <h1>{feature.heading}</h1>
        {feature.introduction && <RichText text={feature.introduction} />}
      </header>
      {slug === "adaptive-articles" && <EditionPreview />}
      {slug === "open-review" ? <ReviewFeatureSections /> : slug === "interactive-figures" ? <InteractiveFeatureSections sections={feature.sections} /> : <div className="feature-page-sections">{feature.sections.map((section) => <section key={section.title}>
        <h2>{section.title}</h2><RichText text={section.text} />
      </section>)}</div>}
      <section className="feature-try" aria-labelledby="try-feature-title">
        <h2 id="try-feature-title">{feature.tryHeading}</h2>
        <p>{shared.tryItText}</p>
        <div>{feature.actions.map((action) => <Link className="button primary" href={`${featuredPaperHref}${action.suffix}`} key={action.label}>{action.label}<ArrowRight size={16} aria-hidden="true" /></Link>)}</div>
      </section>
    </main>
    <footer>{siteText.wholeSite.footer}</footer>
  </>;
}
