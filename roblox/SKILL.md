---
name: roblox
description: "Route Roblox Luau tasks to specialist skills. Use for multi-system architecture or broad Roblox requests spanning more than one domain."
last_reviewed: 2026-12-10
---

# roblox

**Official sources:** https://create.roblox.com/docs/reference/engine, https://create.roblox.com/docs/llms.txt, https://create.roblox.com/docs/reference/engine/llms.txt

Load the specialist `SKILL.md` matching the task. Each specialist owns its own `references/` index so you only pull in material relevant to the task.

## Specialist skills

<!-- catalog:specialists:start -->
- [roblox-core](../roblox-core/SKILL.md): Choose services, types, serialization, and script locations
- [roblox-networking](../roblox-networking/SKILL.md): Design remotes, validate client requests, and control replication
- [roblox-datastores](../roblox-datastores/SKILL.md): Save player data, handle concurrent writes, and recover versions
- [roblox-user-interfaces](../roblox-user-interfaces/SKILL.md): Build responsive GUIs, handle input, and add UI effects
- [roblox-animation](../roblox-animation/SKILL.md): Animate rigs, configure IK, tween properties, and time marker events
- [roblox-vfx](../roblox-vfx/SKILL.md): Build particles, flipbooks, beams, trails, and highlights
- [roblox-audio](../roblox-audio/SKILL.md): Build audio graphs, mix effects, and migrate legacy Sound code
- [roblox-gamepasses](../roblox-gamepasses/SKILL.md): Handle passes, products, subscriptions, transfers, and purchase policy
- [roblox-open-cloud](../roblox-open-cloud/SKILL.md): Automate Roblox resources through REST APIs or supported HttpService calls
- [roblox-teleport](../roblox-teleport/SKILL.md): Move players between places, coordinate matchmaking, and hand off data
- [roblox-rojo](../roblox-rojo/SKILL.md): Set up filesystem projects, sync with Studio, build, and export places
- [roblox-mcp](../roblox-mcp/SKILL.md): Connect agents to Studio, inspect instances, edit scripts, and playtest
- [roblox-physics](../roblox-physics/SKILL.md): Build mechanisms, choose constraints, and assign physics ownership
- [roblox-npcs](../roblox-npcs/SKILL.md): Navigate NPCs, handle blocked paths, and build patrol or chase behavior
- [roblox-testing](../roblox-testing/SKILL.md): Reproduce bugs, write tests, and profile performance
- [roblox-audit](../roblox-audit/SKILL.md): Audit places and repos for exploits, data loss, leaks, and bad APIs
<!-- catalog:specialists:end -->

## Shared platform invariants

- **Server authority:** decide shared gameplay, economy, and persistence on the server; clients handle input, prediction, and cosmetics.
- **Fallible cloud calls:** wrap DataStore, MemoryStore, Marketplace, ConfigService, Teleport, PolicyService, and HttpService calls in `pcall`, and reconcile uncertain writes before retrying.
- **Dedicated test places:** point Studio API access and test purchases only at a dedicated test experience, never at production data.

## Current vanilla Roblox Engine defaults

- **Input:** Input Action System (`InputContext`, `InputAction`, `InputBinding`) over `ContextActionService` ([roblox-core](../roblox-core/SKILL.md)).
- **Live config:** official server-only `ConfigService` (`GetConfigAsync`, `GetConfigForPlayerAsync`, `ConfigSnapshot`) instead of custom DataStore pollers ([roblox-core](../roblox-core/SKILL.md)).
- **Networking & Server Authority:** `UnreliableRemoteEvent` (≤1,000 bytes) for ephemeral high-frequency updates; `Workspace.AuthorityMode = Enum.AuthorityMode.Server` + `RunService:BindToSimulation` with rollback-safe Attributes for exploit-sensitive simulation ([roblox-networking](../roblox-networking/SKILL.md)).
- **UI:** `StyleSheet` + `StyleQuery` (`ViewportDisplaySize`, `PreferredTextSize`, `ReducedMotionEnabled`) and `ScreenGui.ScreenInsets` ([roblox-user-interfaces](../roblox-user-interfaces/SKILL.md)).
- **Physics & characters:** mechanical/mover constraints (not `BodyMover`s), `ControllerManager` for physics characters, and `WorldRoot` shapecasts ([roblox-physics](../roblox-physics/SKILL.md)).
- **Engine defaults:** `Workspace.SignalBehavior = Enum.SignalBehavior.Deferred` (set in Studio Properties), `TextChatService` (not legacy `Chat`), `Actor` + `task.desynchronize()` for Parallel Luau, and Luau `buffer` for compact binary payloads.

<!-- catalog:references:start -->
## Reference index

- [architecture-principles.md](references/architecture-principles.md): Choose authority boundaries, data flow, or project structure across systems.
- [cross-skill-integration.md](references/cross-skill-integration.md): Combine purchases with persistence, or animation with effects and UI.
<!-- catalog:references:end -->
