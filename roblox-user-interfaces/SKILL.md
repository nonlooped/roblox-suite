---
name: roblox-user-interfaces
description: "Build or debug Roblox HUDs, menus, UI StyleSheets/StyleQueries, and world-space GUIs. Use for GUI containers, responsive flex layouts, cross-device interaction, ViewportFrames, and 2D UI particles."
last_reviewed: 2026-12-10
---

# roblox-user-interfaces

**Official sources:** https://create.roblox.com/docs/en-us/ui, https://create.roblox.com/docs/ui/styling, https://create.roblox.com/docs/reference/engine/classes/StyleSheet, https://create.roblox.com/docs/reference/engine/classes/StyleQuery, https://create.roblox.com/docs/en-us/ui/on-screen-containers, https://create.roblox.com/docs/en-us/ui/in-experience-containers

For UI motion, see [roblox-animation](../roblox-animation/SKILL.md). For 3D world effects, see [roblox-vfx](../roblox-vfx/SKILL.md).

## UI Styling (`StyleSheet` and `StyleQuery`)

Prefer Roblox's Universal Styling over scripted resize listeners and manual property loops:

- **`StyleSheet` + `StyleRule` + `StyleLink`:** define reusable rules (matching class names, names, or `CollectionService` tags) and theme tokens in a `StyleSheet` (typically under `ReplicatedStorage`), and attach a `StyleLink` under a `ScreenGui` to cascade styles to descendants.
- **`StyleQuery` (`@` conditions):** declarative viewport and accessibility breakpoints (`ViewportDisplaySize`, `PreferredInput`, `ReducedMotionEnabled`, `PreferredTextSize`) that update layout and text sizing automatically without polling viewport size in scripts.

## GUI containers and world-space input gotchas

| Container | Use when | Constraint |
| --- | --- | --- |
| `ScreenGui` | On-screen HUDs and menus (`StarterGui` → cloned into `PlayerGui`) | Set `ScreenInsets` (`CoreUISafeInsets` default for notches/topbar), `DisplayOrder` for cross-GUI layering, and intentional `ResetOnSpawn` (requires direct `StarterGui` ancestry) |
| `SurfaceGui` | World-space panels on a `BasePart` face | Interactive buttons receive input only when the `SurfaceGui` lives under the player's `PlayerGui` (with `.Adornee` pointing to the part) **and** the part has `CanQuery = true` |
| `BillboardGui` | Camera-facing nameplates, health bars, markers | Use Scale in `Size` for stud dimensions (`UDim2.fromScale(4, 2)`). Interactive buttons require `PlayerGui` ancestry, `BillboardGui.Active = true`, **and** button `Active = true` |
| `ViewportFrame` | 3D previews inside 2D UI | `ParticleEmitter`, `Beam`, `Trail`, and `Light` objects do not render inside a `ViewportFrame` |

- Hide default Roblox chrome with `StarterGui:SetCoreGuiEnabled(Enum.CoreGuiType.*, false)` and virtual touch controls with `GuiService.TouchControlsEnabled = false`.

## Layouts, appearance modifiers, and interaction

- **Responsive layouts:** use Scale + `AnchorPoint` (set `AnchorPoint` before tweening `Position`/`Size`) with `UIListLayout` flex properties (`HorizontalFlex`, `VerticalFlex`, `Wraps`, `ItemLineAlignment`) + `UIFlexItem`, `UIGridLayout`, `AutomaticSize`, and `UIPadding` instead of pixel math.
- **Modifiers:** prefer `UICorner`, `UIStroke`, `UIAspectRatioConstraint`, `UISizeConstraint`, and `UIGradient` (`Linear`, `Radial`, `Conical`, beta `Elliptical`; `Scale` + `TileMode`; radial gradients ignore `Rotation`) over texture/9-slice hacks. Use `CanvasGroup` for whole-panel opacity fades or rounded clipping (watch memory on large `CanvasGroup`s).
- **Interaction:** use `GuiButton.Activated` (works across mouse, touch, and gamepad) over `MouseButton1Click`; pair gameplay touch buttons with the Input Action System (`InputBinding.UIButton`, [roblox-core](../roblox-core/SKILL.md)). Use `UIDragDetector` for 2D draggable panels/sliders and `ProximityPrompt` for 3D prompts.

## 2D UI particles

3D `ParticleEmitter`s do not render in `ScreenGui` or `ViewportFrame`. Use **`ParticleEmitter2D`** (beta) where supported ([references/particles-in-ui.md](references/particles-in-ui.md#native-ui-particles-beta)), a pooled `ImageLabel` + `TweenService` fallback, or animated `UIStroke`/`UIGradient`. Keep transparent overdraw small and test at lowest graphics quality for mobile fill rate.

<!-- catalog:references:start -->
## Reference index

- [gui-containers.md](references/gui-containers.md): Choose screen or world-space containers and configure layout behavior.
- [particles-in-ui.md](references/particles-in-ui.md): Build 2D particle effects or combine UI with 3D previews.
<!-- catalog:references:end -->
