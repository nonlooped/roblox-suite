---
read_when: "Implement patrol, chase, combat, or state transitions"
last_reviewed: 2026-12-06
---

# NPC behavior patterns

**Official source:** https://create.roblox.com/docs/en-us/characters/pathfinding

## State machine

Model NPCs with explicit transitions (`Idle → Patrol → Alert → Chase → Attack → Return`) where each state owns its movement target and transition checks. Keep authoritative AI, targeting, and damage validation on the server.

## Spatial target detection (`OverlapParams`)

Query nearby characters with `workspace:GetPartBoundsInRadius` and `Enum.RaycastFilterType.Include` (replaces deprecated `Whitelist`):

```lua
--!strict
local Players = game:GetService("Players")

local function findTarget(rootPart: BasePart, range: number): Model?
    local characters: { Instance } = {}
    for _, player in Players:GetPlayers() do
        if player.Character then
            table.insert(characters, player.Character)
        end
    end
    if #characters == 0 then
        return nil
    end

    local params = OverlapParams.new()
    params.FilterDescendantsInstances = characters
    params.FilterType = Enum.RaycastFilterType.Include

    for _, part in workspace:GetPartBoundsInRadius(rootPart.Position, range, params) do
        local character = part:FindFirstAncestorOfClass("Model")
        if not character then
            continue
        end
        local humanoid = character:FindFirstChildOfClass("Humanoid")
        if humanoid and humanoid.Health > 0 and character:FindFirstChild("HumanoidRootPart") then
            return character
        end
    end
    return nil
end
```

## Throttled chase and squad movement

- Recompute chase paths only when both `os.clock() - lastRecompute >= 0.5` **and** the target moved more than a threshold (e.g. 5 studs).
- For squads, compute one path to the target and apply formation offsets rather than running identical `ComputeAsync` calls per NPC.
- For non-Humanoid NPCs, drive the root assembly along waypoints with `AlignPosition`/`AlignOrientation` or `LinearVelocity` (see [roblox-physics](../../roblox-physics/SKILL.md)).

## Death, respawn, and cleanup

Disconnect `Heartbeat`, `Path.Blocked`, and `MoveToFinished` connections (and cancel timeout threads) inside `Destroy()`, triggered on `Humanoid.Died` and `model.Destroying`. Instantiate a fresh behavior controller for respawned NPCs rather than reusing stale Humanoid references.
