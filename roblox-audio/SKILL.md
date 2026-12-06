---
name: roblox-audio
description: "Build or debug Roblox music, spatial audio, effects, text-to-speech, and speech-to-text. Use for audio graphs, asset permissions, playback problems, or migration from Sound."
last_reviewed: 2026-12-06
---

# roblox-audio

**Official sources:**
- https://create.roblox.com/docs/en-us/audio/objects
- https://create.roblox.com/docs/en-us/audio/effects
- https://create.roblox.com/docs/en-us/reference/engine/classes/AudioPlayer
- https://create.roblox.com/docs/en-us/reference/engine/classes/AudioEmitter
- https://create.roblox.com/docs/en-us/reference/engine/classes/AudioListener
- https://create.roblox.com/docs/en-us/reference/engine/classes/SoundService

Use the **modular audio graph** (`AudioPlayer` → `Wire` → effects → `AudioDeviceOutput` or `AudioEmitter`) for new work. Keep working legacy `Sound`/`SoundGroup` code unless you need routing, custom attenuation curves, acoustic simulation, or TTS/STT.

## Choose a system and topology

- **2D (non-directional music/UI):** `AudioPlayer` → `Wire` → `AudioDeviceOutput` (under `SoundService`).
- **3D (positional):** `AudioPlayer` → `Wire` → `AudioEmitter` (parented to the 3D `BasePart`/`Attachment`), picked up by an `AudioListener` → `Wire` → `AudioDeviceOutput`. Set `SoundService.ListenerLocation` to `Camera` or `Character` (auto-creates `AudioDeviceOutput` at runtime).
- **Shared buses & effects:** Wire multiple `AudioPlayer`s into one `AudioFader` (music/SFX buses) or effect (`AudioEqualizer`, `AudioCompressor`, `AudioReverb`, `AudioFilter`, `AudioLimiter`, etc.).
- **Legacy boundary:** `SoundService.AmbientReverb`, `DopplerScale`, `DistanceFactor`, and `RespectFilteringEnabled` affect **only legacy `Sound`**, never the audio graph.

Read [audio-graph-vs-sound.md](references/audio-graph-vs-sound.md) for the capability matrix, legacy `Sound` reference, and migration steps.

## Key APIs and gotchas

- **`AudioPlayer` control:** `:Play(atTime?)`, `:Stop(atTime?)`, `:Cancel(actionId)` (schedule against `SoundService:GetMixerTime()` for sample-accurate beat sync), `TimePosition` (seek), `Volume` (tweenable with `TweenService`), `Looping`, `PlaybackSpeed`, `IsReady`, `:GetWaveformAsync(...)`. (`AudioPlayer` has no `:Pause()`, `:SeekTime()`, or `TimeVolume`—use `TimePosition` and `Volume`.)
- **Attenuation:** `AudioEmitter.DistanceAttenuationMode`: `Custom` (uses `DistanceAttenuation` `NumberSequence`) vs preset modes (`Inverse`, `Linear`, etc., using `DistanceAttenuationBounds` default `[4, 10000]` and ignoring the custom curve). Set directional falloff with `SetAngleAttenuation({ [angleDeg] = volume })`; inspect combined audibility with `emitter:GetAudibilityFor(listener)`.
- **Acoustic simulation (occlusion/diffraction/reverb):** Requires `SoundService.AcousticSimulationEnabled = true` **and** `AcousticSimulationEnabled = true` on both `AudioEmitter` and `AudioListener` (the per-instance property is hidden in Properties unless `SoundService.AcousticSimulationEnabled` is `true`). Profile carefully on mobile.
- **TTS & STT:** `AudioTextToSpeech` (≤ 300 chars; English voices 1–11 plus locale male/female pairs 101–1002; `:WaitForSpeechReady()`) wires like `AudioPlayer`. `AudioSpeechToText` wires from `AudioDeviceInput` (`VoiceChatService.UseAudioApi = Enabled`, auto-detects 17 languages; disable `EnableDefaultVoice` if transcribing without broadcasting voice).
- **Client playback & permissions:** Audio mixes locally on each client; trigger one-shot SFX locally via client events and never trust client audio state for gameplay. Preload music/common SFX via `ContentProvider:PreloadAsync`, pool frequent one-shot players, and verify third-party Creator Store asset permissions (post-2022 private audio will not play).

Read [audio-effects.md](references/audio-effects.md) for the effect catalog, chaining order, ducking, and attenuation tuning.

## Scripts

- `scripts/AudioBus.lua`: experimental music/SFX bus helper using `AudioFader` for independent volume and music ducking.

<!-- catalog:references:start -->
## Reference index

- [audio-effects.md](references/audio-effects.md): Route effects, mix audio buses, duck music, or tune attenuation.
- [audio-graph-vs-sound.md](references/audio-graph-vs-sound.md): Choose an audio system or migrate legacy Sound code.
<!-- catalog:references:end -->
