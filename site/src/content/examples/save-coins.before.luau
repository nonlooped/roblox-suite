local function addCoins(player: Player, amount: number)
	local key = "player_" .. player.UserId
	local data = store:GetAsync(key) or {}
	data.coins = (data.coins or 0) + amount
	store:SetAsync(key, data)
end
