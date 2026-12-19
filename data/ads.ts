import config from "./ads.json";
import { parseAds, type CreativeInput } from "../utils/ads";

function demo(): CreativeInput[] {
  // ADS_DEMO is always defined by next.config.js from NEXT_PUBLIC_ADS_DEMO, so
  // builds without the demo flag drop this branch and the demo module.
  if (process.env.ADS_DEMO !== "1") return [];
  return require("./ads.demo").demoAds;
}

// Creatives from data/ads.json, validated when the site is built.
export const creatives = parseAds([...config, ...demo()]);
