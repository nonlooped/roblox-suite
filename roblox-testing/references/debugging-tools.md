---
read_when: "Inspect logs, breakpoints, stack traces, or runtime state"
last_reviewed: 2026-12-06
---

# Debugging tools

**Official sources:**
- https://create.roblox.com/docs/en-us/studio/developer-console
- https://create.roblox.com/docs/en-us/studio/output
- https://create.roblox.com/docs/en-us/studio/testing-modes
- https://create.roblox.com/docs/en-us/reference/engine/classes/LogService

## Developer Console (`F9` / `/console`)

- **Log:** Filter Output/Info/Warning/Error and toggle **Client** vs **Server**.
- **Memory:** Compare `PlaceMemory` and Luau heap snapshots before and after suspect actions.
- **Network:** Inspect HTTP/Open Cloud/service request latencies and status codes.
- **Server Stats:** Verify server Heartbeat stays at 60 steps/sec; compare network ping vs data ping.
- **Script Profiler & MicroProfiler:** Record live CPU profiles and server MicroProfiler HTML dumps.

## Studio Output and Team Test logs

During [Team Test](https://create.roblox.com/docs/en-us/studio/testing-modes#collaborator-logs), select collaborators under **Sources** in the Output context filter and toggle **Remote Client** to view their client logs (Sources lists clients, not the server, and stops when a collaborator leaves).

From a Team Test participant's client, `LogService:GetLogHistoryAsync(user)` returns up to 512 recent entries for a collaborator's `Player.User` or `User.fromId(0)` (the server). Wrap it in `pcall`; it yields and is unavailable in solo playtests or production.

## Studio Debugger and stack traces

- Click the Script Editor gutter to set breakpoints (works across both client and server contexts in Play mode) and inspect call stacks, locals, and upvalues.
- Use `xpcall(fn, debug.traceback)` at entry points, scheduled callbacks, and event handlers where `pcall` discards the stack trace:

```lua
--!strict
local ok, err = xpcall(riskyOperation, debug.traceback)
if not ok then
    warn(err)
end
```

- Rate-limit noisy logs (e.g. once every 5s per error site) and sanitize values so secrets, tokens, and PII never reach Output.

## Connection cleanup and visual debugging

- Track `RBXScriptConnection`s with a Janitor/Maid collector or disconnect on `Instance.Destroying`; use `:Once()` for single-fire listeners.
- Use Studio multi-client test modes (**Test → Clients and Servers**) to verify replication, network ownership, and race conditions.
- Use `scripts/DebugDraw.lua` or temporary adornments (`LineHandleAdornment`, `BoxHandleAdornment`) to visualize raycasts, hitboxes, waypoints, and ownership—ensure debug visuals are stripped or disabled in production.
