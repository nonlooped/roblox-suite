---
name: roblox-user-interfaces
description: "Build or debug Roblox HUDs, menus, world-space GUIs, UI styling, and cross-platform input. Use for ScreenGui/SurfaceGui/BillboardGui, responsive layouts, StyleSheet/StyleLink, Input Action System, ViewportFrame, 2D particles, and text filtering."
last_reviewed: 2026-12-06
---

# roblox-user-interfaces

**Official sources:**
- https://create.roblox.com/docs/en-us/ui/on-screen-containers
- https://create.roblox.com/docs/en-us/ui/in-experience-containers
- https://create.roblox.com/docs/en-us/ui/styling
- https://create.roblox.com/docs/en-us/ui/appearance-modifiers
- https://create.roblox.com/docs/en-us/input/input-action-system
- https://create.roblox.com/docs/en-us/ui/2D-particle-emitters
- https://create.roblox.com/docs/en-us/ui/temporary-limits

Choose the right container for screen vs world space, lay out with Scale + layouts/constraints, centralize visual tokens with **UI Styling**, and bind gameplay controls with the **Input Action System**. For UI tweens, see [roblox-animation](../roblox-animation/SKILL.md); for 3D world effects, see [roblox-vfx](../roblox-vfx/SKILL.md).

## Choose a GUI container

| Container | Use | Non-negotiable rules |
| --- | --- | --- |
| `ScreenGui` | On-screen HUD, menus, modals | Live under `PlayerGui` (cloned from `StarterGui`); use `ScreenInsets = CoreUISafeInsets` for interactive UI; layer with `DisplayOrder`; `ResetOnSpawn = false` only works reliably as a direct child of `StarterGui` |
| `SurfaceGui` | World-space UI on a `BasePart` face | Interactive buttons require `PlayerGui` ancestry (`Adornee` pointing to the part) **and** `BasePart.CanQuery = true` |
| `BillboardGui` | Camera-facing world UI (nameplates, markers) | Scale size is in **studs**; interactive children require `PlayerGui` ancestry, `BillboardGui.Active = true`, and button `Active = true` |
| `CanvasGroup` | Whole-panel fade/tint & **rounded clipping** (`UICorner`) | Allocates a render target proportional to screen area—avoid oversized or deeply nested groups on mobile |
| `ViewportFrame` | 3D item/character previews inside 2D UI | Needs `CurrentCamera`; 3D `ParticleEmitter`, `Beam`, `Trail`, and `Light` do **not** render inside it |

Read [gui-containers.md](references/gui-containers.md) for container properties, `ScrollingFrame` + `AutomaticCanvasSize` gotchas, and gamepad focus (`GuiService.SelectedObject`).

## Responsive layouts, appearance, and UI Styling

- **Layouts:** Combine `UIListLayout` (including flex properties `HorizontalFlex`, `VerticalFlex`, `Wraps` + `UIFlexItem`), `UIGridLayout`, `UIPageLayout`, `UIPadding`, and `AutomaticSize` instead of hand-calculating pixel positions. Prefer Scale + `AnchorPoint` + `UIAspectRatioConstraint` / `UISizeConstraint` (reserve Offset for 1px hairlines and minimum touch hit targets). Pair `TextScaled` with `UITextSizeConstraint`.
- **Appearance modifiers:** Use `UIStroke`, `UICorner`, `UIShadow` (shape and text shadows), and `UIGradient` (`Linear`, `Radial`, `Elliptical`, `Conical`, plus `Scale` and `TileMode`—all production, graduated out of beta).
- **UI Styling (`StyleSheet`, `StyleRule`, `StyleLink`, `StyleDerive`, `StyleQuery`):** Roblox's CSS-like system for reusable tokens, light/dark themes, hover/press states, and responsive `@` queries. Attach one `StyleLink` per UI tree.

## Input and text-surface compliance

- **Buttons:** Use `.Activated` for cross-platform click/tap/gamepad release. Use `UIDragDetector` for 2D sliders/draggables and `ProximityPrompt` for 3D world prompts.
- **Cross-platform actions:** Prefer the **Input Action System** (`InputContext` → `InputAction` → `InputBinding`, `Workspace.PlayerScriptsUseInputActionSystem` enabled by default) with `PreferredBinding` for automatic device-appropriate button prompts over raw `ContextActionService` boilerplate.
- **Player-submitted text:** Filter all user text with `TextService:FilterStringAsync`. Route chat through `TextChatService`, and **rate-limit non-chat text surfaces** (signs, boards, pet names) server-side to at most 1 submission per player every 60 seconds—otherwise Roblox applies a game-wide 24h+ temporary text limit.

Read [styling-and-input.md](references/styling-and-input.md) for `StyleSheet` token/theme code, Input Action System setup, and temporary text-limit rules.

## 2D UI effects and particles

- **Native 2D particles (beta):** `ParticleEmitter2D` parented to a `GuiObject` (`Size` is in offset units where value = half rendered size). Keep a scripted `ImageLabel` pool (`scripts/UIParticlePool.lua`) as fallback until target clients support the beta.
- **Animated 2D sprites (Studio beta):** `AnimatedImage` assets (Aseprite/GIF/spritesheets) + `AnimationPlayer` child under `ImageLabel` (Studio-only during beta; cannot publish yet).
- Transparent UI overdraw is expensive on mobile—pool instances, cap concurrent count, and test at Graphics Quality 1.

Read [particles-in-ui.md](references/particles-in-ui.md) for `ParticleEmitter2D`, scripted pools, `ViewportFrame` overlays, and `AnimatedImage`.

## Scripts

- `scripts/UIParticlePool.lua`: experimental pooled 2D `ImageLabel` burst emitter.

<!-- catalog:references:start -->
## Reference index

- [gui-containers.md](references/gui-containers.md): Choose screen or world-space containers and configure layout behavior.
- [particles-in-ui.md](references/particles-in-ui.md): Build 2D particle effects or combine UI with 3D previews.
- [styling-and-input.md](references/styling-and-input.md): Apply UI StyleSheets, bind cross-platform Input Actions, or comply with text surface limits.
<!-- catalog:references:end -->
