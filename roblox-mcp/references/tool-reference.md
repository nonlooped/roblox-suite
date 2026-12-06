---
read_when: "Choose a Studio MCP tool and identify the target Studio instance"
last_reviewed: 2026-12-06
---

# MCP tool reference

**Official sources:**
- https://create.roblox.com/docs/en-us/studio/mcp
- https://create.roblox.com/docs/en-us/studio/mcp-open-cloud

Always call `list_roblox_studios` first and pass the chosen `studio_id` on every subsequent call. Inspect the live server's tool schemas for exact parameters; do not rely on obsolete tool names (`explore_subagent`, `playtest_subagent`, `set_active_studio`).

## Scripts and inspection

| Tool | Purpose |
| --- | --- |
| `script_read` | Read a script or line range by data-model path |
| `multi_edit` | Edit or create scripts (`datamodel_type` must be `Edit`) |
| `script_search` / `script_grep` | Fuzzy script-name search (≤10) / content grep (≤50 matches) |
| `search_game_tree` / `inspect_instance` | Search instances by path/class/keyword/depth; inspect properties, attributes, children |
| `subagent` | Delegate exploration (`explore`) or playtesting (`playtest`) |

## Execution and playtesting

| Tool | Purpose |
| --- | --- |
| `get_studio_state` | Check play state and available `datamodel_type`s (`Edit`, `Client`, `Server`) |
| `execute_luau` | Run Luau in the specified `datamodel_type` (privileged; review before running) |
| `start_stop_play` | Start or stop play mode (follows `TeleportAsync` within the same experience without publishing) |
| `get_console_output` | Read Studio Output log |
| `screen_capture` | Capture viewport screenshot (default, optional camera position/look-at) or **record playtest video** to inspect motion/timing issues (stutter, flicker, event timing) when still frames are insufficient |
| `character_navigation` | Move test character to a coordinate or instance path |
| `user_keyboard_input` / `user_mouse_input` | Ordered key/text/pointer/scroll/wait input actions |

## Assets and generation

| Tool | Purpose |
| --- | --- |
| `search_asset` / `insert_asset` | Search Creator Store or inventory; insert by numeric asset ID |
| `generate_animation` | Generate R15 animation (≤10s) or convert R6 animation by asset ID |
| `generate_avatar` / `generate_mesh` / `generate_material` | Prompt-based R15 avatar, textured mesh, or material variant |
| `generate_procedural_model` / `wait_job_finished` | Generate primitive-based configurable model and wait for completion |
| `upload_image` / `store_image` | Upload image URL to a Roblox asset ID; load local image URI for another tool (not a published asset ID) |

## Place management, docs, and feedback

- `list_roblox_studios`: lists open Studio windows, `studio_id`s, and place IDs (unsaved/local places listed by name).
- `save_place`: saves cloud places as a new place version or local `.rbxl`/`.rbxlx` files without dialogs; works with Team Create; supports optional version-history notes; **never publishes**. A never-saved place must be saved manually once first.
- `http_get` / `skill`: fetch allowed Roblox docs URLs or built-in Studio server guidance.
- `submit_feedback`: reports Studio/MCP tool bugs or missing capabilities to Roblox (no source code, PII, or credentials; tell the user whenever sent and stop if asked).
- **MCP Open Cloud:** See https://create.roblox.com/docs/en-us/studio/mcp-open-cloud for Open Cloud operations authenticated through the signed-in Studio session without pasting API keys into prompts.
