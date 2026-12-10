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
    const source = button.closest(".cmd, .prompt")?.querySelector("code, [data-copy-source]");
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

/* Blue pencil: a sheet draws its marks once it is on screen. */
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
}

/* Header: a hairline once the page scrolls. */
const header = document.querySelector<HTMLElement>("[data-header]");
if (header) {
  const update = () => root.classList.toggle("is-scrolled", scrollY > 8);
  addEventListener("scroll", update, { passive: true });
  update();
}
