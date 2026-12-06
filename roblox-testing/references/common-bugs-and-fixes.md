---
read_when: "Trace a symptom to likely causes and a focused fix"
last_reviewed: 2026-12-06
---

# Common bugs and fixes

| Symptom | Likely causes | Focused fix |
| --- | --- | --- |
| Script silently fails | Unhandled error, wrong `RunContext`/parent, event never connected, infinite `WaitForChild`, or require-by-string before replication | Check Client vs Server Console, use `WaitForChild(name, timeout)`, verify `RunContext`, wrap entry points in `xpcall(..., debug.traceback)` |
| Data not saving | Client-side DataStore call, non-serializable value (function, `Instance`, `inf`/`nan`, >400 nesting), missing `pcall`, or uncached read after write error | Move to server `Script`, validate with `JSONEncode` + finiteness checks, use `UpdateAsync` and reconcile failures with `UseCache = false` (see [roblox-datastores](../../roblox-datastores/SKILL.md)) |
| Remote not firing | Handler on wrong side, listener connected after fire, >1000-byte payload on `UnreliableRemoteEvent`, or >500 fires/sec throttled | Place Remotes in `ReplicatedStorage`, connect early, pack high-frequency data into `buffer` (see [roblox-networking](../../roblox-networking/SKILL.md)) |
| Frame spikes / low server FPS | Per-frame pathfinding, unbatched UI/DataStore updates, excessive transparent overdraw, or unpooled spawns | Capture MicroProfiler (`Ctrl+F6`) + Script Profiler, stagger/batch loops, pool transient instances |
| Physics jitter | Conflicting constraints, wrong network owner, multiple anchored parts splitting an assembly | Visualize Assemblies and Network Owners in Studio; anchor only the root part; assign vehicle ownership to driver (see [roblox-physics](../../roblox-physics/SKILL.md)) |
| Memory grows monotonically | Undisconnected `Heartbeat`/event connections, strong table caches of destroyed instances, unparented cloned instances | Disconnect in `Instance.Destroying` or Maid/Janitor, use `:Once()`, compare Developer Console snapshots and **Scene Analysis → Unparented instances** |
| UI not updating or ignoring clicks | Wrong parent (`StarterGui` vs `PlayerGui`), `SurfaceGui`/`BillboardGui` not under `PlayerGui`, part `CanQuery = false`, or `BillboardGui.Active = false` | Edit the player's `PlayerGui` clone, place interactive world GUIs in `PlayerGui` with `Adornee` + `CanQuery = true` (see [roblox-user-interfaces](../../roblox-user-interfaces/SKILL.md)) |
| NPCs stuck or failing paths | Destination > 3,000 studs or > 20,000 nodes, incompatible `AgentHeight`/`AgentCanJump`, unhandled `Path.Blocked`, or `MoveTo` timeout | Set `CalculationSecondsTimeout`, reconnect `Path.Blocked`, handle `MoveToFinished` with explicit retry timeout (see [roblox-npcs](../../roblox-npcs/SKILL.md)) |
| Timing drift or callbacks dropped | Legacy `wait()`/`spawn()`/`delay()` throttling | Replace with `task.wait`, `task.spawn`, `task.defer`, and `task.delay` |
