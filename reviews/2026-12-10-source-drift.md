# Source drift and critical-skill review (2026-12-10)

Triaged [Issue #78](https://github.com/nonlooped/roblox-suite/issues/78) and re-verified all 5 critical skills (`roblox-networking`, `roblox-datastores`, `roblox-gamepasses`, `roblox-teleport`, `roblox-open-cloud`) plus all 10 overdue critical files against primary Creator Docs pinned at `Roblox/creator-docs@8e4567e7c7d1905eb160a7b44ccfbe2fc87526fa` (`2026-12-10T10:10:31Z`) and refreshed engine definitions `types/globalTypes.None.d.luau` (`2026-12-10`, SHA-256 `1582c62c...`).

Checked upstream commits `2f1abb9e08fd42cba37cb0d69f5b303cc1432ee1...8e4567e7c7d1905eb160a7b44ccfbe2fc87526fa` (`2f1abb9e` was covered in [2026-11-20-source-drift.md](2026-11-20-source-drift.md), and `AudioFDNReverb` removal from `5a1a9b40` shipped in `v1.15.1`).

## Upstream commit dispositions (Issue #78 + Dec 8-10 commits)

| Area | Commit(s) and disposition |
| --- | --- |
| Script capabilities (`RemoteFunction`) | `4a833514` (`content/en-us/scripting/capabilities.md`): documented `RemoteFunction:InvokeServer` / `InvokeClient` boundary-check rejection before callback execution in `roblox-networking/SKILL.md` and `roblox-networking/references/exploits-and-defenses.md`; clarified `Workspace.SandboxedInstanceMode` is Studio-only (`NotScriptable`). |
| Server Authority & networking | `8708297d` (`content/en-us/projects/server-authority/index.md`): added `Workspace.AuthorityMode = Enum.AuthorityMode.Server`, `RunService:BindToSimulation`, `Animator:GetTrackByAnimationId()`, and `VRService.AvatarGestures` Server Authority guidance + `UnreliableRemoteEvent` (1,000-byte cap) to `roblox-networking`. Fixed nonexistent `Workspace.SetNetworkOwnerAuto` claim in `references/server-authority-and-validation.md`. |
| Open Cloud API keys & HTTP | `e5077d66`, `016eec04` (`content/en-us/cloud/auth/api-keys.md`, `content/en-us/cloud-services/http-service.md`): added API key prefill-link format and Creator Third-Party App Policy restriction (use OAuth 2.0 for other users) in `roblox-open-cloud/SKILL.md` and `references/auth-and-keys.md`; documented the 30-second server-delay cap in `scripts/OpenCloudRequest.luau`. |
| Monetization (`MarketplaceService`) | `92a11392`, `764b704c`, `8708297d`, `8e4567e7`: confirmed free-trial `GetPassOwnershipAsync` vs `UserOwnsGamePassAsync`, `ProcessReceipt` idempotency, and `PolicyService` flags. Fixed client-side `GetUserSubscriptionStatusAsync` bug in `roblox-gamepasses/references/subscriptions.md` and copy-paste error in `references/creation-and-setup.md`. |
| Memory Stores & DataStores | `b7aed4d4`, `016eec04`, `764b704c`: added `MemoryStoreService` quotas and `HashMap` (multi-partition) vs `SortedMap`/`Queue` (single-partition) guidance to `roblox-datastores/SKILL.md`; tightened concurrency, ambiguous-write, and recovery guidance. |
| Studio MCP, Audio, Core, UI, Testing, Physics, Rojo | `5a1a9b40`, `47ec857d`, `92a11392`, `58e4f6c0`, `8e4567e7`: updated `roblox-mcp` (`list_place` / `open_place` / `close_place`, `studio_id` refresh after `close_place`, `screen_capture` playtest video, `save_place` Team Create notes, expanded security scope), fixed `roblox-audio` Engine API bugs (`DefaultListenerLocation`, `AudioPlayer.Asset`/`Volume`/`GetWaveformAsync`, `AudioEmitter:SetDistanceAttenuation`/`GetAudibilityFor`, `AudioAnalyzer.WindowSize`, `AudioTextToSpeech:LoadAsync`, valid `Enum.RollOffMode` values), fixed `roblox/SKILL.md` (`ConfigService`), updated `roblox-testing` (`TestService` first, optional `Jest-Lua`/`Lune`, `SceneAnalysisService`), and modernized `roblox-core`, `roblox-user-interfaces`, `roblox-physics`, `roblox-npcs`, `roblox-animation`, `roblox-vfx`, and `roblox-rojo`. |

## Verification

- Static Luau checks (`stylua --check`, `selene`, `rojo build`, `luau-lsp analyze`) and headless Lune suite (`lune run tests/lune/run`: 40/40 cases + 5/5 portable `RunRegressionTests.server.luau`) pass on all 5 critical `.luau` modules.
- Catalog sync (`generate-catalog-artifacts.mjs --check`), hub routing (`check-hub-refs.mjs`), and `site/` (`npm test`) pass.

## Limits

Live Roblox Studio playtests and published-experience integration tests (DataStore commit ambiguity, live Marketplace purchases/trials, Open Cloud HTTP endpoints, and cross-place teleports) were not run in this environment and remain required before production deployment.
