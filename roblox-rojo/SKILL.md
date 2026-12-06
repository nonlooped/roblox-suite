---
name: roblox-rojo
description: "Set up or troubleshoot Rojo 7 projects and external Roblox toolchains. Use for Rokit, Wally, Pesde, Lune, project files, live sync, builds, CI uploads, sourcemaps, and exporting places with syncback."
last_reviewed: 2026-12-06
---

# roblox-rojo

**Official sources:**
- https://rojo.space/docs/v7/
- https://github.com/rojo-rbx/rojo/releases
- https://create.roblox.com/docs/en-us/projects/file-based-workflows
- https://create.roblox.com/docs/en-us/projects/rojo/syncback

Rojo 7 maps a filesystem tree and `*.project.json(c)` manifest to Roblox `Instance`s for external editors, Git, linters, and CI. Current release line: **Rojo 7.7.x** (uses WebSockets + MessagePack for `rojo serve` and adds `rojo syncback`).

## Modern external toolchain

- **Toolchain manager:** [Rokit](https://github.com/rojo-rbx/rokit) (`rokit.toml`) pins `rojo`, `stylua`, `selene`, `luau-lsp`, `lune`, and `wally` per repository.
- **Package managers:** [Wally](https://wally.run/) (widely used Roblox registry) or [Pesde](https://pesde.dev/) (multi-target Luau package manager supporting Roblox + Lune).
- **Standalone runtime:** [Lune](https://github.com/lune-org/lune) for headless build, deploy, and unit-test scripts.
- **Workflow choice (official Creator Docs):** Pick **Studio-native + Script Sync** (place is source of truth; see [roblox-mcp](../roblox-mcp/SKILL.md)), **Partially managed Rojo** (Git owns code; Studio owns world/models), or **Fully managed Rojo** (Git + CI builds the whole place).

## Script file → Instance mapping

Both `.luau` (preferred) and `.lua` are supported:

| Pattern | `emitLegacyScripts: true` (default) | `emitLegacyScripts: false` |
| --- | --- | --- |
| `*.server.luau` | `Script` (Legacy RunContext) | `Script` (`RunContext = Server`) |
| `*.client.luau` | `LocalScript` | `Script` (`RunContext = Client`) |
| `*.plugin.luau` | `Script` (`RunContext = Plugin`) | `Script` (`RunContext = Plugin`) |
| other `*.luau` | `ModuleScript` | `ModuleScript` |

**Init usurpers** (`init.server.luau`, `init.client.luau`, `init.plugin.luau`, `init.luau`, `init.csv`) turn their parent directory into that instance. A directory containing `default.project.json(c)` acts as a nested project. Plain `.json(c)` / `.toml` / `.yaml` files become `ModuleScript`s returning tables; `.model.json(c)` / `.rbxm` / `.rbxmx` become models; `.meta.json(c)` attaches properties/class overrides.

Read [sync-details.md](references/sync-details.md) for all default middlewares, meta files, and live-sync property limits.

## Essential commands and constraints

```bash
rokit add rojo-rbx/rojo && rokit install
rojo plugin install                       # keep plugin major matched to CLI 7.x
rojo init my-game                         # --kind place | model | plugin
rojo serve                                # default 127.0.0.1:34872
rojo build -o build.rbxlx                 # or .rbxl / --plugin MyPlugin.rbxm
rojo sourcemap --output sourcemap.json    # feed into luau-lsp
rojo syncback . --input place.rbxl --dry-run --list
```

- **Direction:** Live sync is **filesystem → Studio**. Experimental plugin two-way sync is unreliable for source control—use **`rojo syncback`** (one-time snapshot import on a clean Git branch) to pull Studio edits back to disk.
- **Live-sync limits:** Terrain, CSG, `MeshPart.MeshId`, and `HttpService.HttpEnabled` often cannot live-sync; run `rojo build` and open the file instead.
- **Safety:** Guard against overwriting the wrong place with `servePlaceIds` / `blockedPlaceIds`. Keep `rojo serve` on loopback (7.7+ validates `Host`/`Origin`; use `serveAllowedHosts` only intentionally).
- **CI publishing:** Publishing via Open Cloud requires a **user-owned** API key with `universe:publish` (and `universe-places:write` for save-only); group-owned keys cannot be granted `universe:publish`. Never commit `.ROBLOSECURITY` cookies or API keys.

Read [installation-and-cli.md](references/installation-and-cli.md) for install methods and CLI flags, [project-format.md](references/project-format.md) for manifest fields and `syncRules`, and [workflows-and-syncback.md](references/workflows-and-syncback.md) for team workflows, `syncbackRules`, and CI deploys.

<!-- catalog:references:start -->
## Reference index

- [installation-and-cli.md](references/installation-and-cli.md): Install Rojo or choose CLI commands and flags.
- [project-format.md](references/project-format.md): Write project trees, properties, paths, or nested projects.
- [sync-details.md](references/sync-details.md): Map files to instances or diagnose changes that live sync cannot apply.
- [workflows-and-syncback.md](references/workflows-and-syncback.md): Port an existing place, export Studio changes, or build in CI.
<!-- catalog:references:end -->
