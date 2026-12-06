---
read_when: "Diagnose throttling, inspect budgets, or plan request and storage usage"
last_reviewed: 2026-12-06
---

# Limits, quotas, throttling, and error codes

**Official sources:**
- https://create.roblox.com/docs/en-us/cloud-services/data-stores/error-codes-and-limits
- https://create.roblox.com/docs/en-us/cloud/guides/data-stores/throttling (legacy Open Cloud v1 only)

## Experience-level request limits (per minute)

Shared across **all game servers and Open Cloud v2 Data Store callers** (legacy v1 `/datastores/v1/` paths retain separate fixed limits):

| Category | Standard & Ordered DataStores formula | Covered operations |
| --- | --- | --- |
| **Read** | `300 + concurrentUsers × 40` | `GetAsync`, `GetVersion*`, `BatchGetAsync` (N keys = N reads), read half of `UpdateAsync`, Open Cloud Get |
| **Write** | `300 + concurrentUsers × 20` | `SetAsync`, `IncrementAsync`, write half of `UpdateAsync`, Open Cloud Create/Update/Increment |
| **List** | `300 + concurrentUsers × 2` | `ListDataStoresAsync`, `ListKeysAsync`, `ListVersionsAsync`, `GetSortedAsync`, Open Cloud List |
| **Remove** | `300 + concurrentUsers × 40` | `RemoveAsync`, Open Cloud Delete / Undelete |

`UpdateAsync` consumes **both** a Read and a Write request. Rate-limit external Open Cloud v2 batch tools (fixed spacing or leaky bucket) so they do not starve live servers.

## Per-server defaults and tuning

Default per-minute server budgets (before calling `SetRateLimitForRequestType`):
- **Standard:** Read / Write / Remove = `60 + numPlayers × 40`; List = `5 + numPlayers × 2`.
- **Ordered:** Read = `60 + numPlayers × 40`; Write / Remove = **`30 + numPlayers × 5`**; List = `5 + numPlayers × 2`.

Call `DataStoreService:SetRateLimitForRequestType(requestType, baseLimit, perPlayerLimit)` **once at server startup** (cannot configure `UpdateAsync` directly; modern `Standard*`/`Ordered*` types allow up to base 10,000 and perPlayer 200). Note that Studio Run mode applies separate lower static limits—test rate limits in Team Create or a live test place.

Inspect remaining per-server budget with `DataStoreService:GetRequestBudgetForRequestType(requestType)` before batch loops. **Exception:** `Enum.DataStoreRequestType.OrderedList` always returns `0`; never block on it before calling `GetSortedAsync`.

```lua
--!strict
local DataStoreService = game:GetService("DataStoreService")

local function waitForBudget(requestType: Enum.DataStoreRequestType)
    while DataStoreService:GetRequestBudgetForRequestType(requestType) <= 0 do
        task.wait(1)
    end
end
```

For paginated listing (`ListKeysAsync`, `ListDataStoresAsync`), see [versioning-metadata-recovery.md](versioning-metadata-recovery.md#listing-keys-and-data-stores).

## Queues, per-key throughput, and storage limits

- **Request queue:** 30 requests per category; overflow drops immediately with 3xx or `*Throttled` errors.
- **Per-key throughput** (rolling 60-second window, rounded up per request to next KB): **25 MB/min read**, **4 MB/min write**. Exceeding triggers `KeyThrottled` or `DatastoreThrottled`.
- **Storage quota:** `500 MB + 1 MB × lifetime user count`, measured as **compressed latest-version size** (superseded versions and deleted keys excluded; stores marked for deletion via Open Cloud still count during their 30-day processing window). Never pre-compress values.

## Key error codes and handling

| Family | Examples | Cause & response |
| --- | --- | --- |
| **1xx validation** | `101 KeyNameEmpty`, `102 KeyNameLimit` (>50 chars), `103/104 ValueNotAllowed/CantStoreValue`, `105 ValueTooLarge` (>4 MB), `106/107` OrderedDataStore param errors | Permanent client/data bug—do **not** retry; fix input |
| **3xx / `*Throttled`** | `301`–`306`, `StandardWriteExperienceThrottled`, `OrderedReadGameServerThrottled`, `KeyThrottled` | Quota or queue exhausted—back off with jitter, wait for budget, reduce write frequency |
| **4xx access/shutdown** | `401/402` DataModel shutdown, `403 StudioAccessToApisNotAllowed`, `404` | Normal during `BindToClose` or missing Studio test setting; do not blindly retry permanent 403 |
| **Server/data errors** | `InvalidJson` (>400 JSON nesting levels), `DatastoreDeleted`, `KeyNotFound`, `InternalServerError` | Fix nesting for `InvalidJson`; for transient 5xx, retry reads and reconcile writes with `UseCache = false` |
| **Metadata errors** | `AttributeSizeTooLarge`, `UserIdLimitExceeded`, `AttributeFormatError` | Fix metadata size/format (`userIds` must be number array; metadata must be table) |

Monitor real-time request counts, status breakdowns, quota %, and storage bytes in **Creator Hub → Monitoring → Data Stores** (most recent ~3 minutes may be incomplete).
