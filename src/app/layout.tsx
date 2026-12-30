import type { Metadata } from "next";
import "@fontsource-variable/inter";
import "@fontsource-variable/source-serif-4";
import "katex/dist/katex.min.css";
import "./globals.css";
import "./site.css";

export const metadata: Metadata = {
  title: "NPI — Reimagining scientific communication",
  description: "The New Publishing Initiative explores adaptive articles, interactive figures, and open scientific discussion.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en" className="font-sans"><body>{children}</body></html>;
}
