---
read_when: "Map Open Cloud v2 endpoints, place publishing permissions, or webhook triggers"
last_reviewed: 2026-12-06
---

# Open Cloud endpoints and webhooks

> Place-publishing scope notes, Luau-execution OAuth scope notes, and Transaction Refunded webhook notes remain experimental pending a second human review.

**Official sources:**
- https://create.roblox.com/docs/en-us/cloud
- https://create.roblox.com/docs/en-us/cloud/guides/usage-place-publishing
- https://create.roblox.com/docs/en-us/cloud/guides/usage-assets
- https://create.roblox.com/docs/en-us/cloud/guides/experience-notifications
- https://create.roblox.com/docs/en-us/cloud/webhooks/webhook-notifications
- https://create.roblox.com/docs/en-us/cloud-services/data-stores/error-codes-and-limits

## Core endpoint surfaces

Base URL: `https://apis.roblox.com/cloud/v2/...` (plus `https://apis.roblox.com/assets/v1/...` for asset uploads and place publishing).

### Data Stores, Ordered Data Stores, and Memory Stores

- **Data Stores v2** (`/cloud/v2/universes/{universe_id}/data-stores/...`): `ListDataStores`, `SnapshotDataStores`, entry CRUD/increment/revisions (including scoped paths). Shares the experience-level request pool with live game servers—rate-limit external jobs (fixed spacing or leaky bucket). Legacy v1 (`/datastores/v1/`, `/ordered-data-stores/v1/`) fixed limits on the [throttling guide](https://create.roblox.com/docs/en-us/cloud/guides/data-stores/throttling) apply only to v1 paths.
- **Ordered Data Stores v2** (`/cloud/v2/universes/{universe_id}/ordered-data-stores/...`): list, CRUD, increment; same shared experience budget model.
- **Memory Stores v2** (`/cloud/v2/universes/{universe_id}/memory-stores/...`): sorted maps, queues, hash maps, and `FlushMemoryStore` (clears every structure in the selected `LIVE` or `TEST` scope—never use for single-item cleanup).

### Places, Universes, and Assets

- **Place publishing** (`PATCH https://apis.roblox.com/assets/v1/assets/{placeId}`):
  - Set `assetType = "Place"` and `published = true` to publish (requires **`universe:publish`**).
  - Save without publishing (`published = false`) requires **`universe-places:write`**.
  - **Key ownership requirement:** Must use a **user-owned** API key; group-owned keys cannot be granted `universe:publish`.
- **Universes:** `GetUniverse`, `UpdateUniverse`, `PublishUniverseMessage` (external `MessagingService`), `RestartUniverseServers`.
- **Assets API** (`/assets/v1/assets`): Upload textures with `assetType = "Image"`, not `"Decal"`, when scripts will reference the returned `assetId` (for example, `Decal.ColorMapContent` via `Content.fromAssetId()`). Uploading a `Decal` creates a separate image asset; Studio's Properties window auto-converts decal IDs, but scripts do not.

### Groups, Users, Moderation, and Monetization

- **Groups:** `GetGroup`, memberships CRUD, roles, join requests, shout.
- **Users & Inventories:** `GetUser`, `GenerateUserThumbnail`, `ListInventoryItems`.
- **Moderation:** `ListUserRestrictions`, `GetUserRestriction`, `UpdateUserRestriction` (place or universe scope), `ListUserRestrictionLogs`.
- **Monetization:** Game pass and developer product config CRUD/listing, subscription management.

### Notifications, Configs, Experiments, and Luau Execution

- **Experience notifications (`CreateUserNotification`):** Place `join_experience` and `analytics_data` inside `payload`, not at top level; keep `source` at top level.
- **Configs & Experiments:** CreatorConfigs (`GetConfigRepositoryValues`, draft/publish/revision). [Targeted experiments](https://create.roblox.com/docs/en-us/production/experiments#per-session-evaluation) started after **November 17, 2026** keep enrolled players' assignments across sessions even if eligibility changes (earlier experiments re-evaluate per session).
- **Luau execution (`CreateLuauExecutionSessionTask`):** Executes Luau against a universe/place; treat as highly privileged. Its OAuth scopes (and place-instance scopes) are first-party only in the OpenAPI spec—verify credential support before relying on OAuth.

## Webhooks

Configure webhook endpoints in **Creator Hub → Configurations → Webhooks**. Every payload includes `NotificationId` (deduplicate on this), `EventType`, `EventTime`, and `EventPayload`.

Supported trigger families:
- **Subscription:** `Subscription Purchased`, `Renewed`, `Resubscribed`, `Cancelled`, `Refunded`. Preferred over polling `GetUserSubscriptionPaymentHistoryAsync`.
- **Compliance:** `RightToErasureRequest` (includes `UserId` and `GameIds` for RTBF DataStore cleanup).
- **Commerce:** `Commerce Product Order Paid` (deduplicate on order ID) and `Refunded`.
- **Transaction Refunded (non-subscriptions):** Covers developer products, passes, private servers, and paid access. `EventPayload` includes buyer, product type/ID, original product price in Robux (not necessarily what the buyer paid), universe/place, transaction/receipt ID, and refund time. Roblox auto-revokes refunded passes/avatar items, but **your code must remove refunded developer product benefits** from player data. Verify payload fields on a test purchase before deploying.
