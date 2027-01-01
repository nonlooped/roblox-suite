import { suite } from "./content/suite";

export type Side = { steps: string[]; end: string };
type Told = { tab: string; ask: string; without: (coins: number) => Side; with: (coins: number) => Side };

/** What each example does in a game, in words that need no code. The code itself is in src/content/examples. */
export const told: Record<string, Told> = {
  "save-coins": {
    tab: "Save coins",
    ask: "Save my players' coins",
    without: (n) => ({
      steps: [
        `You have 100 coins and pick up ${n} more.`,
        "Another server adds 20 coins at the same time.",
        "Both read 100, so the last save overwrites the first.",
      ],
      end: n === 1 ? "You have 120 coins. The one you picked up is gone." : `You have 120 coins. The ${n} you picked up are gone.`,
    }),
    with: (n) => ({
      steps: [
        `You have 100 coins and pick up ${n} more.`,
        "Another server adds 20 coins at the same time.",
        "Each save reads the latest total before adding to it.",
      ],
      end: `You have ${120 + n} coins. Nothing got lost.`,
    }),
  },
  "shop-price": {
    tab: "Sword shop",
    ask: "Make a shop that sells swords",
    without: () => ({
      steps: [
        "A sword costs 300 coins, and a cheater only has 50.",
        "They send a fake price of 0 to your server.",
        "Your server trusts the number they sent.",
      ],
      end: "They get the sword for free.",
    }),
    with: () => ({
      steps: [
        "A sword costs 300 coins, and a cheater only has 50.",
        "They send a fake price of 0 to your server.",
        "Your server ignores it and checks its own price list.",
      ],
      end: "50 coins isn't enough. No free sword.",
    }),
  },
  animation: {
    tab: "Sword swing",
    ask: "Play a hit effect when my sword lands",
    without: () => ({
      steps: [
        "The sword swing animation starts.",
        "The script guesses by waiting 0.35 seconds.",
        "Later, you slow the swing down to feel heavier.",
      ],
      end: "The hit effect plays before the blade even connects.",
    }),
    with: () => ({
      steps: [
        "You place a Hit marker where the blade connects.",
        "The script listens for that marker instead of a timer.",
        "Later, you slow the swing down to feel heavier.",
      ],
      end: "The hit effect still lines up with the blade.",
    }),
  },
  "game-pass": {
    tab: "Game pass",
    ask: "Give pass buyers a permanent bonus",
    without: () => ({
      steps: [
        "A player starts a free trial of your game pass.",
        "Your script checks if they can use the pass now.",
        "During a trial, Roblox says yes.",
      ],
      end: "They keep the permanent bonus without paying.",
    }),
    with: () => ({
      steps: [
        "A player starts a free trial of your game pass.",
        "Your script checks whether they actually own the pass.",
        "During a trial, Roblox says no.",
      ],
      end: "Only players who buy the pass get the bonus.",
    }),
  },
  "reserved-server": {
    tab: "Private match",
    ask: "Send a party to a private match",
    without: () => ({
      steps: [
        "A party is ready to jump into a private match.",
        "The script uses two outdated Roblox teleport APIs.",
        "It skips error handling if the teleport fails.",
      ],
      end: "Both APIs are deprecated by Roblox.",
    }),
    with: () => ({
      steps: [
        "A party is ready to jump into a private match.",
        "The script generates a unique ID for the private server.",
        "One current call sends the party and catches errors.",
      ],
      end: "Uses the current API and catches teleport errors.",
    }),
  },
};

export const examples = Object.keys(told).map((id) => {
  const one = suite.examples.find((e) => e.id === id);
  if (!one) throw new Error(`No example called ${id}`);
  return one;
});
