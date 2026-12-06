---
read_when: "Choose events versus functions or define communication payloads"
last_reviewed: 2026-12-06
---

# Remote and bindable patterns

**Official sources:**
- https://create.roblox.com/docs/en-us/scripting/events/remote
- https://create.roblox.com/docs/en-us/reference/engine/classes/RemoteEvent
- https://create.roblox.com/docs/en-us/reference/engine/classes/UnreliableRemoteEvent
- https://create.roblox.com/docs/en-us/reference/engine/libraries/buffer

## RemoteEvent (ordered, reliable)

Default choice for gameplay actions and authoritative state notifications.

```lua
-- Client (sends intent)
AttackRemote:FireServer(targetModel)

-- Server (validates and decides outcome)
AttackRemote.OnServerEvent:Connect(function(player: Player, target: unknown)
    -- Rate-limit, validate instance/ancestry/range/cooldown, then apply damage
end)
```

Server → client methods: `FireClient(player, ...)` for one player, `FireAllClients(...)` for everyone. To target a subset (for example, players within range), iterate and call `FireClient` per player.

## UnreliableRemoteEvent (unordered, non-blocking)

Use for continuous or ephemeral updates where a dropped packet does not matter because the next frame's update replaces it (aim direction, camera look vector, VR head/hand poses, transient VFX cues).

- **1000-byte payload limit:** Events exceeding 1000 bytes are silently dropped (Studio logs the byte overage in Output).
- **No ordering guarantee:** An older packet can arrive after a newer one. Include a sequence number or timestamp if stale packets would cause visible jitter.
- **Throttling:** Both `RemoteEvent` and `UnreliableRemoteEvent` enforce ~500 client → server requests/second per client, shared across all instances of that type.
- **Unconnected listeners:** Firing without an `OnServerEvent` / `OnClientEvent` listener logs `Remote event invocation discarded`.

## Compact binary payloads with `buffer`

Tables with repeated string keys waste bandwidth and trigger serialization overhead on high-frequency remotes. Pack fixed-layout numeric payloads into a Luau `buffer` (which `UnreliableRemoteEvent` and `RemoteEvent` encode compactly):

```lua
--!strict
-- Pack a 3D position + 16-bit yaw (14 bytes total)
local function packPose(pos: Vector3, yaw: number): buffer
    local buf = buffer.create(14)
    buffer.writef32(buf, 0, pos.X)
    buffer.writef32(buf, 4, pos.Y)
    buffer.writef32(buf, 8, pos.Z)
    buffer.writei16(buf, 12, math.clamp(math.round(yaw * 1000), -32768, 32767))
    return buf
end

-- Server: validate exact buffer length before reading
local function unpackPose(raw: unknown): (Vector3?, number?)
    if typeof(raw) ~= "buffer" or buffer.len(raw) ~= 14 then
        return nil, nil
    end
    local x = buffer.readf32(raw, 0)
    local y = buffer.readf32(raw, 4)
    local z = buffer.readf32(raw, 8)
    if x ~= x or y ~= y or z ~= z or math.abs(x) == math.huge or math.abs(y) == math.huge or math.abs(z) == math.huge then
        return nil, nil
    end
    local yaw = buffer.readi16(raw, 12) / 1000
    return Vector3.new(x, y, z), yaw
end
```

Always check `buffer.len(raw)` before calling `buffer.read*`—reading past the buffer end throws an error.

## RemoteFunction (request-response)

Yields the caller until the handler returns. Use sparingly for infrequent client → server queries (for example, fetching server-only subscription status).

> **Critical warning:** Avoid `RemoteFunction:InvokeClient`. A malicious or disconnected client can hang the server coroutine indefinitely. Use `RemoteEvent:FireClient` instead.

Wrap `OnServerInvoke` bodies in `pcall` so internal server errors do not propagate raw stack details to clients.

## BindableEvent and BindableFunction

Same-side communication only (server-to-server or client-to-client). Bindables never cross the network boundary and pass tables by copy (not reference), so avoid pushing large tables through them every frame—use pure Luau signal modules for high-frequency same-side events.

## Argument sanitization

Every argument arriving from a client has type `unknown` at runtime regardless of Luau annotations. Validate type, finiteness, bounds, ancestry, and allowlisted keys:

```lua
--!strict
local function isFiniteNumber(value: unknown): boolean
    return typeof(value) == "number" and value == value and math.abs(value) ~= math.huge
end

local function sanitizeRange(value: unknown, min: number, max: number): number?
    if not isFiniteNumber(value) then
        return nil
    end
    return math.clamp(value :: number, min, max)
end

local function sanitizeInstance(value: unknown, expectedClass: string, ancestor: Instance): Instance?
    if typeof(value) ~= "Instance" or not value:IsA(expectedClass) then
        return nil
    end
    if not value:IsDescendantOf(ancestor) then
        return nil
    end
    return value
end

local ALLOWED_KEYS: { [string]: boolean } = { Name = true, Slot = true }
local function sanitizeTable(raw: unknown): { [string]: unknown }
    if typeof(raw) ~= "table" then
        return {}
    end
    local clean: { [string]: unknown } = {}
    for key, val in raw :: { [unknown]: unknown } do
        if typeof(key) == "string" and ALLOWED_KEYS[key] then
            clean[key] = val
        end
    end
    return clean
end
```

A client-supplied `Instance` can point to any replicated instance (including other players' characters or map parts). Always re-verify class, ancestry, and player permission on the server.

## Organization

1. Place Remote definitions in a dedicated `ReplicatedStorage/Remotes` folder (or generate them in one server bootstrap module).
2. Wrap raw `FireServer` / `OnServerEvent` calls behind typed client/server modules so schema changes stay localized.
3. Keep payloads small: send compact IDs or `buffer` packets instead of full inventories or long strings.
