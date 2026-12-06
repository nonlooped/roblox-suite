---
name: roblox-core
description: "Choose Roblox services, script locations, and execution contexts. Use for Luau types, string require, serialization, module loading, streaming, Parallel Luau, and client-server data model questions."
last_reviewed: 2026-12-06
---

# roblox-core

**Official sources:**
- https://create.roblox.com/docs/en-us/scripting/services
- https://create.roblox.com/docs/en-us/scripting/locations
- https://create.roblox.com/docs/en-us/scripting/module
- https://create.roblox.com/docs/en-us/luau/type-checking
- https://create.roblox.com/docs/en-us/luau/native-code-gen
- https://create.roblox.com/docs/en-us/projects/client-server
- https://create.roblox.com/docs/en-us/workspace/streaming

## Script initialization and modern Luau idioms

1. Acquire services once at the top of the file with `game:GetService("ServiceName")` (or `game:FindService` for optional services). Never iterate `game:GetChildren()` to find services.
2. Require modules using **require-by-string** (`./`, `../`, `@self/`, `@game/`) or `Instance` paths (`WaitForChild` when replication order is uncertain):
   - `./` starts at `script.Parent`; `../` at `script.Parent.Parent`; `@self/` at `script`; `@game/` at `game`.
   - **Non-blocking trap:** require-by-string does **not** implicitly wait—if a replicated `ModuleScript` has not arrived yet on the client, it throws. Ensure replication first or use `WaitForChild`.
   - Each `ModuleScript` executes once per environment (once on server, once per client) and caches its return value.
3. Configure newly created instances **before** setting `Parent` last; never use the two-argument `Instance.new("Part", parent)` form.
4. Use the `task` library (`task.wait`, `task.spawn`, `task.defer`, `task.delay`, `task.cancel`); avoid deprecated `wait`, `spawn`, and `delay`.
5. Use generalized iteration (`for k, v in tbl`) and `#tbl`; `table.foreach`, `table.foreachi`, and `table.getn` are **deprecated**. Use `table.create`, `table.find`, `table.clone`, and `table.freeze`.
6. Use `Random.new(seed)` instead of global `math.randomseed`, `Attributes` (`SetAttribute`/`GetAttribute`) + `CollectionService` tags instead of legacy `*Value` objects, and the native `vector` library / `buffer` type for tight numeric or binary work.

## Type checking and native codegen

- Start modules with `--!strict` (or set `Workspace.LuauTypeCheckMode` / `.luaurc`). Type-annotate module exports and public boundaries; keep casts (`::`) at untyped engine or Remote boundaries.
- With the New Type Solver, expect stricter table read/write variance and explicit type refinements (`typeof(x) == ...`) over implicit `any` coercions.
- Add `--!native` (file-level) or `@native` (function-level) selectively to CPU-heavy numerical/buffer loops (supported on server scripts and Android clients). Always measure with Script Profiler before keeping it.

Read [luau-data-types-and-serialization.md](references/luau-data-types-and-serialization.md) before persisting values or debugging JSON/DataStore/Remote serialization differences.

## Script locations and `RunContext`

Prefer explicit `BaseScript.RunContext` (`Server`, `Client`, `Plugin`) over location-dependent `Legacy` (set in Studio Properties; read-only at runtime):

| Location | Role | Notes |
| --- | --- | --- |
| `ServerScriptService` | Server-only authority, DataStores, economy | Never replicates to clients |
| `ServerStorage` | Server-only templates & secrets | Never replicates to clients |
| `ReplicatedStorage` | Shared `ModuleScript`s, Remotes, shared assets | Scripts only run if `RunContext` is `Server`/`Client` |
| `ReplicatedFirst` | Earliest client scripts (loading screens) | Runs before `game.Loaded` |
| `StarterPlayerScripts` / `StarterGui` | Per-player client controllers and UI | Cloned per player |
| `Actor` + Script (`RunContext` set) | Parallel Luau (`task.desynchronize()` / `ConnectParallel()`) | Must be parented to DataModel; `require()` in parallel requires parallel-safe modules |

- Branch runtime side with `RunService:IsServer()` / `RunService:IsClient()`. `IsStudio()` checks environment, not authority.
- **No runtime filesystem I/O:** Experiences cannot read/write arbitrary disk files. Persist via DataStores/MemoryStores, share code via ModuleScripts, and talk externally via `HttpService`.
- **Streaming (`Workspace.StreamingEnabled`):** Client references to distant instances can stream in/out—use `WaitForChild` with timeouts, `ModelStreamingMode`, and `CollectionService` signals instead of hard top-level references.

Read [script-locations-contexts-and-architecture.md](references/script-locations-contexts-and-architecture.md) for folder layout, Parallel Luau, and load-order rules, and [services-catalog-and-usage.md](references/services-catalog-and-usage.md) for service selection.

## Scripts

- `scripts/ServiceHelper.lua`: experimental helpers for acquiring services and requiring modules with timeouts.

<!-- catalog:references:start -->
## Reference index

- [luau-data-types-and-serialization.md](references/luau-data-types-and-serialization.md): Choose data types or diagnose serialization failures.
- [script-locations-contexts-and-architecture.md](references/script-locations-contexts-and-architecture.md): Decide where scripts run or debug loading and replication.
- [services-catalog-and-usage.md](references/services-catalog-and-usage.md): Choose a service or load services and modules.
<!-- catalog:references:end -->
