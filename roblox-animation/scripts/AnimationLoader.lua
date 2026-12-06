--!strict
-- Status: experimental
-- Last verified: 2026-12-06
-- Test coverage: no automated coverage
-- Intended use: example; adapt and test before production.

--[[
AnimationLoader.lua
Caches one AnimationTrack per animation asset for an Animator and destroys
those tracks with the loader. Use Play/Stop explicitly; loading alone does not
start playback.

local loader = AnimationLoader.new(animator)
local track = loader:Play("rbxassetid://123456789", Enum.AnimationPriority.Action)
loader:StopAll(0.2)
loader:Destroy()
]]

local AnimationLoader = {}
AnimationLoader.__index = AnimationLoader

type AnimationLoaderState = {
    animator: Animator?,
    tracks: { [string]: AnimationTrack },
    ownedAnimations: { [string]: Animation },
    destroyingConnection: RBXScriptConnection?,
    defaultFadeTime: number,
    destroyed: boolean,
}

export type AnimationLoader = typeof(setmetatable({} :: AnimationLoaderState, AnimationLoader))

local function normalizeAnimationId(assetId: string): string
    if assetId == "" or assetId:match("^%s+$") then
        error("AnimationLoader asset id must be a non-empty ContentId", 3)
    end
    if assetId:match("^%d+$") then
        return "rbxassetid://" .. assetId
    end
    return assetId
end

function AnimationLoader.new(animator: Animator, defaultFadeTime: number?): AnimationLoader
    assert(
        typeof(animator) == "Instance" and animator:IsA("Animator"),
        "AnimationLoader requires a valid Animator"
    )
    local self = setmetatable(
        {
            animator = animator,
            tracks = {},
            ownedAnimations = {},
            destroyingConnection = nil :: RBXScriptConnection?,
            defaultFadeTime = defaultFadeTime or 0.1,
            destroyed = false,
        } :: AnimationLoaderState,
        AnimationLoader
    )
    self.destroyingConnection = animator.Destroying:Connect(function()
        self:Destroy()
    end)
    return self
end

function AnimationLoader:_animationFor(source: Animation | string): (Animation, string)
    if typeof(source) == "Instance" then
        assert(source:IsA("Animation"), "source must be an Animation or animation asset id")
        local animation = source :: Animation
        local animationId = animation.AnimationId
        if animationId == "" then
            error("Animation.AnimationId must not be empty", 2)
        end
        return animation, animationId
    end

    local animationId = normalizeAnimationId(source :: string)
    local animation = self.ownedAnimations[animationId]
    if not animation then
        animation = Instance.new("Animation")
        animation.Name = "Animation_" .. animationId:gsub("%W", "_")
        animation.AnimationId = animationId
        self.ownedAnimations[animationId] = animation
    end
    return animation, animationId
end

function AnimationLoader:GetTrack(source: Animation | string): AnimationTrack
    assert(not self.destroyed, "AnimationLoader has been destroyed")
    local animator = assert(self.animator, "AnimationLoader has no Animator")
    local animation, animationId = self:_animationFor(source)

    local cached = self.tracks[animationId]
    if cached then
        return cached
    end

    local loaded, result = pcall(function()
        return animator:LoadAnimation(animation)
    end)
    if not loaded then
        error(`AnimationLoader failed to load {animationId}: {tostring(result)}`, 2)
    end

    self.tracks[animationId] = result
    return result
end

function AnimationLoader:Play(
    source: Animation | string,
    priority: Enum.AnimationPriority?,
    fadeTime: number?,
    weight: number?,
    speed: number?
): AnimationTrack
    local track = self:GetTrack(source)
    if priority then
        track.Priority = priority
    end
    track:Play(fadeTime or self.defaultFadeTime, weight, speed)
    return track
end

function AnimationLoader:Stop(source: Animation | string, fadeTime: number?)
    local animationId = if typeof(source) == "Instance"
        then (source :: Animation).AnimationId
        else normalizeAnimationId(source :: string)
    local track = self.tracks[animationId]
    if track and track.IsPlaying then
        track:Stop(fadeTime or self.defaultFadeTime)
    end
end

function AnimationLoader:StopAll(fadeTime: number?)
    for _, track in self.tracks do
        if track.IsPlaying then
            track:Stop(fadeTime or self.defaultFadeTime)
        end
    end
end

function AnimationLoader:Destroy()
    if self.destroyed then
        return
    end
    self.destroyed = true

    if self.destroyingConnection then
        self.destroyingConnection:Disconnect()
        self.destroyingConnection = nil
    end

    for _, track in self.tracks do
        if track.IsPlaying then
            track:Stop(0)
        end
        track:Destroy()
    end
    table.clear(self.tracks)

    for _, animation in self.ownedAnimations do
        animation:Destroy()
    end
    table.clear(self.ownedAnimations)
    self.animator = nil
end

return AnimationLoader
