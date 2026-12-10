--!strict
-- Behavioral spec for SafeDataStore against an in-memory fake DataStore. Runs
-- headlessly (tests/lune/run.luau) and in Studio (RunRegressionTests).
local SafeDataStore = require(script.Parent.Parent.scripts.SafeDataStore)

type Case = { name: string, run: () -> () }
type Entry = { value: any, userIds: { number }, metadata: { [string]: any } }
type Failure = { when: "before" | "after", message: string }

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

local function copy(value: any): any
    if type(value) ~= "table" then
        return value
    end
    local result = {}
    for key, item in value do
        result[key] = copy(item)
    end
    return result
end

-- Fake store: write failures fire "before" (nothing committed) or "after"
-- (committed, then the call errors: the ambiguous case).
local function newFakeStore()
    local fake = {
        entries = {} :: { [string]: Entry },
        calls = {} :: { [string]: number },
        failures = {} :: { Failure },
        readFailures = {} :: { string },
        lastGetOptions = nil :: any,
    }

    local function count(method: string)
        fake.calls[method] = (fake.calls[method] or 0) + 1
    end

    local function keyInfo(entry: Entry?): any
        if not entry then
            return nil
        end
        local snapshot = copy(entry)
        return {
            GetUserIds = function()
                return copy(snapshot.userIds)
            end,
            GetMetadata = function()
                return copy(snapshot.metadata)
            end,
        }
    end

    local function write(commit: () -> (any, any)): (any, any)
        local failure = table.remove(fake.failures, 1)
        if failure and failure.when == "before" then
            error(failure.message, 0)
        end
        local value, info = commit()
        if failure then
            error(failure.message, 0)
        end
        return value, info
    end

    function fake.GetAsync(_: any, key: string, options: any): (any, any)
        count("GetAsync")
        fake.lastGetOptions = options
        local readFailure = table.remove(fake.readFailures, 1)
        if readFailure then
            error(readFailure, 0)
        end
        local entry = fake.entries[key]
        return copy(entry and entry.value), keyInfo(entry)
    end

    function fake.UpdateAsync(_: any, key: string, transform: (any, any) -> ...any): (any, any)
        count("UpdateAsync")
        return write(function()
            local entry = fake.entries[key]
            local newValue, userIds, metadata =
                transform(copy(entry and entry.value), keyInfo(entry))
            if newValue == nil then
                return nil, nil
            end
            -- Like Roblox, omitted userIds/metadata are cleared, not kept.
            local updated: Entry = {
                value = copy(newValue),
                userIds = copy(userIds or {}),
                metadata = copy(metadata or {}),
            }
            fake.entries[key] = updated
            return copy(newValue), keyInfo(updated)
        end)
    end

    function fake.SetAsync(_: any, key: string, value: any, userIds: any, options: any): any
        count("SetAsync")
        return write(function()
            fake.entries[key] = {
                value = copy(value),
                userIds = copy(userIds or {}),
                metadata = copy(if options then options:GetMetadata() else {}),
            }
            return "version-1", nil
        end)
    end

    return fake
end

local function newHarness(store: any, budget: ((any, any) -> boolean)?): SafeDataStore.SafeDataStore
    local harness = setmetatable({
        _store = store,
        _name = "spec",
        _maxRetries = 3,
        _backoffBase = 0,
        _backoffCap = 0,
        _log = function() end,
        _waitForBudget = budget or function()
            return true
        end,
    }, SafeDataStore)
    return (harness :: any) :: SafeDataStore.SafeDataStore
end

local cases: { Case } = {}
local function case(name: string, run: () -> ())
    table.insert(cases, { name = name, run = run })
end

case("ambiguous non-idempotent write is unknown and never replayed", function()
    local store = newFakeStore()
    table.insert(store.failures, { when = "after", message = "502: Internal error" })
    local result = newHarness(store):setAsync("player_1", { coins = 10 })
    equal(result.status, "unknown", "status")
    equal(store.calls.UpdateAsync, 1, "UpdateAsync calls")
    equal(store.entries.player_1.value.coins, 10, "backend value despite the error")
end)

case("idempotent writes replay transient failures only", function()
    local store = newFakeStore()
    table.insert(store.failures, { when = "before", message = "Internal error" })
    table.insert(store.failures, { when = "before", message = "Request was throttled" })
    local result = newHarness(store):setAsync("k", 1, nil, nil, { idempotent = true })
    equal(result.status, "committed", "status after transient replays")
    equal(result.attempts, 3, "attempts")
    equal(store.calls.UpdateAsync, 3, "UpdateAsync calls")

    local permanent = newFakeStore()
    table.insert(permanent.failures, { when = "before", message = "105: value too large" })
    local failed = newHarness(permanent):setAsync("k", 1, nil, nil, { idempotent = true })
    equal(failed.status, "unknown", "status after permanent error")
    equal(permanent.calls.UpdateAsync, 1, "permanent errors are not replayed")
end)

case("reconcile classifies an ambiguous write from a fresh uncached read", function()
    local function reconcile(fresh: any): SafeDataStore.WriteStatus
        return if type(fresh) == "table" and fresh.operationId == "op-1"
            then "committed"
            else "rejected"
    end
    local options = { idempotent = true, reconcile = reconcile }

    local store = newFakeStore()
    table.insert(store.failures, { when = "after", message = "Internal error" })
    local committed = newHarness(store):setAsync("k", { operationId = "op-1" }, nil, nil, options)
    equal(committed.status, "committed", "committed status")
    equal(store.calls.UpdateAsync, 1, "a reconciled write is not replayed")
    check(store.lastGetOptions and store.lastGetOptions.UseCache == false, "read bypasses cache")

    local lost = newFakeStore()
    table.insert(lost.failures, { when = "before", message = "Internal error" })
    local rejected = newHarness(lost):setAsync("k", { operationId = "op-1" }, nil, nil, options)
    equal(rejected.status, "rejected", "rejected status")
    equal(lost.calls.UpdateAsync, 1, "a rejected write is not replayed")
end)

case("budget timeout is rejected before sending and unknown after an attempt", function()
    local store = newFakeStore()
    local never = newHarness(store, function()
        return false
    end)
    local rejected = never:setAsync("k", 1, nil, nil, { idempotent = true })
    equal(rejected.status, "rejected", "status before any request")
    equal(rejected.attempts, 0, "attempts")
    equal(store.calls.UpdateAsync, nil, "UpdateAsync calls")

    local budgetChecks = 0
    local oneRound = newHarness(store, function()
        budgetChecks += 1
        return budgetChecks <= 2 -- read + write budget for the first attempt only
    end)
    table.insert(store.failures, { when = "before", message = "Internal error" })
    local result = oneRound:setAsync("k", 1, nil, nil, { idempotent = true })
    equal(result.status, "unknown", "status after an ambiguous attempt")
    equal(result.error, "Internal error", "error from the ambiguous attempt")
end)

case("omitted userIds or metadata are preserved atomically", function()
    local store = newFakeStore()
    store.entries.k = { value = 1, userIds = { 7 }, metadata = { source = "seed" } }
    local safe = newHarness(store)

    equal(safe:setAsync("k", 2).status, "committed", "value-only status")
    equal(store.entries.k.userIds[1], 7, "userIds kept")
    equal(store.entries.k.metadata.source, "seed", "metadata kept")

    equal(safe:setAsync("k", 3, { 8 }).status, "committed", "userIds-only status")
    equal(store.entries.k.userIds[1], 8, "userIds replaced")
    equal(store.entries.k.metadata.source, "seed", "metadata still kept")

    equal(safe:setAsync("k", 4, { 9 }, { source = "new" }).status, "committed", "full status")
    equal(store.calls.SetAsync, 1, "full replacement uses SetAsync")
    equal(store.entries.k.metadata.source, "new", "metadata replaced")
end)

case("cancelled or failing transforms are definite rejections", function()
    local store = newFakeStore()
    store.entries.k = { value = 5, userIds = {}, metadata = {} }
    store.entries.text = { value = "five", userIds = {}, metadata = {} }
    local safe = newHarness(store)

    local cancelled = safe:updateAsync("k", function()
        return nil
    end)
    equal(cancelled.status, "rejected", "cancel status")
    equal(cancelled.error, "Cancelled", "cancel error")

    local failed = safe:updateAsync("k", function()
        error("boom", 0)
    end)
    equal(failed.status, "rejected", "transform error status")
    equal(failed.error, "boom", "transform error")

    local invalid = safe:updateAsync("k", function()
        return 6, { 1.5 }
    end)
    equal(invalid.status, "rejected", "invalid userIds status")

    local notNumber = safe:incrementAsync("text")
    equal(notNumber.status, "rejected", "increment of a non-number")
    equal(store.entries.k.value, 5, "value unchanged")
    equal(store.calls.UpdateAsync, 4, "each update sent exactly once")
end)

case("incrementAsync is one atomic update and is never replayed", function()
    local store = newFakeStore()
    local safe = newHarness(store)
    equal(safe:incrementAsync("c").status, "committed", "first increment")
    equal(safe:incrementAsync("c", 4).status, "committed", "second increment")
    equal(store.entries.c.value, 5, "counter value")

    table.insert(store.failures, { when = "after", message = "Internal error" })
    equal(safe:incrementAsync("c").status, "unknown", "ambiguous increment")
    equal(store.calls.UpdateAsync, 3, "ambiguous increment not replayed")
    equal(store.entries.c.value, 6, "committed exactly once")
end)

case("invalid input is rejected before any request", function()
    local store = newFakeStore()
    local safe = newHarness(store)
    local gaps: any = { [1] = 1, [3] = 3 }
    local tooMany = table.create(51, 1)
    local results = {
        safe:setAsync("", 1),
        safe:setAsync(string.rep("k", 51), 1),
        safe:setAsync("k", 1, { 1, 2.5 }),
        safe:setAsync("k", 1, gaps),
        safe:setAsync("k", 1, tooMany),
        safe:incrementAsync("k", 1.5),
        safe:incrementAsync("k", 0 / 0),
        safe:incrementAsync("k", 1, { 0 / 0 }),
        safe:removeAsync(""),
    }
    for index, result in results do
        equal(result.status, "rejected", `input {index} status`)
        equal(result.attempts, 0, `input {index} attempts`)
    end
    check(next(store.calls) == nil, "no store calls")
end)

case("reads retry transient errors but not permanent ones", function()
    local store = newFakeStore()
    store.entries.k = { value = "hello", userIds = {}, metadata = {} }
    local safe = newHarness(store)

    table.insert(store.readFailures, "Request was throttled")
    local value, _, err = safe:getAsync("k")
    equal(value, "hello", "value after transient retry")
    equal(err, nil, "error")
    equal(store.calls.GetAsync, 2, "GetAsync calls")

    table.insert(store.readFailures, "101: Key name can't be empty")
    local missing, _, readError = safe:getAsync("k")
    equal(missing, nil, "value after permanent error")
    check(readError ~= nil, "permanent error returned")
    equal(store.calls.GetAsync, 3, "permanent errors are not retried")
end)

return cases
