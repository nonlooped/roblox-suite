---
name: roblox
description: "Route Roblox Luau tasks to specialist skills. Use for architecture decisions, broad development requests, or work spanning several Roblox systems."
last_reviewed: 2026-12-06
---

# roblox

**Authoritative Engine API Reference:** https://create.roblox.com/docs/reference/engine
**Agent documentation indexes:** https://create.roblox.com/docs/llms.txt and https://create.roblox.com/docs/reference/engine/llms.txt

Use this hub to make cross-system architectural decisions and route to the specialist `SKILL.md` that owns the task. Each specialist owns its own `references/` index.

## Specialist skills

<!-- catalog:specialists:start -->
- [roblox-core](../roblox-core/SKILL.md): Choose services, Luau types, string require, serialization, and script locations
- [roblox-networking](../roblox-networking/SKILL.md): Design remotes, pack buffers, enforce server authority, and stop exploits
- [roblox-datastores](../roblox-datastores/SKILL.md): Save player data, handle concurrent writes, and recover versions
- [roblox-user-interfaces](../roblox-user-interfaces/SKILL.md): Build responsive GUIs, apply UI Styling, bind Input Actions, and add 2D effects
- [roblox-animation](../roblox-animation/SKILL.md): Animate rigs, layer procedural offsets, configure IK, and tween UI
- [roblox-vfx](../roblox-vfx/SKILL.md): Build particles, flipbooks, beams, trails, and highlights
- [roblox-audio](../roblox-audio/SKILL.md): Build audio graphs, mix effects, and migrate legacy Sound code
- [roblox-gamepasses](../roblox-gamepasses/SKILL.md): Handle passes, products, subscriptions, transfers, and purchase policy
- [roblox-open-cloud](../roblox-open-cloud/SKILL.md): Automate Roblox resources through REST APIs or supported HttpService calls
- [roblox-teleport](../roblox-teleport/SKILL.md): Move players between places, coordinate matchmaking, and hand off data
- [roblox-rojo](../roblox-rojo/SKILL.md): Set up Rojo 7 projects, Rokit/Wally/Lune toolchains, live sync, and syncback
- [roblox-mcp](../roblox-mcp/SKILL.md): Connect agents to Studio, inspect instances, edit scripts, and playtest
- [roblox-physics](../roblox-physics/SKILL.md): Build mechanisms, choose constraints, and assign physics ownership
- [roblox-npcs](../roblox-npcs/SKILL.md): Navigate NPCs, handle blocked paths, and build patrol or chase behavior
- [roblox-testing](../roblox-testing/SKILL.md): Write Jest-Lua/Lune/TestService tests, debug failures, and profile performance
<!-- catalog:specialists:end -->

## Shared architectural constraints

1. **Server authority first:** Validate or simulate gameplay, economy, and progression on the server; clients handle input, cosmetic prediction, and presentation.
2. **Cloud calls are fallible:** Wrap DataStore, Marketplace, Policy, Teleport, and HttpService calls in `pcall` and handle transient vs permanent failures explicitly.
3. **Use current engine & Luau APIs:** Prefer `task.*`, require-by-string (`./`, `@self/`), `Animator`, `IKControl`, mover/mechanical constraints, `UnreliableRemoteEvent` + `buffer`, `TeleportAsync`, `AudioPlayer` graph, Input Action System (`InputContext`/`InputAction`), UI Styling (`StyleSheet`/`StyleLink`), `TextChatService`, `Attributes` + `CollectionService`, `Enum.RaycastFilterType.Include`/`Exclude`, and `Jest-Lua` / `Lune` / `TestService`. Avoid deprecated `wait`/`spawn`/`delay`, `BodyMover`s, `Humanoid:LoadAnimation`, legacy `Teleport()`, `table.foreach`/`getn`, and archived `TestEZ`.
4. **Deferred signals & modern defaults:** Set `Workspace.SignalBehavior = Enum.SignalBehavior.Deferred`, `ScreenGui.ScreenInsets = CoreUISafeInsets`, and use `MemoryStoreService` for ephemeral cross-server state, `Actor` + `task.desynchronize()` for Parallel Luau, and `Workspace.AuthorityMode = Server` for competitive physics.
5. **Respect budgets and mobile fill rate:** DataStore pools scale with concurrent users and are shared with Open Cloud v2; overlapping transparent particles and UI dominate mobile GPU cost.
6. **Test safely:** Keep Studio API access restricted to dedicated test experiences, verify on low graphics quality, and report any checks requiring Studio or live-place verification.

## Workflow

1. Load the specialist skill matching the task (and [architecture-principles.md](references/architecture-principles.md) or [cross-skill-integration.md](references/cross-skill-integration.md) for multi-system designs).
2. Read only the specialist `references/` files matching the active subtask.
3. Adapt `scripts/` examples to the project while noting their maturity labels (`experimental`, `reviewed`, `tested`).
4. Before finishing, verify against official sources when uncertain and report which checks ran versus which still need Studio/published-place verification.

<!-- catalog:references:start -->
## Reference index

- [architecture-principles.md](references/architecture-principles.md): Choose authority boundaries, data flow, or project structure across systems.
- [cross-skill-integration.md](references/cross-skill-integration.md): Combine purchases with persistence, or animation with effects and UI.
<!-- catalog:references:end -->
