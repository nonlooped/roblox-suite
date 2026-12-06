/*
 * Page copy, kept apart from layout so it can be rewritten without touching
 * components. Functions receive live numbers from catalog.json and config,
 * so keep counts as parameters instead of typing them into sentences.
 *
 * Note: the home and /skills/ pages must render the literal string
 * "<count> skills" (checked by scripts/check-built-site.mjs).
 */

export const home = {
  meta: {
    title: "Roblox Suite",
    description: (skills: number) =>
      `${skills} skills that teach Claude Code, Codex, Cursor, and other AI agents current Roblox Luau: modern APIs, server authority, and safe DataStores, each tied to official Creator Docs.`,
  },
  hero: {
    headline: "Your agent learned Roblox from old forum posts.",
    specimen: {
      before: "humanoid:LoadAnimation(anim)",
      after: "animator:LoadAnimation(anim)",
      caption: "Deprecated call out, current API in. One of the fixes below.",
    },
    lede: (skills: number) =>
      `Roblox Suite is ${skills} skills that teach Claude Code, Codex, Cursor, and other coding agents the engine you ship on today: current APIs, server-authoritative remotes, and saves that survive two servers writing at once. Every claim links to the Creator Docs page it was checked against.`,
    installNote: "Runs in your project. The installer asks which agents to set up.",
  },
  ledger: {
    title: "Properties",
    installs: "Installs on skills.sh",
    stars: "GitHub stars",
    skills: "Skills",
    sources: "Official pages cited",
    references: "Reference files",
    scripts: "Example scripts",
    drift: "Creator Docs drift check",
    driftValue: "Weekly",
  },
  fixes: {
    title: (count: number) => `${count} mistakes your agent stops making`,
    lede: "Each pair is something agents write today, next to what the skill teaches instead. Follow the link to the official page and check it yourself.",
  },
  evaluation: {
    title: "Same model. Same prompts. Different answers.",
    lede: (tasks: number) =>
      `${tasks} Roblox tasks went to two identical Codex agents. Only one could read Roblox Suite.`,
    baseline: "Prompt only",
    withSuite: "With Roblox Suite",
    passed: "tasks passed",
    missed:
      "Without the suite, the agent missed server identity handling, explicit states for ambiguous writes, a single winner when servers race for a reserved server, and Open Cloud rate-limit reset handling.",
    caveat:
      "One model, one run, and regex checks as the first gate. The report has every prompt, output, and limitation.",
    link: "Read the evaluation report",
  },
  catalog: {
    title: (skills: number) => `${skills} skills, one for each part of your game`,
    lede: "Start with the roblox hub for anything broad. It routes your agent to the specialist that fits the task.",
    link: "Browse every skill with sources",
  },
  loop: {
    title: "How the guidance stays current",
    lede: "Roblox changes the engine every week. A guide that was right in June can be wrong by August, so checking is part of the product.",
    steps: [
      {
        title: "Roblox updates the Creator Docs",
        body: "Changes land in the public creator-docs repository on GitHub.",
      },
      {
        title: "A monitor checks every Monday",
        body: "A scheduled workflow scans the past week of commits for areas the skills cover: engine reference, data stores, monetization, physics, and more.",
      },
      {
        title: "A person reviews the claim",
        body: "The monitor opens a source-drift issue. It never rewrites guidance on its own.",
      },
      {
        title: "The verified date moves",
        body: "Only after the content is checked does a source get a new date. You see that date on every skill page.",
      },
    ],
    links: { workflow: "See the workflow", issues: "Open drift issues" },
  },
  install: {
    title: "Give your agent the current engine",
    lede: "One command installs every skill. Your agent loads only the ones a task needs.",
    worksWith: "Works with",
    more: "Single skills, updates, and troubleshooting",
  },
};

export const skillsPage = {
  meta: {
    title: "Skills",
    description: (skills: number, sources: number) =>
      `All ${skills} Roblox Suite skills with what each covers, ${sources} official sources with verification dates, reference files, and example scripts.`,
  },
  title: (skills: number) => `${skills} skills`,
  lede: "Every skill, what it covers, and how much evidence stands behind it. Open one for its sources, reference files, and example scripts.",
  filterLabel: "Filter skills",
  filterPlaceholder: "Try datastore, remote, or physics",
  empty: "No skills match that filter. Clear it to see them all.",
  riskTitle: "Review tiers",
};

export const skillPage = {
  install: "Install only this skill",
  covers: "What it covers",
  coversNote: "Numbers link to the official source behind each claim.",
  fixes: "Mistakes it corrects",
  prompts: "Try asking",
  sources: "Official sources",
  sourcesNote: "Checked against the live page on the date shown.",
  references: "Reference files",
  referencesNote: "Your agent opens these only when the task needs them.",
  scripts: "Example scripts",
  noScripts: "This skill ships guidance only, without example scripts.",
  properties: "Properties",
  report: "Report an inaccuracy",
  source: "Read SKILL.md on GitHub",
  previous: "Previous skill",
  next: "Next skill",
};

export const installPage = {
  meta: {
    title: "Install",
    description: "Install Roblox Suite into Claude Code, Codex, Cursor, GitHub Copilot, and other agents with one command, or add a single skill.",
  },
  title: "Install Roblox Suite",
  lede: "The skills CLI copies the skill files into your project, where your agent can read them. Nothing runs inside your game.",
  steps: [
    { title: "Run the installer in your project", body: "Use the folder that holds your Rojo project or scripts." },
    { title: "Pick your agents", body: "The installer lists the agents it found. Choose one or several." },
    {
      title: "Ask for something real",
      body: "Start with a broad task. The roblox hub skill routes your agent to the right specialist.",
    },
  ],
  single: {
    title: "Add a single skill",
    lede: "Pick a skill to get its install command.",
    label: "Skill",
  },
  manage: {
    title: "Keep it current",
    commands: [
      { command: "npx skills list", note: "See what is installed and where." },
      { command: "npx skills update", note: "Pull the latest guidance. Run this before reporting stale advice." },
      { command: "npx skills remove roblox-datastores", note: "Remove one skill." },
      { command: "npx skills remove --all", note: "Remove every installed skill after a confirmation prompt." },
    ],
  },
  trouble: {
    title: "If your agent cannot find the skills",
    items: [
      "Run `npx skills list` and check the install scope and agent target.",
      "Use `--agent` to target a specific agent and `--global` for a global install.",
      "Restart the agent so it reloads its skill files.",
    ],
  },
};

export const notFound = {
  title: "Nothing spawned here",
  lede: "This page is not in the place. It may have moved when the site was rebuilt.",
};
