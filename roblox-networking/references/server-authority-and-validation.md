---
read_when: "Validate remote arguments, enforce cooldowns, or review client prediction"
last_reviewed: 2026-12-06
---

# Server authority and validation

> Engine Server Authority guidance (`Workspace.AuthorityMode = Enum.AuthorityMode.Server`) added December 2026 is experimental pending a second human review.

**Official sources:**
- https://create.roblox.com/docs/en-us/scripting/security/security-tactics
- https://create.roblox.com/docs/en-us/projects/server-authority
- https://create.roblox.com/docs/en-us/physics/network-ownership

## Server-as-source-of-truth workflow

For any action affecting shared state, economy, combat, or progression:

1. **Client** captures input, optionally predicts visuals locally, and sends intent via Remote.
2. **Server** checks rate limits, player state (alive, not stunned), cooldowns, prerequisites (currency, items, ownership), spatial validity (distance, line-of-sight), and argument sanitization (see [remote-and-bindable-patterns.md](remote-and-bindable-patterns.md#argument-sanitization)).
3. **Server** mutates authoritative state (server tables / DataStores) and replicates the outcome.

```lua
--!strict
-- Select `actionName` on the server per-Remote; never trust a client-chosen key directly.
local limiter = RateLimiter.default

local function handleAction(player: Player, actionName: string, payload: unknown)
    local allowed = limiter:canPerform(player, actionName)
    if not allowed then
        return
    end
    local validator = Validators[actionName]
    if not validator or not validator(player, payload) then
        return
    end
    Effects[actionName](player, payload)
end
```

## Engine Server Authority (`Workspace.AuthorityMode`)

Roblox provides an engine-level **Server Authority** model for competitive physics and movement (shooters, racing, combat) where the server simulates game state and clients only send inputs, eliminating client-owned position/fly/speed exploits.

### Required `Workspace` settings

Setting `Workspace.AuthorityMode = Enum.AuthorityMode.Server` automatically enables the five required companion settings:
1. `Workspace.NextGenerationReplication` (enabled)
2. `Workspace.PlayerScriptsUseInputActionSystem` (enabled)
3. `Workspace.SignalBehavior = Enum.SignalBehavior.Deferred`
4. `Workspace.UseFixedSimulation` (enabled)
5. `Workspace.StreamingEnabled` (enabled)

### Prediction, rollback, and animation rules

- Clients predict frames ahead of the last server state to hide latency. When authoritative server state differs (a misprediction), the client rewinds and resimulates.
- Bind synchronized simulation logic with `RunService:BindToSimulation()`, which restricts writes to synchronized simulation state. Trigger visual effects and sounds separately in `RunService.RenderStepped` (or `PreRender`) by reading the simulation result.
- Because rollback can replace predicted animation tracks, **do not cache `AnimationTrack` references across frames** under Server Authority; look up the live track each frame with `Animator:GetTrackByAnimationId()`.
- `VRService.AvatarGestures` is unsupported under Server Authority (it relies on client network ownership). Set `VRService.AvatarGestures = false` and, if needed, stream relative head/hand CFrames via `UnreliableRemoteEvent` at 20–30 Hz with server finiteness/reach validation and `IKControl`.

## Network ownership (standard mode)

When not using Engine Server Authority:
- Anchored parts are always owned by the server; `SetNetworkOwner` cannot reassign them.
- Unanchored parts default to automatic ownership based on character proximity and client capacity.
- `BasePart:SetNetworkOwner(player)` transfers ownership of the **entire connected assembly** to `player`; `BasePart:SetNetworkOwner(nil)` locks ownership to the server; `BasePart:SetNetworkOwnershipAuto()` restores automatic assignment.
- Never trust `Touched` events or velocities from client-owned parts for authoritative damage, scoring, or triggers—re-verify geometry and state on the server.

## Acceptable client prediction

- Cosmetic animations, local camera/UI feedback, and short-term movement prediction with server correction.
- Never predict economy changes, item unlocks, damage application, or quest completion as authoritative.

See [exploits-and-defenses.md](exploits-and-defenses.md) for exploit classes and enforcement actions.
