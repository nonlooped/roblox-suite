---
name: roblox-open-cloud
description: "Use Roblox Open Cloud for external automation or supported in-experience HTTP calls. Covers API keys, OAuth, scopes, Secrets Store, webhooks, rate limits, and choosing REST versus engine APIs."
last_reviewed: 2026-12-06
---

# roblox-open-cloud

> Open Cloud refund-trigger, place-publishing scope, and Luau-execution OAuth notes remain experimental pending a second human review.

**Official sources:**
- https://create.roblox.com/docs/en-us/cloud
- https://create.roblox.com/docs/en-us/cloud/auth/api-keys
- https://create.roblox.com/docs/en-us/cloud/auth/oauth2-overview
- https://create.roblox.com/docs/en-us/cloud-services/http-service
- https://create.roblox.com/docs/en-us/cloud-services/secrets
- https://create.roblox.com/docs/en-us/cloud/reference/rate-limits

Open Cloud is Roblox's REST API surface (`https://apis.roblox.com/cloud/v2/...` plus `assets/v1`) for external automation, CI/CD, bulk ops, and a supported subset of server-side `HttpService` calls.

## Choose Engine API vs Open Cloud

| Task | Use |
| --- | --- |
| Live player saves, leaderboards, or purchase prompts | Engine API (`DataStoreService`, `MarketplaceService`) |
| Bulk DataStore migration, RTBF deletion, or pre-deploy snapshot | Open Cloud Data Stores v2 (`SnapshotDataStores`, entries CRUD) |
| CI/CD place publishing, asset uploads, or server restarts | Open Cloud (`PATCH /assets/v1/assets/{placeId}`, Assets API, `RestartUniverseServers`) |
| Group role updates, bans, or universe messages from a game server | In-experience `HttpService` + Secrets Store |
| External notifications or real-time subscription/refund events | `CreateUserNotification` + Open Cloud webhooks |

## Authentication and key hygiene

- **API keys (`x-api-key`)** for your own automation/CI/CD; **OAuth 2.0** for apps acting on behalf of other Roblox users; **never use legacy cookie auth** in production.
- **60-day auto-expiry:** Keys unused or unmodified for 60 days auto-expire even without an expiration date. Diagnose failures with `POST https://apis.roblox.com/api-keys/v1/introspect`.
- **Group resources vs place publishing:** Use a dedicated alternate Roblox account for group automation keys so leaks stay isolated. **Exception:** place publishing (`universe:publish`) requires a **user-owned** API key—group-owned keys cannot be granted `universe:publish`.
- **Never store keys in source or scripts.** Use a secrets manager externally or Roblox's Secrets Store (`HttpService:GetSecret`) in-experience. Never use API-key prefill links to request keys from other users (use OAuth 2.0).

Read [auth-and-keys.md](references/auth-and-keys.md) for key creation, prefill links, scopes, OAuth review requirements, and rotation.

## Critical rate limits and constraints

- **Data Stores v2 share experience budgets:** Open Cloud `/cloud/v2/.../data-stores` and `ordered-data-stores` share the same experience-level request pools as live game servers. Rate-limit external batch jobs or they will throttle live players. Legacy v1 (`/datastores/v1/`) fixed limits apply only to v1 paths.
- **In-experience `HttpService` limits:** 2,500 Open Cloud requests/minute per game server (separate from the 500/min general HTTP limit). Only `x-api-key` (must be a `Secret`, never a string) and `content-type` headers are allowed; `..` is disallowed in URL path parameters; HTTPS only (ports < 1024 except 80/443 and port 1194 blocked).
- **Retry discipline:** Wrap calls in `pcall`. Retry safe reads by default; retry mutations only with explicit endpoint idempotency. On HTTP 429, honor `retry-after`, then `x-ratelimit-reset`, before bounded exponential backoff. Never sleep after the final attempt.

Read [calling-from-in-experience.md](references/calling-from-in-experience.md) for supported in-experience endpoints and Luau request patterns.
Read [endpoints-and-webhooks.md](references/endpoints-and-webhooks.md) for the v2 endpoint map, place publishing/Assets gotchas, notifications nesting, and refund/subscription webhooks.

## Scripts

- `scripts/OpenCloudRequest.lua`: reviewed in-experience HTTP wrapper with `Secret` auth, header-aware 429 retry, and opt-in mutation idempotency.

<!-- catalog:references:start -->
## Reference index

- [auth-and-keys.md](references/auth-and-keys.md): Configure API keys, OAuth, scopes, or key rotation.
- [calling-from-in-experience.md](references/calling-from-in-experience.md): Call supported Open Cloud endpoints through HttpService and handle retries.
- [endpoints-and-webhooks.md](references/endpoints-and-webhooks.md): Map Open Cloud v2 endpoints, place publishing permissions, or webhook triggers.
<!-- catalog:references:end -->
