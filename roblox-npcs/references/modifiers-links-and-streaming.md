---
read_when: "Route NPCs through special regions or handle streamed geometry"
last_reviewed: 2026-12-06
---

# Modifiers, links, and streaming

**Official sources:**
- https://create.roblox.com/docs/en-us/characters/pathfinding
- https://create.roblox.com/docs/en-us/workspace/streaming

## PathfindingModifier

Place a `PathfindingModifier` inside an `Anchored = true`, `CanCollide = false` part covering a region:
- `Label`: key matched in `CreatePath({ Costs = { ... } })`. Set cost to `math.huge` to block entry, or `< 1` to prefer the region.
- `PassThrough = true`: makes the navmesh ignore obstacles inside the volume (e.g. a closed door that the NPC will open on arrival).

## PathfindingLink

Connects `Attachment0` and `Attachment1` across gaps the navmesh cannot walk (boats, teleporters, ladders, one-way jumps):

```lua
--!strict
local link = Instance.new("PathfindingLink")
link.Attachment0 = attachmentA
link.Attachment1 = attachmentB
link.Label = "UseBoat"
link.IsBidirectional = true
link.Parent = workspace
```

Include `UseBoat = 2` in `Costs`, then check `if waypoint.Label == "UseBoat"` in your waypoint follower to run custom traversal before advancing.

## Streaming compatibility

- **Server-side pathfinding** sees the entire world regardless of `Workspace.StreamingEnabled`.
- **Client-side pathfinding** can fail if the target area is streamed out. Mark essential destination models persistent (`ModelStreamingMode = Enum.ModelStreamingMode.Persistent`), listen to `workspace.PersistentLoaded`, and recompute if newly streamed obstacles fire `Path.Blocked`.
