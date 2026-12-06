---
read_when: "Find CPU, GPU, memory, or load-time bottlenecks"
last_reviewed: 2026-12-06
---

# Performance profiling

**Official sources:**
- https://create.roblox.com/docs/en-us/performance-optimization/identify
- https://create.roblox.com/docs/en-us/performance-optimization/microprofiler
- https://create.roblox.com/docs/en-us/performance-optimization/scene-analysis
- https://create.roblox.com/docs/en-us/studio/optimization/scriptprofiler
- https://create.roblox.com/docs/en-us/studio/optimization/memory-usage

## Frame budgets

- **30 FPS:** 33.33 ms | **60 FPS:** 16.67 ms | **120 FPS:** 8.33 ms | **240 FPS:** 4.17 ms.
- Consistent frame times matter more than peak FPS. Server `Heartbeat` is capped at 60 steps/sec (check **Developer Console → Server Stats**). Test on real low-end mobile devices—desktop GPUs hide fill-rate and thermal issues.

## MicroProfiler (`Ctrl+F6` / `⌘+F6`, pause `Ctrl+P` / `⌘+P`)

- **Orange:** Worker threads (Luau scripts, physics, pathfinding, animation).
- **Blue:** Render thread (scene graph, draw calls, UI layout).
- **Red:** GPU wait (fill rate, transparent overdraw, shaders/textures).

Bracket suspect Luau sections with `debug.profilebegin("Label")` / `debug.profileend()`.

- **Server dumps:** Live/test game with edit permissions → `F9` → **MicroProfiler** → Server → set frames & delay → **Begin server recording** → open saved HTML dump.
- **Mobile profiling:** Enable MicroProfiler in mobile Settings, note the displayed `IP:port`, and open it from a dev machine browser on the same network.
- **Web MicroProfiler tools:** Use **Flame graphs**, **Diff flame graphs** (compare before/after dumps), and **X-Ray memory** to isolate regressions.

## Script Profiler and Scene Analysis

- **Script Profiler** (Studio or Developer Console): records per-script CPU time without manual `debug.profilebegin` labels.
- **Scene Analysis** (**Window → Performance Summary → Scene Analysis**, Studio-only UI, no runtime API): inspect per-script Luau heap, **Unparented instances** (common leak source), instance composition, audio/animation memory, and triangle counts.

## Memory snapshot diff workflow

1. Reach a clean baseline state (e.g. idle in lobby) and record Developer Console **Memory** + Scene Analysis counts.
2. Repeat the suspect flow (spawn/despawn waves, open/close menus) several times.
3. Return to baseline and capture a second snapshot.
4. Inspect categories (`PlaceMemory`, Luau heap, Unparented instances) that fail to return to baseline.

## Load-time profiling

Time `game.Loaded` from a `LocalScript` in `ReplicatedFirst`:

```lua
--!strict
local start = os.clock()
game.Loaded:Connect(function()
    print(`DataModel replicated in {os.clock() - start}s`)
end)
```

This measures from `ReplicatedFirst` replication to `game.Loaded`—excluding initial server connection and avatar loading (player-perceived join time is longer). Enable **Print Join Size Breakdown** in **Studio Settings → Network** to find oversized replicated assets.
