---
read_when: "Audit teleports, reserved servers, teleport or join data, or cross-server messaging"
last_reviewed: 2026-12-10
---

# Teleport and cross-server bugs

Sources: [teleporting between places](https://create.roblox.com/docs/en-us/projects/teleport), [TeleportService](https://create.roblox.com/docs/en-us/reference/engine/classes/TeleportService), [TeleportOptions](https://create.roblox.com/docs/en-us/reference/engine/classes/TeleportOptions), [TeleportAsyncResult](https://create.roblox.com/docs/en-us/reference/engine/classes/TeleportAsyncResult), [Player](https://create.roblox.com/docs/reference/engine/classes/Player), [MessagingService](https://create.roblox.com/docs/reference/engine/classes/MessagingService). Correct patterns live in roblox-teleport.

## Locate teleport and cross-server code

```sh
rg -n 'TeleportService|TeleportAsync|TeleportOptions|TeleportInitFailed' .
rg -n 'ReserveServer|TeleportToPrivateServer|TeleportPartyAsync|TeleportToPlaceInstance|TeleportToSpawnByName|:Teleport\(' .
rg -n 'GetJoinData|GetLocalPlayerTeleportData|SetTeleportData|SetTeleportSetting|GetTeleportSetting' .
rg -n 'MessagingService|PublishAsync|SubscribeAsync' .
```

## Findings to check

| Area | Finding | Impact |
| --- | --- | --- |
| API | Legacy teleport methods or `ReserveServer` / `ReserveServerAsync` | Deprecated per the Creator Hub. Migrate to `TeleportAsync` with `TeleportOptions` (`ReservedServerId` from `HttpService:GenerateGUID(false)`). The vendored types annotate only `ReserveServerAsync`, so do not dismiss the others because the type checker is silent. |
| API | `TeleportAsync` called from a client script | It is a server API and fails on the client. The fix usually adds a remote, which then needs the trust checks below. |
| Trust | Teleport data used for currency, levels, inventory, or match results | Teleport data can be spoofed. Destination servers must read authoritative state from DataStores. Teleport data is for hints (mode, cosmetic choice, spawn). |
| Trust | `Player:GetJoinData().TeleportData` used without checking `SourcePlaceId` | The official sample verifies `SourcePlaceId` is an approved place before using the data. Even then, treat the content as a hint. |
| Trust | Client remote that passes a place ID, job ID, or reserved server ID to a server teleport | Without an allowlist the client can send itself (and possibly others) anywhere the experience can reach, or into a private match. |
| Trust | Remote that teleports a group chosen by the client | One player can teleport others. The server should build the player list from its own party or lobby state. |
| Data handoff | Teleport issued before the player's save completed | Destination server loads the previous version; the in-flight save later lands or fails. With session locking, the destination may be locked out until the lease expires. |
| Data handoff | Destination loads with the default cached `GetAsync` | Within a few seconds of a write elsewhere, use `DataStoreGetOptions.UseCache = false` (a real instance, not a table). |
| Data handoff | Leaving server saves on `PlayerRemoving` and the destination saves too, with `SetAsync` | Two servers writing one key; see [datastore-and-session-bugs.md](datastore-and-session-bugs.md). |
| Failure | No `pcall` around `TeleportAsync`, no `TeleportInitFailed` handler | Failed teleports leave players stranded in a lobby with no retry or message. |
| Failure | Unbounded retry loop on teleport failure | Retries forever on permanent failures (place not found, unauthorized); can spam the service. Retries should be bounded, with backoff, and only for transient results. |
| Failure | `TeleportAsyncResult` treated as proof of arrival | It identifies the destination; arrival must be confirmed on the destination server. |
| Limits | More than 50 players in one `TeleportAsync` call, or a group teleport across universes | Call errors. Batch, and keep group teleports within the same `game.GameId`. |
| Routing | More than one routing field set on one `TeleportOptions` (`ServerInstanceId`, `ReservedServerId`, `VipServerId`, `ForcePublicServer`, legacy code fields) | Errors. |
| Matchmaking | Each lobby server reserves its own server for the same match | Players split across duplicate servers. One allocation should win through an atomic write (`UpdateAsync` or MemoryStore) and everyone routes to the winner. |
| Matchmaking | Reserved server IDs or legacy access codes exposed to clients in replicated state | Lets players see private match routing; combined with a client-trusted teleport remote it lets them join. |
| Reserved servers | Reserved server code assumes `game.PrivateServerId ~= ""` means a VIP server | Reserved servers also have a `PrivateServerId`; they have `game.PrivateServerOwnerId == 0`. Logic that grants owner privileges by these checks can misfire. |

## Cross-server messaging

| Finding | Impact |
| --- | --- |
| Economy changes applied only from `MessagingService` messages (gifts, global trades, cross-server purchases) | Messages are notifications, not a durable record. If a subscriber is down or misses the message, the change is lost; if it processes twice, the change duplicates. Persist the change first and use the message as a cue to reload. |
| `SubscribeAsync` per player or per round without disconnecting the returned connection | Subscription leak; quota and memory grow over the server's lifetime. |
| Message payloads built from client strings without validation | Any player can inject messages that other servers trust (announcements, admin actions). |
| Admin or global-ban broadcasts with no authentication of the sender | Any server code path that publishes on that topic can trigger privileged actions everywhere. Confirm only privileged server code publishes, and that receivers re-check authority. |
| No `pcall` around `PublishAsync` / `SubscribeAsync` | Both yield and can fail. |

Check current MessagingService size and rate limits in the Creator Hub before reporting a payload or rate finding; the class page does not list them.

## Verification

- Teleports between places in the same experience work in Studio Test and Team Test, including MCP playtests, without publishing. VIP routing, `GetPlayerPlaceInstanceAsync`, and the deprecated methods do not work in Studio testing; verify those in a published test experience (roblox-teleport has the details).
- For handoff races, trace the order of save completion and teleport call in code and state the timeline that loses data.
