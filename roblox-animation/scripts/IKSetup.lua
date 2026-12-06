--!strict
-- Status: experimental
-- Last verified: 2026-12-06
-- Test coverage: no automated coverage
-- Intended use: example; adapt and test before production.

--[[
IKSetup.lua
Small constructor for a complete IKControl. Target, EndEffector, ChainRoot,
and Pole may be any positioned instances supported by the engine (for example
BasePart, Attachment, Bone, or Motor6D). Prefer an Attachment as Target when
the exact contact point matters.
]]

local IKSetup = {}

export type IKChainConfig = {
    parent: Instance,
    endEffector: Instance,
    chainRoot: Instance,
    target: Instance,
    type: Enum.IKControlType?,
    smoothTime: number?,
    weight: number?,
    priority: number?,
    pole: Instance?,
    offset: CFrame?,
    endEffectorOffset: CFrame?,
}

local function assertInstance(value: Instance, name: string)
    assert(typeof(value) == "Instance", `IKSetup config.{name} must be an Instance`)
end

function IKSetup.create(config: IKChainConfig): IKControl
    assertInstance(config.parent, "parent")
    assertInstance(config.endEffector, "endEffector")
    assertInstance(config.chainRoot, "chainRoot")
    assertInstance(config.target, "target")

    local ik = Instance.new("IKControl")
    ik.Type = config.type or Enum.IKControlType.Position
    ik.EndEffector = config.endEffector
    ik.ChainRoot = config.chainRoot
    ik.Target = config.target
    ik.SmoothTime = config.smoothTime or 0.05
    ik.Weight = math.clamp(config.weight or 1, 0, 1)
    ik.Priority = config.priority or 0
    ik.Offset = config.offset or CFrame.new()
    ik.EndEffectorOffset = config.endEffectorOffset or CFrame.new()
    if config.pole then
        assertInstance(config.pole, "pole")
        ik.Pole = config.pole
    end
    ik.Enabled = true
    ik.Parent = config.parent
    return ik
end

return IKSetup
