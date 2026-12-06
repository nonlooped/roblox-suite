---
read_when: "Decide where scripts run or debug loading and replication"
last_reviewed: 2026-12-06
---

# Script locations, execution contexts, and architecture

**Official sources:**
- https://create.roblox.com/docs/en-us/scripting/locations
- https://create.roblox.com/docs/en-us/scripting/module
- https://create.roblox.com/docs/en-us/scripting/multithreading
- https://create.roblox.com/docs/en-us/projects/client-server
- https://create.roblox.com/docs/en-us/workspace/streaming

## Execution contexts (`BaseScript.RunContext`)

Modern Roblox controls where a `Script` executes via `BaseScript.RunContext` (configured in Studio Properties; read-only at runtime):
- **`Server`**: runs on the server from any non-template container.
- **`Client`**: runs on each client from any replicated container.
- **`Plugin`**: runs in Studio plugin context.
- **`Legacy`**: location-dependent compatibility mode (`Script` in server containers, `LocalScript` in client containers). Prefer explicit `Server` or `Client` for new work.

`BaseScript.Enabled` pauses/resumes a script without deleting it. Tools have special execution contexts; `HopperBin` is deprecated.

## Container layout

- **`ServerScriptService`**: server-only scripts and server modules (never replicates).
- **`ServerStorage`**: server-only models, maps, and config assets (never replicates).
- **`ReplicatedStorage`**: shared `ModuleScript`s, `RemoteEvent`/`UnreliableRemoteEvent` folder, shared assets.
- **`ReplicatedFirst`**: minimal loading-screen scripts that run before `game.Loaded`.
- **`StarterPlayer/StarterPlayerScripts`** and **`StarterGui`**: per-player client controllers and HUDs.
- **`Workspace`**: live 3D world (subject to `StreamingEnabled` on clients).

Always branch shared modules with `RunService:IsServer()` / `RunService:IsClient()`. `RunService:IsStudio()` reports environment only, never authority.

## Module loading (`require`)

Two supported forms:
1. **Require-by-string** (modern, editor/Lune-friendly):
   - `require("./Sibling")` → `script.Parent.Sibling`
   - `require("../Shared/Math")` → `script.Parent.Parent.Shared.Math`
   - `require("@self/Child")` → `script.Child`
   - `require("@game/ReplicatedStorage/Config")` → `game.ReplicatedStorage.Config`
   - **Non-blocking:** throws immediately if the target `ModuleScript` does not exist yet (never waits for replication).
2. **Instance require:** `require(ReplicatedStorage:WaitForChild("Module"))` when client replication order is not guaranteed.

A `ModuleScript` executes once per side (server vs each client) and caches its return value by reference.

## Parallel Luau (`Actor`)

For CPU-bound math/generation that does not need frequent engine writes:
1. Parent an `Actor` into the `DataModel` (for example, under `ServerScriptService` or `StarterPlayerScripts`).
2. Place a `Script` with explicit `RunContext` (`Server` or `Client`) inside the `Actor`.
3. Call `task.desynchronize()` (or use `:ConnectParallel()`) to enter parallel execution, then `task.synchronize()` before mutating `Instance` properties or calling non-parallel-safe APIs.

Placing a script inside an `Actor` alone does not parallelize it. Calling `require()` in parallel requires the target module itself to be parallel-safe.

## Load order and streaming

Roblox does not guarantee script startup order. Use `WaitForChild(name, timeout)` for replicated dependencies, listen to `CollectionService:GetInstanceAddedSignal` for streamed world objects, and guard client references to distant `Workspace` models when `StreamingEnabled` is on.
