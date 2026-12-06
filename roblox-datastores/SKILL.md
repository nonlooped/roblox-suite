---
name: roblox-datastores
description: "Implement or debug persistent Roblox player data, leaderboards, migrations, and deletion requests. Use for concurrent writes, ProfileStore or session locking, recovery, caching, quotas, or choosing DataStores versus MemoryStores."
last_reviewed: 2026-12-06
---

# roblox-datastores

**Official sources:**
- https://create.roblox.com/docs/en-us/cloud-services/data-stores
- https://create.roblox.com/docs/en-us/cloud-services/data-stores-vs-memory-stores
- https://create.roblox.com/docs/en-us/cloud-services/data-stores/versioning-listing-and-caching
- https://create.roblox.com/docs/en-us/cloud-services/data-stores/error-codes-and-limits
- https://create.roblox.com/docs/en-us/cloud-services/data-stores/best-practices
- https://create.roblox.com/docs/en-us/cloud-services/data-stores/data-stores-manager

Persistence is **server-only**. Wrap every call in `pcall`, use pure (non-yielding) `UpdateAsync` transforms for contended keys, and reconcile write failures with an uncached read (`UseCache = false`) before retrying or compensating.

## Choose a storage backend

| Need | Backend | Key notes |
| --- | --- | --- |
| Ephemeral queues, lobbies, matchmaking, short caches | `MemoryStoreService` | High-throughput, TTL up to 45 days, does not survive empty servers |
| Persistent sorted numeric leaderboards | `OrderedDataStore` | Integers only, `GetSortedAsync` + `BatchGetAsync`, no versioning or metadata |
| Player profiles, economy, inventory, versioned state | `DataStore` (`GetDataStore`) | Hourly version backups (~30-day retention after superseded), metadata, `userIds`, `ListKeysAsync` |

- Prefer **fewer DataStores** with cohesive per-player objects and **key prefixes** (e.g. `profiles/User_1234`) over legacy scopes or per-player stores.
- Never enable Studio API access against production data—always test on a dedicated test experience.

Read [types-of-datastores.md](references/types-of-datastores.md) for store variants, `AllScopes`, and MemoryStore quota recovery.

## Player profiles and session locking

For production player data that must never be overwritten by two servers during rejoins, teleports, or crashes:
- **Community default (`ProfileStore`):** Most production Roblox games adopt a maintained session-locking library such as [ProfileStore](https://github.com/MadStudioRoblox/ProfileStore) (the successor to ProfileService) rather than hand-rolling lease renewal, `BindToClose`, and corruption recovery.
- **Custom session locking:** If implementing your own lock, store the lock token and lease expiry in the **same profile key** (metadata or value) and verify ownership inside the **same `UpdateAsync` transform** as the data write. Separate lock keys do not provide atomicity.
- **Lifecycle:** Load on `PlayerAdded` (merge defaults, never persist live pass/trial entitlement), autosave with per-player jittered intervals, and flush final saves on `PlayerRemoving` and `game:BindToClose` (~30-second grace window).

Read [best-practices-and-gotchas.md](references/best-practices-and-gotchas.md) for ProfileStore guidance, session-locking invariants, and RTBF deletion workflows.

## Safe writes, caching, and serialization

- **`UpdateAsync` vs `SetAsync`:** Use `UpdateAsync` for any value multiple servers can touch. Transforms can run multiple times on conflict, must **not yield or trigger side effects**, and must return existing `userIds` and `metadata` to avoid clearing them. `UpdateAsync` consumes both read and write budgets.
- **Uncertain writes:** An errored write (`SetAsync`, `UpdateAsync`, `IncrementAsync`) can still have committed on the backend. Treat it as **`unknown`**, not rejected—reconcile with `GetAsync` + `DataStoreGetOptions.UseCache = false` (bypasses the 4-second per-instance read cache). Never blindly replay `IncrementAsync`.
- **Serialization:** Allowed types are `nil`, `boolean`, finite `number` (no `inf`/`-inf`/`nan`), valid UTF-8 `string`, `buffer`, and tables of those (≤ 400 JSON nesting levels; ~4 MB serialized limit). No functions, metatables, `Instance`s, or cycles. Do **not** pre-compress values—Roblox compresses on write and counts compressed size toward storage limits.

Read [core-operations-and-patterns.md](references/core-operations-and-patterns.md) for operation details and write-state modeling.

## Budgets, versioning, and recovery

- **Shared experience budgets:** In-engine requests and Open Cloud v2 Data Store traffic share the same experience-level pools (`300 + concurrentUsers × N` per minute). Per-key throughput is capped at **25 MB/min read** and **4 MB/min write**.
- **Storage limit:** `500 MB + 1 MB × lifetime users` (compressed latest version only).
- **Per-server tuning:** Call `DataStoreService:SetRateLimitForRequestType` once at startup if needed, and check `GetRequestBudgetForRequestType` before batch loops (note `OrderedList` always returns `0`).
- **Recovery:** Use `ListVersionsAsync`, `GetVersionAsync`, `GetVersionAtTimeAsync`, Creator Hub **Data Stores Manager** (**Revert** restores a key version; **Restore** undeletes a store), and Open Cloud `SnapshotDataStores` before risky deploys. `RemoveVersionAsync` and `OnUpdate` are **deprecated**.

Read [limits-quotas-throttling-error-codes.md](references/limits-quotas-throttling-error-codes.md) for exact formulas and error codes, and [versioning-metadata-recovery.md](references/versioning-metadata-recovery.md) for incident rollback and deletion caveats.

## Scripts

- `scripts/SafeDataStore.lua`: reviewed wrapper with automatic read retries, explicit `committed`/`rejected`/`unknown` write outcomes, opt-in idempotent replay, and uncached reconciliation (not a session-locking framework).
- `scripts/BudgetMonitor.lua`: experimental budget-inspection helper.

<!-- catalog:references:start -->
## Reference index

- [best-practices-and-gotchas.md](references/best-practices-and-gotchas.md): Design player profiles, session locking, saves, or deletion workflows.
- [core-operations-and-patterns.md](references/core-operations-and-patterns.md): Implement reads, writes, transforms, or error recovery.
- [limits-quotas-throttling-error-codes.md](references/limits-quotas-throttling-error-codes.md): Diagnose throttling, inspect budgets, or plan request and storage usage.
- [types-of-datastores.md](references/types-of-datastores.md): Choose standard, ordered, or temporary storage and organize keys.
- [versioning-metadata-recovery.md](references/versioning-metadata-recovery.md): Inspect versions, preserve metadata, or recover data after an incident.
<!-- catalog:references:end -->
