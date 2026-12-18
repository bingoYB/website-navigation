import { readFileSync } from "node:fs";

const links = new Map();
for (const file of ["study", "life", "film", "tools", "often"]) {
  const groups = JSON.parse(
    readFileSync(new URL("../data/" + file + ".json", import.meta.url), "utf8"),
  );
  for (const group of groups) {
    for (const site of group.item) {
      const url = new URL(site.url);
      if (!["http:", "https:"].includes(url.protocol))
        throw new Error("Invalid link in " + file);
      const items = links.get(url.href) || [];
      items.push([file, group.title, site.name].join("/"));
      links.set(url.href, items);
    }
  }
}
for (const [url, items] of links) {
  if (items.length > 1) console.log("重复", url, items.join(" | "));
}
console.log("独立网址（含首页）", links.size);
if (process.argv.includes("--online")) {
  // Only run manually against reviewed content. Never follow redirects automatically.
  const pending = [...links.keys()];
  let count = 0;
  async function worker() {
    while (pending.length) {
      const url = pending.shift();
      try {
        const { status } = await fetch(url, {
          method: "HEAD",
          redirect: "manual",
          signal: AbortSignal.timeout(8000),
        });
        if (status >= 200 && status < 300) continue;
        console.log(
          status === 404 || status === 410 ? "疑似失效" : "待复核",
          status,
          url,
        );
      } catch (error) {
        console.log("未确认", error.cause?.code || error.name, url);
      }
      count++;
    }
  }
  await Promise.all(Array.from({ length: 4 }, worker));
  console.log("需要人工复核", count);
}
