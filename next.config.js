const { PHASE_PRODUCTION_BUILD } = require("next/constants");

/** @returns {import('next').NextConfig} */
module.exports = (phase) => ({
  output: "export",
  // Keep dev and generated types out of the published directory.
  distDir: phase === PHASE_PRODUCTION_BUILD ? "docs" : ".next",
  basePath: process.env.NEXT_PUBLIC_BASE_PATH || "",
  images: { unoptimized: true },
  // Ad slots: the exported HTML reserves room only for creatives active at
  // build time, and demo creatives are bundled only with NEXT_PUBLIC_ADS_DEMO=1.
  env: {
    ADS_BUILT_AT: String(Date.now()),
    ADS_DEMO: process.env.NEXT_PUBLIC_ADS_DEMO === "1" ? "1" : "",
  },
});
