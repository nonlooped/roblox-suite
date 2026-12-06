---
read_when: "Route effects, mix audio buses, duck music, or tune attenuation"
last_reviewed: 2026-12-06
---

# Audio effects, buses, and attenuation

**Official sources:**
- https://create.roblox.com/docs/en-us/audio/effects
- https://create.roblox.com/docs/en-us/reference/engine/classes/AudioEmitter
- https://create.roblox.com/docs/en-us/reference/engine/classes/AudioListener
- https://create.roblox.com/docs/en-us/reference/engine/classes/AudioFader

Insert modular `Audio*` effects between a source (`AudioPlayer`, `AudioTextToSpeech`) and a destination (`AudioDeviceOutput`, `AudioEmitter`) with `Wire` instances (`SourceInstance` → `TargetInstance`). Multiple sources can fan into one shared effect; chaining order changes the resulting sound (e.g. distortion before reverb ≠ reverb before distortion).

## Effect catalog

| Effect | Purpose | Typical use |
| --- | --- | --- |
| `AudioFader` | Shared bus volume (`Volume`) | Music / SFX / VO buses and smooth fades |
| `AudioEqualizer` | Per-band gain | Underwater muffle, radio filter |
| `AudioFilter` | Low/high/band-pass filter | Occlusion or stylized frequency sweep |
| `AudioCompressor` / `AudioLimiter` / `AudioGate` | Dynamics control | Consistent VO levels, sidechain music ducking, peak protection |
| `AudioReverb` | Room reflections | Caves, halls, indoor ambience |
| `AudioEcho` | Decaying repeats | Canyons, slapback echoes |
| `AudioChorus` / `AudioFlanger` / `AudioTremolo` | Modulation | Synth thickness, sci-fi engines, swells |
| `AudioDistortion` / `AudioPitchShifter` | Grit / pitch shift without speed change | Alarms, size-scaled SFX |
| `AudioAnalyzer` | Live amplitude/spectrum inspection (`AudioWindowSize`: `Small`/`Medium`/`Large`) | Visualizers & debugging (keep out of main audible path) |

## Wiring a shared bus and fading volume

```lua
--!strict
local SoundService = game:GetService("SoundService")
local TweenService = game:GetService("TweenService")

local musicPlayer = Instance.new("AudioPlayer")
musicPlayer.AssetId = "rbxassetid://YOUR_AUDIO_ID"
musicPlayer.Looping = true
musicPlayer.Parent = SoundService

local musicBus = Instance.new("AudioFader")
musicBus.Volume = 1
musicBus.Parent = SoundService

local output = Instance.new("AudioDeviceOutput")
output.Parent = SoundService

local w1 = Instance.new("Wire")
w1.SourceInstance = musicPlayer
w1.TargetInstance = musicBus
w1.Parent = SoundService

local w2 = Instance.new("Wire")
w2.SourceInstance = musicBus
w2.TargetInstance = output
w2.Parent = SoundService

musicPlayer:Play()

-- Fade out smoothly by tweening AudioPlayer.Volume or AudioFader.Volume
local fadeOut = TweenService:Create(musicBus, TweenInfo.new(2), { Volume = 0 })
fadeOut.Completed:Once(function()
    musicPlayer:Stop()
end)
fadeOut:Play()
```

For music ducking under SFX, either sidechain an `AudioCompressor` or tween a music `AudioFader.Volume` (see `scripts/AudioBus.lua`).

## 3D distance, angle attenuation, and acoustic simulation

- **Custom curve (`DistanceAttenuationMode == Enum.DistanceAttenuationMode.Custom`, default):** Uses `AudioEmitter.DistanceAttenuation` (`NumberSequence`, distance studs → volume 0..1) or `:SetDistanceAttenuation(curve)`.
- **Preset modes (`Inverse`, `Linear`, etc.):** Uses `DistanceAttenuationBounds` (`NumberRange`, default `[4, 10000]`) and ignores the custom curve (though `GetDistanceAttenuation()` still returns the stored custom curve).
- **Angle attenuation:** `emitter:SetAngleAttenuation({ [0] = 1, [90] = 0.5, [180] = 0 })` shapes directional projection (rotate the parent part/attachment; `AudioEmitter` ignores its own rotation).
- **Audibility query:** `emitter:GetAudibilityFor(listener)` / `listener:GetAudibilityFor(emitter)` returns combined 0..1 audibility.
- **Acoustic simulation:** Requires `SoundService.AcousticSimulationEnabled = true` plus `AcousticSimulationEnabled = true` on both emitter and listener (hidden in Properties unless enabled on `SoundService`). Reverb and acoustic simulation carry real CPU cost—profile on mobile and ensure gameplay cues remain intelligible if low-memory devices drop effects.
