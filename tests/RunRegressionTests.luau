--!strict
-- Headless Lune counterpart to RunRegressionTests.server.lua. It shims only the
-- Roblox services needed to load the deterministic fixtures; live DataStore,
-- TeleportService, HttpService, and player-arrival behavior still require Studio.
local fs = require("@lune/fs")
local luau = require("@lune/luau")
local process = require("@lune/process")
local serde = require("@lune/serde")
local luneTask = require("@lune/task")

local root = string.gsub(process.cwd, "/+$", "")
local function repoPath(relative: string): string
    return root .. "/" .. relative
end

if not fs.isFile(repoPath("catalog.json")) then
    error("run `lune run tests/RunRegressionTests.luau` from the repository root", 0)
end

local function markInstance<T>(value: T): T
    if type(value) == "table" then
        (value :: any).__robloxInstance = true
    end
    return value
end

local function newSignal()
    local signal = {}
    function signal:Connect(_callback)
        local connection = { Connected = true }
        function connection:Disconnect()
            self.Connected = false
        end
        return connection
    end
    return markInstance(signal)
end

local function copyValue(value)
    if type(value) ~= "table" then
        return value
    end
    local copy = {}
    for key, child in value do
        copy[key] = copyValue(child)
    end
    return copy
end

local function newDataStore()
    local values = {}
    local store = {}
    function store:GetAsync(_key, _options)
        return copyValue(values[_key])
    end
    function store:UpdateAsync(key, transform)
        local updated = transform(copyValue(values[key]), nil)
        if updated ~= nil then
            values[key] = copyValue(updated)
        end
        return copyValue(values[key])
    end
    function store:SetAsync(key, value)
        values[key] = copyValue(value)
        return nil
    end
    function store:RemoveAsync(key)
        local old = copyValue(values[key])
        values[key] = nil
        return old
    end
    return markInstance(store)
end

local players = markInstance({
    PlayerRemoving = newSignal(),
})
local dataStores = {}
local dataStoreService = markInstance({
    GetDataStore = function(_self, name, scope, _options)
        local key = `{name}/{scope or ""}`
        if not dataStores[key] then
            dataStores[key] = newDataStore()
        end
        return dataStores[key]
    end,
    GetRequestBudgetForRequestType = function(_self, _requestType)
        return 999
    end,
})
local guidCounter = 0
local httpService = markInstance({
    JSONEncode = function(_self, value)
        return serde.encode("json", value)
    end,
    JSONDecode = function(_self, encoded)
        return serde.decode("json", encoded)
    end,
    GenerateGUID = function(_self, _braces)
        guidCounter += 1
        return string.format("00000000-0000-4000-8000-%012x", guidCounter)
    end,
    GetSecret = function(_self, _name)
        return nil
    end,
})
local runService = markInstance({
    IsClient = function(_self)
        return false
    end,
    IsServer = function(_self)
        return true
    end,
})
local services = {
    Players = players,
    DataStoreService = dataStoreService,
    HttpService = httpService,
    RunService = runService,
    TeleportService = markInstance({}),
}

local game = markInstance({ JobId = "headless-lune" })
function game:GetService(name)
    local service = services[name]
    if service == nil then
        error(`headless fixture does not implement service {name}`, 2)
    end
    return service
end

local Instance = {}
function Instance.new(className)
    local object = markInstance({ ClassName = className })
    if className == "DataStoreSetOptions" then
        function object:SetMetadata(metadata)
            self.Metadata = metadata
        end
    elseif className == "TeleportOptions" then
        function object:SetTeleportData(data)
            self.TeleportData = data
        end
    end
    return object
end

local taskShim = luneTask

local function typeofShim(value)
    if type(value) == "table" and value.__robloxInstance then
        return "Instance"
    end
    return type(value)
end

local moduleCache = {}
local loadModule

local function requireShim(target)
    if type(target) ~= "table" or type(target.ModulePath) ~= "string" then
        error("headless fixture only supports require() of fixture ModuleScripts", 2)
    end
    return loadModule(target)
end

local function makeEnvironment(scriptNode)
    return {
        game = game,
        script = scriptNode,
        require = requireShim,
        Instance = Instance,
        typeof = typeofShim,
        task = taskShim,
        Enum = {
            DataStoreRequestType = {
                StandardRead = "StandardRead",
                StandardWrite = "StandardWrite",
                StandardRemove = "StandardRemove",
                StandardList = "StandardList",
            },
            SortDirection = {
                Ascending = "Ascending",
                Descending = "Descending",
            },
        },
    }
end

loadModule = function(moduleNode)
    if moduleCache[moduleNode.ModulePath] ~= nil then
        return moduleCache[moduleNode.ModulePath]
    end
    local source = fs.readFile(repoPath(moduleNode.ModulePath))
    local chunk = luau.load(source, {
        debugName = moduleNode.ModulePath,
        environment = makeEnvironment(moduleNode),
        injectGlobals = true,
    })
    local result = chunk()
    moduleCache[moduleNode.ModulePath] = result
    return result
end

local function node(name, parent)
    return markInstance({
        Name = name,
        Parent = parent,
    })
end

local function addChild(parent, child)
    parent[child.Name] = child
end

local fixtures = {
    {
        skill = "roblox-networking",
        specName = "RateLimiter.spec",
        specPath = "roblox-networking/tests/RateLimiter.spec.lua",
        moduleName = "RateLimiter",
        modulePath = "roblox-networking/scripts/RateLimiter.lua",
    },
    {
        skill = "roblox-datastores",
        specName = "SafeDataStore.spec",
        specPath = "roblox-datastores/tests/SafeDataStore.spec.lua",
        moduleName = "SafeDataStore",
        modulePath = "roblox-datastores/scripts/SafeDataStore.lua",
    },
    {
        skill = "roblox-teleport",
        specName = "TeleportHelper.spec",
        specPath = "roblox-teleport/tests/TeleportHelper.spec.lua",
        moduleName = "TeleportHelper",
        modulePath = "roblox-teleport/scripts/TeleportHelper.lua",
    },
    {
        skill = "roblox-open-cloud",
        specName = "OpenCloudRequest.spec",
        specPath = "roblox-open-cloud/tests/OpenCloudRequest.spec.lua",
        moduleName = "OpenCloudRequest",
        modulePath = "roblox-open-cloud/scripts/OpenCloudRequest.lua",
    },
}

local failures = 0
for _, fixture in fixtures do
    local skillNode = node(fixture.skill, nil)
    local scriptsNode = node("scripts", skillNode)
    local testsNode = node("tests", skillNode)
    local moduleNode = node(fixture.moduleName, scriptsNode)
    moduleNode.ModulePath = fixture.modulePath
    local specNode = node(fixture.specName, testsNode)
    specNode.ModulePath = fixture.specPath
    addChild(skillNode, scriptsNode)
    addChild(skillNode, testsNode)
    addChild(scriptsNode, moduleNode)
    addChild(testsNode, specNode)

    local ok, testOrError = pcall(loadModule, specNode)
    if ok then
        ok, testOrError = pcall(testOrError)
    end
    if ok then
        print(`[PASS] {fixture.specName}`)
    else
        failures += 1
        warn(`[FAIL] {fixture.specName}: {tostring(testOrError)}`)
    end
end

if failures > 0 then
    warn(`{failures} headless regression fixture(s) failed`)
    process.exit(1)
end
print(`{#fixtures} headless regression fixtures passed`)
