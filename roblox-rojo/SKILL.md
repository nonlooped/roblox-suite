---
name: roblox-rojo
description: "Set up or troubleshoot Rojo 7 filesystem projects, live sync, builds, sourcemaps, and syncback. Use when working with default.project.json, rojo CLI commands, or external editor sync."
last_reviewed: 2026-12-10
---

# roblox-rojo

**Official sources:** https://rojo.space/docs/v7/, https://github.com/rojo-rbx/rojo/releases

Rojo 7 maps a filesystem tree (`*.project.json` / `*.project.jsonc`) to Roblox instances for external editors, Git, CI builds, and live sync. Pin toolchain versions (`rojo`, `stylua`, `selene`, `luau-lsp`) with Rokit (`rokit.toml`).

## Sync direction and boundaries

- **Live sync is filesystem -> Studio:** experimental two-way sync in the Studio plugin is incomplete, so do not treat it as source control. To export Studio changes back to disk, use **`rojo syncback`** (Rojo 7.7+) against a project tree declaring the target paths (`rojo syncback . --input place.rbxl --dry-run --list`).
- **Rojo vs Script Sync vs Studio MCP:** Rojo owns external builds, CI, and sourcemaps; Studio MCP ([roblox-mcp](../roblox-mcp/SKILL.md)) handles instance inspection, playtesting, and `execute_luau`.
- **Major version parity:** match the Rojo 7 Studio plugin to the Rojo 7 CLI (`rojo plugin install` after upgrading).

## File mapping and `emitLegacyScripts`

| File pattern | `emitLegacyScripts: true` (default) | `emitLegacyScripts: false` |
| --- | --- | --- |
| `*.server.luau` / `.lua` | `Script` (`RunContext.Legacy`) | `Script` (`RunContext.Server`) |
| `*.client.luau` / `.lua` | `LocalScript` | `Script` (`RunContext.Client`) |
| `*.plugin.luau` / `.lua` | `Script` (`RunContext.Plugin`) | `Script` (`RunContext.Plugin`) |
| other `*.luau` / `.lua` | `ModuleScript` | `ModuleScript` |

- **Init usurpers:** `init.luau`, `init.server.luau`, `init.client.luau`, `init.plugin.luau` replace their parent folder with a script (at most one per folder). A folder containing `default.project.json(c)` mounts as a nested project.
- **Data & model files:** `.json(c)`, `.toml`, `.yml`/`.yaml` become `ModuleScript`s returning tables; `.csv` → `LocalizationTable`; `.txt` → `StringValue`; `.rbxm`/`.rbxmx`/`.model.json(c)` → models; `*.meta.json(c)` sets adjacent properties or `ignoreUnknownInstances`.

## Live-sync limits, security, and CI

- **Live-sync gaps:** Studio plugin APIs cannot live-sync binary Terrain/CSG, `MeshPart.MeshId`, or `HttpService.HttpEnabled`. Run `rojo build -o build.rbxlx` and open the file when modifying those.
- **Bind safety:** `rojo serve` binds loopback (`127.0.0.1:34872`) and validates Host/Origin. Do not expose it on LAN without explicit `serveAllowedHosts` / `--allowed-hosts` and `servePlaceIds` / `blockedPlaceIds`.
- **Uploads & sourcemaps:** `rojo upload --asset-id <id> --api-key <key>` uses Open Cloud (preferred over `.ROBLOSECURITY` cookies; never commit credentials). From Rojo 7.8 the key must belong to a user and needs `universe:publish` for places, `universe-places:write` with `--skip-publish`, or `asset:write` for models; earlier versions needed `universe-places:write` and `--universe_id`. Generate `rojo sourcemap default.project.json --output sourcemap.json` for `luau-lsp` and gitignore `sourcemap.json`.
- **Optional external package managers:** only if a project already adopts Wally (`wally.toml`) or Pesde (`pesde.toml`), map `Packages/` under `ReplicatedStorage`, `ServerPackages/` under `ServerScriptService`, and keep `DevPackages/` out of production project files. Note that Wally's generated thunk modules hide exported Luau types from `luau-lsp` unless you run `wally-package-types --sourcemap sourcemap.json Packages/` after install.

<!-- catalog:references:start -->
## Reference index

- [installation-and-cli.md](references/installation-and-cli.md): Install Rojo or choose CLI commands and flags.
- [project-format.md](references/project-format.md): Write project trees, properties, paths, or nested projects.
- [sync-details.md](references/sync-details.md): Map files to instances or diagnose changes that live sync cannot apply.
- [workflows-and-syncback.md](references/workflows-and-syncback.md): Port an existing place, export Studio changes, or build in CI.
<!-- catalog:references:end -->
