// How often the skills were installed, all of them added up, counted by skills.sh. Read when the site is built.
import last from "./installs.json";

/** Installs only ever go up, so anything else is a mistake, and the number we have is better. */
export const better = (answer: unknown, than: number): number => {
  const n = (answer as { installs?: unknown } | null)?.installs;
  return typeof n === "number" && Number.isSafeInteger(n) && n > than ? n : than;
};

/** Rounded down, so that it stays true while it grows: 36,373 is 36K+. */
export const round = (n: number): string =>
  n >= 1e6 ? `${Math.floor(n / 1e5) / 10}M+` : n >= 1e3 ? `${Math.floor(n / 1e3)}K+` : `${n}`;

const read = async () => {
  try {
    const answer = await fetch("https://roblox.nonlooped.xyz/api/stats/", { signal: AbortSignal.timeout(4000) });
    return answer.ok ? better(await answer.json(), last.installs) : last.installs;
  } catch {
    return last.installs;
  }
};
let reading: Promise<number> | undefined;
export const installsNow = () => (reading ??= read());
