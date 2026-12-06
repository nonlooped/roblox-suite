---
name: roblox-animation
description: "Build or debug Roblox character animations, procedural offsets, IK poses, animation-marker events, and UI or object tweens. Use for locomotion, emotes, motion blending, and timed effects."
last_reviewed: 2026-12-06
---

# roblox-animation

**Official sources:**
- https://create.roblox.com/docs/en-us/animation
- https://create.roblox.com/docs/en-us/animation/procedural-animation
- https://create.roblox.com/docs/en-us/animation/inverse-kinematics
- https://create.roblox.com/docs/en-us/animation/events
- https://create.roblox.com/docs/en-us/ui/animation
- https://create.roblox.com/docs/en-us/reference/engine/classes/IKControl

Choose `Animator` + `AnimationTrack` for authored rig motion, `IKControl` for world-target limb/head posing, procedural `Transform` offsets for live aiming/recoil, and `TweenService` for UI or property transitions.

## Core rules

- **Always load through `Animator`:** Parent under `Humanoid` (auto-created on server for players) or `AnimationController` (non-Humanoid rigs). `Humanoid:LoadAnimation` is **deprecated**.
- **Preload `Animation` assets, not `AnimationTrack`s:** Call `ContentProvider:PreloadAsync({ animation })` and reuse the cached `Animation` instance (`Animator:LoadAnimation` caches the track per `Animation` + `Animator`). Use `AnimationClipProvider:LoadAnimationClipAsync` for non-blocking loads.
- **Use markers, not polling:** Connect `track:GetMarkerReachedSignal("Name")` instead of polling `TimePosition` or legacy `KeyframeReached`. Defer heavy gameplay work with `task.defer` and **always validate gameplay hits/windows on the server**.
- **Layer with priorities & fades:** `Core < Idle < Movement < Action < Action2 < Action3 < Action4`. Always pass a non-zero fade time on `:Play(fadeTime, weight, speed)` / `:Stop(fadeTime)` and stop tracks + disconnect signals on `Humanoid.Died` / `CharacterRemoving`.
- **Replication ownership:** Client-played animations on the local player's character replicate only if owned by the player or experience/group. Play NPC animations on the server.
- **Server Authority rollback:** Under `Workspace.AuthorityMode = Server`, never cache `AnimationTrack` references across frames—fetch the live track with `Animator:GetTrackByAnimationId()`, and suppress one-shot presentation side effects when `RunService:IsResimulating()` is `true`.
- **Procedural offsets (aiming, leaning, recoil):** Write offsets only to `AnimationConstraint.Transform` (or `Motor6D.Transform`) inside `RunService:BindToSimulation()` (requires `Workspace.UseFixedSimulation`), never mutate `Attachment.CFrame` every frame, and **skip when `Animator.EvaluationThrottled == true`** so offsets do not stack and drift.
- **UI motion:** Tween Scale + `AnchorPoint` (+ `UIAspectRatioConstraint`), use `CanvasGroup.GroupTransparency` for whole-panel fades, cancel conflicting tweens, disconnect `Completed` handlers, and use `TextLabel.MaxVisibleGraphemes` for text reveals.

## Scripts

- `scripts/AnimationLoader.lua`: experimental `Animator` track loader and cache.
- `scripts/IKSetup.lua`: experimental `IKControl` configuration helper.
- `scripts/TweenHelper.lua`: experimental `TweenService` helper.

<!-- catalog:references:start -->
## Reference index

- [3d-animations.md](references/3d-animations.md): Author or load rig animations, blend tracks, or configure IK.
- [integration-and-events.md](references/integration-and-events.md): Synchronize animation markers with gameplay, effects, audio, or UI.
- [ui-tweens-and-sequences.md](references/ui-tweens-and-sequences.md): Tween UI properties, chain transitions, or reveal text.
<!-- catalog:references:end -->
