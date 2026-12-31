---
read_when: "Combine files on disk with Studio MCP edits and playtests"
last_reviewed: 2026-12-31
---

# Script Sync integration

Official guides:
- https://create.roblox.com/docs/en-us/scripting/sync
- https://create.roblox.com/docs/en-us/ai/coding-harness

## What Script Sync does

Script Sync lets you edit Luau scripts on your local disk with any text editor or AI agent, and syncs in both directions: changes on disk update Studio, and changes in Studio update the files. You can sync a service, a folder, or a single script. The coding-harness guide syncs:

- `ServerScriptService/`
- `ReplicatedStorage/`
- `StarterPlayerScripts/`

Files you create or edit in those mapped folders appear as scripts in the Explorer almost immediately.

## Enable Script Sync

The coding-harness guide describes Script Sync as a beta feature. If your Studio already shows **Script Sync** in the Explorer context menu, skip these steps.

1. In Studio: **File → Beta Features**.
2. Find **Script Sync**, enable it, and save.
3. Restart Studio when prompted.

## Connect each service to a disk folder

1. In the Explorer, right-click a service (for example, **ServerScriptService**).
2. Choose **Script Sync → Sync with Directory…**. (Some guides call this **Sync to**.)
3. Browse to your project folder.

Important:
- Select the top-level project folder, not the individual service folders inside it.
- If your folders are named exactly `ServerScriptService`, `ReplicatedStorage`, and `StarterPlayerScripts`, Script Sync matches them automatically.

## File naming conventions

Script Sync uses the file extension to decide which Roblox script class to create. Use the exact suffixes below:

| File | Created instance | RunContext |
| --- | --- | --- |
| `Name.server.luau` | `Script` | `Server` |
| `Name.client.luau` | `Script` | `Client` |
| `Name.local.luau` | `LocalScript` | - |
| `Name.legacy.luau` | `Script` | `Legacy` |
| `Name.plugin.luau` | `Script` | `Plugin` |
| `Name.luau` | `ModuleScript` | - |
| `init.server.luau`, `init.client.luau`, `init.local.luau`, `init.legacy.luau`, `init.plugin.luau`, `init.luau` | Same as above, using the parent folder's name | Same as above |
| Directory with no `.luau` file | `Folder` | - |

Common mistakes:
- `Test.shared.luau` does **not** create a `ModuleScript` named `Test`. It creates an instance literally named `Test.shared`. Use `Test.luau` for a `ModuleScript`.
- `Test.client.luau` creates a `Script` with `RunContext = Client`, **not** a `LocalScript`. Use `Test.local.luau` for a `LocalScript`.

## Typical project layout

The official starter project (`WaveSurvival.zip`) uses this structure:

```
WaveSurvival/
├── .gitignore
├── WaveSurvival.rbxlx          # excluded from Git by .gitignore
├── ServerScriptService/        # server logic
├── ReplicatedStorage/          # shared modules
└── StarterPlayerScripts/       # client scripts
```

Use `.gitkeep` files to preserve empty folders in Git until you add real scripts.

## Where MCP fits in

Script Sync handles scripts that map to disk. MCP handles everything else:

| Task | Use |
| --- | --- |
| Edit a `.luau` file in `ServerScriptService/` | Script Sync |
| Create a script inside `StarterGui` | MCP `multi_edit` |
| Inspect a `Part`'s properties | MCP `inspect_instance` |
| Insert a Creator Store model | MCP `search_asset` + `insert_asset` |
| Run a quick test snippet | MCP `execute_luau` |
| Start play mode and check output | MCP `start_stop_play` + `get_console_output` |
| Capture a screenshot | MCP `screen_capture` |

## End-to-end verification prompt

After both Script Sync and MCP are connected, ask your agent:

> Use the Roblox MCP connection to verify Script Sync is working properly. Create `ServerScriptService/Test.server.luau`, `ReplicatedStorage/Test.luau`, and `StarterPlayerScripts/Test.local.luau` that each print a distinct message, then run `game:GetService("InstanceFileSyncService"):GetStatus(instance)` on each to confirm sync status. Start play mode, capture the output, and then delete the test scripts.

This confirms:
- MCP can create and edit scripts.
- Script Sync maps the expected folders.
- `execute_luau` and `get_console_output` work.
- Play mode starts and stops cleanly.

## Script Sync warnings and limitations

- **Do not sync scripts that have attributes or tags.** Script Sync ignores both, so creating, deleting, or re-syncing those scripts can lose them.
- **Only scripts and folders sync.** `Script`, `LocalScript`, `ModuleScript`, and `Folder` are written; other instances in a synced folder are ignored and are not deleted when you remove synced items.
- **Read the conflict dialog.** When Studio and disk differ as a sync starts or resumes, the dialog lists what each choice adds, changes, or deletes. **Keep Studio** overwrites disk, and **Keep Disk** overwrites Studio. Back up or commit first.
- **Stop syncing before deleting a top-level synced item.** Deleting it on disk can cause an error in Studio.
- **Limits:** 10,000 scripts per top-level synced instance and 128 top-level synced instances. Names must be unique among siblings and valid file names.
- **Editing a synced script through MCP can cause conflicts.** If Script Sync is active for a service, prefer editing the source file on disk. MCP edits may be overwritten on the next sync.
- **Give each script one owner in Team Create.** The Explorer marks what a collaborator is syncing, but two people editing the same synced script can overwrite each other.
- **Use the Luau LSP** (for example, the `JohnnyMorganz.luau-lsp` VS Code extension) for diagnostics, autocomplete, and type-checking in the synced files.

## Best practices

- Keep place files (`.rbxl`, `.rbxlx`) out of Git; commit only source scripts and config.
- Use Script Sync for long-lived code; use MCP for ad-hoc Studio operations.
- When an agent edits a script via MCP, verify the change in the Explorer or with `script_read`.
- Run playtests frequently when iterating with an agent.

For team workflow choices, compare the official [file-based workflows](https://create.roblox.com/docs/en-us/projects/file-based-workflows). Script Sync keeps scripts and folders in Git, not models, parts, attributes, or tags; merging a Git branch does not update the shared place for teammates. Coordinate who syncs each script.
