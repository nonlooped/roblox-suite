---
read_when: "Audit player data loading and saving, session locking, item duplication, or shutdown saves"
last_reviewed: 2026-12-10
---

# DataStore, session, and concurrency bugs

Sources: [data stores](https://create.roblox.com/docs/cloud-services/data-stores), [best practices](https://create.roblox.com/docs/cloud-services/data-stores/best-practices), [error codes and limits](https://create.roblox.com/docs/cloud-services/data-stores/error-codes-and-limits), [player data and purchasing (session locking)](https://create.roblox.com/docs/cloud-services/data-stores/player-data-purchasing#session-locking), [versioning, listing, and caching](https://create.roblox.com/docs/cloud-services/data-stores/versioning-listing-and-caching), [memory stores](https://create.roblox.com/docs/cloud-services/memory-stores). Correct patterns live in roblox-datastores.

Persistence bugs rarely show in Studio. They appear under concurrency (two servers touching one key), failure (throttling, outages, shutdowns), and timing (rejoining fast, teleporting mid-save). Audit by walking one player's profile through its whole lifecycle and asking what happens when each call fails or runs twice.

## Locate the persistence layer

```sh
rg -n 'GetDataStore|GetOrderedDataStore|GetGlobalDataStore|MemoryStoreService' .
rg -n ':(GetAsync|SetAsync|UpdateAsync|IncrementAsync|RemoveAsync)\(' .
rg -n 'PlayerAdded|PlayerRemoving|BindToClose|CharacterRemoving' .
```

Identify: the store names and key format, the load function, every save call site, the autosave loop, the `PlayerRemoving` path, the `BindToClose` path, and every place that mutates currency or inventory. Projects often have two persistence layers (an old one still saving a subset of fields); find both.

## Lifecycle walk

| Stage | Finding | Why it loses or duplicates data |
| --- | --- | --- |
| Load | Load failure falls back to default data, and the session can later save | **The most damaging common bug.** `local ok, data = pcall(store.GetAsync, store, key); data = data or DEFAULT` treats an outage as a new player, then the next save overwrites the real profile with defaults. The session must mark the profile as not loaded and refuse to save (or kick the player) when the load fails. |
| Load | No retry on transient read failure | One throttled read becomes a kick or a blank profile. Bounded retries with backoff are expected. |
| Load | Key built from `player.Name` | Names change; data is orphaned or claimed by someone who takes the old name. Keys should use `UserId`. |
| Load | Profile shape not reconciled | New fields missing from old profiles cause `nil` arithmetic errors later, often inside a save or purchase path. |
| Session | No session lock or ownership check | Player leaves server A and joins server B before A's final save lands. B loads the old value, A then writes, and B's later save overwrites A's. Items traded or bought in A are lost, or items given away in A reappear in B (duplication). |
| Session | Lock in a separate key from the profile | The lock check and the profile write are not atomic. The ownership check must happen in the same `UpdateAsync` transform that writes the profile. |
| Session | Lock never expires, or expires faster than autosave | A crashed server locks the player out forever, or routine save delays let a second server take over while the first still writes. |
| Save | `SetAsync` for player profiles or shared counters | Blind overwrite with no read of the current value; any concurrent writer is lost. Use `UpdateAsync` and check ownership inside the transform. |
| Save | `GetAsync` then `SetAsync` to modify a value | Read-modify-write race across servers. |
| Save | `UpdateAsync` transform yields, has side effects, or depends on mutable outside state | Transforms can run more than once; `task.wait`, remote fires, currency grants, or nested DataStore calls inside them misbehave. |
| Save | Transform returns `nil` unintentionally | Returning `nil` cancels the write. A transform that returns `nil` on any error path silently drops saves. |
| Save | Metadata or `userIds` not passed through | `UpdateAsync` can return user IDs and metadata; dropping them breaks right-to-erasure tracking and any metadata-based lock. |
| Save | Saving on every change (each coin, each remote) | Burns write budget; throttling then drops important saves. Saves should be batched by autosave and lifecycle events. |
| Save | Autosave loop with fixed interval and no jitter, started per player | Many servers and players hit the backend in sync; each player loop also leaks if not stopped on leave. |
| Save | No `pcall`, or unbounded `repeat ... until ok` with no wait | One error kills the save thread; tight retry loops exhaust the queue and throttle every other request on the server. |
| Save | Failed write treated as definitely failed | A failed `SetAsync`, `UpdateAsync`, or `IncrementAsync` may have applied. Replaying `IncrementAsync` double counts. Reconcile with an uncached read before retrying non-idempotent writes. |
| Leave | `PlayerRemoving` saves before the load finished | A player who leaves during load triggers a save of the default or partial profile. Saves must require a loaded flag. |
| Leave | Profile cache not cleared after the final save | Memory leak, and a later rejoin to the same server may reuse stale state. |
| Shutdown | No `game:BindToClose` | Players still in the server when it closes lose everything since the last autosave. |
| Shutdown | `BindToClose` saves players one at a time with yields | The shutdown grace window is about 30 seconds; sequential saves can run out. Save in parallel threads and wait for all of them, bounded. |
| Shutdown | `BindToClose` and `PlayerRemoving` both save without coordination | Two concurrent writes for the same key; harmless with an ownership-checked `UpdateAsync`, harmful with `SetAsync` or non-idempotent increments. |

## Serialization and limits

- Values that DataStores cannot store: `Instance`, `Vector3`, `CFrame`, `Color3`, functions, tables with metatables, cyclic tables, mixed or sparse arrays, `NaN` and `inf`, and invalid UTF-8. Look for profiles that hold these directly. The write errors or loses entries, often only for some players.
- Keys longer than 50 characters, values approaching the per-key size cap, and deeply nested tables.
- `OrderedDataStore` written with non-integer values.
- Large profiles saved frequently can hit per-key throughput limits even when request budgets are fine.

## Cross-server trades and transfers

Any operation that moves value between two players' profiles is two writes to two keys; there is no multi-key transaction. Check for:

- Item removed from A and added to B in separate saves, with a crash or failure window between them. Look for an escrow record, a trade ID stored in both profiles, or a single ledger key that both sides reconcile against.
- Trades allowed while either player's profile is not loaded or not locked by this server.
- Trade confirmation decided on the client, or trade contents sent by the client at confirmation time rather than read from server state.
- Mail or gift systems that write directly into another user's profile key from a server that does not own that profile's session.

## MemoryStore, caching, and messaging

- MemoryStore used for data that must survive. It is volatile; check what happens when an entry expires.
- MemoryStore writes with long expirations on high-churn keys (per-player or per-match entries that are never removed), causing memory quota growth.
- `GetAsync` immediately after another server wrote the key (teleport handoff, cross-server mail) without `DataStoreGetOptions.UseCache = false`; the 4-second per-server cache can return stale data.
- `GlobalDataStore:OnUpdate` (deprecated) used for cross-server signalling.
- `MessagingService` used as the only record of a value change (for example, broadcasting a gift and applying it only in the receiving server). Messages are notifications; the authoritative change should already be persisted.

## Studio and operational findings

- Studio API access enabled on the production experience (writes from Studio playtests hit live data).
- Test or migration scripts in the place that write or remove keys (`RemoveAsync` loops, wipes) and could run in production.
- `SetRateLimitForRequestType` called repeatedly or in hot paths instead of once at startup.
- No logging of save failures, so data loss is invisible until players report it.

## Verification

- For each finding, quote the code for the failure path and describe the timeline that triggers it (for example: "server A autosave at t=0 throttled; player leaves at t=1; server B loads at t=2 with cached value").
- In a test experience, failure paths can be exercised by injecting errors around the DataStore wrapper (a test-only flag that forces the load `pcall` to fail) and confirming the session refuses to save. Do not inject failures in production code paths that ship.
- Multi-server races need two servers (Team Test or a published test experience); Studio solo playtests do not reproduce them. When you cannot reproduce, rate confidence as Likely and say which timeline you reasoned through.
