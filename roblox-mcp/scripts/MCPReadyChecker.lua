--!strict
-- Status: experimental
-- Last verified: 2026-12-06
-- Test coverage: no automated coverage
-- Intended use: example; adapt and test before production.

--[[
MCPReadyChecker.lua
Diagnostic report for use through Studio MCP execute_luau. Successfully running
this code already proves that the MCP execution path is available; the report
focuses on Studio mode, core services, script counts, and Script Sync state.
]]

local HttpService = game:GetService("HttpService")
local RunService = game:GetService("RunService")

local MCPReadyChecker = {}

type ServiceSummary = {
    name: string,
    className: string,
    syncStatus: string,
    scriptCount: number,
    moduleCount: number,
    childCount: number,
}

type ServicePresence = {
    present: boolean,
    childCount: number?,
    error: string?,
}

type ScriptSyncSummary = {
    available: boolean,
    error: string?,
}

local function getScriptSyncService(): Instance?
    local ok, service = pcall(function()
        return game:GetService("InstanceFileSyncService")
    end)
    if ok then
        return service
    end
    return nil
end

function MCPReadyChecker.summarizeService(service: Instance): ServiceSummary
    local syncStatus = "unavailable"
    local syncService = getScriptSyncService()
    if syncService then
        local statusOk, status = pcall(function()
            return (syncService :: any):GetStatus(service)
        end)
        syncStatus = if statusOk then tostring(status) else "error: " .. tostring(status)
    end

    local scriptCount = 0
    local moduleCount = 0
    for _, descendant in service:GetDescendants() do
        if descendant:IsA("Script") or descendant:IsA("LocalScript") then
            scriptCount += 1
        elseif descendant:IsA("ModuleScript") then
            moduleCount += 1
        end
    end

    return {
        name = service.Name,
        className = service.ClassName,
        syncStatus = syncStatus,
        scriptCount = scriptCount,
        moduleCount = moduleCount,
        childCount = #service:GetChildren(),
    }
end

function MCPReadyChecker.checkServices(): { [string]: ServicePresence }
    local serviceNames = {
        "Workspace",
        "ServerScriptService",
        "ReplicatedStorage",
        "StarterGui",
        "StarterPlayer",
        "Lighting",
        "Players",
    }

    local result: { [string]: ServicePresence } = {}
    for _, name in serviceNames do
        local ok, service = pcall(function()
            return game:GetService(name)
        end)
        if ok then
            result[name] = {
                present = true,
                childCount = #(service :: Instance):GetChildren(),
            }
        else
            result[name] = {
                present = false,
                error = tostring(service),
            }
        end
    end
    return result
end

function MCPReadyChecker.buildReport(): { [string]: any }
    local starterPlayer = game:GetService("StarterPlayer")
    local starterPlayerScripts = starterPlayer:FindFirstChild("StarterPlayerScripts")
    local starterSummary: ServiceSummary | { name: string, present: boolean }
    if starterPlayerScripts then
        starterSummary = MCPReadyChecker.summarizeService(starterPlayerScripts)
    else
        starterSummary = { name = "StarterPlayerScripts", present = false }
    end

    local scriptSync: ScriptSyncSummary
    local syncService = getScriptSyncService()
    if syncService then
        scriptSync = { available = true }
    else
        scriptSync = {
            available = false,
            error = "InstanceFileSyncService unavailable (Script Sync beta may be disabled)",
        }
    end

    return {
        dataModelName = game.Name,
        placeId = game.PlaceId,
        gameId = game.GameId,
        isStudio = RunService:IsStudio(),
        isRunning = RunService:IsRunning(),
        isEditMode = RunService:IsStudio() and not RunService:IsRunning(),
        services = MCPReadyChecker.checkServices(),
        scriptSync = scriptSync,
        keyServices = {
            ServerScriptService = MCPReadyChecker.summarizeService(
                game:GetService("ServerScriptService")
            ),
            ReplicatedStorage = MCPReadyChecker.summarizeService(
                game:GetService("ReplicatedStorage")
            ),
            StarterPlayerScripts = starterSummary,
        },
    }
end

function MCPReadyChecker.getReport(): string
    local report = MCPReadyChecker.buildReport()
    local ok, encoded = pcall(function()
        return HttpService:JSONEncode(report)
    end)
    if ok then
        return encoded
    end
    return "Error encoding report: " .. tostring(encoded)
end

return MCPReadyChecker
