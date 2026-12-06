/*
 * Optional: things a developer might type to their agent when a skill helps.
 * Shown on skill pages as "Try asking". A skill with no entry simply skips
 * that block, so new catalog skills never need an entry here to build.
 */
export const prompts: Record<string, string[]> = {
  "roblox": [
    "Architect a round-based game loop with strict server authority",
    "Split this inventory and shop system across ServerScriptService and ReplicatedStorage",
  ],
  "roblox-core": [
    "Convert this inventory module to --!strict Luau with exported types",
    "Migrate every wait(), spawn(), and delay() call to the task library",
  ],
  "roblox-networking": [
    "Audit this RemoteEvent for client-trust exploits",
    "Add per-player rate limiting and server validation to my combat remote",
  ],
  "roblox-datastores": [
    "Rewrite coin saves with UpdateAsync so concurrent servers cannot drop writes",
    "Recover a corrupted player profile using GetVersionAtTimeAsync",
  ],
  "roblox-user-interfaces": [
    "Make this shop UI scale across phones, desktops, and console safe zones",
    "Build a responsive HUD health bar using scale, AnchorPoint, and UIAspectRatioConstraint",
  ],
  "roblox-animation": [
    "Load a sword swing through Animator and trigger hit checks from named markers",
    "Set up an IKControl so the character's head tracks the nearest enemy",
  ],
  "roblox-vfx": [
    "Create a one-shot ParticleEmitter hit burst that respects mobile overdraw budgets",
    "Toggle a sword Trail from animation markers so it only emits during swing frames",
  ],
  "roblox-audio": [
    "Migrate spatial footsteps from legacy Sound to AudioPlayer, Wire, and AudioEmitter",
    "Build a 3D audio bus with custom DistanceAttenuation and a shared AudioCompressor",
  ],
  "roblox-gamepasses": [
    "Implement an idempotent ProcessReceipt handler for coin packs keyed by PurchaseId",
    "Verify paid VIP pass ownership on the server with GetPassOwnershipAsync without conflating free trials",
  ],
  "roblox-open-cloud": [
    "Publish a place from GitHub Actions using a least-privilege Open Cloud API key",
    "Call Open Cloud DataStore v2 from a server script using HttpService:GetSecret",
  ],
  "roblox-teleport": [
    "Move a lobby party into one reserved match server with TeleportAsync and ReservedServerId",
    "Handle TeleportInitFailed retries without splitting the party or trusting teleport payloads",
  ],
  "roblox-rojo": [
    "Scaffold a Rojo 7 default.project.json mapping server, client, and shared scripts",
    "Set up rojo serve for Studio live sync and rojo build in GitHub Actions",
  ],
  "roblox-mcp": [
    "Connect to Roblox Studio MCP, inspect Workspace, and run a Luau probe",
    "Pair Studio MCP with Script Sync for a file-based editing and playtest loop",
  ],
  "roblox-physics": [
    "Build a vehicle chassis with SpringConstraint suspension and driver network ownership",
    "Replace legacy BodyVelocity movers with LinearVelocity and fix assembly jitter",
  ],
  "roblox-npcs": [
    "Build a guard NPC with PathfindingService that patrols waypoints and recomputes blocked paths",
    "Use PathfindingModifier and PathfindingLink so NPCs navigate doors and jump gaps",
  ],
  "roblox-testing": [
    "Profile a frame-time spike in MicroProfiler and isolate the script in Script Profiler",
    "Write isolated unit tests for my inventory module and check memory snapshots for leaked connections",
  ],
};
