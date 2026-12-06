---
read_when: "Configure agents, compute paths, or handle blocked waypoints"
last_reviewed: 2026-12-06
---

# PathfindingService details

**Official source:** https://create.roblox.com/docs/en-us/characters/pathfinding

## Computing paths safely

```lua
--!strict
local PathfindingService = game:GetService("PathfindingService")

local path = PathfindingService:CreatePath({
    AgentRadius = 2,
    AgentHeight = 5,
    AgentCanJump = true,
    AgentCanClimb = true, -- enables TrussPart routes (Label == "Climb")
    WaypointSpacing = 4,
    Costs = { Water = 20, CrackedLava = 100, DangerZone = math.huge },
})
path.CalculationSecondsTimeout = 1

local ok, err = pcall(function()
    path:ComputeAsync(rootPart.Position, goalPosition)
end)
if not ok or path.Status ~= Enum.PathStatus.Success then
    warn("Path failed:", err or path.Status)
    return
end
local waypoints = path:GetWaypoints()
```

- `Costs` keys match `Enum.Material` names or `PathfindingModifier`/`PathfindingLink` `Label` strings (`math.huge` forbids traversal).
- Common statuses: `Success`, `NoPath`, `ClosestNoPath` (partial path to nearest reachable point).
- Each `PathWaypoint` exposes `Position`, `Action` (`Walk`, `Jump`, `Custom`), and `Label` (`"Climb"` for trusses or custom modifier/link labels).

## Blocked paths and `MoveTo` timeouts

Disconnect the previous `path.Blocked` connection before recomputing, and guard `Humanoid:MoveTo` with an explicit cancellable timeout (because `MoveTo` times out after 8 seconds on its own):

```lua
--!strict
local blockedConn: RBXScriptConnection?
local timeoutThread: thread?

local function clearTimeout()
    if timeoutThread then
        task.cancel(timeoutThread)
        timeoutThread = nil
    end
end

local function moveToWaypoint(humanoid: Humanoid, waypoint: PathWaypoint, onStuck: () -> ())
    clearTimeout()
    if waypoint.Action == Enum.PathWaypointAction.Jump then
        humanoid.Jump = true
    end
    humanoid:MoveTo(waypoint.Position)
    timeoutThread = task.delay(6, function()
        timeoutThread = nil
        onStuck()
    end)
end
```

Always check `if blockedIndex >= currentWaypointIndex` in `path.Blocked` so obstacles behind the NPC do not trigger needless recomputes.

## Studio navmesh debugging

Enable **Navigation mesh**, **Pathfinding modifiers**, and **Pathfinding links** under Studio Visualization Options to inspect traversable geometry and link endpoints directly.
