/*
 * What changes when a skill is installed, in words a Roblox builder recognizes.
 * "when" says when to reach for the skill, restating its catalog scope plainly.
 * "without" is hedged on purpose: models do not miss these every time, only often enough to hurt.
 * Every catalog skill needs an entry here (validate-content checks it).
 */

export const skillStory: Record<string, { when: string; without: string; with: string }> = {
  "roblox": {
    when: "Reach for this first when a feature crosses system boundaries, or when you're deciding what belongs on the server versus the client.",
    without: "Agents often blur client and server boundaries, invent custom DataStore config pollers, or lean on outdated patterns.",
    with: "Server authority gets locked down up front, defaults stay on current vanilla Engine APIs, and each piece routes to its specialist skill.",
  },
  "roblox-core": {
    when: "Use this when wiring player input, reading live feature flags with ConfigService, setting RunContext, or writing strict and Parallel Luau.",
    without: "Agents routinely fall back to ContextActionService for input, roll custom config loaders, or trip over Actor parallelization rules.",
    with: "Code uses the Input Action System, official ConfigService snapshots, explicit RunContext settings, and safe Parallel Luau boundaries.",
  },
  "roblox-networking": {
    when: "Pull this in for any client-to-server traffic, from shop purchases and combat requests to rate limits and Server Authority movement.",
    without: "Generated handlers often trust client-sent prices or damage, miss NaN and inf edge cases, or call InvokeClient without a timeout.",
    with: "Every incoming remote argument is validated on the server, request rates are capped per player, and UnreliableRemoteEvent or Server Authority gets used where it fits.",
  },
  "roblox-physics": {
    when: "Covers anything driven by the physics solver: custom characters with ControllerManager, shapecast hitboxes, vehicles, collisions, and network ownership.",
    without: "Models still reach for deprecated BodyMovers, miss how anchoring splits assemblies, or trust client-owned Touched hits.",
    with: "Physics code sticks to modern mechanical and mover constraints, ControllerManager, WorldRoot shapecasts, and explicit network ownership.",
  },
  "roblox-npcs": {
    when: "Built for characters that navigate the map: chasing targets, patrolling routes, recovering from blocked paths, and staying cheap past dozens of NPCs.",
    without: "Naive scripts recompute paths every Heartbeat or leave NPCs stuck at doors once the 8-second MoveTo timeout expires.",
    with: "PathfindingService calls are throttled cleanly, Path.Blocked and modifiers are handled properly, and server ownership stays locked under streaming.",
  },
  "roblox-teleport": {
    when: "Handles cross-place transfers, GUID-based reserved match servers, bounded failure retries, and uncached DataStore handoffs so state arrives intact.",
    without: "Agents often emit deprecated ReserveServer or TeleportToPrivateServer calls and trust spoofable teleport data on arrival.",
    with: "Parties route through TeleportAsync with server-generated GUID ReservedServerIds, backed by uncached DataStore handoffs.",
  },
  "roblox-user-interfaces": {
    when: "Brings UI code onto Roblox's modern styling stack: StyleSheet themes, StyleQuery breakpoints, interactive SurfaceGuis under PlayerGui, and lightweight 2D effects.",
    without: "Agents often poll viewport size in Luau loops, parent interactive SurfaceGuis inside Workspace, or stick 3D particles in ViewportFrames.",
    with: "Layouts use StyleSheet and StyleQuery breakpoints, interactive SurfaceGuis live under PlayerGui, and effects use real 2D UI particle patterns.",
  },
  "roblox-animation": {
    when: "Covers Animator track lifecycles, marker-timed combat hits, constrained IKControl rigs, and TweenService sequences with proper cleanup.",
    without: "Code frequently calls deprecated Humanoid:LoadAnimation, guesses attack hit windows with task.wait, or caches tracks across rollbacks.",
    with: "Tracks load on Animator, gameplay events bind to keyframe markers, IKControl joints stay constrained, and tweens are cleaned up.",
  },
  "roblox-vfx": {
    when: "Covers client-side one-shot bursts, flipbooks, highlights, and LOD budgets so effects stay sharp without hitting the 255 Highlight cap or stalling mobile GPUs.",
    without: "Scripts often mutate shared continuous emitters for one-shot bursts, leak Highlights past the 255 limit, or replicate cosmetic VFX from the server.",
    with: "Cosmetic bursts fire locally on clients, temporary clones destroy themselves after Lifetime.Max, and overdraw stays inside mobile budgets.",
  },
  "roblox-audio": {
    when: "Wires Roblox's modular audio graph for SFX buses, 3D attenuation, and effect chains, or migrates legacy Sound objects without breaking existing audio.",
    without: "Models frequently invent AudioPlayer.AssetId, TimeVolume, or SoundService.ListenerLocation, or assign a NumberSequence directly to DistanceAttenuation.",
    with: "Audio graphs use real API members (Asset, Volume, DefaultListenerLocation, SetDistanceAttenuation) mixed through shared AudioFader buses.",
  },
  "roblox-datastores": {
    when: "Use this whenever player progress or shared server state hits persistence: profiles, currencies, MemoryStore server browsers, and rolling back bad saves.",
    without: "Generated save code overwrites contended profiles with SetAsync, retries ambiguous errors blindly, or gets tripped up by the 4-second local read cache.",
    with: "Saves run pure UpdateAsync transforms, uncertain writes reconcile with UseCache = false, and MemoryStores are partitioned within quota.",
  },
  "roblox-gamepasses": {
    when: "Load this any time Robux changes hands: game passes, developer products, subscriptions, and regional policy checks.",
    without: "Agents often hand permanent perks to free-trial users via UserOwnsGamePassAsync or return PurchaseGranted before the reward actually saves.",
    with: "Permanent grants check GetPassOwnershipAsync(...).Owned, ProcessReceipt commits are atomic and idempotent, and offers respect PolicyService.",
  },
  "roblox-open-cloud": {
    when: "Covers authentication, least-privilege scopes, Secrets Store keys, bounded retries, and webhook handling for both external backends and game servers.",
    without: "Scripts end up with hardcoded API keys, blind retries on non-idempotent POST requests, or no plan for shared v2 DataStore budgets and 60-day key expiry.",
    with: "Keys load from HttpService:GetSecret, retries honor Retry-After with bounded backoff, and OAuth 2.0 and API key scopes stay minimal.",
  },
  "roblox-testing": {
    when: "Reach for this when you need to verify behavior in Studio, track down frame spikes or memory leaks, or test gameplay under simulated lag.",
    without: "Agents often suggest archived TestEZ, guess at the cause of lag spikes, or miss Studio Network Simulator's 8ms Ideal Fiber baseline.",
    with: "Tests start with native Studio TestService, bottlenecks get traced in MicroProfiler and Scene Analysis, and external runners stay optional.",
  },
  "roblox-audit": {
    when: "Run this before launch or right after inheriting a codebase. It walks through a repo or live Studio place checking for exploits, dupes, save corruption, and leaks.",
    without: "A quick review usually skims a handful of files and misses NaN bypasses, free-model backdoors, failed-load overwrites, or respawn connection leaks.",
    with: "Every trust boundary is mapped across Rojo repos or Studio MCP, exploit and save paths are traced end to end, and findings come back ranked.",
  },
  "roblox-rojo": {
    when: "Built for external-editor workflows: project files, emitLegacyScripts rules, luau-lsp sourcemaps, CI builds, and exporting Studio edits back to disk.",
    without: "Agents sometimes treat experimental two-way plugin sync like source control or emit invalid service mappings in default.project.json.",
    with: "Projects follow Rojo 7 conventions with emitLegacyScripts set properly, rojo syncback for Studio exports, and sourcemaps for luau-lsp.",
  },
  "roblox-mcp": {
    when: "For workflows where your coding agent drives Studio directly: targeting the right Studio window, combining Script Sync with live inspection, and verifying changes in playtests.",
    without: "Sessions easily drop studio_id across multiple Studio windows, forget to re-list after close_place, or run execute_luau against the wrong place.",
    with: "Every call targets studio_id explicitly, handles list_place, open_place, and save_place cleanly, and pairs Script Sync with playtest verification.",
  },
};
