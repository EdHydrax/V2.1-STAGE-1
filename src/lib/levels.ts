export interface LevelInfo {
  level: number;
  xp: number;
  currentLevelXp: number;
  nextLevelXp: number;
  progress: number;
}

export interface LevelTierDef {
  id: "rookie" | "spark" | "emerald" | "gold" | "crimson" | "plasma" | "inferno" | "celestial" | "immortal";
  minLevel: number;
  label: string;
  desc: string;
}

export const LEVEL_TIERS: LevelTierDef[] = [
  { id: "rookie", minLevel: 1, label: "ROOKIE", desc: "Slate border · clean mono tag" },
  { id: "spark", minLevel: 10, label: "SPARK", desc: "Cyan frame · lightning emblem" },
  { id: "emerald", minLevel: 25, label: "SURGE", desc: "Neon lime aura · star emblem" },
  { id: "gold", minLevel: 50, label: "SOLAR", desc: "24K gold shimmer · crown emblem" },
  { id: "crimson", minLevel: 100, label: "APEX", desc: "Crimson ember glow · bold display font" },
  { id: "plasma", minLevel: 200, label: "NOVA", desc: "Prismatic magenta-cyan frame · gem crest" },
  { id: "inferno", minLevel: 300, label: "ARCANE FLAME", desc: "Flickering flame · glowing purple font" },
  { id: "celestial", minLevel: 400, label: "CELESTIAL", desc: "Radiant astral azure & gold halo" },
  { id: "immortal", minLevel: 500, label: "LEGEND 500", desc: "Prismatic mythic crown · golden shimmer" },
];

export const MAX_LEVEL = 500;

export function xpForLevel(level: number): number {
  const l = Math.max(1, Math.min(MAX_LEVEL, Math.floor(level)));
  if (l <= 1) return 0;
  return Math.floor(85 * (l - 1) + 1.2 * Math.pow(l - 1, 1.85));
}

export function levelFromXp(rawXp: number): LevelInfo {
  const xp = Math.max(0, Math.floor(rawXp || 0));
  let lo = 1;
  let hi = MAX_LEVEL;
  while (lo < hi) {
    const mid = Math.ceil((lo + hi) / 2);
    if (xpForLevel(mid) <= xp) lo = mid;
    else hi = mid - 1;
  }
  const level = lo;
  const currentLevelXp = xpForLevel(level);
  if (level >= MAX_LEVEL) {
    return { level: MAX_LEVEL, xp, currentLevelXp, nextLevelXp: currentLevelXp, progress: 1 };
  }
  const nextLevelXp = xpForLevel(level + 1);
  const span = Math.max(1, nextLevelXp - currentLevelXp);
  const progress = Math.max(0, Math.min(1, (xp - currentLevelXp) / span));
  return { level, xp, currentLevelXp, nextLevelXp, progress };
}

export function getLevelTier(level: number): LevelTierDef {
  const lvl = Math.max(1, Math.floor(level || 1));
  let matched = LEVEL_TIERS[0];
  for (const tier of LEVEL_TIERS) {
    if (lvl >= tier.minLevel) matched = tier;
  }
  return matched;
}
