---
name: roblox-physics
description: "Build or debug Roblox mechanisms, vehicles, assemblies, constraints, spatial queries, and physics ownership. Use for constraints, ControllerManager, shapecasts, collisions, and simulation performance."
last_reviewed: 2026-12-10
---

# roblox-physics

**Official sources:** https://create.roblox.com/docs/physics, https://create.roblox.com/docs/physics/mechanical-constraints, https://create.roblox.com/docs/physics/mover-constraints, https://create.roblox.com/docs/physics/network-ownership, https://create.roblox.com/docs/workspace/collisions

Use mechanical constraints to join parts and mover constraints for forces/velocity targets. Legacy `BodyMover`s are deprecated.

## Assemblies, anchoring, and collisions

- **Assemblies:** rigidly joined parts simulate as one rigid body (`AssemblyRootPart`, `AssemblyMass`, `AssemblyCenterOfMass`, `AssemblyLinearVelocity`, `AssemblyAngularVelocity`). Prefer constraints or `ApplyImpulse` over writing velocities or `CFrame` every frame.
- **Anchoring:** anchoring a single root part anchors the whole assembly; anchoring multiple parts in one assembly splits it.
- **Collisions:** use `Workspace:RegisterCollisionGroup` + `BasePart.CollisionGroup` or `NoCollisionConstraint`. `CanCollide` (physics), `CanTouch` (`Touched`), and `CanQuery` (raycasts/shapecasts/overlaps) are independent toggles.
- **Spatial queries:** use `WorldRoot:Raycast`, `Spherecast`, `Blockcast`, and `Shapecast` with `RaycastParams`. Shapecasts ignore parts already overlapping the starting volume, so pair with `GetPartBoundsInBox` / `GetPartBoundsInRadius` / `GetPartsInPart` (`OverlapParams`) when start-overlaps matter.

## Constraints and physics characters

- **Mechanical constraints** connect `Attachment`s (or `Bone`s), except `WeldConstraint` and `NoCollisionConstraint` (`Part0`/`Part1`): `RigidConstraint`, `HingeConstraint` (motor/servo), `PrismaticConstraint`, `CylindricalConstraint`, `SpringConstraint`, `TorsionSpringConstraint`, `BallSocketConstraint`, `UniversalConstraint`, `RopeConstraint`, `RodConstraint`, `PlaneConstraint`.
- **Mover constraints** (replacements for legacy `BodyMover`s):
  - `BodyPosition` → `AlignPosition` · `BodyGyro` → `AlignOrientation` · `BodyVelocity` → `LinearVelocity`
  - `BodyAngularVelocity` → `AngularVelocity` · `BodyForce`/`BodyThrust` → `VectorForce` · `RocketPropulsion` → `LineForce` + `AlignOrientation`
  - Plus `Torque`, `LineForce`, and `AnimationConstraint`.
- **Physics-based characters:** use `ControllerManager` with `GroundController`, `AirController`, `ClimbController`, `SwimController`, and `ControllerPartSensor` (for ground/climb detection) when building custom physics characters instead of hacking `Humanoid` physics.

## Ownership, stepping, sleep, and units

- **Network ownership:** anchored parts are always server-owned; unanchored parts auto-assign by proximity and capacity. `BasePart:SetNetworkOwner(player | nil)` assigns the whole connected assembly (`SetNetworkOwnershipAuto()` restores automatic assignment). Validate gameplay outcomes from client-owned parts (vehicles, projectiles) on the server rather than trusting `Touched` or positions.
- **Sleep & stepping:** still assemblies sleep to save CPU; actuated joints get stricter thresholds (inspect with Studio **Awake parts**). `Workspace.PhysicsSteppingMethod`: `Fixed` (240 Hz, best for racing/vehicles/destruction) vs `Adaptive` (60/120/240 Hz islands).
- **Units:** 1 stud = 28 cm, 1 RMU = 21.952 kg, classic gravity = 196.2 studs/s², realistic gravity = 35 studs/s².

<!-- catalog:references:start -->
## Reference index

- [collisions-and-filtering.md](references/collisions-and-filtering.md): Configure collision groups, touch events, or spatial query filters.
- [mechanical-constraints.md](references/mechanical-constraints.md): Connect parts with hinges, springs, ropes, or other mechanical constraints.
- [mover-constraints.md](references/mover-constraints.md): Apply forces or velocity targets, or migrate BodyMover code.
- [network-ownership.md](references/network-ownership.md): Assign physics simulation to the server or a player and debug ownership.
- [units-and-physical-properties.md](references/units-and-physical-properties.md): Tune mass, density, friction, force, or simulation stepping.
<!-- catalog:references:end -->
