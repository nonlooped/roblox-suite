/*
 * The plain-language layer over catalog.json. The catalog names things the way
 * the skill files do; this file names them the way a builder would ask for them.
 * Every catalog skill and group needs an entry here (validate-content checks it).
 */

export interface SkillCopy {
  /** What a builder would call this area of their game. */
  name: string;
  /** What the skill helps the assistant do, in one short line. */
  does: string;
  /** Three things a builder might type to their assistant. */
  asks: [string, string, string];
}

export const groupCopy: Record<string, { title: string; description: string }> = {
  "core": { title: "Core", description: "Architecture, Luau, and server authority." },
  "gameplay": { title: "Gameplay", description: "Physics, NPCs, and cross-place teleports." },
  "presentation": { title: "Presentation", description: "UI, animation, VFX, and audio." },
  "systems": { title: "Systems", description: "DataStores, monetization, and Open Cloud." },
  "quality": { title: "Quality", description: "Testing, profiling, and full security or leak audits." },
  "agent-workflows": { title: "Tooling", description: "Rojo sync and Roblox Studio MCP." },
};

export const skillCopy: Record<string, SkillCopy> = {
  "roblox": {
    name: "Architecture",
    does: "Plan server authority and route multi-system tasks",
    asks: [
      "Architect a round-based game with strict server authority",
      "Split this shop system cleanly between server and client",
      "Design a daily reward system with DataStores and UI",
    ],
  },
  "roblox-core": {
    name: "Luau & core",
    does: "RunContext, Input Action System, ConfigService, and Luau types",
    asks: [
      "Set up Input Action System bindings for sprint and dodge",
      "Read live feature flags on the server with ConfigService",
      "Pick the right RunContext and container for this script",
    ],
  },
  "roblox-networking": {
    name: "Networking",
    does: "Remote validation, rate limiting, UnreliableRemoteEvent, and Server Authority",
    asks: [
      "Fix my shop remote so the server validates prices, types, and NaN",
      "Bind competitive movement with Server Authority and BindToSimulation",
      "Add per-player rate limiting to my combat remote",
    ],
  },
  "roblox-physics": {
    name: "Physics",
    does: "Constraints, ControllerManager, shapecasts, and network ownership",
    asks: [
      "Build a custom physics character with ControllerManager",
      "Sweep a melee hitbox with WorldRoot:Blockcast",
      "Replace BodyVelocity with LinearVelocity and safe ownership",
    ],
  },
  "roblox-npcs": {
    name: "NPCs",
    does: "PathfindingService navigation, modifiers, and scalable patrol or chase AI",
    asks: [
      "Make an NPC chase the nearest player and recover from blocked paths",
      "Build a throttled patrol loop that scales past 30 guards",
      "Fix NPCs stalling on doors with PathfindingModifier",
    ],
  },
  "roblox-teleport": {
    name: "Teleporting",
    does: "TeleportAsync, GUID reserved servers, retries, and DataStore handoffs",
    asks: [
      "Send a lobby party into a GUID-based reserved match server",
      "Add bounded retries for TeleportInitFailed errors",
      "Save player data and load it uncached across places",
    ],
  },
  "roblox-user-interfaces": {
    name: "UI & HUDs",
    does: "StyleSheet themes, StyleQuery breakpoints, SurfaceGui input, and 2D effects",
    asks: [
      "Build a responsive theme with StyleSheet and StyleQuery",
      "Wire an interactive SurfaceGui button under PlayerGui",
      "Add 2D reward particles without tanking mobile FPS",
    ],
  },
  "roblox-animation": {
    name: "Animation",
    does: "Animator tracks, keyframe markers, IKControl, and TweenService",
    asks: [
      "Play a sword swing on Animator and fire hit checks from a keyframe marker",
      "Set up IKControl with joint constraints for a two-handed grip",
      "Fade a menu panel cleanly with CanvasGroup and TweenService",
    ],
  },
  "roblox-vfx": {
    name: "VFX",
    does: "Client-side bursts, flipbooks, beams, trails, and mobile overdraw budgets",
    asks: [
      "Emit a client-side spark burst and clean it up after Lifetime.Max",
      "Attach a blade Trail that activates only during swing markers",
      "Keep Highlights under the 255 cap and trim particle overdraw",
    ],
  },
  "roblox-audio": {
    name: "Audio",
    does: "Modular audio graphs, 3D attenuation, mixer buses, and Sound migration",
    asks: [
      "Route 3D footsteps through AudioEmitter with custom attenuation",
      "Mix music and SFX buses through separate AudioFaders",
      "Migrate legacy Sound objects to AudioPlayer and Wire",
    ],
  },
  "roblox-datastores": {
    name: "DataStores",
    does: "UpdateAsync saves, uncached retries, MemoryStore partitioning, and recovery",
    asks: [
      "Save player coins with UpdateAsync and uncached error checks",
      "Choose MemoryStore HashMap vs SortedMap for a server browser",
      "Revert a player profile to an earlier hourly version",
    ],
  },
  "roblox-gamepasses": {
    name: "Monetization",
    does: "Paid vs trial pass checks, idempotent ProcessReceipt, and subscriptions",
    asks: [
      "Keep free-trial players out of permanent game pass bonuses",
      "Write an idempotent ProcessReceipt handler for coin packs",
      "Check subscription status on the server and gate with PolicyService",
    ],
  },
  "roblox-open-cloud": {
    name: "Open Cloud",
    does: "REST automation, Secrets Store, OAuth 2.0, and webhook handling",
    asks: [
      "Read a player's DataStore entry from my external backend",
      "Call Open Cloud from a game server with HttpService:GetSecret",
      "Handle Transaction Refunded webhooks for developer products",
    ],
  },
  "roblox-testing": {
    name: "Testing",
    does: "TestService checks, MicroProfiler, Scene Analysis, and lag simulation",
    asks: [
      "Profile a server frame spike with MicroProfiler and Script Profiler",
      "Write Studio TestService checks for my inventory module",
      "Track down unparented instance leaks with Scene Analysis",
    ],
  },
  "roblox-audit": {
    name: "Code audit",
    does: "End-to-end security, dupe, data-loss, leak, and deprecated API audits",
    asks: [
      "Audit my Rojo repo for remote exploits and free-model backdoors",
      "Check ProcessReceipt and DataStore code for item dupe bugs",
      "Scan my live Studio place over MCP for leaks and bad APIs",
    ],
  },
  "roblox-rojo": {
    name: "Rojo",
    does: "Rojo 7 project files, live sync, luau-lsp sourcemaps, and syncback",
    asks: [
      "Create a Rojo 7 default.project.json for my game",
      "Export changes from a Studio place back to disk with rojo syncback",
      "Generate a sourcemap.json for luau-lsp analysis in CI",
    ],
  },
  "roblox-mcp": {
    name: "Studio MCP",
    does: "Open places, inspect instances, edit scripts, and playtest via MCP",
    asks: [
      "Connect Claude Code or Cursor to Roblox Studio MCP",
      "Open my test place, run a playtest, and capture console errors",
      "Combine Script Sync with MCP to edit scripts in StarterGui",
    ],
  },
};

/** How to say an example script's maturity (REVIEW_POLICY.md) in plain words. */
export const exampleStatusCopy: Record<string, { label: string; explain: string }> = {
  experimental: { label: "Experimental", explain: "Static checks only. Review and test in Studio before shipping." },
  reviewed: { label: "Reviewed", explain: "Type-checked with luau-lsp and tested under headless Lune. Verify in your own place." },
  tested: { label: "Tested", explain: "Verified by automated tests, including live runs in Roblox." },
};

export const assistants = [
  { name: "Claude Code", icon: "claude-code.svg" },
  { name: "Cursor", icon: "cursor.svg" },
  { name: "Codex", icon: "openai.svg" },
  { name: "GitHub Copilot", icon: "github-copilot.svg" },
  { name: "Windsurf", icon: "windsurf.svg" },
  { name: "Gemini CLI", icon: "gemini.svg" },
  { name: "Cline", icon: "cline.svg" },
  { name: "OpenCode", icon: "opencode-icon.svg" },
];

export const faq: { q: string; a: string }[] = [
  {
    q: "What is a skill?",
    a: "A focused Markdown reference (sometimes paired with tested Luau modules) verified against official Roblox Creator Hub docs. Your agent loads a skill only when your prompt calls for it.",
  },
  {
    q: "Which agents work with this?",
    a: "Claude Code, Cursor, Codex, GitHub Copilot, Windsurf, Gemini CLI, Cline, OpenCode, and anything else supported by the skills CLI.",
  },
  {
    q: "Do I need Rojo or a Roblox framework?",
    a: "No. Every skill targets vanilla Roblox Engine APIs. Tools like Rojo, Lune, and Jest-Lua show up only in the skills dedicated to them and are never assumed.",
  },
  {
    q: "Do I have to install all 17 skills?",
    a: "No. You can install a single skill with `--skill`, though installing the full suite lets the `roblox` hub pull in the right specialists automatically on multi-system tasks.",
  },
  {
    q: "Does this guarantee exploit-free code?",
    a: "No. The skills keep agents away from deprecated APIs and common pitfalls, and `roblox-audit` flags high-risk bugs, but you still need to review and playtest server code before publishing.",
  },
  {
    q: "What license is this under?",
    a: "MIT. Free, open source, and not affiliated with Roblox Corporation.",
  },
];
