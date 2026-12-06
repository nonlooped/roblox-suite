---
read_when: "Review monetization restrictions, paid random items, or purchase security"
last_reviewed: 2026-12-06
---

# Rules, policies, and security for game passes

> Studio mock-purchase and free-trial notes remain experimental pending a second human review.

**Official sources:**
- https://create.roblox.com/docs/en-us/production/monetization/passes
- https://create.roblox.com/docs/en-us/production/monetization/robux-transfers
- https://create.roblox.com/docs/en-us/reference/engine/classes/MarketplaceService

## 2026 policy and API changes

- **Cross-experience sales disabled (May 30, 2026):** You cannot sell a pass or developer product owned by Experience A inside Experience B. Sales on an experience's own details page remain supported.
  - **Studio caveat:** Studio mock purchases do not enforce same-experience ownership checks. A cross-experience prompt can appear to succeed in Studio and fail in production even if you own both experiences. Verify every prompted ID belongs to the current experience before publishing.
- **Robux Transfers API:** Replaces cross-experience pass donations. Call `MarketplaceService:PromptRobuxTransferAsync(sender, receiverUserId, amount)` from the **server** (`RunContext.Server`). Only **Roblox Plus** subscribers can send, amount must be **10–500 Robux**, and sender cannot equal receiver. Recipient gets **90%**, experience gets **10%** (DevEx-eligible), Roblox takes **0%**. Process both `Enum.ReceiptType.RobuxTransferSender` and `RobuxTransferReceiver` via `MarketplaceService:BindReceiptHandler`, returning `Enum.ReceiptDecision.Processed` or `NotProcessedYet`. Granting perks on receipt is permitted by Roblox; omitting rewards is an optional anti-abuse choice.
- **Timed purchase options deprecated:** `GetProductInfoAsync` no longer returns `TimedOptions`, and passing `Enum.PurchaseOption.TimedOption` to `PromptBulkPurchase` throws an error. Use `Enum.PurchaseOption.Permanent` or omit `PurchaseOptions`.

## Paid Random Items and regional compliance

Before offering any paid randomized virtual item (loot boxes, gacha, crates), query `PolicyService:GetPolicyInfoForPlayerAsync(player)` on the server and respect:
- `ArePaidRandomItemsRestricted`: if `true`, hide and block all paid random item flows (whether Robux or Robux-bought currency).
- `IsPaidItemTradingAllowed`: if `false`, disable trading of paid items for that player.

See [policyservice.md](policyservice.md) for all policy flags.

## Security rules

1. **Prompt on client; verify and grant on server.** Never trust a client Remote claiming a purchase completed.
2. **Separate access from ownership.** Use `UserOwnsGamePassAsync` at the point of use and `GetPassOwnershipAsync(...).Owned` before any permanent one-time award. See [purchase-flow-and-granting.md](purchase-flow-and-granting.md).
3. **`pcall` every Marketplace and Policy call.** Network and throttling failures happen in production.
4. **Assign `ProcessReceipt` once globally** for developer products, and return `PurchaseGranted` only after durable fulfillment succeeds (or `NotProcessedYet` on failure so Roblox retries).
5. **Never hardcode Robux prices** in UI—read live prices via `GetProductInfoAsync` so regional pricing and price optimization work.
6. **Do not persist live entitlement.** Treat pass/subscription access as runtime state. Store only an atomic deduplication record for intentional one-time bonuses, and include those keys in Right to Erasure (RTBF) deletion workflows (see [roblox-datastores](../../roblox-datastores/SKILL.md)).
7. **Capability requirements:** Publish the experience where required; enable **Studio Access to API Services** only for APIs that require it and only on a dedicated test experience.
8. **Donation/tipping hardening:** Experiences using `PromptRobuxTransferAsync` should rate-limit prompts, validate `receiverUserId`/`amount`, and monitor for alt-account abuse.
