---
name: roblox-mcp
description: "Connect an AI client to Roblox Studio through MCP. Use for connection setup, Studio tools, multiple Studio windows, playtesting, or combining MCP with Script Sync."
last_reviewed: 2026-12-06
---

# roblox-mcp

**Official sources:**
- https://create.roblox.com/docs/en-us/studio/mcp
- https://create.roblox.com/docs/en-us/ai/build
- https://create.roblox.com/docs/en-us/scripting/sync
- https://create.roblox.com/docs/en-us/studio/mcp-open-cloud

The official Roblox Studio MCP server runs locally over `stdio` and bridges AI clients into open Studio sessions for instance inspection, script editing, Luau execution, asset insertion, and playtest automation.

## Setup and multi-instance targeting

1. Update Roblox Studio, open your place, open **Assistant → ⋯ → Manage MCP Servers**, and turn on **Enable Studio as MCP server**.
2. Connect via **Quick connect** (Antigravity, Claude Code, Claude Desktop, Codex CLI, Cursor, Gemini CLI, VS Code) or manual `stdio` config (Windows: `cmd.exe /c %LOCALAPPDATA%\Roblox\mcp.bat`; macOS: `/Applications/RobloxStudio.app/Contents/MacOS/StudioMCP`). Restart the AI client if tools do not appear.
3. **Always target explicitly with `studio_id`:** Call `list_roblox_studios` first, then pass the chosen `studio_id` on every subsequent call. Do not rely on a shared active window. Re-list if a Studio window opens or closes.

Read [setup-and-connection.md](references/setup-and-connection.md) for OS-specific JSON configs and macOS `--background` CLI usage.

## Tool categories

| Category | Tools |
| --- | --- |
| **Discovery & state** | `list_roblox_studios`, `get_studio_state` |
| **Scripts & tree** | `script_read`, `multi_edit` (`Edit` datamodel only), `script_search`, `script_grep`, `search_game_tree`, `inspect_instance`, `subagent` (`explore`) |
| **Execution & playtest** | `execute_luau` (`Edit`/`Client`/`Server`), `start_stop_play`, `get_console_output`, `screen_capture` (screenshots default; playtest video recording supported), `subagent` (`playtest`) |
| **Input simulation** | `character_navigation`, `user_keyboard_input`, `user_mouse_input` |
| **Assets & generation** | `search_asset`, `insert_asset`, `generate_animation`, `generate_avatar`, `generate_mesh`, `generate_material`, `generate_procedural_model`, `wait_job_finished`, `upload_image`, `store_image` |
| **Place & docs** | `save_place` (Team Create safe, optional version-history note, never publishes), `http_get`, `skill`, `submit_feedback` |

Read [tool-reference.md](references/tool-reference.md) for exact behaviors, migration from older tool names, and Studio MCP Open Cloud guidance.

## Combining MCP with Script Sync or Rojo

- **Script Sync** (beta) maps disk folders (`ServerScriptService/`, `ReplicatedStorage/`, `StarterPlayerScripts/`) to Studio with suffixes `.server.luau`, `.client.luau`, `.local.luau`, `.legacy.luau`, `.plugin.luau`, `.luau`. It ignores attributes and tags—edit synced scripts on disk (not via MCP `multi_edit`) to avoid overwrites.
- **Rojo** uses `.project.json(c)` and different suffixes (see [roblox-rojo](../roblox-rojo/SKILL.md)). Do not point Script Sync and Rojo at the same folders.
- Use **MCP** for everything disk sync cannot do: inspecting instances, editing `StarterGui`, running `execute_luau`, driving playtests, capturing screenshots/video, and checking console output.

Read [script-sync-integration.md](references/script-sync-integration.md) for setup, naming rules, and verification prompts.

## Security rules

- `execute_luau` runs with your signed-in Studio privileges: it can write DataStores, make HTTP requests, publish places, and access Studio credentials. Work in dedicated test places, keep source in Git (gitignore `.rbxl`/`.rbxlx`), review agent edits, and disable Studio MCP when idle.
- `save_place` saves locally or creates a new cloud place version (never publishes), but a never-saved place must be saved manually once first.

Read [security-and-troubleshooting.md](references/security-and-troubleshooting.md) for the trust model and connection fixes.

## Scripts

- `scripts/MCPReadyChecker.lua`: experimental diagnostic snippet for `execute_luau` to check Script Sync status and basic model health.
- `scripts/StudioModelProbe.lua`: experimental game-tree summarizer for exploration prompts.

<!-- catalog:references:start -->
## Reference index

- [script-sync-integration.md](references/script-sync-integration.md): Combine files on disk with Studio MCP edits and playtests.
- [security-and-troubleshooting.md](references/security-and-troubleshooting.md): Investigate MCP connection failures or review Studio access.
- [setup-and-connection.md](references/setup-and-connection.md): Enable Studio MCP and connect a client on Windows or macOS.
- [tool-reference.md](references/tool-reference.md): Choose a Studio MCP tool and identify the target Studio instance.
<!-- catalog:references:end -->
