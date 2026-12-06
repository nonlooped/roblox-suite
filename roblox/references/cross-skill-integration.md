---
read_when: "Combine purchases with persistence, or animation with effects and UI"
last_reviewed: 2026-12-06
---

# Cross-skill integration patterns

## Monetization + DataStores + Networking

- Client prompts pass/product/subscription purchase ([roblox-gamepasses](../../roblox-gamepasses/SKILL.md)).
- Server verifies paid ownership (`GetPassOwnershipAsync(...).Owned`) or fulfills receipts (`ProcessReceipt` / `BindReceiptHandler`), and persists any one-time award atomically with its deduplication key via `UpdateAsync` ([roblox-datastores](../../roblox-datastores/SKILL.md)).
- Recheck active pass/subscription access at point of use; never persist active trials or treat client Remotes as proof of purchase ([roblox-networking](../../roblox-networking/SKILL.md)).

## Animation + VFX + Audio + UI

- Author named markers (`GetMarkerReachedSignal`) on animations ([roblox-animation](../../roblox-animation/SKILL.md)) to fire local client VFX bursts (`Emit()` on a rig `Attachment`; [roblox-vfx](../../roblox-vfx/SKILL.md)), audio cues ([roblox-audio](../../roblox-audio/SKILL.md)), and UI feedback tweens ([roblox-user-interfaces](../../roblox-user-interfaces/SKILL.md)).
- Always validate gameplay outcomes (damage windows, hitboxes, stamina) on the server—markers are presentation cues, not authority.
- For 3D shop/inventory previews in UI, use a `ViewportFrame` (remember 3D `ParticleEmitter`, `Beam`, `Trail`, and `Light` do not render inside `ViewportFrame`; overlay 2D UI particles instead).

## Cross-system profiling

Profile animations, particles, audio effects, and transparent UI **together** on low-end mobile devices with MicroProfiler and Scene Analysis ([roblox-testing](../../roblox-testing/SKILL.md))—each subsystem may look cheap alone while their combined fill-rate and worker-thread time exceed the 16.67 ms budget.
