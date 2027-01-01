local function onBuy(player: Player, itemId, price)
	if coins[player] >= price then
		coins[player] -= price
		giveItem(player, itemId)
	end
end
BuyRemote.OnServerEvent:Connect(onBuy)
