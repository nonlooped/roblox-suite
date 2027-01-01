local humanoid = character:WaitForChild("Humanoid")
local track = humanoid:LoadAnimation(SWING)
track:Play()
task.wait(0.35) -- the blade lands about now
showHit()
