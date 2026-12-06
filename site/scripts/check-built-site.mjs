#!/usr/bin/env node
/**
 * Post-build smoke test against dist/. Mirrors what the deploy workflow
 * checks against the live site, so failures surface locally and in PRs
 * instead of after a production deploy.
 */
import { readFile, access } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const siteRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const repoRoot = path.resolve(siteRoot, "..");
const dist = path.join(siteRoot, "dist");

const SITE_ORIGIN = "https://roblox.nonlooped.xyz";
const SITEMAP_BASE = `${SITE_ORIGIN}/`;

const errors = [];
const fail = (message) => errors.push(message);

const catalog = JSON.parse(
  await readFile(path.join(repoRoot, "catalog.json"), "utf8"),
);
const count = catalog.skills.length;

// dist/ is the static host root (Vercel serves it at the site origin).
const root = dist;

async function page(...segments) {
  const file = path.join(root, ...segments, "index.html");
  try {
    return await readFile(file, "utf8");
  } catch {
    fail(`missing page: ${path.relative(dist, file)}`);
    return null;
  }
}

const home = await page();
const skillsIndex = await page("skills");
const installPage = await page("install");

if (home && !/<meta name="google-site-verification" content="[^"]+">/.test(home)) {
  fail("home page is missing Google Search Console verification metadata");
}

// The deploy workflow greps both pages for "<count> skills" — enforce it here.
for (const [name, html] of [
  ["home", home],
  ["skills index", skillsIndex],
]) {
  if (html && !html.includes(`${count} skills`)) {
    fail(`${name} page does not render the string "${count} skills"`);
  }
}

for (const skill of catalog.skills) {
  const html = await page("skills", skill.slug);
  if (!html) continue;

  if (!html.includes(skill.slug)) {
    fail(`skills/${skill.slug}/ does not mention its own slug`);
  }
  if (!/<h1[^>]*>[^<]+<\/h1>/.test(html)) {
    fail(`skills/${skill.slug}/ has no page heading`);
  }
  for (const [coverIndex, sourceIndexes] of skill.cover_sources.entries()) {
    for (const sourceIndex of sourceIndexes) {
      if (!html.includes(`data-claim-citation="${coverIndex + 1}:${sourceIndex}"`)) {
        fail(`skills/${skill.slug}/ is missing citation ${sourceIndex} for covers[${coverIndex}]`);
      }
    }
  }
  // Each detail page must actually surface its sources.
  for (const source of skill.sources) {
    if (!html.includes(source.url)) {
      fail(`skills/${skill.slug}/ is missing source URL ${source.url}`);
    }
  }
}

const headingPages = [
  ["home", home],
  ["skills index", skillsIndex],
  ["install", installPage],
];
for (const skill of catalog.skills) {
  headingPages.push([`skills/${skill.slug}`, await page("skills", skill.slug)]);
}

for (const [name, html] of headingPages) {
  if (!html) continue;
  const levels = [...html.matchAll(/<h([1-6])\b/g)].map((match) => Number(match[1]));
  for (let index = 1; index < levels.length; index++) {
    if (levels[index] > levels[index - 1] + 1) {
      fail(`${name} page skips from h${levels[index - 1]} to h${levels[index]}`);
    }
  }
}

for (const asset of ["404.html", "favicon.svg", "robots.txt", "og.png"]) {
  try {
    await access(path.join(root, asset));
  } catch {
    try {
      await access(path.join(dist, asset));
    } catch {
      fail(`missing asset: ${asset}`);
    }
  }
}

// Social cards: one site card plus one per skill, all real PNGs.
const PNG_SIGNATURE = "89504e470d0a1a0a";
for (const card of ["og.png", ...catalog.skills.map((skill) => `og/${skill.slug}.png`)]) {
  try {
    const bytes = await readFile(path.join(root, card));
    if (bytes.subarray(0, 8).toString("hex") !== PNG_SIGNATURE) fail(`${card} is not a PNG`);
  } catch {
    fail(`missing social card: ${card}`);
  }
}
for (const skill of catalog.skills) {
  const html = await page("skills", skill.slug);
  if (html && !html.includes(`/og/${skill.slug}.png`)) {
    fail(`skills/${skill.slug}/ does not point og:image at its own card`);
  }
}

let sitemapContent = null;
try {
  sitemapContent = await readFile(path.join(root, "sitemap.xml"), "utf8");
} catch {
  fail("missing sitemap: sitemap.xml");
}

if (sitemapContent && !/<urlset\b/.test(sitemapContent)) {
  fail("sitemap.xml is not a URL sitemap");
}

for (const leftover of ["sitemap-index.xml", "sitemap-0.xml"]) {
  try {
    await access(path.join(root, leftover));
    fail(`legacy sitemap file still present: ${leftover}`);
  } catch {
    // expected: flatten-sitemap.mjs removes chunked sitemaps
  }
}

const expectedSitemapUrls = [
  SITEMAP_BASE,
  `${SITEMAP_BASE}skills/`,
  `${SITEMAP_BASE}install/`,
  ...catalog.skills.map((skill) => `${SITEMAP_BASE}skills/${skill.slug}/`),
];

// The standalone source list was folded into each skill page; a stale route
// left in the sitemap would advertise a URL that now only redirects.
if (sitemapContent && /<loc>[^<]*\/evidence\/?<\/loc>/.test(sitemapContent)) {
  fail("sitemap still lists the removed /evidence/ page");
}

for (const url of expectedSitemapUrls) {
  if (sitemapContent && !sitemapContent.includes(`<loc>${url}</loc>`)) {
    fail(`sitemap is missing canonical URL: ${url}`);
  }
}

if (sitemapContent && /<loc>[^<]*\/404\/?<\/loc>/.test(sitemapContent)) {
  fail("sitemap includes the generated 404 page");
}

try {
  const robots = await readFile(path.join(root, "robots.txt"), "utf8");
  if (!robots.includes(`Sitemap: ${SITE_ORIGIN}/sitemap.xml`)) {
    fail("robots.txt does not point at the canonical sitemap.xml");
  }
} catch {
  fail("missing robots.txt");
}

if (errors.length > 0) {
  console.error(`Built-site check failed with ${errors.length} problem(s):\n`);
  for (const error of errors) console.error(`  - ${error}`);
  process.exit(1);
}

console.log(`Built site OK: ${count} skill pages, sitemap, index, and assets present.`);
