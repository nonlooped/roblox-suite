---
read_when: "Combine files on disk with Studio MCP edits and playtests"
last_reviewed: 2026-12-06
---

# Script Sync integration

**Official sources:**
- https://create.roblox.com/docs/en-us/scripting/sync
- https://create.roblox.com/docs/en-us/ai/build
- https://create.roblox.com/docs/en-us/projects/file-based-workflows

Script Sync (beta) bidirectionally maps scripts and folders between disk (`ServerScriptService/`, `ReplicatedStorage/`, `StarterPlayerScripts/`) and Studio, while MCP handles everything else (instance inspection, `StarterGui`, asset insertion, `execute_luau`, playtesting).

## Setup

1. Enable **File → Beta Features → Script Sync** and restart Studio.
2. Right-click a target service in Explorer → **Script Sync → Sync with Directory** and pick the top-level project folder containing matching service folders.

## File naming conventions (differs from Rojo!)

| File | Studio instance | `RunContext` |
| --- | --- | --- |
| `Name.server.luau` | `Script` | `Server` |
| `Name.client.luau` | `Script` | `Client` |
| `Name.local.luau` | `LocalScript` | — |
| `Name.legacy.luau` | `Script` | `Legacy` |
| `Name.plugin.luau` | `Script` | `Plugin` |
| `Name.luau` | `ModuleScript` | — |
| `init.<same>.luau` | Replaces parent folder with that script | Same as above |

Common trap: `Name.client.luau` creates a `Script` with `RunContext = Client`, **not** a `LocalScript` (use `Name.local.luau` for a `LocalScript`).

## Hard limitations and conflict rules

- **Scripts and folders only:** Models, parts, `PackageLink`s, **Attributes**, and **`CollectionService` tags** do **not** sync and can be lost if scripts are recreated from disk. Back up your place first.
- **Avoid MCP + Script Sync write conflicts:** Edit disk-synced scripts on disk, not via MCP `multi_edit`, or the next sync can overwrite changes.
- **Team Create caution:** Concurrent edits to a synced script can overwrite teammates; coordinate ownership.
- **Inspect sync state:** Run `game:GetService("InstanceFileSyncService"):GetStatus(instance)` via `execute_luau`.
- Keep `.rbxl`/`.rbxlx` out of Git and pair with `JohnnyMorganz.luau-lsp` in your editor for type diagnostics.
