---
read_when: "Tune particle appearance, motion, emission, or rendering cost"
last_reviewed: 2026-12-06
---

# ParticleEmitter properties reference

**Official sources:**
- https://create.roblox.com/docs/en-us/effects/particle-emitters
- https://create.roblox.com/docs/en-us/reference/engine/classes/ParticleEmitter

## Emission and appearance

- **`Enabled` / `:Clear()` / `:Emit(n)`:** `Enabled = false` stops new particles while existing ones live out; `:Clear()` wipes active particles immediately; `:Emit(n)` spawns a burst regardless of `Rate` (set `Rate = 0` for one-shot bursts).
- **`Rate`:** Capped at ~400/s desktop, ~100/s mobile per emitter.
- **`Lifetime`:** `NumberRange` in seconds, hard-capped internally at **20 seconds**.
- **`Texture` / `Color` / `Size` / `Transparency` / `Squash`:** Use alpha PNGs (grayscale + `LightEmission = 1` hides dark regions). Fade `Transparency` at birth/death to avoid popping; `Size` envelopes add organic variation; `Squash > 0` makes tall/thin streaks, `< 0` wide/flat.
- **`Orientation`:** `FacingCamera`, `FacingCameraWorldUp`, `VelocityParallel` (streaks/rain/sparks), `VelocityPerpendicular`.
- **`LightEmission` / `LightInfluence` / `Brightness` / `ZOffset`:** `LightEmission = 1` gives additive glow; `Brightness` only has effect when `LightInfluence == 0`; `ZOffset` layers overlapping emitters in studs without moving their 3D origin.

## Motion over lifetime

- **`Speed` / `SpreadAngle`:** Initial speed and spread cone at birth (changing `Speed` does not affect already-live particles).
- **`Acceleration`:** Constant velocity delta/sec (gravity, updrafts; affects live particles).
- **`Drag` + `WindAffectsDrag`:** Exponential velocity decay; with global `workspace.GlobalWind` enabled and `Drag > 0`, `WindAffectsDrag = true` pushes particles with the wind.
- **`VelocityInheritance` / `LockedToPart` / `TimeScale` / `RotSpeed`:** Inherit parent motion, lock to moving origin (auras), or slow/speed one emitter independently.

## GPU fill rate and lifecycle

- Fill rate scales with `Rate × ScreenPixelArea × OverlappingLayers`. Inspect **View → Stats → GPU → Fill Rate** and **Render → Overdraw** in Studio, and always test at Graphics Quality Level 1.
- Preload flipbooks and prominent textures with `ContentProvider:PreloadAsync`.
- Destroy cloned one-shot emitters after `Lifetime.Max`; disable and `:Clear()` continuous emitters before reparenting or pooling.
