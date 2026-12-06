---
read_when: "Author or load rig animations, blend tracks, or configure IK"
last_reviewed: 2026-12-06
---

# 3D animations, procedural offsets, and IK

**Official sources:**
- https://create.roblox.com/docs/en-us/animation
- https://create.roblox.com/docs/en-us/animation/editor
- https://create.roblox.com/docs/en-us/animation/procedural-animation
- https://create.roblox.com/docs/en-us/animation/inverse-kinematics
- https://create.roblox.com/docs/en-us/characters/r6-only-to-r15-only
- https://create.roblox.com/docs/en-us/reference/engine/classes/IKControl

## Rigs and `Animator` playback

Rigs connect parts or skinned-mesh `Bone`s via `AnimationConstraint` (modern) or `Motor6D`. For R6 → R15 migrations, follow the official [R6-only to R15-only checklist](https://create.roblox.com/docs/en-us/characters/r6-only-to-r15-only).

- Always load tracks on `Animator` (under `Humanoid` or `AnimationController`), never deprecated `Humanoid:LoadAnimation`.
- Publish animations to Roblox (under the group creator for group games); do not rely on local `AnimSaves` in `ServerStorage`. When replacing default character animations, name the final keyframe `"End"` (case-sensitive).
- Priorities: `Core < Idle < Movement < Action < Action2 < Action3 < Action4`.

```lua
--!strict
local ContentProvider = game:GetService("ContentProvider")

local function playAction(humanoid: Humanoid, anim: Animation): AnimationTrack
    local animator = humanoid:FindFirstChildOfClass("Animator")
        or humanoid:WaitForChild("Animator", 2) :: Animator?
    if not animator then
        animator = Instance.new("Animator")
        animator.Parent = humanoid
    end

    ContentProvider:PreloadAsync({ anim }) -- preload Animation, never AnimationTrack
    local track = (animator :: Animator):LoadAnimation(anim)
    track.Priority = Enum.AnimationPriority.Action
    track.Looped = false
    track:Play(0.1, 1.0, 1.0) -- fadeTime, weight, speed

    local markerConn = track:GetMarkerReachedSignal("Impact"):Connect(function(param: string)
        task.defer(function()
            -- Trigger VFX/audio; validate gameplay hits server-side
        end)
    end)

    track.Stopped:Once(function()
        markerConn:Disconnect()
    end)
    return track
end
```

Stop active tracks and disconnect signals on `Humanoid.Died` / `CharacterRemoving`. For client-played animations on a player's own character to replicate, the asset must be owned by that player or the experience/group.

## Procedural animation offsets (aiming, leaning, recoil)

Layer live gameplay offsets on top of `Animator` poses using `RunService:BindToSimulation()` (requires `Workspace.UseFixedSimulation = true`):

1. `Animator` writes the frame's animated pose to `AnimationConstraint.Transform` (or `Motor6D.Transform`).
2. Your `BindToSimulation` callback multiplies the procedural offset onto `Transform` before physics steps.
3. **Never write `Attachment.CFrame` every frame** (triggers rig rebuilds for retargeting).
4. **Check `Animator.EvaluationThrottled`:** When the engine skips evaluating an `Animator` for performance, `Transform` is not reset—skip applying your offset whenever `animator.EvaluationThrottled == true` to prevent unbounded drift.

## `IKControl` for world-target posing

Parent an `IKControl` under `Humanoid` or `AnimationController`:
- **Required:** `Type` (`Enum.IKControlType`: `Transform`, `Position`, `Rotation`, `LookAt`), `ChainRoot` (e.g. `LeftUpperArm`), `EndEffector` (e.g. `LeftHand`), and `Target` (any `Attachment` or `BasePart`).
- **Tuning:** `SmoothTime` (interpolation damping), `Weight` (0–1 blend strength), `Priority` (resolution order across multiple IKControls), `Pole` (controls elbow/knee bend direction), `Offset`, and `EndEffectorOffset`.
- **Joint limits:** Add `HingeConstraint` (elbows/knees) or `BallSocketConstraint` with `LimitsEnabled = true` (wrists/shoulders) using attachments aligned to the joint pivots so limbs do not hyperextend.
