---
read_when: "Synchronize animation markers with gameplay, effects, audio, or UI"
last_reviewed: 2026-12-06
---

# Integration, markers, and simulation timing

**Official sources:**
- https://create.roblox.com/docs/en-us/animation/events
- https://create.roblox.com/docs/en-us/reference/engine/classes/RunService
- https://create.roblox.com/docs/en-us/projects/server-authority

## Marker-driven synchronization

Attach named Animation Events in the Animation Editor and subscribe with `track:GetMarkerReachedSignal("Name")` (replaces polling `TimePosition` and legacy `KeyframeReached`):
- **VFX & Audio:** Fire a footstep/muzzle/impact marker to emit local particles (`emitter:Emit(n)`) at a rig `Attachment` and play client audio (`AudioPlayer:Play()`).
- **UI:** Trigger cooldown rings, hit markers, or floating text tweens from markers.
- **Gameplay timing:** Defer non-trivial work with `task.defer` inside marker handlers, and **validate every damage window, range, and cooldown on the server**—never trust client markers as hit authority.

## Priority and weight layering

- Layer `Idle` + `Movement` + `Action`/`Action2`–`Action4` instead of setting everything to `Action`.
- Use partial `Weight` (`track:AdjustWeight(0.6)`) for upper-body overlays (aiming while running) and `track:AdjustSpeed(ratio)` to match walk animation speed to velocity.

## Fixed simulation and Server Authority rollback

- `RunService:BindToAnimation()` runs at a fixed frequency (before `Animator` updates when `Workspace.UseFixedSimulation` is enabled; immediately before `BindToSimulation` otherwise).
- Under Engine Server Authority (`Workspace.AuthorityMode = Server`), rollbacks can replace predicted `AnimationTrack`s and replay simulation callbacks:
  - Do **not** cache `AnimationTrack` references across frames—look up live tracks via `Animator:GetTrackByAnimationId()`.
  - Check `RunService:IsResimulating()` and suppress duplicate one-shot VFX, audio, or Remote triggers during replay frames.
  - Keep synchronized simulation state separate from `RenderStepped`/`PreRender` presentation effects.
