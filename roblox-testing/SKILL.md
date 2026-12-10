---
name: roblox-testing
description: "Test, debug, or profile Roblox experiences. Use for TestService, Studio debugging, network simulation, MicroProfiler, Scene Analysis, Script Profiler, memory leaks, or optional Lune/Jest-Lua CI."
last_reviewed: 2026-12-10
---

# roblox-testing

**Official sources:** https://create.roblox.com/docs/en-us/studio/developer-console, https://create.roblox.com/docs/en-us/performance-optimization/microprofiler, https://create.roblox.com/docs/en-us/performance-optimization/scene-analysis, https://create.roblox.com/docs/en-us/studio/optimization/scriptprofiler, https://create.roblox.com/docs/en-us/studio/testing-modes, https://create.roblox.com/docs/en-us/reference/engine/classes/TestService

Confirm whether a failure occurs on the client, server, or across the network boundary before picking a test or profiler tool.

## Testing approaches (vanilla Studio first, external optional)

- **Native Studio playtest tests (`TestService`):** works out of the box in Studio playtests and Team Test servers (not Edit mode or live servers). Guard with `TestService.Enabled`, register with `TestService:RegisterTest(name, callback, options?)` or `RegisterSuite`, execute with `TestService:RunTestsAsync()`, and verify `TestRunResult.Status == Enum.TestRunStatus.Pass`. Use `TestCase:Check()` (continue on fail) vs `TestCase:Require()` (stop test on fail). Legacy `TestService:RegisterTestLegacy` is deprecated.
- **Static analysis (before runtime):** use `--!strict` (or `.luaurc`) in Studio or external `luau-lsp analyze --platform roblox`, `stylua`, and `selene`.
- **Optional external-toolchain suites (only if the project already uses Rojo/Wally/Pesde/Lune):** prefer **Jest-Lua** (`jsdotlua/jest-lua`) over archived **TestEZ** for in-Studio suites (kept under `DevPackages` / a separate test project), and **Lune** for headless pure-Luau/mocked unit tests in CI. Note that Jest-Lua relies on Roblox engine APIs and does not run unmodified in bare Lune; engine-dependent suites run in Studio (including via Studio MCP `execute_luau`) or Open Cloud Luau Execution (`CreateLuauExecutionSessionTask`).

## Profiling and memory leak diagnosis

| Symptom | Tool | What to inspect |
| --- | --- | --- |
| Frame-time spikes / hitching | **MicroProfiler** (`Ctrl+F6` / `⌘+F6`; server dumps in `F9` Dev Console) | **Orange** = worker threads (scripts/physics/animation); **Blue** = render thread; **Red** = GPU wait. Label hot blocks with `debug.profilebegin` / `debug.profileend` |
| High script CPU | **Script Profiler** (`F9` Dev Console or Studio) | Per-script CPU breakdown once MicroProfiler points to orange bars |
| Growing memory / leaked instances | **Scene Analysis** (Studio: **Window → Performance Summary → Scene Analysis**) | Compare baseline → action → return-to-baseline snapshots for Luau heap and **Unparented instances**. `SceneAnalysisService` also exposes Studio-only programmatic methods (`GetScriptMemoryAsync`, `GetUnparentedInstancesAsync`, `GetInstanceCompositionAsync`, etc.) for plugins/MCP (unavailable on live servers) |
| Slow join / replication bloat | Studio **Settings → Network → Print Join Size Breakdown** | Largest replicated instances; timing `game.Loaded` from `ReplicatedFirst` excludes server connect and avatar load |

## Network simulation and runtime diagnostics

- **Studio Network Simulator (beta):** enable **New Device Simulator** in Beta Features, restart Studio, open **Test → Device Simulator → Network**, and click **Apply**. The **Ideal Fiber** preset still adds 8 ms each way; use all-zero custom values for a zero-added-delay baseline ([references/network-simulation.md](references/network-simulation.md)).
- **Live stats & logs:** `Shift+F3` separates network ping (RTT) from data ping (replication queue); `F9` toggles Client/Server logs (for Team Test collaborators' client output, check Studio Output).
- **Stacks & leaks:** use `xpcall(fn, debug.traceback)` at top-level entry points (`pcall` drops stacks); clean up `RBXScriptConnection`s via `:Disconnect()`, `:Once()`, and `Instance.Destroying`. Never log secrets, API keys, or player PII.

<!-- catalog:references:start -->
## Reference index

- [common-bugs-and-fixes.md](references/common-bugs-and-fixes.md): Trace a symptom to likely causes and a focused fix.
- [debugging-tools.md](references/debugging-tools.md): Inspect logs, breakpoints, stack traces, or runtime state.
- [network-simulation.md](references/network-simulation.md): Reproduce latency, jitter, or packet-loss problems in Studio.
- [performance-profiling.md](references/performance-profiling.md): Find CPU, GPU, memory, or load-time bottlenecks.
- [testing-patterns.md](references/testing-patterns.md): Write unit tests, mock dependencies, or test client-server flows.
<!-- catalog:references:end -->
