---
read_when: "Write unit tests, mock dependencies, or test client-server flows"
last_reviewed: 2026-12-10
---

# Testing patterns

Official sources: https://create.roblox.com/docs/en-us/reference/engine/classes/TestService, https://create.roblox.com/docs/en-us/studio/testing-modes

## Native Studio tests with `TestService` (no external libraries)

Roblox documents [`TestService`](https://create.roblox.com/docs/en-us/reference/engine/classes/TestService) for Studio playtests and Team Test servers (not Edit mode or live servers). Always check `TestService.Enabled` before calling it.

```luau
--!strict
local TestService = game:GetService("TestService")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local MathUtils = require(ReplicatedStorage.MathUtils)

if not TestService.Enabled then
    return
end

local suite = TestService:RegisterSuite("MathUtils")
suite:RegisterTest("clamps values within range", function(testCase)
    testCase:Check(MathUtils.clamp(5, 0, 10) == 5, "in-range value preserved")
    testCase:Check(MathUtils.clamp(-1, 0, 10) == 0, "below min clamped")
    testCase:Require(MathUtils.clamp(11, 0, 10) == 10, "above max clamped")
end)

local result = TestService:RunTestsAsync()
assert(result.Status == Enum.TestRunStatus.Pass, `Test run failed: {result.Status.Name}`)
```

- `TestCase:Check(condition, message)` records a failure and keeps running the test; `TestCase:Require(condition, message)` stops that test immediately on failure.
- Legacy `TestService:RegisterTestLegacy` is deprecated; use `RegisterTest` / `RegisterSuite`.

## Minimal pure-Luau test modules (portable between Studio and Lune)

For deterministic logic modules (rate limiters, validators, serialization, state machines), returning a list of `{ name: string, run: () -> () }` cases with injected fake dependencies lets the exact same spec run inside Studio playtests and in headless CI without external frameworks:

```luau
--!strict
return {
    {
        name = "clamps values",
        run = function()
            assert(MathUtils.clamp(5, 0, 10) == 5)
            assert(MathUtils.clamp(-1, 0, 10) == 0)
            assert(MathUtils.clamp(11, 0, 10) == 10)
        end,
    },
}
```

## Optional external testing tools (only if your project uses them)

If your project uses an external Rojo workflow with package management or headless CI:

- **Jest-Lua (`jsdotlua/jest-lua`):** the modern replacement for archived `TestEZ`. Keep `Jest` / `JestGlobals` under `DevPackages` (or a separate test project file) so test dependencies never ship in production. Name specs `*.spec.luau`. Because Jest-Lua depends on Roblox engine APIs (`Instance`, services), run Jest-Lua suites in Studio (or Open Cloud Luau Execution), not bare Lune.
- **Lune (`lune-org/lune`):** standalone Luau runtime for fast, headless CI execution of pure-Luau or lightly mocked unit tests without opening Studio.
- **Legacy `TestEZ`:** archived and no longer recommended for new projects; keep existing `TestEZ` suites working only if a codebase already depends on it (note `.spec` modules return `function() ... end` for `TestEZ` injection).

## Unit vs integration boundaries

- **Unit tests:** deterministic pure logic and mocked service boundaries (fast, no live cloud/Studio dependency).
- **Integration tests:** DataStore commit behavior, live Marketplace purchases/trials, replication timing, physics, and cross-place teleports. Run these in a dedicated Studio or published test experience.
