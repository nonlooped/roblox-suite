---
read_when: "Create recurring benefits or handle subscription status and renewals"
last_reviewed: 2026-12-06
---

# Subscriptions

**Official source:** https://create.roblox.com/docs/en-us/production/monetization/subscriptions

Subscriptions provide auto-renewing monthly benefits managed via `MarketplaceService` and Creator Dashboard. Benefits must persist only while the subscription remains active.

## Constraints and economics

- Up to **50 subscriptions** per experience (active + inactive).
- **Single-tiered:** players can own multiple subscriptions simultaneously; mutually exclusive tiers are not supported.
- **No cross-selling** or affiliate fees.
- **Product type** (`Durable`, `Consumable`, or `Currency`) is immutable after creation. Payment method (Robux vs local currency) can be switched after creation for new subscribers only.
- **Shortened experience name** confirmed at first activation is permanent.

| Dimension | Robux | Local currency |
| --- | --- | --- |
| Eligibility | All creators | ID- or phone-verified account |
| Price | ≥ 49 Robux | $2.99, $4.99, $7.99, $9.99, or $14.99 |
| Price edits | Once every 60 days (increases require ≥ 30 days' user notice) | Immutable (delete & recreate) |
| Regional Pricing | Enabled by default (cannot disable) | Unavailable |
| Payout | 70% each month (~5-day hold) | 70% month 1, 100% thereafter (30-day hold) |
| Refunds | Not refundable | Refundable within hold window |

**Deletion trap:** Deleting an active subscription refunds active subscribers and yields zero Robux. Instead: **Take Off Sale → cancel renewals → wait out the billing period → delete**.

## API surface

Subscription IDs are **strings** (e.g. `"EXP-11111111"`), not numbers.

| Member | Side | Behavior |
| --- | --- | --- |
| `MarketplaceService:GetUserSubscriptionStatusAsync(player, subId)` | **Server-only** | Yields; returns `{ IsSubscribed: boolean, IsRenewing: boolean, ... }` |
| `Players.UserSubscriptionStatusChanged` | **Server-only** | Fires `(player, subId)` on purchase, renewal, or cancellation |
| `MarketplaceService:PromptSubscriptionPurchase(player, subId)` | Client | Opens purchase prompt |
| `MarketplaceService.PromptSubscriptionPurchaseFinished` | Both | `(player, subId, didTryPurchasing)` — signals an *attempt*, not confirmation |
| `MarketplaceService:GetSubscriptionProductInfoAsync(subId)` | Server | Product metadata and payment type |
| `MarketplaceService:GetUserSubscriptionPaymentHistoryAsync(player, subId)` | Server | Historical payment records |

## Server status check and client prompt pattern

Because `GetUserSubscriptionStatusAsync` is server-only, validate allowlisted subscription IDs on the server and expose status to the client via a `RemoteFunction` (wrapped in `pcall`). Re-check status on `PlayerAdded`, on `UserSubscriptionStatusChanged`, and ~10 seconds after `PromptSubscriptionPurchaseFinished` (registration can lag).

```lua
--!strict
-- Server
local MarketplaceService = game:GetService("MarketplaceService")
local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")

local SUBSCRIPTION_ID = "EXP-11111111"
local ALLOWED_SUBS: { [string]: boolean } = { [SUBSCRIPTION_ID] = true }

local getSubStatus = Instance.new("RemoteFunction")
getSubStatus.Name = "GetSubscriptionStatus"
getSubStatus.Parent = ReplicatedStorage

local function fetchStatus(player: Player, subId: string): boolean
    local ok, result = pcall(function()
        return MarketplaceService:GetUserSubscriptionStatusAsync(player, subId)
    end)
    if not ok or typeof(result) ~= "table" then
        warn(`Subscription check failed for {player.UserId}:`, result)
        return false
    end
    return result.IsSubscribed == true
end

local function syncBenefits(player: Player)
    if fetchStatus(player, SUBSCRIPTION_ID) then
        -- Grant active recurring benefit (idempotent)
    else
        -- Revoke active recurring benefit if present
    end
end

getSubStatus.OnServerInvoke = function(player: Player, subId: unknown): boolean
    if typeof(subId) ~= "string" or not ALLOWED_SUBS[subId] then
        return false
    end
    return fetchStatus(player, subId)
end

Players.PlayerAdded:Connect(syncBenefits)
Players.UserSubscriptionStatusChanged:Connect(function(player: Player, subId: string)
    if subId == SUBSCRIPTION_ID then
        syncBenefits(player)
    end
end)
```

```lua
--!strict
-- Client
local MarketplaceService = game:GetService("MarketplaceService")
local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")

local SUBSCRIPTION_ID = "EXP-11111111"
local getSubStatus = ReplicatedStorage:WaitForChild("GetSubscriptionStatus") :: RemoteFunction
local purchaseButton = script.Parent:WaitForChild("PurchaseButton") :: GuiButton

local function refreshButton()
    local ok, isSubscribed = pcall(function()
        return getSubStatus:InvokeServer(SUBSCRIPTION_ID)
    end)
    if ok and isSubscribed == true then
        purchaseButton.Visible = false
    end
end

refreshButton()

purchaseButton.Activated:Connect(function()
    MarketplaceService:PromptSubscriptionPurchase(Players.LocalPlayer, SUBSCRIPTION_ID)
end)

MarketplaceService.PromptSubscriptionPurchaseFinished:Connect(function(_, subId, didTryPurchasing)
    if subId == SUBSCRIPTION_ID and didTryPurchasing then
        task.delay(10, refreshButton)
    end
end)
```

## Replacing a pass with a subscription

Existing pass holders must retain the benefit they paid for. Take the pass off sale so new buyers purchase the subscription, recheck both entitlements on the server, and listen to both `PromptGamePassPurchaseFinished` and `UserSubscriptionStatusChanged`.

## Security and webhooks

- Check `PolicyService:GetPolicyInfoForPlayerAsync(player).IsEligibleToPurchaseSubscription` before offering subscriptions (see [policyservice.md](policyservice.md)).
- Make grant/revoke handlers idempotent so duplicate events cannot double-apply rewards.
- For real-time external analytics (`purchased`, `renewed`, `resubscribed`, `cancelled`, `refunded`), use [Open Cloud webhooks](../../roblox-open-cloud/references/endpoints-and-webhooks.md) instead of polling `GetUserSubscriptionPaymentHistoryAsync`.
