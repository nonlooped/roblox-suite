// The coins in the picture. The number is used in the first example, so that it is about your own.
import { useSyncExternalStore } from "react";

let count = 0;
const heard = new Set<() => void>();

export function addCoin() {
  count++;
  heard.forEach((f) => f());
}

export const useCoins = () =>
  useSyncExternalStore(
    (f) => (heard.add(f), () => void heard.delete(f)),
    () => count,
    () => 0,
  );
