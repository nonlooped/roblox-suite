# Review policy

Roblox Suite is solo-maintained. Every change must pass required CI, and technical claims must be verified against current primary sources using verifiable technical checks rather than second-human-reviewer gates that deadlock solo maintenance.

## Risk tiers

- **Critical:** networking, DataStores, monetization, Open Cloud, teleportation, and security-sensitive hub guidance.
- **Medium:** core, physics, NPCs, testing, Rojo, and Studio MCP.
- **Lower:** UI, animation, VFX, and audio presentation patterns.

The authoritative tier is the `risk` field in `catalog.json`.

## Evidence by tier

| Requirement | Critical | Medium | Lower |
| --- | --- | --- | --- |
| Primary source URL + commit/release pin | Required (`Roblox/creator-docs@<sha>`) | Required | Required |
| Verification date (`last_reviewed` / `verified_at`) | Required | Required | Required |
| Static analysis (`stylua`, `selene`, `rojo build`, `luau-lsp`) | Required | Required | Required |
| Deterministic behavioral regression test | Required for behavior changes | Recommended for behavior changes | Optional |
| Technical caveat or Studio-integration limitation note | Required when applicable | Required when applicable | Required when applicable |

## Verifiable graduation criteria

Critical guidance and helper scripts do not require a second human reviewer to graduate out of `experimental`, and skill files should not carry internal review-status banners. A critical change graduates when all three verifiable criteria pass and are logged in `reviews/YYYY-MM-DD-*.md`:

1. **Primary source pin:** affected claims are verified against official Roblox Creator Docs or the Engine API reference, recording the `Roblox/creator-docs@<sha>` commit (or official Rojo release tag) in the review log.
2. **Static checks clean:** `stylua --check`, `selene`, `rojo build`, and `luau-lsp analyze --platform roblox` pass with zero errors.
3. **Executable regression coverage:** behavior changes are covered by deterministic regression tests, with any remaining live-Studio or published-experience limits stated concisely inline and in the script header.

## Freshness

Re-verify guidance files within 120 days for critical skills and 180 days for other skills (this is a review policy; CI does not currently fail on freshness dates). Editing prose does not reset verification; update `last_reviewed` and `catalog.json` `verified_at` only after verifying every affected claim against its listed primary sources.

## Script maturity

- `experimental`: static-checked example without automated behavioral test coverage; adapt and test before production.
- `reviewed`: static-checked, verified against primary sources, and covered by deterministic automated tests, with live Roblox Studio or published-experience verification still required before production.
- `tested`: automated behavior and live Roblox Studio or Open Cloud Luau execution are visible and repeatable.

A script may move up a tier only when its header and `catalog.json` agree.
