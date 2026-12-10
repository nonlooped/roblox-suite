--!strict
-- Behavioral spec for TeleportHelper reserved-server allocation against an
-- in-memory fake DataStore. Runs headlessly (tests/lune/run.luau) and in Studio
-- (RunRegressionTests) without teleporting anyone.
local TeleportHelper = require(script.Parent.Parent.scripts.TeleportHelper)

type Case = { name: string, run: () -> () }
type AllocationRecord = TeleportHelper.AllocationRecord

local PLACE_ID = 100
local MATCH_ID = "match-42"
local KEY = `reserved_{PLACE_ID}_{MATCH_ID}`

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

local function record(id: string, serverId: string, expiresAt: number): AllocationRecord
    return {
        allocationId = id,
        reservedServerId = serverId,
        placeId = PLACE_ID,
        matchId = MATCH_ID,
        state = "allocated",
        createdAt = 1000,
        expiresAt = expiresAt,
        destinationJobId = nil,
    }
end

-- Fake store; `failAfterCommit`/`failBeforeCommit` make the next UpdateAsync
-- ambiguous (committed, then errors) or a clean failure.
local function newFakeStore()
    local fake = {
        data = {} :: { [string]: any },
        updates = 0,
        reads = 0,
        failAfterCommit = false,
        failBeforeCommit = false,
        lastGetOptions = nil :: any,
    }
    function fake.GetAsync(_: any, key: string, options: any): any
        fake.reads += 1
        fake.lastGetOptions = options
        return copy(fake.data[key])
    end
    function fake.UpdateAsync(_: any, key: string, transform: (any) -> any): any
        fake.updates += 1
        if fake.failBeforeCommit then
            fake.failBeforeCommit = false
            error("Internal error", 0)
        end
        local nextValue = transform(copy(fake.data[key]))
        if nextValue ~= nil then
            fake.data[key] = copy(nextValue)
        end
        if fake.failAfterCommit then
            fake.failAfterCommit = false
            error("Internal error", 0)
        end
        return copy(nextValue)
    end
    return fake
end

local function withStore(body: (any) -> ())
    local fake = newFakeStore()
    local realStore = TeleportHelper._store
    TeleportHelper._store = fake :: any
    local ok, err = pcall(function()
        body(fake)
    end)
    TeleportHelper._store = realStore
    if not ok then
        error(err, 0)
    end
end

local cases: { Case } = {}
local function case(name: string, run: () -> ())
    table.insert(cases, { name = name, run = run })
end

case("selection keeps an unexpired winner and replaces expired or legacy records", function()
    local first = record("first", "server-a", 2000)
    local second = record("second", "server-b", 2000)
    local stored = TeleportHelper._selectAllocation(nil, first, 1000)
    equal(TeleportHelper._selectAllocation(stored, second, 1000).allocationId, "first", "winner")

    local legacy = { allocationId = "legacy", accessCode = "legacy-code", expiresAt = 2000 }
    equal(TeleportHelper._selectAllocation(legacy, second, 1000).allocationId, "second", "legacy")
    equal(TeleportHelper._selectAllocation(first, second, 2000).allocationId, "second", "expiry")
end)

case("concurrent allocators converge on the first published server", function()
    withStore(function(store)
        local first = TeleportHelper._allocate(PLACE_ID, MATCH_ID)
        local second = TeleportHelper._allocate(PLACE_ID, MATCH_ID)
        check(first and second, "both allocators succeed")
        local a, b = first :: AllocationRecord, second :: AllocationRecord
        equal(b.allocationId, a.allocationId, "shared allocation")
        equal(b.reservedServerId, a.reservedServerId, "shared reserved server")
        equal(store.data[KEY].reservedServerId, a.reservedServerId, "stored winner")
    end)
end)

case("an ambiguous publish is reconciled from a fresh read, not re-published", function()
    withStore(function(store)
        store.failAfterCommit = true
        local allocation = TeleportHelper._allocate(PLACE_ID, MATCH_ID)
        check(allocation, "committed allocation recovered")
        equal((allocation :: AllocationRecord).allocationId, store.data[KEY].allocationId, "id")
        equal(store.updates, 1, "single publish")
        check(store.lastGetOptions and store.lastGetOptions.UseCache == false, "uncached read")
    end)
end)

case("a failed publish reports an error without inventing an allocation", function()
    withStore(function(store)
        store.failBeforeCommit = true
        local allocation, err = TeleportHelper._allocate(PLACE_ID, MATCH_ID)
        equal(allocation, nil, "allocation")
        equal(err, "Internal error", "error")
        equal(store.data[KEY], nil, "nothing stored")
    end)
end)

case("state only moves forward and keeps the recorded destination", function()
    withStore(function(store)
        local arrived = record("first", "server-a", os.time() + 60)
        arrived.state = "arrived"
        arrived.destinationJobId = "job-1"
        store.data[KEY] = copy(arrived)

        local updated = TeleportHelper._updateState(arrived, "teleporting", nil)
        check(updated, "late teleport accepted")
        equal(store.data[KEY].state, "arrived", "state not regressed")
        equal(store.data[KEY].destinationJobId, "job-1", "destination kept")
    end)
end)

case("updates for a replaced allocation are refused", function()
    withStore(function(store)
        store.data[KEY] = record("other", "server-b", os.time() + 60)
        local mine = record("mine", "server-a", os.time() + 60)
        local updated, err = TeleportHelper._updateState(mine, "teleporting", nil)
        equal(updated, nil, "update result")
        check(type(err) == "string", "explains the refusal")
        equal(store.data[KEY].allocationId, "other", "other allocation untouched")
        equal(store.data[KEY].state, "allocated", "other state untouched")
    end)
end)

case("arrival records this server and rejects mismatched ids", function()
    withStore(function(store)
        local teleporting = record("first", "server-a", os.time() + 60)
        teleporting.state = "teleporting"
        store.data[KEY] = copy(teleporting)

        local rejected = TeleportHelper.markReservedServerArrival(PLACE_ID, MATCH_ID, "wrong")
        check(not rejected, "mismatched id rejected")
        equal(store.data[KEY].state, "teleporting", "state unchanged")

        local ok, updated = TeleportHelper.markReservedServerArrival(PLACE_ID, MATCH_ID, "first")
        check(ok and updated, "arrival recorded")
        equal(store.data[KEY].state, "arrived", "arrived state")
        equal(store.data[KEY].destinationJobId, game.JobId, "destination job")
    end)
end)

case("reserved teleports validate input before touching the store", function()
    withStore(function(store)
        local inputs: { { any } } = {
            { {}, PLACE_ID, MATCH_ID },
            { {}, 0, MATCH_ID },
            { {}, 1.5, MATCH_ID },
            { {}, PLACE_ID, "" },
            { {}, PLACE_ID, string.rep("m", 21) },
            { { { UserId = 1 } }, PLACE_ID, MATCH_ID },
        }
        for index, input in inputs do
            local ok, result = TeleportHelper.teleportToReservedServer(input[1], input[2], input[3])
            check(not ok, `input {index} rejected`)
            equal(result.state, "failed", `input {index} state`)
        end
        equal(store.updates + store.reads, 0, "store calls")
    end)
end)

return cases
