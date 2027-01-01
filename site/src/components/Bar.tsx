import { Button, TopNav } from "as-one";
import { Moon, Sun } from "lucide-react";
import { flushSync } from "react-dom";
import { useEffect, useState, useSyncExternalStore } from "react";
import { useCoins } from "../coins";
import { GitHub, Mark } from "./icons";

export function Bar({ repo }: { repo: string }) {
  const coins = useCoins();
  const narrow = useNarrow();
  return (
    <TopNav.Root collapseAt={0} className="bar">
      <TopNav.Brand>
        <Mark />
        <span>Roblox Suite</span>
      </TopNav.Brand>
      <TopNav.Actions>
        <span className="purse" data-empty={coins ? undefined : ""} role="status" aria-label={coins ? `${coins} ${coins === 1 ? "coin" : "coins"}` : undefined}>
          <i className="coin" key={coins} />
          <b aria-hidden>{coins}</b>
        </span>
        <DayNight />
        <Button key={String(narrow)} weight="soft" href={repo} icon={<GitHub />} aria-label="Star on GitHub">
          {narrow ? "Star" : "Star on GitHub"}
        </Button>
      </TopNav.Actions>
    </TopNav.Root>
  );
}

const phone = "(width < 480px)";
const useNarrow = () =>
  useSyncExternalStore(
    (f) => {
      const media = matchMedia(phone);
      media.addEventListener("change", f);
      return () => media.removeEventListener("change", f);
    },
    () => matchMedia(phone).matches,
    () => false,
  );

/** The same place by day and by night. */
function DayNight() {
  const [night, setNight] = useState(false);
  useEffect(() => {
    const dark = matchMedia("(prefers-color-scheme: dark)");
    const read = () => setNight((document.documentElement.dataset.scheme ?? (dark.matches ? "dark" : "light")) === "dark");
    read();
    dark.addEventListener("change", read);
    return () => dark.removeEventListener("change", read);
  }, []);

  const turn = async () => {
    const next = night ? "light" : "dark";
    const root = document.documentElement;
    // The other picture is only fetched when it is asked for.
    const other = document.querySelector<HTMLImageElement>(`.place img[data-for=${next}]`);
    if (other) {
      other.loading = "eager";
      await other.decode().catch(() => {});
    }
    const change = () => {
      root.dataset.scheme = next;
      localStorage.setItem("scheme", next);
      flushSync(() => setNight(next === "dark"));
    };
    if (!document.startViewTransition) return change();
    root.dataset.turning = "";
    await document.startViewTransition(change).finished.catch(() => {});
    delete root.dataset.turning;
  };

  return (
    <Button
      weight="soft"
      aria-label={night ? "Switch to day mode" : "Switch to night mode"}
      icon={night ? <Sun strokeWidth={1.8} /> : <Moon strokeWidth={1.8} />}
      onClick={turn}
    />
  );
}
