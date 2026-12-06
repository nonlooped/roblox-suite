---
read_when: "Build 2D particle effects or combine UI with 3D previews"
last_reviewed: 2026-12-06
---

# Particles and 2D effects in UI

**Official sources:**
- https://create.roblox.com/docs/en-us/ui/2D-particle-emitters
- https://create.roblox.com/docs/en-us/ui/animated-images
- https://create.roblox.com/docs/en-us/ui/viewport-frames

3D `ParticleEmitter`, `Beam`, `Trail`, and `Light` instances do **not** render in `ScreenGui` hierarchies or inside `ViewportFrame`s. Use one of the 2D approaches below.

## 1. Native `ParticleEmitter2D` (Studio beta)

Enable **UI Particles** under **File → Beta Features**. Parent a `ParticleEmitter2D` to any `GuiObject` inside a `ScreenGui`, `SurfaceGui`, or `BillboardGui`:
- Renders above the parent's `UIStroke` and inset shadows.
- Configure `TextureContent`, `Color` (`ColorSequence`), `Size` (`NumberSequence` in offset units where each value is **half** the rendered particle size), `Transparency`, `Lifetime`, `Speed`, `Acceleration`, `Drag`, and `Rate`, or trigger bursts via `:Emit()`.
- Verify client rollout status before shipping; keep a scripted pool fallback when targeting non-beta clients.

## 2. Scripted 2D particle pools (production fallback)

Preallocate a fixed pool of `ImageLabel` instances inside a dedicated effects `Frame` (see `scripts/UIParticlePool.lua`):
- On burst (click, reward, hit marker, animation marker), grab pooled instances, configure Scale position/size/image/color, tween via `TweenService`, and recycle on completion instead of creating/destroying instances.
- Cap concurrent particles (30–80 depending on device), use small alpha PNGs, and profile overdraw at Graphics Quality 1.

## 3. Animated 2D sprites (`AnimatedImage` + `AnimationPlayer`, Studio beta)

Enable **AnimatedImage** under **File → Beta Features** (Studio-only during beta; cannot publish yet). Imports Aseprite (`.aseprite`/`.ase` tags → named clips), GIF, or sliced spritesheets as `Enum.AssetType.AnimatedImage`, played by an `AnimationPlayer` child of an `ImageLabel` (`AnimationContent`, `AutoPlay`, `Loop`, `Speed`, `:Play()`/`:Pause()`/`:Stop()`, `:SetParameter("Clip", "Walk")`).

## 4. `CanvasGroup`, `UIStroke`, `UIGradient`, and `ViewportFrame` overlays

- Tween `CanvasGroup.GroupTransparency` / `GroupColor3` for whole-panel flashes or dissolves.
- Animate `UIGradient.Offset` (with `Linear`/`Radial`/`Elliptical`/`Conical` and `TileMode`) or `UIStroke` thickness/color for shimmer borders and charge meters.
- Embed 3D rigs/items in a `ViewportFrame` (`CurrentCamera` + `Ambient`/`LightColor`/`LightDirection`) and layer 2D particles over the frame to replace unsupported 3D emitters.
