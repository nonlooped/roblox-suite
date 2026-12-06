---
read_when: "Choose a service or load services and modules"
last_reviewed: 2026-12-06
---

# Services catalog and usage patterns

**Official source:** https://create.roblox.com/docs/en-us/scripting/services

Acquire every service once at module top level and name the variable after the service:

```lua
--!strict
local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local RunService = game:GetService("RunService")
```

Use `game:GetService("Name")` for known services and `game:FindService("Name")` for optional services. Never call `GetService` inside a hot loop or scan `game:GetChildren()` to discover services.

## Services by domain

- **Hierarchy / containers:** `Workspace`, `Lighting`, `ReplicatedStorage`, `ReplicatedFirst`, `ServerScriptService`, `ServerStorage`, `StarterGui`, `StarterPlayer`, `StarterPack`, `Players`, `Teams`, `SoundService`.
- **Runtime & frame loop:**
  - `RunService`: `PreSimulation` (before physics, both sides), `Heartbeat` (after physics, both sides), `PreRender` (client-only, before render), `BindToRenderStep`, `BindToSimulation` (Server Authority), `IsServer()`, `IsClient()`, `IsStudio()`.
  - `CollectionService` (replicated instance tags), `TweenService`, `ContentProvider` (`PreloadAsync`), `Debris`, `TextChatService` (modern chat; replaces legacy `Chat`).
- **Input & UI:** Input Action System (`InputContext` / `InputAction` / `InputBinding` — modern default for cross-platform actions), `UserInputService`, `ContextActionService`, `GuiService`, `ProximityPromptService`, `VRService`.
- **Cloud & persistence (server-only):** `DataStoreService`, `MemoryStoreService`, `MessagingService`, `HttpService` (outbound HTTPS + `JSONEncode`/`JSONDecode` + `GenerateGUID` + `GetSecret`).
- **Monetization, policy & travel:** `MarketplaceService`, `PolicyService`, `LocalizationService`, `BadgeService`, `GroupService`, `TeleportService`, `AnalyticsService`.
- **Gameplay & AI:** `PathfindingService`, `TextService` (filtering), `LogService` (`GetLogger()`, Team Test `GetLogHistoryAsync`), `TestService` (playtest tests).
