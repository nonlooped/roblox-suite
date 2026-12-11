export {};

const root = document.documentElement;
const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;

/* Copy buttons: one delegated handler. */
document.addEventListener("click", async (event) => {
  const button = (event.target as HTMLElement).closest<HTMLButtonElement>("[data-copy]");
  if (!button) return;
  const status = button.querySelector<HTMLElement>("[data-copy-status]");
  let copied = true;
  try {
    await navigator.clipboard.writeText(button.dataset.copy!);
  } catch {
    copied = false;
    const source = button.closest(".cmd, .prompt, [data-copy-scope]")?.querySelector("code, [data-copy-source]");
    if (source) getSelection()?.selectAllChildren(source);
  }
  button.classList.toggle("is-copied", copied);
  if (status) status.textContent = copied ? "Copied to clipboard" : "Selected. Press Ctrl+C or Cmd+C to copy.";
  clearTimeout(Number(button.dataset.timer));
  button.dataset.timer = String(
    setTimeout(() => {
      button.classList.remove("is-copied");
      if (status) status.textContent = "";
    }, 1800),
  );
});

/* Red pen: a marked block draws its marks once it is on screen. */
const draw = (sheet: HTMLElement) => {
  sheet.classList.remove("is-drawn");
  void sheet.offsetWidth;
  sheet.classList.add("is-drawn");
};

const sheets = [...document.querySelectorAll<HTMLElement>("[data-pen]")];
if (reduced || !("IntersectionObserver" in window)) {
  sheets.forEach((sheet) => sheet.classList.add("is-drawn"));
} else {
  const seen = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        draw(entry.target as HTMLElement);
        seen.unobserve(entry.target);
      }
    },
    { threshold: 0.35 },
  );
  sheets.forEach((sheet) => {
    if (sheet.closest("[hidden]")) return;
    seen.observe(sheet);
  });
}

/* Tabs: click or arrow keys, one panel shown at a time. */
for (const tabs of document.querySelectorAll<HTMLElement>("[data-tabs]")) {
  const buttons = [...tabs.querySelectorAll<HTMLButtonElement>("[role=tab]")];
  const select = (next: HTMLButtonElement, focus = false) => {
    for (const button of buttons) {
      const on = button === next;
      button.setAttribute("aria-selected", String(on));
      button.tabIndex = on ? 0 : -1;
      const panel = document.getElementById(button.getAttribute("aria-controls")!);
      if (!panel) continue;
      panel.hidden = !on;
      const sheet = panel.querySelector<HTMLElement>("[data-pen]");
      if (on && sheet) reduced ? sheet.classList.add("is-drawn") : draw(sheet);
    }
    if (focus) next.focus();
  };
  buttons.forEach((button, index) => {
    button.addEventListener("click", () => select(button));
    button.addEventListener("keydown", (event) => {
      const step = event.key === "ArrowDown" || event.key === "ArrowRight" ? 1 : event.key === "ArrowUp" || event.key === "ArrowLeft" ? -1 : 0;
      if (event.key === "Home") return (event.preventDefault(), select(buttons[0], true));
      if (event.key === "End") return (event.preventDefault(), select(buttons[buttons.length - 1], true));
      if (!step) return;
      event.preventDefault();
      select(buttons[(index + step + buttons.length) % buttons.length], true);
    });
  });
}

/* Skills filter. */
const input = document.querySelector<HTMLInputElement>("[data-filter]");
if (input) {
  const groups = [...document.querySelectorAll<HTMLElement>("[data-group]")];
  const empty = document.querySelector<HTMLElement>("[data-empty]");
  const count = document.querySelector<HTMLElement>("[data-count]");
  const total = document.querySelectorAll("[data-search]").length;
  const run = () => {
    const query = input.value.trim().toLowerCase();
    let shown = 0;
    for (const group of groups) {
      let inGroup = 0;
      for (const item of group.querySelectorAll<HTMLElement>("[data-search]")) {
        const match = !query || item.dataset.search!.includes(query);
        item.hidden = !match;
        if (match) inGroup++;
      }
      group.hidden = inGroup === 0;
      shown += inGroup;
    }
    if (empty) empty.hidden = shown > 0;
    if (count) count.textContent = query ? `${shown} of ${total}` : `${total}`;
  };
  input.addEventListener("input", run);
  run();

  // "/" jumps to the filter from anywhere on the page that is not already a text field.
  document.addEventListener("keydown", (event) => {
    if (event.key !== "/" || event.metaKey || event.ctrlKey || event.altKey) return;
    if ((event.target as HTMLElement).closest("input, textarea, select, [contenteditable]")) return;
    event.preventDefault();
    input.focus();
    input.select();
  });
}

/*
 * Theme: follows the device until the visitor picks the other one. Picking the
 * theme the device already uses clears the pin, so the site follows it again.
 */
type Theme = "light" | "dark";
const THEME_KEY = "roblox-suite:theme";
const THEME_COLOR: Record<Theme, string> = { light: "#f5f0e7", dark: "#131211" };
const darkQuery = matchMedia("(prefers-color-scheme: dark)");
const systemTheme = (): Theme => (darkQuery.matches ? "dark" : "light");
const currentTheme = (): Theme => (root.dataset.theme === "light" || root.dataset.theme === "dark" ? root.dataset.theme : systemTheme());
const themeToggle = document.querySelector<HTMLButtonElement>("[data-theme-toggle]");

const syncThemeToggle = () => {
  if (!themeToggle) return;
  const label = `Switch to ${currentTheme() === "dark" ? "light" : "dark"} theme`;
  themeToggle.setAttribute("aria-label", label);
  themeToggle.title = label;
};

const setTheme = (theme: Theme) => {
  const pinned = theme !== systemTheme();
  if (pinned) root.dataset.theme = theme;
  else delete root.dataset.theme;
  try {
    if (pinned) localStorage.setItem(THEME_KEY, theme);
    else localStorage.removeItem(THEME_KEY);
  } catch {
    /* Storage blocked: the choice lasts for this page only. */
  }
  for (const meta of document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]')) {
    const own: Theme = meta.media.includes("dark") ? "dark" : "light";
    meta.content = THEME_COLOR[pinned ? theme : own];
  }
  syncThemeToggle();
};

themeToggle?.addEventListener("click", () => setTheme(currentTheme() === "dark" ? "light" : "dark"));
darkQuery.addEventListener("change", syncThemeToggle);
syncThemeToggle();

/*
 * Live counts: GitHub stars and skills.sh installs. The page ships baked-in
 * floors; a cached copy (15 minutes) applies at once, then /api/stats refreshes
 * in the background. Without the endpoint (local dev), stars come straight from
 * the GitHub API and installs keep their baked-in value.
 */
interface LiveStats {
  installs: number | null;
  stars: number | null;
  at: number;
}

const STATS_KEY = "roblox-suite:stats";
const STATS_TTL = 15 * 60 * 1000;
const GITHUB_REPO_API = "https://api.github.com/repos/nonlooped/roblox-suite";
const countFormat = new Intl.NumberFormat("en-US");
// Installs match skills.sh ("21.5K"), rounded down so the "+" after them stays true.
const installFormat = new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 1, roundingMode: "floor" } as Intl.NumberFormatOptions);
const isCount = (value: unknown): value is number => typeof value === "number" && Number.isFinite(value) && value > 0;

const readStats = (): LiveStats | null => {
  try {
    const parsed = JSON.parse(localStorage.getItem(STATS_KEY) ?? "null");
    if (!parsed || typeof parsed.at !== "number") return null;
    return { installs: isCount(parsed.installs) ? parsed.installs : null, stars: isCount(parsed.stars) ? parsed.stars : null, at: parsed.at };
  } catch {
    return null;
  }
};

const writeStats = (value: LiveStats) => {
  try {
    localStorage.setItem(STATS_KEY, JSON.stringify(value));
  } catch {
    /* Storage blocked: the next visit fetches again. */
  }
};

const applyStats = (value: LiveStats) => {
  for (const key of ["installs", "stars"] as const) {
    const count = value[key];
    if (!isCount(count)) continue;
    const text = (key === "installs" ? installFormat : countFormat).format(count);
    for (const node of document.querySelectorAll<HTMLElement>(`[data-stat="${key}"]`)) {
      if (node.textContent !== text) node.textContent = text;
      node.closest<HTMLElement>("[data-stat-card]")?.setAttribute("data-live", "");
    }
  }
  if (isCount(value.stars)) {
    const label = `Star Roblox Suite on GitHub, ${countFormat.format(value.stars)} stars`;
    for (const link of document.querySelectorAll("[data-star-link]")) link.setAttribute("aria-label", label);
  }
};

const getJson = async (url: string): Promise<Record<string, unknown>> => {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 6000);
  try {
    const response = await fetch(url, { signal: controller.signal, headers: { accept: "application/json" } });
    if (!response.ok || !response.headers.get("content-type")?.includes("json")) throw new Error(`${url}: ${response.status}`);
    return await response.json();
  } finally {
    clearTimeout(timer);
  }
};

const refreshStats = async (previous: LiveStats | null) => {
  let installs: number | null = null;
  let stars: number | null = null;
  try {
    const live = await getJson("/api/stats/");
    if (isCount(live.installs)) installs = live.installs;
    if (isCount(live.stars)) stars = live.stars;
  } catch {
    /* No endpoint here; fall through to GitHub for stars. */
  }
  if (stars === null) {
    try {
      const repo = await getJson(GITHUB_REPO_API);
      if (isCount(repo.stargazers_count)) stars = repo.stargazers_count;
    } catch {
      /* Rate-limited or offline: keep what the page already shows. */
    }
  }
  const next: LiveStats = { installs: installs ?? previous?.installs ?? null, stars: stars ?? previous?.stars ?? null, at: Date.now() };
  if (installs === null && stars === null) return;
  writeStats(next);
  applyStats(next);
};

if (document.querySelector("[data-stat]")) {
  const cached = readStats();
  if (cached) applyStats(cached);
  if (!cached || Date.now() - cached.at > STATS_TTL) {
    const idle = window.requestIdleCallback ?? ((run: () => void) => setTimeout(run, 200));
    idle(() => void refreshStats(cached));
  }
}

/* Skill docs: the "On this page" rail follows the section being read. */
const tocLinks = [...document.querySelectorAll<HTMLAnchorElement>("[data-toc]")];
if (tocLinks.length > 0 && "IntersectionObserver" in window) {
  const byId = new Map(tocLinks.map((link) => [link.hash.slice(1), link]));
  const visible = new Set<string>();
  const mark = () => {
    // The first section in document order that is on screen wins.
    const current = tocLinks.find((link) => visible.has(link.hash.slice(1))) ?? null;
    for (const link of tocLinks) {
      if (link === current) link.setAttribute("aria-current", "location");
      else link.removeAttribute("aria-current");
    }
  };
  const spy = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) visible.add(entry.target.id);
        else visible.delete(entry.target.id);
      }
      if (visible.size > 0) mark();
    },
    { rootMargin: "-15% 0px -55% 0px" },
  );
  // Until a section reaches the reading line, the first one is where the reader is headed.
  tocLinks[0].setAttribute("aria-current", "location");
  for (const id of byId.keys()) {
    const section = document.getElementById(id);
    if (section) spy.observe(section);
  }
}

/* Skill docs: the sidebar folds into a toggle on narrow screens. */
const side = document.querySelector<HTMLElement>("[data-side]");
if (side) {
  const toggle = side.querySelector<HTMLButtonElement>("[data-side-toggle]");
  toggle?.addEventListener("click", () => {
    const open = side.classList.toggle("is-open");
    toggle.setAttribute("aria-expanded", String(open));
  });
  // On wide screens the list scrolls on its own; bring the current skill into view.
  const list = side.querySelector<HTMLElement>("[data-side-list]");
  const active = list?.querySelector<HTMLElement>("[aria-current=page]");
  if (list && active && list.scrollHeight > list.clientHeight) {
    list.scrollTop = active.offsetTop - list.clientHeight / 2 + active.offsetHeight / 2;
  }
}
