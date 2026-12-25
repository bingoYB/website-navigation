// Reply to an accepted recommendation: thank the submitter, say where the site is
// listed, and ask for a star, naming the current count.
//
// Usage: node scripts/thank-submitter.mjs <issue number> [--dry-run]
// Env:   GITHUB_TOKEN       required to post (Issues: write); without it the run is a dry run
//        GITHUB_REPOSITORY  defaults to the repository in utils/config.ts
//
// Posts at most once per issue, and only when the site is in the live catalog, so
// add the site before closing the issue. Anything else is skipped with a notice.
import { readFileSync } from "node:fs";
import lib from "./thanks-lib.cjs";

const { MARKER, isAccepted, issueUrls, findListing, thanksComment } = lib;
const config = readFileSync(new URL("../utils/config.ts", import.meta.url), "utf8");
const fallback = (name) => config.match(new RegExp(name + `[^"]*"([^"]+)"`))?.[1];
const repo =
  process.env.GITHUB_REPOSITORY || new URL(fallback("repoUrl")).pathname.slice(1);
const token = process.env.GITHUB_TOKEN;
const dryRun = process.argv.includes("--dry-run") || !token;
const number = Number(process.argv[2]);

async function request(url, init) {
  const response = await fetch(url, { ...init, signal: AbortSignal.timeout(30000) });
  if (!response.ok)
    throw new Error(url + " → HTTP " + response.status + " " + (await response.text()));
  return response.json();
}

const github = (path, init) =>
  request(`https://api.github.com/repos/${repo}${path}`, {
    ...init,
    headers: {
      Accept: "application/vnd.github+json",
      "User-Agent": "website-navigation-thanks",
      ...(token ? { Authorization: "Bearer " + token } : {}),
    },
  });

const catalog = () =>
  request(fallback("NEXT_PUBLIC_SUPABASE_URL") + "/rest/v1/rpc/nav_tree", {
    method: "POST",
    headers: {
      apikey: fallback("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY"),
      "Content-Type": "application/json",
    },
    body: "{}",
  });

async function main() {
  if (!Number.isInteger(number) || number < 1) throw new Error("pass an issue number");
  const skip = (reason) => console.log(`::notice::Issue ${number} skipped: ${reason}.`);

  const thread = `/issues/${number}`;
  const issue = await github(thread);
  if (!isAccepted(issue, repo.split("/")[0])) return skip("not an accepted recommendation");
  const comments = await github(thread + "/comments?per_page=100");
  if (comments.some((comment) => comment.body?.includes(MARKER))) return skip("already thanked");
  const listing = findListing(issueUrls(issue.body), await catalog());
  if (!listing) return skip("its site is not in the catalog");

  const { stargazers_count: stars } = await github("");
  const body = thanksComment(listing, repo, stars);
  if (dryRun) return console.log("Dry run, nothing posted:\n\n" + body);
  const comment = await github(thread + "/comments", {
    method: "POST",
    body: JSON.stringify({ body }),
  });
  console.log("comment posted: " + comment.html_url);
}

await main();
