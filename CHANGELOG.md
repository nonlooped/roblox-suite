# Changelog

## 2.2.0 - 2027-01-02

### Website

- Replaced the website with a new one-page site. It shows what five of the skills change in a game, with the code before and after, and how to install the suite.
- The old skill and install pages redirect: a skill's page goes to its folder on GitHub, and the others go to the home page.
- The site's content is generated from the catalog and skill folders with `npm run content`, and CI fails when it is out of date.

## 2.1.0 - 2026-12-31

### Guidance

- Re-verified 31 references against `Roblox/creator-docs@589c6d42` and Rojo 7.8.1, including every file past its freshness limit, and triaged Issue #101. Details are in `reviews/2026-12-31-source-drift.md`.
- Removed APIs that do not exist: `Path.CalculationSecondsTimeout`, `Enum.PathWaypointAction.Climb`, `Enum.RaycastFilterType.Whitelist`, `AnimationClipProvider:LoadAnimationClipAsync`, `IKControl.P`, `SecretsService`, and `GuiService.SelectedObjectChanged`. `roblox-audit` now flags most of them.
- Corrected engine behavior:
  - `Animator:LoadAnimation` creates a new track on every call, so cache the track or use `GetTrackByAnimationId`.
  - `Workspace.PersistentLoaded` passes a `Player`, not a model.
  - `ZIndexBehavior` defaults to `Sibling`, and `RunContext` can be assigned at runtime.
  - `require()` errors in a desynchronized phase.
  - Rigs inside a `ViewportFrame` need a `WorldModel` to animate.
  - `AlignOrientation.LookAtPosition` works only with `AlignType.PrimaryAxisLookAt`.
  - Network-owner outline colors now match Studio.
- Fixed examples: the pathfinding `MoveTo` retry no longer cancels its own thread, the animation sample cleans up on `Ended`, and the hover platform sets one-attachment mode.
- Added new platform features: `Player.Presence` for waiting until a player has loaded, `SerializationService:SerializeValue` for packing datatypes into a buffer, scheduled experience notifications, concurrent Team Tests, and Studio's audio debugging tools.
- `roblox-networking` and `roblox-animation`: `BindToSimulation` and `BindToAnimation` now default to 60 Hz (previously 30 Hz).
- `roblox-gamepasses` and `roblox-audit`: added the paid random item rules on odds display, pity systems, paid shop refreshes, zero-value outcomes, and rewarded ads.
- `roblox-rojo`: documented the Rojo 7.8 `rojo upload` changes. Open Cloud keys now need `universe:publish` to publish places, or `asset:write` for models, and `--universe-id` is no longer used.
- `roblox-mcp`: rewrote the Script Sync limits and conflict guidance, and repointed the coding-harness links after Roblox moved the page.

### Tooling

- Updated Rojo to 7.8.1, luau-lsp to 1.71.0, StyLua to 2.7.0, Selene to 0.33.0, and Lune to 0.11.2, and refreshed the vendored Roblox definitions.
- CI keeps luau-lsp on the old type solver with `--flag:LuauSolverV2=false`, because 1.71.0 changed the default and the example scripts are not migrated yet.

### Website (`roblox.nonlooped.xyz`)

- Updated the Archivo, Caveat, and Geist Mono font packages to 6.0.1. This release also ships the 2.0.4 site dependency updates, which had no GitHub release of their own.

## 2.0.4 - 2026-12-25

### Website (`roblox.nonlooped.xyz`)

- Updated `astro` to 7.5.3, `@astrojs/sitemap` to 3.7.8, and `@fontsource-variable/caveat` to 5.3.1. TypeScript stays on 6 because `astro check` does not support TypeScript 7.

## 2.0.3 - 2026-12-12

### Website (`roblox.nonlooped.xyz`)

- Dropped the "last checked" date from the header; the release number stays and still links to the changelog. The footer keeps the source count and last-updated date.

### Repository

- Gave `README.md` its own banner instead of the reused social preview: the Roblox Suite wordmark over a red-pen proof of agent-written Luau, in light and dark versions that follow the GitHub theme. It replaces the text title.
- The installs badge now counts every skill in the repo rather than only the `roblox` hub.

## 2.0.2 - 2026-12-12

### Website (`roblox.nonlooped.xyz`)

- Redrew the social preview image (`og.png`) in the new design: the corrected headline on a paper proof sheet over the dithered desk, with the editor's margin note and the install command. Counts that go stale (installs and stars) are no longer baked into the image.

### Repository

- Rewrote `README.md` as a landing page in the red-pen style: the proof-sheet banner, install up front with supported agents and a paste-in agent prompt, a strikethrough table and `diff` corrections of common Roblox bugs agents ship with their official sources, the routing transcript, all 17 skills by area, and how the guidance is verified.

## 2.0.1 - 2026-12-12

### Website (`roblox.nonlooped.xyz`)

- Gave the site an editor's red-pen identity on an ink-and-paper palette (warm cream and warm near-black, no accent hue). The home headline is itself a correction: `SetAsync` struck through, `UpdateAsync` written in by hand, and a margin note citing its source. Every corrected code sheet carries a handwritten note in Caveat. The chosen tab and the current page in the header are circled in red, the routing session rings its skill count, install steps are numbered by hand, and every verification date gets a red tick. Renamed the `--blue*` CSS tokens to `--accent*`.
- Laid every page out as a galley proof. On screens 1200px and wider the page sits on a paper sheet with printer's crop marks, over a desk shaded with a CSS ordered dither; from 2400px the sheet scales up instead of floating small. The header carries a printer's slug (release and last-checked date), and the footer closes with an end-of-proof mark, the editor's sign-off, and a type colophon.
- Reworked the home page as a landing page: the corrected headline with the install command and a one-line proof row, one tabbed showcase of five corrected bugs, a routing section with the supported agents written as a sentence beside their logos, and a closing line with the command set beside it.
- Calmed the type scale: display and heading type now use Archivo at its natural width with moderate tracking and smaller sizes, code and notes are 1px larger, and section spacing is tighter.
- Dropped the numbered section labels, the heavy ink rules, the skills index counter boxes (now one ticked byline), and the install page's logo wall and drafting grid (now an open agent list).
- Margin notes now drop under the struck line on sheets narrower than 960px instead of squeezing beside long code lines, and the note copy is shorter.
- The install count now comes from the skills.sh v1 API through Vercel OIDC, falling back to the search index, and is shown compactly (for example "21.4K+").
- Replaced the logo mark with a text wordmark.
- Edited copy across the site and the `catalog.json` coverage bullets: tighter, parallel phrasing; API names in code formatting; "last checked" wherever a date covers sources verified on different days; and fixes such as "Luau loops", OAuth 2.0, and a 404 page that pointed to an index it did not show.

## 2.0.0 - 2026-12-10

### Skills overhaul and new `roblox-audit` skill

- Rewrote all 16 existing `SKILL.md` files for tighter progressive disclosure (2,749 total lines down to 720 lines, -74%) with concise trigger descriptions, vanilla Roblox Engine defaults, and zero generic step checklists or internal review-status banners.
- Added **`roblox-audit`** as the 17th published skill (`SKILL.md` plus 7 verified reference playbooks) for end-to-end security, monetization, DataStore/session, teleport, performance/leak, and deprecated/hallucinated Engine API audits across Rojo repositories and live Studio MCP places.
- Fixed live factual Engine API bugs verified against `types/globalTypes.None.d.luau` and `Roblox/creator-docs@8e4567e7`:
  - `roblox-audio`: fixed `SoundService.DefaultListenerLocation`, `AudioPlayer.Asset`/`Volume`/`GetWaveformAsync`, `AudioEmitter:SetDistanceAttenuation`/`GetAudibilityFor`, `AudioAnalyzer.WindowSize`, `AudioTextToSpeech:LoadAsync`, and valid `Enum.RollOffMode` values.
  - `roblox` and `roblox-core`: replaced outdated custom `ConfigService` advice with official server-only `ConfigService` (`ConfigSnapshot`) and added Input Action System (`InputContext`, `InputAction`, `InputBinding`).
  - `roblox-networking`: added `UnreliableRemoteEvent`, Server Authority (`Workspace.AuthorityMode`, `RunService:BindToSimulation`, `Animator:GetTrackByAnimationId`, `VRService.AvatarGestures`), `RemoteFunction` Script Capabilities boundary checks, and removed nonexistent `Workspace.SetNetworkOwnerAuto`.
  - `roblox-testing`: replaced archived `TestEZ` defaults with Studio-native `TestService` first (keeping `Jest-Lua` and `Lune` as optional external-toolchain paths) and corrected the false claim that `SceneAnalysisService` has no public API.
  - `roblox-gamepasses`: fixed client-side `GetUserSubscriptionStatusAsync` example in `references/subscriptions.md` and consolidated free-trial `GetPassOwnershipAsync(...).Owned` vs `UserOwnsGamePassAsync` rules.
  - `roblox-mcp`: added `list_place`, `open_place`, `close_place` (plus `studio_id` refresh after `close_place`), `screen_capture` playtest video recording, `save_place` Team Create notes, and expanded place-access security scope.
  - Modernized `roblox-datastores` (`MemoryStoreService` partitioning), `roblox-user-interfaces` (`StyleSheet` / `StyleQuery`), `roblox-physics` (`ControllerManager` + `WorldRoot` shapecasts), `roblox-teleport`, `roblox-open-cloud` (API key prefill links), `roblox-npcs`, `roblox-animation`, `roblox-vfx`, and `roblox-rojo`.
- Triaged Issue #78 and re-verified all 10 overdue critical guidance files in `reviews/2026-12-10-source-drift.md`.

### Critical `.luau` scripts, headless Lune CI, and repo policy

- Pruned 20 untested `experimental` `.lua` scripts and standardized the 5 kept critical modules (`SafeDataStore.luau`, `RateLimiter.luau`, `PassPurchaseHelper.luau`, `TeleportHelper.luau`, `OpenCloudRequest.luau`) on `.luau` with `reviewed` maturity.
- Audited and hardened all 5 critical modules (fixing budget-timeout `unknown` preservation and transform error rejection in `SafeDataStore`, fractional action cap validation in `RateLimiter`, prompt debouncing and unconditional ownership re-verification in `PassPurchaseHelper`, forward-only state transitions in `TeleportHelper`, and stale-response cleanup plus a 30s server retry cap in `OpenCloudRequest`).
- Added a headless Lune test harness (`tests/lune/RobloxMock.luau`, `tests/lune/run.luau`), `PassPurchaseHelper.spec.luau`, and `lune@0.11.1` in `rokit.toml` and CI (40/40 cases + 5/5 portable `RunRegressionTests.server.luau` pass).
- Updated `REVIEW_POLICY.md` for verifiable solo maintenance, refreshed vendored `types/globalTypes.None.d.luau` (`2026-12-10`), wired `generate-catalog-artifacts.mjs --check` and `check-hub-refs.mjs` into CI, authenticated `rokit` installation in CI without caching credentials, applied site/action dependency updates (superseding Dependabot #90-#95), and resolved Dependabot `css-what` security alerts (`#34-#36`) in `site/`.

### Website (`roblox.nonlooped.xyz`)

- Rebuilt the Astro site from scratch around a warm stone, lit paper, and red-and-blue pencil proof-sheet identity with automatic light/dark mode (`prefers-color-scheme`) and a header theme toggle.
- Added edge-cached live GitHub stars and skills.sh install counters (`/api/stats` via `api/stats.js` with `s-maxage=3600` and client `localStorage` caching).
- Redesigned `/skills/` as a clean ruled directory, `/skills/[slug]/` as a calm docs layout with a grouped sidebar, copyable prompt, visual proof/comparison, cited coverage, and sources, and `/install/` around unified setup/CLI and FAQ sections.
- Replaced the flat navbar and single-band colophon footer, removed the old bowtie mascot (`favicon.svg`, `og.png`) and aurora/glyph assets, added full JSON-LD `@graph` and Open Graph/Twitter SEO across all 21 routes, and added a build-time punctuation guard in `site/scripts/validate-content.mjs`.

### Verification

- `node scripts/generate-catalog-artifacts.mjs --check` and `node scripts/check-hub-refs.mjs`: pass (17 skills, 16 specialists).
- `stylua --check`, `selene` (0 errors, 0 warnings), `rojo build`, `luau-lsp analyze` (0 errors), and `lune run tests/lune/run` (40/40 cases + 5/5 portable specs): pass.
- `cd site && npm test`: pass (17 skills, 6 groups, 77 sources, 0 Astro errors/warnings, 21 static routes).
- Live Roblox Studio and published-experience integration tests were not run in CI and remain required before deploying critical scripts to production.

## 1.15.1 - 2026-12-09

### Guidance

- Removed `AudioFDNReverb` and its dead Engine Reference link from `roblox-audio/references/audio-effects.md` after Roblox removed the class page from Creator Docs (`Roblox/creator-docs@5a1a9b40`).

### Verification

- Catalog sync, hub reference routing, and `site/` content, type, build, and route checks pass.

## 1.15.0 - 2026-11-20

### Website

- Rebuilt the website from scratch with a new brand: a bow tie mark, a black and white interface with Roblox Studio blue, and dot-matrix glyphs for the 16 skills.
- The landing page now fits one screen on desktop. It shows the 16 skills as an interactive board with a demo that types a request and lights the matching skill, over a live shader background.
- Added a skills index, per-skill pages comparing default agent behavior against each skill with example prompts and verified docs, and an interactive CLI and agent install guide.
- Removed React, Tailwind, and the 3D brick scene. The site is static Astro with small vanilla scripts.

### Verification

- Site content, type, build, and route checks pass. No skill guidance changed.

## 1.14.0 - 2026-11-20

### Guidance and examples

- Prepare for Roblox's December 2 game pass trials: verify paid ownership before permanent grants, recheck temporary access at the point of use, and let trial users buy from the shop. The updated client helper no longer treats a successful prompt as proof of purchase.
- Document how to force a public teleport without clearing VIP context, and clarify the VIP purchase prompt and DataStore's 400-level JSON nesting limit.
- Add Studio Team Test collaborator logs, native TestService guidance, and the macOS background launch flag. Document the native UI Particles beta alongside the scripted fallback, plus links for audio reverb and R6-to-R15 migration.
- Correct experience notification payload nesting and clarify Open Cloud OAuth scope restrictions and sticky experiment enrollment.
- The new critical guidance and pass helper are experimental pending a second human review and Roblox runtime validation.

### Verification

- Scope and dispositions are recorded in the [November 20 source-drift review](https://github.com/nonlooped/roblox-suite/blob/main/reviews/2026-11-20-source-drift.md) for [issue #77](https://github.com/nonlooped/roblox-suite/issues/77).
- Site checks, Luau static checks, and the mocked pass-helper regression pass. Roblox Studio and production integration were not run.

## 1.13.0 - 2026-11-16

### Guidance and examples

- Migrated reserved-server examples to server-generated GUIDs and `TeleportOptions.ReservedServerId`; documented VIP routing, destination results, legacy migration, and Studio teleport testing limits.
- Kept atomic allocation and ambiguous-write reconciliation in TeleportHelper, isolated GUID records in a v3 store, and added regression coverage for legacy-record rejection and expiry. Drain legacy sessions before adopting the new helper.
- Updated Studio MCP tools, place saving, cross-place playtests, and Script Sync team-workflow guidance. Replaced the broken Skills CLI documentation link with its current official reference.
- Added Studio purchase-mock limits, DataStore deletion cache timing, and MemoryStore quota-recovery cautions.
- Critical guidance changes and the migrated helper are experimental pending a second human review and Roblox integration tests.

### Dependencies and maintenance

- Updated Astro to 7.4.12, React integration to 7.1.9, React/React DOM to 19.3.1, Lucide React to 1.73.0, Tailwind to 4.3.5, sitemap to 3.7.5, and fast-uri to 3.1.9. Full npm audit reports zero vulnerabilities.
- Updated Luau tooling, vendored Roblox definitions/checksum, and the pinned typos action. Added effects coverage and commit-file pagination to source monitoring.
- Recorded the October 21 to November 14 official-source drift review in [the November 16 review report](reviews/2026-11-16-source-drift.md), including coverage, checks, and limitations. Verification dates were renewed only for the scoped teleport guidance and MCP tool reference.

### Validation

- Site content/type/build/route checks, all Luau formatting/lint/analysis, Rojo fixture build, allocation regression checks, and spelling pass. Studio and production integration remain untested.

## 1.12.0 - 2026-10-21

### Corrected and added

- Added the Elliptical UIGradient type to the user interface guidance. It is part of the beta "Upgraded UIGradients" feature.
- Corrected the Data Stores permission name for full group access from "Edit all group experiences" to **Edit experiences**. This is a label correction, not a behavior change.
- Clarified where the load-time sample script runs and what it measures. It starts when ReplicatedFirst replicates and stops at `game.Loaded`, so it excludes server connection and avatar load.

### Verification

- Recorded the October 21 source-drift review in [the October 21 review report](reviews/2026-10-21-source-drift.md) for [issue #66](https://github.com/nonlooped/roblox-suite/issues/66). Verification dates were updated for the user interface skill, the Data Stores versioning reference, and the testing skill, after checking the affected claims. Other guidance is unchanged.

### Dependencies

- Updated lucide-react to 1.57.0 in the site.
- Bumped the suite and site version to 1.12.0.

## 1.11.0 - 2026-10-17

### Corrected and added

- Added the Transaction Refunded webhook scope to the Open Cloud guidance: it covers developer products, passes, private servers, and paid access, not subscriptions. Developer-product benefits must be revoked in your own data. Labeled experimental pending a second human review.

### Verification

- Recorded the October source-drift review in [the October review report](reviews/2026-10-17-source-drift.md). Verification dates were updated for DataStore limits, DataStore best practices, teleport options, and the game pass policy reference, along with matching catalog sources. Other guidance is unchanged.

### Dependencies

- Updated Astro to 7.3.8, Lucide React to 1.55.0, and @astrojs/react to 7.0.1. The React integration no longer accepts a babel option; the site does not use one.
- Pinned sharp to 0.35.5 through an override to fix GHSA-wq5f-xc86-pv6w, a high-severity advisory on the version astro depended on.
- Pinned actions/setup-node to v7.1.0 and crate-ci/typos to v1.51.1 in CI.

## 1.10.0 - 2026-09-19

### Website

- Rebuilt the site around what a reader is trying to build rather than around the project's own method. The home page now opens the catalog by goal and drops the prose that explained the citation process.
- Replaced the grouped catalog list with a searchable, filterable index of skill tiles. It still renders on the server, so the full catalog is present without JavaScript.
- Removed the standalone `/evidence/` source list and folded each skill's sources into a disclosure on its own page, beside the claims they support. `/evidence/` now redirects to the catalog.
- Removed the home page's API-correction section and the timed carousel that presented it, along with the `CorrectionPanel` component and the `corrections.ts` data that only it used.
- Restricted section backgrounds to cobalt or yellow. Off-white is now a panel fill only (skill tiles, unpressed keys, the search field, the sources disclosure), so it no longer drenches whole sections.
- Renamed the risk badges to plain language, added a copy button to every install command, and gave the hero tower a pointer lean.
- Dropped the Motion dependency with the carousel. Total built client JavaScript is down from 364 KB to 240 KB.

### Skills and documentation

- Shortened all skill descriptions and removed repeated routing and implementation prose.
- Added task cues to reference indexes, generated from each reference's `read_when` field.
- Edited documentation, catalog summaries, website copy, and the social preview using writing-for-agents and unslop. Source verification dates and saved evaluation outputs are unchanged.

## 1.9.0 - 2026-09-19

### Corrected and added

- Updated Studio MCP to explicit `studio_id` targeting, current tool names, and explicit Edit/Client/Server execution contexts.
- Migrated collision-group examples from deprecated `PhysicsService` methods to per-world `WorldRoot` methods.
- Removed withdrawn per-instance audio effect toggles, corrected `GetAudibilityFor` and `AudioPlayer.Volume`, and clarified Mandarin TTS voices.
- Corrected Open Cloud non-finite-number serialization, teleport value-type and GUI-reference rules, and the distinction between teleport initiation and confirmed arrival.
- Updated DataStore scheduling and session-locking guidance, and limited the generic testing retry example to retry-safe reads.
- Added Studio Network Simulator guidance, current UIGradient controls, fixed simulation animation callbacks, and OAuth app review requirements.
- Recorded the source-drift review in [the September review report](reviews/2026-09-19-source-drift.md). Critical guidance corrections are explicitly experimental pending second human review under the repository review policy. Existing script maturity labels remain unchanged.

### Dependencies and verification

- Updated site packages, including Astro 7.3.3, React 19.3.0, Motion 13.4.0, Lucide React 1.47.0, and the fast-uri security update; refreshed the lockfile and install-script approvals. The private site package now matches the suite's 1.9.0 release version.
- Updated the pinned toolchain to luau-lsp 1.69.0 and Rojo 7.7.0, refreshed vendored Roblox API definitions and checksum, and updated typos to 1.50.2.
- Expanded source monitoring to cover all engine reference files and relevant guide directories, including APIs whose class names lack the old keyword patterns.

## 1.8.0 - 2026-08-18

### Corrected

- Re-verified TeleportService against official Creator Docs (commits 6dcd99db, 2aa3d59b): legacy `Teleport`/`TeleportPartyAsync`/`TeleportToPlaceInstance`/`TeleportToPrivateServer`/`TeleportToSpawnByName` now documented as deprecated with `TeleportAsync` server-only guidance and `RemoteEvent` migration path.
- Documented `OrderedDataStore:BatchGetAsync` (commit 23280f5c): batch reads return `Dictionary<string, {value}>`, count as N `OrderedRead` requests (experience + server budgets), and share `OrderedReadExperienceThrottled`/`GameServerThrottled` handling.
- Expanded audio graph verification (commit 23280f5c): `AudioEmitter`/`AudioListener` per-instance `OcclusionEnabled`/`DiffractionEnabled`/`ReverbEnabled` (`SimulationMode`), `DistanceAttenuationMode` + `DistanceAttenuationBounds` (`[4, 10000]`), angle/distance attenuation and `GetAudibility`, plus `AudioPlayer` mixer-time scheduling (`Play`/`Stop` `atTime`, `Cancel`) and `AudioDeviceInput` access lists.
- Corrected `TeleportInitFailed` and physics `collisions-and-filtering` references and clarified `CoverSources` verification.

### Dependencies

- Bumped `astro` 7.1.6 → 7.2.0, `lucide-react` 1.28.0 → 1.31.0, `motion` 12.43.0 → 13.0.0 (with `framer-motion` 13.1.0) and other site packages; upgraded `crate-ci/typos` and GitHub Actions.

### CI

- Switched site deployment to Vercel GitHub integration with directory-index serving, pinned Vercel CLI with token via env, tightened `source-monitor` file filtering, and consolidated smoke/validate workflows.

### Maintainer

- Marked local `.opencode/` caches as internal (gitignored) and removed the tracked release skill from the product tree.

## 1.7.1 - 2026-07-20

### Corrected

- Re-verified DataStore limits against official docs: experience request bases are `300 + concurrentUsers × N` (not 250/10/100), storage is `500 MB + 1 MB × lifetime users` measured on compressed latest-version size, and Open Cloud v2 Data Store traffic shares the experience request budget with game servers. Legacy Open Cloud v1 keeps separate fixed limits after July 29, 2026.

### Site

- Moved the documentation site to [roblox.nonlooped.xyz](https://roblox.nonlooped.xyz/), with root-base URLs and updated sitemap/robots canonicals.
- Added Google Search Console verification for the Vercel host and serve a single `sitemap.xml` for indexing.

### Dependencies

- Upgraded Astro to clear Dependabot alerts and TypeScript to 6.0.3.

## 1.7.0 - 2026-07-19

### Site

- Rebuilt the documentation site with React islands, a new visual system, and clearer install and evidence flows.
- Added interactive hero, install picker, correction panel, and tool logo strip components.
- Mapped each catalog cover claim to source citations via `cover_sources` and surfaced those links on skill pages.
- Simplified site validation scripts around the catalog and built-route checks; removed nested accidental font copies.

### Content

- Added per-cover source indexes for every skill in the authoritative catalog.
- Softened debugging skill copy that named a specific unit-test framework.

### Maintainer

- Expanded gitignore for local AI caches and scratch artifacts.
- Added a tracked release skill for cutting versions consistently.

## 1.6.4 - 2026-07-16

### CI

- Allowlisted the opaque Google site-verification token in spelling checks.

## 1.6.3 - 2026-07-16

### CI

- Allowlisted the Roblox-specific terms "LOD" and "unparented" in the spelling checker.

## 1.6.2 - 2026-07-16

### CI

- Excluded vendored Roblox API identifiers from spelling checks and replaced a partial-word deprecation regex that the spelling checker correctly rejected.

## 1.6.1 - 2026-07-16

### CI

- Excluded the project's live GitHub Pages URLs from the external Markdown link check; generated-route and post-deployment smoke tests validate those URLs without racing the deployment job.

## 1.6.0 - 2026-07-16

### Corrected

- Fixed Robux transfer economics and separated platform rules from design recommendations.
- Marked `RemoveVersionAsync` deprecated and removed it from current workflows.
- Removed the blanket claim that all Marketplace purchase APIs require Studio API Services.
- Corrected `TeleportInitFailed` callback guidance and additional deprecated Luau examples found by static analysis.

### Safer examples

- Enforced RateLimiter minimum intervals and lifecycle cleanup.
- Added explicit DataStore write outcomes and removed default ambiguous-write replay.
- Made reserved-server allocation atomic and separated teleport initiation from arrival.
- Made Open Cloud retries method-, idempotency-, and rate-limit-header-aware.
- Added maturity headers and focused high-risk regression fixtures.

### Verification and community

- Added pinned Luau formatting, lint, analysis, site checks, strict frontmatter/catalog validation, generated-route smoke tests, and source monitoring.
- Added the authoritative catalog, per-file freshness coverage, evidence page, correction flow, policies, roadmap, and evaluation harness.

This release establishes the first repository-wide correctness, verification, and evaluation baseline. Owner-controlled branch protection and repository settings remain separate from versioned files.
