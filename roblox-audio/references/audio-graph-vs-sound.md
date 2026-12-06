---
read_when: "Choose an audio system or migrate legacy Sound code"
last_reviewed: 2026-12-06
---

# Audio graph vs legacy Sound

**Official sources:**
- https://create.roblox.com/docs/en-us/audio/objects
- https://create.roblox.com/docs/en-us/reference/engine/classes/Sound
- https://create.roblox.com/docs/en-us/reference/engine/classes/SoundService

Use the **audio graph** for new systems requiring mixing buses, shared effects, custom distance/angle attenuation, acoustic simulation, microphone capture (`AudioDeviceInput` + `SetUserIdAccessList`/`AccessType`), TTS, or STT. Keep existing working `Sound` code for trivial 2D/3D one-shots where graph routing adds no value.

## Capability comparison

| Capability | Legacy `Sound` | Audio graph |
| --- | --- | --- |
| 2D audio | `Sound` outside `BasePart`/`Attachment` | `AudioPlayer` → `Wire` → `AudioDeviceOutput` |
| 3D positional | `Sound` under `BasePart`/`Attachment` | `AudioPlayer` → `Wire` → `AudioEmitter` (under part/attachment) |
| Distance rolloff | `RollOffMode`, `RollOffMinDistance`, `RollOffMaxDistance`, `EmitterSize` | `DistanceAttenuation` curve (`Custom`) or `DistanceAttenuationMode` + `DistanceAttenuationBounds` |
| Mixing & effects | `SoundGroup` + `SoundEffect` subclasses | `AudioFader` + modular `Audio*` effects (many sources → one effect) |
| Reverb & acoustics | `SoundService.AmbientReverb` (legacy only) | `AudioReverb` or `SoundService.AcousticSimulationEnabled` + emitter/listener flags |
| TTS / STT / mic | Unavailable | `AudioTextToSpeech`, `AudioSpeechToText`, `AudioDeviceInput` |

## Text-to-speech voice IDs

`AudioTextToSpeech` supports English voices `1`–`11` and locale male (odd) / female (even) pairs: Spanish `101`–`102`, German `201`–`202`, Italian `301`–`302`, French `401`–`402`, Mandarin Chinese `501`–`502`, Hindi `601`–`602`, Japanese `701`–`702`, Arabic `801`–`802`, Korean `901`–`902`, Portuguese `1001`–`1002`. Wait for readiness with `:WaitForSpeechReady()`.

## Migration checklist (`Sound` → audio graph)

Both systems coexist in the same experience, but `SoundService` settings do not cross over (`AmbientReverb`/`DopplerScale`/`DistanceFactor` affect legacy `Sound` only; `AcousticSimulationEnabled`/`ListenerLocation` affect the graph only):

1. Replace each world `Sound` with `AudioPlayer` + `Wire` + `AudioEmitter` on the same part/attachment.
2. Replace `SoundGroup` volume control with an `AudioFader` bus.
3. Replace `SoundEffect` children with wired `Audio*` effects in the signal chain.
4. Redesign attenuation curves by ear—legacy `RollOffMode` does not map 1:1 to `DistanceAttenuation`.
