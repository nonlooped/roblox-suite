---
read_when: "Audit connection leaks, per-frame work, replication load, or memory growth"
last_reviewed: 2026-12-10
---

# Performance and memory leaks

Sources: [identify performance issues](https://create.roblox.com/docs/en-us/performance-optimization/identify), [MicroProfiler](https://create.roblox.com/docs/en-us/performance-optimization/microprofiler), [Scene Analysis](https://create.roblox.com/docs/en-us/performance-optimization/scene-analysis), [Script Profiler](https://create.roblox.com/docs/en-us/studio/optimization/scriptprofiler), [Developer Console](https://create.roblox.com/docs/en-us/studio/developer-console), [streaming](https://create.roblox.com/docs/en-us/workspace/streaming). Profiling procedure lives in roblox-testing.

Static review finds candidates; profiling decides severity. A leak that grows by one table per player session matters on a server that runs for days with thousands of joins; the same pattern in a menu opened once does not. State the growth rate (per frame, per respawn, per join, per round) in every finding.

## Connection and thread leaks

| Pattern | How to spot it | Growth |
| --- | --- | --- |
| Connecting to a long-lived signal inside a per-player or per-character handler | `RunService.Heartbeat`, `RemoteEvent.OnServerEvent`, `Players.PlayerAdded`, `CollectionService` signals, or another player's events connected inside `CharacterAdded` / `PlayerAdded` without storing and disconnecting the connection | Per respawn or per join. Old closures keep running and hold references to destroyed characters. |
| Connections to the player or character not cleaned up | Handlers stored in module tables keyed by player, connections on `Humanoid` or character parts kept after `CharacterRemoving` | Per respawn. Do not assume the engine destroys old characters or the `Player` on leave; check `Workspace.PlayerCharacterDestroyBehavior` in the place and clean up explicitly. |
| Nested `ChildAdded` / `DescendantAdded` connections | A `DescendantAdded` handler that connects more handlers for each descendant without tracking them | Per instance spawned. |
| `while true do` loops per player or per object with no exit condition | Loops started in `PlayerAdded` or per NPC that never check whether the player left or the object was destroyed | Per join or per spawn; each loop runs forever. |
| Threads parked forever | `WaitForChild(name)` without a timeout for something that may never exist; `Event:Wait()` on a signal that never fires after an object is gone | Per call. Look for "Infinite yield possible" warnings in output. |
| `task.delay` / `task.spawn` per event without bound | Spawning a thread per hit, per touch, or per remote call with long delays | Per event; spikes under spam. |
| `MessagingService:SubscribeAsync` or `BindToRenderStep` repeated without `Disconnect` / `UnbindFromRenderStep` | Calls inside round or UI-open handlers | Per round or per open. |

Search:

```sh
rg -n 'CharacterAdded:Connect|PlayerAdded:Connect' .
rg -n ':Connect\(' . | rg -v 'local \w+ *= *.*:Connect|Disconnect|:Once\('
rg -n 'while true do|while wait\(|while task\.wait\(' .
rg -n 'WaitForChild\("[^"]+"\)' .
```

The second command is noisy by design; use it to find connections whose return values are dropped, then read the handler to decide whether the signal outlives the object.

## Table and instance leaks

- Module-level tables keyed by `Player`, character, `UserId`, or instance without removal on `PlayerRemoving`, `Destroying`, or `AncestryChanged`. Profile caches, cooldown tables, rate-limit buckets, and per-player UI state are the usual offenders.
- Instances unparented with `Parent = nil` or deprecated `Instance:Remove` and kept in a table, instead of `Destroy`.
- Cloned effects, sounds, projectiles, and UI that are never destroyed. `Debris:AddItem` or explicit `Destroy` should cover each clone.
- Animation tracks loaded on every play (`Animator:LoadAnimation` inside an input or attack handler) instead of once per animator and reused.
- Caches without a size bound (memoized lookups keyed by arbitrary strings from clients).

## Per-frame and hot-path work

| Pattern | Cost |
| --- | --- |
| `GetDescendants`, `GetChildren` with filtering, `CollectionService:GetTagged`, `FindFirstChild` chains on large trees inside `Heartbeat`, `RenderStepped`, `PreRender`, `Stepped`, or tight loops | Linear scans every frame. Cache the set and maintain it with added/removed signals. |
| `Players:GetPlayers()` with nested distance checks for every NPC every frame | Quadratic in players times NPCs. Use spatial queries or lower update rates. |
| Pathfinding (`ComputeAsync`) every frame or every step | Expensive; recompute on `Path.Blocked`, on target movement past a threshold, or on a timer. |
| Raycasts or spatial queries with new `RaycastParams`/`OverlapParams` built each frame | Allocation churn; reuse params objects. |
| Tweens or UI rebuilds created every frame | Garbage and layout cost. Update existing objects. |
| String concatenation in loops, `table.insert(t, 1, x)` or `table.remove(t, 1)` on large arrays used as queues | Quadratic behavior at scale. |
| `Instance.new(class, parent)` then setting many properties | Extra change handling and replication work; set `Parent` last. |
| Legacy `wait()` polling loops | Throttled scheduling and wasted wakeups; replace with events or `task.wait` with a real interval. |
| `Touched` handlers with no debounce on frequently touching parts | Fires many times per contact; any work inside multiplies. |

## Network and replication load

- `RemoteEvent:FireAllClients` or `FireClient` every frame, or with large tables. Count payload size per second per player. High-frequency ephemeral data belongs on `UnreliableRemoteEvent` with compact payloads (1,000-byte cap per message; see roblox-networking).
- Server writing properties on many replicated parts every frame (moving platforms, spinning coins). Client-side animation driven by one replicated value or time is cheaper.
- Large replicated containers at join: big models in `ReplicatedStorage` or `ReplicatedFirst` that clients never use, and `StreamingEnabled` off on large maps. Studio's join size breakdown (roblox-testing) measures it.
- Attributes or `ValueBase` objects updated every frame on many instances.
- With `StreamingEnabled` on, client code that assumes distant parts exist (`workspace.Map.Far.Part` without `WaitForChild` or nil checks) is a correctness bug, not only performance.

## Physics load

- Many unanchored parts that never need simulation (decor, map pieces). Anchor them.
- Server-owned vehicles or projectiles that a single player controls, causing input lag and server physics cost; or `SetNetworkOwner` churn.
- Constraints fighting each other or legacy `BodyMover`s (see roblox-physics).

## Measuring before rating

- **MicroProfiler:** orange (worker) spikes point to scripts or physics; label suspect code with `debug.profilebegin`/`debug.profileend` to attribute time.
- **Script Profiler:** per-script CPU once the MicroProfiler shows script cost.
- **Developer Console Memory tab and Scene Analysis:** compare baseline, repeated action, and return-to-baseline snapshots. Unparented instances and Luau heap growth by script confirm leaks.
- **Over MCP in Studio:** `SceneAnalysisService` methods such as `GetUnparentedInstancesAsync` and `GetScriptMemoryAsync` are available to `execute_luau` in Studio (not live servers). Run the suspected leak action several times during a playtest (respawn with `character_navigation` and input tools, or loop the action in `execute_luau` on the `Server`), then compare.
- **Server heartbeat:** Developer Console server stats show steps per second; sustained drops below the cap indicate server-side cost.

Rate findings with measurements when you have them. A finding of the form "Luau heap for script X grows by N KB per respawn across 20 respawns" is actionable; "possible leak" is not. When you cannot measure, rate confidence as Possible or Likely and name the measurement that would confirm it.
