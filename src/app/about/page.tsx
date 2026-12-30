import type { Metadata } from "next";
import { Mail } from "lucide-react";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { RichText, Inline, listItems } from "@/components/RichText";
import { Marker, MarkerContent, MarkerIcon } from "@/components/ui/marker";
import { siteText } from "@/content/features";

export const metadata: Metadata = {
  title: "About | NPI",
  description: "Meet the founder of the New Publishing Initiative and learn how to get involved.",
};

// "December 2026 — NPI is officially launched!" → date and text.
function splitUpdate(update: string) {
  const [date, ...rest] = update.split(/\s+[—–-]\s+/);
  return rest.length ? { date, text: rest.join(" — ") } : { date: "", text: update };
}

export default function AboutPage() {
  const text = siteText.aboutPage;
  const email = siteText.wholeSite.contactEmail;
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
          <div className="founder">
            <img src="/team/jakub-preis.jpg" width={800} height={1067} alt="Jakub (Kuba) Preis, founder of the New Publishing Initiative" loading="lazy" decoding="async" />
            <div>
              <h3>{text.founderName}</h3>
              <a className="founder-link" href="https://jakubpreis.com" target="_blank" rel="noopener noreferrer" aria-label="jakubpreis.com — personal website (opens in a new tab)">jakubpreis.com ↗</a>
              <RichText text={text.founderBio} />
            </div>
          </div>
        </section>
        <section aria-labelledby="updates-title">
          <h2 id="updates-title">{text.updatesHeading}</h2>
          <ul className="timeline">{listItems(text.updates).map((update) => {
            const { date, text: body } = splitUpdate(update);
            return <li key={update}><Marker variant="border"><MarkerIcon />{date && <time>{date}</time>}<MarkerContent><Inline text={body} /></MarkerContent></Marker></li>;
          })}</ul>
        </section>
        <section aria-labelledby="contact-title">
          <h2 id="contact-title">{text.contactHeading}</h2>
          <div className="contact-card">
            <div><RichText text={text.contactText} linkClassName="about-contact-link" /></div>
            <a className="button primary" href={`mailto:${email}`}><Mail size={16} aria-hidden="true" /> {text.contactButton}</a>
          </div>
        </section>
      </div>
    </main>
    <SiteFooter />
  </>;
}
