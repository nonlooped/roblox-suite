---
read_when: "Map files to instances or diagnose changes that live sync cannot apply"
last_reviewed: 2026-12-06
---

# Sync details

**Official sources:**
- https://rojo.space/docs/v7/sync-details/
- https://rojo.space/docs/v7/properties/
- https://github.com/rojo-rbx/rbx-dom#property-type-coverage

## Default file rules

| Filesystem entry | Instance created |
| --- | --- |
| Directory | `Folder` (unless usurped by `init.*` or `default.project.json(c)`) |
| `*.server.luau` / `.lua` | `Script` (Legacy or `RunContext = Server` per `emitLegacyScripts`) |
| `*.client.luau` / `.lua` | `LocalScript` (or `Script` + `RunContext = Client` if `emitLegacyScripts: false`) |
| `*.plugin.luau` / `.lua` | `Script` (`RunContext = Plugin`) |
| other `*.luau` / `.lua` | `ModuleScript` |
| `*.project.json(c)` | Nested Rojo project |
| `*.model.json(c)` | Custom Instance tree |
| other `*.json(c)`, `*.toml`, `*.yml`/`.yaml` | `ModuleScript` returning parsed table (TOML `DateTime` becomes a string) |
| `*.csv` | `LocalizationTable` |
| `*.txt` | `StringValue` |
| `*.rbxm` / `*.rbxmx` | Binary/XML Roblox model |
| `*.meta.json(c)` | Adjacent metadata (`className` in `init.meta.json` only, `properties`, `ignoreUnknownInstances`) |

**Init usurpers:** `init.server.luau`, `init.client.luau`, `init.plugin.luau`, `init.luau`, and `init.csv` replace their parent folder with that instance (children of the folder become children of the instance). Use at most one init file per folder.

## Meta files and JSON models

Attach properties next to a script (`foo.meta.json` beside `foo.server.luau`) or override a folder's class via `init.meta.json`:

```json
{
  "className": "Tool",
  "properties": { "RequiresHandle": false },
  "ignoreUnknownInstances": true
}
```

Hand-written `.model.json` files define lightweight hierarchies (such as a `Remotes` folder):

```json
{
  "className": "Folder",
  "children": [
    { "name": "FireWeapon", "className": "RemoteEvent" },
    { "name": "PoseUpdate", "className": "UnreliableRemoteEvent" }
  ]
}
```

## Live-sync limits and caveats

- **Cannot reliably live-sync:** Terrain, CSG unions, `MeshPart.MeshId`, `HttpService.HttpEnabled`. Build a place file (`rojo build -o build.rbxlx`) and open it in Studio when modifying these.
- **Fallback replacement:** Replacing uneditable instances can break external references; keep complex Studio-authored geometry outside Rojo's live-sync scope in partially managed setups.
- **Line endings:** Rojo normalizes Luau source line endings to LF on sync.
- **Not Script Sync:** Roblox Studio's built-in Script Sync uses different suffixes (`.local.luau`, `.legacy.luau`, no `.project.json`). Do not mix both tools on the same folders.
