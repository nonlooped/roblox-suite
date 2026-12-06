/*
 * Reads ../catalog.json at build time and joins it with the plain-language
 * copy. Nothing here hardcodes a skill, a group, or a count: add a skill to
 * the catalog and every page, list, and OG card picks it up.
 */
import catalog from "../../../catalog.json";
import { groupCopy, site, skillCopy, type GroupCopy, type SkillCopy } from "./copy";

export interface Source {
  label: string;
  url: string;
  verified_at: string;
}

export interface CatalogSkill {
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
  examples?: { status: string; files?: { path: string; status: string }[] };
}

interface CatalogGroup {
  id: string;
  title: string;
  description: string;
  skills: string[];
}

export interface Skill extends CatalogSkill {
  name: string;
  does: string;
  asks: string[];
  group: Group | undefined;
  /** 1-based position in reading order. */
  number: number;
}

export interface Group extends GroupCopy {
  id: string;
  slugs: string[];
}

export const repoUrl = "https://github.com/nonlooped/roblox-suite";
export const skillsShUrl = "https://www.skills.sh/nonlooped/roblox-suite/roblox";
export const installCommand = "npx skills add nonlooped/roblox-suite";
export const skillInstall = (slug: string) => `${installCommand} --skill ${slug}`;
export const skillSourceUrl = (slug: string) => `${repoUrl}/tree/main/${slug}`;
export const reportUrl = `${repoUrl}/issues/new?template=inaccuracy.yml`;

const rawSkills = catalog.skills as CatalogSkill[];
const rawGroups = catalog.groups as CatalogGroup[];

export const groups: Group[] = rawGroups.map((group) => {
  const copy = groupCopy[group.id];
  return {
    id: group.id,
    title: copy?.title ?? group.title,
    blurb: copy?.blurb ?? group.description,
    slugs: group.skills.filter((slug) => rawSkills.some((skill) => skill.slug === slug)),
  };
});

const groupOf = (slug: string) => groups.find((group) => group.slugs.includes(slug));

/** Catalog order, but grouped, with any ungrouped skill appended at the end. */
const orderedSlugs = [
  ...groups.flatMap((group) => group.slugs),
  ...rawSkills.map((skill) => skill.slug).filter((slug) => !groupOf(slug)),
];

const fallbackName = (skill: CatalogSkill) =>
  skill.slug
    .replace(/^roblox-?/, "")
    .replace(/-/g, " ")
    .replace(/^\w/, (c) => c.toUpperCase()) || "Roblox";

export const skills: Skill[] = orderedSlugs.map((slug, index) => {
  const skill = rawSkills.find((entry) => entry.slug === slug)!;
  const copy: Partial<SkillCopy> = skillCopy[slug] ?? {};
  return {
    ...skill,
    name: copy.name ?? fallbackName(skill),
    does: copy.does ?? skill.overview,
    asks: copy.asks ?? [],
    group: groupOf(slug),
    number: index + 1,
  };
});

export const skillCount = skills.length;

export const skillsIn = (group: Group) =>
  group.slugs.map((slug) => skills.find((skill) => skill.slug === slug)!).filter(Boolean);

/** Replaces {count}, {installs} and {where} in a copy string. */
export const fill = (text: string) =>
  text
    .replaceAll("{count}", String(skillCount))
    .replaceAll("{installs}", site.installs)
    .replaceAll("{where}", site.installsWhere);

/** Splits "Flip it *on.*" into parts so one word can glow. */
export const glowParts = (text: string) =>
  fill(text)
    .split(/(\*[^*]+\*)/)
    .filter(Boolean)
    .map((part) =>
      part.startsWith("*") ? { text: part.slice(1, -1), glow: true } : { text: part, glow: false },
    );

export const formatDate = (iso: string) =>
  new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });

/** GitHub stars, fetched once per build. Returns null offline so pages still render. */
let starsPromise: Promise<number | null> | undefined;
export const githubStars = () =>
  (starsPromise ??= (async () => {
    try {
      const response = await fetch("https://api.github.com/repos/nonlooped/roblox-suite", {
        headers: { Accept: "application/vnd.github+json", "User-Agent": "roblox-suite-site-build" },
        signal: AbortSignal.timeout(4000),
      });
      if (!response.ok) return null;
      const data = (await response.json()) as { stargazers_count?: number };
      return typeof data.stargazers_count === "number" ? data.stargazers_count : null;
    } catch {
      return null;
    }
  })());
