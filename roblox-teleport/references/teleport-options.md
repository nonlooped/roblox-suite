---
read_when: "Select a destination server or inspect a teleport result"
last_reviewed: 2026-12-06
---

# TeleportOptions and TeleportAsyncResult

> GUID reserved-server routing (`ReservedServerId`), `ForcePublicServer`, and value-type/arrival notes remain experimental pending a second human review and published-experience verification.

**Official sources:**
- https://create.roblox.com/docs/en-us/reference/engine/classes/TeleportOptions
- https://create.roblox.com/docs/en-us/reference/engine/classes/TeleportAsyncResult
- https://create.roblox.com/docs/en-us/reference/engine/classes/TeleportService

## TeleportOptions properties

Create via `Instance.new("TeleportOptions")` and pass as the third argument to `TeleportService:TeleportAsync(placeId, players, options)`.

| Property | Type | Purpose |
| --- | --- | --- |
| `ServerInstanceId` | string | Target a specific running server by `DataModel.JobId` |
| `ReservedServerId` | string | Server-generated GUID (`HttpService:GenerateGUID(false)`); first use creates the reserved server, reuse routes to it |
| `VipServerId` | string | Target a player-purchased VIP server by `PrivateServerId` within its owning experience |
| `ForcePublicServer` | boolean | Force a public server for this teleport only, bypassing automatic VIP return inference (defaults to `false`; does not clear VIP context for later teleports) |

`ReservedServerAccessCode` and `ShouldReserveServer` are **deprecated**. Keep existing legacy codes only for draining in-flight sessions—never reinterpret a legacy access code as a GUID `ReservedServerId`.

**Routing conflicts:** Set at most one routing field (`ServerInstanceId`, `ReservedServerId`, `VipServerId`, `ForcePublicServer = true`, or either legacy field). Combining them throws an error.

## Teleport data methods and value restrictions

- `options:SetTeleportData(data)` / `options:GetTeleportData()`: read on the destination client via `TeleportService:GetLocalPlayerTeleportData()` (**client-only**, spoofable—use only for hints, never authority).
- **Allowed types:** Primitives and engine value types (`Vector3`, `CFrame`, `Color3`, `UDim2`, sequences, `EnumItem`) plus arrays/dictionaries of them without mixed keys.
- **Disallowed types:** `Instance`, functions, connections, signals, `SharedTable`, and state objects (`RaycastParams`, `RaycastResult`). Roblox strips disallowed values and logs an error—pass plain IDs instead.
- `SetTeleportSetting` enforces the same value restriction. A custom teleport GUI (`SetTeleportGui`) preserves internal references inside its own subtree, but clears references to external instances.

## TeleportAsyncResult

Returned by `TeleportAsync` for VIP or reserved destinations when `TeleportOptions` is supplied (do not assume every public teleport returns one):
- `PrivateServerId`: identifies the selected reserved or VIP server (stable across restarts; distinct from per-instance `JobId`).
- `ReservedServerAccessCode`: populated only for legacy access-code routing, not GUID or VIP routing.
- Returning a result only confirms initiation—observe arrival on the destination server and handle `TeleportInitFailed` for post-initiation errors.

## Usage patterns

```lua
--!strict
local HttpService = game:GetService("HttpService")
local TeleportService = game:GetService("TeleportService")

-- 1. Specific running server
local joinOpts = Instance.new("TeleportOptions")
joinOpts.ServerInstanceId = targetJobId
joinOpts:SetTeleportData({ reason = "join_friend" })

-- 2. Create or join a reserved server (publish GUID atomically first; see matchmaking.md)
local matchOpts = Instance.new("TeleportOptions")
matchOpts.ReservedServerId = HttpService:GenerateGUID(false)
matchOpts:SetTeleportData({ matchId = "abc123" })

-- 3. Force return to public server from a VIP context
local publicOpts = Instance.new("TeleportOptions")
publicOpts.ForcePublicServer = true

local ok, result = pcall(function()
    return TeleportService:TeleportAsync(DESTINATION_PLACE_ID, { player }, matchOpts)
end)
```
