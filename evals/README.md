# Roblox Suite evaluations

These tasks compare API choices and failure handling with and without Roblox Suite.

## Protocol

For the same agent/model/version and clean context:

1. Run every prompt in `tasks.json` without repository content.
2. Run every prompt again after loading `roblox/SKILL.md` and only the specialists listed by the task.
3. Save verbatim outputs as `runs/<run-id>/responses/<task-id>.md`. Never edit published responses to make a checker pass.
4. Add `metadata.json` with the task-file hash and enough provenance to reproduce the comparison:

```json
{
  "schema_version": 1,
  "run_id": "agent-model-baseline-YYYY-MM-DD",
  "agent": "agent name and version",
  "model": "provider/model/version",
  "suite_enabled": false,
  "commit": "full git commit",
  "task_sha256": "sha256 of evals/tasks.json exactly as run",
  "suite_context_sha256": "sha256 of the suite context exactly as run",
  "tool_access": "tools available to the agent",
  "protocol": "what context the agent received"
}
```

5. Run `node evals/check.mjs evals/runs/<run-id>`. A nonzero exit is expected when a run has failures; the report is still written.
6. Run `node evals/validate.mjs` before committing eval changes. It re-evaluates archived raw responses with the task definition identified by each run's `task_sha256` and verifies response hashes, report rows, metadata, and summaries.
7. Human-review critical answers for authority boundaries, ambiguous writes, idempotency, and API correctness. Record overrides rather than weakening a regex to hide a failure.

## What is checked

The first gate detects required and forbidden patterns for deprecated APIs, server authority, write uncertainty, idempotency, reserved-server allocation, rate-limit headers, modern animation/physics, and workflow selection.

Current `schema_version` 2 task checks use:

- `require`: regexes that must appear anywhere in the response.
- `forbid`: regexes that must not appear anywhere in the response. Use these for unambiguous unsafe recommendations rather than phrases that are also valid inside a warning or negation.
- `luau_require`: regexes that must appear in Lua/Luau fenced blocks. Unlabeled fences are included because agents often omit a language for short fragments.
- `luau_forbid`: regexes that must not appear in those emitted Luau blocks.

All current patterns compile with JavaScript `ims` flags. Fenced-block analysis is static pattern matching, not parsing or type checking. When a response emits a complete module, additionally analyze it with the pinned Luau toolchain where practical; fragments usually need integration into a controlled fixture before `luau-lsp` can type-check them.

`schema_version` 1 is retained only to re-evaluate published historical runs exactly as their reports were produced: its `forbid` patterns apply to Lua/Luau/JSON/shell/text fences.

## Changing tasks

Task definitions are part of the measurement. Before changing `tasks.json`, copy the exact previous file to `tasksets/<date-or-change>.tasks.json`. Its content hash must match the `task_sha256` recorded by every historical run that used it. Do not rewrite files under `runs/` or `reports/` to accommodate a new checker.

Results must include failures. Do not compare runs that changed model, agent, prompt, checker, or suite commit without labeling the confounder.

## Published runs

- [2026-07-16: Codex / gpt-5.6-sol](reports/2026-07-16-codex-gpt-5.6-sol.md): baseline 6/10, Suite 10/10 against task-set hash `35cd7cd667e1829dbfb74f064bc0750b1adf16ccc933dc8f9ce08a787c1ec29c`. Raw paired outputs and machine reports are under `runs/`; the immutable task definition is `tasksets/2026-07-16.tasks.json`.

This run measures one agent/model configuration. Repeat it across configurations and publish failures and variance.
