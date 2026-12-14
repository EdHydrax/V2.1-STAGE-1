const KEY = "eb_focus_v2";
const DAY = 86400000;

export interface FocusEntry {
  at: string | number;
  minutes: number;
  label?: string;
  coins?: number;
}

const dayKey = (d: string | number | Date = new Date()) => {
  const x = new Date(d);
  return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, "0")}-${String(x.getDate()).padStart(2, "0")}`;
};

export function loadFocus(): { history: FocusEntry[]; goal: number; notes: string } {
  try {
    const d = JSON.parse(localStorage.getItem(KEY) || "{}");
    return { history: d.history || [], goal: d.goal || 60, notes: d.notes || "" };
  } catch {
    return { history: [], goal: 60, notes: "" };
  }
}

export const saveFocus = (data: { history: FocusEntry[]; goal: number; notes: string }) =>
  localStorage.setItem(KEY, JSON.stringify(data));

export function focusStats(history: FocusEntry[]) {
  const byDay: Record<string, number> = {};
  history.forEach((s) => {
    const k = dayKey(s.at);
    byDay[k] = (byDay[k] || 0) + s.minutes;
  });
  const today = dayKey();
  let streak = 0;
  let cursor = byDay[today] ? Date.now() : Date.now() - DAY;
  while (byDay[dayKey(cursor)]) {
    streak += 1;
    cursor -= DAY;
  }
  const days = Object.keys(byDay).sort();
  let best = 0;
  let run = 0;
  let prev: string | null = null;
  days.forEach((k) => {
    run = prev && new Date(k).getTime() - new Date(prev).getTime() === DAY ? run + 1 : 1;
    best = Math.max(best, run);
    prev = k;
  });
  const week = Array.from({ length: 7 }, (_, i) => {
    const t = Date.now() - (6 - i) * DAY;
    return {
      key: dayKey(t),
      label: new Date(t).toLocaleDateString(undefined, { weekday: "short" }).slice(0, 2),
      minutes: byDay[dayKey(t)] || 0,
    };
  });
  return {
    streak,
    best: Math.max(best, streak),
    today: byDay[today] || 0,
    week,
    total: history.reduce((a, s) => a + s.minutes, 0),
    sessions: history.length,
  };
}
