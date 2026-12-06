# High-risk regression fixture

The focused fixtures cover RateLimiter, SafeDataStore write-policy, reserved-allocation winner selection, and Open Cloud retry-policy decisions.

## Headless local policy tests

`RunRegressionTests.luau` runs the deterministic specs in Lune. It loads the same `roblox*/tests/*.spec.lua` files with a small Roblox service shim for module initialization, instance bookkeeping, and in-memory DataStore behavior. Run it from the repository root:

```sh
rokit install
lune run tests/RunRegressionTests.luau
```

CI runs this command in the `luau` job. The headless shim is deliberately small: it does not emulate Roblox backend commit ambiguity, real rate limits, HttpService networking, TeleportService delivery, player lifetime, or replication.

## Studio regression fixture

`RunRegressionTests.server.lua` executes the same focused modules in a dedicated Studio test experience.

1. Install the pinned tools with Rokit.
2. Run `rojo serve default.project.json` and connect the Rojo plugin to a **dedicated test experience**.
3. Start a server playtest. The runner under `ServerScriptService` writes each result to Studio Output and asserts if any fixture fails.

These deterministic fixtures cover local policy and concurrency decisions. They do not simulate Roblox backend commit ambiguity or prove that a teleport arrived. Keep separate published-experience integration tests for DataStore, HTTP, and Teleport behavior.
