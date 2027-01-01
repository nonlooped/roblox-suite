local function onJoin(player: Player)
	local ok, owns = pcall(function()
		return MarketplaceService:UserOwnsGamePassAsync(player.UserId, PASS_ID)
	end)
	if ok and owns then
		grantFounderBonus(player) -- kept forever
	end
end
