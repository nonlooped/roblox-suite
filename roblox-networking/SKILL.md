---
name: roblox-networking
description: "Design or review Roblox client-server communication. Use for remotes, UnreliableRemoteEvent, buffer payloads, bindables, server authority, network ownership, validation, rate limiting, and exploit defenses."
last_reviewed: 2026-12-06
---

# roblox-networking

> Engine Server Authority (`Workspace.AuthorityMode = Enum.AuthorityMode.Server`) and Device Trust guidance added December 2026 is experimental pending a second human review.

**Official sources:**
- https://create.roblox.com/docs/en-us/projects/client-server
- https://create.roblox.com/docs/en-us/scripting/security/security-tactics
- https://create.roblox.com/docs/en-us/projects/server-authority
- https://create.roblox.com/docs/en-us/reference/engine/classes/RemoteEvent
- https://create.roblox.com/docs/en-us/reference/engine/classes/UnreliableRemoteEvent

Assume the client is hostile. Clients send **intent**; the server validates, decides the **outcome**, and replicates results.

## Choose a communication primitive

| Primitive | Direction / scope | Guarantees | Use when |
| --- | --- | --- | --- |
| `RemoteEvent` | Client ↔ Server | Ordered, reliable, non-yielding | Gameplay actions, purchases, state updates where loss is unacceptable |
| `UnreliableRemoteEvent` | Client ↔ Server | Unordered, unreliable, non-yielding, **1000-byte payload cap** | High-frequency volatile updates (aim direction, VR pose, cosmetic VFX triggers) where newer data supersedes older data |
| `RemoteFunction` | Client ↔ Server | Ordered, reliable, **yields caller** | Infrequent client → server queries needing an immediate reply |
| `BindableEvent` / `BindableFunction` | Same side only | Synchronous/in-process | Decoupling server-to-server or client-to-client modules |

- Both `RemoteEvent` and `UnreliableRemoteEvent` enforce ~500 client → server fires/second per client, shared across all remotes of the same type.
- **Avoid `RemoteFunction:InvokeClient`.** It yields the server until the client returns; a hostile or stalled client can hang server threads indefinitely. Prefer `RemoteEvent` notifications from server to client.
- Pack high-frequency numeric payloads into Luau **`buffer`** values instead of string-keyed dictionaries; `UnreliableRemoteEvent` compresses buffers and drops any payload over 1000 bytes.

Read [remote-and-bindable-patterns.md](references/remote-and-bindable-patterns.md) for payload design, `buffer` packing, and argument sanitization.

## Server authority and validation

- **Standard validation:** Re-check every client argument on the server: type, finite bounds (reject `NaN`, `inf`, `-inf`), `Instance` class and ancestry, cooldowns, range/line-of-sight, and resource cost. Keep authoritative state in server tables or DataStores—treat `leaderstats` and client-visible Attributes as display only.
- **Engine Server Authority:** For competitive physics/movement (shooters, racing, combat), `Workspace.AuthorityMode = Enum.AuthorityMode.Server` runs authoritative simulation on the server with client prediction, rollback, and resimulation. Enabling it also requires `NextGenerationReplication`, `PlayerScriptsUseInputActionSystem`, `SignalBehavior = Deferred`, `UseFixedSimulation`, and `StreamingEnabled`. Use `RunService:BindToSimulation()` for synchronized logic and disable `VRService.AvatarGestures`.
- **Network ownership (standard mode):** `BasePart:SetNetworkOwner(player | nil)` assigns ownership for the entire connected assembly (`nil` = server). `BasePart:SetNetworkOwnershipAuto()` restores automatic proximity/capacity assignment. Anchored parts are always server-owned.

Read [server-authority-and-validation.md](references/server-authority-and-validation.md) for validation structure, engine Server Authority, and prediction rules.

## Security boundaries and cross-skill rules

- **Confidentiality:** Keep secrets, drop tables, and unrevealed geometry in `ServerStorage` / `ServerScriptService` or behind streaming. `CanQuery = false` and collision groups are **not** confidentiality controls—they only affect spatial queries and physics collisions.
- **Script Capabilities (experimental):** Enable `Workspace.SandboxedInstanceMode = Enum.SandboxedInstanceMode.Experimental`, then set `Sandboxed = true` and `SecurityCapabilities` on scripts or containers to restrict untrusted code.
- **Device Trust (optional):** The [Device Trust API](https://create.roblox.com/docs/en-us/scripting/security/device-trust) provides a join-time trust signal for gating sensitive features (such as trading), but never replaces server validation.
- **Monetization and persistence:** Prompt purchases on the client; verify passes on the server (`GetPassOwnershipAsync(...).Owned` for permanent awards, `UserOwnsGamePassAsync` for active access), fulfill developer products only in `ProcessReceipt`, check subscriptions server-side via `GetUserSubscriptionStatusAsync`, and write DataStores only from server scripts. See [roblox-gamepasses](../roblox-gamepasses/SKILL.md) and [roblox-datastores](../roblox-datastores/SKILL.md).

Read [exploits-and-defenses.md](references/exploits-and-defenses.md) for exploit classes, rate-limiting posture, and `Players:BanAsync`.

## Placement rules

- Authoritative logic, economy, combat resolution, DataStores → `ServerScriptService` (`RunContext.Server`).
- UI, input, cosmetic prediction, local VFX → client scripts (`StarterPlayerScripts`, `StarterGui`, or `RunContext.Client`).
- Shared pure utilities, constants, Remote definitions → `ReplicatedStorage` (guard shared entry points with `RunService:IsServer()` / `IsClient()`).

## Scripts

- `scripts/RateLimiter.lua`: reviewed per-player/per-action limiter with minimum interval, token bucket, bounded action keys, and denial reasons. Call `destroy()` on custom instances to disconnect cleanup; `RateLimiter.default` is the shared singleton.

<!-- catalog:references:start -->
## Reference index

- [exploits-and-defenses.md](references/exploits-and-defenses.md): Review movement exploits, remote abuse, asset backdoors, or data exposure.
- [remote-and-bindable-patterns.md](references/remote-and-bindable-patterns.md): Choose events versus functions or define communication payloads.
- [server-authority-and-validation.md](references/server-authority-and-validation.md): Validate remote arguments, enforce cooldowns, or review client prediction.
<!-- catalog:references:end -->
