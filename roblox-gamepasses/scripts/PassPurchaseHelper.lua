--!strict
-- Status: experimental
-- Last verified: 2026-12-06
-- Test coverage: mocked ownership and prompt flow; no Studio integration coverage
-- Intended use: example; adapt and test before production.

--[[
PassPurchaseHelper.lua
Client-side helper for game pass purchase UI state and prompting. It uses
GetPassOwnershipAsync(...).Owned for paid ownership display, so an active free
trial does not mark the pass as owned. Never use this client state to authorize
perks; verify access on the server with UserOwnsGamePassAsync.
]]

local MarketplaceService = game:GetService("MarketplaceService")
local Players = game:GetService("Players")
local RunService = game:GetService("RunService")

type ProductInfo = {
    IsForSale: boolean,
    PriceInRobux: number?,
    Name: string?,
    Description: string?,
    [string]: any,
}

type PassPurchaseHelperState = {
    passID: number,
    _player: Player,
    _button: TextButton?,
    _activatedConnection: RBXScriptConnection?,
    _promptFinishedConnection: RBXScriptConnection?,
    _refreshThread: thread?,
    _refreshVersion: number,
    _promptInFlight: boolean,
    _destroyed: boolean,
}

local PassPurchaseHelper = {}
PassPurchaseHelper.__index = PassPurchaseHelper

export type PassPurchaseHelper = typeof(setmetatable(
    {} :: PassPurchaseHelperState,
    PassPurchaseHelper
))

function PassPurchaseHelper.new(passID: number): PassPurchaseHelper
    assert(RunService:IsClient(), "PassPurchaseHelper must be required by client code")
    assert(
        type(passID) == "number" and passID > 0 and passID % 1 == 0,
        "PassPurchaseHelper.new expects a positive integer passID"
    )
    local player = Players.LocalPlayer
    assert(player, "PassPurchaseHelper requires Players.LocalPlayer")

    local self = setmetatable({
        passID = passID,
        _player = player,
        _button = nil :: TextButton?,
        _activatedConnection = nil :: RBXScriptConnection?,
        _promptFinishedConnection = nil :: RBXScriptConnection?,
        _refreshThread = nil :: thread?,
        _refreshVersion = 0,
        _promptInFlight = false,
        _destroyed = false,
    }, PassPurchaseHelper) :: PassPurchaseHelper

    self._promptFinishedConnection = MarketplaceService.PromptGamePassPurchaseFinished:Connect(
        function(promptPlayer: Player, purchasedPassID: number, purchaseSuccess: boolean)
            if promptPlayer == player and purchaseSuccess and purchasedPassID == passID then
                PassPurchaseHelper.refreshState(self)
            end
        end
    )

    PassPurchaseHelper.refreshState(self)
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
        return MarketplaceService:GetProductInfoAsync(self.passID, Enum.InfoType.GamePass)
    end)
    if success then
        return true, productInfo :: ProductInfo?, nil
    end
    return false, nil, tostring(productInfo)
end

function PassPurchaseHelper.checkOwnership(self: PassPurchaseHelper): (boolean, boolean?, string?)
    local success, result = pcall(function()
        return MarketplaceService:GetPassOwnershipAsync(self._player, self.passID)
    end)
    if not success then
        return false, nil, tostring(result)
    end
    if type(result) ~= "table" or type(result.Owned) ~= "boolean" then
        return false, nil, "Invalid pass ownership response"
    end
    return true, result.Owned, nil
end

function PassPurchaseHelper.promptPurchase(self: PassPurchaseHelper): (boolean, string?)
    if self._destroyed then
        return false, "Helper destroyed"
    end
    if self._promptInFlight then
        return false, "Purchase prompt already in progress"
    end

    self._promptInFlight = true
    local success = false
    local message: string? = nil

    local ownsSuccess, owns, ownsErr = PassPurchaseHelper.checkOwnership(self)
    if not ownsSuccess then
        message = ownsErr or "Ownership check failed"
    elseif owns then
        message = "Already owns"
    else
        local infoSuccess, productInfo, infoErr = PassPurchaseHelper._getProductInfoAsync(self)
        if not infoSuccess then
            message = "Unable to verify pass sale status: " .. (infoErr or "unknown")
        elseif not productInfo or not productInfo.IsForSale then
            message = "Pass is not for sale"
        else
            local promptSuccess, promptErr = pcall(function()
                MarketplaceService:PromptGamePassPurchase(self._player, self.passID)
            end)
            if promptSuccess then
                success = true
            else
                warn("Failed to prompt gamepass purchase:", promptErr)
                message = tostring(promptErr)
            end
        end
    end

    self._promptInFlight = false
    return success, message
end

function PassPurchaseHelper._isRefreshCurrent(self: PassPurchaseHelper, version: number): boolean
    return not self._destroyed and self._refreshVersion == version
end

function PassPurchaseHelper._refreshButtonState(self: PassPurchaseHelper, version: number)
    if not PassPurchaseHelper._isRefreshCurrent(self, version) or not self._button then
        return
    end

    local infoSuccess, productInfo, infoErr = PassPurchaseHelper._getProductInfoAsync(self)
    if not PassPurchaseHelper._isRefreshCurrent(self, version) then
        return
    end
    if not infoSuccess or not productInfo then
        warn("Failed to get product info:", infoErr)
        PassPurchaseHelper._updateButton(self, "Not Available", false)
        return
    end

    if not productInfo.IsForSale then
        PassPurchaseHelper._updateButton(self, "Not For Sale", false)
        return
    end

    local ownsSuccess, owns, ownsErr = PassPurchaseHelper.checkOwnership(self)
    if not PassPurchaseHelper._isRefreshCurrent(self, version) then
        return
    end
    if not ownsSuccess then
        warn("Failed to check gamepass ownership:", ownsErr)
        PassPurchaseHelper._updateButton(self, "Check Failed", false)
        return
    end

    if owns then
        PassPurchaseHelper._updateButton(self, "Owned", false)
    else
        local price = productInfo.PriceInRobux or "?"
        PassPurchaseHelper._updateButton(self, `Purchase {price}R$`, true)
    end
end

function PassPurchaseHelper.connectButton(self: PassPurchaseHelper, button: TextButton)
    assert(not self._destroyed, "PassPurchaseHelper has been destroyed")
    assert(typeof(button) == "Instance" and button:IsA("TextButton"), "button must be a TextButton")
    self._button = button

    if self._activatedConnection then
        self._activatedConnection:Disconnect()
    end
    self._activatedConnection = button.Activated:Connect(function()
        local prompted, promptError = PassPurchaseHelper.promptPurchase(self)
        if not prompted and promptError ~= "Already owns" then
            warn("PassPurchaseHelper purchase prompt failed:", promptError)
        end
    end)

    PassPurchaseHelper.refreshState(self)
end

function PassPurchaseHelper.refreshState(self: PassPurchaseHelper)
    if self._destroyed then
        return
    end
    self._refreshVersion += 1
    local version = self._refreshVersion
    if self._refreshThread then
        task.cancel(self._refreshThread)
        self._refreshThread = nil
    end
    self._refreshThread = task.spawn(function()
        PassPurchaseHelper._refreshButtonState(self, version)
        if self._refreshVersion == version then
            self._refreshThread = nil
        end
    end)
end

function PassPurchaseHelper.destroy(self: PassPurchaseHelper)
    if self._destroyed then
        return
    end
    self._destroyed = true
    self._refreshVersion += 1

    if self._refreshThread then
        task.cancel(self._refreshThread)
        self._refreshThread = nil
    end
    if self._activatedConnection then
        self._activatedConnection:Disconnect()
        self._activatedConnection = nil
    end
    if self._promptFinishedConnection then
        self._promptFinishedConnection:Disconnect()
        self._promptFinishedConnection = nil
    end
    self._button = nil
end

return PassPurchaseHelper
