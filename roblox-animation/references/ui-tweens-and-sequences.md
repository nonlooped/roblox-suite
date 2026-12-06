---
read_when: "Tween UI properties, chain transitions, or reveal text"
last_reviewed: 2026-12-06
---

# UI tweens and animation sequences

**Official source:** https://create.roblox.com/docs/en-us/ui/animation

## `TweenService` essentials

Always work in Scale (`UDim2.fromScale`) with an intentional `AnchorPoint` (e.g. `0.5, 0.5` for center scaling) and add `UIAspectRatioConstraint` when resizing fixed-aspect elements:

```lua
--!strict
local TweenService = game:GetService("TweenService")

local info = TweenInfo.new(0.25, Enum.EasingStyle.Quad, Enum.EasingDirection.Out)
local tween = TweenService:Create(panel, info, {
    Size = UDim2.fromScale(0.9, 0.9),
    GroupTransparency = 0, -- on CanvasGroup
})
tween:Play()
```

- **Target modern properties:** `CanvasGroup.GroupTransparency`/`GroupColor3` (for whole-panel fades instead of tweening 10 child labels), `UIStroke.Thickness`/`Color`/`Transparency` (replaces legacy `TextStroke*`), `ScrollingFrame.CanvasPosition`, and `ViewportFrame.CurrentCamera.CFrame`.
- **Easing:** `Quad`/`Cubic` for crisp UI, `Sine` for subtle motion, `Back` for button/modal pop. (`Constant` is an Animation Editor mode, not a `TweenService` easing style—set properties directly or use duration `0` to snap.)

## Chaining and cleanup

Cancel conflicting in-flight tweens before starting a replacement, use `:Once()` on `Completed`, and destroy tweens when the GUI is destroyed:

```lua
--!strict
local grow = TweenService:Create(obj, info, { Size = UDim2.fromScale(1.1, 1.1) })
local shrink = TweenService:Create(obj, info, { Size = UDim2.fromScale(1, 1) })

grow.Completed:Once(function(state: Enum.PlaybackState)
    if state == Enum.PlaybackState.Completed and obj.Parent then
        shrink:Play()
    end
end)
obj.Destroying:Once(function()
    grow:Cancel()
    shrink:Cancel()
    grow:Destroy()
    shrink:Destroy()
end)
grow:Play()
```

## Typewriter text reveal

Use `TextLabel.MaxVisibleGraphemes` (increments user-perceived characters without breaking RichText layout or reflowing words) rather than concatenating `string.sub` (which splits multi-byte UTF-8 characters and breaks RichText tags). Account for localization via `LocalizationService` translators.

## Gotchas

- `ClipsDescendants` does not reliably clip rotated descendants; use `CanvasGroup` + `UICorner` for rounded clipping.
- Excessive simultaneous transparent tweens trigger mobile fill-rate spikes—profile with MicroProfiler.
- For consistent state transitions across a design system, evaluate UI Styling state selectors (`:Hover`, `:Press`; see [roblox-user-interfaces](../../roblox-user-interfaces/references/styling-and-input.md)).
