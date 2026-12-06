--!strict
-- Status: experimental
-- Last verified: 2026-12-06
-- Test coverage: no automated coverage
-- Intended use: example; adapt and test before production.

--[[
DebugDraw.lua
Temporary non-colliding world visuals for debugging. Parts without a lifetime
remain tracked until DebugDraw.clear(). Lifetime tasks are cancelled by clear().
]]

local DebugDraw = {}

type TrackedPart = {
    lifetimeThread: thread?,
}

local registry: { [BasePart]: TrackedPart } = {}

local function createBasePart(): Part
    local part = Instance.new("Part")
    part.Anchored = true
    part.CanCollide = false
    part.CanQuery = false
    part.CanTouch = false
    part.CastShadow = false
    part.Material = Enum.Material.SmoothPlastic
    return part
end

local function untrack(part: BasePart)
    local entry = registry[part]
    if entry and entry.lifetimeThread then
        task.cancel(entry.lifetimeThread)
    end
    registry[part] = nil
end

local function track(part: BasePart, lifetime: number?)
    local entry: TrackedPart = {}
    registry[part] = entry
    part.Destroying:Once(function()
        registry[part] = nil
    end)

    if lifetime then
        assert(lifetime > 0, "lifetime must be positive")
        entry.lifetimeThread = task.delay(lifetime, function()
            entry.lifetimeThread = nil
            if part.Parent then
                part:Destroy()
            else
                registry[part] = nil
            end
        end)
    end
end

function DebugDraw.point(
    parent: Instance,
    position: Vector3,
    color: Color3?,
    lifetime: number?
): BasePart
    assert(typeof(parent) == "Instance", "parent must be an Instance")
    local part = createBasePart()
    part.Shape = Enum.PartType.Ball
    part.Size = Vector3.one * 0.5
    part.CFrame = CFrame.new(position)
    part.Color = color or Color3.fromRGB(255, 0, 0)
    part.Parent = parent
    track(part, lifetime)
    return part
end

function DebugDraw.ray(
    parent: Instance,
    origin: Vector3,
    direction: Vector3,
    color: Color3?,
    lifetime: number?
): BasePart
    assert(typeof(parent) == "Instance", "parent must be an Instance")
    local distance = direction.Magnitude
    assert(distance > 0, "direction must be non-zero")

    local part = createBasePart()
    part.Size = Vector3.new(0.1, 0.1, distance)
    part.CFrame = CFrame.lookAt(origin, origin + direction) * CFrame.new(0, 0, -distance / 2)
    part.Color = color or Color3.fromRGB(0, 255, 0)
    part.Parent = parent
    track(part, lifetime)
    return part
end

function DebugDraw.box(
    parent: Instance,
    cframe: CFrame,
    size: Vector3,
    color: Color3?,
    lifetime: number?
): BasePart
    assert(typeof(parent) == "Instance", "parent must be an Instance")
    local part = createBasePart()
    part.Size = size
    part.CFrame = cframe
    part.Transparency = 0.7
    part.Color = color or Color3.fromRGB(0, 0, 255)
    part.Parent = parent
    track(part, lifetime)
    return part
end

function DebugDraw.clear()
    local parts: { BasePart } = {}
    for part in registry do
        table.insert(parts, part)
    end
    for _, part in parts do
        untrack(part)
        if part.Parent then
            part:Destroy()
        end
    end
end

return DebugDraw
