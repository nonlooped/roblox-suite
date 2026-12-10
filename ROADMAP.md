# Roadmap

Current focus is Roblox Suite v2: raising guidance accuracy, cutting bloat and untested helper scripts, and automating verification before rebuilding the site.

## Track A: foundation and verification

- [x] Correct transfer economics and deprecated DataStore guidance.
- [x] Redesign the critical helper examples around explicit failure states and safe coordination.
- [x] Add risk tiers, script maturity, strict content validation, Luau static checks, and site build smoke tests.
- [x] Make `catalog.json` the source for the registry, site, groups, and hub specialist list.
- [x] Wire catalog artifact and hub-routing checks into CI.
- [x] Replace the deadlocked second-reviewer gate in `REVIEW_POLICY.md` with verifiable solo-maintenance criteria.
- [x] Add a scheduled official-doc change monitor (`source-monitor.yml`) that opens review issues without rewriting content.
- [x] Enable public issue creation and direct inaccuracy-report templates.
- [x] Cut `scripts/` down to a tight, tested `.luau` core and run headless Lune regression tests in CI.
- [ ] Run critical fixtures in an automated Roblox environment (e.g., Open Cloud Luau Execution).

## Track B: v2 skill overhaul

- [x] Triage Issue #78 and fix confirmed factual/API bugs (`roblox-audio`, `roblox/SKILL.md`, `roblox-testing`).
- [x] Modernize and tighten the 5 critical skills (`roblox-networking`, `roblox-datastores`, `roblox-gamepasses`, `roblox-teleport`, `roblox-open-cloud`) and re-verify overdue critical files.
- [x] Modernize and tighten the remaining 11 skills around current vanilla Roblox Engine APIs and progressive disclosure.
- [x] Add `roblox-audit` for security, monetization, persistence, teleport, leak, and Engine API audits across Rojo repos and Studio MCP places.

## Track C: v2 website and distribution

- [x] Redesign `roblox.nonlooped.xyz` for Roblox developers using AI agents (clear install, accurate substance, freshness visibility).
- [ ] Decide on and optionally enable lightweight privacy-friendly analytics if needed.
