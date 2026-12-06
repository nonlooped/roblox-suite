--!strict
-- Status: experimental
-- Last verified: 2026-12-06
-- Test coverage: no automated coverage
-- Intended use: example; adapt and test before production.

--[[
AudioBus.lua
A small music/SFX bus helper using the modular audio graph.

The bus owns the faders, output, and wires it creates. Ducking is serialized:
a newer duck supersedes an older restore, and the music returns to the volume
that was active before the first overlapping duck. Calling setMusicVolume
cancels the active duck and makes the new volume authoritative.
]]

local SoundService = game:GetService("SoundService")
local TweenService = game:GetService("TweenService")

local AudioBus = {}
AudioBus.__index = AudioBus

type AudioBusState = {
    musicFader: AudioFader?,
    sfxFader: AudioFader?,
    output: AudioDeviceOutput?,
    busWires: { Wire },
    playerWires: { [AudioPlayer]: Wire },
    playerConnections: { [AudioPlayer]: RBXScriptConnection },
    musicVolume: number,
    musicTween: Tween?,
    duckThread: thread?,
    duckRestoreVolume: number?,
    duckToken: number,
    destroyed: boolean,
}

export type AudioBus = typeof(setmetatable({} :: AudioBusState, AudioBus))

local function validateVolume(volume: number, name: string): number
    assert(
        type(volume) == "number" and volume == volume and math.abs(volume) ~= math.huge,
        `{name} must be a finite number`
    )
    return math.max(0, volume)
end

local function makeFader(parent: Instance, name: string, volume: number): AudioFader
    local fader = Instance.new("AudioFader")
    fader.Name = name
    fader.Volume = volume
    fader.Parent = parent
    return fader
end

local function makeWire(source: Instance, target: Instance, parent: Instance, name: string): Wire
    local audioWire = Instance.new("Wire")
    audioWire.Name = name
    audioWire.SourceInstance = source
    audioWire.SourceName = "Output"
    audioWire.TargetInstance = target
    audioWire.TargetName = "Input"
    audioWire.Parent = parent
    return audioWire
end

function AudioBus.new(): AudioBus
    local output = Instance.new("AudioDeviceOutput")
    output.Name = "RobloxSuiteBusOutput"
    output.Parent = SoundService

    local musicFader = makeFader(SoundService, "RobloxSuiteMusicFader", 1)
    local sfxFader = makeFader(SoundService, "RobloxSuiteSfxFader", 1)

    local self = setmetatable(
        {
            output = output,
            musicFader = musicFader,
            sfxFader = sfxFader,
            busWires = {},
            playerWires = {},
            playerConnections = {},
            musicVolume = 1,
            musicTween = nil :: Tween?,
            duckThread = nil :: thread?,
            duckRestoreVolume = nil :: number?,
            duckToken = 0,
            destroyed = false,
        } :: AudioBusState,
        AudioBus
    )

    table.insert(self.busWires, makeWire(musicFader, output, SoundService, "MusicBusOutput"))
    table.insert(self.busWires, makeWire(sfxFader, output, SoundService, "SfxBusOutput"))
    return self
end

function AudioBus._releasePlayerWire(self: AudioBus, player: AudioPlayer)
    local playerWire = self.playerWires[player]
    if playerWire then
        playerWire:Destroy()
        self.playerWires[player] = nil
    end
    local connection = self.playerConnections[player]
    if connection then
        connection:Disconnect()
        self.playerConnections[player] = nil
    end
end

function AudioBus._attachPlayer(self: AudioBus, player: AudioPlayer, fader: AudioFader): Wire
    assert(not self.destroyed, "AudioBus has been destroyed")
    assert(
        typeof(player) == "Instance" and player:IsA("AudioPlayer"),
        "player must be an AudioPlayer"
    )

    local existing = self.playerWires[player]
    if existing then
        return existing
    end

    if not player.Parent then
        player.Parent = SoundService
    end

    local playerWire = makeWire(player, fader, SoundService, player.Name .. "BusInput")
    self.playerWires[player] = playerWire
    self.playerConnections[player] = player.Destroying:Connect(function()
        AudioBus._releasePlayerWire(self, player)
    end)
    return playerWire
end

function AudioBus.attachMusic(self: AudioBus, player: AudioPlayer): Wire
    local musicFader = self.musicFader
    assert(musicFader, "AudioBus has been destroyed")
    return AudioBus._attachPlayer(self, player, musicFader)
end

function AudioBus.attachSfx(self: AudioBus, player: AudioPlayer): Wire
    local sfxFader = self.sfxFader
    assert(sfxFader, "AudioBus has been destroyed")
    return AudioBus._attachPlayer(self, player, sfxFader)
end

function AudioBus.detach(self: AudioBus, player: AudioPlayer)
    AudioBus._releasePlayerWire(self, player)
end

function AudioBus._cancelDuck(self: AudioBus)
    self.duckToken += 1
    if self.duckThread then
        task.cancel(self.duckThread)
        self.duckThread = nil
    end
    self.duckRestoreVolume = nil
end

function AudioBus._tweenMusicFader(self: AudioBus, volume: number, fadeTime: number)
    local musicFader = self.musicFader
    if not musicFader then
        return
    end

    if self.musicTween then
        self.musicTween:Cancel()
        self.musicTween = nil
    end

    if fadeTime <= 0 then
        musicFader.Volume = volume
        return
    end

    local tween = TweenService:Create(musicFader, TweenInfo.new(fadeTime), { Volume = volume })
    self.musicTween = tween
    tween.Completed:Once(function()
        if self.musicTween == tween then
            self.musicTween = nil
        end
        tween:Destroy()
    end)
    tween:Play()
end

function AudioBus.setMusicVolume(self: AudioBus, volume: number, fadeTime: number?)
    assert(not self.destroyed, "AudioBus has been destroyed")
    local resolvedVolume = validateVolume(volume, "volume")
    AudioBus._cancelDuck(self)
    self.musicVolume = resolvedVolume
    AudioBus._tweenMusicFader(self, resolvedVolume, math.max(0, fadeTime or 0.2))
end

function AudioBus.playSfxWithDuck(
    self: AudioBus,
    player: AudioPlayer,
    duckTo: number?,
    duckDuration: number?
)
    assert(not self.destroyed, "AudioBus has been destroyed")
    local resolvedDuckTo = validateVolume(duckTo or 0.3, "duckTo")
    local resolvedDuration = validateVolume(duckDuration or 1.5, "duckDuration")
    assert(resolvedDuration > 0, "duckDuration must be greater than zero")

    local restoreVolume = self.duckRestoreVolume or self.musicVolume
    self.duckRestoreVolume = restoreVolume
    self.duckToken += 1
    local token = self.duckToken

    if self.duckThread then
        task.cancel(self.duckThread)
        self.duckThread = nil
    end

    AudioBus._tweenMusicFader(self, resolvedDuckTo, 0.1)
    player:Play()

    self.duckThread = task.delay(resolvedDuration, function()
        if self.destroyed or token ~= self.duckToken then
            return
        end
        self.duckThread = nil
        self.duckRestoreVolume = nil
        AudioBus._tweenMusicFader(self, restoreVolume, 0.5)
    end)
end

function AudioBus.destroy(self: AudioBus)
    if self.destroyed then
        return
    end
    self.destroyed = true
    AudioBus._cancelDuck(self)

    if self.musicTween then
        self.musicTween:Cancel()
        self.musicTween = nil
    end

    local players: { AudioPlayer } = {}
    for player in self.playerWires do
        table.insert(players, player)
    end
    for _, player in players do
        AudioBus._releasePlayerWire(self, player)
    end
    table.clear(self.playerWires)
    table.clear(self.playerConnections)

    for _, audioWire in self.busWires do
        audioWire:Destroy()
    end
    table.clear(self.busWires)

    if self.musicFader then
        self.musicFader:Destroy()
        self.musicFader = nil
    end
    if self.sfxFader then
        self.sfxFader:Destroy()
        self.sfxFader = nil
    end
    if self.output then
        self.output:Destroy()
        self.output = nil
    end
end

return AudioBus
