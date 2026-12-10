---
read_when: "Map a Rojo repository or live Studio place before auditing it"
last_reviewed: 2026-12-10
---

# Inventory and scoping

Sources: [Rojo 7 docs](https://rojo.space/docs/v7/), [Studio MCP](https://create.roblox.com/docs/en-us/studio/mcp), [script locations](https://create.roblox.com/docs/en-us/scripting/locations), [client-server model](https://create.roblox.com/docs/projects/client-server).

An audit is only as good as its inventory. Before looking for bugs, establish which code runs where, which code a client can trigger, and which code you cannot see.

## Scope questions to settle first

- **Target:** a filesystem repo, a live Studio place over MCP, or both. If both, decide which is authoritative; a Rojo repo often omits scripts that live only in Studio (`StarterGui` UI scripts, tools in `ServerStorage`, inserted models).
- **Environment:** production place, test place, or local file. Dynamic checks (playtests, `execute_luau`) belong only in a test place whose Studio API access points at test data.
- **Mode:** report-only (default) or report-and-fix. Fixing changes the audit's evidence; finish the report first.
- **Out of scope:** third-party packages, generated code, and vendored modules may be excluded by the owner. Still note any vanilla Engine call inside them that sits on a monetization or persistence path, because the bug ships regardless of who wrote it.

## Filesystem (Rojo) inventory

1. Find project files: `*.project.json` and `*.project.jsonc`. Read the tree to learn which directory maps to which service. A directory mapped under `ReplicatedStorage`, `ReplicatedFirst`, `StarterPlayer`, `StarterGui`, or `Workspace` replicates to clients.
2. Classify each script by context using Rojo's file mapping (see roblox-rojo):
   - `*.server.luau` / `.lua`: server `Script` (`RunContext.Legacy` by default, `Server` when `emitLegacyScripts: false`).
   - `*.client.luau` / `.lua`: `LocalScript` (or `Script` with `RunContext.Client`).
   - other `*.luau` / `.lua`: `ModuleScript`; context comes from who requires it and where it lives.
   - `init*.luau` replaces its folder; `*.meta.json` can change class or properties.
3. List opaque inputs: `.rbxm`, `.rbxmx`, `.rbxl`, `.rbxlx`, `.model.json`. Binary `.rbxm`/`.rbxl` files can contain scripts that text search will not find. Either inspect them in Studio (build with `rojo build` and open, then use MCP), convert to XML, or report them as unaudited. `.rbxmx`/`.rbxlx` are XML; their script `Source` is searchable but escaped.
4. Note tooling: `rokit.toml`/`aftman.toml`, `selene.toml`, `.luaurc`, `wally.toml`/`pesde.toml`. Packages from managers are third-party; mark them as such rather than assuming their behavior.
5. If `luau-lsp` is available, generate a sourcemap and run analysis early; its unknown-member errors feed the API pass ([deprecated-and-hallucinated-apis.md](deprecated-and-hallucinated-apis.md)).

Useful first searches (ripgrep syntax; adapt the path):

```sh
rg -n --glob '*.{lua,luau}' 'OnServerEvent|OnServerInvoke|OnClientInvoke|InvokeClient' src
rg -n --glob '*.{lua,luau}' 'ProcessReceipt|BindReceiptHandler|Prompt\w*Purchase' src
rg -n --glob '*.{lua,luau}' 'GetDataStore|GetOrderedDataStore|UpdateAsync|SetAsync|IncrementAsync|BindToClose' src
rg -n --glob '*.{lua,luau}' 'TeleportAsync|TeleportService|GetJoinData|GetLocalPlayerTeleportData' src
rg -n --glob '*.{lua,luau}' 'require\(\s*\d|loadstring|getfenv|setfenv|InsertService' src
```

## Live Studio (MCP) inventory

Follow roblox-mcp for setup. Call `list_roblox_studios`, confirm the place by name and place ID with the user, and pass that `studio_id` on every call.

Read-only tools cover most of an audit:

| Need | Tool | Limits to plan around |
| --- | --- | --- |
| Find scripts and remotes by class or location | `search_game_tree` | Filter by path, class, keyword, and depth; walk each service separately rather than asking for the whole tree at once. |
| Find code patterns | `script_grep` | Returns up to 50 matches. Narrow by pattern or run several specific searches; a full page of results means you have not seen everything. Check the tool schema for regex support before relying on regex syntax. |
| Find scripts by name | `script_search` | Fuzzy name match, up to 10 results. Names are not trustworthy (a backdoor can be named anything). |
| Read code | `script_read` | Read whole scripts on security, purchase, and save paths; grep hits alone are not evidence. |
| Check properties | `inspect_instance` | `RunContext`, `Disabled`/`Enabled`, attributes, and children of suspicious containers. |
| Logs | `get_console_output` | Errors and warnings from a playtest. |

`execute_luau` in the `Edit` data model can enumerate instances faster than tree walks (for example, every `Script`, `LocalScript`, `ModuleScript`, `RemoteEvent`, `RemoteFunction`, and `UnreliableRemoteEvent` with its full name). Keep inventory snippets read-only: no writes, no `HttpService`, no DataStore or MemoryStore calls, no `Destroy`. It runs with the signed-in Studio session's privileges.

## Build the trust-boundary map

Every place a client can cause server code to run is an entry point. List them with file and line (or DataModel path):

- `RemoteEvent.OnServerEvent`, `UnreliableRemoteEvent.OnServerEvent`, `RemoteFunction.OnServerInvoke`.
- Server-side handlers for client-influenced physics: `BasePart.Touched`/`TouchEnded`, `ProximityPrompt.Triggered`, `ClickDetector.MouseClick`, `DragDetector` events, seats, and tools.
- Chat commands (`TextChatCommand.Triggered`) and any server code reading player-set text.
- Server reads of client-writable state: character position and velocity (the client simulates its own character), parts the client network-owns, and attributes or values the client created.
- Data the client chose before reaching the server: teleport data, `Player:GetJoinData()` launch data, purchase prompt arguments relayed through remotes.

Then list the server sinks that matter: currency and inventory mutation, DataStore writes, `ProcessReceipt`, teleports, bans and kicks, admin actions, and `HttpService` calls. A finding usually is a path from an entry point to a sink without a check in between.

## Script context traps

- A `Script` with `RunContext.Legacy` runs only in server locations (`Workspace`, `ServerScriptService`); in `ReplicatedStorage` it does not run at all. A `Script` with `RunContext.Server` or `Client` runs in more locations, including `ReplicatedStorage` and models in `Workspace`, so check each script's `RunContext` before deciding it is dead code. The [script locations](https://create.roblox.com/docs/en-us/scripting/locations) page has the full matrix.
- A `ModuleScript` in `ReplicatedStorage` is readable by every client even if only server code requires it. Secrets, drop tables, and admin lists there are disclosed.
- A `LocalScript` runs only under a player's `PlayerScripts`, `PlayerGui`, `Backpack`, character, or `ReplicatedFirst`. Client "anti-cheat" in these locations can be deleted by the client.
- Duplicate entry points are common: two scripts both assigning `MarketplaceService.ProcessReceipt`, two `PlayerRemoving` save handlers, or two autosave loops. Search for every assignment and connection, not the first one.

## Output of this step

A short inventory section at the top of the report: target and environment, script counts by context, remotes and other entry points, opaque or excluded inputs, and anything you could not inspect. Later findings reference it.
