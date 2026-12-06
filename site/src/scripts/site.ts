/* Small, dependency-free behaviors: theme, copy buttons, the home switch, the skill picker. */

const root = document.documentElement;
const systemDark = window.matchMedia("(prefers-color-scheme: dark)");
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

/* Theme: flip relative to what is showing. Picking the system theme clears the override. */
for (const button of document.querySelectorAll<HTMLButtonElement>("[data-theme-toggle]")) {
  button.addEventListener("click", () => {
    const current = root.dataset.theme ?? (systemDark.matches ? "dark" : "light");
    const next = current === "dark" ? "light" : "dark";
    const system = systemDark.matches ? "dark" : "light";
    try {
      if (next === system) localStorage.removeItem("theme");
      else localStorage.setItem("theme", next);
    } catch {}
    if (next === system) delete root.dataset.theme;
    else root.dataset.theme = next;
  });
}

/* Copy buttons. */
async function copyText(text: string) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const area = document.createElement("textarea");
    area.value = text;
    area.setAttribute("readonly", "");
    area.style.position = "fixed";
    area.style.opacity = "0";
    document.body.append(area);
    area.select();
    const ok = document.execCommand("copy");
    area.remove();
    return ok;
  }
}

document.addEventListener("click", async (event) => {
  const button = (event.target as Element).closest<HTMLElement>("[data-copy]");
  if (!button) return;
  const ok = await copyText(button.dataset.copy ?? "");
  if (!ok) return;
  button.dataset.copied = "";
  window.clearTimeout(Number(button.dataset.timer));
  button.dataset.timer = String(window.setTimeout(() => delete button.dataset.copied, 1800));
});

/* Home: pick an ask, flip the switch. */
const demo = document.querySelector<HTMLElement>("[data-demo]");
if (demo) {
  const asks = [...demo.querySelectorAll<HTMLButtonElement>("[data-ask]")];
  const toggle = demo.querySelector<HTMLButtonElement>("[data-switch]")!;
  const answer = demo.querySelector<HTMLElement>("[data-answer]")!;
  let current = asks[0]?.dataset.ask ?? "";
  let on = false;
  let touched = false;

  const render = () => {
    for (const ask of asks) ask.setAttribute("aria-pressed", String(ask.dataset.ask === current));
    toggle.setAttribute("aria-checked", String(on));
    answer.toggleAttribute("data-on", on);
    for (const panel of answer.querySelectorAll<HTMLElement>("[data-panel]")) {
      const active = panel.dataset.panel === `${current}:${on ? "on" : "off"}`;
      panel.toggleAttribute("data-active", active);
      panel.setAttribute("aria-hidden", String(!active));
    }
    for (const link of answer.querySelectorAll<HTMLElement>("[data-for]")) {
      link.hidden = link.dataset.for !== current;
    }
  };

  for (const ask of asks) {
    ask.addEventListener("click", () => {
      touched = true;
      current = ask.dataset.ask!;
      render();
    });
  }

  toggle.addEventListener("click", () => {
    touched = true;
    on = !on;
    render();
  });

  render();

  // Flip it on once, the first time the card scrolls into view.
  if (reducedMotion.matches) {
    on = true;
    render();
  } else if ("IntersectionObserver" in window) {
    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        observer.disconnect();
        window.setTimeout(() => {
          if (touched) return;
          on = true;
          render();
        }, 1100);
      },
      { threshold: 0.6 },
    );
    observer.observe(answer);
  }
}

/* Install: choose one skill, get its command. */
const picker = document.querySelector<HTMLSelectElement>("[data-skill-picker]");
if (picker) {
  const target = document.getElementById(picker.dataset.target!)!;
  const text = target.querySelector<HTMLElement>("[data-copy-text]")!;
  const update = () => {
    const command = `${picker.dataset.base} --skill ${picker.value}`;
    target.dataset.copy = command;
    text.replaceChildren(
      ...command.split(" ").flatMap((token, index) => {
        const span = document.createElement("span");
        span.className = "tok";
        span.textContent = token;
        return index > 0 ? [" ", span] : [span];
      }),
    );
    target.setAttribute("aria-label", `${target.getAttribute("aria-label")?.split(":")[0]}: ${command}`);
  };
  picker.addEventListener("change", update);
  update();
}
