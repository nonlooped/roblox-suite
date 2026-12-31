---
read_when: "Review monetization restrictions, paid random items, or purchase security"
last_reviewed: 2026-10-17
---

# Rules, policies, and security for game passes

## Policy changes in 2026

As of **May 30, 2026**, cross-experience game pass and developer product sales are disabled. You can no longer sell a pass or dev product from Experience A inside Experience B. Sales on an experience's own details page (EDP) remain available for passes and developer products owned by that experience.

If your game previously relied on cross-experience pass sales (common in donation/tipping games), migrate to experience-specific passes and/or the [Robux Transfers API](https://create.roblox.com/docs/en-us/production/monetization/robux-transfers). `MarketplaceService:PromptRobuxTransferAsync` must be called from the server. Only **Roblox Plus** subscribers can initiate transfers, transfer amounts must be between **10 and 500 Robux**, and the sender cannot equal the receiver. The recipient receives **90%** and the experience earns the other **10%**; Roblox takes no transfer fee. A `BindReceiptHandler` callback must process transfer receipts. Roblox permits items or perks after a successful transfer receipt. Avoiding quid-pro-quo rewards can still be a useful anti-abuse or game-design choice, but it is not a platform requirement.

**Studio testing caveat:** Studio mock purchases do not enforce the same-experience ownership check for passes or developer products. A cross-experience prompt can appear to succeed in Studio and fail in production, even if you own both experiences. Verify that every prompted ID belongs to the current experience before publishing (source: https://create.roblox.com/docs/en-us/reference/engine/classes/MarketplaceService).

## What game passes can and cannot do

Allowed:
- Permanent access (VIP areas, servers)
- Permanent unlocks (items, classes, slots)
- Cosmetic or quality-of-life upgrades

Restricted / Policy-sensitive:
- Randomized virtual items / loot boxes (must follow Paid Random Items policy)
- Anything that could be seen as gambling without proper disclosures

Passes must comply with Roblox Community Standards.

### Paid Random Items policy check

Before offering any paid randomized virtual item (loot box, gacha, random crate, etc.), query `PolicyService:GetPolicyInfoForPlayerAsync(player)` and check:

- `ArePaidRandomItemsRestricted`: if true for this user, do not offer paid random items.
- `IsPaidItemTradingAllowed`: if false, do not allow paid item trading.

Respecting these flags per-player is required by Roblox policy. Also follow the [paid random items policy](https://create.roblox.com/docs/production/monetization/paid-random-items):

- **Disclose before purchase.** Show every possible outcome and its actual odds, including when Robux buys an in-experience currency, key, or spin that is then spent on the roll.
- **Percentages total 100%.** If rounding leaves a gap, round to at least four places past the first non-zero digit and say that the odds are rounded.
- **Changing odds:** disclose every rate and its conditions. If a purchase changes the next roll (pity systems, one-time outcomes), show the updated odds before each purchase. If the odds stay fixed until a threshold, disclose how many purchases trigger the change.
- **Paid shop refreshes** count as paid random items. So does a chain of paid purchases that ends in a "free" random item.
- **No zero-value outcomes.** Do not award something the player cannot use, such as a skin for a weapon they do not own.
- **Rewarded video ads:** the Advertising Standards prohibit randomized rewards for completing one.

## Capability requirements

Do not apply a blanket "API Services required" rule to all `MarketplaceService` purchase APIs. Publish the experience where the relevant product or transfer API requires it, and check that API's current Engine Reference requirements. Enable **Studio Access to API Services** only for APIs that require it and only in a dedicated test experience.

## Security rules (critical)

1. **Prompt on client only.** Never call `PromptGamePassPurchase` from the server in response to untrusted client input.
2. **Grant on the server.** Treat `PromptGamePassPurchaseFinished` as a signal to recheck. A trial can report success.
3. **Verify the right state.** Use `UserOwnsGamePassAsync` at the point of access and confirm `GetPassOwnershipAsync(...).Owned` before any permanent award. See [purchase flow and granting](purchase-flow-and-granting.md).
4. **pcall everything.** Marketplace calls can fail due to network, throttling, or player actions.
5. **Do not trust client signals.** A RemoteEvent saying "I just bought the pass" must be ignored for granting purposes.

## Data persistence integration

Treat pass access as runtime state. Never persist active access or trial perks. A deliberate one-time bonus needs a separate idempotent grant record after verified paid ownership; the record is not proof of current access. See the [server grant pattern](purchase-flow-and-granting.md#verify-before-granting) and roblox-datastores for persistence.

## Right to be forgotten (RTBF)

If you implement automated data deletion for user requests, include any keys that store pass-related custom data.

Use the Data Stores Manager or Open Cloud to inspect/delete when needed.

## Testing and compliance

- Test the full ownership flow on a test experience.
- Verify that players who buy the pass while in one server see the benefit when they join a different server.
- Make sure "Already owns" states are shown correctly so players aren't prompted again.
- Document what the pass actually gives (in description and in-game UI) to avoid support tickets and policy issues.

## Common violations to avoid

- Granting benefits based only on a client Remote.
- Selling the same permanent benefit as both a game pass and a developer product (causes confusion and potential policy problems).
- Hardcoding Robux prices in UI (breaks regional pricing and optimizations).
- Using passes for temporary effects that should be developer products.

Treat these as a starting checklist, then re-check current policy, threat-model the experience, and test each purchase/receipt path. This guidance cannot guarantee security or policy compliance.
