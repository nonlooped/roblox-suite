---
read_when: "Inspect versions, preserve metadata, or recover data after an incident"
last_reviewed: 2026-12-06
---

# Versioning, metadata, and recovery

> Data store deletion-cache notes remain experimental pending a second human review.

**Official sources:**
- https://create.roblox.com/docs/en-us/cloud-services/data-stores/versioning-listing-and-caching
- https://create.roblox.com/docs/en-us/cloud-services/data-stores/data-stores-manager

## How automatic versioning works

Standard `DataStore` writes (`SetAsync`, `UpdateAsync`, `IncrementAsync`) create hourly version snapshots:
- First write in a UTC hour creates a new version; additional writes in the same UTC hour overwrite that hour's snapshot.
- Superseded versions expire ~30 days after being replaced; the current version never expires.
- `RemoveAsync` writes a tombstone current version (`GetAsync` returns `nil`) while keeping prior versions recoverable for ~30 days.
- `OrderedDataStore` has **no versioning**.
- `RemoveVersionAsync` is **deprecated**—retain version history for recovery instead of manually purging versions.

## KeyInfo and metadata preservation

Reads return `(value, DataStoreKeyInfo?)` with `Version`, `CreatedTime`, `UpdatedTime`, `GetUserIds()`, and `GetMetadata()`.

**Metadata rule:** Supply `userIds` and metadata on **every** write (including inside `UpdateAsync` transforms). Omitting them clears existing metadata. Storing a `schemaVersion` field in metadata makes rollback compatibility obvious.

## Listing keys and data stores

`DataStoreService:ListDataStoresAsync(prefix?, pageSize?, cursor?)` and `DataStore:ListKeysAsync(prefix?, pageSize?, cursor?, excludeDeleted?)` return `DataStoreListingPages` (consuming `StandardList` budget):

```lua
--!strict
local function listAllKeys(store: DataStore, prefix: string?): { string }
    local keys: { string } = {}
    local ok, pages = pcall(function()
        return store:ListKeysAsync(prefix, 50)
    end)
    if not ok then
        warn("ListKeysAsync failed:", pages)
        return keys
    end
    while true do
        for _, entry in pages:GetCurrentPage() do
            table.insert(keys, entry.KeyName)
        end
        if pages.IsFinished then
            break
        end
        local nextOk = pcall(function()
            pages:AdvanceToNextPageAsync()
        end)
        if not nextOk then
            break
        end
    end
    return keys
end
```

## Incident recovery (revert to a prior timestamp)

Use `GetVersionAtTimeAsync(key, unixTimestampMillis)` or `ListVersionsAsync(key, Enum.SortDirection.Descending, nil, maxTimeMillis)` to locate a clean version, read it with `GetVersionAsync`, and write it back as the new current version:

```lua
--!strict
local incidentTime = DateTime.fromUniversalTime(2026, 11, 1, 14, 30)

local ok, pages = pcall(function()
    return store:ListVersionsAsync(key, Enum.SortDirection.Descending, nil, incidentTime.UnixTimestampMillis)
end)
if ok then
    local items = pages:GetCurrentPage()
    if #items > 0 then
        local readOk, value, info = pcall(function()
            return store:GetVersionAsync(key, items[1].Version)
        end)
        if readOk and info then
            local opts = Instance.new("DataStoreSetOptions")
            opts:SetMetadata(info:GetMetadata() or {})
            local writeOk, err = pcall(function()
                store:SetAsync(key, value, info:GetUserIds() or {}, opts)
            end)
            if not writeOk then
                warn("Restore SetAsync failed:", err)
            end
        end
    end
end
```

Before risky schema changes or migrations, trigger an Open Cloud `SnapshotDataStores` backup.

## Data Stores Manager and deletion caveats

In **Creator Hub → Configurations → Data stores manager** (requires View/Edit/Delete Data Stores or group **Edit experiences** permission):
- Browse stores/keys by prefix, compare versions side-by-side, and **Revert** a key to an earlier version (writes a new current version).
- **Restore** undeletes a data store marked for deletion—it does **not** revert an individual key's value. To restore a deleted key during its cooldown, write to it with `UpdateAsync` (Engine API) or `UpdateDataStoreEntry` (Open Cloud).
- **Deletion cache caveat:** Marking a data store for permanent deletion does not immediately block traffic; backend caches can allow reads for up to **24 hours** and writes for several minutes. Never treat deletion as an immediate access-control lock.
