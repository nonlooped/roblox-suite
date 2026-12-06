/*
 * Every word a visitor reads lives here, so a copy pass never has to touch
 * layout code. Rules for this file: plain words, short sentences, no em or
 * en dashes, no jargon on the landing page.
 *
 * Tokens: "{count}" becomes the live number of skills from catalog.json.
 * In headlines, wrap the one word that should glow in *asterisks*.
 *
 * skillCopy and groupCopy should name every catalog skill and group.
 * scripts/validate-content.mjs warns when one is missing, and the site falls
 * back to the catalog wording so a new skill never breaks the build.
 */

export const site = {
  name: "Roblox Suite",
  tagline: "Teach your AI Roblox.",
  description:
    "Free skills that teach Claude Code, Cursor, Codex and other AI tools how Roblox really works, so the scripts they write run the first time.",
  installs: "18,000+",
  installsWhere: "skills.sh",
  disclaimer: "Free and open source under the MIT license. Not affiliated with Roblox Corporation.",
};

export const nav = {
  skills: "Skills",
  install: "Install",
  github: "GitHub",
  home: "Roblox Suite home",
  themeToggle: "Switch light and dark",
};

export const home = {
  title: "Roblox Suite · Teach your AI Roblox",
  headline: ["Teach", "your AI", "*Roblox.*"],
  lede:
    "Your AI writes code fast. It just keeps getting Roblox wrong. Roblox Suite gives it {count} skills so the scripts it writes actually work in your game.",
  facts: ["{count} skills, all free", "Claude Code, Cursor, Codex and more", "{installs} installs on {where}"],
  copyHint: "Paste in your project folder",
  installLink: "Step by step",
  cornerLeft: "Open source",
  cornerRight: "Flip the switch",

  demoKicker: "Same ask, two answers",
  demoTitle: "Flip it *on.*",
  demoLede: "Pick something to build. Then switch Roblox Suite on and watch your AI's answer change.",
  demoSwitch: "Roblox Suite",
  demoOff: "Off",
  demoOn: "On",
  demoYou: "You",
  demoAi: "Your AI",

  indexKicker: "What it knows",
  indexTitle: "One skill for every part of your *game.*",
  indexLink: "Browse all {count} skills",
};

/** Before and after answers for the home page switch. Keep code short and true. */
export interface Demo {
  id: string;
  ask: string;
  skill: string;
  off: { code: string; note: string };
  on: { code: string; note: string; lit: number[] };
}

export const demos: Demo[] = [
  {
    id: "coins",
    ask: "Save my players' coins",
    skill: "roblox-datastores",
    off: {
      code: `Players.PlayerRemoving:Connect(function(player)
	store:SetAsync(player.UserId, coins[player])
end)`,
      note: "Looks fine. But if a save fails or the server closes, those coins are gone.",
    },
    on: {
      code: `local function save(player)
	local ok, err = pcall(function()
		store:UpdateAsync("player_" .. player.UserId, function()
			return coins[player]
		end)
	end)
	if not ok then warn("Save failed:", err) end
end

Players.PlayerRemoving:Connect(save)
game:BindToClose(function()
	for _, player in Players:GetPlayers() do
		save(player)
	end
end)`,
      note: "Checks that every save worked, and still saves when the server shuts down.",
      lit: [1, 2, 6, 10, 11, 12, 13, 14],
    },
  },
  {
    id: "vip",
    ask: "Sell a VIP game pass",
    skill: "roblox-gamepasses",
    off: {
      code: `-- LocalScript
local owns = MarketplaceService:UserOwnsGamePassAsync(player.UserId, VIP_ID)
if owns then
	GiveVip:FireServer()
end`,
      note: "The game asks the player if they paid. A cheater just says yes.",
    },
    on: {
      code: `-- Script in ServerScriptService
Players.PlayerAdded:Connect(function(player)
	local ok, owns = pcall(
		MarketplaceService.UserOwnsGamePassAsync,
		MarketplaceService, player.UserId, VIP_ID
	)
	if ok and owns then
		grantVip(player)
	end
end)`,
      note: "The server checks the purchase itself. No free VIP for cheaters.",
      lit: [0, 1, 2, 3, 4, 5, 6],
    },
  },
  {
    id: "wave",
    ask: "Play a wave animation",
    skill: "roblox-animation",
    off: {
      code: `local humanoid = character:WaitForChild("Humanoid")
local track = humanoid:LoadAnimation(waveAnim)
track:Play()`,
      note: "Uses an old way of playing animations that Roblox has replaced.",
    },
    on: {
      code: `local humanoid = character:WaitForChild("Humanoid")
local animator = humanoid:WaitForChild("Animator")
local track = animator:LoadAnimation(waveAnim)
track:Play()`,
      note: "Plays it through the Animator, the way Roblox does it today.",
      lit: [1, 2],
    },
  },
];

export const skillsPage = {
  title: "All skills · Roblox Suite",
  description: "Browse every Roblox Suite skill: what it teaches your AI and what to ask for.",
  kicker: "The catalog",
  headline: "{count} skills. Pick what you're *building.*",
  lede: "Install them all at once or just the ones you need. Your AI picks up the right one when it needs it.",
  start: "Start here",
};

export const skillPage = {
  back: "All skills",
  installTitle: "Add just this one",
  asksTitle: "Ask your AI things like",
  coversTitle: "What it teaches",
  sourcesTitle: "Checked against Roblox's own docs",
  sourcesLede: "Every tip in this skill links back to the official page it came from.",
  checked: "Checked",
  updated: "Updated",
  readOnGitHub: "Read the skill on GitHub",
  report: "Spotted a mistake? Tell us",
  next: "Next skill",
  prev: "Previous skill",
  source: "Source",
};

export const installPage = {
  title: "Install · Roblox Suite",
  description: "Add Roblox Suite to your AI tool in about a minute. One command, then restart.",
  kicker: "Setup",
  headline: "Up and running in a *minute.*",
  steps: [
    {
      title: "Open your game's folder",
      text: "Open a terminal in the project folder your AI works in.",
    },
    {
      title: "Paste this, press Enter",
      text: "The installer asks which AI tools you use. Pick yours and you're done.",
    },
    {
      title: "Restart your AI tool",
      text: "It loads the new skills when it starts up. Then just ask for what you want to build.",
    },
  ],
  askTitle: "Rather not touch the terminal?",
  askText: "Paste this into your AI chat. It will run the install for you.",
  askPrompt:
    "Install Roblox Suite in this project. Run: npx skills add nonlooped/roblox-suite --skill '*' -y -a <your agent name, like claude-code, cursor or codex>. Then remind me to restart you.",
  oneTitle: "Only want one skill?",
  oneText: "Pick it here and copy the command.",
  oneLabel: "Skill",
  handyTitle: "Handy later",
  handy: [
    { label: "See what's installed", command: "npx skills list" },
    { label: "Get the latest tips", command: "npx skills update" },
    { label: "Remove one skill", command: "npx skills remove roblox-datastores" },
    { label: "Remove everything", command: "npx skills remove --all" },
  ],
  faqTitle: "Questions",
  faq: [
    {
      q: "Which AI tools does it work with?",
      a: "Anything the skills installer supports. That includes Claude Code, Cursor, Codex, Windsurf, GitHub Copilot, Gemini CLI, Cline and OpenCode.",
    },
    {
      q: "It says npx was not found.",
      a: "npx comes with Node.js. Install Node.js from nodejs.org, open a new terminal, and run the command again.",
    },
    {
      q: "My AI doesn't seem to use the skills.",
      a: "Restart your AI tool first. If it still can't see them, run npx skills list to check they landed in the right project.",
    },
    {
      q: "Does it cost anything?",
      a: "No. Roblox Suite is free and open source. You can read every skill on GitHub.",
    },
  ],
};

export const notFound = {
  title: "Lost in the void · Roblox Suite",
  headline: "Fell off the *map.*",
  text: "This page doesn't exist. Respawn somewhere safer.",
  home: "Back home",
  skills: "Browse skills",
};

export const ui = {
  copy: "Copy",
  copied: "Copied",
  copyCommand: "Copy command",
};

/* ------------------------------------------------------------------------ */
/* Plain names for catalog groups and skills.                                */
/* ------------------------------------------------------------------------ */

export interface GroupCopy {
  title: string;
  blurb: string;
}

export const groupCopy: Record<string, GroupCopy> = {
  "core": { title: "The basics", blurb: "How a Roblox game fits together." },
  "gameplay": { title: "Gameplay", blurb: "Things that move, chase and travel." },
  "presentation": { title: "Look and feel", blurb: "Screens, motion, effects and sound." },
  "systems": { title: "Saving and selling", blurb: "Player data, purchases and outside tools." },
  "quality": { title: "Fixing bugs", blurb: "Finding what broke and why it's slow." },
  "agent-workflows": { title: "Your setup", blurb: "Connecting your AI to Studio and your files." },
};

export interface SkillCopy {
  /** What a builder would call this part of their game. */
  name: string;
  /** What the skill helps your AI do, in one short line. */
  does: string;
  /** Things you might type to your AI. */
  asks: string[];
}

export const skillCopy: Record<string, SkillCopy> = {
  "roblox": {
    name: "Game plan",
    does: "Helps your AI plan the whole game and pick the right skill for each job.",
    asks: [
      "Plan a round based obby with a lobby and a shop",
      "Which parts of my tycoon should run on the server?",
      "Set up daily rewards that save and show a pop up",
    ],
  },
  "roblox-core": {
    name: "Scripting basics",
    does: "Gets the everyday stuff right: where scripts go and how they talk to Roblox.",
    asks: [
      "Where should this script live so it runs?",
      "Add types to my inventory module",
      "Swap my old wait() calls for the new way",
    ],
  },
  "roblox-networking": {
    name: "Client and server",
    does: "Keeps your game in charge so players can't cheat through your remotes.",
    asks: [
      "Make sure the shop checks prices on the server",
      "Can a cheater abuse this RemoteEvent?",
      "Stop players from spamming my attack button",
    ],
  },
  "roblox-physics": {
    name: "Physics",
    does: "Builds cars, doors and anything that moves without fighting the engine.",
    asks: [
      "Build a car with bouncy suspension",
      "Make a door that swings on a hinge",
      "My moving platform stutters for players",
    ],
  },
  "roblox-npcs": {
    name: "NPCs",
    does: "Makes characters walk around, patrol and chase players without getting stuck.",
    asks: [
      "Make a zombie chase the closest player",
      "Have guards patrol between points",
      "My NPC keeps getting stuck in doorways",
    ],
  },
  "roblox-teleport": {
    name: "Teleporting",
    does: "Moves players between places and servers, and handles it when a trip fails.",
    asks: [
      "Send a party from the lobby into a private match",
      "Try again when a teleport fails",
      "Carry a player's loadout into the next place",
    ],
  },
  "roblox-user-interfaces": {
    name: "Menus and HUDs",
    does: "Builds screens that look right on phones, PCs and controllers.",
    asks: [
      "Make a shop menu that fits on phones",
      "Put a health bar over each player's head",
      "Let controller players move through my menu",
    ],
  },
  "roblox-animation": {
    name: "Animation",
    does: "Plays character animations and smooth tweens the current Roblox way.",
    asks: [
      "Play a sword swing when I click",
      "Make the hands grab the door handle",
      "Slide my menu in smoothly",
    ],
  },
  "roblox-vfx": {
    name: "Effects",
    does: "Adds sparks, trails and beams that still run smoothly on phones.",
    asks: [
      "Burst sparkles when a coin is picked up",
      "Add a trail to my sword while it swings",
      "My effects lag on mobile",
    ],
  },
  "roblox-audio": {
    name: "Sound",
    does: "Handles music, footsteps and sound effects with Roblox's newer audio tools.",
    asks: [
      "Fade the music when players change zones",
      "Make footsteps sound like they come from the player",
      "Update my old Sound objects",
    ],
  },
  "roblox-datastores": {
    name: "Saving data",
    does: "Saves player progress so coins and items never go missing.",
    asks: [
      "Save my players' coins when they leave",
      "Make a leaderboard for most wins",
      "Give a player back yesterday's save",
    ],
  },
  "roblox-gamepasses": {
    name: "Game passes",
    does: "Sells passes and items the safe way, checked by the server.",
    asks: [
      "Give VIP perks to pass owners",
      "Sell coin packs players can buy again",
      "Check passes when a player joins",
    ],
  },
  "roblox-open-cloud": {
    name: "Open Cloud",
    does: "Connects your game to websites, bots and tools outside Roblox.",
    asks: [
      "Read a player's save from my website",
      "Upload my game's images from a script",
      "Keep my API key out of my code",
    ],
  },
  "roblox-testing": {
    name: "Bugs and lag",
    does: "Tracks down what's broken or slow and writes tests so it stays fixed.",
    asks: [
      "Find out why my server lags",
      "Write tests for my inventory",
      "This bug only happens in live servers",
    ],
  },
  "roblox-rojo": {
    name: "Rojo",
    does: "Lets your AI work on your game as regular files, synced into Studio.",
    asks: [
      "Set up Rojo for my game",
      "Why didn't my change show up in Studio?",
      "Organize my project folders",
    ],
  },
  "roblox-mcp": {
    name: "Studio connection",
    does: "Lets your AI look inside and change your open Studio place.",
    asks: [
      "Connect my AI to Roblox Studio",
      "Look at my Workspace and find the broken door",
      "Run my game and tell me what errors show up",
    ],
  },
};
