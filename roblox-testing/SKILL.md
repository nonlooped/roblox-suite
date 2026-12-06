---
name: roblox-testing
description: "Test, debug, or profile Roblox experiences. Use for Jest-Lua, TestService, Lune, Studio debugging, logging, memory or network diagnostics, MicroProfiler, Scene Analysis, and Script Profiler."
last_reviewed: 2026-12-06
---

# roblox-testing

**Official sources:**
- https://create.roblox.com/docs/en-us/studio/developer-console
- https://create.roblox.com/docs/en-us/studio/testing-modes
- https://create.roblox.com/docs/en-us/studio/network-simulator
- https://create.roblox.com/docs/en-us/reference/engine/classes/TestService
- https://create.roblox.com/docs/en-us/performance-optimization/identify
- https://create.roblox.com/docs/en-us/performance-optimization/microprofiler
- https://create.roblox.com/docs/en-us/performance-optimization/scene-analysis
- https://create.roblox.com/docs/en-us/studio/optimization/scriptprofiler

Start with a reproducible failure and determine whether it occurs on the client, server, or both. Pick the tool that directly measures the failure instead of guessing.

## Choose a testing stack

| Need | Recommended tool | Notes |
| --- | --- | --- |
| Rich unit & integration suites (Rojo/Wally/CI) | **[Jest-Lua](https://github.com/jsdotlua/jest-lua)** | Active successor to **archived** `Roblox/testez`; spies, mocks, snapshots, async matchers |
| Fast headless pure-Luau unit tests in CI | **[Lune](https://github.com/lune-org/lune)** | Standalone Luau runtime (seconds in CI, no Studio launch required; mock engine APIs) |
| Engine-native Studio playtest & Team Test checks | **`TestService`** | `RegisterTest` / `RegisterSuite` / `RunTestsAsync`, `TestCase:Check` / `Require` (guard with `TestService.Enabled`; not for Edit mode or live servers) |
| Static type & lint checks | **`luau-lsp analyze`**, **`selene`**, **`stylua`** | Catch nil derefs, bad signatures, and deprecated APIs before runtime |

**Legacy note:** `Roblox/testez` is **archived**. Keep existing TestEZ suites working during migration, but use Jest-Lua, Lune, or `TestService` for new projects.

Read [testing-patterns.md](references/testing-patterns.md) for Jest-Lua, Lune, `TestService`, and mocking examples.

## Debugging and diagnostics

- **Developer Console (`F9` / `/console`):** Inspect Client vs Server logs, Memory (`PlaceMemory` + Luau heap), Network (HTTP/service timings), Server Stats (Heartbeat FPS, ping vs data ping), Script Profiler, and server MicroProfiler dumps.
- **Studio Output & Team Test collaborator logs:** Filter **Sources** / **Remote Client** during Team Test, or call `LogService:GetLogHistoryAsync(user)` (`Player.User` or `User.fromId(0)` for server; Team Test client only, up to 512 entries, wrap in `pcall`).
- **Stack traces & logging:** Use `xpcall(fn, debug.traceback)` at entry points and callbacks where `pcall` drops stacks. Rate-limit hot logs and never log secrets or PII. For structured logging, evaluate Roblox's `LogService:GetLogger()` or `scripts/Logger.lua`.
- **Connection & instance leaks:** Disconnect `RBXScriptConnection`s via a Janitor/Maid collector or `Instance.Destroying`, use `:Once()` for one-shot events, and compare Developer Console memory snapshots + **Scene Analysis → Unparented instances**.

Read [debugging-tools.md](references/debugging-tools.md) for debugger setup, Output/LogService, and visual debugging, and [common-bugs-and-fixes.md](references/common-bugs-and-fixes.md) for symptom-to-cause triage.

## Performance and network profiling

- **MicroProfiler (`Ctrl+F6` / `⌘+F6`):** First tool for frame spikes—orange = worker threads (scripts/physics/animation), blue = render thread, red = GPU wait. Bracket custom code with `debug.profilebegin` / `debug.profileend`. Capture server dumps from Developer Console.
- **Script Profiler:** Pinpoints per-script CPU hotspots without manual labels.
- **Scene Analysis (**Window → Performance Summary → Scene Analysis**):** Studio-only UI for script heap, unparented instance leaks, asset memory, and triangle counts.
- **Network Simulator (beta):** Enable **New Device Simulator**, then open **Test → Device Simulator → Network** to test independent inbound/outbound latency, jitter, and packet loss. Remember **Apply** activates staged edits and **Ideal Fiber** still adds 8 ms each way (set all zeros for a zero-delay baseline). See [network-simulation.md](references/network-simulation.md).
- **Load-time measurement:** Time `game.Loaded` from a `LocalScript` in `ReplicatedFirst` (note this excludes server connection and avatar load) and enable **Print Join Size Breakdown** in Studio Settings → Network.

Read [performance-profiling.md](references/performance-profiling.md) for frame budgets, mobile remote profiling, flame graphs, and memory snapshot diffs.

## Scripts

- `scripts/TestRunner.lua`: experimental minimal fallback runner when Jest-Lua/TestEZ is unavailable.
- `scripts/Logger.lua`: experimental structured logger with level filtering and guarded formatting.
- `scripts/DebugDraw.lua`: experimental 3D ray/point/box visual debugging utility.

<!-- catalog:references:start -->
## Reference index

- [common-bugs-and-fixes.md](references/common-bugs-and-fixes.md): Trace a symptom to likely causes and a focused fix.
- [debugging-tools.md](references/debugging-tools.md): Inspect logs, breakpoints, stack traces, or runtime state.
- [network-simulation.md](references/network-simulation.md): Reproduce latency, jitter, or packet-loss problems in Studio.
- [performance-profiling.md](references/performance-profiling.md): Find CPU, GPU, memory, or load-time bottlenecks.
- [testing-patterns.md](references/testing-patterns.md): Write unit tests, mock dependencies, or test client-server flows.
<!-- catalog:references:end -->
