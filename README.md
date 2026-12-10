# Roblox Suite

Verified vanilla Roblox Engine skills for AI coding agents. 17 skills cover Luau core, client-server networking, DataStores, monetization, teleports, Open Cloud, gameplay, presentation, Studio workflows, and full codebase audits (`roblox-audit`). Every skill links to the official Roblox Creator Hub docs used to review it.

[![installs](https://shieldcn.dev/skills/installs/nonlooped/roblox-suite/roblox.svg?variant=branded)](https://www.skills.sh/nonlooped/roblox-suite)
[![Luau](https://shieldcn.dev/badge/Luau-Official-00A2FF.svg?logo=luau&variant=branded)](https://create.roblox.com/docs/luau)
[![Docs](https://shieldcn.dev/badge/Docs-Engine_Reference-10B981.svg?logo=ri:GoBook&variant=branded)](https://create.roblox.com/docs/reference/engine)
[![License](https://shieldcn.dev/badge/License-MIT-6366F1.svg?logo=ri:GoLaw&variant=branded)](LICENSE)

Browse the [skill catalog](https://roblox.nonlooped.xyz/skills/) for coverage, examples, and official sources with verification dates.

## Install

Run this in your project and follow the installer prompts:

```sh
npx skills add nonlooped/roblox-suite
```

Start with [`roblox/SKILL.md`](roblox/SKILL.md) for broad tasks; it routes automatically to the matching specialist skills. To install a single skill:

```sh
npx skills add nonlooped/roblox-suite --skill roblox-audit
```

## What the skills provide

AI coding agents often emit deprecated Roblox APIs (`ReserveServer`, `Humanoid:LoadAnimation`, `BodyVelocity`), miss free-trial pass ownership rules (`UserOwnsGamePassAsync` vs `GetPassOwnershipAsync(...).Owned`), trust client-sent remote arguments, or overwrite concurrent player saves with `SetAsync`. Roblox Suite provides current vanilla Roblox Engine alternatives, their constraints, and the official docs for checking them.

- **17 verified skills:** 1 hub (`roblox`), 15 specialist domains, and `roblox-audit` for security, monetization, persistence, teleport, leak, and API audits across Rojo repos or live Studio MCP places.
- **Tested critical `.luau` modules:** the 5 high-risk helper examples (`SafeDataStore`, `RateLimiter`, `PassPurchaseHelper`, `TeleportHelper`, `OpenCloudRequest`) are strictly typed, analyzed with `luau-lsp` against vendored engine definitions, and covered by headless Lune behavioral tests in CI. Adapt and test them in a dedicated test experience before production use.
- **Tracked against Creator Docs:** each [skill page](https://roblox.nonlooped.xyz/skills/) lists its official sources and check dates, backed by weekly upstream drift monitoring.

## Manage the installation

```sh
npx skills list
npx skills update
npx skills remove roblox-datastores   # remove one skill
npx skills remove --all               # remove all installed skills; follow the CLI confirmation prompts
```

Use `--agent` to target an agent and `--global` for a global installation. See the [CLI options](https://github.com/vercel-labs/skills/blob/main/docs/commands.md) for supported targets.

If your agent cannot find the skills, run `npx skills list` and check the installation scope and agent target. Restart the agent to reload its skill files. Run `npx skills update` before reporting stale guidance.

## Skill files

Each skill has a concise `SKILL.md` entry point, a `references/` directory loaded on demand, and optional tested `scripts/*.luau` examples on critical domains. Reference links describe when to read each file so agents load only what the current task needs.

## Contribute

Found a stale or unsafe claim? [Report an inaccuracy](https://github.com/nonlooped/roblox-suite/issues/new?template=inaccuracy.yml). For changes, read [CONTRIBUTING.md](CONTRIBUTING.md) and [REVIEW_POLICY.md](REVIEW_POLICY.md).

MIT licensed. See [LICENSE](LICENSE).
