import { useEffect, useRef, useState } from "react";
import { addCoin } from "../coins";

// Where they hang, as shares of the picture, and how wide they are there.
const coins = [
  { x: 30.9, y: 58.7, size: 3.7 },
  { x: 41.25, y: 57.1, size: 2.7 },
  { x: 50.75, y: 57.9, size: 2.7 },
  { x: 60.55, y: 56.8, size: 2.7 },
  { x: 74.4, y: 57.3, size: 3.4 },
];

/** Coins to pick up. Each goes to the number in the bar, and comes back a little later. */
export function Coins() {
  return (
    <div className="coins">
      {coins.map((coin, i) => (
        <Coin key={i} {...coin} turn={i} />
      ))}
    </div>
  );
}

function Coin({ x, y, size, turn }: (typeof coins)[number] & { turn: number }) {
  const [gone, setGone] = useState(false);
  const self = useRef<HTMLButtonElement>(null);
  const timer = useRef(0);
  useEffect(() => () => clearTimeout(timer.current), []);

  const pick = () => {
    if (gone) return;
    const coin = self.current!.firstElementChild as HTMLElement;
    const from = coin.getBoundingClientRect();
    const scroll = scrollY;
    setGone(true);
    timer.current = window.setTimeout(() => setGone(false), 6000);
    const purse = document.querySelector(".purse i");
    if (!purse || matchMedia("(prefers-reduced-motion: reduce)").matches) return addCoin();
    const to = purse.getBoundingClientRect();
    const flying = coin.cloneNode() as HTMLElement;
    flying.classList.add("flying");
    Object.assign(flying.style, { left: `${from.left}px`, top: `${from.top + scroll}px`, width: `${from.width}px` });
    document.querySelector(".site")!.append(flying);
    const dx = to.left + to.width / 2 - from.left - from.width / 2;
    const dy = to.top + to.height / 2 - from.top - from.height / 2;
    const flight = flying.animate(
      [
        { translate: "0 0", scale: 1, easing: "cubic-bezier(.3, 0, .6, 1)" },
        { translate: `${dx * 0.12}px -26px`, scale: 1.15, offset: 0.28, easing: "cubic-bezier(.5, 0, .3, 1)" },
        { translate: `${dx}px ${dy}px`, scale: to.width / from.width },
      ],
      { duration: 620 },
    );
    flight.onfinish = flight.oncancel = () => {
      flying.remove();
      addCoin();
    };
  };

  return (
    <button
      ref={self}
      type="button"
      aria-label="Pick up a coin"
      aria-disabled={gone || undefined}
      data-gone={gone ? "" : undefined}
      style={{ left: `${x}%`, top: `${y}%`, width: `${size}%`, ["--turn" as string]: turn }}
      onClick={pick}
    >
      <i className="coin" />
    </button>
  );
}
