---
read_when: "Investigate MCP connection failures or review Studio access"
last_reviewed: 2026-12-06
---

# Security and troubleshooting

**Official source:** https://create.roblox.com/docs/en-us/studio/mcp

## Trust model and security rules

Studio MCP communicates locally over `stdio`, and executed Luau runs with your signed-in Studio privileges (able to write DataStores, make HTTP requests, access Studio credentials, and save/publish places).

- Connect only trusted MCP clients and work in dedicated test places under Git (gitignore `.rbxl`/`.rbxlx`).
- Review `execute_luau` code and generated assets before saving or publishing.
- Coordinate in Team Create so only one agent edits a Studio instance at a time.
- Disable **Enable Studio as MCP server** in **Assistant → ⋯ → Manage MCP Servers** when not in use.

## Troubleshooting

| Symptom | Fix |
| --- | --- |
| Tools do not appear in client | Restart the full AI client and Studio; confirm **Enable Studio as MCP server** is on; validate `mcp.json` syntax and binary path |
| Client missing from Quick connect | Update/install the client and restart Studio |
| `execute_luau` fails or hits wrong side | Call `get_studio_state`, confirm play state, and pass explicit `datamodel_type` (`Edit`, `Client`, or `Server`) |
| Script Sync edits not appearing | Confirm `.luau` extension, beta feature enabled, top-level directory mapped, and inspect `InstanceFileSyncService:GetStatus(instance)` |
| Playtest capture or input fails | Start play mode via `start_stop_play` and wait for initialization before calling `screen_capture` or input tools |
| Wrong Studio window targeted | Call `list_roblox_studios` and pass explicit `studio_id` on every call; close extra windows |
