---
read_when: "Call supported Open Cloud endpoints through HttpService and handle retries"
last_reviewed: 2026-12-06
---

# Calling Open Cloud from in-experience

**Official sources:**
- https://create.roblox.com/docs/en-us/cloud-services/http-service
- https://create.roblox.com/docs/en-us/cloud-services/secrets
- https://create.roblox.com/docs/en-us/cloud/reference/rate-limits

A server script can call a supported subset of Open Cloud endpoints through `HttpService` without hosting an external proxy.

## Prerequisites and hard constraints

1. Enable **Allow HTTP Requests** in Experience Settings.
2. Store the API key in Roblox's **Secrets Store** and read it with `HttpService:GetSecret("APIKey")`. Never hardcode keys or call from client scripts.
3. **Allowed headers:** only `x-api-key` (must be a `Secret` datatype, not a string) and `content-type`. Send header names in lowercase (HTTP/2 is used automatically).
4. **URL restrictions:** `".."` is disallowed anywhere in URL path parameters (DataStore names or keys containing `..` cannot be accessed via `HttpService`). HTTPS only; ports below 1024 (except 80/443) and port 1194 are blocked.
5. **Do not apply IP allowlists** to keys used by game servers.

## Rate limits

- **2,500 Open Cloud requests/minute** per game server (separate from the 500 req/min general HTTP limit). Exceeding stalls requests for ~30 seconds and may fail `pcall` with `Number of Open Cloud requests exceeded limit`.
- Endpoint-level per-key-owner limits still apply across all callers.
- Open Cloud v2 Data Store calls also draw from the shared experience DataStore pool.

## Supported endpoint categories

- **Assets:** `GetAsset`, `ListAssetVersions`, `GetAssetVersion`
- **Bans/restrictions:** `ListUserRestrictions`, `GetUserRestriction`, `UpdateUserRestriction`, `ListUserRestrictionLogs`
- **Configs:** CreatorConfigs draft/publish/revision endpoints
- **Creator Store:** product CRUD and search
- **Data & Memory Stores:** Data Stores v2 (list, snapshot, entry CRUD, increment, revisions), Ordered Data Stores v2, Memory Stores (sorted maps, queues, hash maps, flush)
- **Groups:** get, memberships, roles, join requests, shout
- **Inventories & Users:** `ListInventoryItems`, `GetUser`, `GenerateUserThumbnail`
- **Monetization:** game pass and developer product configs
- **Notifications, Places & Universes:** `CreateUserNotification`, place/instance get/update, `PublishUniverseMessage`, `RestartUniverseServers`
- **Luau execution:** `CreateLuauExecutionSessionTask` (privileged)

Check the official `HttpService` doc for newly added endpoints before building an external proxy.

## Server request pattern

```lua
--!strict
local HttpService = game:GetService("HttpService")

local function callOpenCloud(method: string, path: string, body: any?): (boolean, any)
    local ok, response = pcall(function()
        return HttpService:RequestAsync({
            Url = `https://apis.roblox.com/cloud/v2/{path}`,
            Method = method,
            Headers = {
                ["content-type"] = "application/json",
                ["x-api-key"] = HttpService:GetSecret("APIKey"),
            },
            Body = if body ~= nil then HttpService:JSONEncode(body) else nil,
        })
    end)
    if not ok then
        warn("Open Cloud transport failed:", response)
        return false, response
    end
    if not response.Success then
        warn(`Open Cloud HTTP {response.StatusCode}: {response.StatusMessage}`)
        return false, response
    end
    return true, response
end
```

## Retry and operational rules

- Prefer `DataStoreService` and `MarketplaceService` for anything the engine API already handles.
- Retry safe reads by default; retry mutations only when endpoint idempotency is guaranteed (a transport error or 5xx can occur after the mutation committed).
- On HTTP 429, honor `retry-after`, then `x-ratelimit-reset`, before bounded exponential backoff. Retain the last response/error and never sleep after the final attempt.
- Batch requests where endpoints support it, validate all response data, and track volume/latency in **Creator Hub → Monitoring → Observability**.
