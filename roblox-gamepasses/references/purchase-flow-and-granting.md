---
read_when: "Implement pass purchase prompts, ownership checks, and server grants"
last_reviewed: 2026-12-06
---

# Purchase flow and server granting

> Experimental pending a second human review and Studio integration tests. Free trials for enabled passes rolled out December 2, 2026; new passes have trials disabled by default.

**Official sources:**
- https://create.roblox.com/docs/en-us/production/monetization/passes#free-trials
- https://create.roblox.com/docs/en-us/reference/engine/classes/MarketplaceService

## Decide whether you need access or ownership

| Decision | Server check |
| --- | --- |
| Can the player use a VIP area, tool, or ability right now? | `UserOwnsGamePassAsync(player.UserId, passId)` returns `true` for paid owners and active trials. Recheck on use, including after respawn. |
| Can this player receive a permanent one-time purchase bonus? | `GetPassOwnershipAsync(player, passId)` must succeed and return `Owned == true`. |

`GetPassOwnershipAsync` also returns `Active` for current access, plus `StartTime` and `EndTime` during an active trial. On the client, it can only query `Players.LocalPlayer`. Use `Owned` in shop UI so trial users can still purchase. Prompt with `PromptGamePassPurchase(player, passId)` on the client; never grant from client UI or a Remote claiming a purchase succeeded.

## Verify before granting

`PromptGamePassPurchaseFinished` fires with `wasPurchased = true` when a free trial starts. Treat the server event strictly as a cue to recheck, and also check on `PlayerAdded` to catch web-store purchases. A trial lasts for one session and does not fire an expiry event; check access at the point of use and never persist active pass flags or trial perks in DataStores. Call the engine API again rather than maintaining a long-lived positive cache (note the engine may take brief time to reflect an external purchase made mid-session).

```lua
--!strict
local MarketplaceService = game:GetService("MarketplaceService")
local Players = game:GetService("Players")

local PASS_ID = 1234567890

local function checkPermanentGrant(player: Player)
    local ok, ownership = pcall(function()
        return MarketplaceService:GetPassOwnershipAsync(player, PASS_ID)
    end)
    if not ok then
        warn("Pass ownership check failed:", ownership)
        return
    end
    if player.Parent ~= Players or type(ownership) ~= "table" or ownership.Owned ~= true then
        return
    end

    -- If you offer a one-time purchase bonus, commit the award and its
    -- deduplication marker in the same atomic DataStore UpdateAsync write.
end

Players.PlayerAdded:Connect(checkPermanentGrant)
MarketplaceService.PromptGamePassPurchaseFinished:Connect(function(player, passId, wasPurchased)
    if passId == PASS_ID and wasPurchased then
        checkPermanentGrant(player)
    end
end)
```

Failed verification is never a grant—retry later rather than trusting a client signal or stale state. For repeatable developer products, use `MarketplaceService.ProcessReceipt` instead.

## Test on a dedicated experience

Verify trial start, active-trial access, trial expiry with zero lingering perks, paid conversion during a trial, and repeat delivery/rejoin without duplicate one-time bonuses. Studio playtest trials last one hour; verify live behavior in a published test experience before shipping.
