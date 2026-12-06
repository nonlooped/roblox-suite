---
name: roblox-vfx
description: "Build or optimize Roblox particles, flipbooks, beams, trails, and highlights. Use for emitter shapes, animated textures, one-shot bursts, animation-marker effects, distance culling, and overdraw."
last_reviewed: 2026-12-06
---

# roblox-vfx

**Official sources:**
- https://create.roblox.com/docs/en-us/effects/particle-emitters
- https://create.roblox.com/docs/en-us/reference/engine/classes/ParticleEmitter
- https://create.roblox.com/docs/en-us/reference/engine/classes/Beam
- https://create.roblox.com/docs/en-us/reference/engine/classes/Trail
- https://create.roblox.com/docs/en-us/reference/engine/classes/Highlight

Tune particle lifetime, size, transparency, and rate together—overlapping transparent pixels (fill rate) dominate mobile GPU cost. For marker-triggered bursts, see [roblox-animation](../roblox-animation/SKILL.md); for 2D UI particles, see [roblox-user-interfaces](../roblox-user-interfaces/SKILL.md) (3D emitters do **not** render in `ScreenGui` or `ViewportFrame`).

## Parenting, shapes, and flipbooks

- **Parenting:** Prefer parenting a `ParticleEmitter` to an `Attachment` and rotating the attachment to aim (`EmissionDirection` is ignored under an `Attachment`; it only applies under a `BasePart`).
- **Shape trap:** `Sphere` and `Cylinder` shapes do **not** display correctly when parented to an `Attachment`—parent those emitters to an invisible `BasePart`.
- **`ShapePartial` (0–1):** Cylinder multiplies radius on emission side; Sphere multiplies hemispherical angle (`1` = full sphere, `0.5` = half-dome); Disc **inversely** multiplies inner radius (`1` = full closed disc, smaller values like `0.1` = thinner outer rim with larger center hole).
- **Flipbooks:** Use grid atlases (2×2, 4×4, 8×8, Custom) with transparent padding between frames (prevents mip bleed). `FlipbookMode.OneShot` ignores `FlipbookFramerate` (max 30 fps) and plays once across `Lifetime`. Reuse flipbook textures and preload via `ContentProvider:PreloadAsync`—low-memory mobile clients may auto-disable flipbooks.

Read [particle-emitter-properties.md](references/particle-emitter-properties.md) for appearance, lighting, and motion controls, and [shapes-flipbooks-and-advanced.md](references/shapes-flipbooks-and-advanced.md) for shapes, flipbook tuning, and multi-emitter layering.

## Related effects and hard limits

- **`ParticleEmitter` caps:** ~400 particles/s desktop, ~100/s mobile per emitter; `Lifetime` hard-capped at **20 seconds**. `Brightness` only scales light when `LightInfluence == 0`.
- **`Beam`:** Textured ribbon between two `Attachment`s (lasers, ropes, energy arcs).
- **`Trail`:** Ribbon left behind two `Attachment`s on a moving part (weapon swings, projectiles).
- **`Highlight`:** Fast outline + fill (`DepthMode`: `AlwaysOnTop` or `Occluded`). Hard client limit of **255 simultaneous `Highlight` instances**—disabled (`Enabled = false`) instances still occupy slots, so destroy unused highlights instead of disabling them.

## Performance, replication, and cleanup

- **Client-authoritative bursts:** For one-shot VFX, have the server send a cue (`RemoteEvent` / `UnreliableRemoteEvent`) and let each client call `emitter:Emit(n)` locally so clients respect their own quality settings without replicating burst timing.
- **Measure fill rate:** Test at Studio Editor Quality Level 1 and inspect **View → Stats → GPU → Fill Rate** and **Render → Overdraw**. Shrink oversized transparent particles before slashing `Rate`.
- **LOD / culling:** Disable distant emitters (100–300 studs) or halve `Rate` at mid-range via tagged staggered checks rather than per-frame distance loops.
- **Cleanup:** Destroy cloned one-shot emitters after `Lifetime.Max` (`Debris:AddItem` or `task.delay`); call `Enabled = false` and `:Clear()` before destroying or pooling continuous emitters.

## Scripts

- `scripts/EffectBurst.lua`: experimental clone-and-destroy one-shot burst helper that clones template emitters, emits locally, and schedules cleanup after max lifetime.

<!-- catalog:references:start -->
## Reference index

- [particle-emitter-properties.md](references/particle-emitter-properties.md): Tune particle appearance, motion, emission, or rendering cost.
- [shapes-flipbooks-and-advanced.md](references/shapes-flipbooks-and-advanced.md): Configure emitter shapes, animated textures, bursts, or distance culling.
<!-- catalog:references:end -->
