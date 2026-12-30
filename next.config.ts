import type { NextConfig } from "next";
import { PHASE_DEVELOPMENT_SERVER } from "next/constants";
import { watchSiteText, writeSiteText } from "./scripts/site-text.mjs";

const staticExport = process.env.NPI_STATIC_EXPORT === "1";

export default function config(phase: string): NextConfig {
  // Turn content/site-text.md into the text the pages read; in development, keep it updated on save.
  writeSiteText();
  if (phase === PHASE_DEVELOPMENT_SERVER) watchSiteText();
  return {
    output: staticExport ? "export" : undefined,
    trailingSlash: staticExport,
    images: { unoptimized: staticExport },
    experimental: { optimizePackageImports: ["lucide-react"] },
  };
}
