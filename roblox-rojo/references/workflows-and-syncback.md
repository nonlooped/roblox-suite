---
read_when: "Port an existing place, export Studio changes, or build in CI"
last_reviewed: 2026-12-06
---

# Workflows and syncback

**Official sources:**
- https://create.roblox.com/docs/en-us/projects/file-based-workflows
- https://create.roblox.com/docs/en-us/projects/rojo/syncback
- https://create.roblox.com/docs/en-us/cloud/guides/usage-place-publishing
- https://rojo.space/docs/v7/getting-started/existing-game/

## Choosing a team workflow

1. **Studio-native + Script Sync:** The Roblox place is the source of truth; Script Sync mirrors scripts into Git. Simplest for small teams.
2. **Partially managed Rojo:** Git owns scripts/code; Studio/Team Create owns maps, terrain, and UI. Preferred default for most multi-person teams.
3. **Fully managed Rojo:** Git + CI builds the entire place (`.rbxl`/`.rbxlx`) hermetically. Best for multi-place universes or larger engineering teams.

Always set `servePlaceIds` / `blockedPlaceIds` so live sync cannot overwrite the wrong place.

## Exporting Studio changes with `rojo syncback` (7.7+)

`rojo syncback` is a **one-time snapshot import** from a saved `.rbxl`/`.rbxlx`/`.rbxm` file into a Rojo project—not continuous two-way sync.

> **Warning:** Syncback creates, rewrites, and deletes files on disk. Always run it on a clean Git branch and preview changes first with `--dry-run --list`.

```bash
rojo syncback syncback.project.json --input place.rbxl --dry-run --list
rojo syncback syncback.project.json --input place.rbxl
```

Syncback only walks instances at or under nodes defined in the project's `tree`. Keeping a dedicated `syncback.project.json` lets you scope imports (for example, one `Level` model) without exposing every service.

```json
{
  "name": "MyGame",
  "tree": {
    "$className": "DataModel",
    "Workspace": {
      "Level": { "$className": "Model", "$path": "src/Level" }
    }
  },
  "syncbackRules": {
    "ignoreTrees": ["ServerStorage/Secrets"],
    "ignorePaths": ["src/Level/Generated/**"],
    "ignoreProperties": {
      "Instance": ["SerializedOverrides", "ExplorerIconContent"]
    },
    "syncCurrentCamera": false,
    "syncUnscriptable": true,
    "ignoreReferents": false
  }
}
```

- `ignoreTrees`: Roblox paths to skip; `ignorePaths`: filesystem globs to skip (supports `!` negation).
- `syncCurrentCamera` (default `false`), `syncUnscriptable` (default `true`), `ignoreReferents` (default `false` — keeps refs like `Model.PrimaryPart`; ensure target instances live inside the synced tree).
- Alternatives for custom conversions: [Lune](https://github.com/lune-org/lune) scripts or [rbxlx-to-rojo](https://github.com/rojo-rbx/rbxlx-to-rojo).

## CI build and Open Cloud publishing

Typical pipeline (pin versions in `rokit.toml`):
1. `stylua --check`, `selene`, `rojo sourcemap --output sourcemap.json`, `luau-lsp analyze --platform roblox --sourcemap sourcemap.json`, and headless `lune` unit tests.
2. `rojo build -o build.rbxl` (for partially managed places, a Lune deploy script can download Dev, strip `PackageLink`s to freeze packages, and upload to Stable).
3. Publish via Open Cloud (`PATCH https://apis.roblox.com/assets/v1/assets/{placeId}` with `published: true` or `rojo upload --api_key ... --universe_id ... --asset_id ...`):
   - Requires **`universe:publish`** (and **`universe-places:write`** if also saving unpublished versions with `published: false`).
   - **Must be a user-owned API key**—group-owned keys cannot be granted `universe:publish`. Store keys and place IDs in CI secrets only.

## Common failure modes

| Symptom | Check |
| --- | --- |
| Plugin fails to connect | CLI and plugin both on 7.x; `rojo serve` running; port/firewall; `serveAllowedHosts` if non-local |
| Scripts get wrong class | `emitLegacyScripts` setting and file suffix (`.server`/`.client`/`.plugin`) |
| Properties missing after live sync | Live-sync limitation; rebuild with `rojo build` |
| Syncback produced no files | Target service/model missing from project `tree` or excluded by `ignoreTrees`/`ignorePaths` |
