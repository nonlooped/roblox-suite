# Source drift and freshness review (2026-12-31)

Triaged [Issue #101](https://github.com/nonlooped/roblox-suite/issues/101) and re-verified the 25 references last reviewed on 2026-06-17 (past the 180-day limit), the two DataStore references last reviewed on 2026-08-18 (past the 120-day critical limit), and the four Rojo references due on 2027-01-05.

Pinned at `Roblox/creator-docs@589c6d4227f1c89145ba8735f279362ae51233cc` (2026-12-31, Studio 0.751.0.7511608). Checked the full diff from the previous pin, `8e4567e7c7d1905eb160a7b44ccfbe2fc87526fa`. Every `Enum`, `Class.Member`, `:Method()`, and service name in the published skills was also compared with the pinned engine reference by script.

## Upstream changes and dispositions

| Area | Commit(s) and disposition |
| --- | --- |
| Players | `922ac3d7`: `Player.Presence` added to `roblox-core` and hub architecture guidance. |
| Server Authority | `84ac14c1`, `f54a8213`: `BindToSimulation` and `BindToAnimation` now default to `Hz60` (was `Hz30`). Documented with the `UseFixedSimulation` requirement in `roblox-networking` and `roblox-animation`. |
| Serialization | `f54a8213`: `SerializationService:SerializeValue` / `DeserializeValue` added to `roblox-core` and `roblox-datastores`. |
| Remotes | `77814f23`: upstream samples now check argument types. `roblox-networking` already requires type, range, and NaN checks; no change. |
| Monetization | `f54a8213`: paid random item FAQ (percentages, changing odds, pity, shop refreshes, zero-value outcomes, rewarded ads) added to `roblox-gamepasses` and `roblox-audit`. `CommerceService` client-context note: not covered by the suite. |
| Open Cloud | `ee698cc6`: scheduled notifications, cancellation, and opt-in checks added to `roblox-open-cloud`. |
| DataStores | `b91e9fe8`: Extended Services base corrected to 500 MB upstream; the suite already said 500 MB. |
| Badges | `CheckUserBadgesAsync` is now deprecated; recorded in `roblox-core` and `roblox-audit`. |
| Studio | Concurrent Team Test sessions (`testing-modes.md`) and the audio debugging tools (`audio/objects.md`) added to `roblox-testing` and `roblox-audio`. |
| UI | Upstream retired its "UI Styling" best-practice entry after an agent eval found that it led to less creative UI. The `StyleSheet` APIs are unchanged and not deprecated, so `roblox-user-interfaces` keeps them. Revisit if more evidence appears. |
| Docs move | `ai/build` now covers the mobile Build product. The coding-harness guide moved to `ai/coding-harness`; links updated. |
| Not covered by the suite | Avatar rules, terrain voxel buffers, advertising, SLIM, `VirtualInput` touch input, `Lighting.AmbientOcclusionIntensity` removal, and moderation enum changes. |

## Errors corrected

- **Nonexistent APIs:** `Path.CalculationSecondsTimeout`, `Enum.PathWaypointAction.Climb`, `Enum.RaycastFilterType.Whitelist`, `AnimationClipProvider:LoadAnimationClipAsync`, `IKControl.P`, `SecretsService`, and `GuiService.SelectedObjectChanged`.
- **Wrong behavior:** `Workspace.PersistentLoaded` passes a `Player`, not a model. `Animator:LoadAnimation` creates a new track on every call. `ZIndexBehavior` defaults to `Sibling`. `RunContext` can be assigned at runtime. `require()` errors in a desynchronized phase. `AlignOrientation.LookAtPosition` needs `AlignType.PrimaryAxisLookAt`. Animating a rig in a `ViewportFrame` needs a `WorldModel`. `SceneAnalysisService` exists. Network-owner outline colors were wrong.
- **Broken examples:** the pathfinding `MoveTo` retry canceled its own thread, the animation sample disconnected `Ended` before it could fire and tested an empty string for falsiness, and the hover-platform sample left its constraints in two-attachment mode.
- **Unsupported claims removed:** an "Action" gravity preset, Studio menu paths for fill rate and overdraw, and reference cycles as a cause of Luau leaks.

## Tooling

- Rojo 7.8.1, StyLua 2.7.0, Selene 0.33.0, Lune 0.11.2, and luau-lsp 1.71.0. Refreshed the vendored definitions.
- Rojo references were checked against the 7.7.1 to 7.8.1 releases, `src/cli/upload.rs`, and the 7.8.1 `--help` output. The rojo.space source has not changed since the 2026-07-09 review.
- luau-lsp 1.71.0 uses the new type solver by default. CI passes `--flag:LuauSolverV2=false`, so the analysis matches 1.70.1. Under the new solver, `RateLimiter`, `SafeDataStore`, `OpenCloudRequest`, and two specs report type errors; migration is pending.

## Verification

Static Luau checks, the headless Lune suite (40/40 cases and 5/5 portable specs), catalog and hub checks, and the site tests pass. No reviewed `.luau` script changed.

## Limits

`SKILL.md` files keep their 2026-12-10 dates because only the affected claims were re-checked. No live Studio playtest or published-experience test was run, so the corrected examples are checked against documentation and for syntax only.
