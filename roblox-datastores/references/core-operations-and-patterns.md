---
read_when: "Implement reads, writes, transforms, or error recovery"
last_reviewed: 2026-12-06
---

# Core operations and patterns

> Non-finite-number serialization notes remain experimental pending a second human review.

**Official sources:**
- https://create.roblox.com/docs/en-us/cloud-services/data-stores
- https://create.roblox.com/docs/en-us/cloud-services/data-stores/versioning-listing-and-caching
- https://create.roblox.com/docs/en-us/cloud/guides/data-stores#non-finite-numbers

All DataStore methods yield, run **server-only**, and must be wrapped in `pcall`. `DataStore` inherits from `GlobalDataStore`.

## Core methods

- **`GetAsync(key, options?: DataStoreGetOptions)`** → `(value, DataStoreKeyInfo?)`
  - Uses a 4-second per-instance cache by default (cache hits do not consume read budget).
  - Pass `options.UseCache = false` to bypass cache when reconciling write failures or loading freshly transferred teleport state.
  - With `AllScopes = true`, pass `"scope/key"`.
- **`BatchGetAsync(keys: {string})`** (on `OrderedDataStore`) → `{ [string]: { value: number } }`
  - Fetches multiple ordered entries in one request; each key consumes one `OrderedRead` budget; missing keys are omitted from the returned table.
- **`SetAsync(key, value, userIds?, options?: DataStoreSetOptions)`** → `versionId`
  - Last-write-wins; consumes write budget only. Unsafe for contended player data.
  - Pass `userIds` and `options:SetMetadata(...)` on **every** write—omitting metadata clears it.
- **`UpdateAsync(key, transform)`** → `(newValue, DataStoreKeyInfo?)`
  - Atomic read-modify-write for contended keys. Consumes **both** read and write budgets.
  - Transform signature: `function(currentValue, keyInfo?) return newValue, userIds?, metadata? end`. Return `nil` to cancel without writing.
  - **Must be pure and non-yielding:** Roblox re-invokes the transform on conflict. Never call yielding APIs or mutate external state inside it, and return existing `keyInfo:GetUserIds()` / `keyInfo:GetMetadata()` unless intentionally changing them.
- **`IncrementAsync(key, delta?, userIds?, options?)`** → `newTotal`
  - Atomic integer counter (`delta` defaults to `1`). Does not accept `userIds` on `OrderedDataStore`. Never automatically replay after an ambiguous failure.
- **`RemoveAsync(key)`** → `(oldValue, DataStoreKeyInfo?)`
  - Creates a tombstone on standard `DataStore` (subsequent `GetAsync` returns `nil`; historical versions stay queryable for ~30 days). Permanent delete on `OrderedDataStore`.

## Serialization rules

DataStores persist JSON internally. Allowed types: `nil`, `boolean`, finite `number`, valid UTF-8 `string`, `buffer`, and tables of those (≤ 400 JSON nesting levels; ~4 MB serialized limit, else error `105 ValueTooLarge`).

- Disallowed: functions, metatables, `Instance`s, Roblox userdata (`Vector3`, `CFrame`, `Color3`), cycles, invalid UTF-8 bytes.
- Avoid sparse numeric arrays or mixed numeric/string table keys—JSON coercion turns numeric dictionary keys into strings.
- Existing `inf`/`-inf`/`nan` values are returned by Open Cloud as tagged objects (`{"m": null, "t": "numeric", "v": "inf"}`); keep new data strictly finite.
- `HttpService:JSONEncode` is a helpful dev sanity check, not a complete proof of DataStore validity (still verify finiteness, UTF-8, nesting depth, and byte size).

## Handling uncertain writes

1. Wrap every call in `pcall` and classify the error (throttle, shutdown, validation, transient).
2. Retry **reads** with capped exponential backoff and jitter.
3. Treat any **errored write** as **`unknown`**, not rejected—reconcile with `GetAsync(key, { UseCache = false })` before deciding whether to retry or compensate.
4. Only replay a write when the caller proves full idempotency (for example, checking a deduplication receipt ID inside `UpdateAsync`).
5. Return explicit `committed`, `rejected`, or `unknown` statuses (as demonstrated in `scripts/SafeDataStore.lua`).
