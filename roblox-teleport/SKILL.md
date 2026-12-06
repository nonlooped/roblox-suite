---
name: roblox-teleport
description: "Move Roblox players between places, public servers, or reserved servers. Use for TeleportAsync, matchmaking, loading screens, teleport failures, and persistent-data handoff."
last_reviewed: 2026-12-06
---

# roblox-teleport

> GUID reserved-server routing (`ReservedServerId`), `ForcePublicServer`, and `PromptVIPServerPurchase` notes remain experimental pending a second human review and published-experience verification. Existing legacy access-code records are not migrated; drain active sessions before adopting `TeleportHelper.lua`'s v3 store.

**Official sources:**
- https://create.roblox.com/docs/en-us/projects/teleport
- https://create.roblox.com/docs/en-us/reference/engine/classes/TeleportService
- https://create.roblox.com/docs/en-us/reference/engine/classes/TeleportOptions
- https://create.roblox.com/docs/en-us/reference/engine/classes/TeleportAsyncResult

Use `TeleportService:TeleportAsync(placeId, players, teleportOptions?)` (**server-only**) for all teleports. Legacy methods (`Teleport`, `TeleportPartyAsync`, `TeleportToPlaceInstance`, `TeleportToPrivateServer`, `TeleportToSpawnByName`) are **deprecated**—route client-initiated requests through a validated, rate-limited `RemoteEvent`.

## Core constraints and routing rules

- **Multi-place universe:** Places in the same universe (`game.GameId`) share DataStores, MemoryStores, and asset permissions. Cross-experience teleports to games you do not own fail unless **Allow Third Party Teleports** is enabled.
- **Group limit:** Max **50 players** per `TeleportAsync` call, same universe only (split larger parties across calls).
- **Mutually exclusive `TeleportOptions` fields:** Set at most **one** of `ServerInstanceId`, `ReservedServerId`, `VipServerId`, `ForcePublicServer = true`, or deprecated legacy fields (`ReservedServerAccessCode`, `ShouldReserveServer`). Combining them throws an error.
- **Reserved servers (modern GUID path):** Generate `HttpService:GenerateGUID(false)` on the server, publish atomically via DataStore `UpdateAsync` (or TTL'd MemoryStore) so concurrent allocators converge on one winner, and set `options.ReservedServerId`. Replace deprecated `ReserveServerAsync` for new work.
- **VIP servers:** Set `options.VipServerId` to the target VIP server's `PrivateServerId` (preserve the origin VIP ID separately when returning from a reserved match). With no routing field set, single-player teleports may infer a VIP return; set `options.ForcePublicServer = true` to force public routing for that teleport only. Prompt VIP server purchases with `MarketplaceService:PromptVIPServerPurchase(player)` (callable from `Script` or `LocalScript`; returns immediately without a purchase result).
- **Arrival is separate from initiation:** `TeleportAsync` returning a `TeleportAsyncResult` (for private destinations with options) does **not** prove arrival. Wrap calls in `pcall`, connect `TeleportService.TeleportInitFailed` for post-initiation failures (retry only retryable `Enum.TeleportResult` codes with bounded backoff and the same destination ID), and confirm arrival on the destination server.

Read [teleport-options.md](references/teleport-options.md) for property details, value-type restrictions, and `TeleportAsyncResult`.

## Data handoff and security

- **Teleport data is spoofable:** `TeleportOptions:SetTeleportData` (read client-side via `GetLocalPlayerTeleportData`) and `SetTeleportSetting` are **client-controlled hints only** (selected mode, UI tab).
- **Authoritative state uses DataStores:** Save via `UpdateAsync` on the source server before teleporting critical state; load with `UseCache = false` on the destination `PlayerAdded`. Characters do not survive teleports.
- **Validate everything server-side:** Whitelist allowed destination `PlaceId`s, rate-limit client teleport Remotes, and guard against `BindToClose` racing final saves.
- **Custom loading screens:** Pass a `ScreenGui` to `TeleportService:SetTeleportGui(gui)` on the client (same universe only, single-teleport lifetime; external Instance references are cleared) and retrieve it in `ReplicatedFirst` with `GetArrivingTeleportGui()`.
- **Cross-experience UI:** `TeleportService:PromptExperienceDetailsAsync(player, universeId)` (client-only, yields) shows experience details with a Join button (disabled in Studio).

Read [matchmaking.md](references/matchmaking.md) for lobby → match, reserved-server allocation races, MemoryStore server browsers, and external matchmakers.

## Studio testing caveats

`TeleportAsync` works in Studio **Test** and **Team Test** (and Studio MCP playtests) within the same experience without publishing, with important differences from production:
- In **Test**, `PrivateServerId` and `JobId` are empty. In **Team Test**, every server is private (`PrivateServerId` is never empty) and may differ from the supplied `ReservedServerId`—always reuse the original `ReservedServerId` for subsequent joins.
- `VipServerId` teleports, `GetPlayerPlaceInstanceAsync`, and deprecated teleport methods do not work in Studio testing. Verify VIP, cross-experience, and production server identity (`PrivateServerId ~= ""` and `PrivateServerOwnerId == 0` for reserved servers) in a published test experience.
- Cross-play disabled on consoles can split players across multiple server instances sharing one `PrivateServerId`.

## Scripts

- `scripts/TeleportHelper.lua`: experimental server-side helper with atomic GUID reserved-server publication, expiry, ambiguous-write reconciliation, and separate `teleporting`/`arrived` states.

<!-- catalog:references:start -->
## Reference index

- [matchmaking.md](references/matchmaking.md): Coordinate lobbies, reserved servers, allocation races, or player-data handoff.
- [teleport-options.md](references/teleport-options.md): Select a destination server or inspect a teleport result.
<!-- catalog:references:end -->
