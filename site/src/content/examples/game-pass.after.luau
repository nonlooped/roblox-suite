local function onJoin(player: Player)
	local ok, ownership = pcall(function()
		return MarketplaceService:GetPassOwnershipAsync(player, PASS_ID)
	end)
	if ok and ownership.Owned then
		grantFounderBonus(player) -- kept forever
	end
end
