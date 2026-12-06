---
read_when: "Choose authority boundaries, data flow, or project structure across systems"
last_reviewed: 2026-12-06
---

# Roblox architecture principles

**Official sources:**
- https://create.roblox.com/docs/en-us/projects/client-server
- https://create.roblox.com/docs/en-us/scripting/security/security-tactics
- https://create.roblox.com/docs/en-us/ui/temporary-limits

## Server authority and boundaries

- Keep game state, economy, combat resolution, and DataStore writes on the server (`ServerScriptService`). Clients send intent; the server validates type, finiteness, range, cooldown, ancestry, and permissions before applying state.
- Treat `leaderstats` and replicated `Attributes` as **display only**—authoritative state lives in server tables/DataStores.
- For competitive physics/movement, evaluate Engine Server Authority (`Workspace.AuthorityMode = Enum.AuthorityMode.Server`; see [roblox-networking](../../roblox-networking/SKILL.md)).

## Persistence and monetization lifecycle

- Load player profiles on `PlayerAdded` with `pcall` (and `ProfileStore` or atomic same-key `UpdateAsync` session locking), autosave on jittered intervals, and flush on `PlayerRemoving` / `game:BindToClose`.
- Treat errored DataStore writes as `unknown` and reconcile with `GetAsync(..., { UseCache = false })` before retrying or compensating.
- Prompt purchases on the client; verify ownership (`GetPassOwnershipAsync(...).Owned`) or process receipts (`ProcessReceipt`, `BindReceiptHandler`) on the server. Never persist live pass/trial access in DataStores.

## Module layout and loading

- `ServerScriptService`: server-only authority; `ServerStorage`: server-only templates/secrets; `ReplicatedStorage`: shared `ModuleScript`s, Remotes, shared assets; `StarterPlayerScripts` / `StarterGui`: client controllers and UI; `ReplicatedFirst`: early loading screen.
- Preload critical assets (`Animation`, `Sound`, `Image`) via `ContentProvider:PreloadAsync`.
- Use `CollectionService` tags and `Attributes` for lightweight grouping instead of deep Instance hierarchies.

## Security and moderation hygiene

- Store API keys and external secrets in Roblox's **Secrets Store** and retrieve them server-side with `HttpService:GetSecret(...)`—never embed keys in scripts or source control.
- Filter all player-submitted text with `TextService:FilterStringAsync` before showing it to others. Route player conversations through `TextChatService`, and rate-limit non-chat text surfaces (signs, boards, pet names) server-side to at most 1 submission per 60 seconds to avoid game-wide temporary text limits.
- Audit third-party assets and use dedicated test experiences for Studio API access and monetization tests.
