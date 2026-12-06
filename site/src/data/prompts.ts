/*
 * Optional: things a developer might type to their agent when a skill helps.
 * Shown on skill pages as "Try asking". A skill with no entry simply skips
 * that block, so new catalog skills never need an entry here to build.
 */
export const prompts: Record<string, string[]> = {
  "roblox": [
    "Architect a round-based obby with server authority",
    "Split this shop system between server and client",
  ],
  "roblox-core": [
    "Add strict Luau types to my inventory module",
    "Migrate every wait() and spawn() call to the task library",
  ],
  "roblox-networking": [
    "Audit this RemoteEvent for client-trust exploits",
    "Add per-player rate limiting to my attack remote",
  ],
  "roblox-datastores": [
    "Make coin saves safe when two servers write at once",
    "Recover a player profile from an earlier version",
  ],
  "roblox-user-interfaces": [
    "Make this shop menu fit phones and consoles",
    "Build a health bar that scales with the screen",
  ],
  "roblox-animation": [
    "Play a sword swing and fire hit frames from markers",
    "Point the character's head at the nearest enemy with IK",
  ],
  "roblox-vfx": [
    "Make a hit spark burst that stays cheap on mobile",
    "Add a sword trail that only shows while swinging",
  ],
  "roblox-audio": [
    "Move my footsteps from Sound to the audio graph",
    "Add proximity voice falloff between two players",
  ],
  "roblox-gamepasses": [
    "Grant a coin pack without ever granting it twice",
    "Check VIP pass ownership on join and after purchase",
  ],
  "roblox-open-cloud": [
    "Publish a place from CI with a scoped API key",
    "Read a player's DataStore entry from a Discord bot",
  ],
  "roblox-teleport": [
    "Send a lobby party into one reserved match server",
    "Retry teleports that fail without losing the party",
  ],
  "roblox-rojo": [
    "Set up a Rojo project for this place file",
    "Sync my repo into Studio and build an .rbxl in CI",
  ],
  "roblox-mcp": [
    "Connect my agent to Studio and inspect the Explorer",
    "Check that the Studio MCP server is reachable",
  ],
  "roblox-physics": [
    "Build a car chassis with spring suspension",
    "Fix a door that jitters when players touch it",
  ],
  "roblox-npcs": [
    "Make a guard patrol waypoints and chase on sight",
    "Fix NPCs that get stuck in doorways",
  ],
  "roblox-testing": [
    "Find what is spiking frame time in the MicroProfiler",
    "Write unit tests for my inventory module",
  ],
};
