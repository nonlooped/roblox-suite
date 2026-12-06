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
    title: "Roblox Suite — Current Roblox skills for AI coding agents",
    description: (skills: number) =>
      `${skills} source-verified Roblox skills for Claude Code, Codex, Cursor, and more. Current Luau APIs, server-authoritative remotes, and Creator Docs citations.`,
  },
  hero: {
    headline: "Your agent still writes old Roblox.",
    specimen: {
      before: "humanoid:LoadAnimation(anim)",
      after: "animator:LoadAnimation(anim)",
      caption: "Deprecated engine calls out. Source-verified Luau in.",
    },
    lede: (skills: number) =>
      `The open skill suite for AI coding agents building on Roblox. ${skills} skills covering current Luau APIs, server-authoritative remotes, and UpdateAsync saves—every claim cited to official Creator Docs.`,
    installNote: "Adds local Markdown skills for Claude Code, Codex, Cursor, and more. Nothing ships inside your game.",
  },
  ledger: {
    title: "Properties",
    installs: "Installs on skills.sh",
    stars: "GitHub stars",
    skills: "Skills",
    sources: "Official docs cited",
    references: "Reference files",
    scripts: "Example scripts",
    drift: "Docs drift check",
    driftValue: "Weekly",
  },
  fixes: {
    title: (count: number) => `${count} Luau mistakes your agent stops writing`,
    lede: "Unprompted agent output on top. The pattern Roblox Suite teaches underneath. Every fix links straight to the official docs page that backs it.",
  },
  evaluation: {
    title: "Same model. Same prompts. Different answers.",
    lede: (tasks: number) =>
      `We gave ${tasks} Roblox engineering tasks to two identical Codex agents—same model, same tools. Only one had Roblox Suite loaded.`,
    baseline: "Prompt only",
    withSuite: "With Roblox Suite",
    passed: "tasks passed",
    missed:
      "On its own, the baseline missed server identity handling, explicit ambiguous-write states, canonical reserved-server winner selection, and Open Cloud reset/last-response handling. With Roblox Suite, the agent passed every deterministic pattern gate.",
    caveat: (model: string) =>
      `Scoped honestly: one model (${model}), one run, and deterministic regex checks as a first gate—not a proof of runtime correctness. Every prompt, raw output, and limitation is committed in the repo.`,
    link: "Read the full evaluation report",
  },
  catalog: {
    title: (skills: number) => `${skills} skills across the Roblox stack`,
    lede: "Install everything once and let the roblox hub route each task. Your agent loads only the specialist and reference files it needs—keeping context lean.",
    link: "Browse all skills and sources",
  },
  loop: {
    title: "Built to track a moving engine",
    lede: "Roblox ships engine and policy changes every week. Most prompt packs go stale the day they publish—Roblox Suite monitors upstream Creator Docs and enforces review dates in CI.",
    steps: [
      {
        title: "Upstream docs change",
        body: "Roblox merges engine, API, and policy updates into the public creator-docs repository on GitHub.",
      },
      {
        title: "Weekly drift scan runs",
        body: (schedule: string) =>
          `A GitHub Action scans the past week of commits across every area our skills cover—engine APIs, DataStores, monetization, physics, and Studio tooling (${schedule}).`,
      },
      {
        title: "Maintainers verify the diff",
        body: "Changes open a labeled source-drift issue for human review. Automation flags drift; it never rewrites guidance unreviewed.",
      },
      {
        title: "Verification dates update",
        body: "A source's verified date moves only after the affected claims are checked against the live page. Every skill page prints that date.",
      },
    ],
    links: { workflow: "Inspect the monitor workflow", issues: "View open drift issues" },
  },
  install: {
    title: "Point your agent at current Roblox",
    lede: "One command installs the full suite. Your agent pulls in only the skill and references a task calls for.",
    worksWith: "Works with",
    more: "Install a single skill, update, or troubleshoot",
  },
};

export const fixRow = {
  beforeLabel: "Agent alone",
  afterLabel: "With Roblox Suite",
};

export const skillsPage = {
  meta: {
    title: "Skills",
    description: (skills: number, sources: number) =>
      `Browse all ${skills} Roblox Suite skills, backed by ${sources} official Roblox and Rojo docs with verification dates, reference guides, and Luau examples.`,
  },
  title: (skills: number) => `${skills} skills`,
  lede: "Every skill in the suite, mapped like Studio Explorer. Filter by system or open any skill to inspect its cited sources, reference files, and Luau examples.",
  filterLabel: "Filter skills",
  filterPlaceholder: "Search datastore, remote, physics, rojo...",
  empty: "No skills match that query. Clear the filter to view the full catalog.",
  riskTitle: "Review tiers",
};

export const skillPage = {
  install: "Install just this skill",
  covers: "What this skill teaches",
  coversNote: "Every claim cites the official docs checked to write it.",
  fixes: "Before and after in Luau",
  prompts: "Try asking your agent",
  sources: "Official sources",
  sourcesNote: "Each page was checked against this skill on the date shown.",
  references: "Reference files",
  referencesNote: "Loaded on demand so your agent only spends context on what the task needs.",
  scripts: "Example scripts",
  noScripts: "Guidance-only skill — no standalone Luau scripts included.",
  properties: "Properties",
  propertyLabels: {
    group: "Group",
    reviewTier: "Review tier",
    sources: "Official sources",
    references: "Reference files",
    scripts: "Example scripts",
    verified: "Sources verified",
    updated: "Last updated",
    added: "Added",
  },
  report: "Report outdated or wrong guidance",
  source: "View SKILL.md on GitHub",
  previous: "Previous",
  next: "Next",
};

export const installPage = {
  meta: {
    title: "Install",
    description: "Install Roblox Suite into Claude Code, Codex, Cursor, GitHub Copilot, and more in one command. Includes single-skill installs, updates, and troubleshooting.",
  },
  title: "Install Roblox Suite",
  lede: "One CLI command drops Markdown skill files into your workspace so your coding agent can read them on demand. Zero runtime code—nothing ships inside your game.",
  steps: [
    {
      title: "Run the installer at your repo root",
      body: "Run this inside your Rojo project or script repository. The CLI pulls the latest skills straight from GitHub.",
    },
    {
      title: "Select the agents you use",
      body: "The skills CLI detects installed agents automatically—pick one or install across every client your team runs.",
    },
    {
      title: "Prompt like you normally do",
      body: "Describe a Roblox feature or bug. The roblox hub skill routes your agent to the right specialist and reference files automatically.",
    },
  ],
  single: {
    title: "Install a single skill",
    lede: "Only working on one system? Pick a specialist to copy its command.",
    label: "Skill",
  },
  manage: {
    title: "Update or remove",
    commands: [
      { command: "npx skills list", note: "Show installed skills, scopes, and target agents." },
      { command: "npx skills update", note: "Pull the latest verified guidance. Run this before filing a drift report." },
      { command: "npx skills remove roblox-datastores", note: "Uninstall a single skill from your project." },
      { command: "npx skills remove --all", note: "Remove every installed skill after a confirmation prompt." },
    ],
  },
  trouble: {
    title: "Agent not picking up the skills?",
    items: [
      "Run `npx skills list` to verify the install scope and target agent directory.",
      "Pass `--agent <name>` to target a specific client, or `--global` to make the suite available in every repo.",
      "Start a fresh agent session so it indexes the newly installed skill files.",
    ],
  },
};

export const notFound = {
  metaTitle: "Page not found",
  title: "Nothing spawned here",
  lede: "This URL isn't in the DataModel. It may have moved or never existed.",
  homeAction: "Back to home",
  skillsAction: "Browse all skills",
};
