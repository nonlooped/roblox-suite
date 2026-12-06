---
read_when: "Configure collision groups, touch events, or spatial query filters"
last_reviewed: 2026-12-06
---

# Collisions and filtering

**Official sources:**
- https://create.roblox.com/docs/en-us/workspace/collisions
- https://create.roblox.com/docs/en-us/reference/engine/classes/WorldRoot
- https://create.roblox.com/docs/en-us/reference/engine/classes/BasePart

## Collision groups (per `WorldRoot`)

Configure collision groups on each `WorldRoot` (`workspace` or a `WorldModel`). `PhysicsService` collision-group methods are deprecated in favor of `WorldRoot` methods.

```lua
--!strict
local world = workspace

for _, name in { "Players", "Projectiles" } do
    if not world:IsCollisionGroupRegistered(name) then
        world:RegisterCollisionGroup(name)
    end
end

world:CollisionGroupSetCollidable("Players", "Projectiles", false)
part.CollisionGroup = "Projectiles"
```

For disabling collisions between exactly two parts without managing groups, parent a `NoCollisionConstraint` with `Part0` and `Part1`.

## `CanCollide`, `CanTouch`, and `CanQuery`

| Property | Controls |
| --- | --- |
| `CanCollide` | Physical solid collision response |
| `CanTouch` | Whether `BasePart.Touched` / `TouchEnded` fire (both parts must have `CanTouch = true`; fires even when `CanCollide = false`) |
| `CanQuery` | Inclusion in spatial queries (`Raycast`, `Shapecast`, `GetPartBoundsInRadius`, `GetPartsInPart`; disabling `CanQuery` applies when `CanCollide = false`) |

None of these are confidentiality controls—they do not hide parts from clients.

## Spatial queries over `Touched`

For authoritative hit detection and trigger volumes, prefer server-side `workspace:Raycast`, `Shapecast`, `GetPartBoundsInBox`, or `GetPartBoundsInRadius` with `RaycastParams` / `OverlapParams` (`Enum.RaycastFilterType.Include` or `Exclude`—never deprecated `Whitelist`/`Blacklist`). Client-owned parts can spoof `Touched` events.
