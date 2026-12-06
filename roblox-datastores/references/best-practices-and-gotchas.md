---
read_when: "Design player profiles, session locking, saves, or deletion workflows"
last_reviewed: 2026-12-06
---

# Best practices and common gotchas

> Request-scheduling, serialization, and custom session-locking notes remain experimental pending a second human review. The suite does not ship a tested session-locking framework.

**Official sources:**
- https://create.roblox.com/docs/en-us/cloud-services/data-stores/best-practices
- https://create.roblox.com/docs/en-us/cloud-services/data-stores/player-data-purchasing#session-locking

## Data layout and quota hygiene

- **Fewer DataStores, cohesive per-player keys:** Treat a DataStore like a database table. Store a player's related state in one key (within the ~4 MB serialized limit) instead of scattering across dozens of stores or keys—fewer round-trips, atomic versions, simpler restores.
- **Organize with key prefixes:** Use prefixes like `profiles/User_1234` and filter with `ListKeysAsync("profiles/")` rather than creating per-player stores or relying on legacy scopes.
- **Do not pre-compress values:** Roblox compresses on write and counts compressed latest-version size toward `500 MB + 1 MB × lifetime users`.
- **Use MemoryStores for ephemeral data** and delete temporary/event DataStores promptly via Creator Hub Manager (**Mark for Deletion**), Batch Processor, or Open Cloud.
- **Rate-limit Open Cloud v2 jobs:** They share the experience request pool with live game servers.

## ProfileStore vs custom session locking

Concurrent writes happen routinely when a player teleports between places, rejoins quickly, or a server hangs during shutdown.

- **Use `ProfileStore` (community standard) when possible:** [ProfileStore](https://github.com/MadStudioRoblox/ProfileStore) (modern successor to ProfileService) handles session locking, cross-server steal recovery, `BindToClose`, autosave scheduling, and reconciliation out of the box. Verify its current version and license before adopting.
- **Custom session locking protocol (if rolling your own):** Store the lock token and expiry in the **same profile key's metadata or payload** and validate it inside the **same `UpdateAsync` transform** as the save. A lock in a separate key is not atomic with the write.
  1. Acquire a unique session token only when no active lock exists or the existing lease has expired.
  2. Every save and lease renewal must verify the stored token still matches this session. If ownership is lost, stop writing immediately—a later absent lock does not restore ownership.
  3. Keep autosave intervals comfortably shorter than the lease duration so normal throttling does not cause false expiry.
  4. Save and release ownership in one atomic `UpdateAsync`; reconcile ambiguous failures with `UseCache = false` before assuming release succeeded.
  5. Keep transforms pure (no yields, no side effects) and serialize in-server requests per key.

## Request scheduling and lifecycle

- **Stagger autosaves:** Randomize each player's initial autosave offset and add bounded jitter to periodic loops to prevent thundering herds.
- **Preserve per-key ordering:** Never let an older retried save overwrite a newer in-memory state.
- **Studio vs production:** Studio API access writes to the real backend of that experience—use a separate test universe. Studio Run mode enforces lower static limits than `SetRateLimitForRequestType`; test rate-limit behavior in Team Create or a live test experience.
- **`BindToClose`:** Roblox grants up to ~30 seconds on shutdown. Flush dirty profiles in parallel (bounded by budget), and expect occasional 4xx shutdown errors.
- **`OnUpdate` is deprecated:** Use `MessagingService` for cross-server pub/sub notifications.

## Caching and serialization gotchas

- **Per-instance cache:** Each `DataStore` object (distinct scope or `AllScopes` flag) maintains its own 4-second read cache. Writes on one instance do not invalidate another instance's cache.
- **Reconcile after write errors:** Always read with `DataStoreGetOptions.UseCache = false` before assuming a failed write did not commit.
- **Data shape:** Finite numbers only (Open Cloud represents legacy `inf`/`-inf`/`nan` as tagged JSON objects), valid UTF-8 strings, ≤ 400 JSON nesting levels. Validate shapes with `HttpService:JSONEncode` during development.

## Privacy and RTBF (Right to Erasure)

- Pass `userIds = { player.UserId }` on player-owned writes so keys can be attributed for erasure compliance.
- Subscribe to the Open Cloud `RightToErasureRequest` webhook or process deletion requests via Open Cloud / Batch Processor, including any pass-bonus or leaderboard keys.
- Never store secrets, API keys, or unnecessary PII in DataStores.
