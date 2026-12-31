---
name: roblox-open-cloud
description: "Use Roblox Open Cloud REST APIs externally or via in-experience HttpService. Use for API keys, OAuth 2.0, Secrets Store, webhooks, rate limits, and choosing REST versus engine APIs."
last_reviewed: 2026-12-10
---

# roblox-open-cloud

**Official sources:** https://create.roblox.com/docs/en-us/cloud, https://create.roblox.com/docs/en-us/cloud/auth/api-keys, https://create.roblox.com/docs/cloud/auth/oauth2-overview, https://create.roblox.com/docs/en-us/cloud-services/http-service, https://create.roblox.com/docs/en-us/cloud-services/secrets, https://create.roblox.com/docs/en-us/cloud/reference/rate-limits

Use Open Cloud (`https://apis.roblox.com/cloud/v2/...`, plus v1 paths such as Assets) for external automation (CI publishing, bulk migrations, RTBF cleanup, daily `SnapshotDataStores`, `RestartUniverseServers`) or operations the engine API does not expose. Use in-engine `DataStoreService` and `MarketplaceService` for normal gameplay.

## Auth, scopes, and key hygiene

- **API keys (`x-api-key`)** for your own automation; **OAuth 2.0** when acting on behalf of other Roblox users; avoid legacy cookie auth in production.
- **60-day auto-expiry:** keys unused or unmodified for 60 days auto-expire even without an expiration date. Diagnose 401/403s with `POST https://apis.roblox.com/api-keys/v1/introspect`.
- **Group isolation:** an API key inherits every resource its creator can access; use a dedicated least-privilege alt account for group automation, separate keys per app, and CIDR IP allowlists (omit IP allowlists for in-experience Roblox server calls because server IPs are dynamic).
- **Prefill links** (`https://create.roblox.com/dashboard/credentials?prefill=1&scope=...`) let tool docs pre-select permissions for a creator's own key, but using prefill links to request API keys from other Roblox users violates the Creator Third-Party App Policy (use OAuth 2.0 instead).
- **OAuth scope check:** some operations (such as Luau execution and place-instance APIs) mark OAuth scopes as first-party only in the OpenAPI spec; verify supported credentials per operation before designing around OAuth.

## In-experience calls (`HttpService`)

- Enable **Allow HTTP Requests** and load keys exclusively via `HttpService:GetSecret("KeyName")` (Secrets Store). Only `x-api-key` (must be a `Secret`, not a `string`) and `content-type` headers are allowed.
- **Constraints:** HTTPS only (ports <1024 blocked except 80/443; port 1194 blocked); `..` is disallowed anywhere in URL path parameters (DataStore keys containing `..` are unreachable from `HttpService`).
- **Limits:** **2,500 Open Cloud req/min per game server** (separate from the 500 req/min general HTTP limit; exceeding stalls for ~30s), plus per-key-owner limits. Open Cloud v2 DataStore endpoints **share the experience DataStore budget** with live servers, so rate-limit bulk external jobs so they do not throttle live players.
- **Retries:** retry safe reads (`GET`) by default, and mutations only with explicit endpoint idempotency. On HTTP 429, honor `retry-after`, then `x-ratelimit-reset`, before bounded exponential backoff; cap server-requested waits (e.g., 30s) rather than stalling threads indefinitely, and return the last response/error.

## Endpoint gotchas and webhooks

- **Experience notifications (`CreateUserNotification`):** nest `join_experience` and `analytics_data` inside `payload`, with `source` at the top level. Set `payload.scheduleTime` (future UTC, ISO 8601; a past time returns 400) to schedule one: at most 3 pending per user per experience, with opt-in and daily limits rechecked at delivery. Cancel with `POST /cloud/v2/notifications/{id}:cancel` and check consent with `GET /cloud/v2/notification-opt-in`. Reads need `user.user-notification:read`; creating and canceling need `user.user-notification:write`. Source: https://create.roblox.com/docs/production/promotion/experience-notifications
- **Targeted experiments (Configs):** experiments started after November 17, 2026 keep enrolled players' assignment across sessions; earlier experiments re-evaluate per session.
- **Luau execution (`CreateLuauExecutionSessionTask`):** runs code against a place/universe; treat as privileged.
- **Webhooks:** subscription webhooks cover `cancelled`, `purchased`, `refunded`, `renewed`. The separate **Transaction Refunded** trigger covers developer products, passes, private servers, and paid access (not subscriptions). Roblox revokes refunded passes automatically, but you must revoke refunded developer-product benefits in your own player data.

## Scripts

- `scripts/OpenCloudRequest.luau`: reviewed in-experience `HttpService` wrapper using `GetSecret`, method-aware retries, `retry-after`/`x-ratelimit-reset` handling (capped at 30s), and clean error reporting.

<!-- catalog:references:start -->
## Reference index

- [auth-and-keys.md](references/auth-and-keys.md): Configure API keys, OAuth, scopes, or key rotation.
- [calling-from-in-experience.md](references/calling-from-in-experience.md): Call supported Open Cloud endpoints through HttpService and handle retries.
<!-- catalog:references:end -->
