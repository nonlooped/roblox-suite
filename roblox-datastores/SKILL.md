---
name: roblox-datastores
description: "Implement or debug Roblox persistence and cross-server ephemeral state. Use for DataStoreService, MemoryStoreService, OrderedDataStore, UpdateAsync concurrency, session locking, version recovery, and quotas."
last_reviewed: 2026-12-10
---

# roblox-datastores

**Official sources:** https://create.roblox.com/docs/cloud-services/data-stores, https://create.roblox.com/docs/cloud-services/memory-stores, https://create.roblox.com/docs/cloud-services/data-stores-vs-memory-stores, https://create.roblox.com/docs/cloud-services/data-stores/error-codes-and-limits, https://create.roblox.com/docs/cloud-services/data-stores/versioning-listing-and-caching

All DataStore and MemoryStore calls are server-only and fallible (`pcall`). Point Studio API access only at a dedicated test experience, because Studio writes hit the same backend as live servers for that universe.

## Choose a store

| Need | Store | Key constraints |
| --- | --- | --- |
| Ephemeral cross-server state (matchmaking, lobbies, server browser, rate counters, short caches) | `MemoryStoreService` | Volatile, fast, requires per-write TTL (up to 45 days) |
| Persistent player profiles, inventories, audit/recovery | Named `DataStore` (`GetDataStore(name, scope?, options?)`) | Hourly snapshots (~30-day retention after superseded), metadata, `userIds`, key listing, ~4 MB value cap, 50-char key cap |
| Global numeric leaderboards | `OrderedDataStore` (`GetOrderedDataStore`) | Integer values only; no versioning, metadata, or `userIds`; supports `GetSortedAsync` and `BatchGetAsync` |

- Organize new stores with **key prefixes** (e.g. `profiles/1234`) + `ListKeysAsync("profiles/")` rather than legacy scopes. Use `DataStoreOptions.AllScopes = true` with an empty `""` scope only for cross-scope migration.

## `MemoryStoreService` partitioning and quotas

- **Global quotas** (shared with Open Cloud): memory = `64 KB + 1.2 KB × CCU`; request units = `1,000 + 120 × CCU` per minute.
- **`SortedMap` & `Queue`**: up to 1M items / 100 MB each, 128-char keys, 32 KB values. Both are **single-partition**, so hot traffic hits one partition; shard by key prefix across multiple maps/queues when hot.
- **`HashMap`**: automatically **multi-partitioned**, 128-char keys, 32 KB values, unordered. Prefer `HashMap` over `SortedMap` when sorting is unnecessary or key counts exceed ~1,000.
- Set a realistic TTL on every write so dead servers do not leak quota.

## Concurrency, uncertain writes, and caching

- **Contended keys need `UpdateAsync`:** transforms may run multiple times under contention and must be **pure and non-yielding** (no external side effects, no `task.wait`, no nested cloud calls). `UpdateAsync` consumes both read and write budgets.
- **Ambiguous write failures:** a failed `SetAsync`, `UpdateAsync`, or `IncrementAsync` does not prove the write failed on the backend. Reconcile with an uncached read (`DataStoreGetOptions.UseCache = false`) before retrying or compensating; never blindly replay `IncrementAsync`, and replay writes only when proven idempotent.
- **4-second read cache:** `GetAsync` caches locally per store instance for 4 seconds (no budget cost). Pass a real `Instance.new("DataStoreGetOptions")` with `UseCache = false` (a plain table throws a type error) for post-error verification or cross-server handoff after teleport.
- **Serialization:** only `nil`, `boolean`, finite `number` (no `NaN`/`inf`), valid UTF-8 `string`, `buffer`, and acyclic tables without metatables or functions (JSON nesting cap applies).
- **Lifecycle & compliance:** save active profiles on `PlayerRemoving` and `game:BindToClose` (~30s bounded grace window), pass `userIds` on writes for RTBF/GDPR tracking, and preserve `DataStoreSetOptions` metadata when updating.

## Budgets, storage, and recovery

- **Shared experience budgets:** DataStore rate limits scale with CCU and are **shared between live servers and Open Cloud v2** traffic. Rate-limit external jobs so they do not starve live players.
- **Proactive throttling:** inspect `DataStoreService:GetRequestBudgetForRequestType(...)` before batch work and configure per-server limits once at startup via `SetRateLimitForRequestType`. Queue depth is 30 before throttle errors (301 to 306 / `*Throttled`).
- **Storage quota:** `500 MB + 1 MB x lifetime users`, measured on compressed latest-version size. Store plain tables rather than pre-compressing values.
- **Versioning & deletion:** `RemoveVersionAsync` is deprecated. Inspect prior versions with `ListVersionsAsync` / `GetVersionAsync` / `GetVersionAtTimeAsync` and write a new current value to revert. In Data Stores Manager, **Revert** restores a single key while **Restore** only undeletes a whole store; undeleting a tombstoned key during cooldown uses `UpdateAsync` (or Open Cloud `UpdateDataStoreEntry`). Deletion caches can allow reads for up to 24h and writes for several minutes.

## Scripts

- `scripts/SafeDataStore.luau`: reviewed server wrapper with read retries, explicit `committed`/`rejected`/`unknown` write states, opt-in idempotent replay, and uncached reconciliation.

<!-- catalog:references:start -->
## Reference index

- [best-practices-and-gotchas.md](references/best-practices-and-gotchas.md): Design player profiles, session locking, saves, or deletion workflows.
- [core-operations-and-patterns.md](references/core-operations-and-patterns.md): Implement reads, writes, transforms, or error recovery.
- [limits-quotas-throttling-error-codes.md](references/limits-quotas-throttling-error-codes.md): Diagnose throttling, inspect budgets, or plan request and storage usage.
- [types-of-datastores.md](references/types-of-datastores.md): Choose standard, ordered, or temporary storage and organize keys.
- [versioning-metadata-recovery.md](references/versioning-metadata-recovery.md): Inspect versions, preserve metadata, or recover data after an incident.
<!-- catalog:references:end -->
