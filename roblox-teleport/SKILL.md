---
name: roblox-teleport
description: "Move Roblox players between places, public servers, or reserved servers. Use for TeleportAsync, GUID reserved-server routing, matchmaking, custom teleport loading screens, failure retries, and cross-place data handoff."
last_reviewed: 2026-12-10
---

# roblox-teleport

**Official sources:** https://create.roblox.com/docs/en-us/projects/teleport, https://create.roblox.com/docs/en-us/reference/engine/classes/TeleportService, https://create.roblox.com/docs/en-us/reference/engine/classes/TeleportOptions, https://create.roblox.com/docs/en-us/reference/engine/classes/TeleportAsyncResult

Use `TeleportService:TeleportAsync(placeId, players, teleportOptions?)` on the server for all new work. Legacy methods (`Teleport`, `TeleportPartyAsync`, `TeleportToPlaceInstance`, `TeleportToPrivateServer`, `TeleportToSpawnByName`) and legacy `ReserveServer` / `ReserveServerAsync` are deprecated.

## Routing rules and `TeleportOptions`

Set **at most one** routing field on a `TeleportOptions` instance (combining them errors):

| Field | Use when |
| --- | --- |
| `ServerInstanceId` | Join a specific running server by `JobId` |
| `ReservedServerId` | Route to a reserved server via a server-generated GUID (`HttpService:GenerateGUID(false)`); first use creates it, reuse targets the same server |
| `VipServerId` | Route to a player-purchased VIP server by its `PrivateServerId` within its owning experience |
| `ForcePublicServer = true` | Force a public destination on this teleport instead of letting the engine infer a single-player VIP return (does not clear VIP context for later teleports) |

- Legacy `ReservedServerAccessCode` and `ShouldReserveServer` are deprecated; existing access-code servers keep working, but do not reinterpret stored legacy codes as GUIDs.
- **Limits:** max **50 players** per `TeleportAsync` call; group teleports work only within the same universe (`game.GameId`). Cross-experience teleports are blocked unless enabled in settings.
- **Coordinating reserved matches:** generate a candidate GUID on the server, publish it atomically with `DataStore:UpdateAsync` (or `MemoryStoreService`), and route everyone to whichever server won the write. Do not treat a successful `TeleportAsync` return (`TeleportAsyncResult`) as proof of arrival; confirm arrival on the destination server.

## Failures, handoff, and security

- Wrap `TeleportAsync` in `pcall` and connect `TeleportService.TeleportInitFailed(player, result, message, placeId, options)` for post-initiation failures; retry only suitable transient failures with bounded backoff and the same destination ID. VIP access checks per player, so group teleports can partially fail.
- **Teleport data is spoofable:** `TeleportOptions:SetTeleportData` (read client-side via `GetLocalPlayerTeleportData`) and `SetTeleportSetting` carry non-sensitive hints only (mode, cosmetic choice). Only value types cross this boundary; Instances, functions, and engine-state objects are stripped.
- **Authoritative data handoff:** save player state via `UpdateAsync` before teleporting and load with `DataStoreGetOptions.UseCache = false` on the destination server ([roblox-datastores](../roblox-datastores/SKILL.md)). Wait for save confirmation when state is critical so `BindToClose` does not race the load.
- **Client-initiated teleports:** accept a `RemoteEvent` intent, whitelist destination `PlaceId`s, and rate-limit per player before calling `TeleportAsync` on the server.
- **Custom loading screens:** `TeleportService:SetTeleportGui(gui)` (client, before teleport) and `GetArrivingTeleportGui()` (client, in `ReplicatedFirst`) work only within the same universe and do not persist across multiple teleports; references outside the GUI tree are cleared.

## Studio testing limits

- `TeleportAsync` works in Studio **Test** and **Team Test** (including MCP playtests) for places in the same experience without publishing.
- In Test, `PrivateServerId` and `JobId` are empty; in Team Test, every server is private and destination `PrivateServerId` can differ from the supplied `ReservedServerId` (keep reusing the original GUID). `VipServerId`, `GetPlayerPlaceInstanceAsync`, and deprecated teleport methods do not work in Studio testing; verify VIP and cross-experience behavior in a published test experience.
- In production, a reserved server has `game.PrivateServerId ~= ""` and `game.PrivateServerOwnerId == 0` (cross-play settings can split instances sharing a `PrivateServerId`).

## Scripts

- `scripts/TeleportHelper.luau`: reviewed server helper with atomic GUID allocation, expiry, ambiguous-write reconciliation, and forward-only `allocated` → `teleporting` → `arrived` state transitions (uses a separate v3 store; drain legacy v2 access-code sessions before adopting).

<!-- catalog:references:start -->
## Reference index

- [matchmaking.md](references/matchmaking.md): Coordinate lobbies, reserved servers, allocation races, or player-data handoff.
- [teleport-options.md](references/teleport-options.md): Select a destination server or inspect a teleport result.
<!-- catalog:references:end -->
