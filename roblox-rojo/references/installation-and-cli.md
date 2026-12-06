---
read_when: "Install Rojo or choose CLI commands and flags"
last_reviewed: 2026-12-06
---

# Installation and CLI

**Official sources:**
- https://rojo.space/docs/v7/getting-started/installation/
- https://github.com/rojo-rbx/rojo/releases

Rojo consists of the **CLI** and the **Studio plugin** (keep both on major version 7). The optional VS Code extension (`evaera.vscode-rojo`) drives menu actions but does not install `rojo` onto your `PATH`.

## Install CLI and companion tools

**Rokit (recommended for teams):** Pin every tool in `rokit.toml` so CI and contributors run identical versions (verify latest tags on GitHub Releases before pinning):

```toml
[tools]
rojo = "rojo-rbx/rojo@7.7.1"
stylua = "JohnnyMorganz/StyLua@2.0.2"
selene = "Kampfkarren/selene@0.28.0"
luau-lsp = "JohnnyMorganz/luau-lsp@1.38.0"
lune = "lune-org/lune@0.8.9"
```

```bash
rokit install
rojo plugin install
```

Alternatives: prebuilt binaries from [GitHub Releases](https://github.com/rojo-rbx/rojo/releases), or `cargo install rojo --version ^7` (Rojo 7.7.x requires Rust 1.88+). Always re-run `rojo plugin install` after upgrading the CLI.

## CLI subcommands (Rojo 7.7+)

Global flags: `-v` / `--verbose` (repeatable), `--color auto|always|never`.

| Command | Key flags & notes |
| --- | --- |
| `rojo init [path]` | `--kind place\|model\|plugin` (default `place`), `--skip-git` |
| `rojo serve [project]` | `--address` (default `127.0.0.1`), `--port` (default `34872`), `--allowed-hosts`; uses WebSockets + MessagePack in 7.7+ and validates `Host`/`Origin` against DNS rebinding |
| `rojo build [project]` | `-o` / `--output <file>` (`.rbxl`, `.rbxlx`, `.rbxm`, `.rbxmx`) or `--plugin <relative.rbxm>`, `--watch` |
| `rojo sourcemap [project]` | `--output sourcemap.json`, `--include-non-scripts`, `--watch`, `--absolute` |
| `rojo syncback [project]` | `--input <place-or-model>` (required), `--dry-run`, `--list`, `-y` / `--non-interactive` |
| `rojo upload [project]` | `--asset_id` required; Open Cloud via `--api_key` + `--universe_id` (prefer over legacy `--cookie`) |
| `rojo plugin install\|uninstall` | Installs or removes the matching Studio plugin |
| `rojo fmt-project` / `rojo doc` | Format project JSON; open docs |

## Security notes

- Never commit `.ROBLOSECURITY` cookies or Open Cloud API keys.
- `rojo serve` binds loopback by default and gates `/api/open` to local clients; only pass `--allowed-hosts` / `serveAllowedHosts` when intentionally serving across a private network.
