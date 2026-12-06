---
read_when: "Gate a feature using per-player monetization or content restrictions"
last_reviewed: 2026-12-06
---

# PolicyService reference

**Official source:** https://create.roblox.com/docs/en-us/reference/engine/classes/PolicyService

`PolicyService` evaluates per-player compliance rules based on geolocation, age group, and platform. Gate features **per player**, never globally—players in the same server can have different restrictions. Every async method yields, is thread-unsafe, and must be wrapped in `pcall`.

## `GetPolicyInfoForPlayerAsync(player: Player)`

Callable on the server for any player, or on the client for `Players.LocalPlayer` only. Returns a dictionary with these fields:

| Field | Type | Gates |
| --- | --- | --- |
| `AreAdsAllowed` | boolean | Immersive ads |
| `ArePaidRandomItemsRestricted` | boolean | Paid random items (loot boxes, gacha — Robux or Robux-bought currency). When `true`, player cannot interact with them |
| `IsContentSharingAllowed` | boolean | UGC sharing visible to others (captures, videos, feeds) |
| `IsEligibleToPurchaseCommerceProduct` | boolean | Real-world commerce products |
| `IsEligibleToPurchaseSubscription` | boolean | Experience subscriptions (see [subscriptions.md](subscriptions.md)) |
| `IsPaidItemTradingAllowed` | boolean | Trading items bought with Robux or in-experience currency |
| `IsPhotoToAvatarAllowed` | boolean | `AvatarCreationService:PromptSelectAvatarGenerationImageAsync()` (camera/library availability is still checked separately on device) |
| `IsSubjectToChinaPolicies` | boolean | China compliance requirements |
| `IsEndlessContentLoadAllowed` | boolean | Infinite-scroll content feeds (require manual pagination if `false`) |
| `IsEndlessContentAutoplayAllowed` | boolean | Endless uninitiated media autoplay (require explicit play if `false`) |
| `AllowedExternalLinkReferences` | array | **Legacy.** Always returns `{}`; do not rely on it |

## `CanViewBrandProjectAsync(player: Player, brandProjectId: string): boolean`

**Server-only.** Checks whether a player can view a Roblox-registered brand project's assets. Query on the server and send either the branded asset or a fallback to the client via `RemoteEvent`.

## Error handling and throttling

Wrap every call in `pcall` and fail closed (hide/disable the gated feature on error). Documented errors include invalid player argument, client calling for a non-local player, and exceeding ~100 concurrent in-flight `GetPolicyInfoForPlayerAsync` requests before HTTP responses return. Cache each player's policy dictionary on the server for the session (cleaning up on `PlayerRemoving`) instead of re-querying repeatedly.

## Server-side gating pattern

```lua
--!strict
local Players = game:GetService("Players")
local PolicyService = game:GetService("PolicyService")

local policyCache: { [Player]: { [string]: any } } = {}

Players.PlayerAdded:Connect(function(player: Player)
    local ok, info = pcall(function()
        return PolicyService:GetPolicyInfoForPlayerAsync(player)
    end)
    if ok and typeof(info) == "table" and player.Parent == Players then
        policyCache[player] = info
    else
        warn(`PolicyService failed for {player.UserId}:`, info)
        -- Fail closed for restricted features when policy cannot be verified
        policyCache[player] = {
            ArePaidRandomItemsRestricted = true,
            IsPaidItemTradingAllowed = false,
            IsEligibleToPurchaseSubscription = false,
        }
    end
end)

Players.PlayerRemoving:Connect(function(player: Player)
    policyCache[player] = nil
end)
```

Never trust client-reported policy flags for server grants or trades. Pair with `LocalizationService:GetCountryRegionForPlayerAsync` when you also need the country/region code.

## Sources

- https://create.roblox.com/docs/en-us/reference/engine/classes/PolicyService
- https://create.roblox.com/docs/en-us/production/monetization/virtual-items
- https://create.roblox.com/docs/en-us/production/monetization/subscriptions
- https://create.roblox.com/docs/en-us/production/monetization/commerce-products
