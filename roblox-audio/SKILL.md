---
name: roblox-audio
description: "Build or debug Roblox audio graphs, 3D spatial audio, effects, TTS/STT, and legacy Sound migration. Use for AudioPlayer, AudioEmitter, AudioListener, Wire, AudioFader, or asset permissions."
last_reviewed: 2026-12-10
---

# roblox-audio

**Official sources:** https://create.roblox.com/docs/en-us/audio/objects, https://create.roblox.com/docs/en-us/audio/effects, https://create.roblox.com/docs/en-us/reference/engine/classes/AudioPlayer, https://create.roblox.com/docs/en-us/reference/engine/classes/AudioEmitter, https://create.roblox.com/docs/en-us/reference/engine/classes/SoundService

Use the modular audio graph (`AudioPlayer`, `AudioEmitter`, `AudioListener`, `AudioDeviceOutput`, `Wire`, `Audio*` effects) for new work; keep legacy `Sound` only for trivial one-shots or existing working code.

## Core graph wiring and exact API names

- **2D audio:** `AudioPlayer` → `Wire` (`SourceInstance` → `TargetInstance`) → `AudioDeviceOutput` (parented under `SoundService`).
- **3D audio:** `AudioPlayer` → `Wire` → `AudioEmitter` (parented to a `BasePart` or `Attachment`, whose position/orientation drives emission), plus `AudioListener` → `Wire` → `AudioDeviceOutput`. Set `SoundService.DefaultListenerLocation` (`Enum.ListenerLocation.Camera` or `Character`) for an auto-managed listener and output.
- **Frequently hallucinated API names (use the real members):**
  - `AudioPlayer.Asset` (ContentId, or `AudioContent: Content`), not `AssetId`.
  - `AudioPlayer.Volume` (number, tweenable directly via `TweenService:Create(audioPlayer, info, { Volume = 0 })`), not `TimeVolume`.
  - `AudioPlayer:Play(atTime?)`, `:Stop(atTime?)`, `:Cancel(actionId?)`, `TimePosition`, and `:GetWaveformAsync(timeRange: NumberRange, samples: number)` (yields), not `:GetWaveform` or `:SeekTime`. Schedule sample-accurate playback against `SoundService:GetMixerTime()`.
  - `AudioEmitter:SetDistanceAttenuation({ [studs] = volume })` / `:GetDistanceAttenuation()` and `:SetAngleAttenuation({ [degrees] = volume })` take `{ [number]: number }` maps, not a `NumberSequence` property. Custom curves apply only when `DistanceAttenuationMode == Enum.DistanceAttenuationMode.Custom`; preset modes (`Inverse`, `InverseTapered`, `Linear`, `LinearSquared`) use `DistanceAttenuationBounds`.
  - `emitter:GetAudibilityFor(listener)` / `listener:GetAudibilityFor(emitter)`, not `GetAudibility`.
  - `AudioAnalyzer.WindowSize` (`Enum.AudioWindowSize`), not `AudioWindowSize`. Keep `AudioAnalyzer` out of audible paths.
  - `AudioTextToSpeech:LoadAsync()` returns `Enum.AssetFetchStatus`, not `:WaitForSpeechReady()`. `VoiceId` is a `string`.

## Mixing, acoustics, TTS/STT, and permissions

- **Buses & effects:** wire multiple `AudioPlayer`s into one shared `AudioFader` (music/SFX buses) or effect (`AudioEqualizer`, `AudioCompressor` for ducking, `AudioReverb`, etc.). `SoundService.AmbientReverb`, `DopplerScale`, and `DistanceFactor` affect **only legacy `Sound`**, not the audio graph.
- **Acoustic simulation:** enable `SoundService.AcousticSimulationEnabled` plus `AcousticSimulationEnabled` on emitters/listeners (reverb and acoustics are heavy on mobile, so profile and degrade gracefully).
- **STT (`AudioSpeechToText`):** requires `VoiceChatService.UseAudioApi = Enabled`; wire `AudioDeviceInput` (`Player = Players.LocalPlayer`, client-only) → `Wire` → `AudioSpeechToText`.
- **Client emission & permissions:** trigger one-shot cosmetic SFX locally on each client from server events rather than replicating every burst; preload key music/SFX with `ContentProvider:PreloadAsync`. If third-party audio stays silent, check Roblox asset permissions (post-2022 audio privacy rules).
- **Debug in Studio:** turn on **Show sources** in the viewport's **Visualization Modes** menu for ranges and levels, or open **Window → Audio → Audio Activity Monitor** for live amplitude per instance.

<!-- catalog:references:start -->
## Reference index

- [audio-effects.md](references/audio-effects.md): Route effects, mix audio buses, duck music, or tune attenuation.
- [audio-graph-vs-sound.md](references/audio-graph-vs-sound.md): Choose an audio system or migrate legacy Sound code.
<!-- catalog:references:end -->
