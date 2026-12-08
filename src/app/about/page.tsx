import type { Metadata } from "next";
import { SiteHeader } from "@/components/SiteHeader";

export const metadata: Metadata = {
  title: "About | NPI",
  description: "Meet the founder of the New Publishing Initiative and learn how to get involved.",
};

const updates = [{ date: "2026-12", label: "December 2026", text: "NPI is officially launched!" }];

export default function AboutPage() {
  return <>
    <SiteHeader />
    <main className="feature-page about-page">
      <header className="feature-page-heading">
        <h1>About</h1>
        <p>The New Publishing Initiative was founded in 2026 in response to current challenges in scientific communication. We aim to provide a format for academic publishing that makes journal publications more accessible to all audiences and supports more efficient sharing of scientific information. Our ultimate goal is for academic journals to adopt our format and best practices.</p>
      </header>
      <div className="feature-page-sections">
        <section aria-labelledby="team-title">
          <h2 id="team-title">Team</h2>
          <figure className="founder-profile">
            <img src="/team/jakub-preis.jpg" width={800} height={1067} alt="Jakub (Kuba) Preis, founder of the New Publishing Initiative" loading="lazy" decoding="async" />
            <figcaption><span>Founder: Jakub (Kuba) Preis</span><a className="about-contact-link block text-base font-normal" href="https://jakubpreis.com" target="_blank" rel="noopener noreferrer" aria-label="jakubpreis.com — personal website (opens in a new tab)">jakubpreis.com</a></figcaption>
          </figure>
          <p>Kuba Preis is an assistant professor of mechanical engineering at California Polytechnic State University, San Luis Obispo. His primary research focuses on artificial intelligence benchmarking for computer numerically controlled (CNC) manufacturing tasks. He is also passionate about scientific communication. He founded NPI in 2026 to make scientific publications accessible to a wider audience.</p>
        </section>
        <section aria-labelledby="updates-title">
          <h2 id="updates-title">Updates</h2>
          <ul className="about-updates">{updates.map((update) => <li key={update.date}><time dateTime={update.date}>{update.label}</time> — {update.text}</li>)}</ul>
        </section>
        <section aria-labelledby="contact-title">
          <h2 id="contact-title">Contact us</h2>
          <p>We are always looking for collaborators and new ideas. If you have a comment or question, or would like to join our team, please email <a className="about-contact-link" href="mailto:newpublishinginitiative@gmail.com">newpublishinginitiative@gmail.com</a>.</p>
        </section>
      </div>
    </main>
    <footer>New Publishing Initiative · Independent scientific communication prototype</footer>
  </>;
}
