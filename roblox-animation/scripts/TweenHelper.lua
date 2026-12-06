--!strict
-- Status: experimental
-- Last verified: 2026-12-06
-- Test coverage: no automated coverage
-- Intended use: example; adapt and test before production.

--[[
TweenHelper.lua
Thin TweenService helpers with correct completion semantics. tweenAsync and
sequence yield; repeatCount = -1 or an infinitely repeating tween never
finishes, so only await finite tweens.
]]

local TweenService = game:GetService("TweenService")

local TweenHelper = {}

export type TweenConfig = {
    duration: number,
    easingStyle: Enum.EasingStyle?,
    easingDirection: Enum.EasingDirection?,
    repeatCount: number?,
    reverses: boolean?,
    delayTime: number?,
}

export type TweenStep = {
    instance: Instance,
    properties: { [string]: any },
    config: TweenConfig,
}

local function buildTweenInfo(config: TweenConfig): TweenInfo
    return TweenInfo.new(
        config.duration,
        config.easingStyle or Enum.EasingStyle.Quad,
        config.easingDirection or Enum.EasingDirection.Out,
        config.repeatCount or 0,
        config.reverses or false,
        config.delayTime or 0
    )
end

function TweenHelper.tween(
    instance: Instance,
    properties: { [string]: any },
    config: TweenConfig
): Tween
    local tween = TweenService:Create(instance, buildTweenInfo(config), properties)
    tween:Play()
    return tween
end

function TweenHelper.tweenAsync(
    instance: Instance,
    properties: { [string]: any },
    config: TweenConfig
): (boolean, Enum.PlaybackState)
    local tween = TweenHelper.tween(instance, properties, config)
    local state = tween.Completed:Wait()
    return state == Enum.PlaybackState.Completed, state
end

function TweenHelper.sequence(steps: { TweenStep }): (boolean, Enum.PlaybackState?)
    for _, step in steps do
        local completed, state = TweenHelper.tweenAsync(step.instance, step.properties, step.config)
        if not completed then
            return false, state
        end
    end
    return true, nil
end

return TweenHelper
