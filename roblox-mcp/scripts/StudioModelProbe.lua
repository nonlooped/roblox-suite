--!strict
-- Status: experimental
-- Last verified: 2026-12-06
-- Test coverage: no automated coverage
-- Intended use: example; adapt and test before production.

--[[
StudioModelProbe.lua
Bounded game-tree summarizer for Studio MCP exploration prompts. Depth and
child limits are mandatory so large places do not produce unbounded output.
Values that JSON cannot represent are converted with tostring().
]]

local HttpService = game:GetService("HttpService")

local StudioModelProbe = {}

export type ProbeOptions = {
    maxDepth: number?,
    includeProperties: boolean?,
    propertyNames: { string }?,
    includeAttributes: boolean?,
    maxChildren: number?,
}

export type InstanceSummary = {
    name: string,
    className: string,
    path: string,
    attributes: { [string]: any }?,
    properties: { [string]: any }?,
    children: { InstanceSummary }?,
    childCount: number,
    truncated: boolean?,
}

type ResolvedOptions = {
    maxDepth: number,
    includeProperties: boolean,
    propertyNames: { string },
    includeAttributes: boolean,
    maxChildren: number,
}

local DEFAULT_OPTIONS: ResolvedOptions = {
    maxDepth = 2,
    includeProperties = false,
    propertyNames = {
        "Archivable",
        "Enabled",
        "Visible",
        "Transparency",
        "Reflectance",
        "Value",
        "Text",
    },
    includeAttributes = true,
    maxChildren = 50,
}

local function positiveInteger(value: number?, fallback: number): number
    local resolved = if value == nil then fallback else value
    assert(resolved > 0 and resolved % 1 == 0, "probe limits must be positive integers")
    return resolved
end

local function mergeOptions(options: ProbeOptions?): ResolvedOptions
    local source: ProbeOptions = options or {}
    local maxDepth = positiveInteger(source.maxDepth, DEFAULT_OPTIONS.maxDepth)
    return {
        maxDepth = maxDepth,
        includeProperties = if source.includeProperties == nil
            then DEFAULT_OPTIONS.includeProperties
            else source.includeProperties,
        propertyNames = source.propertyNames or DEFAULT_OPTIONS.propertyNames,
        includeAttributes = if source.includeAttributes == nil
            then DEFAULT_OPTIONS.includeAttributes
            else source.includeAttributes,
        maxChildren = positiveInteger(source.maxChildren, DEFAULT_OPTIONS.maxChildren),
    }
end

local function jsonSafe(value: any): any
    local valueType = typeof(value)
    if valueType == "string" or valueType == "number" or valueType == "boolean" then
        return value
    end
    return tostring(value)
end

local function summarizeRecursive(
    instance: Instance,
    options: ResolvedOptions,
    depth: number
): InstanceSummary
    local entry: InstanceSummary = {
        name = instance.Name,
        className = instance.ClassName,
        path = instance:GetFullName(),
        childCount = 0,
    }

    if options.includeAttributes then
        local attributes: { [string]: any } = {}
        for name, value in instance:GetAttributes() do
            attributes[name] = jsonSafe(value)
        end
        if next(attributes) then
            entry.attributes = attributes
        end
    end

    if options.includeProperties then
        local properties: { [string]: any } = {}
        if instance.Parent then
            properties.Parent = instance.Parent.Name
        end
        for _, propertyName in options.propertyNames do
            local propertyOk, propertyValue = pcall(function()
                return (instance :: any)[propertyName]
            end)
            if propertyOk and propertyValue ~= nil then
                properties[propertyName] = jsonSafe(propertyValue)
            end
        end
        if next(properties) then
            entry.properties = properties
        end
    end

    local children = instance:GetChildren()
    entry.childCount = #children
    if depth < options.maxDepth then
        local childSummaries: { InstanceSummary } = {}
        for index = 1, math.min(#children, options.maxChildren) do
            table.insert(childSummaries, summarizeRecursive(children[index], options, depth + 1))
        end
        entry.children = childSummaries
        entry.truncated = #children > options.maxChildren
    end

    return entry
end

function StudioModelProbe.summarize(instance: Instance, options: ProbeOptions?): InstanceSummary
    assert(typeof(instance) == "Instance", "instance must be an Instance")
    return summarizeRecursive(instance, mergeOptions(options), 0)
end

function StudioModelProbe.summarizeServices(
    serviceNames: { string }?,
    options: ProbeOptions?
): { [string]: any }
    local resolvedServiceNames: { string } = serviceNames
        or {
            "Workspace",
            "ServerScriptService",
            "ReplicatedStorage",
            "StarterGui",
            "StarterPack",
            "Lighting",
        }

    local result: { [string]: any } = {
        dataModelName = game.Name,
        placeId = game.PlaceId,
    }
    for _, name in resolvedServiceNames do
        local ok, service = pcall(function()
            return game:GetService(name)
        end)
        if ok then
            result[name] = StudioModelProbe.summarize(service, options)
        else
            result[name] = { error = tostring(service) }
        end
    end
    return result
end

local function encodeJson(value: any, label: string): string
    local ok, encoded = pcall(function()
        return HttpService:JSONEncode(value)
    end)
    if ok then
        return encoded
    end
    return `Error encoding {label}: {tostring(encoded)}`
end

function StudioModelProbe.summarizeAsJson(instance: Instance, options: ProbeOptions?): string
    return encodeJson(StudioModelProbe.summarize(instance, options), "summary")
end

function StudioModelProbe.summarizeServicesAsJson(
    serviceNames: { string }?,
    options: ProbeOptions?
): string
    return encodeJson(StudioModelProbe.summarizeServices(serviceNames, options), "service summary")
end

return StudioModelProbe
