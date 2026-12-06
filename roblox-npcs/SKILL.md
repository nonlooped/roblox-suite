---
name: roblox-npcs
description: "Build or debug Roblox NPC navigation and behavior. Use for PathfindingService, modifiers and links, blocked paths, patrol or chase logic, streaming, and scaling NPC counts."
last_reviewed: 2026-12-06
---

# roblox-npcs

**Official sources:**
- https://create.roblox.com/docs/en-us/characters/pathfinding
- https://create.roblox.com/docs/en-us/workspace/streaming
- https://create.roblox.com/docs/en-us/reference/engine/classes/PathfindingService

Use `PathfindingService` on the server for authoritative NPC navigation across Roblox's navmesh. Always wrap `path:ComputeAsync()` in `pcall`, set `path.CalculationSecondsTimeout`, and never compute paths every frame.

## Agent setup and limits

```lua
--!strict
local PathfindingService = game:GetService("PathfindingService")

local path = PathfindingService:CreatePath({
    AgentRadius = 2,
    AgentHeight = 5,
    AgentCanJump = true,
    AgentCanClimb = false,     -- true enables TrussPart climbs (Label = "Climb")
    WaypointSpacing = 4,       -- math.huge removes intermediate waypoints
    Costs = { Water = 20, DangerZone = math.huge }, -- Enum.Material or modifier/link labels
})
path.CalculationSecondsTimeout = 1
```

**Hard navmesh limits:**
- Direct line-of-sight distance ≤ **3,000 studs**
- Computation budget ≈ **20,000 nodes**
- Waypoint global Y within **[-65,536, +65,536] studs**
- Incompatible agent parameters (for example, `AgentCanJump = false` across a jump-only ledge) return `Enum.PathStatus.NoPath`.

Read [pathfinding-service-details.md](references/pathfinding-service-details.md) for `ComputeAsync`, `Path.Blocked` reconnection, `MoveTo` timeouts, and Studio navmesh visualization.

## Modifiers, links, and streaming

- **`PathfindingModifier`:** Place on an `Anchored = true`, `CanCollide = false` part. Set `Label` to apply a `Costs` multiplier (`math.huge` forbids entry) or `PassThrough = true` so the navmesh ignores the volume (e.g. doors your NPC opens).
- **`PathfindingLink`:** Connects `Attachment0` and `Attachment1` with a custom `Label` and optional `IsBidirectional` to bridge non-navmesh gaps (teleporters, boats, ladders). Check `waypoint.Label` in your follower and execute custom traversal.
- **Streaming:** Server pathfinding always sees the full world. Client pathfinding can fail if targets stream out—use persistent models and `workspace.PersistentLoaded`.

Read [modifiers-links-and-streaming.md](references/modifiers-links-and-streaming.md) for setup examples.

## Behavior and scaling rules

- **Server authority:** Detect players and validate attack reach server-side using `workspace:GetPartBoundsInRadius` with `OverlapParams` (`Enum.RaycastFilterType.Include`—never deprecated `Whitelist`) instead of scanning all players every frame.
- **Lifecycle cleanup:** Disconnect `Heartbeat`, `Path.Blocked`, and `MoveToFinished` handlers (and cancel active `MoveTo` timeout threads) on `Humanoid.Died` / `Destroying`. Create a new behavior instance on respawn.
- **Scale safely:** Stagger path recomputations (0.5–1s + target-movement threshold), enforce a per-frame millisecond think budget across NPC populations, share computed paths among squad members, and use direct movement + raycast LOS at short range.

Read [npc-behavior-patterns.md](references/npc-behavior-patterns.md) for state machines and detection patterns, and [performance-and-scaling.md](references/performance-and-scaling.md) for time-sliced AI loops.

## Scripts

- `scripts/NPCPathFollower.lua`: experimental Humanoid path follower with blocked-path recompute, custom link handlers, and cleanup.
- `scripts/PatrolBehavior.lua`: experimental state-driven patrol/chase behavior.
- `scripts/PathfindingUtility.lua`: experimental helpers for throttled recomputation and waypoints.

<!-- catalog:references:start -->
## Reference index

- [modifiers-links-and-streaming.md](references/modifiers-links-and-streaming.md): Route NPCs through special regions or handle streamed geometry.
- [npc-behavior-patterns.md](references/npc-behavior-patterns.md): Implement patrol, chase, combat, or state transitions.
- [pathfinding-service-details.md](references/pathfinding-service-details.md): Configure agents, compute paths, or handle blocked waypoints.
- [performance-and-scaling.md](references/performance-and-scaling.md): Reduce pathfinding and simulation cost as NPC counts grow.
<!-- catalog:references:end -->
