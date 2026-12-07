import type { NextConfig } from "next";

const staticExport = process.env.NPI_STATIC_EXPORT === "1";

const nextConfig: NextConfig = {
  output: staticExport ? "export" : undefined,
  trailingSlash: staticExport,
  images: { unoptimized: staticExport },
  experimental: { optimizePackageImports: ["lucide-react"] },
};

export default nextConfig;
