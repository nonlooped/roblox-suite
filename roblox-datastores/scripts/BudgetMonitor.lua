--!strict
-- Status: experimental
-- Last verified: 2026-12-06
-- Test coverage: no automated coverage
-- Intended use: example; adapt and test before production.

--[[
BudgetMonitor.lua
Utilities for inspecting DataStore request budgets before batch work. Per-server
rate limits are experience-specific: configure them explicitly at server startup
with DataStoreService:SetRateLimitForRequestType rather than copying universal
numbers. Remember that Open Cloud traffic shares the experience-level budget.
]]

local DataStoreService = game:GetService("DataStoreService")

local BudgetMonitor = {}

type RequestTypeEntry = {
    name: string,
    requestType: Enum.DataStoreRequestType,
}

export type BudgetSnapshot = { [string]: number }

local REQUEST_TYPES: { RequestTypeEntry } = {
    { name = "StandardRead", requestType = Enum.DataStoreRequestType.StandardRead },
    { name = "StandardWrite", requestType = Enum.DataStoreRequestType.StandardWrite },
    { name = "StandardList", requestType = Enum.DataStoreRequestType.StandardList },
    { name = "StandardRemove", requestType = Enum.DataStoreRequestType.StandardRemove },
    { name = "OrderedRead", requestType = Enum.DataStoreRequestType.OrderedRead },
    { name = "OrderedWrite", requestType = Enum.DataStoreRequestType.OrderedWrite },
    { name = "OrderedRemove", requestType = Enum.DataStoreRequestType.OrderedRemove },
    -- GetVersionAsync/GetVersionAtTimeAsync count as StandardRead, not separate categories.
    -- OrderedList is omitted because GetRequestBudgetForRequestType always returns 0 for it.
}

local REQUEST_TYPES_BY_NAME: { [string]: Enum.DataStoreRequestType } = {
    StandardRead = Enum.DataStoreRequestType.StandardRead,
    StandardWrite = Enum.DataStoreRequestType.StandardWrite,
    StandardList = Enum.DataStoreRequestType.StandardList,
    StandardRemove = Enum.DataStoreRequestType.StandardRemove,
    OrderedRead = Enum.DataStoreRequestType.OrderedRead,
    OrderedWrite = Enum.DataStoreRequestType.OrderedWrite,
    OrderedList = Enum.DataStoreRequestType.OrderedList,
    OrderedRemove = Enum.DataStoreRequestType.OrderedRemove,
}

function BudgetMonitor.getBudgets(): BudgetSnapshot
    local snapshot: BudgetSnapshot = {}
    for _, entry in REQUEST_TYPES do
        snapshot[entry.name] = DataStoreService:GetRequestBudgetForRequestType(entry.requestType)
    end
    snapshot.OrderedList = 0
    return snapshot
end

function BudgetMonitor.printAllBudgets()
    print("=== Current DataStore Request Budgets ===")
    for name, budget in BudgetMonitor.getBudgets() do
        if name == "OrderedList" then
            print(string.format("%-20s : %d (inspection always returns 0)", name, budget))
        else
            print(string.format("%-20s : %d", name, budget))
        end
    end
end

function BudgetMonitor.waitForAnyBudget(requestTypeName: string, timeout: number?): boolean
    local enumItem = REQUEST_TYPES_BY_NAME[requestTypeName]
    if not enumItem then
        return false
    end
    if requestTypeName == "OrderedList" then
        warn("Cannot wait for OrderedList budget; inspection always returns 0 for this type.")
        return false
    end

    local start = os.clock()
    while DataStoreService:GetRequestBudgetForRequestType(enumItem) <= 0 do
        if os.clock() - start > (timeout or 30) then
            return false
        end
        task.wait(0.25)
    end
    return true
end

return BudgetMonitor
