---
read_when: "Tune mass, density, friction, force, or simulation stepping"
last_reviewed: 2026-12-06
---

# Units and physical properties

**Official sources:**
- https://create.roblox.com/docs/en-us/physics/units
- https://create.roblox.com/docs/en-us/physics/adaptive-timestepping

## Roblox units to metric

| Quantity | Roblox unit | Metric equivalent |
| --- | --- | --- |
| Length | 1 stud | 28 cm |
| Mass | 1 RMU | 21.952 kg |
| Time | 1 second | 1 second |
| Water density | 1 RMU/stud³ | 1 g/cm³ |
| Velocity | 3.57 studs/s | 1 m/s |
| Force | 0.163 Rowtons (RMU·stud/s²) | 1 N |
| Torque | 0.581 Rowton·studs | 1 N·m |
| Spring stiffness / damping | 0.0456 RMU/s² / 0.0456 RMU/s | 1 N/m / 1 N·s/m |

**Gravity presets:** Classic (default) = `196.2` studs/s² (54.936 m/s²), Action = `75` studs/s², Realistic = `35` studs/s² (9.8 m/s²).

## CustomPhysicalProperties limits

| Property | Range |
| --- | --- |
| `Density` | `0.0001` – `100` RMU/stud³ |
| `Friction` / `FrictionWeight` | `0.0` – `2.0` / `0.0` – `100` |
| `Elasticity` / `ElasticityWeight` | `0.0` – `1.0` / `0.0` – `100` |

```lua
--!strict
part.CustomPhysicalProperties = PhysicalProperties.new(0.7, 0.3, 0.5, 1.0, 1.0)
-- Set to nil to revert to Material defaults
```

## Physics stepping (`Workspace.PhysicsSteppingMethod`)

- **Fixed (240 Hz, default):** Best for vehicles, destruction, tanks, or scenes where most parts require 240 Hz stability.
- **Adaptive (60/120/240 Hz islands):** Up to ~2.5× physics CPU savings in varied scenes; inspect island frequencies in MicroProfiler.
