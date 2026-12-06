---
read_when: "Assign physics simulation to the server or a player and debug ownership"
last_reviewed: 2026-12-06
---

# Network ownership

**Official source:** https://create.roblox.com/docs/en-us/physics/network-ownership

In standard physics mode, Roblox distributes simulation of unanchored assemblies between the server and clients:
- **Anchored parts** are always server-owned.
- **Unanchored assemblies** auto-assign to nearby clients based on proximity and client capacity.
- **Manual assignment (server-only):** `part:SetNetworkOwner(player)` (assign to player), `part:SetNetworkOwner(nil)` (lock to server), `part:SetNetworkOwnershipAuto()` (restore automatic), `part:GetNetworkOwner()` (inspect). Setting ownership on any part in a mechanism assigns the **entire connected mechanism**.

## Vehicle driver ownership pattern

```lua
--!strict
local Players = game:GetService("Players")
local seat = script.Parent :: VehicleSeat

seat:GetPropertyChangedSignal("Occupant"):Connect(function()
    local humanoid = seat.Occupant
    local player = if humanoid and humanoid.Parent then Players:GetPlayerFromCharacter(humanoid.Parent) else nil
    if player then
        seat:SetNetworkOwner(player)
    else
        seat:SetNetworkOwnershipAuto()
    end
end)
```

## Security and visualization

- A client owning an assembly can warp its position, alter velocity, and forge `Touched` events. Validate damage, checkpoints, and pickups on the server—or adopt Engine Server Authority (`Workspace.AuthorityMode = Enum.AuthorityMode.Server`; see [roblox-networking](../../roblox-networking/SKILL.md)).
- Enable **Network owners** in Studio Visualization Options: blue = local player, green = another client, red = buffer/transfer zone, white/grey = server, black = unsimulated (often massless with no owner).
