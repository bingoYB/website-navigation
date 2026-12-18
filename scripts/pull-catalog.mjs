// Refresh data/catalog.json from the Supabase catalog (public nav_tree RPC).
// Usage: node scripts/pull-catalog.mjs [--optional]
// --optional keeps the committed snapshot when the database is unreachable,
// so builds never depend on Supabase being awake.
import { readFileSync, writeFileSync } from "node:fs";

const optional = process.argv.includes("--optional");
const config = readFileSync(new URL("../utils/config.ts", import.meta.url), "utf8");
const fallback = (name) => config.match(new RegExp(name + `[^"]*"([^"]+)"`))?.[1];
const url = process.env.NEXT_PUBLIC_SUPABASE_URL || fallback("NEXT_PUBLIC_SUPABASE_URL");
const key =
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
  fallback("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY");
const target = new URL("../data/catalog.json", import.meta.url);

try {
  const response = await fetch(url + "/rest/v1/rpc/nav_tree", {
    method: "POST",
    headers: { apikey: key, "Content-Type": "application/json" },
    body: "{}",
    signal: AbortSignal.timeout(15000),
  });
  if (!response.ok) throw new Error("HTTP " + response.status);
  const tree = await response.json();
  const sites = tree.flatMap((c) => c.sub.flatMap((g) => g.item));
  if (!Array.isArray(tree) || !tree.length || !sites.length)
    throw new Error("empty catalog");
  const next = JSON.stringify(tree, null, 2) + "\n";
  let previous = "";
  try {
    previous = readFileSync(target, "utf8");
  } catch {}
  if (next === previous) {
    console.log("catalog unchanged (" + sites.length + " sites)");
  } else {
    writeFileSync(target, next);
    console.log("catalog updated (" + sites.length + " sites)");
  }
} catch (error) {
  const message = "catalog pull failed: " + (error.cause?.code || error.message);
  if (!optional) {
    console.error(message);
    process.exit(1);
  }
  console.warn(message + "; keeping committed snapshot");
}
