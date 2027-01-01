local function onBuy(player: Player, itemId)
	local item = Shop[itemId]
	if not item then
		return
	end
	if coins[player] >= item.price then
		coins[player] -= item.price
		giveItem(player, itemId)
	end
end
BuyRemote.OnServerEvent:Connect(onBuy)
