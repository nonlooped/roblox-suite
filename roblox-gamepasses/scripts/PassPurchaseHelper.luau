--!strict
-- Status: reviewed
-- Last verified: 2026-12-10
-- Test coverage: CI-run Lune suite tests/PassPurchaseHelper.spec.luau (paid vs trial ownership, sale status, prompt debounce, post-prompt re-verification, failures, cleanup); Studio integration still required.
-- Intended use: example; adapt and test before production.
--[[
PassPurchaseHelper.luau
Client-side helper for game pass shop button state and prompting.

Usage (LocalScript):
local PassHelper = require(...)
local helper = PassHelper.new(PASS_ID)
helper:connectButton(myBuyButton)

The button reflects GetPassOwnershipAsync(...).Owned (paid ownership), so a
player on an active free trial (Owned == false, Active == true) can still buy.
PromptGamePassPurchaseFinished only triggers a fresh ownership check; its
purchaseSuccess flag is never trusted. This helper is for display only: never
authorize perks or grant rewards from client code.
]]

local MarketplaceService = game:GetService("MarketplaceService")
local Players = game:GetService("Players")

local ALREADY_OWNS = "Already owns"
local PROMPT_OPEN = "Prompt already open"

type ProductInfo = {
    IsForSale: boolean,
    PriceInRobux: number?,
    Name: string?,
    Description: string?,
    [string]: any,
}

local PassPurchaseHelper = {}
PassPurchaseHelper.__index = PassPurchaseHelper

-- Test seams: specs replace these with deterministic fakes and restore them.
PassPurchaseHelper._marketplace = MarketplaceService
PassPurchaseHelper._players = Players

type PassPurchaseHelperState = {
    passID: number,
    _marketplace: MarketplaceService,
    _player: Player,
    _button: TextButton?,
    _activatedConnection: RBXScriptConnection?,
    _promptFinishedConnection: RBXScriptConnection?,
    _prompting: boolean,
    _refreshGeneration: number,
    _destroyed: boolean,
}

export type PassPurchaseHelper = typeof(setmetatable(
    {} :: PassPurchaseHelperState,
    PassPurchaseHelper
))

function PassPurchaseHelper.new(passID: number): PassPurchaseHelper
    if typeof(passID) ~= "number" or passID <= 0 or passID % 1 ~= 0 then
        error(
            "PassPurchaseHelper.new expects a positive integer passID, got " .. tostring(passID),
            2
        )
    end
    local player = PassPurchaseHelper._players.LocalPlayer
    if not player then
        error("PassPurchaseHelper must be created on the client (LocalPlayer is nil)", 2)
    end

    local self = setmetatable(
        {
            passID = passID,
            _marketplace = PassPurchaseHelper._marketplace,
            _player = player,
            _button = nil,
            _activatedConnection = nil,
            _promptFinishedConnection = nil,
            _prompting = false,
            _refreshGeneration = 0,
            _destroyed = false,
        } :: PassPurchaseHelperState,
        PassPurchaseHelper
    )

    self._promptFinishedConnection = self._marketplace.PromptGamePassPurchaseFinished:Connect(
        function(finishedPlayer: Player, finishedPassID: number, _purchaseSuccess: boolean)
            if finishedPlayer ~= self._player or finishedPassID ~= self.passID then
                return
            end
            self._prompting = false
            -- Never trust purchaseSuccess: re-verify ownership with the service.
            self:refreshState()
        end
    )

    return self
end

function PassPurchaseHelper._updateButton(self: PassPurchaseHelper, text: string, active: boolean)
    local button = self._button
    if not button then
        return
    end
    button.Text = text
    button.Active = active
    button.AutoButtonColor = active
end

function PassPurchaseHelper._getProductInfoAsync(
    self: PassPurchaseHelper
): (boolean, ProductInfo?, string?)
    local success, productInfo = pcall(function()
        return self._marketplace:GetProductInfoAsync(self.passID, Enum.InfoType.GamePass)
    end)
    if not success then
        return false, nil, tostring(productInfo)
    end
    if type(productInfo) ~= "table" or type(productInfo.IsForSale) ~= "boolean" then
        return false, nil, "Invalid product info response"
    end
    return true, productInfo :: ProductInfo, nil
end

-- Returns paid ownership (`Owned`). An active free trial reports false here so
-- the player can still buy the pass.
function PassPurchaseHelper.checkOwnership(self: PassPurchaseHelper): (boolean, boolean?, string?)
    local success, response = pcall(function()
        return self._marketplace:GetPassOwnershipAsync(self._player, self.passID)
    end)
    if not success then
        return false, nil, tostring(response)
    end
    if type(response) ~= "table" or type(response.Owned) ~= "boolean" then
        return false, nil, "Invalid pass ownership response"
    end
    return true, response.Owned, nil
end

function PassPurchaseHelper._promptAfterChecks(self: PassPurchaseHelper): (boolean, string?)
    local ownsSuccess, owns, ownsErr = self:checkOwnership()
    if not ownsSuccess then
        return false, ownsErr or "Ownership check failed"
    end
    if owns then
        return false, ALREADY_OWNS
    end

    local infoSuccess, productInfo, infoErr = self:_getProductInfoAsync()
    if not infoSuccess or not productInfo then
        return false, "Unable to verify pass sale status: " .. (infoErr or "unknown")
    end
    if not productInfo.IsForSale then
        return false, "Pass is not for sale"
    end
    if self._destroyed then
        return false, "Destroyed"
    end

    local promptSuccess, promptErr = pcall(function()
        self._marketplace:PromptGamePassPurchase(self._player, self.passID)
    end)
    if not promptSuccess then
        return false, tostring(promptErr)
    end
    return true, nil
end

-- Prompts at most once at a time. The debounce is released when the prompt
-- closes (PromptGamePassPurchaseFinished) or when any pre-prompt check fails.
function PassPurchaseHelper.promptPurchase(self: PassPurchaseHelper): (boolean, string?)
    if self._destroyed then
        return false, "Destroyed"
    end
    if self._prompting then
        return false, PROMPT_OPEN
    end
    self._prompting = true
    local ok, err = self:_promptAfterChecks()
    if not ok then
        self._prompting = false
    end
    return ok, err
end

function PassPurchaseHelper.connectButton(self: PassPurchaseHelper, button: TextButton)
    local previous = self._activatedConnection
    if previous then
        previous:Disconnect()
    end
    self._button = button
    self._activatedConnection = button.Activated:Connect(function()
        local ok, err = self:promptPurchase()
        if not ok and err ~= ALREADY_OWNS and err ~= PROMPT_OPEN then
            warn("PassPurchaseHelper: purchase prompt failed:", err)
        end
    end)
    self:refreshState()
end

function PassPurchaseHelper._refreshButtonState(self: PassPurchaseHelper)
    if self._destroyed or not self._button then
        return
    end
    -- Each refresh yields on web calls; only the newest one may update the UI.
    self._refreshGeneration += 1
    local generation = self._refreshGeneration
    local function isCurrent(): boolean
        return not self._destroyed and self._refreshGeneration == generation
    end

    local infoSuccess, productInfo, infoErr = self:_getProductInfoAsync()
    if not isCurrent() then
        return
    end
    if not infoSuccess or not productInfo then
        warn("PassPurchaseHelper: failed to get product info:", infoErr)
        self:_updateButton("Not Available", false)
        return
    end
    if not productInfo.IsForSale then
        self:_updateButton("Not For Sale", false)
        return
    end

    local ownsSuccess, owns, ownsErr = self:checkOwnership()
    if not isCurrent() then
        return
    end
    if not ownsSuccess then
        warn("PassPurchaseHelper: failed to check ownership:", ownsErr)
        self:_updateButton("Check Failed", false)
    elseif owns then
        self:_updateButton("Owned", false)
    else
        self:_updateButton(`Purchase {productInfo.PriceInRobux or "?"} R$`, true)
    end
end

function PassPurchaseHelper.refreshState(self: PassPurchaseHelper)
    task.spawn(function()
        self:_refreshButtonState()
    end)
end

function PassPurchaseHelper.destroy(self: PassPurchaseHelper)
    self._destroyed = true
    self._prompting = false
    local activatedConnection = self._activatedConnection
    if activatedConnection then
        activatedConnection:Disconnect()
    end
    self._activatedConnection = nil
    local promptFinishedConnection = self._promptFinishedConnection
    if promptFinishedConnection then
        promptFinishedConnection:Disconnect()
    end
    self._promptFinishedConnection = nil
    self._button = nil
end

return PassPurchaseHelper
