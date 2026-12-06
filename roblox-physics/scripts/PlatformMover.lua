--!strict
-- Status: experimental
-- Last verified: 2026-12-06
-- Test coverage: no automated coverage
-- Intended use: example; adapt and test before production.

--[[
PlatformMover.lua
Server-authoritative moving platform using AlignPosition and AlignOrientation.
The helper creates and owns its attachment and constraints. The platform must be
an unanchored physics assembly with enough freedom to move; do not use this for
kinematic animation that should instead tween an anchored part.

local mover = PlatformMover.new(workspace.Platform, {
    workspace.PointA.Position,
    workspace.PointB.Position,
}, { waitTime = 1, maxVelocity = 12 })
mover:start()
]]

local RunService = game:GetService("RunService")

local PlatformMover = {}
PlatformMover.__index = PlatformMover

export type PlatformMoverConfig = {
    waitTime: number?,
    arrivalRadius: number?,
    maxVelocity: number?,
    responsiveness: number?,
}

type PlatformMoverState = {
    platform: BasePart?,
    attachment: Attachment?,
    alignPosition: AlignPosition?,
    alignOrientation: AlignOrientation?,
    waypoints: { Vector3 },
    waitTime: number,
    arrivalRadius: number,
    index: number,
    direction: number,
    phase: "moving" | "waiting",
    waitUntil: number,
    running: boolean,
    destroyed: boolean,
    connection: RBXScriptConnection?,
}

export type PlatformMover = typeof(setmetatable({} :: PlatformMoverState, PlatformMover))

local function positiveNumber(value: number?, fallback: number, name: string): number
    local resolved = if value == nil then fallback else value
    assert(
        resolved > 0 and resolved == resolved and resolved ~= math.huge,
        `{name} must be positive`
    )
    return resolved
end

local function assertChildAbsent(parent: Instance, name: string)
    assert(
        not parent:FindFirstChild(name),
        `{parent:GetFullName()} already has a child named {name}`
    )
end

function PlatformMover.new(
    platform: BasePart,
    waypoints: { Vector3 },
    config: PlatformMoverConfig?
): PlatformMover
    assert(RunService:IsServer(), "PlatformMover must be created on the server")
    assert(
        typeof(platform) == "Instance" and platform:IsA("BasePart"),
        "platform must be a BasePart"
    )
    assert(#waypoints >= 2, "PlatformMover requires at least two waypoints")

    local resolvedConfig: PlatformMoverConfig = config or {}
    assertChildAbsent(platform, "PlatformMoverAttachment")
    assertChildAbsent(platform, "PlatformMoverAlignPosition")
    assertChildAbsent(platform, "PlatformMoverAlignOrientation")

    platform.Anchored = false
    local ownershipOk, ownershipError = pcall(function()
        platform:SetNetworkOwner(nil)
    end)
    if not ownershipOk then
        warn("PlatformMover could not assign server network ownership:", ownershipError)
    end

    local attachment = Instance.new("Attachment")
    attachment.Name = "PlatformMoverAttachment"
    attachment.Parent = platform

    local alignPosition = Instance.new("AlignPosition")
    alignPosition.Name = "PlatformMoverAlignPosition"
    alignPosition.Mode = Enum.PositionAlignmentMode.OneAttachment
    alignPosition.Attachment0 = attachment
    alignPosition.RigidityEnabled = false
    alignPosition.MaxForce = math.min(platform.AssemblyMass * 1000, 1e9)
    alignPosition.MaxVelocity = positiveNumber(resolvedConfig.maxVelocity, 12, "maxVelocity")
    alignPosition.Responsiveness =
        positiveNumber(resolvedConfig.responsiveness, 20, "responsiveness")
    alignPosition.Position = waypoints[1]
    alignPosition.Enabled = false
    alignPosition.Parent = platform

    local alignOrientation = Instance.new("AlignOrientation")
    alignOrientation.Name = "PlatformMoverAlignOrientation"
    alignOrientation.Mode = Enum.OrientationAlignmentMode.OneAttachment
    alignOrientation.Attachment0 = attachment
    alignOrientation.AlignType = Enum.AlignType.AllAxes
    alignOrientation.RigidityEnabled = false
    alignOrientation.MaxTorque = math.min(platform.AssemblyMass * 500, 1e9)
    alignOrientation.MaxAngularVelocity = 5
    alignOrientation.Responsiveness =
        positiveNumber(resolvedConfig.responsiveness, 20, "responsiveness")
    alignOrientation.CFrame = platform.CFrame.Rotation
    alignOrientation.Enabled = false
    alignOrientation.Parent = platform

    return setmetatable(
        {
            platform = platform,
            attachment = attachment,
            alignPosition = alignPosition,
            alignOrientation = alignOrientation,
            waypoints = table.clone(waypoints),
            waitTime = positiveNumber(resolvedConfig.waitTime, 2, "waitTime"),
            arrivalRadius = positiveNumber(resolvedConfig.arrivalRadius, 0.25, "arrivalRadius"),
            index = 1,
            direction = 1,
            phase = "moving" :: "moving" | "waiting",
            waitUntil = 0,
            running = false,
            destroyed = false,
            connection = nil :: RBXScriptConnection?,
        } :: PlatformMoverState,
        PlatformMover
    ) :: PlatformMover
end

function PlatformMover._advanceIndex(self: PlatformMover)
    self.index += self.direction
    if self.index > #self.waypoints then
        self.index = #self.waypoints - 1
        self.direction = -1
    elseif self.index < 1 then
        self.index = 2
        self.direction = 1
    end
end

function PlatformMover._setEnabled(self: PlatformMover, enabled: boolean)
    if self.alignPosition then
        self.alignPosition.Enabled = enabled
    end
    if self.alignOrientation then
        self.alignOrientation.Enabled = enabled
    end
end

function PlatformMover._step(self: PlatformMover)
    local attachment = self.attachment
    local alignPosition = self.alignPosition
    if not attachment or not alignPosition then
        return
    end

    if self.phase == "moving" then
        local target = self.waypoints[self.index]
        if (attachment.WorldPosition - target).Magnitude <= self.arrivalRadius then
            self.phase = "waiting"
            self.waitUntil = os.clock() + self.waitTime
        end
    elseif os.clock() >= self.waitUntil then
        PlatformMover._advanceIndex(self)
        alignPosition.Position = self.waypoints[self.index]
        self.phase = "moving"
    end
end

function PlatformMover.start(self: PlatformMover)
    if self.destroyed or self.running then
        return
    end
    local alignPosition = self.alignPosition
    if not alignPosition then
        return
    end

    self.running = true
    self.phase = "moving"
    alignPosition.Position = self.waypoints[self.index]
    PlatformMover._setEnabled(self, true)
    self.connection = RunService.Heartbeat:Connect(function()
        PlatformMover._step(self)
    end)
end

function PlatformMover.stop(self: PlatformMover)
    self.running = false
    if self.connection then
        self.connection:Disconnect()
        self.connection = nil
    end
    PlatformMover._setEnabled(self, false)
end

function PlatformMover.destroy(self: PlatformMover)
    if self.destroyed then
        return
    end
    self.destroyed = true
    PlatformMover.stop(self)

    if self.alignPosition then
        self.alignPosition:Destroy()
        self.alignPosition = nil
    end
    if self.alignOrientation then
        self.alignOrientation:Destroy()
        self.alignOrientation = nil
    end
    if self.attachment then
        self.attachment:Destroy()
        self.attachment = nil
    end
    self.platform = nil
end

return PlatformMover
