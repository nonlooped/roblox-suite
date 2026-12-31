---
name: roblox-core
description: "Choose Roblox services, script locations, RunContext, Input Action System, ConfigService, Parallel Luau, and serialization rules. Use for core Luau runtime, streaming, or data-model questions."
last_reviewed: 2026-12-10
---

# roblox-core

**Official sources:** https://create.roblox.com/docs/en-us/scripting/services, https://create.roblox.com/docs/en-us/luau, https://create.roblox.com/docs/en-us/scripting/locations, https://create.roblox.com/docs/en-us/projects/client-server, https://create.roblox.com/docs/en-us/workspace/streaming, https://create.roblox.com/docs/en-us/scripting/multithreading, https://create.roblox.com/docs/input/input-action-system, https://create.roblox.com/docs/reference/engine/classes/ConfigService

## Execution contexts and placement

- Prefer explicit `BaseScript.RunContext` (`Server` or `Client`) over `Legacy`. Set it in Studio Properties or with Rojo `emitLegacyScripts: false`; assigning it while the script runs drops the current thread and starts a fresh run in the new context.
- `ServerScriptService` holds authoritative server code (DataStores, economy, `ConfigService`, combat). `ReplicatedStorage` holds shared `ModuleScript`s and assets; a `Script` inside `ReplicatedStorage` runs only when its `RunContext` is `Server` or `Client`.
- `ReplicatedFirst` runs client bootstrap before `game.Loaded`; `StarterGui` clones per-player UI into `PlayerGui`.
- Branch shared modules with `RunService:IsServer()` / `IsClient()`. `IsStudio()` reports environment, not authority.
- `require()` executes a `ModuleScript` once per Luau VM (server, client, or each `Actor`) and caches the returned value.

## Input Action System (IAS)

Prefer IAS (`InputContext`, `InputAction`, `InputBinding`) over `ContextActionService` and raw `UserInputService` key checks for cross-platform gameplay input:

- **`InputContext`**: groups related actions (e.g. gameplay vs menu). Toggle sets with `.Enabled`; set `Priority` and `Sink = true` so higher-priority contexts (like menus) block input from leaking through.
- **`InputAction`**: hardware-independent intent (`Type`: `Bool`, `Direction1D`, `Direction2D`, `Direction3D`, `ViewportPosition`). Connect `.Pressed`, `.Released`, `.StateChanged`; read `.PreferredBinding` to display device-appropriate prompts.
- **`InputBinding`**: child of `InputAction` mapping `KeyCode`, gamepad controls, or touch `UIButton`. Set `ClampMagnitudeToOne = true` on directional bindings so diagonals stay unit-length.

## Live configuration (`ConfigService`)

Use Roblox's official `ConfigService` for remote tuning, feature flags, and experiments instead of custom DataStore config pollers:

- **Server-only** (calling from a client script errors); wrap calls in `pcall` and keep hardcoded defaults.
- `ConfigService:GetConfigAsync()` returns a global `ConfigSnapshot`; `GetConfigForPlayerAsync(player)` returns a player-targeted `ConfigSnapshot` reflecting active experiments and rollouts.
- `ConfigSnapshot` is a point-in-time view: read via `snapshot:GetValue(key)`, watch `snapshot.UpdateAvailable` / `snapshot.Outdated`, and call `snapshot:Refresh()` (which fires `snapshot:GetValueChangedSignal(key)` for changed keys).

## Parallel Luau, streaming, and runtime constraints

- **Parallel Luau:** placing a `Script` inside an `Actor` does not parallelize it on its own. The `Actor` must be in the DataModel, somewhere its script is allowed to run, and execution enters parallel phase via `task.desynchronize()` or `:ConnectParallel()`. `require()` errors in a desynchronized phase, so require modules first in serial. Call `task.synchronize()` before mutating unsafe engine properties; each `Actor` has its own `require()` cache.
- **Serialization boundaries differ:** DataStores, `HttpService:JSONEncode`, and Remotes do not accept identical types (`buffer`, sparse/mixed tables, `NaN`/`inf`, Instances). Passing `JSONEncode` does not guarantee DataStore compatibility ([luau-data-types-and-serialization.md](references/luau-data-types-and-serialization.md)).
- **Joining vs playing:** `Players.PlayerAdded` fires before a player's device has loaded, and a pre-roll ad can delay it further. On the server, start rounds, timers, and tutorials once `player.Presence == Enum.PlayerPresence.Connected`: check the value first, then wait on `GetPropertyChangedSignal("Presence")`. It does not wait for assets, streaming, or the character ([Player.Presence](https://create.roblox.com/docs/reference/engine/classes/Player#Presence)).
- **`StreamingEnabled`:** clients cannot assume distant Workspace instances exist or remain loaded. Use `WaitForChild`, `Model.ModelStreamingMode` (`Persistent` / `Atomic` where needed), and avoid holding strong references to streamed-out parts.
- **Runtime defaults:** acquire services with `game:GetService("Name")` (`game:FindService` if optional), use `--!strict`, `task.*` (not `wait`/`spawn`/`delay`), `Attributes` + `CollectionService` tags over `ValueBase` objects, `Random.new(seed)` over global `math.randomseed`, Luau `buffer` for binary payloads, and assign `Instance.Parent` last. Experience scripts have no local filesystem access.

<!-- catalog:references:start -->
## Reference index

- [luau-data-types-and-serialization.md](references/luau-data-types-and-serialization.md): Choose data types or diagnose serialization failures.
- [script-locations-contexts-and-architecture.md](references/script-locations-contexts-and-architecture.md): Decide where scripts run or debug loading and replication.
- [services-catalog-and-usage.md](references/services-catalog-and-usage.md): Choose a service or load services and modules.
<!-- catalog:references:end -->
