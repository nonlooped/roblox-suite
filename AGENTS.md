# Roblox Suite

Roblox Suite publishes agent skills and Luau examples for Roblox development. The root `roblox*/` directories are the published skills, with `roblox/SKILL.md` as the routing hub. The website is an Astro and React page in `site/`. It imports `site/src/content/suite.json`, which is generated from `catalog.json` and the skill folders.

## Working here

- **Published skills and docs:** When authoring or updating skills or references, follow [CONTRIBUTING.md](CONTRIBUTING.md) for skill structure and conventions, and [REVIEW_POLICY.md](REVIEW_POLICY.md) for risk tiers and verifiable solo-maintenance graduation rules on critical skills. Verify changed API or policy claims against official sources; update `last_reviewed` only after verifying the affected guidance (prose-only edits do not renew verification).
- **Catalog and generated files:** Edit `catalog.json` and reference `read_when` frontmatter rather than generated files (`skills.sh.json` and `<!-- catalog:* -->` blocks). When those inputs change, run `node scripts/generate-catalog-artifacts.mjs` to sync them and `node scripts/check-hub-refs.mjs` to catch routing or orphan-reference errors (both are checked in CI).
- **Site and content checks:** CI uses Node 24. For `site/` or published content changes, run `npm test` from `site/` (validates the catalog, checks that the generated site content is current, type-checks, builds, and checks the built page). After changing `catalog.json`, a `SKILL.md` or a reference, run `npm run content` there to regenerate `suite.json`. The UI library is As One, packed in `site/vendor/`: use its components, and do not edit the package. Only run `npm ci` first if `site/node_modules` is missing or `site/package-lock.json` changed.
- **Luau examples and fixtures:** For Luau changes, use the tool versions pinned in `rokit.toml` and run the Luau checks from [validate.yml](.github/workflows/validate.yml). Use [tests/README.md](tests/README.md) for Studio regression fixtures, and report any relevant Studio checks you could not run.

## Version bumps and GitHub releases

Bump the version for changes to published skills or source (`roblox*/`, `catalog.json`, `types/`, `schemas/`, `tests/`, and `site/` source). CI workflows and repo-level docs need a bump only when they change published guidance. Gitignored local agent tooling (`.agents/`, `.claude/`) stays outside releases.

For each bump, add a `## X.Y.Z - YYYY-MM-DD` section at the top of `CHANGELOG.md`, and set `"version"` in `site/package.json` plus both `"version"` fields in `site/package-lock.json` (root and `packages[""]`).

When releasing, commit the bump with the changes it releases, push to `origin/main`, and create the GitHub release using that version's changelog section without its heading:

```sh
gh release create vX.Y.Z --target <bump-commit-sha> --title vX.Y.Z --notes-file <notes-file>
```
