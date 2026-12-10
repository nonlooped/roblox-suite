--!strict
-- Behavioral spec for the client-side PassPurchaseHelper. It swaps the
-- module's MarketplaceService/Players seams for synchronous fakes, so it runs
-- headlessly (tests/lune/run.luau) and on a Studio server (RunRegressionTests)
-- without prompting a real player.
local PassPurchaseHelper = require(script.Parent.Parent.scripts.PassPurchaseHelper)

type Case = { name: string, run: () -> () }

local PASS_ID = 123
local PRICE = 100

local function check(condition: any, message: string)
    if not condition then
        error(message, 2)
    end
end

local function equal(actual: any, expected: any, label: string)
    if actual ~= expected then
        error(`{label}: expected {tostring(expected)}, got {tostring(actual)}`, 2)
    end
end

-- Synchronous signal so assertions never depend on deferred event timing.
local function newSignal()
    local handlers: { [any]: (...any) -> () } = {}
    local signal = {}
    function signal.Connect(_: any, handler: (...any) -> ())
        local connection = { Connected = true }
        function connection.Disconnect()
            connection.Connected = false
            handlers[connection] = nil
        end
        handlers[connection] = handler
        return connection
    end
    function signal.Fire(_: any, ...: any)
        for _, handler in table.clone(handlers) do
            handler(...)
        end
    end
    function signal.connectionCount(): number
        local count = 0
        for _ in handlers do
            count += 1
        end
        return count
    end
    return signal
end

local function newWorld()
    local player = { Name = "SpecPlayer", UserId = 1 }
    local world = {
        player = player,
        ownership = { Owned = false, Active = false } :: any,
        productInfo = { IsForSale = true, PriceInRobux = PRICE } :: any,
        ownershipError = nil :: string?,
        productInfoError = nil :: string?,
        promptError = nil :: string?,
        holdOwnership = false,
        heldThreads = {} :: { thread },
        prompts = 0,
        ownershipQueries = 0,
        finished = newSignal(),
        activated = newSignal(),
    }
    world.button = {
        Text = "",
        Active = false,
        AutoButtonColor = false,
        Activated = world.activated,
    }
    world.marketplace = {
        PromptGamePassPurchaseFinished = world.finished,
        GetPassOwnershipAsync = function(_: any, queried: any, passID: number)
            world.ownershipQueries += 1
            check(queried == player and passID == PASS_ID, "ownership queried for the local player")
            if world.holdOwnership then
                -- Park this refresh until the spec resumes it with a stale result.
                table.insert(world.heldThreads, coroutine.running())
                return coroutine.yield()
            end
            if world.ownershipError then
                error(world.ownershipError, 0)
            end
            return table.clone(world.ownership)
        end,
        GetProductInfoAsync = function()
            if world.productInfoError then
                error(world.productInfoError, 0)
            end
            return table.clone(world.productInfo)
        end,
        PromptGamePassPurchase = function(_: any, prompted: any, passID: number)
            check(prompted == player and passID == PASS_ID, "prompted the local player")
            if world.promptError then
                error(world.promptError, 0)
            end
            world.prompts += 1
        end,
    }
    return world
end

-- Runs `body` with the module seams pointed at a fresh fake world, then
-- restores the real services even if the body fails.
local function withHelper(body: (any, PassPurchaseHelper.PassPurchaseHelper) -> ())
    local world = newWorld()
    local realMarketplace, realPlayers =
        PassPurchaseHelper._marketplace, PassPurchaseHelper._players
    PassPurchaseHelper._marketplace = world.marketplace :: any
    PassPurchaseHelper._players = { LocalPlayer = world.player } :: any
    local ok, err = pcall(function()
        local helper = PassPurchaseHelper.new(PASS_ID)
        body(world, helper)
        helper:destroy()
    end)
    PassPurchaseHelper._marketplace, PassPurchaseHelper._players = realMarketplace, realPlayers
    if not ok then
        error(err, 0)
    end
end

local cases: { Case } = {}
local function case(name: string, run: () -> ())
    table.insert(cases, { name = name, run = run })
end

case("paid owner sees a disabled Owned button and is never prompted", function()
    withHelper(function(world, helper)
        world.ownership = { Owned = true, Active = true }
        helper:connectButton(world.button :: any)
        equal(world.button.Text, "Owned", "button text")
        equal(world.button.Active, false, "button active")
        world.activated:Fire()
        equal(world.prompts, 0, "prompts")
        local ok, err = helper:promptPurchase()
        check(not ok, "prompt refused")
        equal(err, "Already owns", "refusal reason")
    end)
end)

case("active free trial stays buyable", function()
    withHelper(function(world, helper)
        world.ownership = { Owned = false, Active = true }
        helper:connectButton(world.button :: any)
        equal(world.button.Text, `Purchase {PRICE} R$`, "button text")
        equal(world.button.Active, true, "button active")
        world.activated:Fire()
        equal(world.prompts, 1, "trial player can be prompted")
    end)
end)

case("not-for-sale pass is shown as such and never prompted", function()
    withHelper(function(world, helper)
        world.productInfo = { IsForSale = false }
        helper:connectButton(world.button :: any)
        equal(world.button.Text, "Not For Sale", "button text")
        equal(world.button.Active, false, "button active")
        local ok, err = helper:promptPurchase()
        check(not ok, "prompt refused")
        equal(err, "Pass is not for sale", "refusal reason")
        equal(world.prompts, 0, "prompts")
    end)
end)

case("prompts are debounced until the prompt closes", function()
    withHelper(function(world, helper)
        helper:connectButton(world.button :: any)
        check(helper:promptPurchase(), "first prompt opened")
        local ok, err = helper:promptPurchase()
        check(not ok, "second prompt refused")
        equal(err, "Prompt already open", "debounce reason")
        world.activated:Fire()
        equal(world.prompts, 1, "button clicks while open are ignored")

        world.finished:Fire(world.player, PASS_ID, false)
        check(helper:promptPurchase(), "prompt allowed after close")
        equal(world.prompts, 2, "prompts")
    end)
end)

case("prompt close re-verifies ownership instead of trusting purchaseSuccess", function()
    withHelper(function(world, helper)
        helper:connectButton(world.button :: any)
        local queries = world.ownershipQueries

        world.finished:Fire(world.player, PASS_ID, true)
        equal(world.ownershipQueries, queries + 1, "ownership re-queried")
        equal(world.button.Text, `Purchase {PRICE} R$`, "unverified success not shown as owned")

        world.ownership = { Owned = true, Active = true }
        world.finished:Fire(world.player, PASS_ID, false)
        equal(world.button.Text, "Owned", "verified ownership shown despite false flag")

        queries = world.ownershipQueries
        world.finished:Fire(world.player, PASS_ID + 1, true)
        world.finished:Fire({}, PASS_ID, true)
        equal(world.ownershipQueries, queries, "other passes and players are ignored")
    end)
end)

case("failures disable the button and release the debounce", function()
    withHelper(function(world, helper)
        world.ownershipError = "HTTP 500"
        helper:connectButton(world.button :: any)
        equal(world.button.Text, "Check Failed", "ownership failure text")
        equal(world.button.Active, false, "ownership failure disables")
        check(not helper:promptPurchase(), "no prompt without an ownership answer")

        world.ownershipError = nil
        world.productInfoError = "HTTP 503"
        helper:refreshState()
        equal(world.button.Text, "Not Available", "product info failure text")
        check(not helper:promptPurchase(), "no prompt without sale status")

        world.productInfoError = nil
        world.promptError = "prompt failed"
        local ok, err = helper:promptPurchase()
        check(not ok, "prompt error reported")
        equal(err, "prompt failed", "prompt error")

        world.promptError = nil
        check(helper:promptPurchase(), "debounce released after failures")
    end)
end)

case("stale refresh results never overwrite newer state", function()
    withHelper(function(world, helper)
        world.holdOwnership = true
        helper:connectButton(world.button :: any) -- parked on the ownership query
        equal(#world.heldThreads, 1, "first refresh parked")

        world.holdOwnership = false
        world.ownership = { Owned = true, Active = true }
        helper:refreshState()
        equal(world.button.Text, "Owned", "newest refresh applied")

        task.spawn(world.heldThreads[1], { Owned = false, Active = false })
        equal(world.button.Text, "Owned", "stale refresh discarded")
    end)
end)

case("destroy disconnects listeners and stops prompting", function()
    withHelper(function(world, helper)
        helper:connectButton(world.button :: any)
        equal(world.activated.connectionCount(), 1, "Activated connected")
        equal(world.finished.connectionCount(), 1, "PromptGamePassPurchaseFinished connected")
        local text, queries = world.button.Text, world.ownershipQueries
        helper:destroy()

        world.activated:Fire()
        world.finished:Fire(world.player, PASS_ID, true)
        equal(world.prompts, 0, "no prompt after destroy")
        equal(world.ownershipQueries, queries, "no refresh after destroy")
        equal(world.button.Text, text, "button untouched after destroy")
        check(not helper:promptPurchase(), "promptPurchase refused after destroy")
        equal(world.activated.connectionCount(), 0, "Activated listeners")
        equal(world.finished.connectionCount(), 0, "PromptGamePassPurchaseFinished listeners")
    end)
end)

case("construction requires a LocalPlayer and a positive integer pass id", function()
    local realPlayers = PassPurchaseHelper._players
    PassPurchaseHelper._players = { LocalPlayer = nil } :: any
    local ok = pcall(PassPurchaseHelper.new, PASS_ID)
    PassPurchaseHelper._players = realPlayers
    check(not ok, "server-side construction rejected")
    check(not pcall(PassPurchaseHelper.new, 1.5), "fractional pass id rejected")
    check(not pcall(PassPurchaseHelper.new, -1), "negative pass id rejected")
end)

return cases
