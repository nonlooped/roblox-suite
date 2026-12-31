---
read_when: "Choose data types or diagnose serialization failures"
last_reviewed: 2026-12-31
---

# Luau data types and serialization rules

**Main sources:** https://create.roblox.com/docs/en-us/luau, https://create.roblox.com/docs/en-us/luau/tables, https://create.roblox.com/docs/en-us/luau/type-checking, https://create.roblox.com/docs/en-us/scripting/attributes

## Primitive types

- **nil**: The only value that represents "nothing". Different from `false` or `0`. Assigning `nil` to an array index creates a hole; dictionary tables can conceptually hold a nil value for a key, but in practice the key/value pair is removed and `pairs` will not visit it.
- **boolean**: `true` or `false`.
- **number**: 64-bit double-precision floating point. Be careful with very large integers and money (consider fixed-point or libraries).
- **string**: An immutable byte sequence that can hold any bytes. It must be valid UTF-8 to be stored in DataStores. The `utf8` library iterates Unicode codepoints, not grapheme clusters; for UI text that must respect user-perceived characters, additional handling is required.
- **Enum** values: `Enum.Foo.Bar` values (Roblox-specific datatypes, not built-in Luau types).

## Tables

Use tables as 1-based arrays or dictionaries.

Important limitations for storage (DataStores, JSON):
- No functions
- No cycles
- No custom metatables on the table being serialized (metatables are not preserved)
- Only the supported primitives inside

Modern table helpers:
- `table.create(n, value?)`: preallocate/initialize arrays efficiently.
- `table.find(t, value, init?)`: linear search.
- `table.clone(t)`: shallow copy.
- `table.freeze(t)` / `table.isfrozen(t)`: make a table read-only.

## Roblox datatypes / instances

These are engine objects exposed to Luau:
- **Instances** (Parts, Models, GUIs, etc.)
- **Math / value types**: Vector3, CFrame, UDim2, Color3, Ray, Region3, NumberRange, buffer, etc. `typeof()` returns the type name (e.g. `"CFrame"`, `"Vector3"`).
- **Sequences / physical types**: NumberSequence, ColorSequence, PhysicalProperties: commonly used for particle/beam curves and part physical material settings.
- **Attributes**: lightweight key/value storage on any Instance via `:SetAttribute`/`:GetAttribute`; prefer over legacy Value objects.
- **userdata**: Rarely used directly in modern Luau; most engine objects are Instances or datatypes.

These have properties and methods but are opaque for pure Luau operations like `pairs()` in some cases.

## Serialization for DataStores vs networking

**DataStores** store data as JSON. Supported: nil, boolean, number, string, buffer, and tables containing only those types recursively.

**RemoteEvent / RemoteFunction** use Roblox's own binary replication, not JSON. They can pass many Roblox datatypes including `Instance`, `Enum`, `CFrame`, `Vector3`, `Color3`, etc. DataStores cannot store those values directly.

Supported after JSON round-trip (DataStores / HttpService):
- nil, boolean, number, string, buffer
- Tables containing only the above (recursively, with no cycles)

**Never store in DataStores / JSON:**
- `inf`, `-inf`, `nan` (they are not JSON numbers; Open Cloud represents existing values with tagged objects)
- Functions
- Threads / coroutines
- **Instances** or other Roblox datatypes (`Vector3`, `CFrame`, `Color3`, `NumberSequence`, etc.) unless you convert them to plain tables or strings first
- Invalid UTF-8 byte sequences in strings
- Cyclic tables

### Pack datatypes into a buffer

[`SerializationService:SerializeValue(value)`](https://create.roblox.com/docs/reference/engine/classes/SerializationService#SerializeValue) returns a `buffer` holding a primitive, a supported datatype (`Vector3`, `CFrame`, `Color3`, `UDim2`, `NumberSequence`, `EnumItem`, `TweenInfo`, and others), or a table of them. `DeserializeValue(buffer)` restores it. Any script can call both, neither yields, and the buffers stay readable in later engine versions, so you can store them in a DataStore.

- It errors on `nil`, Instances, functions, cyclic tables, and unsupported types such as `DateTime` and `Content`.
- Use pure arrays or string-keyed dictionaries. Mixed tables keep only their array entries, gaps can lose entries, other key types become strings, and metatables are dropped.
- Limits per value: 100 levels of nesting, 250,000 table entries, and 4 MiB of variable-length data. DataStore size limits still apply.
- Wrap `DeserializeValue` in `pcall`; empty, truncated, or corrupted buffers throw. Never deserialize a client-supplied buffer without validating the result.

**Debugging tip**:
```lua
local HttpService = game:GetService("HttpService")
print(HttpService:JSONEncode(yourData))
```
A clean JSONEncode is a good sanity check, but it does not guarantee DataStore success. `JSONEncode` accepts `inf` and `nan`, which are not valid JSON, and DataStores have their own size limits, quotas, and UTF-8 rules. `nil` values become `null` in JSON but are allowed in DataStores.

## Randomness

Use the `Random` class for deterministic or independent random streams:

```lua
local rng = Random.new(12345)
local roll = rng:NextInteger(1, 6)
```

Avoid global `math.randomseed` in new code; it mutates shared state and can cause surprising interactions across modules.

## Type checking

Luau supports gradual typing:
- `--!strict` is file-level; add it at the top of a script.
- A `.luaurc` file is the common way to enable type checking project-wide.
- Use annotations: `local gold: number = 100`
- Function signatures: `function grantGold(player: Player, amount: number): boolean`

This catches many bugs at edit time with zero runtime cost.

See the type-checking subpage for more.


Open Cloud returns existing non-finite numbers as `{"m": null, "t": "numeric", "v": "inf"}`, with `"-inf"` or `"nan"` for the other cases. Handle these objects explicitly in inspection/export tools; keep new player data finite. Source: https://create.roblox.com/docs/cloud/guides/data-stores#non-finite-numbers.
