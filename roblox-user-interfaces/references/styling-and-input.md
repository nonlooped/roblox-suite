---
read_when: "Apply UI StyleSheets, bind cross-platform Input Actions, or comply with text surface limits"
last_reviewed: 2026-12-06
---

# UI Styling, Input Action System, and text compliance

**Official sources:**
- https://create.roblox.com/docs/en-us/ui/styling
- https://create.roblox.com/docs/en-us/input/input-action-system
- https://create.roblox.com/docs/en-us/ui/text-filtering
- https://create.roblox.com/docs/en-us/ui/temporary-limits

## UI Styling (`StyleSheet` / `StyleRule` / `StyleLink`)

Roblox's declarative stylesheet system lets you define design tokens, themes, hover/press states, and responsive queries without duplicating properties across UI instances:

- **`StyleSheet`:** Holds `StyleRule` children and **tokens** (stored as Attributes on the `StyleSheet`, referenced in rules or theme sheets as `"$TokenName"`).
- **`StyleDerive`:** Inherits tokens/rules from a base token or theme `StyleSheet`. Swap a `StyleDerive.StyleSheet` reference at runtime to switch themes (related themes must define the same token names).
- **`StyleLink`:** Links one `StyleSheet` to a `ScreenGui` (or UI subtree). Only one `StyleSheet` applies per tree.
- **`StyleRule.Selector`:** Supports class selectors (`Frame`, `TextButton`), `CollectionService` tags (`.PrimaryButton`), names (`#Title`), pseudo-modifiers (`::UICorner`, `::UIStroke`), `GuiState` pseudo-classes (`:Hover`, `:Press`), and `@QueryName` selectors driven by `StyleQuery` (viewport size, input type, accessibility).

```lua
--!strict
local ReplicatedStorage = game:GetService("ReplicatedStorage")

local tokens = Instance.new("StyleSheet")
tokens.Name = "Tokens"
tokens:SetAttribute("Accent", Color3.fromHex("0093F0"))
tokens.Parent = ReplicatedStorage

local sheet = Instance.new("StyleSheet")
sheet.Name = "MainTheme"
sheet.Parent = ReplicatedStorage

local derive = Instance.new("StyleDerive")
derive.StyleSheet = tokens
derive.Parent = sheet

local btnRule = Instance.new("StyleRule")
btnRule.Selector = "TextButton.Primary"
btnRule:SetProperties({ BackgroundColor3 = "$Accent" })
btnRule.Parent = sheet

local link = Instance.new("StyleLink")
link.StyleSheet = sheet
link.Parent = screenGui
```

## Input Action System (`InputContext` / `InputAction` / `InputBinding`)

Cross-platform action-based input architecture (`Workspace.PlayerScriptsUseInputActionSystem` enabled by default; manageable in Studio via **Window → Input → Input Action Manager**, which also shows live action values during solo playtests):

- **`InputContext`:** Groups related actions (e.g. `PlayContext`, `MenuContext`) typically under `ReplicatedStorage/Inputs`. Toggle `Enabled` when switching game modes/menus. Set `Priority` and `Sink = true` to block lower-priority contexts (including default `PlayerScripts` bindings) from receiving those keys.
- **`InputAction`:** Defines the gameplay intent with `Type`: `Bool`, `Direction1D`, `Direction2D`, `Direction3D`, or `ViewportPosition`. Subscribe to `.Pressed`, `.Released`, or `.StateChanged`, and read `.PreferredBinding` to display device-appropriate key/button glyphs automatically.
- **`InputBinding`:** Maps keyboard/mouse `KeyCode`, gamepad `KeyCode`, or on-screen `GuiButton` (`UIButton`) under an `InputAction`, with optional `PrimaryModifier` and `PressedThreshold`.

```lua
--!strict
-- Client Script (RunContext = Client)
local sprintAction = ReplicatedStorage.Inputs.PlayContext.CharacterSprint :: InputAction

sprintAction.Pressed:Connect(function()
    -- Request sprint (validate speed changes server-side for authoritative games)
end)

sprintAction.Released:Connect(function()
    -- Stop sprint
end)
```

Use `UserInputService` for low-level input queries (touch/gamepad detection, mouse delta) and `GuiService.SelectedObject` for gamepad menu focus.

## Text filtering and temporary text limits

- Filter every player-entered string displayed to other players with `TextService:FilterStringAsync(text, player.UserId)` on the server.
- **Chat must use `TextChatService`:** If Roblox detects players conversing through a non-chat text surface (signs, bulletin boards, pet names, trade notes), it enforces a **game-wide temporary text limit** lasting ≥ 24 hours until you fix the surface and publish a new version (during which every filtered text surface throttles each player to 1 submission/60s and replaces extras with `⏱️⏱️⏱️`).
- **Prevention:** For non-chat player text surfaces, enforce a **server-side 60-second per-player cooldown** before calling `FilterStringAsync`. Never enforce the cooldown on the client.
