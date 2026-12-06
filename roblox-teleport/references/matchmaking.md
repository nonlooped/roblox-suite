---
read_when: "Coordinate lobbies, reserved servers, allocation races, or player-data handoff"
last_reviewed: 2026-12-06
---

# Matchmaking patterns

> GUID reserved-server routing (`ReservedServerId`) remains experimental pending a second human review and Studio integration tests. Existing v2 access-code records are not migrated; drain active sessions before adopting `TeleportHelper.lua`'s separate v3 store.

**Official sources:**
- https://create.roblox.com/docs/en-us/projects/teleport
- https://create.roblox.com/docs/en-us/reference/engine/classes/MessagingService
- https://create.roblox.com/docs/en-us/cloud-services/memory-stores

All patterns obey two hard limits: `TeleportAsync` is **server-only** and accepts at most **50 players** per call (within one universe).

## Choose a coordination backend

| Need | Backend |
| --- | --- |
| Broadcast ephemeral match notifications to online servers | `MessagingService:PublishAsync` (fire-and-forget; offline servers miss messages) |
| Live server browser, queues, TTL'd lobbies | `MemoryStoreService` (sorted maps, queues, hash maps; auto-expires dead servers) |
| Durable match allocation or player profile handoff | `DataStoreService` (`UpdateAsync` atomic winner + expiry) |
| Skill-based rating, cross-region party queues | External HTTP matchmaker returning `placeId` + `JobId` or server-generated GUID |

## Pattern 1: Reserved server per match (atomic GUID allocation)

When multiple lobby servers might allocate a match concurrently, publish a candidate GUID with `UpdateAsync` so every caller routes to the single winning `ReservedServerId`:

```lua
--!strict
local DataStoreService = game:GetService("DataStoreService")
local HttpService = game:GetService("HttpService")
local TeleportService = game:GetService("TeleportService")

local serverIds = DataStoreService:GetDataStore("MatchServerIds_v3")

local function getOrCreateServerId(matchId: string): string?
    local candidate = {
        reservedServerId = HttpService:GenerateGUID(false),
        expiresAt = os.time() + 3600,
        state = "allocated",
    }
    local ok, winner = pcall(function()
        return serverIds:UpdateAsync(`match_{matchId}`, function(current)
            if type(current) == "table" and type(current.reservedServerId) == "string" and current.expiresAt > os.time() then
                return current
            end
            return candidate
        end)
    end)
    if ok and type(winner) == "table" then
        return winner.reservedServerId
    end
    -- Reconcile ambiguous write failures with GetAsync(UseCache = false); see scripts/TeleportHelper.lua
    return nil
end

local function teleportParty(placeId: number, matchId: string, party: { Player })
    local serverId = getOrCreateServerId(matchId)
    if not serverId then
        return
    end
    local options = Instance.new("TeleportOptions")
    options.ReservedServerId = serverId
    options:SetTeleportData({ matchId = matchId })
    pcall(function()
        TeleportService:TeleportAsync(placeId, party, options)
    end)
end
```

Record `teleporting` on the source server and mark `arrived` separately on the destination server. For short-lived lobbies/queues, prefer a TTL'd `MemoryStoreService` record over a DataStore key.

## Pattern 2: Server browser via MemoryStoreService

Game servers heartbeat into a `MemoryStoreSortedMap` with a short TTL so crashed servers vanish automatically; lobbies read entries and teleport with `ServerInstanceId = jobId`:

```lua
--!strict
-- Game server heartbeat
local MemoryStoreService = game:GetService("MemoryStoreService")
local Players = game:GetService("Players")

local serversMap = MemoryStoreService:GetSortedMap("ActiveGameServers")

task.spawn(function()
    while true do
        pcall(function()
            serversMap:SetAsync(game.JobId, {
                playerCount = #Players:GetPlayers(),
                mode = "classic",
            }, 60)
        end)
        task.wait(15)
    end
end)
```

```lua
--!strict
-- Lobby server browse + join
local MemoryStoreService = game:GetService("MemoryStoreService")
local TeleportService = game:GetService("TeleportService")

local serversMap = MemoryStoreService:GetSortedMap("ActiveGameServers")

local function listServers(): { { jobId: string, playerCount: number } }?
    local ok, entries = pcall(function()
        return serversMap:GetRangeAsync(Enum.SortDirection.Ascending, 50)
    end)
    if not ok then
        return nil
    end
    local result = {}
    for _, entry in entries do
        table.insert(result, { jobId = entry.key, playerCount = entry.value.playerCount })
    end
    return result
end

local function joinServer(player: Player, placeId: number, jobId: string)
    local options = Instance.new("TeleportOptions")
    options.ServerInstanceId = jobId
    pcall(function()
        TeleportService:TeleportAsync(placeId, { player }, options)
    end)
end
```

## Player-data handoff across places

1. **Source server:** Flush critical profile updates via `UpdateAsync` and await confirmation before calling `TeleportAsync` (guard against `BindToClose` racing the teleport).
2. **Destination server:** Load on `PlayerAdded` with `DataStoreGetOptions.UseCache = false` if a fresh transfer is expected.
3. **Version hint (optional):** Pass an expected save counter in `SetTeleportData` as a non-authoritative retry hint so the destination can re-read briefly if the source write is still propagating. Never trust teleport data for currency, inventory, or permissions.
4. **Follow-a-friend caveat:** `Players:GetPlayerPlaceInstanceAsync(followUserId)` returns `(currentInstance, errorMessage, placeId, jobId)` — it works for public servers (`ServerInstanceId = jobId`) but does not work for reserved servers or in Studio testing.

## Security checklist

- Whitelist allowed destination `PlaceId`s server-side; never pass client-supplied place IDs straight to `TeleportAsync`.
- Rate-limit client-initiated teleport Remotes per player so spammers cannot exhaust DataStore save budgets.
- Validate server-side who is authorized to join a private or reserved match ID.
