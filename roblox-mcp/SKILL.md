---
name: roblox-mcp
description: "Connect an AI client to Roblox Studio via the official Studio MCP server. Use for MCP setup, multi-Studio targeting, opening/saving places, execute_luau, playtesting, or Script Sync integration."
last_reviewed: 2026-12-10
---

# roblox-mcp

**Official sources:** https://create.roblox.com/docs/en-us/studio/mcp, https://create.roblox.com/docs/en-us/ai/coding-harness, https://create.roblox.com/docs/en-us/scripting/sync

Roblox Studio's built-in MCP server (`stdio` transport) lets AI clients open/close places from the start page, inspect DataModels, edit scripts, execute Luau, generate/insert assets, and drive playtests.

## Setup and multi-instance targeting

1. Update Studio to the latest release and enable **Assistant → ⋯ → Manage MCP Servers → Enable Studio as MCP server**.
2. Connect via **Quick connect** (Antigravity, Codex CLI, Claude Code, Claude Desktop, Cursor, Gemini CLI, VS Code) and restart the client; see [references/setup-and-connection.md](references/setup-and-connection.md) for manual `mcp.json` or raw CLI setup.
3. Call `list_roblox_studios` first and **pass `studio_id` on every subsequent tool call** (never assume an implicit active window). Closing a place with `close_place` can assign the Studio instance a **new `studio_id`**, so call `list_roblox_studios` again after closing a place or when windows change.

## Tool boundaries: MCP vs Script Sync vs Rojo

| Tool | Owns | Does not own |
| --- | --- | --- |
| **Studio MCP** | Place lifecycle (`list_place`, `open_place`, `save_place`, `close_place`), `search_game_tree`, `inspect_instance`, `script_read`/`multi_edit`, `execute_luau`, `start_stop_play`, `get_console_output`, `screen_capture` (screenshots default; playtest video recording for motion/timing issues), input simulation, asset generation/insertion, scripts outside synced containers (e.g. `StarterGui`) | Git-managed bulk file syncing or headless CI builds |
| **Script Sync** | Automatic disk↔Studio syncing for `.luau` files under mapped services (`ServerScriptService/`, `ReplicatedStorage/`, `StarterPlayerScripts/`) | `StarterGui` edits, playtesting, instance inspection |
| **Rojo** ([roblox-rojo](../roblox-rojo/SKILL.md)) | Full filesystem-to-place builds (`rojo build`), sourcemaps, CI | Live Studio playtesting and `execute_luau` |

- `list_place` only runs from the Studio start page (`close_place` first if a place is open); `save_place` works with Team Create, accepts version-history notes, never publishes, and requires one manual initial save for brand-new places. Full tool catalog: [references/tool-reference.md](references/tool-reference.md).

## Security boundaries

- **Broad place access:** MCP clients can read and modify **any place your signed-in Studio account can open**, not just the currently open place. Connect only trusted clients and disable the MCP server when unused.
- **Privileged `execute_luau`:** runs with signed-in Studio privileges (can write DataStores, issue HTTP calls, access credentials loaded in Studio). Work on dedicated test places or Git-tracked projects, keep `.rbxl`/`.rbxlx` out of Git, and review edits before publishing.

<!-- catalog:references:start -->
## Reference index

- [script-sync-integration.md](references/script-sync-integration.md): Combine files on disk with Studio MCP edits and playtests.
- [security-and-troubleshooting.md](references/security-and-troubleshooting.md): Investigate MCP connection failures or review Studio access.
- [setup-and-connection.md](references/setup-and-connection.md): Enable Studio MCP and connect a client on Windows or macOS.
- [tool-reference.md](references/tool-reference.md): Choose a Studio MCP tool and identify the target Studio instance.
<!-- catalog:references:end -->
