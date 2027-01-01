local function addCoins(player: Player, amount: number)
	local key = "player_" .. player.UserId
	local ok, err = pcall(function()
		store:UpdateAsync(key, function(data, keyInfo)
			data = data or {}
			data.coins = (data.coins or 0) + amount
			return data, { player.UserId }, keyInfo and keyInfo:GetMetadata()
		end)
	end)
	if not ok then
		warn("Could not save coins:", err)
	end
end
