--!strict
-- Behavioral spec for RateLimiter with an injected clock. Runs headlessly
-- (tests/lune/run.luau) and in Studio (RunRegressionTests).
local RateLimiter = require(script.Parent.Parent.scripts.RateLimiter)

type Case = { name: string, run: () -> () }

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

local function expectError(callback: () -> (), label: string)
    if pcall(callback) then
        error(`{label}: expected an error`, 2)
    end
end

local function newLimiter(overrides: RateLimiter.Config?)
    local clock = { now = 0 }
    local config: RateLimiter.Config = {
        capacity = 2,
        refillRate = 0.0001,
        defaultMinInterval = 1,
        maxActionsPerPlayer = 1,
        clock = function()
            return clock.now
        end,
    }
    local writable: { [string]: any } = config :: any
    local changes: { [string]: any } = (overrides or {}) :: any
    for key, value in changes do
        writable[key] = value
    end
    return RateLimiter.new(config), clock
end

local cases: { Case } = {}
local function case(name: string, run: () -> ())
    table.insert(cases, { name = name, run = run })
end

case("minimum-interval denials do not consume bucket tokens", function()
    local limiter, clock = newLimiter()
    check(limiter:_canPerformUserId(42, "BuyItem"), "first request accepted")
    clock.now = 0.5
    for attempt = 1, 3 do
        local allowed, reason = limiter:_canPerformUserId(42, "BuyItem")
        check(not allowed, `spam {attempt} denied`)
        equal(reason, "min_interval", `spam {attempt} reason`)
    end
    clock.now = 1
    check(limiter:_canPerformUserId(42, "BuyItem"), "second token still available")
    clock.now = 2
    local allowed, reason = limiter:_canPerformUserId(42, "BuyItem")
    check(not allowed, "bucket empty")
    equal(reason, "token_bucket", "bucket reason")
    limiter:destroy()
end)

case("tokens refill over time", function()
    local limiter, clock = newLimiter({ refillRate = 1 })
    check(limiter:_canPerformUserId(1, "Jump"), "token 1")
    clock.now = 1
    check(limiter:_canPerformUserId(1, "Jump"), "token 2 (refilled)")
    clock.now = 2
    check(limiter:_canPerformUserId(1, "Jump"), "token 3 (refilled)")
    limiter:destroy()
end)

case("per-player action cap bounds memory", function()
    local limiter = newLimiter()
    check(limiter:_canPerformUserId(42, "BuyItem"), "first action accepted")
    local allowed, reason = limiter:_canPerformUserId(42, "Trade")
    check(not allowed, "new action over the cap denied")
    equal(reason, "action_limit", "cap reason")
    equal(limiter.records[42].Trade, nil, "no record created for the denied action")
    limiter:destroy()
end)

case("players are isolated", function()
    local limiter = newLimiter()
    check(limiter:_canPerformUserId(42, "BuyItem"), "player 42 accepted")
    check(not limiter:_canPerformUserId(42, "BuyItem"), "player 42 throttled")
    check(limiter:_canPerformUserId(7, "BuyItem"), "player 7 unaffected")
    limiter:destroy()
end)

case("invalid configuration and arguments are rejected", function()
    expectError(function()
        RateLimiter.new({ capacity = -1 })
    end, "negative capacity")
    expectError(function()
        RateLimiter.new({ refillRate = 0 / 0 })
    end, "NaN refill rate")
    expectError(function()
        RateLimiter.new({ maxActionsPerPlayer = 0.5 })
    end, "fractional action cap")

    local limiter = newLimiter()
    expectError(function()
        limiter:_canPerformUserId(1.5, "BuyItem")
    end, "fractional userId")
    expectError(function()
        limiter:_canPerformUserId(1, "")
    end, "empty action")
    expectError(function()
        limiter:_canPerformUserId(1, string.rep("a", 101))
    end, "oversized action")
    expectError(function()
        limiter:_canPerformUserId(1, "BuyItem", 0)
    end, "zero minInterval")
    expectError(function()
        limiter:canPerform({ UserId = 1 } :: any, "BuyItem")
    end, "non-Player argument")
    limiter:destroy()
end)

case("destroy denies requests, clears records, and disconnects", function()
    local limiter = newLimiter()
    check(limiter._connection ~= nil, "PlayerRemoving connected")
    check(limiter:_canPerformUserId(42, "BuyItem"), "accepted before destroy")
    limiter:destroy()
    limiter:destroy() -- idempotent
    local allowed, reason = limiter:_canPerformUserId(42, "BuyItem")
    check(not allowed, "denied after destroy")
    equal(reason, "destroyed", "destroy reason")
    equal(limiter._connection, nil, "connection released")
    equal(next(limiter.records), nil, "records cleared")
end)

return cases
