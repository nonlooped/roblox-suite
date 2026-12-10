# High-risk regression fixtures

The 5 critical-domain `.luau` reference scripts (`SafeDataStore`, `RateLimiter`, `PassPurchaseHelper`, `TeleportHelper`, `OpenCloudRequest`) each have a focused behavioral spec (`*.spec.luau`).

## Headless CI (Lune)

Run the deterministic suite locally or in CI without opening Studio:

```sh
lune run tests/lune/run
```

`tests/lune/run.luau` loads `tests/lune/RobloxMock.luau`, executes all 5 `.spec.luau` files, and runs `tests/RunRegressionTests.server.luau` in portable mode.

## Studio playtest fixture

To run the server-side specs inside Roblox Studio against a **dedicated test experience**:

1. Install the pinned tools with Rokit (`rokit install`).
2. Run `rojo serve default.project.json` and connect the Rojo plugin to your test place.
3. Start a server playtest. `ServerScriptService/RunRegressionTests` prints pass/fail output and asserts on failure.

## Scope limits

These deterministic fixtures verify local policy, concurrency, and retry logic against mocked Roblox services. They do not replace published-experience integration tests for live DataStore commit ambiguity, Marketplace purchases/trials, Open Cloud HTTP endpoints, or cross-place teleports.
