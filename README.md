# Roblox Suite

Official-docs-grounded Roblox Luau skills for AI coding agents. Covers API selection, server authority, DataStores, monetization, physics, animation, UI, Open Cloud, Rojo, and Studio MCP.

[![installs](https://shieldcn.dev/skills/installs/nonlooped/roblox-suite/roblox.svg?variant=branded)](https://www.skills.sh/nonlooped/roblox-suite/roblox)
[![Luau](https://shieldcn.dev/badge/Luau-Official-00A2FF.svg?logo=luau&variant=branded)](https://create.roblox.com/docs/luau)
[![Docs](https://shieldcn.dev/badge/Docs-Engine_Reference-10B981.svg?logo=ri:GoBook&variant=branded)](https://create.roblox.com/docs/reference/engine)
[![License](https://shieldcn.dev/badge/License-MIT-6366F1.svg?logo=ri:GoLaw&variant=branded)](LICENSE)

```sh
npx skills add nonlooped/roblox-suite
```

Browse the interactive [skill catalog](https://roblox.nonlooped.xyz/skills/) for coverage, examples, and official sources with verification dates.

## Why default agents break Roblox code

Out-of-the-box LLMs are trained heavily on pre-2024 Roblox tutorials and DevForum snippets. Left unguided, they routinely emit deprecated engine APIs, client-trusted economy remotes, and read-modify-write `DataStore` races that compile cleanly in Studio and fail under live concurrency.

Roblox Suite packages 16 modular skills across 6 domains—backed by cited official documentation, weekly Creator Docs drift monitoring, and a strict Luau validation pipeline—so agents load only the constraints relevant to the task instead of guessing from stale training data.

### Concurrent DataStore writes (`roblox-datastores`)

**Without Roblox Suite** — read-modify-write race overwrites concurrent updates across servers, omits `pcall`, and provides no recovery path when a write errors:

```luau
local coins = store:GetAsync(key) or 0
store:SetAsync(key, coins + delta)
```

**With Roblox Suite** — pure, non-yielding `UpdateAsync` transform with idempotency tracking, RTBF `userIds`, preserved metadata, and uncached reconciliation when an invoked write returns an error:

```luau
--!strict
local DataStoreService = game:GetService("DataStoreService")
local store = DataStoreService:GetDataStore("PlayerProfiles")

local function grantCoins(userId: number, grantId: string, delta: number): "committed" | "unknown"
    local key = `profile/{userId}`
    local ok, err = pcall(function()
        -- Pure, non-yielding transform; Roblox may re-run it under contention
        store:UpdateAsync(key, function(current: any, keyInfo: DataStoreKeyInfo?)
            local profile = if type(current) == "table" then table.clone(current) else { coins = 0, grants = {} }
            local grants = if type(profile.grants) == "table" then table.clone(profile.grants) else {}
            if grants[grantId] then
                return nil -- already applied; cancel write
            end
            grants[grantId] = true
            profile.grants = grants
            profile.coins = (profile.coins or 0) + delta
            local metadata = if keyInfo then keyInfo:GetMetadata() else nil
            return profile, { userId }, metadata
        end)
    end)
    if ok then
        return "committed"
    end

    warn(`UpdateAsync error for {key}: {err}`)
    -- An errored write may still have committed; reconcile with an uncached read
    local opts = Instance.new("DataStoreGetOptions")
    opts.UseCache = false
    local readOk, fresh = pcall(function()
        return store:GetAsync(key, opts)
    end)
    if readOk and type(fresh) == "table" and type(fresh.grants) == "table" and fresh.grants[grantId] then
        return "committed"
    end
    return "unknown"
end
```

### Server-authoritative remotes (`roblox-networking`)

**Without Roblox Suite** — trusts client-supplied price, skips runtime type validation, mutates `leaderstats` as truth, and omits rate limiting:

```luau
BuyItem.OnServerEvent:Connect(function(player, itemName, price)
    player.leaderstats.Coins.Value -= price
    giveItem(player, itemName)
end)
```

**With Roblox Suite** — client sends intent only (`itemId`); server enforces per-player rate limits, runtime type checks, authoritative catalog lookup, and server-owned state keyed by `player.UserId`:

```luau
--!strict
local Players = game:GetService("Players")
local CATALOG: { [string]: number } = { iron_sword = 250, health_potion = 40 }
local lastRequest: { [number]: number } = {}

Players.PlayerRemoving:Connect(function(player: Player)
    lastRequest[player.UserId] = nil
end)

BuyItem.OnServerEvent:Connect(function(player: Player, itemId: unknown)
    local now = os.clock()
    if lastRequest[player.UserId] and now - lastRequest[player.UserId] < 0.5 then
        return
    end
    lastRequest[player.UserId] = now

    if type(itemId) ~= "string" then
        return
    end
    local price = CATALOG[itemId]
    if price == nil then
        return
    end

    if deductServerCoins(player.UserId, price) then
        grantServerItem(player.UserId, itemId)
    end
end)
```

### Legacy defaults replaced across the engine

| Common agent output | Current Roblox API | Skill |
| --- | --- | --- |
| `Humanoid:LoadAnimation()` / polling `TimePosition` | `Animator:LoadAnimation()` + `GetMarkerReachedSignal` | [`roblox-animation`](roblox-animation/SKILL.md) |
| `BodyVelocity`, `BodyPosition`, `BodyGyro` | `LinearVelocity`, `AlignPosition`, `AlignOrientation` | [`roblox-physics`](roblox-physics/SKILL.md) |
| `Teleport()`, `ReserveServerAsync()` | `TeleportService:TeleportAsync()` + `TeleportOptions.ReservedServerId` | [`roblox-teleport`](roblox-teleport/SKILL.md) |
| `wait()`, `spawn()`, `delay()` | `task.wait()`, `task.spawn()`, `task.delay()` | [`roblox-core`](roblox-core/SKILL.md) |
| Legacy `Sound` for new audio mixes | Modular audio graph (`AudioPlayer`, `AudioEmitter`, `Wire`) | [`roblox-audio`](roblox-audio/SKILL.md) |
| Hardcoded Open Cloud API keys in scripts | Secrets Store + `HttpService:GetSecret()` | [`roblox-open-cloud`](roblox-open-cloud/SKILL.md) |

## Quick start

Run the installer in your project directory and follow the prompts:

```sh
npx skills add nonlooped/roblox-suite
```

Works with **Claude Code**, **Cursor**, **Codex**, **GitHub Copilot**, **Windsurf**, **Gemini CLI**, **Antigravity**, **Cline**, **OpenCode**, and any other target supported by the [skills CLI](https://github.com/vercel-labs/skills/blob/main/docs/commands.md).

Install a single specialist, target one agent, or install globally:

```sh
npx skills add nonlooped/roblox-suite --skill roblox-datastores
npx skills add nonlooped/roblox-suite --agent claude-code
npx skills add nonlooped/roblox-suite --global
```

### How skill routing works

Each skill has a concise `SKILL.md` entry point, topic-specific files under `references/` with `read_when` routing cues, and optional `scripts/` examples. Start broad or multi-system tasks with [`roblox/SKILL.md`](roblox/SKILL.md): it routes to the matching specialist, and the specialist loads only the reference files needed for the task at hand.

## Pairs with Rojo and Roblox Studio MCP

Roblox Suite provides Luau and engine guidance; it does not replace your sync tool or Studio bridge. It is designed to sit alongside them:

- **[Rojo 7](https://rojo.space/docs/v7/) (`roblox-rojo`)** handles filesystem-to-Studio live sync, `default.project.json` mappings, `rojo build`, `rojo sourcemap`, and `rojo syncback`.
- **[Roblox Studio MCP](https://create.roblox.com/docs/studio/mcp) (`roblox-mcp`)** connects your agent to a live Studio session over `stdio` to inspect the DataModel, edit scripts and instances, run `execute_luau`, capture the viewport, and playtest.
- **Roblox Suite** guides the agent on which APIs, authority boundaries, and project conventions to use while driving Rojo, Script Sync, and Studio MCP.

## Skill catalog

All 16 skills are defined in [`catalog.json`](catalog.json) and grouped into 6 domains. Risk tiers determine review requirements and CI freshness limits under [`REVIEW_POLICY.md`](REVIEW_POLICY.md).

| Domain | Skill | Focus | Risk |
| --- | --- | --- | --- |
| **Core** | [`roblox`](roblox/SKILL.md) | Hub: architecture decisions and specialist routing | lower |
| | [`roblox-core`](roblox-core/SKILL.md) | Services, Luau types, serialization, and `RunContext` | medium |
| | [`roblox-networking`](roblox-networking/SKILL.md) | Remotes, server authority, validation, and rate limiting | critical |
| **Gameplay** | [`roblox-physics`](roblox-physics/SKILL.md) | Assemblies, mechanical/mover constraints, network ownership | medium |
| | [`roblox-npcs`](roblox-npcs/SKILL.md) | `PathfindingService`, modifiers, links, patrol and chase AI | medium |
| | [`roblox-teleport`](roblox-teleport/SKILL.md) | `TeleportAsync`, reserved/VIP servers, DataStore handoff | critical |
| **Presentation** | [`roblox-user-interfaces`](roblox-user-interfaces/SKILL.md) | GUI containers, responsive layouts, input, 2D UI particles | lower |
| | [`roblox-animation`](roblox-animation/SKILL.md) | `Animator`, `IKControl`, `TweenService`, marker events | lower |
| | [`roblox-vfx`](roblox-vfx/SKILL.md) | `ParticleEmitter`, flipbooks, `Beam`, `Trail`, LOD caps | lower |
| | [`roblox-audio`](roblox-audio/SKILL.md) | Modular audio graph, effects, legacy `Sound` migration | lower |
| **Systems** | [`roblox-datastores`](roblox-datastores/SKILL.md) | `UpdateAsync`, uncertain writes, versioning, quotas | critical |
| | [`roblox-gamepasses`](roblox-gamepasses/SKILL.md) | Passes, `ProcessReceipt`, subscriptions, monetization policy | critical |
| | [`roblox-open-cloud`](roblox-open-cloud/SKILL.md) | REST APIs, OAuth2/API keys, Secrets Store, rate-limit retries | critical |
| **Quality** | [`roblox-testing`](roblox-testing/SKILL.md) | Developer Console, MicroProfiler, TestEZ, regression triage | medium |
| **Agent Workflows** | [`roblox-rojo`](roblox-rojo/SKILL.md) | Rojo 7 projects, live sync, builds, sourcemaps, syncback | medium |
| | [`roblox-mcp`](roblox-mcp/SKILL.md) | Official Studio MCP setup, tools, Script Sync, playtesting | medium |

## Verification, freshness, and limits

### Official docs tracking and CI

- **Primary sources with verification dates:** Every skill cites official Roblox Creator Docs, the Engine API Reference, or Rojo documentation, and every `SKILL.md` and reference file records `last_reviewed`. Editorial edits do not reset verification dates.
- **Weekly Creator Docs drift monitor:** [`.github/workflows/source-monitor.yml`](.github/workflows/source-monitor.yml) checks [`Roblox/creator-docs`](https://github.com/Roblox/creator-docs) every Monday for commits in covered engine, cloud, scripting, UI, physics, monetization, and Studio paths and opens a `source-drift` review issue. Guidance is never auto-rewritten without human review.
- **Enforced freshness windows:** Per [`REVIEW_POLICY.md`](REVIEW_POLICY.md), CI fails if the oldest guidance-file verification exceeds **120 days for critical skills** or **180 days for medium/lower skills**. Critical behavior and policy changes require a second human reviewer before release.
- **Static analysis and catalog checks:** [`.github/workflows/validate.yml`](.github/workflows/validate.yml) validates `catalog.json`, frontmatter, hub routing, Astro site routes, Markdown links, and spelling, and runs pinned Rokit tools (`stylua`, `selene`, `rojo build`, `rojo sourcemap`, and `luau-lsp analyze` in Roblox mode) across every Luau example and Studio regression fixture ([`tests/README.md`](tests/README.md)).

### Paired evaluation

The [first paired evaluation](evals/reports/2026-07-16-codex-gpt-5.6-sol.md) ran 10 Roblox tasks on identical Codex subagents (`gpt-5.6-sol`, medium effort) with and without Roblox Suite context:

| Arm | Machine-check score |
| --- | ---: |
| Prompt only | 6/10 (60%) |
| Roblox Suite context | 10/10 (100%) |
| Delta | **+4 tasks / +40 percentage points** |

The baseline missed server identity handling (`UserId`), explicit ambiguous-write states (`committed`/`rejected`), canonical reserved-server winner selection (emitting a `GetAsync` -> `SetAsync` race), and Open Cloud `x-ratelimit-reset` / last-response handling. Raw outputs and check scripts are committed under [`evals/`](evals/README.md).

**Evaluation caveats:** That report covers one model, one run, and a regex-based first gate. Passing a pattern check does not prove Luau type correctness, runtime behavior, or policy compliance. Critical server systems still require human review and controlled Roblox integration tests.

### Script maturity and honest limits

Files under each skill's `scripts/` directory are **self-contained examples**, not a versioned production library. Every example declares its maturity in both its header and [`catalog.json`](catalog.json):

- `experimental` — not behaviorally covered; adapt and test before use.
- `reviewed` — design reviewed with focused regression fixtures ([`SafeDataStore.lua`](roblox-datastores/scripts/SafeDataStore.lua), [`RateLimiter.lua`](roblox-networking/scripts/RateLimiter.lua), [`OpenCloudRequest.lua`](roblox-open-cloud/scripts/OpenCloudRequest.lua)); live Roblox integration still required.
- `tested` — automated behavior and relevant Roblox integration are visible and repeatable.

Skills reduce deprecated API usage and common authority mistakes, but they do not make agent output safe on their own. Always review and playtest generated code in a dedicated test experience, especially for DataStores, remotes, teleports, and purchases.

## Manage and troubleshoot

```sh
npx skills list
npx skills update
npx skills remove roblox-datastores   # remove one skill
npx skills remove --all               # remove all installed skills
```

If your agent does not pick up the skills, run `npx skills list` to verify the install scope (`--global` vs project) and `--agent` target, then restart the agent so it reloads skill files. Run `npx skills update` before reporting stale guidance.

## Contributing

- **Found a stale, unsafe, or contradictory claim?** [Report an inaccuracy](https://github.com/nonlooped/roblox-suite/issues/new?template=inaccuracy.yml).
- **Found a security issue** that could expose credentials or enable exploits? Use the private advisory flow in [SECURITY.md](SECURITY.md) instead of opening a public issue.
- **Want to improve a skill, add evaluations, or help verify critical changes?** Read [CONTRIBUTING.md](CONTRIBUTING.md), [REVIEW_POLICY.md](REVIEW_POLICY.md), and [ROADMAP.md](ROADMAP.md).

MIT licensed. See [LICENSE](LICENSE). Not affiliated with Roblox Corporation.
