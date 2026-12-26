const { PHASE_PRODUCTION_BUILD } = require("next/constants");

/** @returns {import('next').NextConfig} */
module.exports = (phase) => ({
  output: "export",
  // Keep dev and generated types out of the published directory.
  distDir: phase === PHASE_PRODUCTION_BUILD ? "docs" : ".next",
  basePath: process.env.NEXT_PUBLIC_BASE_PATH || "",
  images: { unoptimized: true },
  // How long a tab keeps the page data it has fetched, in seconds. It only
  // changes with a deployment, and the catalog is updated separately
  // (state/catalog.ts). The default of 5 minutes would make the rail slow again
  // for everyone who comes back to an open tab.
  experimental: { staleTimes: { static: 3600 } },
  // Ad slots: the exported HTML reserves room only for creatives active at
  // build time, and demo creatives are bundled only with NEXT_PUBLIC_ADS_DEMO=1.
  env: {
    ADS_BUILT_AT: String(Date.now()),
    ADS_DEMO: process.env.NEXT_PUBLIC_ADS_DEMO === "1" ? "1" : "",
  },
});
