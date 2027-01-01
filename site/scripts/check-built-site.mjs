#!/usr/bin/env node
// After a build: the page is whole, says how many skills there are, and points at nothing that is missing.
import { existsSync } from "node:fs";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const site = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const dist = path.join(site, "dist");
const catalog = JSON.parse(await readFile(path.join(site, "..", "catalog.json"), "utf8"));
const page = await readFile(path.join(dist, "index.html"), "utf8");
const errors = [];
const need = (found, what) => found || errors.push(what);

need(page.includes(`${catalog.skills.length} free skills`), `the page does not say "${catalog.skills.length} free skills"`);
need(page.includes("npx skills add nonlooped/roblox-suite"), "the install command is missing");
need(/>\d+(\.\d)?[KM]\+</.test(page), "the number of installs is missing");
need(page.includes('name="google-site-verification"'), "the search verification tag is missing");
need((page.match(/<h1[\s>]/g) ?? []).length === 1, "the page needs exactly one h1");

// The page's own files, and the pictures in every srcset.
const own = new Set([...page.matchAll(/["' ,](\/(?!\/)[\w@./-]+\.\w+)/g)].map((m) => m[1]));
need(own.size > 0, "no files found in the page");
for (const file of own) need(existsSync(path.join(dist, file)), `${file} is missing`);
for (const file of ["robots.txt", "sitemap.xml", "og.png"]) need(existsSync(path.join(dist, file)), `${file} is missing`);

// Skills the page links to on GitHub.
const slugs = new Set(catalog.skills.map((s) => s.slug));
for (const [, slug] of page.matchAll(/blob\/main\/([\w-]+)\/SKILL\.md/g)) need(slugs.has(slug), `there is no skill called ${slug}`);

if (errors.length) {
  console.error(errors.map((e) => `- ${e}`).join("\n"));
  process.exit(1);
}
console.log(`Built site OK: ${own.size} files.`);
