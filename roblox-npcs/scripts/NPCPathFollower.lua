--!strict
-- Status: experimental
-- Last verified: 2026-12-06
-- Test coverage: no automated coverage
-- Intended use: example; adapt and test before production.

--[[
NPCPathFollower.lua
A Humanoid path follower with asynchronous computation, blocked-path recovery,
and generation-based cleanup. follow() returns immediately; path computation,
movement failures, and retries continue asynchronously until stop() or Destroy().

Custom waypoint label handlers run synchronously before movement and must not
yield. Register traversal for a PathfindingLink label with customActionHandlers.
]]

local PathfindingService = game:GetService("PathfindingService")

local NPCPathFollower = {}
NPCPathFollower.__index = NPCPathFollower

export type CustomActionHandler = (
    humanoid: Humanoid,
    waypoint: PathWaypoint,
    follower: NPCPathFollower
) -> ()

export type NPCPathFollowerOptions = {
    agentRadius: number?,
    agentHeight: number?,
    agentCanJump: boolean?,
    agentCanClimb: boolean?,
    waypointSpacing: number?,
    costs: { [string]: number }?,
    calculationSecondsTimeout: number?,
    moveToTimeout: number?,
    moveToRetryDelay: number?,
    maxMoveFailures: number?,
    customActionHandlers: { [string]: CustomActionHandler }?,
}

type NPCPathFollowerState = {
    humanoid: Humanoid,
    agentRadius: number,
    agentHeight: number,
    agentCanJump: boolean,
    agentCanClimb: boolean,
    waypointSpacing: number,
    costs: { [string]: number },
    calculationSecondsTimeout: number,
    moveToTimeout: number,
    moveToRetryDelay: number,
    maxMoveFailures: number,
    customActionHandlers: { [string]: CustomActionHandler },
    path: Path?,
    waypoints: { PathWaypoint },
    currentIndex: number,
    blockedConnection: RBXScriptConnection?,
    reachedConnection: RBXScriptConnection?,
    diedConnection: RBXScriptConnection?,
    moveToTimeoutThread: thread?,
    recomputeThread: thread?,
    retryThread: thread?,
    targetPosition: Vector3?,
    generation: number,
    running: boolean,
    destroyed: boolean,
    moveFailCount: number,
}

export type NPCPathFollower = typeof(setmetatable({} :: NPCPathFollowerState, NPCPathFollower))

local function positiveOption(value: number?, fallback: number, name: string): number
    local resolved = if value == nil then fallback else value
    assert(
        resolved > 0 and resolved == resolved and resolved ~= math.huge,
        `{name} must be positive`
    )
    return resolved
end

function NPCPathFollower.new(humanoid: Humanoid, options: NPCPathFollowerOptions?): NPCPathFollower
    assert(
        typeof(humanoid) == "Instance" and humanoid:IsA("Humanoid"),
        "NPCPathFollower requires a Humanoid"
    )
    local resolvedOptions: NPCPathFollowerOptions = options or {}
    local self = setmetatable(
        {
            humanoid = humanoid,
            agentRadius = positiveOption(resolvedOptions.agentRadius, 2, "agentRadius"),
            agentHeight = positiveOption(resolvedOptions.agentHeight, 5, "agentHeight"),
            agentCanJump = resolvedOptions.agentCanJump ~= false,
            agentCanClimb = resolvedOptions.agentCanClimb == true,
            waypointSpacing = positiveOption(resolvedOptions.waypointSpacing, 4, "waypointSpacing"),
            costs = resolvedOptions.costs or {},
            calculationSecondsTimeout = positiveOption(
                resolvedOptions.calculationSecondsTimeout,
                1,
                "calculationSecondsTimeout"
            ),
            moveToTimeout = positiveOption(resolvedOptions.moveToTimeout, 6, "moveToTimeout"),
            moveToRetryDelay = positiveOption(
                resolvedOptions.moveToRetryDelay,
                0.2,
                "moveToRetryDelay"
            ),
            maxMoveFailures = math.max(1, math.floor(resolvedOptions.maxMoveFailures or 3)),
            customActionHandlers = resolvedOptions.customActionHandlers or {},
            path = nil :: Path?,
            waypoints = {} :: { PathWaypoint },
            currentIndex = 1,
            blockedConnection = nil :: RBXScriptConnection?,
            reachedConnection = nil :: RBXScriptConnection?,
            diedConnection = nil :: RBXScriptConnection?,
            moveToTimeoutThread = nil :: thread?,
            recomputeThread = nil :: thread?,
            retryThread = nil :: thread?,
            targetPosition = nil :: Vector3?,
            generation = 0,
            running = false,
            destroyed = false,
            moveFailCount = 0,
        } :: NPCPathFollowerState,
        NPCPathFollower
    )

    self.diedConnection = humanoid.Died:Connect(function()
        NPCPathFollower.stop(self)
    end)

    return self
end

function NPCPathFollower.createPath(self: NPCPathFollower): Path
    local path = PathfindingService:CreatePath({
        AgentRadius = self.agentRadius,
        AgentHeight = self.agentHeight,
        AgentCanJump = self.agentCanJump,
        AgentCanClimb = self.agentCanClimb,
        WaypointSpacing = self.waypointSpacing,
        Costs = self.costs,
    })
    path.CalculationSecondsTimeout = self.calculationSecondsTimeout
    return path
end

function NPCPathFollower._disconnectReached(self: NPCPathFollower)
    if self.reachedConnection then
        self.reachedConnection:Disconnect()
        self.reachedConnection = nil
    end
end

function NPCPathFollower._cancelMoveToTimeout(self: NPCPathFollower)
    if self.moveToTimeoutThread then
        task.cancel(self.moveToTimeoutThread)
        self.moveToTimeoutThread = nil
    end
end

function NPCPathFollower._cancelRecompute(self: NPCPathFollower)
    if self.recomputeThread then
        task.cancel(self.recomputeThread)
        self.recomputeThread = nil
    end
end

function NPCPathFollower._cancelRetry(self: NPCPathFollower)
    if self.retryThread then
        task.cancel(self.retryThread)
        self.retryThread = nil
    end
end

function NPCPathFollower._cleanupPath(self: NPCPathFollower)
    NPCPathFollower._cancelRecompute(self)
    NPCPathFollower._cancelRetry(self)
    if self.blockedConnection then
        self.blockedConnection:Disconnect()
        self.blockedConnection = nil
    end
    NPCPathFollower._disconnectReached(self)
    NPCPathFollower._cancelMoveToTimeout(self)
    if self.path then
        self.path:Destroy()
        self.path = nil
    end
    table.clear(self.waypoints)
end

function NPCPathFollower._isActive(self: NPCPathFollower, generation: number): boolean
    return not self.destroyed
        and self.running
        and self.generation == generation
        and self.humanoid.Health > 0
end

function NPCPathFollower._scheduleRetry(self: NPCPathFollower, generation: number)
    NPCPathFollower._cancelRetry(self)
    self.retryThread = task.delay(self.moveToRetryDelay, function()
        self.retryThread = nil
        if NPCPathFollower._isActive(self, generation) then
            NPCPathFollower._moveToNextWaypoint(self, generation)
        end
    end)
end

function NPCPathFollower._handleMoveFailure(
    self: NPCPathFollower,
    generation: number,
    message: string
)
    if not NPCPathFollower._isActive(self, generation) then
        return
    end
    self.moveFailCount += 1
    if self.moveFailCount > self.maxMoveFailures then
        warn(`NPCPathFollower stopping after repeated MoveTo failures: {message}`)
        NPCPathFollower.stop(self)
        return
    end
    NPCPathFollower._scheduleRetry(self, generation)
end

function NPCPathFollower._onMoveToTimeout(self: NPCPathFollower, generation: number)
    if not NPCPathFollower._isActive(self, generation) then
        return
    end
    NPCPathFollower._disconnectReached(self)
    NPCPathFollower._handleMoveFailure(self, generation, "waypoint timed out")
end

function NPCPathFollower._moveToNextWaypoint(self: NPCPathFollower, generation: number)
    if not NPCPathFollower._isActive(self, generation) then
        return
    end

    if self.currentIndex > #self.waypoints then
        NPCPathFollower.stop(self)
        return
    end

    local waypoint = self.waypoints[self.currentIndex]
    NPCPathFollower._disconnectReached(self)
    NPCPathFollower._cancelMoveToTimeout(self)

    if waypoint.Label ~= "" then
        local handler = self.customActionHandlers[waypoint.Label]
        if handler then
            local handlerOk, handlerError = pcall(function()
                handler(self.humanoid, waypoint, self)
                return nil
            end)
            if not handlerOk then
                warn(`NPCPathFollower custom waypoint handler failed: {tostring(handlerError)}`)
            end
        end
    end

    if waypoint.Action == Enum.PathWaypointAction.Jump then
        self.humanoid:ChangeState(Enum.HumanoidStateType.Jumping)
    end

    self.moveToTimeoutThread = task.delay(self.moveToTimeout, function()
        self.moveToTimeoutThread = nil
        NPCPathFollower._onMoveToTimeout(self, generation)
    end)

    local moveOk, moveError = pcall(function()
        self.humanoid:MoveTo(waypoint.Position)
    end)
    if not moveOk then
        NPCPathFollower._cancelMoveToTimeout(self)
        NPCPathFollower._handleMoveFailure(self, generation, tostring(moveError))
        return
    end

    self.reachedConnection = self.humanoid.MoveToFinished:Connect(function(reached: boolean)
        if self.generation ~= generation or self.destroyed then
            return
        end
        NPCPathFollower._cancelMoveToTimeout(self)
        NPCPathFollower._disconnectReached(self)
        if not NPCPathFollower._isActive(self, generation) then
            return
        end

        if reached then
            self.moveFailCount = 0
            self.currentIndex += 1
            NPCPathFollower._moveToNextWaypoint(self, generation)
        else
            NPCPathFollower._handleMoveFailure(self, generation, "MoveToFinished reported failure")
        end
    end)
end

function NPCPathFollower._computeAndMove(
    self: NPCPathFollower,
    targetPosition: Vector3,
    generation: number
)
    if not NPCPathFollower._isActive(self, generation) then
        return
    end

    local character = self.humanoid.Parent
    local rootPart = if character then character:FindFirstChild("HumanoidRootPart") else nil
    if not rootPart or not (rootPart :: Instance):IsA("BasePart") then
        NPCPathFollower.stop(self)
        return
    end

    NPCPathFollower._cleanupPath(self)
    local path = NPCPathFollower.createPath(self)
    self.path = path
    local computeOk, computeError = pcall(function()
        path:ComputeAsync((rootPart :: BasePart).Position, targetPosition)
    end)

    if not NPCPathFollower._isActive(self, generation) or self.path ~= path then
        path:Destroy()
        return
    end

    if not computeOk or path.Status ~= Enum.PathStatus.Success then
        warn(`NPCPathFollower path computation failed: {tostring(computeError or path.Status)}`)
        NPCPathFollower.stop(self)
        return
    end

    self.waypoints = path:GetWaypoints()
    self.currentIndex = 1
    self.moveFailCount = 0

    self.blockedConnection = path.Blocked:Connect(function(blockedIndex: number)
        if blockedIndex < self.currentIndex or not NPCPathFollower._isActive(self, generation) then
            return
        end
        NPCPathFollower._cancelRecompute(self)
        self.recomputeThread = task.defer(function()
            self.recomputeThread = nil
            if NPCPathFollower._isActive(self, generation) then
                NPCPathFollower._computeAndMove(self, targetPosition, generation)
            end
        end)
    end)

    NPCPathFollower._moveToNextWaypoint(self, generation)
end

function NPCPathFollower.follow(self: NPCPathFollower, targetPosition: Vector3): boolean
    if self.destroyed or self.humanoid.Health <= 0 then
        return false
    end

    NPCPathFollower.stop(self)
    self.generation += 1
    local generation = self.generation
    self.running = true
    self.moveFailCount = 0
    self.targetPosition = targetPosition

    task.spawn(function()
        NPCPathFollower._computeAndMove(self, targetPosition, generation)
    end)
    return true
end

function NPCPathFollower.stop(self: NPCPathFollower)
    if self.destroyed then
        return
    end
    self.generation += 1
    self.running = false
    self.targetPosition = nil
    NPCPathFollower._cleanupPath(self)
    if self.humanoid.Parent then
        self.humanoid:Move(Vector3.zero)
    end
end

function NPCPathFollower.Destroy(self: NPCPathFollower)
    if self.destroyed then
        return
    end
    self.destroyed = true
    self.running = false
    self.generation += 1
    NPCPathFollower._cleanupPath(self)
    if self.diedConnection then
        self.diedConnection:Disconnect()
        self.diedConnection = nil
    end
end

return NPCPathFollower
