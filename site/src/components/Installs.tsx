import { useEffect, useState } from "react";
import { better, round } from "../installs";

/** The sign behind the stones: the number from when the site was built, and a newer one as soon as there is one. */
export function Installs({ built, href }: { built: number; href: string }) {
  const [count, setCount] = useState(built);

  useEffect(() => {
    // Only the site that is online has this address.
    if (!import.meta.env.PROD) return;
    const gone = new AbortController();
    fetch("/api/stats/", { signal: gone.signal })
      .then((answer) => (answer.ok ? answer.json() : null))
      .then((answer) => setCount((now) => better(answer, now)))
      .catch(() => {});
    return () => gone.abort();
  }, []);

  return (
    <a className="board" href={href}>
      <b>{round(count)}</b> installs
    </a>
  );
}
