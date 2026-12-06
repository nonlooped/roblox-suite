---
read_when: "Connect parts with hinges, springs, ropes, or other mechanical constraints"
last_reviewed: 2026-12-06
---

# Mechanical constraints

**Official source:** https://create.roblox.com/docs/en-us/physics/mechanical-constraints

All mechanical constraints connect two `Attachment`s (or `Bone`s) except `WeldConstraint` and `NoCollisionConstraint`, which connect `Part0` and `Part1`. Attachment `Axis` (yellow arrow) defines the primary rotation/slide axis; `SecondaryAxis` defines orientation.

## Reference table

| Constraint | Behavior & tuning |
| --- | --- |
| `WeldConstraint` | Rigid `Part0`/`Part1` lock; deactivates if both parts are anchored in separate assemblies |
| `RigidConstraint` | Attachment/`Bone`-based rigid weld (supports skinned meshes) |
| `HingeConstraint` | Single-axis rotation; `Motor` (`AngularVelocity`, `MotorMaxTorque`) or `Servo` (`TargetAngle`, `AngularSpeed`, `ServoMaxTorque`); `LimitsEnabled` (`LowerAngle`/`UpperAngle`/`Restitution`). Align both attachments' `Axis` |
| `PrismaticConstraint` | Single-axis slide, no rotation; `Motor`/`Servo` + `LimitsEnabled` for elevators/pistons |
| `CylindricalConstraint` | Combined slide + rotation with independent linear and angular actuators |
| `SpringConstraint` | Spring-damper (`FreeLength`, `Stiffness`, `Damping`, `MinLength`/`MaxLength`) |
| `TorsionSpringConstraint` | Rotational spring torque |
| `BallSocketConstraint` | Free 3-axis rotation at a point with optional cone/twist limits |
| `UniversalConstraint` | Keeps two axes perpendicular (drive shafts) |
| `RopeConstraint` | Max distance `Length`; optional `WinchEnabled` motorized length |
| `RodConstraint` | Fixed separation distance with optional tilt limits |
| `PlaneConstraint` | Restricts motion to attachment's plane |
| `NoCollisionConstraint` | Disables collision between `Part0` and `Part1` only |

## Actuator tuning and Studio visualization

- Actuators: `None` (passive), `Motor` (target velocity), `Servo` (target angle/position; stricter sleep threshold than passive joints).
- Debug orientation and root parts in Studio via **Show Welds** (`Alt+W` / `⌥+W`), **Show Constraint Details** (`Alt+D` / `⌥+D`), and Visualization Options (**Assemblies**, **Mechanisms**, **Awake parts**).

```lua
--!strict
-- Powered servo door
local hinge = script.Parent:WaitForChild("HingeConstraint") :: HingeConstraint
hinge.ActuatorType = Enum.ActuatorType.Servo
hinge.ServoMaxTorque = 5000
hinge.AngularSpeed = 2
hinge.TargetAngle = 90
```
