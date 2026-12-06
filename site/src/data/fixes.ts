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
    title: "Concurrent DataStore writes",
    before: `local profile = store:GetAsync(key) or { coins = 0 }
profile.coins += 100
store:SetAsync(key, profile)`,
    after: `store:UpdateAsync(key, function(profile)
	profile = profile or { coins = 0 }
	profile.coins += 100
	return profile
end)`,
    why: "A GetAsync-then-SetAsync pair silently overwrites updates when two servers touch the same key. UpdateAsync runs a non-yielding transform against the latest backend value.",
    source: { label: "Data stores", url: "https://create.roblox.com/docs/cloud-services/data-stores" },
  },
  {
    id: "trusted-price",
    skill: "roblox-networking",
    title: "Client-trusted shop remotes",
    before: `buy.OnServerEvent:Connect(function(player, itemId, price)
	coins[player] -= price
	grantItem(player, itemId)
end)`,
    after: `buy.OnServerEvent:Connect(function(player, itemId)
	local item = typeof(itemId) == "string" and Shop[itemId]
	if not item or not limiter:allow(player) then return end
	chargeAndGrant(player, item) -- server owns price and balance
end)`,
    why: "Any argument from FireServer can be forged—send a negative price and a client mints free coins. The server validates types, looks up prices itself, and rate-limits every caller.",
    source: { label: "Security tactics", url: "https://create.roblox.com/docs/scripting/security/security-tactics" },
  },
  {
    id: "receipt",
    skill: "roblox-gamepasses",
    title: "Fulfilling developer products",
    before: `MarketplaceService.PromptProductPurchaseFinished:Connect(
	function(userId, productId, purchased)
		if purchased then grantCoins(userId, 100) end
	end)`,
    after: `MarketplaceService.ProcessReceipt = function(receipt)
	if not grantOnce(receipt.PurchaseId, receipt.PlayerId) then
		return Enum.ProductPurchaseDecision.NotProcessedYet
	end
	return Enum.ProductPurchaseDecision.PurchaseGranted
end`,
    why: "PromptProductPurchaseFinished is not a fulfillment hook—crashes drop paid items and retries can double-grant. Fulfill developer products through a single ProcessReceipt callback keyed by PurchaseId.",
    source: {
      label: "Developer products",
      url: "https://create.roblox.com/docs/production/monetization/developer-products",
    },
  },
  {
    id: "animator",
    skill: "roblox-animation",
    title: "Loading character animations",
    before: `local track = humanoid:LoadAnimation(anim)`,
    after: `local animator = humanoid:FindFirstChildOfClass("Animator")
if animator then
	local track = animator:LoadAnimation(anim)
end`,
    why: "Humanoid:LoadAnimation is deprecated. Loading through the character's Animator is the current API and handles track replication.",
    source: { label: "Animator", url: "https://create.roblox.com/docs/reference/engine/classes/Animator" },
  },
  {
    id: "task-library",
    skill: "roblox-core",
    title: "Scheduling with the task library",
    before: `wait(1)
spawn(refreshLeaderboard)`,
    after: `task.wait(1)
task.spawn(refreshLeaderboard)`,
    why: "Legacy wait(), spawn(), and delay() are deprecated and subject to legacy throttling. The task library schedules directly on the engine's task scheduler.",
    source: { label: "task library", url: "https://create.roblox.com/docs/reference/engine/libraries/task" },
  },
  {
    id: "teleport",
    skill: "roblox-teleport",
    title: "Teleporting players between places",
    before: `-- LocalScript
TeleportService:Teleport(placeId)`,
    after: `-- Server Script, triggered via validated RemoteEvent
local ok, result = pcall(TeleportService.TeleportAsync,
	TeleportService, placeId, { player }, options)`,
    why: "Client-side Teleport() is deprecated. Call TeleportAsync from a server Script inside pcall so the server controls destinations and handles failed transfers.",
    source: { label: "Teleport", url: "https://create.roblox.com/docs/en-us/projects/teleport" },
  },
  {
    id: "body-movers",
    skill: "roblox-physics",
    title: "Driving part velocity",
    before: `local mover = Instance.new("BodyVelocity")
mover.Velocity = Vector3.new(0, 0, 40)`,
    after: `local mover = Instance.new("LinearVelocity")
mover.Attachment0 = attachment
mover.VectorVelocity = Vector3.new(0, 0, 40)`,
    why: "Legacy BodyMovers like BodyVelocity are deprecated. Constraint-based movers like LinearVelocity bind to an Attachment and run on the current physics solver.",
    source: { label: "Mover constraints", url: "https://create.roblox.com/docs/physics/mover-constraints" },
  },
  {
    id: "invoke-client",
    skill: "roblox-networking",
    title: "Server-to-client requests",
    before: `local choice = pickTeam:InvokeClient(player)`,
    after: `pickTeam:FireClient(player, options)
-- client replies via RemoteEvent; server validates choice`,
    why: "InvokeClient yields the server thread until the client responds—a disconnecting or hostile client can hang it indefinitely. Send FireClient and validate the reply on a separate RemoteEvent.",
    source: { label: "Client-server model", url: "https://create.roblox.com/docs/projects/client-server" },
  },
  {
    id: "open-cloud-secret",
    skill: "roblox-open-cloud",
    title: "Open Cloud API keys in scripts",
    before: `HttpService:RequestAsync({
	Url = "https://apis.roblox.com/cloud/v2/...",
	Headers = { ["x-api-key"] = "hardcoded-api-key" },
})`,
    after: `local apiKey = HttpService:GetSecret("APIKey")
HttpService:RequestAsync({
	Url = "https://apis.roblox.com/cloud/v2/...",
	Headers = { ["x-api-key"] = apiKey },
})`,
    why: "Hardcoded API keys leak into source control and place files. Pull credentials at runtime from the Creator Dashboard Secrets Store via HttpService:GetSecret.",
    source: { label: "Secrets", url: "https://create.roblox.com/docs/en-us/cloud-services/secrets" },
  },
];

export const fixes = allFixes.filter((fix) => skillBySlug.has(fix.skill));
export const fixesFor = (slug: string) => fixes.filter((fix) => fix.skill === slug);
