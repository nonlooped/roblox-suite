---
read_when: "Choose standard, ordered, or temporary storage and organize keys"
last_reviewed: 2026-12-06
---

# Types of data stores

> MemoryStore quota recovery notes remain experimental pending a second human review.

**Official sources:**
- https://create.roblox.com/docs/en-us/cloud-services/data-stores
- https://create.roblox.com/docs/en-us/cloud-services/data-stores-vs-memory-stores
- https://create.roblox.com/docs/en-us/cloud-services/memory-stores#recover-from-memory-quota-exhaustion

## DataStore (standard)

Created with `DataStoreService:GetDataStore(name, scope?, options?: DataStoreOptions)` (prefer named stores over legacy `GetGlobalDataStore()`, which uses default `"u"` scope).

- Stores JSON-serializable Luau values up to ~4 MB; keys up to 50 characters.
- Supports `GetAsync`, `SetAsync`, `UpdateAsync`, `IncrementAsync`, `RemoveAsync`, plus listing and version history (`ListKeysAsync`, `ListVersionsAsync`, `GetVersionAsync`, `GetVersionAtTimeAsync`). `RemoveVersionAsync` and `OnUpdate` are **deprecated**.
- Supports `userIds` (RTBF tracking), user-defined metadata (`DataStoreSetOptions`), and automatic hourly version snapshots (~30-day retention after superseded).
- **`DataStoreOptions.AllScopes = true`:** Pass `""` as the `scope` argument to list or access keys across all scopes using `"scope/key"` format.
- **Scopes vs prefixes:** For new designs, prefer key prefixes (e.g. `profiles/User_1234`) + `ListKeysAsync("profiles/")` over legacy scopes.

## OrderedDataStore

Created with `DataStoreService:GetOrderedDataStore(name, scope?)`.

- Stores **integers only**. No `userIds`, no metadata, no versioning (`DataStoreKeyInfo` is `nil`), and `RemoveAsync` is permanent.
- Query top/bottom ranges with `GetSortedAsync(ascending, pageSize, minValue?, maxValue?)` (`pageSize` 1–100) returning `DataStorePages`.
- Read multiple keys in one call with `BatchGetAsync(keys)` (N keys = N `OrderedRead` budget; missing keys omitted).
- Use exclusively for persistent leaderboards/rankings; you cannot convert an `OrderedDataStore` into a versioned `DataStore` without migrating data.

## DataStores vs MemoryStoreService

| Property | `DataStoreService` | `MemoryStoreService` |
| --- | --- | --- |
| Persistence | Permanent across empty servers | Ephemeral (TTL up to 45 days; lost if expired) |
| Structures | Key-value (`DataStore`), sorted ints (`OrderedDataStore`) | Sorted maps, queues, hash maps |
| Best for | Player profiles, inventories, permanent leaderboards | Matchmaking lobbies, server browsers, cross-server locks, short caches |

### MemoryStore quota recovery

When memory quota is exhausted, requests that increase memory fail. Delete unneeded entries or let TTLs expire; evaluate Extended Services if capacity must grow. Open Cloud `FlushMemoryStore` wipes **every** queue, sorted map, and hash map in the selected `LIVE` or `TEST` scope (including active matchmaking)—never use it for single-item cleanup. Studio (`TEST`) and production (`LIVE`) scopes are isolated.

## Engine API vs Open Cloud Data Stores

Use the Engine API inside live servers. Use Open Cloud Data Stores v2 (or the Batch Processor CLI) for external admin tools, migrations, daily snapshots, and RTBF deletion. Remember that **Open Cloud v2 shares the experience request budget** with live game servers (see [limits-quotas-throttling-error-codes.md](limits-quotas-throttling-error-codes.md)).
