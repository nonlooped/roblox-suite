---
read_when: "Reduce pathfinding and simulation cost as NPC counts grow"
last_reviewed: 2026-12-06
---

# Performance and scaling

**Official source:** https://create.roblox.com/docs/en-us/characters/pathfinding

## Time-budgeted AI loop

Avoid running every NPC's pathfinding or perception on the same frame. Round-robin agents within a strict millisecond budget per `Heartbeat`:

```lua
--!strict
local RunService = game:GetService("RunService")

local BUDGET_MS = 2
local agents: { { think: (any) -> () } } = {}
local cursor = 1

RunService.Heartbeat:Connect(function()
    if #agents == 0 then
        return
    end
    debug.profilebegin("NPC_Think_Batch")
    local start = os.clock()
    local processed = 0
    repeat
        agents[cursor]:think()
        cursor = (cursor % #agents) + 1
        processed += 1
    until processed >= #agents or (os.clock() - start) * 1000 >= BUDGET_MS
    debug.profileend()
end)
```

## Scaling levers

- **Stagger recomputes:** Combine a 0.5–1s cooldown with a target-displacement threshold and `Path.Blocked`.
- **Skip pathfinding at close range:** Use a direct raycast line-of-sight check and move straight toward nearby visible targets.
- **Cut waypoint count:** Set `WaypointSpacing = math.huge` for open straight segments.
- **Share paths:** Compute once for a squad heading to the same objective.
- **Spatial queries:** Use `workspace:GetPartBoundsInRadius` (`Enum.RaycastFilterType.Include`) instead of O(N×M) player loops.
- **Disable unused Humanoid states** on server NPCs (e.g. `Swimming`, `Climbing` if unused) and profile with MicroProfiler (`debug.profilebegin` / `debug.profileend`).
