--!strict
-- Status: experimental
-- Last verified: 2026-12-06
-- Test coverage: no automated coverage
-- Intended use: example; adapt and test before production.

--[[
VehicleController.lua
Server-managed HingeConstraint vehicle controller. Setup requires:
- one VehicleSeat in the model,
- drive hinge constraints named "DriveMotor",
- optional steering hinge constraints named "SteerHinge",
- an unanchored chassis assembly with freely rotating wheels.

The occupant receives network ownership for responsive physics while the server
applies a coarse horizontal-speed sanity check. This check is not a complete
anti-exploit; competitive experiences need server-authoritative physics or
stronger rollback validation.
]]

local Players = game:GetService("Players")
local RunService = game:GetService("RunService")

local VehicleController = {}
VehicleController.__index = VehicleController

export type VehicleControllerConfig = {
    maxSpeed: number?,
    turnAngle: number?,
    wheelRadius: number?,
    motorMaxTorque: number?,
    motorMaxAcceleration: number?,
    servoMaxTorque: number?,
    angularSpeed: number?,
    validationMultiplier: number?,
    validationCooldown: number?,
}

type VehicleControllerState = {
    model: Model?,
    seat: VehicleSeat?,
    maxSpeed: number,
    turnAngle: number,
    wheelRadius: number,
    validationMultiplier: number,
    validationCooldown: number,
    lastOwnershipRevoked: number,
    driveMotors: { HingeConstraint },
    steerHinges: { HingeConstraint },
    heartbeatConnection: RBXScriptConnection?,
    occupantConnection: RBXScriptConnection?,
    destroyed: boolean,
}

export type VehicleController =
    typeof(setmetatable({} :: VehicleControllerState, VehicleController))

local function positiveNumber(value: number?, fallback: number, name: string): number
    local resolved = if value == nil then fallback else value
    assert(
        resolved > 0 and resolved == resolved and resolved ~= math.huge,
        `{name} must be positive`
    )
    return resolved
end

function VehicleController.new(model: Model, config: VehicleControllerConfig?): VehicleController
    assert(RunService:IsServer(), "VehicleController must be created on the server")
    assert(typeof(model) == "Instance" and model:IsA("Model"), "model must be a Model")

    local resolvedConfig: VehicleControllerConfig = config or {}
    local seat = model:FindFirstChildWhichIsA("VehicleSeat", true)
    assert(seat, "vehicle model must contain a VehicleSeat")

    local self = setmetatable(
        {
            model = model,
            seat = seat,
            maxSpeed = positiveNumber(resolvedConfig.maxSpeed, 50, "maxSpeed"),
            turnAngle = positiveNumber(resolvedConfig.turnAngle, 30, "turnAngle"),
            wheelRadius = positiveNumber(resolvedConfig.wheelRadius, 2, "wheelRadius"),
            validationMultiplier = positiveNumber(
                resolvedConfig.validationMultiplier,
                1.5,
                "validationMultiplier"
            ),
            validationCooldown = positiveNumber(
                resolvedConfig.validationCooldown,
                2,
                "validationCooldown"
            ),
            lastOwnershipRevoked = -math.huge,
            driveMotors = {} :: { HingeConstraint },
            steerHinges = {} :: { HingeConstraint },
            heartbeatConnection = nil :: RBXScriptConnection?,
            occupantConnection = nil :: RBXScriptConnection?,
            destroyed = false,
        } :: VehicleControllerState,
        VehicleController
    )

    for _, descendant in model:GetDescendants() do
        if descendant:IsA("HingeConstraint") then
            if descendant.Name == "DriveMotor" then
                descendant.ActuatorType = Enum.ActuatorType.Motor
                descendant.MotorMaxTorque =
                    positiveNumber(resolvedConfig.motorMaxTorque, 5000, "motorMaxTorque")
                descendant.MotorMaxAcceleration = positiveNumber(
                    resolvedConfig.motorMaxAcceleration,
                    1500,
                    "motorMaxAcceleration"
                )
                table.insert(self.driveMotors, descendant)
            elseif descendant.Name == "SteerHinge" then
                descendant.ActuatorType = Enum.ActuatorType.Servo
                descendant.ServoMaxTorque =
                    positiveNumber(resolvedConfig.servoMaxTorque, 5000, "servoMaxTorque")
                descendant.AngularSpeed =
                    positiveNumber(resolvedConfig.angularSpeed, 3, "angularSpeed")
                table.insert(self.steerHinges, descendant)
            end
        end
    end
    assert(#self.driveMotors > 0, 'vehicle requires at least one hinge named "DriveMotor"')

    VehicleController._setupOwnership(self)
    VehicleController._startLoop(self)
    return self
end

function VehicleController._setAssemblyOwnership(self: VehicleController, player: Player?)
    local seat = self.seat
    if not seat then
        return
    end
    local ok, err = pcall(function()
        if player then
            seat.AssemblyRootPart:SetNetworkOwner(player)
        else
            seat.AssemblyRootPart:SetNetworkOwnershipAuto()
        end
    end)
    if not ok then
        warn("VehicleController failed to update network ownership:", err)
    end
end

function VehicleController._setupOwnership(self: VehicleController)
    local seat = assert(self.seat, "VehicleController has no seat")
    self.occupantConnection = seat:GetPropertyChangedSignal("Occupant"):Connect(function()
        local humanoid = seat.Occupant
        if humanoid then
            local player = Players:GetPlayerFromCharacter(humanoid.Parent)
            VehicleController._setAssemblyOwnership(self, player)
        else
            VehicleController._setAssemblyOwnership(self, nil)
        end
    end)
end

function VehicleController._validateState(self: VehicleController)
    local seat = self.seat
    if not seat or not seat:IsDescendantOf(workspace) then
        return
    end

    local velocity = seat.AssemblyLinearVelocity
    local horizontalSpeed = Vector3.new(velocity.X, 0, velocity.Z).Magnitude
    local now = os.clock()
    if
        horizontalSpeed > self.maxSpeed * self.validationMultiplier
        and now - self.lastOwnershipRevoked >= self.validationCooldown
    then
        self.lastOwnershipRevoked = now
        warn(
            `VehicleController revoked client ownership: horizontal speed {string.format(
                "%.1f",
                horizontalSpeed
            )} exceeds configured sanity limit`
        )
        VehicleController._setAssemblyOwnership(self, nil)
        for _, motor in self.driveMotors do
            motor.AngularVelocity = 0
        end
    end
end

function VehicleController._step(self: VehicleController)
    local seat = self.seat
    if not seat or not seat:IsDescendantOf(workspace) then
        VehicleController.destroy(self)
        return
    end

    local steer = math.clamp(seat.SteerFloat, -1, 1)
    local throttle = math.clamp(seat.ThrottleFloat, -1, 1)

    local targetAngle = -steer * self.turnAngle
    for _, hinge in self.steerHinges do
        hinge.TargetAngle = targetAngle
    end

    -- Convert linear speed (studs/s) to angular velocity (rad/s).
    local targetAngularVelocity = (throttle * self.maxSpeed) / self.wheelRadius
    for _, motor in self.driveMotors do
        motor.AngularVelocity = targetAngularVelocity
    end

    VehicleController._validateState(self)
end

function VehicleController._startLoop(self: VehicleController)
    self.heartbeatConnection = RunService.Heartbeat:Connect(function()
        VehicleController._step(self)
    end)
end

function VehicleController.destroy(self: VehicleController)
    if self.destroyed then
        return
    end
    self.destroyed = true

    if self.heartbeatConnection then
        self.heartbeatConnection:Disconnect()
        self.heartbeatConnection = nil
    end
    if self.occupantConnection then
        self.occupantConnection:Disconnect()
        self.occupantConnection = nil
    end

    for _, motor in self.driveMotors do
        motor.AngularVelocity = 0
    end
    for _, hinge in self.steerHinges do
        hinge.TargetAngle = 0
    end

    self.model = nil
    self.seat = nil
end

return VehicleController
