/*
 * What changes when a skill is installed, in words a Roblox builder recognizes.
 * "without" is hedged on purpose: models do not miss these every time, only often enough to hurt.
 * Every catalog skill needs an entry here (validate-content checks it).
 */

export const skillStory: Record<string, { without: string; with: string }> = {
  "roblox": {
    without: "Blurs client and server boundaries or reaches for custom DataStore config pollers and legacy patterns.",
    with: "Sets server authority first, picks current vanilla Engine defaults, and routes each part to its specialist skill.",
  },
  "roblox-core": {
    without: "Defaults to ContextActionService for input, rolls custom config modules, or misunderstands Actor parallelization.",
    with: "Uses the Input Action System, official ConfigService snapshots, explicit RunContext, and safe Parallel Luau.",
  },
  "roblox-networking": {
    without: "Accepts client-sent prices or damage, skips NaN/inf checks, or calls InvokeClient without a timeout.",
    with: "Validates every remote argument server-side, enforces rate limits, and uses UnreliableRemoteEvent or Server Authority where appropriate.",
  },
  "roblox-physics": {
    without: "Reaches for deprecated BodyMovers, forgets assembly splitting when anchoring, or trusts client-owned Touched hits.",
    with: "Uses mechanical and mover constraints, ControllerManager, WorldRoot shapecasts, and explicit network ownership.",
  },
  "roblox-npcs": {
    without: "Recomputes paths on Heartbeat or lets NPCs stall on doors and blocked waypoints after the 8-second MoveTo timeout.",
    with: "Throttles PathfindingService cleanly, handles Path.Blocked and modifiers, and locks server ownership under streaming.",
  },
  "roblox-teleport": {
    without: "Calls deprecated ReserveServer or TeleportToPrivateServer and trusts spoofable teleport data on arrival.",
    with: "Routes parties with TeleportAsync and server-generated GUID ReservedServerIds, plus uncached DataStore handoffs.",
  },
  "roblox-user-interfaces": {
    without: "Polls viewport size in scripts, parents interactive SurfaceGuis in Workspace, or puts 3D particles in ViewportFrames.",
    with: "Uses StyleSheet and StyleQuery breakpoints, PlayerGui ancestry for world-space input, and 2D UI particle patterns.",
  },
  "roblox-animation": {
    without: "Loads tracks via deprecated Humanoid:LoadAnimation, guesses hit timing with task.wait, or caches tracks across rollbacks.",
    with: "Loads on Animator, binds gameplay events to keyframe markers, constrains IKControl joints, and cleans up tweens.",
  },
  "roblox-vfx": {
    without: "Mutates shared continuous emitters for bursts, leaks Highlights past the 255 cap, or replicates cosmetic particles from the server.",
    with: "Triggers cosmetic bursts locally on clients, destroys transient clones after Lifetime.Max, and stays inside mobile overdraw budgets.",
  },
  "roblox-audio": {
    without: "Hallucinates AudioPlayer.AssetId, TimeVolume, or SoundService.ListenerLocation, or assigns a NumberSequence to DistanceAttenuation.",
    with: "Uses verified audio-graph members (Asset, Volume, DefaultListenerLocation, SetDistanceAttenuation) and shared AudioFader buses.",
  },
  "roblox-datastores": {
    without: "Overwrites contended profiles with SetAsync, retries ambiguous writes blindly, or forgets the 4-second local read cache.",
    with: "Uses pure UpdateAsync transforms, reconciles failed writes with UseCache = false, and partitions MemoryStores cleanly.",
  },
  "roblox-gamepasses": {
    without: "Awards permanent bonuses to free-trial users via UserOwnsGamePassAsync or returns PurchaseGranted before saving.",
    with: "Checks GetPassOwnershipAsync(...).Owned for paid grants, writes atomic idempotent ProcessReceipt commits, and respects PolicyService.",
  },
  "roblox-open-cloud": {
    without: "Hardcodes API keys in scripts, retries non-idempotent POSTs blindly, or ignores shared v2 DataStore budgets and 60-day auto-expiry.",
    with: "Loads keys via HttpService:GetSecret, honors retry-after with bounded delays, and scopes OAuth and API keys cleanly.",
  },
  "roblox-testing": {
    without: "Recommends archived TestEZ, guesses at lag spikes, or misses Studio Network Simulator's 8ms Ideal Fiber baseline.",
    with: "Uses native Studio TestService first, isolates bottlenecks with MicroProfiler and Scene Analysis, and keeps external tools optional.",
  },
  "roblox-audit": {
    without: "Skims a few files and misses NaN bypasses, free-model backdoors, failed-load overwrites, or respawn connection leaks.",
    with: "Maps every trust boundary across Rojo repos or Studio MCP, traces exploit and save paths end to end, and ranks verified findings.",
  },
  "roblox-rojo": {
    without: "Treats experimental two-way plugin sync as source control or writes invalid default.project.json service mappings.",
    with: "Uses Rojo 7 file conventions, emitLegacyScripts, rojo syncback for Studio exports, and sourcemaps for luau-lsp.",
  },
  "roblox-mcp": {
    without: "Drops studio_id across multiple windows, forgets to re-list after close_place, or runs execute_luau against live places.",
    with: "Targets studio_id explicitly, uses list_place/open_place/save_place cleanly, and pairs Script Sync with playtest verification.",
  },
};
