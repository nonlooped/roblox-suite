---
read_when: "Route effects, mix audio buses, duck music, or tune attenuation"
last_reviewed: 2026-12-10
---

# Audio effects reference

**Official source:** https://create.roblox.com/docs/en-us/audio/effects

Audio effects are modular `Audio*` instances that non-destructively modify a stream *in transit*. You insert them between a source (`AudioPlayer`, `AudioTextToSpeech`, etc.) and a target (`AudioDeviceOutput`, `AudioEmitter`) by wiring `Wire.SourceInstance` → effect, then effect → `Wire.TargetInstance`. Multiple effects can chain, and **order matters** (chorus→distortion sounds different from distortion→chorus).

## Effect catalog

| Effect | Purpose | Typical use |
| --- | --- | --- |
| `AudioEqualizer` | Volume control per frequency range | Muffle underwater, cut harsh highs |
| `AudioCompressor` | Reduce dynamic range (lower peaks, raise floor) | Consistent VO volume; **ducking** (sidechain music under SFX) |
| `AudioReverb` | Simulate sound bouncing off surfaces | Cave, hall, stadium ambience |
| `AudioChorus` | Overlay detuned copies for thickness | Robotic/futuristic vocals, ensemble feel |
| `AudioDistortion` | Overdriven clipping "fuzziness" | Guitar intensity, grungy character |
| `AudioEcho` | Delayed repeats with decaying volume | Canyons, hard-surface reflections |
| `AudioFlanger` | Sweeping/whooshing modulation | Sci-fi engines, otherworldly SFX |
| `AudioPitchShifter` | Raise/lower pitch without changing speed | Scale small sounds up or large sounds down |
| `AudioTremolo` | Volume variation (trembling) | Wavy dreamlike instruments, weather swells |
| `AudioFader` | Volume control for one or more streams | Music/SFX bus master, group fades |
| `AudioAnalyzer` | Inspect volume and frequency content | Visualization, debugging; not for audible path |

## Wiring an effect

2D audio with one effect (e.g. muffling all audio):

```
AudioPlayer → Wire → AudioEqualizer → Wire → AudioDeviceOutput
```

```lua
--!strict
local SoundService = game:GetService("SoundService")

local player = Instance.new("AudioPlayer")
player.Asset = "rbxassetid://YOUR_ID"
player.Parent = SoundService

local eq = Instance.new("AudioEqualizer")
-- Muffle: cut high and low, keep mid. See AudioEqualizer property reference for exact ranges.
eq.Parent = SoundService

local output = Instance.new("AudioDeviceOutput")
output.Parent = SoundService

local w1 = Instance.new("Wire")
w1.SourceInstance = player
w1.TargetInstance = eq
w1.Parent = SoundService

local w2 = Instance.new("Wire")
w2.SourceInstance = eq
w2.TargetInstance = output
w2.Parent = SoundService

player:Play()
```

## Routing multiple sources through one effect

The graph lets many `AudioPlayer`s feed one effect. You don't need a per-player effect with identical settings. Wire each player's `Wire.TargetInstance` to the shared effect, then one wire from the effect to the output.

```
AudioPlayer A ─┐
AudioPlayer B ─┼→ Wire → AudioCompressor → Wire → AudioDeviceOutput
AudioPlayer C ─┘
```

## Chaining effects

Insert effects in series. Order is significant:

```
AudioPlayer → Wire → AudioChorus → Wire → AudioDistortion → Wire → AudioDeviceOutput
```

vs.

```
AudioPlayer → Wire → AudioDistortion → Wire → AudioChorus → Wire → AudioDeviceOutput
```

These sound different. There's no "correct" order. Choose by ear and by intent (e.g. distortion before reverb so the reverb trails the distorted signal, not the other way around).

## Ducking (music under SFX) with AudioCompressor

`AudioCompressor` can duck one stream when another is active (sidechain-style). The pattern: route music through a compressor whose threshold is driven by SFX volume. When SFX play, the compressor reduces music gain, then releases. This keeps SFX audible without a hard music cut.

For a simpler approach, use `AudioFader` to tween music volume down when SFX fire and back up after.

## Tweening volume and effect parameters

`AudioPlayer.Volume`, `AudioFader.Volume`, and numeric effect properties are plain `number` properties you can tween directly on the instance with `TweenService`:

```luau
--!strict
local TweenService = game:GetService("TweenService")
local audioPlayer = workspace.MusicPlayer.AudioPlayer :: AudioPlayer

-- Fade out over 2 seconds
local tween = TweenService:Create(audioPlayer, TweenInfo.new(2), { Volume = 0 })
tween:Play()
tween.Completed:Connect(function()
    audioPlayer:Stop()
end)
```

## Reverb: graph vs legacy

- **Graph:** `AudioReverb` instance in the signal path. Apply per-bus or per-emitter.
- **Legacy:** `SoundService.AmbientReverb` (an `Enum.ReverbType` preset) applies globally to all `Sound` instances. **It does not affect the audio graph.**
- **Acoustic simulation:** Enable `SoundService.AcousticSimulationEnabled` and `AcousticSimulationEnabled` on both `AudioEmitter` and `AudioListener` for geometry-based occlusion, diffraction, and reverberation. The current reference removed the individual effect toggles. Profile the result on low-end devices.

## Distance and angle attenuation

- **Custom curve:** `emitter:SetDistanceAttenuation({ [0] = 1, [50] = 0.5, [70] = 0 })` (a `{ [number]: number }` distance-studs → 0..1 volume map; `GetDistanceAttenuation()` reads it back). The custom curve is used only when `DistanceAttenuationMode == Enum.DistanceAttenuationMode.Custom`.
- **Preset modes:** `AudioEmitter.DistanceAttenuationMode` (`Custom`, `Inverse`, `InverseTapered`, `Linear`, `LinearSquared`) + `DistanceAttenuationBounds` (`NumberRange`, default `[4, 10000]`) define a preset rolloff. When a preset is active, `SetDistanceAttenuation`/`GetDistanceAttenuation` still read/write the stored custom curve, but playback uses the preset.
- **Angle attenuation:** `SetAngleAttenuation({ [0] = 1, [90] = 0.5, [180] = 0 })`, `GetAngleAttenuation()`: maps 0 to 180 degrees to 0..1 volume for directional sources.
- **Audibility:** `emitter:GetAudibilityFor(listener)` / `listener:GetAudibilityFor(emitter)` returns 0..1 after combined distance + angle attenuation.

## Performance notes

- Effects cost CPU per active stream passing through them. Reverb and acoustic simulation are the heaviest.
- `AudioAnalyzer` is inspection-only. Don't leave it in audible paths.
- On low-memory mobile clients the engine may drop effects; design so the experience is still intelligible without them.
- Don't chain more effects than you can hear; each adds CPU and potential phase artifacts.

## Sources

- https://create.roblox.com/docs/en-us/audio/effects
- https://create.roblox.com/docs/en-us/reference/engine/classes/AudioEqualizer
- https://create.roblox.com/docs/en-us/reference/engine/classes/AudioCompressor
- https://create.roblox.com/docs/en-us/reference/engine/classes/AudioReverb
- https://create.roblox.com/docs/en-us/reference/engine/classes/AudioFader
- https://create.roblox.com/docs/en-us/reference/engine/classes/SoundService (`AcousticSimulationEnabled`, `AmbientReverb`)

Acoustic API references: https://create.roblox.com/docs/reference/engine/classes/AudioEmitter and https://create.roblox.com/docs/reference/engine/classes/AudioListener.
