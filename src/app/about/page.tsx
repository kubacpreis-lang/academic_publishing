import type { Metadata } from "next";
import { SiteHeader } from "@/components/SiteHeader";
import { RichText, Inline, listItems } from "@/components/RichText";
import { siteText } from "@/content/features";

export const metadata: Metadata = {
  title: "About | NPI",
  description: "Meet the founder of the New Publishing Initiative and learn how to get involved.",
};

export default function AboutPage() {
  const text = siteText.aboutPage;
  return <>
    <SiteHeader />
    <main className="feature-page about-page">
      <header className="feature-page-heading">
        <h1>{text.heading}</h1>
        <RichText text={text.introduction} />
      </header>
      <div className="feature-page-sections">
        <section aria-labelledby="team-title">
          <h2 id="team-title">{text.teamHeading}</h2>
          <figure className="founder-profile">
            <img src="/team/jakub-preis.jpg" width={800} height={1067} alt="Jakub (Kuba) Preis, founder of the New Publishing Initiative" loading="lazy" decoding="async" />
            <figcaption><span>{text.founderName}</span><a className="about-contact-link block text-base font-normal" href="https://jakubpreis.com" target="_blank" rel="noopener noreferrer" aria-label="jakubpreis.com — personal website (opens in a new tab)">jakubpreis.com</a></figcaption>
          </figure>
          <RichText text={text.founderBio} />
        </section>
        <section aria-labelledby="updates-title">
          <h2 id="updates-title">{text.updatesHeading}</h2>
          <ul className="about-updates">{listItems(text.updates).map((update) => <li key={update}><Inline text={update} /></li>)}</ul>
        </section>
        <section aria-labelledby="contact-title">
          <h2 id="contact-title">{text.contactHeading}</h2>
          <RichText text={text.contactText} linkClassName="about-contact-link" />
        </section>
      </div>
    </main>
    <footer>{siteText.wholeSite.footer}</footer>
  </>;
}
