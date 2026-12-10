/*
 * What changes when a skill is installed, in words a Roblox builder recognizes.
 * "when" says when to reach for the skill, restating its catalog scope plainly.
 * "without" is hedged on purpose: models do not miss these every time, only often enough to hurt.
 * Every catalog skill needs an entry here (validate-content checks it).
 */

export const skillStory: Record<string, { when: string; without: string; with: string }> = {
  "roblox": {
    when: "Start here when a task spans several systems, or when you need to decide what runs on the server and what runs on the client.",
    without: "Blurs client and server boundaries or reaches for custom DataStore config pollers and legacy patterns.",
    with: "Sets server authority first, picks current vanilla Engine defaults, and routes each part to its specialist skill.",
  },
  "roblox-core": {
    when: "Use it when you set up input, read live config, pick where a script runs, or type and serialize Luau data.",
    without: "Defaults to ContextActionService for input, rolls custom config modules, or misunderstands Actor parallelization.",
    with: "Uses the Input Action System, official ConfigService snapshots, explicit RunContext, and safe Parallel Luau.",
  },
  "roblox-networking": {
    when: "Use it whenever the client talks to the server: remotes, shop and combat requests, rate limits, and competitive movement.",
    without: "Accepts client-sent prices or damage, skips NaN/inf checks, or calls InvokeClient without a timeout.",
    with: "Validates every remote argument server-side, enforces rate limits, and uses UnreliableRemoteEvent or Server Authority where appropriate.",
  },
  "roblox-physics": {
    when: "Use it for anything that moves under physics: constraints, movers, custom characters, shapecast hitboxes, and who owns an assembly.",
    without: "Reaches for deprecated BodyMovers, forgets assembly splitting when anchoring, or trusts client-owned Touched hits.",
    with: "Uses mechanical and mover constraints, ControllerManager, WorldRoot shapecasts, and explicit network ownership.",
  },
  "roblox-npcs": {
    when: "Use it when NPCs need to find their way: chasing, patrolling, recovering from blocked paths, and scaling to many agents.",
    without: "Recomputes paths on Heartbeat or lets NPCs stall on doors and blocked waypoints after the 8-second MoveTo timeout.",
    with: "Throttles PathfindingService cleanly, handles Path.Blocked and modifiers, and locks server ownership under streaming.",
  },
  "roblox-teleport": {
    when: "Use it when players move between places or servers: lobbies, matchmaking, reserved servers, and the data that travels with them.",
    without: "Calls deprecated ReserveServer or TeleportToPrivateServer and trusts spoofable teleport data on arrival.",
    with: "Routes parties with TeleportAsync and server-generated GUID ReservedServerIds, plus uncached DataStore handoffs.",
  },
  "roblox-user-interfaces": {
    when: "Use it for screens and in-world UI: themes, responsive layouts, SurfaceGui input, and 2D effects.",
    without: "Polls viewport size in scripts, parents interactive SurfaceGuis in Workspace, or puts 3D particles in ViewportFrames.",
    with: "Uses StyleSheet and StyleQuery breakpoints, PlayerGui ancestry for world-space input, and 2D UI particle patterns.",
  },
  "roblox-animation": {
    when: "Use it when characters or UI move: playing tracks, timing gameplay to keyframe markers, IK, and tweens.",
    without: "Loads tracks via deprecated Humanoid:LoadAnimation, guesses hit timing with task.wait, or caches tracks across rollbacks.",
    with: "Loads on Animator, binds gameplay events to keyframe markers, constrains IKControl joints, and cleans up tweens.",
  },
  "roblox-vfx": {
    when: "Use it for particles, beams, trails, and highlights, especially when effects have to stay cheap on mobile.",
    without: "Mutates shared continuous emitters for bursts, leaks Highlights past the 255 cap, or replicates cosmetic particles from the server.",
    with: "Triggers cosmetic bursts locally on clients, destroys transient clones after Lifetime.Max, and stays inside mobile overdraw budgets.",
  },
  "roblox-audio": {
    when: "Use it for sound: music and SFX mixing, 3D positional audio, effects, and moving off legacy Sound objects.",
    without: "Hallucinates AudioPlayer.AssetId, TimeVolume, or SoundService.ListenerLocation, or assigns a NumberSequence to DistanceAttenuation.",
    with: "Uses verified audio-graph members (Asset, Volume, DefaultListenerLocation, SetDistanceAttenuation) and shared AudioFader buses.",
  },
  "roblox-datastores": {
    when: "Use it whenever player data is saved or shared: profiles, currencies, server browsers, and restoring older versions.",
    without: "Overwrites contended profiles with SetAsync, retries ambiguous writes blindly, or forgets the 4-second local read cache.",
    with: "Uses pure UpdateAsync transforms, reconciles failed writes with UseCache = false, and partitions MemoryStores cleanly.",
  },
  "roblox-gamepasses": {
    when: "Use it whenever Robux is involved: game passes, developer products, subscriptions, and who may see paid offers.",
    without: "Awards permanent bonuses to free-trial users via UserOwnsGamePassAsync or returns PurchaseGranted before saving.",
    with: "Checks GetPassOwnershipAsync(...).Owned for paid grants, writes atomic idempotent ProcessReceipt commits, and respects PolicyService.",
  },
  "roblox-open-cloud": {
    when: "Use it when a backend or a game server calls Roblox web APIs: REST automation, secrets, OAuth, and webhooks.",
    without: "Hardcodes API keys in scripts, retries non-idempotent POSTs blindly, or ignores shared v2 DataStore budgets and 60-day auto-expiry.",
    with: "Loads keys via HttpService:GetSecret, honors retry-after with bounded delays, and scopes OAuth and API keys cleanly.",
  },
  "roblox-testing": {
    when: "Use it to prove code works or to find out why it is slow: Studio tests, profiling, scene analysis, and simulated lag.",
    without: "Recommends archived TestEZ, guesses at lag spikes, or misses Studio Network Simulator's 8ms Ideal Fiber baseline.",
    with: "Uses native Studio TestService first, isolates bottlenecks with MicroProfiler and Scene Analysis, and keeps external tools optional.",
  },
  "roblox-audit": {
    when: "Use it before you publish or after you inherit a codebase: it reviews a repo or a live place for exploits, dupes, data loss, and leaks.",
    without: "Skims a few files and misses NaN bypasses, free-model backdoors, failed-load overwrites, or respawn connection leaks.",
    with: "Maps every trust boundary across Rojo repos or Studio MCP, traces exploit and save paths end to end, and ranks verified findings.",
  },
  "roblox-rojo": {
    when: "Use it when your game lives on disk: Rojo project files, live sync, exporting from Studio, and sourcemaps for tooling.",
    without: "Treats experimental two-way plugin sync as source control or writes invalid default.project.json service mappings.",
    with: "Uses Rojo 7 file conventions, emitLegacyScripts, rojo syncback for Studio exports, and sourcemaps for luau-lsp.",
  },
  "roblox-mcp": {
    when: "Use it when your agent drives Roblox Studio directly: opening places, inspecting instances, editing scripts, and playtesting.",
    without: "Drops studio_id across multiple windows, forgets to re-list after close_place, or runs execute_luau against live places.",
    with: "Targets studio_id explicitly, uses list_place/open_place/save_place cleanly, and pairs Script Sync with playtest verification.",
  },
};
