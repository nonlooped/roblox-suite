// What is true about Roblox Suite. suite.json is made by scripts/content.mjs;
// do not edit it by hand.
import data from "./suite.json";

export type Source = { label: string; url: string; checkedAt: string };

export type Reference = {
  file: string;
  title: string;
  /** When an agent should open this file. */
  readWhen: string;
  reviewedAt: string;
  lines: number;
};

export type Module = {
  name: string;
  file: string;
  lines: number;
  strict: boolean;
  testCases: number;
};

export type Skill = {
  slug: string;
  group: string;
  hub: boolean;
  /** A few words. */
  summary: string;
  title: string;
  /** One or two sentences. */
  overview: string;
  /** What the agent reads to decide whether to open the skill. */
  description: string;
  /** `backticks` mark code. See textParts. */
  covers: { text: string; sources: string[] }[];
  sources: Source[];
  references: Reference[];
  modules: Module[];
  /** The maintainer's own rating of how much harm a mistake here does. */
  risk: "lower" | "medium" | "critical";
  changedAt: string;
  reviewedAt: string;
};

export type Group = { id: string; title: string; description: string; skills: string[] };

export type DiffLine = { kind: "same" | "removed" | "added"; text: string };

export type Example = {
  id: string;
  title: string;
  mistake: string;
  fix: string;
  skill: string;
  /** Where such code would live in a game. */
  file: string;
  sources: Source[];
  /** "corrected": the README's version is wrong or incomplete, this one is not. */
  readme: "same" | "corrected";
  before: string;
  after: string;
  diff: DiffLine[];
};

export type Suite = {
  license: string;
  counts: {
    skills: number;
    groups: number;
    references: number;
    modules: number;
    testCases: number;
    /** Different source pages cited. */
    sources: number;
  };
  groups: Group[];
  skills: Skill[];
  examples: Example[];
};

export const suite = data as Suite;

export const skill = (slug: string): Skill => {
  const found = suite.skills.find((s) => s.slug === slug);
  if (!found) throw new Error(`No skill called ${slug}`);
  return found;
};

/** Splits "Use `Wire` here" into plain and code parts. */
export const textParts = (text: string): { code: boolean; text: string }[] =>
  text
    .split("`")
    .map((part, i) => ({ code: i % 2 === 1, text: part }))
    .filter((part) => part.text);

export const links = {
  repo: "https://github.com/nonlooped/roblox-suite",
  report: "https://github.com/nonlooped/roblox-suite/issues/new?template=inaccuracy.yml",
  skillsPage: "https://www.skills.sh/nonlooped/roblox-suite",
  cliDocs: "https://github.com/vercel-labs/skills/blob/main/docs/commands.md",
  /** A skill or reference file on GitHub. */
  file: (path: string) => `https://github.com/nonlooped/roblox-suite/blob/main/${path}`,
};

/** Tried with skills CLI 1.13.1 on 2027-01-02. */
export const install = {
  nodeAtLeast: "22.20",
  all: "npx skills add nonlooped/roblox-suite",
  one: (slug: string) => `npx skills add nonlooped/roblox-suite --skill ${slug}`,
  withoutQuestions: (agent: string) =>
    `npx skills add nonlooped/roblox-suite -y --skill '*' -a ${agent}`,
  list: "npx skills list",
  update: "npx skills update",
  remove: (slug: string) => `npx skills remove ${slug}`,
  /** What happens after the first command, in order. */
  steps: [
    "Pick the skills. None are picked to begin with; ctrl+a picks all.",
    "Pick your coding agent, then confirm.",
    "Start a new session with your agent.",
    "Ask for what you want, as usual.",
  ],
  prompts: [
    "Audit my shop remotes for client-trust exploits",
    "Save player coins without overwriting concurrent writes",
  ],
  agents: ["Claude Code", "Cursor", "Codex", "GitHub Copilot", "Windsurf", "Gemini CLI", "Cline", "OpenCode"],
};

export const disclaimer = "Not affiliated with Roblox Corporation.";
