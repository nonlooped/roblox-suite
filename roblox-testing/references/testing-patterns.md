---
read_when: "Write unit tests, mock dependencies, or test client-server flows"
last_reviewed: 2026-12-06
---

# Testing patterns

**Official & ecosystem sources:**
- https://create.roblox.com/docs/en-us/reference/engine/classes/TestService
- https://create.roblox.com/docs/en-us/projects/file-based-workflows
- https://github.com/jsdotlua/jest-lua
- https://github.com/lune-org/lune

## Choosing a test approach

- **Pure logic (math, state machines, serialization, validation, rate limiters):** Run headless with **Lune** + **Jest-Lua** (or a lightweight spec runner) in CI in under a second—mock engine services at module boundaries.
- **Engine integration (physics, DataStores, remotes, replication, UI layouts):** Run inside Studio playtest or Team Test using **`TestService`** or **Jest-Lua** invoked via Studio MCP / Open Cloud Luau execution.
- **Legacy TestEZ:** [Roblox/testez](https://github.com/Roblox/testez) is **archived**. Maintain existing suites as needed, but choose Jest-Lua, Lune, or `TestService` for new work.

## Jest-Lua (recommended unit/integration framework)

[Jest-Lua](https://github.com/jsdotlua/jest-lua) provides `describe`, `test`/`it`, `expect`, mocks (`jest.fn()`), fake timers, and async support:

```lua
--!strict
local JestGlobals = require(ReplicatedStorage.DevPackages.JestGlobals)
local describe = JestGlobals.describe
local expect = JestGlobals.expect
local it = JestGlobals.it

local MathUtils = require(ReplicatedStorage.MathUtils)

describe("MathUtils.clamp", function()
    it("clamps out-of-range values", function()
        expect(MathUtils.clamp(5, 0, 10)).toBe(5)
        expect(MathUtils.clamp(-1, 0, 10)).toBe(0)
        expect(MathUtils.clamp(11, 0, 10)).toBe(10)
    end)
end)
```

## Headless CI tests with Lune

[Lune](https://github.com/lune-org/lune) executes standalone Luau scripts outside Studio. Inject fake dependencies (clock, DataStore adapter, Players list) into modules under test so core gameplay/economy logic runs on every commit without launching Studio:

```bash
lune run tests/run.luau
```

Pair Lune runs with `stylua --check`, `selene`, and `luau-lsp analyze --platform roblox` using pinned versions in `rokit.toml`.

## In-playtest tests with `TestService`

Roblox's modern [`TestService`](https://create.roblox.com/docs/en-us/reference/engine/classes/TestService) registers and runs tests during Studio playtests and Team Test servers (not Edit mode or live production servers):

- Always guard registration with `if not TestService.Enabled then return end`.
- Register tests with `TestService:RegisterTest(name, callback, options?)` or group them with `TestService:RegisterSuite(name, options?)` (supports `Tags` and `TimeoutSec`).
- Call `TestService:RunTestsAsync()` and verify `result.Status == Enum.TestRunStatus.Pass`.
- Inside callbacks `(testCase, context)`: use `testCase:Check(...)` to record a failure and continue, or `testCase:Require(...)` to abort that test immediately.
- Legacy `TestService:Error()` is no longer listed as a test API—do not rely on it in new suites.

## Test hygiene

- Inject dependencies (time source, services, remotes) so unit tests stay deterministic and avoid real network/DataStore I/O.
- Clean up created `Instance`s and connections in `afterEach` / teardown blocks.
- Keep `scripts/TestRunner.lua` only as a zero-dependency fallback when neither Jest-Lua nor `TestService` is available.
