import Link from "next/link";
import { FlaskConical } from "lucide-react";

export function SiteHeader() {
  return <header className="site-header"><Link href="/" className="brand"><span className="brand-mark"><FlaskConical size={17}/></span><span>Lumin <em>research</em></span></Link><nav><Link href="/article/joining-inconel-718-grcop42">Featured article</Link><span className="prototype-badge">Prototype</span></nav></header>;
}
