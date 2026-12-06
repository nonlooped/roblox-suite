---
read_when: "Choose data types or diagnose serialization failures"
last_reviewed: 2026-12-06
---

# Luau data types and serialization rules

**Official sources:**
- https://create.roblox.com/docs/en-us/luau
- https://create.roblox.com/docs/en-us/luau/tables
- https://create.roblox.com/docs/en-us/luau/type-checking
- https://create.roblox.com/docs/en-us/luau/native-code-gen
- https://create.roblox.com/docs/en-us/reference/engine/libraries/vector
- https://create.roblox.com/docs/en-us/reference/engine/libraries/buffer

## Primitive and value types

- **`nil`**: Absence of a value. Assigning `nil` in an array creates a hole; assigning `nil` in a dictionary deletes the key.
- **`boolean`**, **`number`** (64-bit IEEE-754 float; watch integer precision past `2^53`), **`string`** (UTF-8; `utf8` iterates codepoints, not grapheme clusters—use `MaxVisibleGraphemes` for UI text).
- **`buffer`**: Mutable raw byte array (`buffer.create`, `writef32`, `readu16`, etc.) for compact networking and binary packing.
- **`vector` / `Vector3`**: Immutable 3-component vectors (`vector.create`, `vector.zero`, `vector.one`, `vector.magnitude`). Prefer `vector` library operations in tight math loops.
- **Engine datatypes**: `CFrame`, `UDim2`, `Color3`, `NumberRange`, `NumberSequence`, `ColorSequence`, `PhysicalProperties`, `EnumItem`, `Instance`. Use `typeof(x)` to inspect engine types (`type(x)` returns `"userdata"`).
- **Attributes vs Value objects**: Prefer `Instance:SetAttribute`/`GetAttribute` over legacy `StringValue`/`NumberValue`/`BoolValue` instances.

## Tables and modern helpers

- 1-based arrays and dictionaries. Avoid mixing numeric and string keys in tables that will cross Remotes or JSON.
- Prefer `for k, v in tbl` over `pairs`/`ipairs` and `#tbl` over deprecated `table.getn` (`table.foreach` and `table.foreachi` are also deprecated).
- Use `table.create(n, v)` to preallocate arrays, `table.find`, `table.clone` (shallow), and `table.freeze` / `table.isfrozen` for read-only configs.

## Serialization matrix (DataStores vs Remotes vs TeleportData)

| Type | DataStores / JSON | `RemoteEvent` / `RemoteFunction` | `TeleportOptions:SetTeleportData` |
| --- | --- | --- | --- |
| `nil`, `boolean`, finite `number`, valid UTF-8 `string` | Yes | Yes | Yes |
| `buffer` | Yes | Yes (compact/compressed) | Yes |
| Non-finite numbers (`inf`, `-inf`, `nan`) | **No** (Open Cloud wraps legacy values as tagged objects) | Yes (validate finiteness on server!) | Avoid |
| `Vector3`, `CFrame`, `Color3`, `UDim2`, `EnumItem` | **No** (encode to plain table/numbers) | Yes | Yes |
| `Instance` | **No** | Yes (replicated instances only) | **No** (stripped) |
| Functions, threads, metatables, cycles | **No** | **No** (metatables stripped) | **No** |

`HttpService:JSONEncode(data)` is a useful dev sanity check, but passing it does not guarantee DataStore acceptance—also check finite numbers, valid UTF-8, ≤ 400 JSON nesting levels, and the ~4 MB serialized limit. Open Cloud represents legacy non-finite numbers as `{"m": null, "t": "numeric", "v": "inf"}` (`"-inf"` / `"nan"`); keep all new data finite.

## Type checking and native codegen

- Use `--!strict` per file (or `Workspace.LuauTypeCheckMode` / `.luaurc`). Type-annotate exports and function parameters; narrow `unknown` inputs with `typeof()` guards instead of suppressing warnings with `any`.
- Under the New Type Solver, initialize empty tables with explicit types (`local items: { string } = {}`) and keep read/write table shapes consistent to avoid variance errors.
- Use `--!native` or `@native` only on compute-heavy numerical/buffer functions (server scripts and Android clients) after measuring with Script Profiler—native compilation increases memory and does not speed up engine API call overhead.

## Randomness

Use `Random.new(seed)` for independent or deterministic streams instead of mutating global `math.randomseed`.
