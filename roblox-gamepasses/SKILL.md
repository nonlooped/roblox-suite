---
name: roblox-gamepasses
description: "Implement Roblox game passes, developer products, subscriptions, and Robux transfers. Use for purchase prompts, server-side fulfillment, ownership checks, recurring benefits, and monetization policy."
last_reviewed: 2026-12-06
---

# roblox-gamepasses

> Free-trial guidance, `PassPurchaseHelper.lua`, and December 2026 policy updates remain experimental pending a second human review and published-experience verification.

**Official sources:**
- https://create.roblox.com/docs/en-us/production/monetization/passes
- https://create.roblox.com/docs/en-us/production/monetization/subscriptions
- https://create.roblox.com/docs/en-us/production/monetization/robux-transfers
- https://create.roblox.com/docs/en-us/creator-rewards
- https://create.roblox.com/docs/en-us/reference/engine/classes/MarketplaceService

Prompt purchases on the client; verify ownership and grant benefits on the server. Use [roblox-datastores](../roblox-datastores/SKILL.md) only to deduplicate intentional one-time awards, never to mirror live pass or subscription entitlement.

## Choose a monetization primitive

| Primitive | Use when | Server fulfillment / check |
| --- | --- | --- |
| **Game Pass** | One-time permanent unlock or access (subject to revocation/refunds; optional free trial) | `UserOwnsGamePassAsync` for active access; `GetPassOwnershipAsync(...).Owned` for paid ownership |
| **Developer Product** | Repeatable consumable (currency, boosts, revives) | `MarketplaceService.ProcessReceipt` (assign **once** globally; return `PurchaseGranted` or `NotProcessedYet`) |
| **Subscription** | Auto-renewing monthly benefit (string IDs like `"EXP-11111111"`) | `GetUserSubscriptionStatusAsync` (server-only) + `Players.UserSubscriptionStatusChanged` |
| **Robux Transfer** | Player-to-player donations/tips (Roblox Plus senders only, 10–500 Robux) | Server-only `PromptRobuxTransferAsync` + `BindReceiptHandler` (`90%` recipient, `10%` experience, `0%` Roblox fee) |
| **Private (VIP) Server** | Player-owned private instance | `PromptVIPServerPurchase(player)` (callable from `Script` or `LocalScript`; returns immediately without purchase result) |

## Pass ownership, free trials, and display

Free trials for enabled passes rolled out **December 2, 2026** (off by default on new passes):

- Use `GetPassOwnershipAsync(player, passId).Owned` for paid ownership, permanent one-time bonuses, and the shop's **Owned** state so trial users can still buy.
- Use `UserOwnsGamePassAsync(userId, passId)` as a point-of-use access check; it returns `true` for both owners and active trials. Do not cache it for the session or save it to DataStores.
- Treat `PromptGamePassPurchaseFinished` (`wasPurchased == true`) only as a trigger to recheck on the server—a trial start also fires success.
- Fetch dynamic names, descriptions, and regional prices with `MarketplaceService:GetProductInfoAsync(id, Enum.InfoType.GamePass)`. Never hardcode Robux prices in UI.
- **Deprecated:** `TimedOptions` / `Enum.PurchaseOption.TimedOption` are deprecated; passing `TimedOption` to `PromptBulkPurchase` throws an error.

Read [purchase-flow-and-granting.md](references/purchase-flow-and-granting.md) for the server verification pattern and test cases.

## Product recommendations and promotions

- `MarketplaceService:RankProductsAsync(identifiers)` (up to 50 `{InfoType, Id}` items) and `RecommendTopProductsAsync({Enum.InfoType.GamePass, Enum.InfoType.Product})` return personalized rankings; call once at join.
- Buy Robux page promotions require a thumbnail, Community Standards compliance, non-random-item status, and (if on sale) a 50–800 Robux price.

## Policy and security rules

- **Cross-experience sales disabled (May 30, 2026):** Experiences cannot sell another experience's passes or developer products. Note that Studio mock purchases do not enforce same-experience ownership—verify IDs before publishing.
- **Paid random items and regional gating:** Check `PolicyService:GetPolicyInfoForPlayerAsync(player)` per player (`ArePaidRandomItemsRestricted`, `IsPaidItemTradingAllowed`, `IsEligibleToPurchaseSubscription`, `IsEligibleToPurchaseCommerceProduct`) before showing gated offers. See [policyservice.md](references/policyservice.md).
- **Wrap every Marketplace and Policy call in `pcall`.** Failed verification is a denial or deferred retry, never a grant.
- **API Services:** Publish the experience where required; enable **Studio Access to API Services** only for APIs that require it and only on a dedicated test experience.
- **Creator Rewards (replaces discontinued Premium Payouts since July 24, 2025):** Platform-managed program requiring no in-experience code—5 Robux/day per Active Spender playing 10+ minutes (top 3 experiences/day) and 35% revenue share on a new/reactivated user's first $100 of qualifying purchases in 60 days.

## Scripts

- `scripts/PassPurchaseHelper.lua`: experimental client-side helper for game pass button state, dynamic price display, and purchase prompting.

<!-- catalog:references:start -->
## Reference index

- [creation-and-setup.md](references/creation-and-setup.md): Create a pass, find its asset ID, or configure sales and test access.
- [policyservice.md](references/policyservice.md): Gate a feature using per-player monetization or content restrictions.
- [purchase-flow-and-granting.md](references/purchase-flow-and-granting.md): Implement pass purchase prompts, ownership checks, and server grants.
- [rules-policies-and-security.md](references/rules-policies-and-security.md): Review monetization restrictions, paid random items, or purchase security.
- [subscriptions.md](references/subscriptions.md): Create recurring benefits or handle subscription status and renewals.
<!-- catalog:references:end -->
