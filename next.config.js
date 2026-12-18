const { PHASE_PRODUCTION_BUILD } = require("next/constants");

/** @returns {import('next').NextConfig} */
module.exports = (phase) => ({
  output: "export",
  // Keep dev and generated types out of the published directory.
  distDir: phase === PHASE_PRODUCTION_BUILD ? "docs" : ".next",
  basePath: process.env.NEXT_PUBLIC_BASE_PATH || "",
  images: { unoptimized: true },
});
