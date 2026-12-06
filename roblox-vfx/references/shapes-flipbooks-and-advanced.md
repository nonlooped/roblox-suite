---
read_when: "Configure emitter shapes, animated textures, bursts, or distance culling"
last_reviewed: 2026-12-06
---

# Shapes, flipbooks, and advanced VFX techniques

**Official source:** https://create.roblox.com/docs/en-us/effects/particle-emitters

## Emitter shapes

- **`Shape`:** `Box`, `Sphere`, `Cylinder`, `Disc`.
- **`ShapeStyle`:** `Volume` (inside) or `Surface` (boundary skin).
- **`ShapeInOut`:** `Outward`, `Inward`, or `InAndOut`.
- **`ShapePartial` (0–1):**
  - `Cylinder`: multiplies radius on the `EmissionDirection` face.
  - `Disc`: **inversely** multiplies inner radius (`1` = full closed disc, `0.5` = ring, `0.1` = thin outer rim).
  - `Sphere`: multiplies hemispherical angle (`1` = full sphere, `0.5` = half-dome, `0` = point).
- **Parenting rule:** `Sphere` and `Cylinder` do **not** display correctly under an `Attachment`—use an invisible `BasePart` parent instead. Under an `Attachment`, rotate the attachment (`WorldCFrame`) to aim; `EmissionDirection` is ignored.

## Flipbooks (animated particle sheets)

- Author power-of-two grids (`2×2`, `4×4`, `8×8`, or `Custom` via `FlipbookSizeX`/`Y`) with several pixels of transparent padding between frames so mipmapping does not bleed neighbors.
- **`FlipbookMode`:**
  - `OneShot`: ignores `FlipbookFramerate` and plays every frame once over `Lifetime` (ideal for explosions/impacts).
  - `Loop` / `PingPong`: plays at `FlipbookFramerate` (max 30 fps); set `FlipbookBlendFrames = true` to crossfade between frames.
  - `Random`: varies frames organically; pair `FlipbookStartRandom = true` with framerate `0` for varied static debris/leaves.
- Reuse flipbook textures across emitters and preload them with `ContentProvider:PreloadAsync`.

## Layering, client bursts, and distance culling

- **Layer 2–4 focused emitters** on one `Attachment` (core flash, rising smoke, `VelocityParallel` sparks, soft glow) separated by `ZOffset` instead of cranking one emitter's `Rate`.
- **Client-authoritative bursts:** Fire a Remote cue from the server and let each client emit locally (`scripts/EffectBurst.lua`).
- **LOD / culling:** Tag ambient emitters with `CollectionService` and run a staggered distance check (e.g. every 0.25s) against `workspace.CurrentCamera.CFrame.Position`—halve `Rate` at mid-distance and set `Enabled = false` past 100–300 studs.
