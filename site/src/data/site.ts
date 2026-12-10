/*
 * Site-level facts and the marked-up code on the home page.
 *
 * Proof sheets use a tiny markup inside each line of Luau:
 *   [[old=>new]]  strike "old" and write "new" above it in blue pencil
 *   [[old=>]]     strike "old" with no replacement
 * A line can also be struck whole (kind "del") or added by the editor (kind "ins").
 * Every sheet cites a source by catalog skill slug and 1-based source index, so the
 * URL always comes from catalog.json.
 */

/**
 * Baked-in counts, shown before the live numbers load and whenever they cannot.
 * Keep them at or below the live figures (skills.sh showed 20.7K installs and
 * GitHub 45 stars on 2026-12-11) so the live swap only ever counts up.
 * src/scripts/site.ts refreshes them from /api/stats (api/stats.js).
 */
export const stats = {
  installs: 20600,
  installsUrl: "https://www.skills.sh/nonlooped/roblox-suite",
  stars: 45,
  starsUrl: "https://github.com/nonlooped/roblox-suite/stargazers",
};

export const formatCount = (value: number) => value.toLocaleString("en-US");

/** "20,600+" and "45+": the floor we can promise at build time. */
export const bakedInstalls = `${formatCount(stats.installs)}+`;
export const bakedStars = `${formatCount(stats.stars)}+`;

export interface SheetLine {
  code: string;
  kind?: "del" | "ins";
  /** 1-based note number anchored on this line. */
  note?: number;
}

export interface SheetNote {
  text: string;
  cite: { skill: string; source: number };
}

export interface Sheet {
  id: string;
  /** Short label for the tab list. */
  tab: string;
  /** One line on what goes wrong. */
  title: string;
  file: string;
  skill: string;
  start: number;
  lines: SheetLine[];
  notes: SheetNote[];
}

export const heroSheet: Sheet = {
  id: "passes",
  tab: "Game passes",
  title: "Free trials pass the old ownership check",
  file: "ServerScriptService/Passes.server.luau",
  skill: "roblox-gamepasses",
  start: 14,
  lines: [
    { code: "local function onJoin(player: Player)" },
    { code: "  local ok, res = pcall(function()" },
    { code: "    return MPS:[[UserOwnsGamePassAsync=>GetPassOwnershipAsync]](", note: 1 },
    { code: "      [[player.UserId=>player]], FOUNDER_PASS)" },
    { code: "  end)" },
    { code: "  if ok and [[res=>res.Owned]] then" },
    { code: "    grantFounderBonus(player) -- permanent" },
    { code: "  end" },
    { code: "end" },
  ],
  notes: [
    {
      text: "Active free trials make `UserOwnsGamePassAsync` return true. Gate permanent rewards on `GetPassOwnershipAsync(...).Owned` instead.",
      cite: { skill: "roblox-gamepasses", source: 1 },
    },
  ],
};

export const sheets: Sheet[] = [
  {
    id: "saves",
    tab: "Player saves",
    title: "Two servers, one key, last write wins",
    file: "ServerScriptService/PlayerData.server.luau",
    skill: "roblox-datastores",
    start: 31,
    lines: [
      { code: "local function addCoins(player, amount)" },
      { code: '  local key = "player_" .. player.UserId' },
      { code: "  local data = store:GetAsync(key) or {}", kind: "del" },
      { code: "  data.coins = (data.coins or 0) + amount", kind: "del" },
      { code: "  store:SetAsync(key, data)", kind: "del", note: 1 },
      { code: "  store:UpdateAsync(key, function(data)", kind: "ins" },
      { code: "    data = data or { coins = 0 }", kind: "ins" },
      { code: "    data.coins += amount", kind: "ins" },
      { code: "    return data", kind: "ins" },
      { code: "  end)", kind: "ins" },
      { code: "end" },
    ],
    notes: [
      {
        text: "`SetAsync` wipes out whatever another server saved in between. `UpdateAsync` runs a pure transform against the latest value.",
        cite: { skill: "roblox-datastores", source: 4 },
      },
    ],
  },
  {
    id: "remotes",
    tab: "Shop remotes",
    title: "The client picks its own price",
    file: "ServerScriptService/Shop.server.luau",
    skill: "roblox-networking",
    start: 8,
    lines: [
      { code: "local function onBuy(player, itemId[[, price=>]])", note: 1 },
      { code: "  local item = Shop[itemId]", kind: "ins" },
      { code: "  if not item then return end", kind: "ins" },
      { code: "  if coins[player] >= [[price=>item.price]] then" },
      { code: "    coins[player] -= [[price=>item.price]]" },
      { code: "    giveItem(player, itemId)" },
      { code: "  end" },
      { code: "end" },
      { code: "BuyRemote.OnServerEvent:Connect(onBuy)" },
    ],
    notes: [
      {
        text: "Any exploiter can pass 0, a negative price, or NaN. Look prices up on the server and validate every argument.",
        cite: { skill: "roblox-networking", source: 2 },
      },
    ],
  },
  {
    id: "teleports",
    tab: "Reserved servers",
    title: "Deprecated reserve and teleport calls",
    file: "ServerScriptService/Matchmaking.server.luau",
    skill: "roblox-teleport",
    start: 22,
    lines: [
      { code: 'local TS = game:GetService("TeleportService")' },
      { code: "local function startMatch(party)" },
      { code: "  local code = TS:ReserveServer(MATCH)", kind: "del", note: 1 },
      { code: "  TS:TeleportToPrivateServer(MATCH, code, party)", kind: "del" },
      { code: "  local id = HttpService:GenerateGUID(false)", kind: "ins" },
      { code: '  local opts = Instance.new("TeleportOptions")', kind: "ins" },
      { code: "  opts.ReservedServerId = id", kind: "ins" },
      { code: "  TS:TeleportAsync(MATCH, party, opts)", kind: "ins" },
      { code: "end" },
    ],
    notes: [
      {
        text: "Both calls are deprecated. Put a server-generated GUID in `ReservedServerId`; first use creates the server, reuse routes players back.",
        cite: { skill: "roblox-teleport", source: 3 },
      },
    ],
  },
  {
    id: "animation",
    tab: "Animation",
    title: "Humanoid loading and guessed hit timers",
    file: "StarterPlayerScripts/Sword.client.luau",
    skill: "roblox-animation",
    start: 5,
    lines: [
      { code: 'local hum = char:WaitForChild("Humanoid")' },
      { code: 'local animator = hum:WaitForChild("Animator")', kind: "ins" },
      { code: "local track = [[hum=>animator]]:LoadAnimation(SWING)", note: 1 },
      { code: 'local hit = track:GetMarkerReachedSignal("Hit")', kind: "ins" },
      { code: "hit:Once(dealDamage)", kind: "ins" },
      { code: "track:Play()" },
      { code: "task.wait(0.35) -- the blade lands about now", kind: "del" },
      { code: "dealDamage()", kind: "del" },
    ],
    notes: [
      {
        text: "`Humanoid:LoadAnimation` is deprecated. Load on `Animator` and trigger hits from a keyframe marker instead of guessing with `task.wait`.",
        cite: { skill: "roblox-animation", source: 1 },
      },
    ],
  },
];

/** The routing transcript: one request, the hub, and the specialists it opens. */
export const routing = {
  prompt: "Save each player's coins and stop duplicates on rejoin",
  steps: [
    { kind: "hub", skill: "roblox", text: "reads the request, routes to 2 skills" },
    { kind: "route", skill: "roblox-datastores", text: "UpdateAsync, session locking, version recovery" },
    { kind: "route", skill: "roblox-networking", text: "server validation for the coin remote" },
    { kind: "read", skill: "", text: "roblox-datastores/references/best-practices-and-gotchas.md" },
    { kind: "edit", skill: "", text: "ServerScriptService/PlayerData.server.luau" },
  ],
};

/** A sample roblox-audit report, in the finding format the skill defines. */
export const auditSample = [
  {
    severity: "Critical",
    confidence: "Likely",
    title: "Client sets the price in BuyItem",
    location: "Shop.server.luau:14",
    fix: "roblox-networking",
  },
  {
    severity: "High",
    confidence: "Confirmed",
    title: "ProcessReceipt returns PurchaseGranted before the grant is saved",
    location: "Receipts.server.luau:31",
    fix: "roblox-gamepasses",
  },
  {
    severity: "High",
    confidence: "Likely",
    title: "A failed load falls back to defaults, then saves over the profile",
    location: "PlayerData.server.luau:58",
    fix: "roblox-datastores",
  },
  {
    severity: "Medium",
    confidence: "Possible",
    title: "CharacterAdded connects Heartbeat without disconnecting on respawn",
    location: "Combat.server.luau:22",
    fix: "roblox-testing",
  },
];
