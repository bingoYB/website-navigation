// Pure helpers for scripts/thank-submitter.mjs: which closed issues are accepted
// recommendations, which listing they refer to, and the reply. No network or
// file access here, so Jest can load this CommonJS module directly
// (tests/units/thankSubmitter.test.ts).
"use strict";

/** Marks our reply, so an issue that is closed twice is thanked once. */
const MARKER = "<!-- submission-thanks -->";
const SITE = "https://nav.imbingo.top";
const LABEL = "site-submission";
// Most people (and their agents) skip the issue form, so the label is missing.
const TITLE = /自荐|推荐|提交网站|(申请|求)收录/;
/** Hosts shared by unrelated projects: only the exact address counts there. */
const SHARED = new Set(["github.com", "gitee.com", "gitlab.com"]);

/** A recommendation by someone else that was closed as completed. */
function isAccepted(issue, owner) {
  return (
    issue.state === "closed" &&
    issue.state_reason === "completed" &&
    !issue.pull_request &&
    issue.user?.type === "User" &&
    // Submissions from the site are filed with the owner's token: replying there
    // would only notify the owner.
    issue.user.login.toLowerCase() !== owner.toLowerCase() &&
    ((issue.labels ?? []).some((label) => (label.name ?? label) === LABEL) ||
      TITLE.test(issue.title))
  );
}

/** Addresses in the issue text, in order, without the punctuation around them. */
function issueUrls(body) {
  return (String(body ?? "").match(/https?:\/\/[^\s<>()[\]"'`\\，。、；）】」]+/g) ?? []).filter(
    (url) => URL.canParse(url),
  );
}

function parts(value) {
  const url = new URL(value);
  const host = url.hostname.toLowerCase().replace(/^www\./, "");
  return { host, key: host + url.pathname.replace(/\/+$/, "") + url.search };
}

/**
 * The public listing the issue is about, or null. The exact address wins; then a
 * host with a single listing, because people often submit a deep or tagged link.
 */
function findListing(urls, tree) {
  const listings = tree
    .filter((category) => category.listed !== false)
    .flatMap((category) =>
      category.sub.flatMap((group) =>
        group.item
          .filter((site) => URL.canParse(site.url))
          .map((site) => ({ name: site.name, category, ...parts(site.url) })),
      ),
    );
  const wanted = urls.map(parts);
  for (const { key } of wanted) {
    const exact = listings.find((site) => site.key === key);
    if (exact) return exact;
  }
  for (const { host } of wanted) {
    if (SHARED.has(host)) continue;
    const sameHost = listings.filter((site) => site.host === host);
    if (new Set(sameHost.map((site) => site.key)).size === 1) return sameHost[0];
  }
  return null;
}

// A zero-width space keeps "@name" from notifying anyone.
const md = (text) =>
  String(text ?? "")
    .replace(/[|\\`*_[\]<>]/g, "\\$&")
    .replace(/@/g, "@\u200b");

/** Above this the count no longer shows that the project needs help. */
const FEW_STARS = 1000;

/** Where the site is listed, then a plain request for a star: it helps both sides. */
function thanksComment(listing, repo, stars) {
  const { category } = listing;
  const name = `「${md(listing.name)}」`;
  const count = stars < FEW_STARS ? `目前只有 ${stars} 个 Star，` : "";
  return [
    MARKER,
    `感谢推荐！${name}已经收录，可以在[仙人指路 · ${category.title}](${SITE}/nav/${category.id})找到。`,
    "",
    "**顺便求个 ⭐ Star**",
    "",
    `仙人指路是个人维护的开源项目，${count}知道它的人还不多。Star 越多，项目在 GitHub 上越容易被看到，来逛的人多了，${name}也能多一些曝光。`,
    "",
    `互惠互利的事，欢迎[到项目主页点一个 Star](https://github.com/${repo})。不点也没关系，收录不受影响。`,
    "",
  ].join("\n");
}

module.exports = { MARKER, isAccepted, issueUrls, findListing, thanksComment };
