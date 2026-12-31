---
read_when: "Inspect logs, breakpoints, stack traces, or runtime state"
last_reviewed: 2026-12-31
---

# Debugging tools

Official guides:
- https://create.roblox.com/docs/en-us/studio/developer-console
- https://create.roblox.com/docs/en-us/performance-optimization/microprofiler
- https://create.roblox.com/docs/en-us/performance-optimization/scene-analysis

## Developer Console

Shortcuts:
- `F9`: open console.
- `/console`: in chat.

### Log tab

Filter by Output, Information, Warning, Error.
Toggle Client/Server to see which side produced output.

### Memory tab

- **PlaceMemory**: breakdown by assets and engine systems.
- **Luau heap**: detailed script allocation snapshots.

### Network tab

- Summary of HTTP and service requests.
- Per-request status, time, URL, response.

### Server Jobs and Server Stats tabs

- **Server Jobs → Heartbeat → Steps Per Sec**: server frame rate, capped at 60.
- **Server Stats**: average data ping across connected players.

## Output window

Studio **Output** shows print, warn, and error messages. During [Team Test](https://create.roblox.com/docs/en-us/studio/testing-modes#collaborator-logs), choose collaborators under **Sources** in the context filter and use **Remote Client** to show or hide their output. The **Sources** list contains clients, not the server; sharing stops when a collaborator leaves.

On a Team Test participant's client, [`LogService:GetLogHistoryAsync(user)`](https://create.roblox.com/docs/en-us/reference/engine/classes/LogService#GetLogHistoryAsync) fetches up to 512 recent entries. Pass the collaborator's `Player.User` or `User.fromId(0)` for the server. Wrap it in `pcall`; it yields, can fail, and isn't available in solo playtests or production.

## MicroProfiler

Shortcuts:
- `Ctrl+F6` (`⌘+F6`): open.
- `Ctrl+P` (`⌘+P`): pause.

Workflow:
1. Identify a frame-time spike.
2. Zoom into the timeline.
3. Find the widest task bar.
4. Cross-reference with the tag table.
5. Add `debug.profilebegin`/`debug.profileend` around suspicious script code.

Custom profiling:

```lua
debug.profilebegin("HeavyLoop")
-- expensive work
debug.profileend()
```

## Scene Analysis

Available in Studio under **Window → Performance Summary → Scene Analysis**.

Useful views:
- **Script memory**: which scripts allocate the most.
- **Unparented instances**: references held by scripts after instances are removed.
- **Instance composition**: total instance counts.
- **Audio/Animation memory**: asset retention.
- **Triangle composition**: rendering cost breakdown.

[`SceneAnalysisService`](https://create.roblox.com/docs/reference/engine/classes/SceneAnalysisService) returns the same data to Studio code and the MCP server, for example `GetScriptMemoryAsync` and `GetUnparentedInstancesAsync`. It is not a live-server API.

## Script Profiler

Records per-script CPU cost. Good for finding expensive scripts without manual labeling.

## Network simulation

Simulate latency, jitter, and packet loss to reproduce multiplayer issues locally. See [network-simulation.md](network-simulation.md) for the Network Simulator beta and its presets.

## Testing modes

- **Test**: local client and server, with your character at a spawn point.
- **Test Here**: the same, spawning at the camera.
- **Run**: simulate without inserting your character.
- **Server & Clients**: one server and up to eight local clients, for ownership and replication.
- **Team Test**: collaborators test together. **New Team Test** starts a session, and running sessions appear under **Team Tests**; several can run at once in one place. A session runs the place as saved when it started.

## Studio Debugger

Use Studio's built-in debugger for step-through debugging:
- Set breakpoints by clicking the gutter next to a line number.
- Run in **Test** mode and use the debugger controls to step over, into, or out.
- Inspect the call stack, local variables, and upvalues in the debugger panel.
- The debugger works in both client and server contexts when Studio runs both.

## Luau type checking

Use the Luau language server (`luau-lsp`) or Studio's Luau type checker to catch errors before runtime.

- Add type annotations to module exports and pure functions.
- Enable `--!strict` for new modules.
- Run `luau-lsp analyze` in CI when available. From 1.71.0 it uses the new Luau type solver by default and can report errors that earlier versions did not; pass `--flag:LuauSolverV2=false` to keep the old solver while you migrate.

## Audio debugging

In the viewport's **Visualization Modes** menu, turn on **Show sources** to see each `Sound` and `AudioEmitter`, its range, and its level. **Window → Audio → Audio Activity Monitor** lists every playing instance with live amplitude. Both are Studio-only. Source: https://create.roblox.com/docs/audio/objects#debug-audio

## xpcall and debug.traceback

Use `xpcall` with `debug.traceback` to capture full stack traces from failures:

```lua
local ok, err = xpcall(riskyOperation, debug.traceback)
if not ok then
    warn(err)
end
```

Prefer `xpcall` at top-level entry points, scheduled callbacks, and connection handlers.

## Visual debugging

Use temporary anchored `Part` / `BoxHandleAdornment` instances to visualize:
- Raycast hits
- Hitboxes
- Path waypoints
- Sensor ranges
- Network ownership boundaries

Always clean up debug visuals in production.
