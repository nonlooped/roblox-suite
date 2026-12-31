---
read_when: "Check code for deprecated, legacy, or nonexistent Engine APIs"
last_reviewed: 2026-12-10
---

# Deprecated and hallucinated Engine APIs

Sources: [Engine API Reference](https://create.roblox.com/docs/reference/engine), [engine index](https://create.roblox.com/docs/reference/engine/llms.txt), and official `luau-lsp` Roblox type definitions (`https://luau-lsp.pages.dev/type-definitions/globalTypes.None.d.luau`).

Two lists matter in an audit:

- **Deprecated:** the member exists and runs, but the reference marks it deprecated. Severity depends on behavior. A deprecated call that yields unpredictably (`wait`), silently returns stale data, or is scheduled for removal is a real bug; a renamed alias is a low-severity cleanup.
- **Nonexistent (hallucinated):** the member is absent from the API. The script errors the first time that line runs, which can be far from load time (inside a purchase handler, a rare branch, or a shutdown path). Treat as high severity when the line sits on a monetization, save, or security path.

## Mechanical detection

Prefer the type checker over regex. From a Rojo repo:

```sh
rojo sourcemap default.project.json --output sourcemap.json
luau-lsp analyze --platform roblox \
  --definitions:@roblox=types/globalTypes.None.d.luau \
  --sourcemap sourcemap.json src
```

Use the audited project's own project file and source directory with the current Roblox definitions (`https://luau-lsp.pages.dev/type-definitions/globalTypes.None.d.luau`, or a vendored copy in the repo). Read the output for:

- `Key 'X' not found in class 'Y'` or `Key 'X' not found in table`: likely nonexistent member. Confirm the receiver type is what you think it is; `any`-typed values suppress this error, so untyped code hides hallucinations.
- Deprecation lint warnings (`DeprecatedApi`): the definitions carry `@deprecated` and `@[deprecated {use = "..."}]` annotations; the `use` hint names the replacement.

When the checker cannot run (live Studio place, no sourcemap), check one member at a time against the definitions file:

```sh
grep -n -B1 "function UserOwnsGamePassAsync\b" types/globalTypes.None.d.luau
```

A preceding `@deprecated` or `@[deprecated ...]` line marks deprecation. No match in the right class means the member does not exist at `None` security. Properties that are only settable in Studio Properties (for example `Workspace.SignalBehavior`, `Workspace.SandboxedInstanceMode`, `Workspace.PlayerCharacterDestroyBehavior`, `ServerScriptService.LoadStringEnabled`) are absent from the class body because scripts cannot access them; their enums are still declared. Do not report those as hallucinated in project or `.rbxlx` files, only in runtime scripts that try to set them.

The definitions do not mark every docs-deprecated member. Several `TeleportService` methods and the legacy `BodyMover` classes appear without annotations; the Creator Hub and this suite's specialist skills treat them as deprecated or legacy. Check the reference page before downgrading a finding because the types file is silent.

## Deprecated members verified in the vendored definitions

| Deprecated | Replacement | Audit note |
| --- | --- | --- |
| `wait`, `Wait`, `delay`, `Delay`, `spawn` | `task.wait`, `task.delay`, `task.spawn` / `task.defer` | Legacy scheduler throttles and can defer resumption. `while wait() do` loops are also a performance smell. |
| `Instance:Remove` | `Instance:Destroy` | `Remove` only unparents; connections and the instance stay alive. Memory finding, not just style. |
| `Instance:clone`, `Object:isA`, `Instance:children`, other lowercase aliases | `Clone`, `IsA`, `GetChildren` | Low severity. |
| `CFrame:inverse`, `CFrame:lerp`, `CFrame:components`, `pointToObjectSpace`, `pointToWorldSpace` (lowercase) | PascalCase equivalents (`Inverse`, `Lerp`, `GetComponents`, `PointToObjectSpace`, `PointToWorldSpace`) | Low severity. |
| `WorldRoot:FindPartOnRay`, `FindPartOnRayWithIgnoreList`, `FindPartOnRayWithWhitelist` | `WorldRoot:Raycast` with `RaycastParams` | Old calls take a `Ray` and return a tuple; ports often get filtering wrong. |
| `WorldRoot:FindPartsInRegion3` (and the related Region3 variants) | `GetPartBoundsInBox`, `GetPartBoundsInRadius`, `GetPartsInPart` with `OverlapParams` | |
| `Enum.RaycastFilterType.Blacklist` / `Whitelist` | `Exclude` / `Include` | Absent from the vendored enum, which lists only `Exclude` and `Include`. |
| `Humanoid:LoadAnimation`, `AnimationController:LoadAnimation`, `Humanoid:GetPlayingAnimationTracks` | `Animator:LoadAnimation`, `Animator:GetPlayingAnimationTracks` | Load through the character's `Animator`; see roblox-animation. |
| `Player:LoadCharacter` | `Player:LoadCharacterAsync` | |
| `Player:IsInGroup` | `Player:IsInGroupAsync` | Yields; wrap in `pcall`. |
| `Player:GetRankInGroup`, `GetRoleInGroup`, `GetRankInGroupAsync`, `GetRoleInGroupAsync` | `GroupService:GetRolesInGroupAsync(userId, groupId)` | Admin gates built on these deserve a security read as well as a migration note. |
| `Player:GetFriendsOnline` | `Player:GetFriendsOnlineAsync` | |
| `BadgeService:AwardBadge`, `UserHasBadge`, `CheckUserBadgesAsync` | `AwardBadgeAsync`, `UserHasBadgeAsync`, `GetUserBadgesAsync` | `GetUserBadgesAsync` returns dictionaries with `BadgeId` and `AwardedDate`, not a list of IDs. |
| `MarketplaceService:GetProductInfo` | `GetProductInfoAsync` | |
| `MarketplaceService:PlayerOwnsAsset` | `PlayerOwnsAssetAsync` | |
| `GlobalDataStore:OnUpdate` | `MessagingService` for cross-server notifications | |
| `DataStore:RemoveVersionAsync` | Write a new current value; see roblox-datastores versioning | |
| `TeleportService:ReserveServerAsync` | `TeleportOptions.ReservedServerId` with `HttpService:GenerateGUID(false)` | Docs also deprecate `ReserveServer`, `Teleport`, `TeleportPartyAsync`, `TeleportToPlaceInstance`, `TeleportToPrivateServer`, `TeleportToSpawnByName`; the types file does not annotate them. See roblox-teleport. |
| `TextFilterResult:GetChatForUserAsync` | `TextChatService` handles chat filtering | `GetNonChatStringForBroadcastAsync` / `GetNonChatStringForUserAsync` remain current for non-chat text. |
| `Chat:FilterStringForPlayerAsync` | `TextService:FilterStringAsync` | Legacy `Chat` service code generally migrates to `TextChatService`. |
| `Model:SetPrimaryPartCFrame`, `GetPrimaryPartCFrame`, `GetModelCFrame` | `PVInstance:PivotTo`, `GetPivot`, `Model:GetBoundingBox` | |
| `Model:BreakJoints`, `Model:MakeJoints`, `BasePart:BreakJoints`, `BasePart:MakeJoints` | Create or destroy `WeldConstraint` / joint instances explicitly | |
| `PhysicsService:SetPartCollisionGroup`, `CreateCollisionGroup` | `BasePart.CollisionGroup` (string), `PhysicsService:RegisterCollisionGroup` | `BasePart.CollisionGroupId` is absent from the vendored class. |
| `ContentProvider:Preload` | `ContentProvider:PreloadAsync` | |
| `CollectionService:GetCollection` | `CollectionService:GetTagged` | |
| `collectgarbage("count")`, `stats()`, `Version()`, `ElapsedTime()` | `gcinfo()`, `game:GetService("Stats")`, `version()`, `elapsedTime()` | |
| `BasePart.Velocity`, `RotVelocity` | `AssemblyLinearVelocity`, `AssemblyAngularVelocity` | Absent from the vendored class (hidden deprecated). |
| `BodyVelocity`, `BodyGyro`, `BodyPosition`, other `BodyMover`s | `LinearVelocity`, `AlignOrientation`, `AlignPosition`, other mover constraints | Docs-legacy; see roblox-physics. |
| `TestService:RegisterTestLegacy` | `RegisterTest` / `RegisterSuite` | See roblox-testing. |

Legacy but not deprecated in the definitions: `tick()` (prefer `os.clock()` for durations and `Workspace:GetServerTimeNow()` for synchronized time), `PathfindingService:FindPathAsync` (prefer `CreatePath` + `Path:ComputeAsync` for agent parameters), legacy `Sound` (prefer the audio graph for new work; see roblox-audio).

## Nonexistent members commonly produced by code generators

Each name below was checked against the vendored definitions on 2026-12-10 and is absent from the class named. The right column is the real API.

| Nonexistent | Real API |
| --- | --- |
| `MarketplaceService:PlayerOwnsGamePass`, `UserOwnsGamePass`, `PlayerOwnsGamePassAsync` | `UserOwnsGamePassAsync(userId, passId)` or `GetPassOwnershipAsync(player, passId)` |
| `MarketplaceService:GetGamePassInfo` | `GetProductInfoAsync(passId, Enum.InfoType.GamePass)` |
| `DataStore:SaveAsync`, `LoadAsync`, `GetAsyncWithOptions` | `SetAsync` / `UpdateAsync` / `GetAsync(key, options)` |
| `DataStoreService:GetPlayerDataStore`, `MemoryStoreService:GetDataStore` | `DataStoreService:GetDataStore(name, scope?, options?)`; MemoryStore uses `GetSortedMap` / `GetQueue` / `GetHashMap` |
| `RemoteEvent:FireAllClientsExcept`, `FireClients`, `FireOtherClients` | Loop `Players:GetPlayers()` and call `FireClient`, or `FireAllClients` |
| `Players:GetPlayerByName`, `GetPlayerByUsername`, `FindPlayer` | `Players:FindFirstChild(name)` (fragile), `GetPlayerByUserId`, `GetUserIdFromNameAsync` |
| `Player:GetData`, `Player:SetData` | Server-side tables plus DataStores; attributes for display mirrors |
| `Player:GetUserThumbnailAsync` | `Players:GetUserThumbnailAsync(userId, type, size)` |
| `Humanoid:SetWalkSpeed` | `Humanoid.WalkSpeed` property |
| `Instance:WaitForChildOfClass`, `GetChildrenOfClass`, `GetDescendantsOfClass`, `FindFirstDescendantOfClass`, `WaitForDescendant`, `FindFirstChildOfName` | `FindFirstChildOfClass`, `FindFirstChildWhichIsA(class, recursive?)`, `FindFirstDescendant(name)`, `QueryDescendants(selector)`, or filter `GetDescendants()` |
| `Model:SetPivot` | `PVInstance:PivotTo` |
| `TweenService:Tween` | `TweenService:Create(instance, tweenInfo, goals):Play()` |
| `TextService:FilterString`, `TextChatService:FilterStringAsync` | `TextService:FilterStringAsync(text, fromUserId, context?)` then a `TextFilterResult` getter |
| `HttpService:SetSecret`, `JsonEncode` | Secrets are created in Creator Hub and read with `HttpService:GetSecret`; `JSONEncode` |
| `SoundService:PlaySound`, `SoundService.ListenerLocation`, `Debris:AddItemAsync` | `SoundService:PlayLocalSound(sound)` (client), `SoundService.DefaultListenerLocation`, `AudioPlayer:Play()`; `Debris:AddItem` |
| `AudioPlayer.AssetId`, `AudioPlayer.TimeVolume`, `AudioPlayer:GetWaveform`, `AudioEmitter:GetAudibility`, `AudioTextToSpeech:WaitForSpeechReady`, `AudioAnalyzer.AudioWindowSize` | `AudioPlayer.Asset` (or `AudioContent`), `AudioPlayer.Volume`, `AudioPlayer:GetWaveformAsync(range, samples)`, `AudioEmitter:GetAudibilityFor(listener)`, `AudioTextToSpeech:LoadAsync()`, `AudioAnalyzer.WindowSize` |
| `Workspace.SetNetworkOwnerAuto` | `BasePart:SetNetworkOwner(nil)` to lock server ownership, `BasePart:SetNetworkOwnershipAuto()` to restore automatic ownership |
| `Player:GetGameSessionID` | Not a public member; do not invent session IDs from it |
| `Path.CalculationSecondsTimeout`, `Enum.PathWaypointAction.Climb` | No solver timeout exists; detect climbing with `waypoint.Label == "Climb"` (checked 2026-12-31) |
| `AnimationClipProvider:LoadAnimationClipAsync`, `IKControl.P` | `GetAnimationClipAsync(assetId)`; `IKControl.SmoothTime` and `Weight` (checked 2026-12-31) |
| `SecretsService`, `GuiService.SelectedObjectChanged` | `HttpService:GetSecret(name)`; `GuiService:GetPropertyChangedSignal("SelectedObject")` (checked 2026-12-31) |
| `task.sleep`, `task.yield` | `task.wait`; `coroutine.yield` |

Also check Luau standard library calls that do not exist, such as `table.contains`, `table.keys`, `string.startswith`, `string.trim` (real equivalents: `table.find`, a `pairs` loop, `string.sub`/`string.find` comparisons, `string.match(s, "^%s*(.-)%s*$")`). The type checker reports these; confirm against https://luau.org/library when it cannot run.

## Wrong-signature and wrong-side usage

Nonexistent names are easy; plausible misuse of real APIs is more common and harder to see.

| Pattern | Problem |
| --- | --- |
| `MarketplaceService:UserOwnsGamePassAsync(player, id)` | First argument is a user ID (or `User`), not a `Player`. |
| `GetPassOwnershipAsync(player.UserId, id)` | First argument is a `Player`. |
| `DataStore:GetAsync(key, { UseCache = false })` | Requires a real `DataStoreGetOptions` instance; a plain table throws. |
| `Players.LocalPlayer` in a server `Script` | `nil` on the server. Usually means the script is in the wrong context. |
| `TeleportService:GetLocalPlayerTeleportData()` on the server | Client-only. |
| `HttpService:GetSecret`, `ConfigService`, DataStore, MemoryStore, `BanAsync`, `PromptRobuxTransferAsync` from a client script | Server-only APIs; the call errors or never runs. |
| `MarketplaceService.ProcessReceipt` assigned in a `LocalScript` | Never invoked; purchases are never fulfilled. |
| `RemoteEvent:FireServer` in a server `Script` or `FireClient` in a client script | Wrong direction; errors. |
| `Instance.new("Part", parent)` followed by property writes | Works, but the instance enters the DataModel before its properties are set, so each later write fires change handling and replication work. Set `Parent` last. |
| `game.Players.PlayerAdded:Connect(...)` without handling players already present | Players who joined before the connection are skipped, which shows in Studio solo tests and in late-loading modules. Loop `Players:GetPlayers()` after connecting. |

## Reporting

For each finding, give the exact call site, whether it is deprecated or nonexistent, the evidence (definitions line or reference link), the replacement, and whether the call sits on a security, monetization, or persistence path. Batch purely cosmetic deprecations into one low-severity finding instead of listing each line.
