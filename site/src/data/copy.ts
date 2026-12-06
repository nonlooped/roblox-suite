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
    "Free skills that teach Claude Code, Cursor, Codex, and other coding AIs how Roblox actually works, so their scripts stop breaking in playtest.",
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
    "Coding AIs love reaching for outdated Roblox APIs and scripts that break when you hit Play. Give yours {count} free skills so it gets Roblox right.",
  facts: ["{count} skills, all free", "Claude Code, Cursor, Codex, and more", "{installs} installs on {where}"],
  installLink: "Install guide",
  cornerRight: "See the difference",

  demoKicker: "Before and after",
  demoTitle: "Flip it *on.*",
  demoLede: "Pick a prompt below, then flip the switch to see how the script changes.",
  demoSwitch: "Roblox Suite",
  demoOff: "Off",
  demoOn: "On",
  demoYou: "You",
  demoAi: "Your AI",

  indexKicker: "What's inside",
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
      note: "If a save fails or the server shuts down, those coins get wiped.",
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
      note: "Catches failed saves and still writes everyone's coins before the server shuts down.",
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
      note: "Trusts the player's client to say they paid. An exploiter can fake it for free.",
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
      note: "The server checks the game pass itself before handing out VIP perks.",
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
      note: "Uses the old Humanoid:LoadAnimation call that Roblox retired.",
    },
    on: {
      code: `local humanoid = character:WaitForChild("Humanoid")
local animator = humanoid:WaitForChild("Animator")
local track = animator:LoadAnimation(waveAnim)
track:Play()`,
      note: "Loads the track through Animator so it plays and replicates properly.",
      lit: [1, 2],
    },
  },
];

export const skillsPage = {
  title: "All skills · Roblox Suite",
  description: "Browse every Roblox Suite skill, see what it helps your AI build, and grab example prompts for Studio.",
  kicker: "Skill library",
  headline: "{count} skills. Pick what you're *building.*",
  lede: "Install the whole pack or grab just the ones you want. Your AI pulls in the right skill as you work.",
  start: "Start here",
};

export const skillPage = {
  back: "All skills",
  asksTitle: "Try asking your AI",
  coversTitle: "What your AI learns",
  sourcesTitle: "Checked against official docs",
  sourcesLede: "Every point above links straight to the official doc page it came from.",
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
  description: "Add Roblox Suite to your coding AI in about a minute. Run one command, restart, and start prompting.",
  kicker: "Setup",
  headline: "Up and running in a *minute.*",
  steps: [
    {
      title: "Open your project folder",
      text: "Open a terminal in the folder where your Roblox project lives.",
    },
    {
      title: "Run the install command",
      text: "Paste this in and hit Enter. The installer will ask which coding AI you use, so just pick yours.",
    },
    {
      title: "Restart your AI tool",
      text: "Close and reopen your editor or CLI so it picks up the new skills. After that, just start prompting.",
    },
  ],
  askTitle: "Don't want to use the terminal?",
  askText: "Paste this into your AI chat and let it run the install for you.",
  askPrompt:
    "Install Roblox Suite in this project. Run: npx skills add nonlooped/roblox-suite --skill '*' -y -a <your agent name, like claude-code, cursor, or codex>. Then remind me to restart you.",
  oneTitle: "Just want one skill?",
  oneText: "Pick the one you need and copy its install command.",
  oneLabel: "Skill",
  handyTitle: "Handy later",
  handy: [
    { label: "See what's installed", command: "npx skills list" },
    { label: "Update your skills", command: "npx skills update" },
    { label: "Remove one skill", command: "npx skills remove roblox-datastores" },
    { label: "Remove all skills", command: "npx skills remove --all" },
  ],
  faqTitle: "Questions",
  faq: [
    {
      q: "Which AI tools work with this?",
      a: "Any coding AI supported by the skills CLI, including Claude Code, Cursor, Codex, Windsurf, GitHub Copilot, Gemini CLI, Cline, and OpenCode.",
    },
    {
      q: "Can my AI work directly with Roblox Studio?",
      a: "Yes. Pair Roblox Suite with Roblox's official Studio MCP server (covered in the Studio connection skill) or sync local files with Rojo.",
    },
    {
      q: "I got an error saying npx wasn't found.",
      a: "npx comes bundled with Node.js. Grab the LTS installer from nodejs.org, open a fresh terminal window, and run the command again.",
    },
    {
      q: "My AI doesn't seem to be using the skills.",
      a: "Restart your editor or AI tool first so it reloads its skills. Still nothing? Run npx skills list in your project folder to make sure they installed in the right place.",
    },
    {
      q: "Is Roblox Suite free?",
      a: "Yep, 100% free and MIT open source. You can read every skill and example script on GitHub.",
    },
  ],
};

export const notFound = {
  title: "Out of bounds · Roblox Suite",
  headline: "Out of *bounds.*",
  text: "You wandered past the baseplate. Respawn somewhere safer.",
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
  "core": { title: "The basics", blurb: "How scripts, servers, and Roblox games fit together." },
  "gameplay": { title: "Gameplay", blurb: "Vehicles, NPCs, and moving players between places." },
  "presentation": { title: "Look and feel", blurb: "UI, animations, particles, and sound." },
  "systems": { title: "Saving and selling", blurb: "Player saves, game passes, and outside web tools." },
  "quality": { title: "Fixing bugs", blurb: "Tracking down errors, lag spikes, and broken scripts." },
  "agent-workflows": { title: "Your setup", blurb: "Connecting your AI straight to Studio and local files." },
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
    does: "Helps your AI plan out your game and pick the right skill for each feature.",
    asks: [
      "Plan a round-based obby with a lobby, timer, and coin shop",
      "Which parts of my tycoon should run on the server?",
      "Set up daily rewards that save properly and show a pop-up",
    ],
  },
  "roblox-core": {
    name: "Scripting basics",
    does: "Gets the Luau fundamentals right: where scripts live, how services load, and clean types.",
    asks: [
      "Where should I put this script so it runs on the server?",
      "Add Luau types to my inventory ModuleScript",
      "Replace my old wait() calls with task.wait()",
    ],
  },
  "roblox-networking": {
    name: "Client and server",
    does: "Keeps your server in charge so exploiters can't fake hits, money, or remotes.",
    asks: [
      "Make sure my shop checks prices and coins on the server",
      "Can an exploiter abuse this RemoteEvent?",
      "Stop players from spamming my sword swing remote",
    ],
  },
  "roblox-physics": {
    name: "Physics",
    does: "Builds cars, doors, and moving platforms that feel smooth instead of glitching out.",
    asks: [
      "Build a car with spring suspension that doesn't flip over",
      "Make a door that swings open smoothly on a hinge",
      "Why does my moving platform stutter when players stand on it?",
    ],
  },
  "roblox-npcs": {
    name: "NPCs",
    does: "Gets enemies and NPCs walking, patrolling, and chasing players without getting stuck.",
    asks: [
      "Make a zombie that chases the closest player",
      "Set up guards that patrol between waypoints",
      "My NPC keeps getting stuck in doorways and stairs",
    ],
  },
  "roblox-teleport": {
    name: "Teleporting",
    does: "Moves parties between lobbies and private matches, and retries when teleports fail.",
    asks: [
      "Send a squad from the lobby into a private match server",
      "Retry safely if a player's teleport fails",
      "Carry a player's loadout safely into the next place",
    ],
  },
  "roblox-user-interfaces": {
    name: "Menus and HUDs",
    does: "Builds shops, HUDs, and pop-ups that scale cleanly on phones, PCs, and controllers.",
    asks: [
      "Make a shop UI that doesn't get cut off on mobile",
      "Put a health bar above every player's head",
      "Make my inventory menu work on Xbox and PlayStation controllers",
    ],
  },
  "roblox-animation": {
    name: "Animation",
    does: "Plays rig animations through Animator, sets up IK, and tweens UI and parts smoothly.",
    asks: [
      "Play a sword swing animation when the player clicks",
      "Have the character's hand reach for the door handle",
      "Tween my shop menu in smoothly when it opens",
    ],
  },
  "roblox-vfx": {
    name: "Visual FX",
    does: "Builds sparks, weapon trails, and beams that look sharp without tanking mobile FPS.",
    asks: [
      "Burst sparkles whenever a player grabs a coin",
      "Add a glowing trail while my sword swings",
      "My particle effects are lagging players on mobile",
    ],
  },
  "roblox-audio": {
    name: "Sound",
    does: "Sets up music, footsteps, and 3D sound effects using Roblox's modern audio system.",
    asks: [
      "Crossfade the background music when players enter a new zone",
      "Make footsteps sound 3D around each character",
      "Switch my old Sound objects to the new AudioPlayer setup",
    ],
  },
  "roblox-datastores": {
    name: "Saving data",
    does: "Saves coins, inventories, and leaderboards safely so player progress doesn't get wiped.",
    asks: [
      "Save my players' coins and inventory when they leave",
      "Build a global leaderboard for most wins",
      "Restore a player's save from yesterday",
    ],
  },
  "roblox-gamepasses": {
    name: "Game passes",
    does: "Handles VIP passes, coin packs, and subscriptions with real server checks.",
    asks: [
      "Give VIP perks to players who own my game pass",
      "Sell coin packs players can buy more than once",
      "Check game pass ownership safely when a player joins",
    ],
  },
  "roblox-open-cloud": {
    name: "Open Cloud",
    does: "Connects your game to websites, bots, and external scripts without leaking API keys.",
    asks: [
      "Read a player's DataStore save from my web dashboard",
      "Upload my game's icons and decals from a script",
      "Store my Open Cloud API key safely instead of hardcoding it",
    ],
  },
  "roblox-testing": {
    name: "Bugs and lag",
    does: "Helps you hunt down Studio errors, fix lag spikes, and catch bugs before players do.",
    asks: [
      "Help me find what's making my server lag",
      "Set up playtest checks for my shop and inventory",
      "Why does this bug only happen in live servers and not Studio?",
    ],
  },
  "roblox-rojo": {
    name: "Rojo",
    does: "Syncs local Luau files straight into Roblox Studio so your AI can edit your whole project.",
    asks: [
      "Set up a new Rojo project for my Roblox game",
      "Why didn't my script edits sync into Studio?",
      "Clean up my Rojo project folder layout",
    ],
  },
  "roblox-mcp": {
    name: "Studio connection",
    does: "Lets your AI inspect your open Studio place, edit scripts, and check playtest errors.",
    asks: [
      "Connect my coding AI to Roblox Studio",
      "Look through Workspace and find why this door won't open",
      "Playtest my place and tell me what errors show up in Output",
    ],
  },
};
