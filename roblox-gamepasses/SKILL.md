---
name: roblox-gamepasses
description: "Implement Roblox game passes, developer products, subscriptions, Robux transfers, and PolicyService checks. Use for purchase prompts, ProcessReceipt idempotency, free-trial ownership checks, or monetization policy."
last_reviewed: 2026-12-10
---

# roblox-gamepasses

**Official sources:** https://create.roblox.com/docs/en-us/production/monetization/passes, https://create.roblox.com/docs/en-us/production/monetization/developer-products, https://create.roblox.com/docs/en-us/production/monetization/subscriptions, https://create.roblox.com/docs/en-us/production/monetization/robux-transfers, https://create.roblox.com/docs/en-us/creator-rewards

Prompt purchases and display prices on the client; verify entitlements and grant benefits only on the server. Fetch displayed prices with `MarketplaceService:GetProductInfoAsync` rather than hardcoding Robux so regional pricing works.

## Choosing a monetization primitive

- **Game Pass:** one-time unlock per experience (revocable on refund; supports optional free trials).
- **Developer Product:** repeatable consumable (currency, boosts, revives); fulfilled only via `ProcessReceipt`.
- **Subscription:** recurring monthly benefit (string IDs like `"EXP-11111111"`, up to 50 per experience, single-tiered).
- **Robux Transfers (`MarketplaceService:PromptRobuxTransferAsync`, server-only):** donation-style transfers following the May 30, 2026 removal of cross-experience pass/product sales. Initiator requires Roblox Plus, amount is 10 to 500 Robux, sender != receiver, payout is 90% recipient / 10% experience / 0% Roblox fee, and receipts run through `BindReceiptHandler`.

## `ProcessReceipt` idempotency (developer products)

- Assign `MarketplaceService.ProcessReceipt` once globally in a single server script; a second assignment silently overwrites the first.
- Do not grant in `PromptProductPurchaseFinished` (it signals prompt close, not cleared payment).
- Record `PurchaseId` (or `PlayerId_PurchaseId`) and apply the reward atomically in one `DataStore:UpdateAsync` transform. If `PurchaseId` is already recorded, return `Enum.ProductPurchaseDecision.PurchaseGranted` without re-granting.
- If the player left, persistence fails, or fulfillment cannot confirm commit, return `Enum.ProductPurchaseDecision.NotProcessedYet` (never let errors escape). Roblox redelivers until `PurchaseGranted` is returned, auto-refunding after 3 days.
- Refunded developer products are not auto-revoked by Roblox; handle the Open Cloud **Transaction Refunded** webhook if you revoke refunded benefits ([roblox-open-cloud](../roblox-open-cloud/SKILL.md)).

## Game passes and free trials

- Separate **paid ownership** from **temporary access**:
  - `GetPassOwnershipAsync(player, passId).Owned`: use for shop **Owned** labels (trial users still need the option to buy) and before granting any permanent one-time bonus.
  - `UserOwnsGamePassAsync(player.UserId, passId)`: returns `true` for owners *and* active free trials; use for point-of-use runtime access checks without caching it for the whole session or saving trial perks to DataStores.
- Treat `PromptGamePassPurchaseFinished` (`true`) only as a cue to re-verify on the server, since starting a free trial can also report `true`.
- Persist a separate idempotent grant record for deliberate one-time pass bonuses only after verifying `Owned == true`, applying record + bonus atomically.
- Recommendations & promotions: call `RankProductsAsync` (up to 50 items) or `RecommendTopProductsAsync` once at join. Buy-Robux promotion pool requires a 50 to 800 Robux price, thumbnail, and no paid random items.

## Subscriptions

- `GetUserSubscriptionStatusAsync(player, subId)` (server-only, returns `{ IsSubscribed }`) and `Players.UserSubscriptionStatusChanged(player, subId)` (server-only) are authoritative; re-check on every join because subscriptions lapse.
- `PromptSubscriptionPurchaseFinished(player, subId, didTryPurchasing)` only reports an attempt; re-check status on the server after a ~10s registration delay.
- Check `PolicyService:GetPolicyInfoForPlayerAsync(player).IsEligibleToPurchaseSubscription` before offering subscriptions. Payouts: 70% monthly (Robux, non-refundable); 70% month 1 / 100% thereafter (local currency, 30-day hold).

## Policy, testing, and Creator Rewards

- Query `PolicyService:GetPolicyInfoForPlayerAsync(player)` per player (`ArePaidRandomItemsRestricted`, `IsPaidItemTradingAllowed`, `IsEligibleToPurchaseSubscription`, etc.) before offering policy-gated features ([references/policyservice.md](references/policyservice.md)).
- Test passes/products on a dedicated published test experience. Studio mock purchases do not enforce same-experience ownership checks for passes/products, so confirm every prompted ID belongs to the current experience before publishing.
- **Creator Rewards** replaced Engagement-Based Payouts ("Premium Payouts") and Creator Affiliate on July 24, 2025; no in-experience integration is required.

## Scripts

- `scripts/PassPurchaseHelper.luau`: reviewed client helper for game pass button state, `GetPassOwnershipAsync` paid-ownership separation, dynamic price display, and debounced prompting (`PassPurchaseHelper.new` requires `Players.LocalPlayer`).

<!-- catalog:references:start -->
## Reference index

- [creation-and-setup.md](references/creation-and-setup.md): Create a pass, find its asset ID, or configure sales and test access.
- [policyservice.md](references/policyservice.md): Gate a feature using per-player monetization or content restrictions.
- [purchase-flow-and-granting.md](references/purchase-flow-and-granting.md): Implement pass purchase prompts, ownership checks, and server grants.
- [rules-policies-and-security.md](references/rules-policies-and-security.md): Review monetization restrictions, paid random items, or purchase security.
- [subscriptions.md](references/subscriptions.md): Create recurring benefits or handle subscription status and renewals.
<!-- catalog:references:end -->
