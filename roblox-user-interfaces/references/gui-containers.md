---
read_when: "Choose screen or world-space containers and configure layout behavior"
last_reviewed: 2026-12-06
---

# GUI containers and layout gotchas

**Official sources:**
- https://create.roblox.com/docs/en-us/ui/on-screen-containers
- https://create.roblox.com/docs/en-us/ui/in-experience-containers
- https://create.roblox.com/docs/en-us/ui/scrolling-frames
- https://create.roblox.com/docs/en-us/ui/viewport-frames

## `ScreenGui`

- Cloned from `StarterGui` into each player's `PlayerGui`; toggle visibility with `.Enabled` and layer multiple `ScreenGui`s with `.DisplayOrder`.
- `ScreenInsets`: `CoreUISafeInsets` (default for interactive UI; clears topbar + device notches), `DeviceSafeInsets` (hardware cutouts only), `TopbarSafeInsets`, or `None` (full-screen non-interactive art only).
- `ResetOnSpawn = false` only works reliably when `ScreenGui` is a direct child of `StarterGui`.
- `ZIndexBehavior`: `Sibling` (recommended for modular nested widgets) vs `Global`.

## `CanvasGroup`

- Renders descendants to an offscreen texture so `GroupTransparency`, `GroupColor3`, and **`UICorner` rounded clipping** apply cleanly (regular `Frame` with `UICorner` does **not** clip overflowing children).
- Memory/GPU cost scales with on-screen pixel area; avoid huge or nested `CanvasGroup`s on mobile.

## `SurfaceGui` and `BillboardGui`

- **World-space interaction rule:** Buttons inside a `SurfaceGui` or `BillboardGui` only receive input when the GUI lives under the viewing player's **`PlayerGui`** (linked to the 3D part via `.Adornee`) **and** the target `BasePart` has `CanQuery = true`. For `BillboardGui`, both `BillboardGui.Active = true` and the button's `Active = true` are also required.
- `BillboardGui.Size` scale components represent **studs** (`UDim2.fromScale(6, 4)` = 6×4 studs); `.StudsOffset` is camera-relative while `.StudsOffsetWorldSpace` is world-axis aligned. Pair `TextScaled` inside billboards with `UITextSizeConstraint`.
- `Brightness` (0–1000) only scales emitted brightness when `LightInfluence = 0`. Use `MaxDistance` to cull distant world UIs.

## `ScrollingFrame`

- `AutomaticCanvasSize` (`X`, `Y`, `XY`) auto-sizes from child layouts (`UIListLayout.FillDirection` should match the scroll axis).
- **Gotcha:** Mixing Scale-sized children or `UIScale` with `AutomaticCanvasSize` can cause infinite growth or scrollbar flicker—size scrollable children with Offset/`AutomaticSize`, or drive `CanvasSize` explicitly from `layout.AbsoluteContentSize`.

## `ViewportFrame`

- Embeds a 3D scene directly under a 2D UI box; requires `.CurrentCamera`. Parent models/rigs directly to the `ViewportFrame` (there is no `.World` property).
- Supports `Animator`/`IKControl` and built-in `Ambient`/`LightColor`/`LightDirection`, but **does not render `ParticleEmitter`, `Beam`, `Trail`, or `Light`**. Keep active `ViewportFrame` counts low on mobile.

## Cross-platform navigation and responsive rules

- Set `GuiService.SelectedObject` to the first interactive button when opening menus so gamepad/keyboard users can navigate immediately.
- Hide built-in HUD elements with `StarterGui:SetCoreGuiEnabled(Enum.CoreGuiType.XXX, false)` and touch controls with `GuiService.TouchControlsEnabled = false` when supplying custom input.
