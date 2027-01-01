local HttpService = game:GetService("HttpService")
local TeleportService = game:GetService("TeleportService")

local function startMatch(party: { Player })
	local options = Instance.new("TeleportOptions")
	options.ReservedServerId = HttpService:GenerateGUID(false)
	local ok, err = pcall(function()
		TeleportService:TeleportAsync(MATCH_PLACE_ID, party, options)
	end)
	if not ok then
		warn("Could not teleport:", err)
	end
end
