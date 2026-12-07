import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { SiteHeader } from "@/components/SiteHeader";
import { features, featuredPaperHref } from "@/content/features";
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
  return feature ? { title: `${slug === "interactive-figures" ? "Interactive Figures" : feature.title} | NPI`, description: feature.description } : {};
}

export default async function FeaturePage({ params }: Props) {
  const { slug } = await params;
  const feature = features.find((item) => item.slug === slug);
  if (!feature) notFound();

  return <>
    <SiteHeader />
    <main className={`feature-page${slug === "interactive-figures" ? " figure-feature-page" : ""}`}>
      <Link className="feature-back" href="/#key-features-title"><ArrowLeft size={16} aria-hidden="true" /> All key features</Link>
      <header className="feature-page-heading">
        <div className="section-eyebrow">The NPI approach</div>
        <h1>{slug === "interactive-figures" ? "Interactive Figures" : feature.title}</h1>
        {slug === "adaptive-articles" ? <>
          <p>Scientific research is, to a large extent, publicly funded. We believe one response to <a href="https://www.nytimes.com/interactive/2026/11/09/science/trump-funding-cuts-young-scientists-phd-research.html">cuts to scientific funding</a> is to make the research supported by taxpayers accessible and understandable to the public.</p>
          <p>Understanding the contributions of a new publication should not require a PhD or years of experience deciphering specialized terminology. As researchers, we have a responsibility to meet the public where they are and explain our findings clearly, while preserving the evidence, uncertainty, and limitations.</p>
          <p>To support this, we propose two editions of every paper: a <strong>Public edition</strong> and a <strong>Researcher edition</strong>.</p>
        </> : slug !== "open-review" && <><p>{feature.introduction}</p>{"additionalIntroduction" in feature && <p>{feature.additionalIntroduction}</p>}</>}
      </header>
      {slug === "adaptive-articles" && <EditionPreview />}
      {slug === "open-review" ? <ReviewFeatureSections /> : slug === "interactive-figures" ? <InteractiveFeatureSections sections={feature.sections} /> : <div className="feature-page-sections">{feature.sections.map((section) => <section key={section.title}>
        <h2>{section.title}</h2><p>{section.text}</p>
        {"listIntroduction" in section && <p>{section.listIntroduction}</p>}
        {"questions" in section && <ol>{section.questions.map((question) => <li key={question}>{question}</li>)}</ol>}
        {"conclusion" in section && <p>{section.conclusion}</p>}
      </section>)}</div>}
      <section className="feature-try" aria-labelledby="try-feature-title">
        <h2 id="try-feature-title">{slug === "adaptive-articles" ? "Check out the Public and Researcher editions of the featured paper!" : "Try it in the featured paper"}</h2>
        <p>Explore the Inconel 718–GRCop42 joining study.</p>
        <div>{feature.actions.map((action) => <Link className="button primary" href={`${featuredPaperHref}${action.suffix}`} key={action.label}>{action.label}<ArrowRight size={16} aria-hidden="true" /></Link>)}</div>
      </section>
    </main>
    <footer>New Publishing Initiative · Independent scientific communication prototype</footer>
  </>;
}
