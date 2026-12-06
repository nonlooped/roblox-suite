---
read_when: "Write project trees, properties, paths, or nested projects"
last_reviewed: 2026-12-06
---

# Project format

**Official sources:**
- https://rojo.space/docs/v7/project-format/
- https://rojo.space/docs/v7/properties/

Rojo manifests end in `.project.json` or `.project.jsonc` (comments and trailing commas supported in Rojo 7.7+). Unknown top-level fields are rejected.

## Top-level fields

| Field | Required | Purpose |
| --- | --- | --- |
| `name` | Optional for `default.project.json(c)` | Root/display name (defaults to directory name for `default.project.json(c)`) |
| `tree` | **Yes** | Root instance description |
| `servePort` / `serveAddress` | No | Defaults for `rojo serve` (`34872`, `127.0.0.1`) |
| `servePlaceIds` / `blockedPlaceIds` | No | Allowlist / denylist of Studio PlaceIds for live sync |
| `placeId` / `gameId` | No | Applied in Studio on connect |
| `serveAllowedHosts` | No | Extra `Host`/`Origin` allowlist values (overridden by CLI `--allowed-hosts`) |
| `globIgnorePaths` | No | Ignored globs relative to project root (supports gitignore-style `!` negation) |
| `emitLegacyScripts` | No | Default `true` (`Script`/`LocalScript`); `false` emits `Script` with `RunContext` `Server`/`Client` |
| `syncRules` | No | Custom file → middleware rules (reset per nested project) |
| `syncbackRules` | No | Controls `rojo syncback` behavior (see [workflows-and-syncback.md](workflows-and-syncback.md)) |

## Instance description keys

- `$className`: optional when `$path` is present or the node name is a known service (or `Terrain` under `Workspace`).
- `$path`: filesystem path relative to the project file.
- `$properties`: property map (prefer **implicit** values; explicit Rojo 7 syntax uses `{ "Vector3": [2, 0.5, 6] }`, not Rojo 6's `{ "Type", "Value" }`).
- `$attributes`: Instance attributes map.
- `$ignoreUnknownInstances`: leave extra Studio children intact (defaults to `false` when `$path` is set, `true` otherwise).
- Any other key defines a child instance by name.

## Example place project

```json
{
  "name": "MyGame",
  "emitLegacyScripts": false,
  "globIgnorePaths": ["**/*.spec.luau"],
  "tree": {
    "$className": "DataModel",
    "ReplicatedStorage": {
      "$path": "src/ReplicatedStorage"
    },
    "ServerScriptService": {
      "$path": "src/ServerScriptService"
    },
    "StarterPlayer": {
      "StarterPlayerScripts": {
        "$path": "src/StarterPlayerScripts"
      }
    }
  }
}
```

## Custom `syncRules`

Override file-to-instance mapping per project (rules do **not** inherit into nested projects):

```json
{
  "syncRules": [
    { "pattern": "*.txt", "use": "text", "exclude": "*.ignore.txt" },
    { "pattern": "*.data.json", "use": "json", "suffix": ".data.json" }
  ]
}
```

Supported `use` values: `serverScript`, `clientScript`, `moduleScript`, `pluginScript`, `legacyServerScript`, `legacyClientScript`, `runContextServerScript`, `runContextClientScript`, `json`, `toml`, `csv`, `text`, `jsonModel`, `rbxm`, `rbxmx`, `project`, `ignore`.

## Nested projects

A directory containing `default.project.json(c)` is treated as a nested project (typically a model/package, not a full `DataModel`).
