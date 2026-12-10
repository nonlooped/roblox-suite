---
name: roblox-vfx
description: "Build and optimize Roblox 3D visual effects. Use for ParticleEmitter, flipbooks, Beam, Trail, Highlight, one-shot bursts, and mobile fill-rate budgets."
last_reviewed: 2026-12-10
---

# roblox-vfx

**Official sources:** https://create.roblox.com/docs/en-us/effects/particle-emitters, https://create.roblox.com/docs/reference/engine/classes/ParticleEmitter, https://create.roblox.com/docs/reference/engine/classes/Beam, https://create.roblox.com/docs/reference/engine/classes/Trail, https://create.roblox.com/docs/reference/engine/classes/Highlight

For 2D UI particles, see [roblox-user-interfaces](../roblox-user-interfaces/SKILL.md).

## Choosing an effect primitive

- **`ParticleEmitter`** (parent to `Attachment` for point bursts or `BasePart` for surface/volume emission): sparks, smoke, hits, weather. For one-shot bursts, keep `Rate = 0` and call `emitter:Emit(count)`; clone templates and destroy after `Lifetime.Max` rather than mutating shared continuous emitters.
- **`Beam`:** ribbon connecting two `Attachment`s (lasers, tethers, spell arcs).
- **`Trail`:** ribbon swept behind a moving object between two `Attachment`s (sword swings, projectiles).
- **`Highlight`:** outline + interior fill (`DepthMode`: `AlwaysOnTop` vs `Occluded`). Client cap is **255 simultaneous `Highlight` instances**, and disabled `Highlight`s still count toward the cap, so destroy or pool unused highlights.

## Performance and client emission

- **Emit cosmetic VFX on the client:** have the server broadcast the gameplay event via `RemoteEvent` (or `UnreliableRemoteEvent` for ephemeral high-frequency hints) and let each client spawn/emit locally. This avoids replicating emitter state and lets clients scale counts to their graphics quality.
- **Overdraw is the main mobile bottleneck:** fewer, slightly larger particles beat huge counts of tiny overlapping quads; test at the lowest graphics quality level (the engine throttles particle counts and can degrade flipbooks on low-end devices).
- **Flipbooks:** require square textures with `FlipbookLayout` (`Grid2x2`, `Grid4x4`, `Grid8x8`); verify `ZOffset`, `LightEmission` (additive glow), and `LightInfluence` against your scene lighting.
- **Cleanup:** set `Enabled = false` and call `:Clear()` before reparenting or destroying continuous emitters so orphaned particles do not linger; destroy one-shot clones after `Lifetime.Max`.

<!-- catalog:references:start -->
## Reference index

- [particle-emitter-properties.md](references/particle-emitter-properties.md): Tune particle appearance, motion, emission, or rendering cost.
- [shapes-flipbooks-and-advanced.md](references/shapes-flipbooks-and-advanced.md): Configure emitter shapes, animated textures, bursts, or distance culling.
<!-- catalog:references:end -->
