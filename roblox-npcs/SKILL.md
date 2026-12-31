---
name: roblox-npcs
description: "Build or debug Roblox NPC navigation, PathfindingService, modifiers, links, and patrol or chase behavior. Use when NPCs navigate obstacles, stall on doors, or need scalable AI."
last_reviewed: 2026-12-10
---

# roblox-npcs

**Official sources:** https://create.roblox.com/docs/en-us/characters/pathfinding, https://create.roblox.com/docs/en-us/workspace/streaming, https://create.roblox.com/docs/reference/engine/classes/PathfindingService

Run authoritative NPC decisions and movement on the server (keep client work visual-only).

## `PathfindingService` essentials and gotchas

- Pass agent dimensions matching the actual rig to `PathfindingService:CreatePath({ AgentRadius, AgentHeight, AgentCanJump, AgentCanClimb, WaypointSpacing, Costs })`. There is no solver-timeout property on `Path`; keep requests under 3,000 studs and split long routes instead.
- Wrap `path:ComputeAsync(startPos, goalPos)` in `pcall`, then check `path.Status == Enum.PathStatus.Success` before calling `path:GetWaypoints()`.
- **Waypoint actions:** handle `Enum.PathWaypointAction.Jump` (`humanoid.Jump = true`) and `Enum.PathWaypointAction.Custom` (dispatched by `waypoint.Label`, e.g., `"Climb"` for `TrussPart`s or custom `PathfindingLink` actions).
- **Blocked paths & stuck NPCs:** connect `path.Blocked:Connect(function(blockedIdx) ... end)` and recompute only when `blockedIdx >= currentWaypointIndex`. Pair every `Humanoid:MoveTo` with an explicit timeout (the built-in 8-second `MoveToFinished` timeout is too slow for responsive combat) and cancel it on arrival, stop, or death.
- **Modifiers & links:** `PathfindingModifier` parts must be `Anchored = true` and `CanCollide = false` (`PassThrough = true` lets NPCs plan through openable doors; `Costs` material keys must match `Enum.Material` names verbatim). Use `PathfindingLink` between two `Attachment`s for teleporters, ladders, or ledges.

## Streaming and scaling

- **`StreamingEnabled`:** unstreamed regions have no navmesh on the client, and NPCs walking near streamed boundaries can fall or stall if network ownership flips to a player. Set server network ownership (`rootPart:SetNetworkOwner(nil)`) on authoritative server NPCs.
- **Avoid per-frame pathfinding:** throttle recomputation by both interval (e.g. 0.3 to 1.0s) and target displacement, stagger updates across NPCs, and detect targets with spatial queries (`workspace:GetPartBoundsInRadius`) rather than scanning every player on `Heartbeat`.
- **Lifecycle cleanup:** disconnect `Blocked`, `MoveToFinished`, and update connections when the `Humanoid` dies or the model is destroyed; instantiate fresh state on respawn.

<!-- catalog:references:start -->
## Reference index

- [modifiers-links-and-streaming.md](references/modifiers-links-and-streaming.md): Route NPCs through special regions or handle streamed geometry.
- [npc-behavior-patterns.md](references/npc-behavior-patterns.md): Implement patrol, chase, combat, or state transitions.
- [pathfinding-service-details.md](references/pathfinding-service-details.md): Configure agents, compute paths, or handle blocked waypoints.
- [performance-and-scaling.md](references/performance-and-scaling.md): Reduce pathfinding and simulation cost as NPC counts grow.
<!-- catalog:references:end -->
