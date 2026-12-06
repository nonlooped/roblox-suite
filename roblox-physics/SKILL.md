---
name: roblox-physics
description: "Build or debug Roblox vehicles, mechanisms, and moving objects. Use for assemblies, mechanical or mover constraints, network ownership, collision filtering, and simulation performance."
last_reviewed: 2026-12-06
---

# roblox-physics

**Official sources:**
- https://create.roblox.com/docs/en-us/physics
- https://create.roblox.com/docs/en-us/physics/assemblies
- https://create.roblox.com/docs/en-us/physics/mechanical-constraints
- https://create.roblox.com/docs/en-us/physics/mover-constraints
- https://create.roblox.com/docs/en-us/physics/network-ownership
- https://create.roblox.com/docs/en-us/physics/adaptive-timestepping
- https://create.roblox.com/docs/en-us/physics/units
- https://create.roblox.com/docs/en-us/workspace/collisions

Use **mechanical constraints** to join parts and **mover constraints** to apply forces or velocity targets. Never use deprecated `BodyMover` classes (`BodyPosition`, `BodyGyro`, `BodyVelocity`, `BodyAngularVelocity`, `BodyForce`, `BodyThrust`, `RocketPropulsion`) in new code, and avoid setting `CFrame` every frame on dynamic physics objects.

## Assemblies and anchoring

An **assembly** is one or more parts connected by rigid welds (`WeldConstraint`, `RigidConstraint`) simulated as one rigid body (`AssemblyLinearVelocity`, `AssemblyAngularVelocity`, `AssemblyCenterOfMass`, `AssemblyMass`, `AssemblyRootPart`).
- Root-part priority: anchored > non-massless > higher `RootPriority` > size/name heuristics.
- **Anchor only the root part** to anchor an assembly; anchoring multiple parts splits the assembly.
- Use `BasePart:ApplyImpulse` / `ApplyAngularImpulse` or constraints instead of setting velocity directly.

## Constraints at a glance

- **Mechanical** (connect `Attachment`s/`Bone`s, except `WeldConstraint`/`NoCollisionConstraint` which use `Part0`/`Part1`): `WeldConstraint`, `RigidConstraint`, `HingeConstraint` (Motor/Servo), `PrismaticConstraint`, `CylindricalConstraint`, `SpringConstraint`, `TorsionSpringConstraint`, `BallSocketConstraint`, `UniversalConstraint`, `RopeConstraint`, `RodConstraint`, `PlaneConstraint`, `NoCollisionConstraint`. See [mechanical-constraints.md](references/mechanical-constraints.md).
- **Mover** (BodyMover replacements): `AlignPosition` (`BodyPosition`), `AlignOrientation` (`BodyGyro`), `LinearVelocity` (`BodyVelocity`), `AngularVelocity` (`BodyAngularVelocity`), `VectorForce` (`BodyForce`/`BodyThrust`), `LineForce` + `AlignOrientation` (`RocketPropulsion`), `Torque`, `AnimationConstraint`. See [mover-constraints.md](references/mover-constraints.md).

## Collisions, ownership, and stepping

- **Collision groups:** Configure per `WorldRoot` (`workspace:RegisterCollisionGroup`, `CollisionGroupSetCollidable`, `BasePart.CollisionGroup`); `PhysicsService` collision-group methods are deprecated. `CanCollide`, `CanTouch`, and `CanQuery` are physics/query flags, **not** confidentiality controls. See [collisions-and-filtering.md](references/collisions-and-filtering.md).
- **Network ownership:** Anchored parts are server-owned; unanchored parts auto-assign to nearby clients. Assign driver ownership on vehicles with `BasePart:SetNetworkOwner(player)` (server-only, applies to the entire connected mechanism) and reset with `SetNetworkOwnershipAuto()`. Never trust `Touched` events from client-owned parts for authoritative damage or scoring. For cheat-resistant competitive physics, consider Engine Server Authority (`Workspace.AuthorityMode = Enum.AuthorityMode.Server`; see [roblox-networking](../roblox-networking/SKILL.md)). See [network-ownership.md](references/network-ownership.md).
- **Sleep & stepping:** Still assemblies sleep to save CPU (visualize with **Awake parts**). `Workspace.PhysicsSteppingMethod`: **Fixed** (240 Hz, default for racing/destruction/tanks) vs **Adaptive** (60/120/240 Hz islands for up to ~2.5× CPU savings in mixed scenes).
- **Units:** 1 stud = 28 cm; 1 RMU = 21.952 kg; Classic gravity = 196.2 studs/s², Realistic = 35 studs/s². See [units-and-physical-properties.md](references/units-and-physical-properties.md).

## Scripts

- `scripts/VehicleController.lua`: experimental chassis with `HingeConstraint` steering/drive, client ownership, and server validation.
- `scripts/DoorHinge.lua`: experimental servo door with angle limits.
- `scripts/PlatformMover.lua`: experimental `AlignPosition` + `AlignOrientation` waypoint platform.
- `scripts/Suspension.lua`: experimental `SpringConstraint` suspension setup.

<!-- catalog:references:start -->
## Reference index

- [collisions-and-filtering.md](references/collisions-and-filtering.md): Configure collision groups, touch events, or spatial query filters.
- [mechanical-constraints.md](references/mechanical-constraints.md): Connect parts with hinges, springs, ropes, or other mechanical constraints.
- [mover-constraints.md](references/mover-constraints.md): Apply forces or velocity targets, or migrate BodyMover code.
- [network-ownership.md](references/network-ownership.md): Assign physics simulation to the server or a player and debug ownership.
- [units-and-physical-properties.md](references/units-and-physical-properties.md): Tune mass, density, friction, force, or simulation stepping.
<!-- catalog:references:end -->
