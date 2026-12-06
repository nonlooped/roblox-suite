/*
 * Real mistakes coding agents make in Roblox Luau, next to the pattern the
 * named skill teaches instead. Each pair is checked against that skill's
 * SKILL.md and the linked official page.
 *
 * Pairs whose skill is missing from catalog.json are dropped at build time,
 * so removing a skill never breaks the site.
 */
import { skillBySlug } from "./catalog";

export interface Fix {
  id: string;
  skill: string;
  /** What the change is, in a few words. */
  title: string;
  before: string;
  after: string;
  /** One or two sentences on why the old code is wrong. */
  why: string;
  source: { label: string; url: string };
}

const allFixes: Fix[] = [
  {
    id: "datastore-race",
    skill: "roblox-datastores",
    title: "Saving coins",
    before: `local coins = store:GetAsync(key) or 0
store:SetAsync(key, coins + 100)`,
    after: `store:UpdateAsync(key, function(data)
	data = data or { coins = 0 }
	data.coins += 100
	return data
end)`,
    why: "Read-then-SetAsync drops coins when two servers write the same key. UpdateAsync runs a pure transform against the latest stored value.",
    source: { label: "Data stores", url: "https://create.roblox.com/docs/cloud-services/data-stores" },
  },
  {
    id: "trusted-price",
    skill: "roblox-networking",
    title: "Handling a shop remote",
    before: `buy.OnServerEvent:Connect(function(player, itemId, price)
	coins[player] -= price`,
    after: `buy.OnServerEvent:Connect(function(player, itemId)
	local item = Shop[itemId]
	if not item or not limiter:allow(player) then return end
	-- price and balance come from server state`,
    why: "Every argument a client sends can be forged. The server looks up the price itself, checks the balance, and rate-limits each player.",
    source: { label: "Security tactics", url: "https://create.roblox.com/docs/scripting/security/security-tactics" },
  },
  {
    id: "receipt",
    skill: "roblox-gamepasses",
    title: "Granting a developer product",
    before: `Market.PromptProductPurchaseFinished:Connect(
	function(userId, productId, purchased)
		if purchased then grantCoins(userId, 100) end
	end)`,
    after: `Market.ProcessReceipt = function(receipt)
	if not grantOnce(receipt.PurchaseId, receipt.PlayerId) then
		return Enum.ProductPurchaseDecision.NotProcessedYet
	end
	return Enum.ProductPurchaseDecision.PurchaseGranted
end`,
    why: "A finished prompt is not proof of payment. Roblox redelivers receipts until you return PurchaseGranted, so each PurchaseId must grant exactly once.",
    source: {
      label: "Developer products",
      url: "https://create.roblox.com/docs/production/monetization/developer-products",
    },
  },
  {
    id: "animator",
    skill: "roblox-animation",
    title: "Playing an animation",
    before: `local track = humanoid:LoadAnimation(anim)`,
    after: `local animator = humanoid:FindFirstChildOfClass("Animator")
local track = animator:LoadAnimation(anim)`,
    why: "Humanoid:LoadAnimation is deprecated. Tracks load through the Animator, which also handles replication.",
    source: { label: "Animator", url: "https://create.roblox.com/docs/reference/engine/classes/Animator" },
  },
  {
    id: "task-library",
    skill: "roblox-core",
    title: "Waiting and spawning",
    before: `wait(1)
spawn(refreshLeaderboard)`,
    after: `task.wait(1)
task.spawn(refreshLeaderboard)`,
    why: "The legacy wait, spawn, and delay globals are deprecated. The task library schedules work on the engine's task scheduler without throttling.",
    source: { label: "task library", url: "https://create.roblox.com/docs/reference/engine/libraries/task" },
  },
  {
    id: "teleport",
    skill: "roblox-teleport",
    title: "Sending players to another place",
    before: `-- LocalScript
TeleportService:Teleport(placeId)`,
    after: `-- Script, after the client asks through a remote
local ok, result = pcall(TeleportService.TeleportAsync,
	TeleportService, placeId, { player }, options)`,
    why: "Client Teleport is deprecated. The server calls TeleportAsync, retries failures, and decides who goes where.",
    source: { label: "Teleport", url: "https://create.roblox.com/docs/en-us/projects/teleport" },
  },
  {
    id: "body-movers",
    skill: "roblox-physics",
    title: "Moving a part",
    before: `local mover = Instance.new("BodyVelocity")
mover.Velocity = Vector3.new(0, 0, 40)`,
    after: `local mover = Instance.new("LinearVelocity")
mover.Attachment0 = attachment
mover.VectorVelocity = Vector3.new(0, 0, 40)`,
    why: "Body movers are deprecated. Mover constraints attach to an Attachment and work with the current physics solver.",
    source: { label: "Mover constraints", url: "https://create.roblox.com/docs/physics/mover-constraints" },
  },
  {
    id: "invoke-client",
    skill: "roblox-networking",
    title: "Asking the client for data",
    before: `local choice = pickTeam:InvokeClient(player)`,
    after: `pickTeam:FireClient(player, options)
-- the reply arrives on a RemoteEvent the server validates`,
    why: "InvokeClient yields the server until the client answers. A hostile or lagging client can leave it waiting forever.",
    source: { label: "Client-server model", url: "https://create.roblox.com/docs/projects/client-server" },
  },
];

export const fixes = allFixes.filter((fix) => skillBySlug.has(fix.skill));
export const fixesFor = (slug: string) => fixes.filter((fix) => fix.skill === slug);
