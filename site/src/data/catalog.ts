/*
 * Everything the site knows about skills comes from ../catalog.json and the
 * skill directories next to it. Nothing here hardcodes a slug or a count, so
 * skills and groups can be added or removed without touching the site.
 */
import { readdirSync, readFileSync, existsSync } from "node:fs";
import path from "node:path";
import catalog from "../../../catalog.json";
import { site } from "../config/site";

export interface Source {
  label: string;
  url: string;
  verified_at: string;
}

export interface Skill {
  slug: string;
  title: string;
  hub?: boolean;
  oneLiner: string;
  displayTitle: string;
  overview: string;
  covers: string[];
  cover_sources: number[][];
  sources: Source[];
  risk: string;
  created_at: string;
  last_changed_at: string;
  examples: { status: string; files: { path: string; status: string }[] };
}

export interface Group {
  id: string;
  title: string;
  description: string;
  skills: string[];
}

export interface Reference {
  file: string;
  readWhen: string;
  reviewed: string;
}

export interface SkillDetail extends Skill {
  /** Short display name without the "roblox-" prefix, e.g. "datastores". */
  short: string;
  group?: Group;
  references: Reference[];
  scripts: string[];
  lastVerified: string;
}

const repoRoot = path.resolve(process.cwd(), "..");

export const groups = (catalog.groups ?? []) as Group[];
const rawSkills = (catalog.skills ?? []) as Skill[];

function readReferences(slug: string): Reference[] {
  const dir = path.join(repoRoot, slug, "references");
  if (!existsSync(dir)) return [];
  return readdirSync(dir)
    .filter((file) => file.endsWith(".md"))
    .sort()
    .map((file) => {
      const text = readFileSync(path.join(dir, file), "utf8");
      return {
        file,
        readWhen: text.match(/^read_when:\s*"(.*)"\s*$/m)?.[1] ?? "",
        reviewed: text.match(/^last_reviewed:\s*(\d{4}-\d{2}-\d{2})\s*$/m)?.[1] ?? "",
      };
    });
}

function readScripts(slug: string): string[] {
  const dir = path.join(repoRoot, slug, "scripts");
  if (!existsSync(dir)) return [];
  return readdirSync(dir).filter((file) => !file.startsWith(".")).sort();
}

const shortName = (slug: string) => (slug === "roblox" ? "hub" : slug.replace(/^roblox-/, ""));

export const skills: SkillDetail[] = rawSkills.map((skill) => ({
  ...skill,
  short: shortName(skill.slug),
  group: groups.find((group) => group.skills.includes(skill.slug)),
  references: readReferences(skill.slug),
  scripts: readScripts(skill.slug),
  lastVerified: skill.sources.map((source) => source.verified_at).sort().at(-1) ?? skill.last_changed_at,
}));

export const skillCount = skills.length;
export const skillBySlug = new Map(skills.map((skill) => [skill.slug, skill]));

/** Groups in catalog order, followed by any skills no group claims. */
export const shelves: { id: string; title: string; description: string; skills: SkillDetail[] }[] = (() => {
  const result = groups
    .map((group) => ({
      id: group.id,
      title: group.title,
      description: group.description,
      skills: group.skills.map((slug) => skillBySlug.get(slug)).filter((s): s is SkillDetail => Boolean(s)),
    }))
    .filter((shelf) => shelf.skills.length > 0);
  const claimed = new Set(result.flatMap((shelf) => shelf.skills.map((s) => s.slug)));
  const loose = skills.filter((skill) => !claimed.has(skill.slug));
  if (loose.length) result.push({ id: "other", title: "Other", description: "Skills not yet filed under a group.", skills: loose });
  return result;
})();

export const totals = {
  skills: skills.length,
  groups: shelves.length,
  sources: new Set(skills.flatMap((skill) => skill.sources.map((source) => source.url))).size,
  citations: skills.reduce((sum, skill) => sum + skill.sources.length, 0),
  references: skills.reduce((sum, skill) => sum + skill.references.length, 0),
  scripts: skills.reduce((sum, skill) => sum + skill.scripts.length, 0),
  lastVerified: skills.map((skill) => skill.lastVerified).sort().at(-1) ?? "",
};

export const skillInstallCommand = (slug: string) => `${site.installCommand} --skill ${slug}`;
export const skillTreeUrl = (slug: string) => `${site.repoUrl}/tree/main/${slug}`;
export const skillFileUrl = (slug: string, file: string) => `${site.repoUrl}/blob/main/${slug}/${file}`;

export const riskInfo: Record<string, { label: string; note: string }> = {
  critical: {
    label: "Critical review",
    note: "Monetization, DataStores, networking, Open Cloud, and teleports. Requires a second human reviewer and 120-day freshness in CI.",
  },
  medium: {
    label: "Standard review",
    note: "Core APIs, physics, NPCs, testing, Rojo, and Studio MCP. Static checks and 180-day freshness enforced in CI.",
  },
  lower: {
    label: "Light review",
    note: "UI, animation, VFX, and audio patterns where issues surface visually and are cheap to adjust. 180-day freshness in CI.",
  },
};
export const riskOf = (risk: string) => riskInfo[risk] ?? { label: risk, note: "" };

export const exampleStatus: Record<string, string> = {
  none: "No example scripts",
  experimental: "Experimental — no automated coverage yet; adapt and test before production.",
  reviewed: "Reviewed — design checked with focused fixtures; verify in Studio before production.",
  tested: "Tested — backed by automated behavior and Studio integration checks.",
};

export const scriptStatusLabel: Record<string, string> = {
  experimental: "Experimental",
  reviewed: "Reviewed",
  tested: "Tested",
};

const dateFormat = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
export const formatDate = (iso: string) => (iso ? dateFormat.format(new Date(`${iso}T00:00:00Z`)) : "");

/** Escape text and turn `backticks` into <code>. */
export function inlineCode(text: string): string {
  const escaped = text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  return escaped.replace(/`([^`]+)`/g, "<code>$1</code>");
}

export const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
