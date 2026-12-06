---
read_when: "Apply forces or velocity targets, or migrate BodyMover code"
last_reviewed: 2026-12-06
---

# Mover constraints

**Official source:** https://create.roblox.com/docs/en-us/physics/mover-constraints

Mover constraints replace deprecated `BodyMover` objects and operate on `Attachment`s.

## BodyMover migration table

| Deprecated `BodyMover` | Modern mover constraint | Notes |
| --- | --- | --- |
| `BodyPosition` | `AlignPosition` | `OneAttachment` or `TwoAttachment`; `ForceLimitMode` (`Magnitude` / `PerAxis`) |
| `BodyGyro` | `AlignOrientation` | `AlignType` (`AllAxes`, `PrimaryAxisParallel`, `PrimaryAxisPerpendicular`); `LookAtPosition` |
| `BodyVelocity` | `LinearVelocity` | `VelocityConstraintMode` (`Vector`, `Line`, `Plane`); applies force to maintain speed |
| `BodyAngularVelocity` | `AngularVelocity` | Constant rad/s around `RelativeTo` frame |
| `BodyForce` / `BodyThrust` | `VectorForce` | Constant force relative to world or attachment |
| `RocketPropulsion` | `LineForce` + `AlignOrientation` | Follow + face target |
| — | `Torque` | Constant torque about assembly center of mass |
| — | `LineForce` | Force along line between two attachments (optional `InverseSquareLaw`) |
| — | `AnimationConstraint` | Animation-driven transform (`IsKinematic`, `MaxForce`, `MaxTorque`) |

## Key tuning notes

- Set `RigidityEnabled = false` on `AlignPosition` / `AlignOrientation` when you want bounded physical response (`MaxForce`/`MaxTorque`, `MaxVelocity`/`MaxAngularVelocity`, `Responsiveness`) instead of infinite-stiffness snapping.
- Set `ApplyAtCenterOfMass = true` on `AlignPosition`/`VectorForce`/`LineForce` to avoid unintended rotational torque.
- Enable `ReactionForceEnabled` when Newton's third law should push back on `Attachment1`.
- For a one-shot velocity kick (knockback, jump pad), use `BasePart:ApplyImpulse` instead of creating a temporary `LinearVelocity`.

```lua
--!strict
local alignPos = script.Parent:WaitForChild("AlignPosition") :: AlignPosition
alignPos.Mode = Enum.PositionAlignmentMode.OneAttachment
alignPos.RigidityEnabled = false
alignPos.MaxForce = 100000
alignPos.MaxVelocity = 50
alignPos.Responsiveness = 50
alignPos.Position = Vector3.new(0, 10, 0)
```
