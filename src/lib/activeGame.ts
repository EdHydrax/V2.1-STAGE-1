import { useEffect } from "react";

const ACTIVE_GAMES = new Set<string>();
const LISTENERS = new Set<() => void>();

function notify() {
  for (const cb of LISTENERS) cb();
}

export function setGameActive(key: string, active: boolean) {
  const had = ACTIVE_GAMES.has(key);
  if (active && !had) {
    ACTIVE_GAMES.add(key);
    notify();
  } else if (!active && had) {
    ACTIVE_GAMES.delete(key);
    notify();
  }
}

export function isAnyGameActive(): boolean {
  return ACTIVE_GAMES.size > 0;
}

export function subscribeActiveGame(cb: () => void): () => void {
  LISTENERS.add(cb);
  return () => {
    LISTENERS.delete(cb);
  };
}

export function useGameActivity(key: string, active: boolean) {
  useEffect(() => {
    setGameActive(key, active);
    return () => setGameActive(key, false);
  }, [key, active]);
}
