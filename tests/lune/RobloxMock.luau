--[[
Minimal headless stand-ins for the Roblox APIs that the critical-domain
reference scripts and their specs touch. Services are inert by default: live
calls (DataStore, Marketplace, Teleport, HTTP) raise "not mocked" errors, so
specs must inject deterministic fakes through each script's `_` test seams.

The repository tree is exposed Rojo-style (folders, `X.luau` ModuleScripts,
`X.server.luau` Scripts) so `script.Parent...` paths and `require(instance)`
behave as they do in Studio.
]]

local fs = require("@lune/fs")
local luau = require("@lune/luau")
local serde = require("@lune/serde")
local task = require("@lune/task")

local RobloxMock = {}

-- Rojo naming; longer suffixes first so `X.server.luau` is not a ModuleScript.
local SCRIPT_SUFFIXES = {
    { pattern = "%.server%.luau", className = "Script" },
    { pattern = "%.client%.luau", className = "LocalScript" },
    { pattern = "%.luau", className = "ModuleScript" },
}

-- Top-level directories mirrored into ReplicatedStorage.RobloxSuite (plus tests/).
local function isMappedRootDirectory(name: string): boolean
    return name == "roblox" or string.find(name, "^roblox%-") ~= nil or name == "tests"
end

local instances = setmetatable({}, { __mode = "k" })

local function newInstance(className: string, props: { [string]: any }?)
    local instance = props or {}
    instance.ClassName = className
    instance.Name = instance.Name or className
    function instance.IsA(_, name: string): boolean
        return name == className or name == "Instance"
    end
    instances[instance] = true
    return instance
end

local function newSignal()
    local handlers = {}
    local signal = {}
    function signal.Connect(_, handler)
        local connection = { Connected = true }
        function connection.Disconnect()
            connection.Connected = false
            handlers[connection] = nil
        end
        handlers[connection] = handler
        return connection
    end
    function signal.Fire(_, ...)
        for _, handler in table.clone(handlers) do
            task.spawn(handler, ...)
        end
    end
    return signal
end

local function unmocked(name: string)
    return function()
        error(`{name} is not mocked; inject a fake through the script's test seam`, 2)
    end
end

local Enum = setmetatable({}, {
    __index = function(enums, enumName: string)
        local items = setmetatable({}, {
            __index = function(items, itemName: string)
                local item = table.freeze({ EnumType = enumName, Name = itemName })
                rawset(items, itemName, item)
                return item
            end,
        })
        rawset(enums, enumName, items)
        return items
    end,
})

local constructors = {
    DataStoreGetOptions = function()
        return { UseCache = true }
    end,
    DataStoreSetOptions = function()
        local metadata = {}
        return {
            SetMetadata = function(_, value)
                metadata = value
            end,
            GetMetadata = function()
                return metadata
            end,
        }
    end,
    TeleportOptions = function()
        local data = nil
        return {
            SetTeleportData = function(_, value)
                data = value
            end,
            GetTeleportData = function()
                return data
            end,
        }
    end,
}

local Instance = {
    new = function(className: string)
        local constructor = constructors[className]
        if not constructor then
            error(`Instance.new("{className}") is not mocked`, 2)
        end
        return newInstance(className, constructor())
    end,
}

local function mockTypeof(value: any): string
    return if instances[value] then "Instance" else typeof(value)
end

local function newServices()
    local guidCount = 0
    return {
        DataStoreService = newInstance("DataStoreService", {
            GetDataStore = function(_, name: string)
                return newInstance("DataStore", {
                    Name = name,
                    GetAsync = unmocked("DataStore:GetAsync"),
                    SetAsync = unmocked("DataStore:SetAsync"),
                    UpdateAsync = unmocked("DataStore:UpdateAsync"),
                    RemoveAsync = unmocked("DataStore:RemoveAsync"),
                })
            end,
            GetRequestBudgetForRequestType = function()
                return 100
            end,
        }),
        HttpService = newInstance("HttpService", {
            JSONEncode = function(_, value)
                return serde.encode("json", value)
            end,
            JSONDecode = function(_, text: string)
                return serde.decode("json", text)
            end,
            GenerateGUID = function(_, wrapInCurlyBraces: boolean?)
                guidCount += 1
                local guid = string.format("00000000-0000-4000-8000-%012x", guidCount)
                return if wrapInCurlyBraces == false then guid else `\{{guid}\}`
            end,
            GetSecret = unmocked("HttpService:GetSecret"),
            RequestAsync = unmocked("HttpService:RequestAsync"),
        }),
        MarketplaceService = newInstance("MarketplaceService", {
            PromptGamePassPurchaseFinished = newSignal(),
            GetPassOwnershipAsync = unmocked("MarketplaceService:GetPassOwnershipAsync"),
            GetProductInfoAsync = unmocked("MarketplaceService:GetProductInfoAsync"),
            PromptGamePassPurchase = unmocked("MarketplaceService:PromptGamePassPurchase"),
        }),
        Players = newInstance("Players", {
            LocalPlayer = nil,
            PlayerAdded = newSignal(),
            PlayerRemoving = newSignal(),
            GetPlayers = function()
                return {}
            end,
        }),
        ReplicatedStorage = newInstance("ReplicatedStorage"),
        RunService = newInstance("RunService", {
            IsClient = function()
                return false
            end,
            IsServer = function()
                return true
            end,
            IsStudio = function()
                return false
            end,
        }),
        TeleportService = newInstance("TeleportService", {
            TeleportAsync = unmocked("TeleportService:TeleportAsync"),
        }),
    }
end

-- Creates an isolated Roblox environment rooted at the repository directory.
-- `ReplicatedStorage.RobloxSuite` mirrors default.project.json.
function RobloxMock.new(root: string)
    local mock = { output = {} }
    local services = newServices()
    local moduleCache = {}

    local game = newInstance("DataModel", {
        JobId = "lune-mock-job-id",
        PlaceId = 0,
        GetService = function(_, name: string)
            return services[name] or error(`game:GetService("{name}") is not mocked`, 2)
        end,
    })

    local function record(prefix: string, ...)
        local parts = table.pack(...)
        for index = 1, parts.n do
            parts[index] = tostring(parts[index])
        end
        table.insert(mock.output, prefix .. table.concat(parts, " ", 1, parts.n))
    end

    -- Builds the instance tree eagerly: Lune's fs calls yield, and yielding is
    -- not allowed inside the __index metamethod used for `script.Parent.X`.
    local function node(path: string, name: string, parent, className: string, file: string?)
        local children = {}
        local self = newInstance(className, { Name = name, Parent = parent, _file = file })
        if file == nil then
            for _, entry in fs.readDir(path) do
                local entryPath = `{path}/{entry}`
                if fs.isDir(entryPath) then
                    if parent ~= services.ReplicatedStorage or isMappedRootDirectory(entry) then
                        children[entry] = node(entryPath, entry, self, "Folder")
                    end
                else
                    for _, kind in SCRIPT_SUFFIXES do
                        local childName = string.match(entry, `^(.+){kind.pattern}$`)
                        if childName then
                            children[childName] =
                                node(entryPath, childName, self, kind.className, entryPath)
                            break
                        end
                    end
                end
            end
        end

        self.FindFirstChild = function(_, childName: string)
            return children[childName]
        end
        self.WaitForChild = function(_, childName: string)
            return children[childName]
                or error(`Infinite yield: {path}/{childName} does not exist`, 2)
        end
        return setmetatable(self, {
            __index = function(_, key: string)
                return children[key]
                    or error(`{key} is not a valid member of {className} "{name}"`, 2)
            end,
        })
    end

    local function execute(scriptInstance)
        local file = rawget(scriptInstance, "_file")
        local environment = {
            Enum = Enum,
            Instance = Instance,
            game = game,
            print = function(...)
                record("", ...)
            end,
            require = mock.require,
            script = scriptInstance,
            task = task,
            typeof = mockTypeof,
            warn = function(...)
                record("[warn] ", ...)
            end,
        }
        local bytecode = luau.compile(fs.readFile(file))
        return luau.load(bytecode, { debugName = file, environment = environment })()
    end

    function mock.require(module)
        if type(module) ~= "table" or rawget(module, "ClassName") ~= "ModuleScript" then
            error("Attempted to call require with invalid argument(s).", 2)
        end
        local file = rawget(module, "_file")
        if moduleCache[file] == nil then
            local result = execute(module)
            if result == nil then
                error(`Module code did not return exactly one value: {file}`, 2)
            end
            moduleCache[file] = result
        end
        return moduleCache[file]
    end

    -- Resolves a Rojo-style instance path such as "tests/RunRegressionTests".
    function mock.find(relativePath: string)
        local current = mock.root
        for segment in string.gmatch(relativePath, "[^/]+") do
            current = current:WaitForChild(segment)
        end
        return current
    end

    -- Runs a Script (e.g. a `.server.luau` entry point) with the mock globals.
    function mock.run(relativePath: string)
        return execute(mock.find(relativePath))
    end

    mock.game = game
    mock.services = services
    mock.root = node(root, "RobloxSuite", services.ReplicatedStorage, "Folder")
    services.ReplicatedStorage.WaitForChild = function(_, childName: string)
        assert(childName == "RobloxSuite", `ReplicatedStorage.{childName} is not mocked`)
        return mock.root
    end
    return mock
end

return RobloxMock
