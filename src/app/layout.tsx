import type { Metadata } from "next";
import "@fontsource-variable/inter";
import "katex/dist/katex.min.css";
import "./globals.css";

export const metadata: Metadata = {
  title: "NPI — Scientific publishing for the 21st century",
  description: "The New Publishing Initiative explores adaptive articles, interactive figures, and open scientific discussion.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en" className="font-sans"><body>{children}</body></html>;
}
