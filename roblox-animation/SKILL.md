---
name: roblox-animation
description: "Animate Roblox rigs, configure IKControl, tween UI/3D properties, and sync animation markers. Use for Animator tracks, priorities, blending, CurveAnimation, IK, or TweenService."
last_reviewed: 2026-12-10
---

# roblox-animation

**Official sources:** https://create.roblox.com/docs/animation, https://create.roblox.com/docs/animation/inverse-kinematics, https://create.roblox.com/docs/ui/animation, https://create.roblox.com/docs/reference/engine/classes/Animator

## Rig animation (`Animator`)

- Load animations through `Animator:LoadAnimation(animation)` (parented under `Humanoid` or `AnimationController`). `Humanoid:LoadAnimation` and `AnimationController:LoadAnimation` are deprecated.
- Cache loaded `AnimationTrack`s per `Animator` rather than calling `LoadAnimation` repeatedly; roblox caps active tracks per Animator. **Server Authority caveat:** under `Workspace.AuthorityMode = Server`, client rollback can replace tracks, so look up live tracks per frame with `Animator:GetTrackByAnimationId()` instead of caching track references across frames.
- Set explicit `AnimationPriority` (`Core` < `Idle` < `Movement` < `Action` < `Action2` < `Action3` < `Action4`) and blend with `track:Play(fadeTime, weight, speed)` / `track:Stop(fadeTime)` rather than hard cuts.
- **Replication:** tracks played on a client-owned character's `Animator` replicate automatically; server-owned NPCs play on the server `Animator`. Preload key animations with `ContentProvider:PreloadAsync` to avoid first-play hitches.
- **Timing gameplay events:** connect `track:GetMarkerReachedSignal("MarkerName")` (e.g., hit windows, footsteps, SFX/VFX) instead of polling `track.TimePosition` or hardcoding `task.wait`. Disconnect marker/stopped signals when rigs are destroyed.

## Procedural posing (`IKControl`)

- Parent an `IKControl` under `Humanoid` or `AnimationController` with `Type` (`Transform`, `Position`, `Rotation`, `LookAt`), `ChainRoot`, `EndEffector`, and `Target` (`Attachment` or `BasePart`).
- Pair with joint constraints (`BallSocketConstraint`, `HingeConstraint` limits) to prevent unnatural limb bends, and tune `SmoothTime`, `Weight`, and `Pole` for elbow/knee orientation.

## UI and property motion (`TweenService`)

- Tween `UDim2` Scale + `AnchorPoint` (not raw pixel offsets) so transitions survive resolution and aspect changes; use `CanvasGroup.GroupTransparency` for whole-panel fades.
- Track active tweens per target and call `:Cancel()` before starting a conflicting tween on the same properties; respect `StyleQuery` `ReducedMotionEnabled` for accessibility.

<!-- catalog:references:start -->
## Reference index

- [3d-animations.md](references/3d-animations.md): Author or load rig animations, blend tracks, or configure IK.
- [integration-and-events.md](references/integration-and-events.md): Synchronize animation markers with gameplay, effects, audio, or UI.
- [ui-tweens-and-sequences.md](references/ui-tweens-and-sequences.md): Tween UI properties, chain transitions, or reveal text.
<!-- catalog:references:end -->
