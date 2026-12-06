/*
 * Site-wide settings and traction numbers.
 *
 * Numbers that come from outside the repo live here so they are easy to
 * update. GitHub stars are fetched at build time (see src/lib/stats.ts);
 * the value below is only the fallback when the build runs offline.
 */

export const site = {
  name: "Roblox Suite",
  origin: "https://roblox.nonlooped.xyz",
  repo: "nonlooped/roblox-suite",
  repoUrl: "https://github.com/nonlooped/roblox-suite",
  skillsShUrl: "https://www.skills.sh/nonlooped/roblox-suite/roblox",
  reportUrl: "https://github.com/nonlooped/roblox-suite/issues/new?template=inaccuracy.yml",
  creatorDocsUrl: "https://create.roblox.com/docs",
  installCommand: "npx skills add nonlooped/roblox-suite",
  googleSiteVerification: "d5maEtSw1GYOz8UJ1bQmUxojH-Pk34YWDovb2u_cR_Q",
} as const;

export const traction = {
  /** skills.sh has no public stats API; update this by hand from the skills.sh page. */
  installs: { value: 18000, display: "18,000+", asOf: "2026-12-06" },
  /** Fallback only. The build asks the GitHub API for the live count. */
  stars: { fallback: 42 },
};

/** The weekly Creator Docs drift check in .github/workflows/source-monitor.yml. */
export const driftMonitor = {
  schedule: "Every Monday, 09:17 UTC",
  workflowUrl: "https://github.com/nonlooped/roblox-suite/blob/main/.github/workflows/source-monitor.yml",
  issuesUrl: "https://github.com/nonlooped/roblox-suite/issues?q=label%3Asource-drift",
  upstreamUrl: "https://github.com/Roblox/creator-docs",
};

/** The paired evaluation in evals/reports. */
export const evaluation = {
  date: "2026-07-16",
  model: "gpt-5.6-sol via Codex",
  tasks: 10,
  baseline: 6,
  withSuite: 10,
  reportUrl: "https://github.com/nonlooped/roblox-suite/blob/main/evals/reports/2026-07-16-codex-gpt-5.6-sol.md",
};

/** Agents the skills CLI can install into. Text only; no third-party logos. */
export const agents = [
  "Claude Code",
  "Codex",
  "Cursor",
  "GitHub Copilot",
  "Gemini CLI",
  "Windsurf",
  "Cline",
  "OpenCode",
];
