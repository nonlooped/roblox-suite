---
name: roblox-networking
description: "Design or audit Roblox client-server remotes, replication, network ownership, and Server Authority. Use when adding remotes, validating client input, limiting remote rates, or preventing client exploits."
last_reviewed: 2026-12-10
---

# roblox-networking

**Official sources:** https://create.roblox.com/docs/projects/client-server, https://create.roblox.com/docs/projects/server-authority, https://create.roblox.com/docs/scripting/security/security-tactics, https://create.roblox.com/docs/reference/engine/classes/UnreliableRemoteEvent

Treat the client as untrusted input and cosmetic prediction; decide shared gameplay, economy, and progression outcomes on the server.

## Choosing a communication primitive

| Primitive | Delivery | Use when | Constraint |
| --- | --- | --- | --- |
| `RemoteEvent` | Reliable, ordered (client↔server) | Gameplay intents, state updates, grants | Validate every argument and rate-limit per player |
| `UnreliableRemoteEvent` | Unreliable, unordered (client↔server) | Ephemeral high-frequency state (aim, pose, VFX hints) | 1,000-byte compressed cap; oversized payloads drop silently (Studio warns). Pack compact data in a Luau `buffer` if close to the cap; keep economy/hits on `RemoteEvent` |
| `RemoteFunction` | Request/response, yields (client↔server) | Rare client→server queries needing a fresh return value | Avoid `InvokeClient` from the server because a stalled client hangs the server thread indefinitely; if unavoidable, enforce a timeout |
| `BindableEvent` / `BindableFunction` | Same-side only | Decoupled server↔server or client↔client modules | Deep-copies non-Instance tables on fire |

## Server Authority (`BindToSimulation`)

For competitive movement, combat, or physics where client network ownership is too exploitable, enable Roblox's Server Authority in Studio Properties (`Workspace.AuthorityMode = Enum.AuthorityMode.Server`):

- Bind shared simulation logic via `RunService:BindToSimulation(callback, frequency?, priority?)` in a `ModuleScript` run on both server (authoritative) and client (predicted). It requires `Workspace.UseFixedSimulation` (Studio Properties) and defaults to `Enum.StepFrequency.Hz60`; use the callback's `deltaTime` rather than assuming a rate.
- Keep callbacks deterministic and free of non-idempotent side effects because client rollback re-executes them during resimulation; read results for VFX/audio in a separate render/frame listener (`RenderStepped`).
- Store rollback-safe gameplay state (health, ammo, cooldowns) in Instance Attributes rather than plain Luau tables; inside `BindToSimulation`, only properties with Simulation Access can be touched.
- Look up live animation tracks per frame with `Animator:GetTrackByAnimationId()` rather than caching `AnimationTrack` references across frames, since rollback can replace tracks.
- `VRService.AvatarGestures` is unsupported under Server Authority (it relies on client network ownership); disable it and send bounded head/hand `CFrame` updates over an `UnreliableRemoteEvent` validated on the server if VR tracking is required.

## Network ownership and validation

- Unanchored assemblies default to automatic ownership (based on character proximity and client capacity); anchored parts are always server-owned. `BasePart:SetNetworkOwner(player | nil)` assigns ownership for the entire connected assembly (`SetNetworkOwnershipAuto()` restores automatic assignment).
- On every server remote handler, validate argument types (`typeof`), reject `NaN`/`inf` (`x == x` and `math.abs(x) ~= math.huge`), check bounds/prerequisites/ancestry on client-passed Instances, and enforce per-player rate limits.
- Anything in `Workspace` or `ReplicatedStorage` is client-readable. `CanQuery` and collision groups filter queries and physics, not replication; keep secrets, drop tables, and hidden geometry in `ServerStorage` / `ServerScriptService`.
- Treat `leaderstats` and replicated Attributes/ValueBases as display mirrors; keep authoritative balances in server tables or DataStores.
- **Script Capabilities (experimental):** enable `Workspace.SandboxedInstanceMode = Enum.SandboxedInstanceMode.Experimental` in Studio Properties (not scriptable at runtime), then set `Sandboxed = true` and `Instance.Capabilities` on untrusted containers/scripts. Sandboxed scripts also fail boundary checks on `RemoteFunction:InvokeServer` / `InvokeClient` (rejected before the callback runs) when ancestor capabilities exceed their own.

## Scripts

- `scripts/RateLimiter.luau`: reviewed per-player/per-action limiter (hard minimum interval, token bucket, bounded action keys). Call `destroy()` on dedicated instances; `RateLimiter.default` is the shared singleton.

<!-- catalog:references:start -->
## Reference index

- [exploits-and-defenses.md](references/exploits-and-defenses.md): Review movement exploits, remote abuse, asset backdoors, or data exposure.
- [remote-and-bindable-patterns.md](references/remote-and-bindable-patterns.md): Choose events versus functions or define communication payloads.
- [server-authority-and-validation.md](references/server-authority-and-validation.md): Validate remote arguments, enforce cooldowns, or review client prediction.
<!-- catalog:references:end -->
