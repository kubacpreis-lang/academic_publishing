import Link from "next/link";
import { features, featuredPaperHref, siteText } from "@/content/features";

export function SiteFooter({ note }: { note?: string }) {
  const text = siteText.wholeSite;
  return <footer className="site-footer">
    <div className="site-footer-grid">
      <div>
        <Link href="/" className="brand" aria-label="NPI — New Publishing Initiative home"><span className="brand-mark" aria-hidden="true">NPI</span><span className="brand-name">New Publishing Initiative</span></Link>
        <p>{text.footerDescription}</p>
      </div>
      <nav aria-label="Key features">
        <h2>Key features</h2>
        <ul>{features.map(({ slug, title }) => <li key={slug}><Link href={`/features/${slug}`}>{title}</Link></li>)}</ul>
      </nav>
      <nav aria-label="Site">
        <h2>Site</h2>
        <ul>
          <li><Link href={featuredPaperHref}>Featured paper</Link></li>
          <li><Link href="/papers">Papers</Link></li>
          <li><Link href="/about">About</Link></li>
          <li><a href={`mailto:${text.contactEmail}`}>Contact</a></li>
        </ul>
      </nav>
    </div>
    <div className="site-footer-bottom">{note ? `${note} · ` : ""}{text.footer}</div>
  </footer>;
}
