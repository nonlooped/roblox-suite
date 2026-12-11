/*
 * GET /api/stats: live GitHub stars and skills.sh installs for the site's
 * counters. Vercel's CDN caches the answer for an hour and serves a stale copy
 * for up to a day while it refreshes, so upstream APIs see about one call an hour.
 *
 * Response: { stars: number | null, installs: number | null, installsLabel: string | null, updatedAt: string }
 * installsLabel is the compact total ("21.4K"), rounded down like the site, for the README badge.
 */

const REPO = "nonlooped/roblox-suite";
const GITHUB_URL = `https://api.github.com/repos/${REPO}`;
// The v1 leaderboard filtered to this repository is what the skills.sh repo page totals.
const SKILLS_V1_URL = `https://skills.sh/api/v1/skills?view=all-time&source=${encodeURIComponent(REPO)}&per_page=500`;
// Fallback when no Vercel OIDC token is available: the public search index, which can lag the repo page.
const SKILLS_SEARCH_URL = `https://skills.sh/api/search?q=${encodeURIComponent(REPO)}&limit=50`;
const TIMEOUT_MS = 5000;

const compact = new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 1, roundingMode: "floor" });

const CACHE_FULL = "public, s-maxage=3600, stale-while-revalidate=86400";
const CACHE_PARTIAL = "public, s-maxage=300, stale-while-revalidate=86400";

async function getJson(url, headers = {}) {
  const response = await fetch(url, {
    headers: { accept: "application/json", "user-agent": "roblox-suite-site", ...headers },
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!response.ok) throw new Error(`${url} answered ${response.status}`);
  return response.json();
}

async function fetchStars() {
  // An optional token lifts the 60 requests per hour unauthenticated limit.
  const token = process.env.GITHUB_TOKEN;
  const repo = await getJson(GITHUB_URL, {
    accept: "application/vnd.github+json",
    ...(token ? { authorization: `Bearer ${token}` } : {}),
  });
  const stars = repo?.stargazers_count;
  if (!Number.isInteger(stars) || stars < 0) throw new Error("GitHub returned no star count");
  return stars;
}

const sumInstalls = (entries) =>
  entries
    .filter((entry) => entry?.source === REPO && Number.isFinite(entry.installs))
    .reduce((sum, entry) => sum + entry.installs, 0);

// skills.sh v1 authenticates Vercel deployments with the project's OIDC token
// (Project Settings > OIDC Federation). It is read per request, never cached.
async function fetchInstallsV1(oidcToken) {
  let total = 0;
  for (let page = 0; page < 10; page++) {
    const data = await getJson(`${SKILLS_V1_URL}&page=${page}`, { authorization: `Bearer ${oidcToken}` });
    total += sumInstalls(Array.isArray(data?.data) ? data.data : []);
    if (!data?.pagination?.hasMore) break;
  }
  if (total <= 0) throw new Error("skills.sh v1 returned no installs for this repository");
  return total;
}

async function fetchInstallsSearch() {
  const data = await getJson(SKILLS_SEARCH_URL);
  // The search is fuzzy, so keep only skills published from this repository.
  const total = sumInstalls(Array.isArray(data?.skills) ? data.skills : []);
  if (total <= 0) throw new Error("skills.sh returned no installs for this repository");
  return total;
}

async function fetchInstalls(request) {
  // Deployed functions get a fresh, request-scoped token in this header (tokens expire after an hour);
  // the environment variable is the fallback for local `vercel dev`, where it comes from `vercel env pull`.
  const oidcToken = request.headers.get("x-vercel-oidc-token") ?? process.env.VERCEL_OIDC_TOKEN;
  if (oidcToken) {
    try {
      return await fetchInstallsV1(oidcToken);
    } catch (error) {
      console.error("stats: skills.sh v1 failed, using search:", error?.message ?? error);
    }
  }
  return fetchInstallsSearch();
}

export default {
  async fetch(request) {
    if (request.method !== "GET" && request.method !== "HEAD") {
      return new Response("Method not allowed", { status: 405, headers: { allow: "GET, HEAD" } });
    }

    const [stars, installs] = await Promise.allSettled([fetchStars(), fetchInstalls(request)]);
    const body = {
      stars: stars.status === "fulfilled" ? stars.value : null,
      installs: installs.status === "fulfilled" ? installs.value : null,
      installsLabel: installs.status === "fulfilled" ? compact.format(installs.value) : null,
      updatedAt: new Date().toISOString(),
    };

    const complete = body.stars !== null && body.installs !== null;
    const empty = body.stars === null && body.installs === null;
    for (const result of [stars, installs]) {
      if (result.status === "rejected") console.error("stats:", result.reason?.message ?? result.reason);
    }

    return Response.json(body, {
      status: empty ? 502 : 200,
      headers: { "cache-control": empty ? "no-store" : complete ? CACHE_FULL : CACHE_PARTIAL },
    });
  },
};
