// Tells Bing (and the other IndexNow engines) which pages a deploy changed.
// Google does not take part in IndexNow.
//
//   node scripts/indexnow.mjs <before-sha>   pages whose content changed since then
//   node scripts/indexnow.mjs --all          every page in the sitemap
//
// Runs after the deploy, on the built ./dist. The key is public by design: it
// only proves we control the host, by matching public/<key>.txt.
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";

const HOST = "zen.matanbrown.com";
const KEY = "4069b6017e14056fc9b059c2f3313fef";
const arg = process.argv[2] ?? "";

function everyPage() {
  const xml = readFileSync("dist/sitemap-0.xml", "utf8");
  return [...xml.matchAll(/<loc>(.*?)<\/loc>/g)].map((m) => m[1]);
}

function changedPages(before) {
  const diff = execFileSync(
    "git",
    ["diff", "--name-status", "--no-renames", before, "HEAD", "--", "src/content"],
    { encoding: "utf8" },
  );
  const urls = new Set();
  for (const line of diff.split("\n").filter(Boolean)) {
    const [status, file] = line.split("\t");
    const match = file.match(/^src\/content\/(.+)\.md$/);
    if (!match) continue;
    // Library entries have no page of their own, they all sit on /library/.
    const path = match[1].replace(/^((?:en\/)?library)\/.*$/, "$1");
    // A page that isn't in the build is a draft, unless it was just deleted.
    if (status !== "D" && !existsSync(`dist/${path}/index.html`)) continue;
    urls.add(`https://${HOST}/${path}/`);
  }
  return [...urls];
}

const isSha = /^[0-9a-f]{40}$/.test(arg) && !/^0+$/.test(arg);
const urlList = arg === "--all" ? everyPage() : isSha ? changedPages(arg) : [];

if (urlList.length === 0) {
  console.log("IndexNow: no pages to report.");
  process.exit(0);
}
console.log(`IndexNow: reporting ${urlList.length} page(s)\n${urlList.join("\n")}`);
if (process.env.DRY_RUN) process.exit(0);

const res = await fetch("https://api.indexnow.org/indexnow", {
  method: "POST",
  headers: { "Content-Type": "application/json; charset=utf-8" },
  body: JSON.stringify({ host: HOST, key: KEY, urlList }),
});
console.log(`IndexNow: HTTP ${res.status} ${await res.text()}`);
if (!res.ok) process.exit(1);
