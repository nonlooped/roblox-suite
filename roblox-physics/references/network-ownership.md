---
read_when: "Assign physics simulation to the server or a player and debug ownership"
last_reviewed: 2026-12-31
---

# Network ownership

Official guide: https://create.roblox.com/docs/physics/network-ownership

## What ownership does

Roblox uses distributed physics. Each unanchored assembly is simulated by either the server or a client. The owner simulates locally and replicates state.

- **Server-owned**: authoritative, higher latency for clients.
- **Client-owned**: responsive for that player, but exploitable.
- **Anchored parts** are always server-owned.

## Automatic ownership

By default, unanchored parts near a player's character are owned by that client. Ownership can transfer as characters move.

## Manual ownership

Server-side only:

```lua
part:SetNetworkOwner(player)     -- assign to a player
part:SetNetworkOwnershipAuto()   -- revert to engine defaults
part:GetNetworkOwner()           -- get current owner
```

Rules:
- You cannot set ownership of anchored parts; the server always owns them. Check with `part:CanSetNetworkOwnership()`, which returns a boolean and a reason.
- In a mechanism with no anchored parts, setting ownership on one assembly sets it for every assembly in the mechanism.
- Anchoring and unanchoring a lone assembly loses its previous owner and returns it to automatic. In a larger mechanism, only the anchored assembly moves to the server, and unanchoring it restores its earlier owner.
- `part:SetNetworkOwner(nil)` keeps gameplay-critical objects on the server. Use it sparingly, since clients can see jitter.

## Common vehicle pattern

When a player sits in a `VehicleSeat`, give them ownership so driving feels responsive:

```lua
local Players = game:GetService("Players")
local vehicleSeat = script.Parent

vehicleSeat:GetPropertyChangedSignal("Occupant"):Connect(function()
    local humanoid = vehicleSeat.Occupant
    if humanoid then
        local player = Players:GetPlayerFromCharacter(humanoid.Parent)
        if player then
            vehicleSeat:SetNetworkOwner(player)
        end
    else
        vehicleSeat:SetNetworkOwnershipAuto()
    end
end)
```

Also assign ownership of loose parts on the vehicle (e.g., cargo) to the same driver.

## Security implications

- Clients can teleport or warp owned parts.
- `Touched` events fired by client-owned parts can be faked.
- Do not use client-owned physics for authoritative damage, scoring, or checkpoints.
- Validate important gameplay events on the server using position/distance/time checks.

## Visualization

Enable **Network owners** in Visualization Options. Outlines mean:
- Green: your client owns the part and simulates it.
- Red: buffer zone; your client simulates the part but something else still owns it.
- White/grey: the server or another client owns it.
- Black: neither the server nor the client owns it, so physics does not apply.

In a multi-client simulation (**Server & Clients**), each client gets its own color, mirrored in the Server view.

## Debugging tips

- If a vehicle feels laggy for the driver, check that the driver owns it.
- If a mechanism jitters, ensure all connected assemblies share the same owner.
- If a part is black, nothing is simulating it; check its parent and how it is assembled.
