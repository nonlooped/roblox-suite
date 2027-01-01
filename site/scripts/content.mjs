#!/usr/bin/env node
// Reads the skills of this repository and writes src/content/suite.json.
//   node scripts/content.mjs
//   node scripts/content.mjs --check   only says whether it is up to date
// Only catalog.json, LICENSE and the skill folders are read. The examples come
// from src/content/examples/, and are checked against the skills on the way.
import { existsSync } from "node:fs";
import { readFile, readdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const suite = path.resolve(here, "../..");
const content = path.resolve(here, "../src/content");

const read = (...parts) => readFile(path.join(suite, ...parts), "utf8");
const list = async (dir, end) =>
  existsSync(path.join(suite, dir))
    ? (await readdir(path.join(suite, dir))).filter((f) => f.endsWith(end)).sort()
    : [];
const front = (text, key) => {
  const head = text.match(/^---\r?\n([\s\S]*?)\r?\n---/)?.[1] ?? "";
  const raw = head.match(new RegExp(`^${key}: (.+)$`, "m"))?.[1]?.trim();
  if (!raw) throw new Error(`missing ${key} in frontmatter: ${text.slice(0, 80)}`);
  return raw.startsWith('"') ? JSON.parse(raw) : raw;
};
const lines = (text) => text.replace(/\n$/, "").split("\n").length;

const catalog = JSON.parse(await read("catalog.json"));

const folders = (await readdir(suite, { withFileTypes: true }))
  .filter((d) => d.isDirectory() && existsSync(path.join(suite, d.name, "SKILL.md")))
  .map((d) => d.name)
  .sort();
const named = catalog.skills.map((s) => s.slug).sort();
const grouped = catalog.groups.flatMap((g) => g.skills).sort();
if (`${folders}` !== `${named}` || `${named}` !== `${grouped}`)
  throw new Error("skill folders, catalog skills and catalog groups do not match");

const skills = [];
for (const slug of catalog.groups.flatMap((g) => g.skills)) {
  const entry = catalog.skills.find((s) => s.slug === slug);
  const doc = await read(slug, "SKILL.md");

  const references = [];
  for (const file of await list(`${slug}/references`, ".md")) {
    const text = await read(slug, "references", file);
    references.push({
      file: `${slug}/references/${file}`,
      title: text.match(/^# (.+)$/m)?.[1].trim() ?? file,
      readWhen: front(text, "read_when"),
      reviewedAt: front(text, "last_reviewed"),
      lines: lines(text),
    });
  }

  const modules = [];
  for (const file of await list(`${slug}/scripts`, ".luau")) {
    const name = file.replace(/\.luau$/, "");
    const code = await read(slug, "scripts", file);
    const spec = await read(slug, "tests", `${name}.spec.luau`);
    modules.push({
      name,
      file: `${slug}/scripts/${file}`,
      lines: lines(code),
      strict: code.startsWith("--!strict"),
      testCases: spec.match(/^case\(/gm)?.length ?? 0,
    });
  }

  const sources = entry.sources.map((s) => ({ label: s.label, url: s.url, checkedAt: s.verified_at }));
  skills.push({
    slug,
    group: catalog.groups.find((g) => g.skills.includes(slug)).id,
    hub: entry.hub === true,
    summary: entry.oneLiner,
    title: entry.displayTitle,
    overview: entry.overview,
    description: front(doc, "description"),
    covers: entry.covers.map((text, i) => ({
      text,
      // catalog.json counts sources from 1.
      sources: entry.cover_sources[i].map((n) => sources[n - 1].url),
    })),
    sources,
    references,
    modules,
    risk: entry.risk,
    changedAt: entry.last_changed_at,
    reviewedAt: front(doc, "last_reviewed"),
  });
}

const examples = [];
for (const meta of JSON.parse(await readFile(path.join(content, "examples/examples.json"), "utf8"))) {
  const { proof, ...example } = meta;
  const skill = skills.find((s) => s.slug === example.skill);
  if (!skill) throw new Error(`${example.id}: no skill called ${example.skill}`);
  let text = await read(skill.slug, "SKILL.md");
  for (const ref of skill.references) text += await read(ref.file);
  for (const word of proof)
    if (!text.includes(word)) throw new Error(`${example.id}: ${skill.slug} no longer mentions ${word}`);
  const code = async (side) =>
    (await readFile(path.join(content, `examples/${example.id}.${side}.luau`), "utf8"))
      .replace(/\n$/, "")
      .replaceAll("\t", "    ");
  const before = await code("before");
  const after = await code("after");
  examples.push({ ...example, before, after, diff: diff(before.split("\n"), after.split("\n")) });
}

// Line by line, longest common subsequence.
function diff(a, b) {
  const n = Array.from({ length: a.length + 1 }, () => Array(b.length + 1).fill(0));
  for (let i = a.length - 1; i >= 0; i--)
    for (let j = b.length - 1; j >= 0; j--)
      n[i][j] = a[i] === b[j] ? n[i + 1][j + 1] + 1 : Math.max(n[i + 1][j], n[i][j + 1]);
  const out = [];
  let i = 0;
  let j = 0;
  while (i < a.length || j < b.length) {
    if (i < a.length && j < b.length && a[i] === b[j]) {
      out.push({ kind: "same", text: a[i++] });
      j++;
    } else if (i < a.length && (j === b.length || n[i + 1][j] >= n[i][j + 1]))
      out.push({ kind: "removed", text: a[i++] });
    else out.push({ kind: "added", text: b[j++] });
  }
  return out;
}

const total = (f) => skills.reduce((sum, s) => sum + f(s), 0);

const data = {
  license: (await read("LICENSE")).split("\n")[0].trim(),
  counts: {
    skills: skills.length,
    groups: catalog.groups.length,
    references: total((s) => s.references.length),
    modules: total((s) => s.modules.length),
    testCases: total((s) => s.modules.reduce((n, m) => n + m.testCases, 0)),
    sources: new Set(skills.flatMap((s) => s.sources.map((x) => x.url))).size,
  },
  groups: catalog.groups.map(({ id, title, description, skills }) => ({ id, title, description, skills })),
  skills,
  examples,
};

const file = path.join(content, "suite.json");
const text = `${JSON.stringify(data, null, 2)}\n`;
if (process.argv.includes("--check")) {
  if ((await readFile(file, "utf8").catch(() => "")) !== text) {
    console.error("src/content/suite.json is out of date. Run: node scripts/content.mjs");
    process.exit(1);
  }
} else await writeFile(file, text);
console.log("Site content OK:", data.counts, `${examples.length} examples`);
