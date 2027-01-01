local TeleportService = game:GetService("TeleportService")

local function startMatch(party: { Player })
	local code = TeleportService:ReserveServer(MATCH_PLACE_ID)
	TeleportService:TeleportToPrivateServer(MATCH_PLACE_ID, code, party)
end
