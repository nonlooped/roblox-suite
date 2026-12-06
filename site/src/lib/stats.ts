import { site, traction } from "../config/site";

let starsPromise: Promise<number> | undefined;

/**
 * Live GitHub star count, fetched once per build. Falls back to the
 * configured number when offline, rate-limited, or slow, so builds never fail
 * on the network.
 */
export function githubStars(): Promise<number> {
  starsPromise ??= (async () => {
    if (process.env.SITE_OFFLINE === "1") return traction.stars.fallback;
    try {
      const headers: Record<string, string> = {
        accept: "application/vnd.github+json",
        "user-agent": "roblox-suite-site-build",
      };
      if (process.env.GITHUB_TOKEN) headers.authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
      const response = await fetch(`https://api.github.com/repos/${site.repo}`, {
        headers,
        signal: AbortSignal.timeout(4000),
      });
      if (!response.ok) return traction.stars.fallback;
      const body = (await response.json()) as { stargazers_count?: unknown };
      const count = body.stargazers_count;
      return typeof count === "number" && count > 0 ? count : traction.stars.fallback;
    } catch {
      return traction.stars.fallback;
    }
  })();
  return starsPromise;
}
