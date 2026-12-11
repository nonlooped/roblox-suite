<p align="center">
  <a href="https://roblox.nonlooped.xyz/">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset=".github/assets/readme-dark.png">
      <img src=".github/assets/readme-light.png" alt="Roblox Suite, checked against 77 official sources. A Luau script written by an AI agent, corrected in red pen: UserOwnsGamePassAsync becomes GetPassOwnershipAsync(...).Owned because a free trial gets the bonus for keeps; the client-sent price is struck for Shop[id].price; SetAsync becomes UpdateAsync because two servers save and the last write wins." width="100%">
    </picture>
  </a>
</p>

<p align="center">
  <strong>17 vanilla Roblox Engine skills that catch what AI coding agents get wrong:</strong><br>
  deprecated APIs, remotes that trust the client, and player saves that overwrite each other.
</p>

<p align="center">
  <a href="https://www.skills.sh/nonlooped/roblox-suite"><img src="https://shieldcn.dev/badge/dynamic/json.svg?url=https%3A%2F%2Froblox.nonlooped.xyz%2Fapi%2Fstats%2F&query=%24.installsLabel&label=installs&color=1A1714&logo=vercel&variant=branded" alt="Total skills.sh installs across all 17 skills"></a>
  <a href="https://roblox.nonlooped.xyz/skills/"><img src="https://shieldcn.dev/badge/Sources-77_official_docs-1A1714.svg?logo=ri:GoBook&variant=branded" alt="77 official docs"></a>
  <a href="https://create.roblox.com/docs/luau"><img src="https://shieldcn.dev/badge/Luau-Vanilla_Engine-1A1714.svg?logo=luau&variant=branded" alt="Vanilla Roblox Engine Luau"></a>
  <a href="LICENSE"><img src="https://shieldcn.dev/badge/License-MIT-1A1714.svg?logo=ri:GoLaw&variant=branded" alt="MIT License"></a>
</p>

<p align="center">
  <a href="https://roblox.nonlooped.xyz/skills/"><strong>Browse all 17 skills</strong></a>
  &nbsp;&middot;&nbsp;
  <a href="https://roblox.nonlooped.xyz/install/">Install guide</a>
  &nbsp;&middot;&nbsp;
  <a href="https://www.skills.sh/nonlooped/roblox-suite">skills.sh</a>
  &nbsp;&middot;&nbsp;
  <a href="https://github.com/nonlooped/roblox-suite/issues/new?template=inaccuracy.yml">Report an inaccuracy</a>
</p>

---

## Install in one command

Run this in your project folder (a Rojo repo, a Script Sync folder, or any directory with Luau files):

```sh
npx skills add nonlooped/roblox-suite
```

1. **Select your agent** when prompted. Requires Node.js.
2. **Restart your agent** so it loads the installed skill files.
3. **Ask normally.** Try *"Audit my shop remotes for client-trust exploits"* or *"Save player coins without overwriting concurrent writes"*.

Works with **Claude Code**, **Cursor**, **Codex**, **GitHub Copilot**, **Windsurf**, **Gemini CLI**, **Cline**, **OpenCode**, and any other client supported by the [skills CLI](https://github.com/vercel-labs/skills/blob/main/docs/commands.md). Targets vanilla Roblox Engine APIs; no Rojo or third-party framework required.

Want only one skill? Install it directly:

```sh
npx skills add nonlooped/roblox-suite --skill roblox-audit
```

<details>
<summary>Or let your agent install it for you</summary>

Paste this into any agent with shell access (swap in your agent's name, then restart it):

```text
Install Roblox Suite in this project by running: npx skills add nonlooped/roblox-suite -y --skill '*' -a <your-agent-name> (for example cursor or claude-code). Once it finishes, remind me to restart you.
```

</details>

## The Roblox bugs agents still ship

Model training data lags behind the Roblox Engine. Each skill strikes outdated patterns and replaces them with current vanilla APIs, cited directly to the official docs.

| What agents write | What ships with Roblox Suite | Why it matters | Skill |
| --- | --- | --- | --- |
| ~~`store:SetAsync(key, data)`~~ | `store:UpdateAsync(key, transform)` | Two servers saving at once overwrite each other and drop coins or items | [`roblox-datastores`](roblox-datastores/SKILL.md) |
| ~~`UserOwnsGamePassAsync(uid, id)`~~ | `GetPassOwnershipAsync(player, id).Owned` | Free trials pass the old check and unlock permanent bonuses | [`roblox-gamepasses`](roblox-gamepasses/SKILL.md) |
| ~~`OnServerEvent(player, itemId, price)`~~ | Look up `Shop[itemId].price` on the server | Exploiters can send `0`, negative numbers, or `NaN` | [`roblox-networking`](roblox-networking/SKILL.md) |
| ~~`ReserveServer` + `TeleportToPrivateServer`~~ | `TeleportOptions.ReservedServerId` + `TeleportAsync` | Both legacy reserved-server methods are deprecated | [`roblox-teleport`](roblox-teleport/SKILL.md) |
| ~~`Humanoid:LoadAnimation` + `task.wait(0.35)`~~ | `Animator:LoadAnimation` + `GetMarkerReachedSignal` | Deprecated loader and fragile hit timing | [`roblox-animation`](roblox-animation/SKILL.md) |
| ~~`BodyVelocity` / legacy `Sound`~~ | `LinearVelocity` / `AudioPlayer` + `Wire` | Replaced by mover constraints and the modular audio graph | [`roblox-physics`](roblox-physics/SKILL.md), [`roblox-audio`](roblox-audio/SKILL.md) |

### Game passes: free trials pass the old ownership check

`ServerScriptService/Passes.server.luau` ([`roblox-gamepasses`](roblox-gamepasses/SKILL.md))

```diff
  local function onJoin(player: Player)
      local ok, res = pcall(function()
-         return MPS:UserOwnsGamePassAsync(player.UserId, PASS_ID)
+         return MPS:GetPassOwnershipAsync(player, PASS_ID)
      end)
-     if ok and res then
+     if ok and res.Owned then
          grantFounderBonus(player) -- permanent
      end
  end
```

> `UserOwnsGamePassAsync` returns `true` during a free trial. Check `.Owned` before granting permanent perks. Source: [Passes (monetization)](https://create.roblox.com/docs/en-us/production/monetization/passes).

### Shop remotes: the client picks its own price

`ServerScriptService/Shop.server.luau` ([`roblox-networking`](roblox-networking/SKILL.md))

```diff
- local function onBuy(player, itemId, price)
+ local function onBuy(player, itemId)
+     local item = Shop[itemId]
+     if not item then return end
-     if coins[player] >= price then
-         coins[player] -= price
+     if coins[player] >= item.price then
+         coins[player] -= item.price
          giveItem(player, itemId)
      end
  end
  BuyRemote.OnServerEvent:Connect(onBuy)
```

> An exploiter can send `0`, a negative number, or `NaN`. Look up prices on the server and validate every argument. Source: [Security tactics](https://create.roblox.com/docs/scripting/security/security-tactics).

<details>
<summary>More red-pen corrections: DataStores, reserved servers, and animation</summary>

### Player saves: two servers, one key, last write wins

`ServerScriptService/PlayerData.server.luau` ([`roblox-datastores`](roblox-datastores/SKILL.md))

```diff
  local function addCoins(player, amount)
      local key = "player_" .. player.UserId
-     local data = store:GetAsync(key) or {}
-     data.coins = (data.coins or 0) + amount
-     store:SetAsync(key, data)
+     store:UpdateAsync(key, function(data)
+         data = data or { coins = 0 }
+         data.coins += amount
+         return data
+     end)
  end
```

> `SetAsync` overwrites whatever another server saved in between. `UpdateAsync` applies the transform to the latest stored value. Source: [Data stores best practices](https://create.roblox.com/docs/cloud-services/data-stores/best-practices).

### Reserved servers: deprecated matchmaking calls

`ServerScriptService/Matchmaking.server.luau` ([`roblox-teleport`](roblox-teleport/SKILL.md))

```diff
  local TS = game:GetService("TeleportService")
  local function startMatch(party)
-     local code = TS:ReserveServer(MATCH)
-     TS:TeleportToPrivateServer(MATCH, code, party)
+     local id = HttpService:GenerateGUID(false)
+     local opts = Instance.new("TeleportOptions")
+     opts.ReservedServerId = id
+     TS:TeleportAsync(MATCH, party, opts)
  end
```

> Both methods are deprecated. Pass a server-generated GUID in `ReservedServerId`: the first teleport creates the server, and later ones join it. Source: [TeleportOptions](https://create.roblox.com/docs/en-us/reference/engine/classes/TeleportOptions).

### Animation: deprecated loader and hardcoded hit delays

`StarterPlayerScripts/Sword.client.luau` ([`roblox-animation`](roblox-animation/SKILL.md))

```diff
  local hum = char:WaitForChild("Humanoid")
+ local animator = hum:WaitForChild("Animator")
- local track = hum:LoadAnimation(SWING)
+ local track = animator:LoadAnimation(SWING)
+ local hit = track:GetMarkerReachedSignal("Hit")
+ hit:Once(dealDamage)
  track:Play()
- task.wait(0.35) -- the blade lands about now
- dealDamage()
```

> `Humanoid:LoadAnimation` is deprecated. Load tracks on `Animator` and time hits with a keyframe marker, not `task.wait`. Source: [Animation](https://create.roblox.com/docs/animation).

</details>

## Ask normally. Only the right skills load.

Install the full suite once and describe what you are building as usual. The [`roblox`](roblox/SKILL.md) hub routes broad tasks to the matching specialists, and each skill loads detailed `references/*.md` files (60 across the suite) on demand using `read_when` cues so unrelated domains stay out of your context window.

```text
> "Save player coins and prevent item dupes on rejoin"

hub    roblox              reads the prompt, loads 2 of 17 skills
route  roblox-datastores   UpdateAsync, session locking, version recovery
route  roblox-networking   server validation for the coin remote
read   roblox-datastores/references/best-practices-and-gotchas.md
edit   ServerScriptService/PlayerData.server.luau
```

## All 17 skills

Browse interactive search, example prompts, and dated official sources at [roblox.nonlooped.xyz/skills](https://roblox.nonlooped.xyz/skills/).

| Area | Skill | What it covers |
| --- | --- | --- |
| **Core** | [`roblox`](roblox/SKILL.md) | Routing hub: server authority, architecture, and automatic specialist selection |
| | [`roblox-core`](roblox-core/SKILL.md) | Services, `RunContext`, Input Action System, `ConfigService`, and Luau types |
| | [`roblox-networking`](roblox-networking/SKILL.md) | Remote validation, rate limiting, `UnreliableRemoteEvent`, and Server Authority |
| **Gameplay** | [`roblox-physics`](roblox-physics/SKILL.md) | Assemblies, mechanical/mover constraints, `ControllerManager`, shapecasts, and ownership |
| | [`roblox-npcs`](roblox-npcs/SKILL.md) | `PathfindingService`, modifiers, links, and patrol or chase AI at scale |
| | [`roblox-teleport`](roblox-teleport/SKILL.md) | `TeleportAsync`, GUID reserved servers, retries, and DataStore handoffs |
| **Presentation** | [`roblox-user-interfaces`](roblox-user-interfaces/SKILL.md) | `StyleSheet`, `StyleQuery`, GUI containers, `SurfaceGui` input, and 2D effects |
| | [`roblox-animation`](roblox-animation/SKILL.md) | `Animator` tracks, keyframe markers, `IKControl`, and `TweenService` |
| | [`roblox-vfx`](roblox-vfx/SKILL.md) | Client-side bursts, flipbooks, beams, trails, `Highlight` caps, and mobile budgets |
| | [`roblox-audio`](roblox-audio/SKILL.md) | Modular audio graphs (`AudioPlayer`, `AudioEmitter`, `Wire`), effects, and legacy `Sound` migration |
| **Systems** | [`roblox-datastores`](roblox-datastores/SKILL.md) | `UpdateAsync`, uncached retries, `MemoryStoreService`, and hourly version recovery |
| | [`roblox-gamepasses`](roblox-gamepasses/SKILL.md) | Paid vs trial pass checks, idempotent `ProcessReceipt`, subscriptions, and `PolicyService` |
| | [`roblox-open-cloud`](roblox-open-cloud/SKILL.md) | REST APIs, API keys, OAuth 2.0, Secrets Store, and `HttpService:GetSecret` |
| **Quality** | [`roblox-testing`](roblox-testing/SKILL.md) | `TestService`, MicroProfiler, Script Profiler, Scene Analysis, and lag simulation |
| | [`roblox-audit`](roblox-audit/SKILL.md) | Structured security, dupe, data-loss, connection-leak, and deprecated-API audits |
| **Agent Workflows** | [`roblox-rojo`](roblox-rojo/SKILL.md) | Rojo 7 project files, live sync, `luau-lsp` sourcemaps, `build`, and `syncback` |
| | [`roblox-mcp`](roblox-mcp/SKILL.md) | Roblox Studio MCP setup, instance inspection, script edits, playtests, and Script Sync |

## Verified against official docs

- **77 official sources with check dates:** Every [skill page](https://roblox.nonlooped.xyz/skills/) cites the Roblox Creator Hub, Engine API Reference, or Rojo v7 docs used to review it. A weekly GitHub Actions monitor tracks `Roblox/creator-docs` for upstream changes and opens a review issue instead of auto-rewriting guidance.
- **5 reviewed `--!strict` Luau helper modules:** The high-risk domains ship starter modules ([`SafeDataStore.luau`](roblox-datastores/scripts/SafeDataStore.luau), [`RateLimiter.luau`](roblox-networking/scripts/RateLimiter.luau), [`PassPurchaseHelper.luau`](roblox-gamepasses/scripts/PassPurchaseHelper.luau), [`TeleportHelper.luau`](roblox-teleport/scripts/TeleportHelper.luau), [`OpenCloudRequest.luau`](roblox-open-cloud/scripts/OpenCloudRequest.luau)) checked in CI with `stylua`, `selene`, `rojo build`, `luau-lsp` against vendored Roblox engine types, and headless Lune behavioral tests. Adapt and test them in a dedicated test experience before production use.
- **Explicit caveats, not hype:** Skills keep agents off deprecated APIs and common failure modes, and `roblox-audit` flags high-risk bugs across Rojo repos or live Studio MCP places, but they do not replace reviewing and playtesting server code before publishing.

## Manage the installation

```sh
npx skills list
npx skills update
npx skills remove roblox-datastores   # remove one skill
npx skills remove --all               # remove all installed skills; follow the CLI prompts
```

Pass `--agent` to target a specific client or `--global` to install across all projects. See the [skills CLI docs](https://github.com/vercel-labs/skills/blob/main/docs/commands.md) for all flags.

If your agent misses the skills after installing, restart it first, then run `npx skills list` to confirm the target agent and scope. Run `npx skills update` before reporting stale guidance.

## Contribute

Found a stale API claim or an unsafe pattern? [Report an inaccuracy](https://github.com/nonlooped/roblox-suite/issues/new?template=inaccuracy.yml).

For pull requests, read [CONTRIBUTING.md](CONTRIBUTING.md) and [REVIEW_POLICY.md](REVIEW_POLICY.md).

MIT licensed. See [LICENSE](LICENSE). Not affiliated with Roblox Corporation.
