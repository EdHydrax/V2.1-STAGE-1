export type RarityId = "common" | "rare" | "legendary" | "specialised" | "prismatic";

export interface RarityDef {
  id: RarityId;
  label: string;
  short: string;
  color: string;
  hex: number;
  damageMult: number;
  rangeMult: number;
  magMult: number;
  reloadMult: number;
  spreadMult: number;
  weight: number;
}

export const RARITY_ORDER: RarityId[] = ["common", "rare", "legendary", "specialised", "prismatic"];

export const RARITIES: Record<RarityId, RarityDef> = {
  common: {
    id: "common",
    label: "Common",
    short: "COM",
    color: "#9ca3af",
    hex: 0x9ca3af,
    damageMult: 1.0,
    rangeMult: 1.0,
    magMult: 1.0,
    reloadMult: 1.0,
    spreadMult: 1.0,
    weight: 45,
  },
  rare: {
    id: "rare",
    label: "Rare",
    short: "RARE",
    color: "#14b8a6",
    hex: 0x14b8a6,
    damageMult: 1.18,
    rangeMult: 1.16,
    magMult: 1.2,
    reloadMult: 0.92,
    spreadMult: 0.9,
    weight: 30,
  },
  legendary: {
    id: "legendary",
    label: "Legendary",
    short: "LEG",
    color: "#fbbf24",
    hex: 0xfbbf24,
    damageMult: 1.38,
    rangeMult: 1.32,
    magMult: 1.4,
    reloadMult: 0.84,
    spreadMult: 0.78,
    weight: 16,
  },
  specialised: {
    id: "specialised",
    label: "Specialised",
    short: "SPEC",
    color: "#ef4444",
    hex: 0xef4444,
    damageMult: 1.62,
    rangeMult: 1.5,
    magMult: 1.65,
    reloadMult: 0.74,
    spreadMult: 0.66,
    weight: 7,
  },
  prismatic: {
    id: "prismatic",
    label: "Prismatic",
    short: "PRISM",
    color: "#e879f9",
    hex: 0xe879f9,
    damageMult: 2.05,
    rangeMult: 1.75,
    magMult: 1.85,
    reloadMult: 0.62,
    spreadMult: 0.48,
    weight: 2,
  },
};

export type WeaponCategory = "ar" | "shotgun" | "smg" | "sniper" | "pistol";

export type WeaponId =
  | "scar"
  | "burst"
  | "tactial"
  | "olympia"
  | "switchback"
  | "multiblaster"
  | "oblitterator"
  | "dragonfire"
  | "zexer"
  | "surge_smg"
  | "karra"
  | "pathfinder"
  | "pathfinder_x"
  | "tremminton_t50"
  | "heavy_pistol"
  | "revolver"
  | "huntsmans_revolver"
  | "dual_pistols"
  | "cougar"
  | "ray_gun";

export interface WeaponDef {
  id: WeaponId;
  name: string;
  category: WeaponCategory;
  categoryLabel: string;
  desc: string;
  baseDmg: number;
  headMult: number;
  fireRate: number; // shots or bursts per second
  baseRange: number; // meters
  baseMag: number;
  reloadSec: number;
  adsFov: number;
  spread: number;
  adsSpread: number;
  pellets: number;
  burstCount: number;
  auto: boolean;
  hasScope?: boolean;
  recoilPitch: number;
  tracerColor: number;
  stunSec?: number;
  slowFactor?: number;
  splashRadius?: number;
  preferredRarity?: RarityId;
}

export const WEAPONS: Record<WeaponId, WeaponDef> = {
  scar: {
    id: "scar",
    name: "SCAR",
    category: "ar",
    categoryLabel: "Paintball AR",
    desc: "versatile full-auto paintball assault marker with heavy mid-range splat",
    baseDmg: 24,
    headMult: 1.5,
    fireRate: 5.8,
    baseRange: 88,
    baseMag: 28,
    reloadSec: 1.85,
    adsFov: 54,
    spread: 0.018,
    adsSpread: 0.0045,
    pellets: 1,
    burstCount: 1,
    auto: true,
    recoilPitch: 0.015,
    tracerColor: 0xfde047,
  },
  burst: {
    id: "burst",
    name: "Burst",
    category: "ar",
    categoryLabel: "Paintball AR",
    desc: "3-paintball burst marker built for crisp mid-to-long-range tags",
    baseDmg: 19,
    headMult: 1.55,
    fireRate: 2.35,
    baseRange: 96,
    baseMag: 27,
    reloadSec: 1.9,
    adsFov: 52,
    spread: 0.014,
    adsSpread: 0.0035,
    pellets: 1,
    burstCount: 3,
    auto: false,
    recoilPitch: 0.013,
    tracerColor: 0x38bdf8,
  },
  tactial: {
    id: "tactial",
    name: "Tactial Rifle",
    category: "ar",
    categoryLabel: "Paintball AR",
    desc: "precision red-dot paintball carbine with tight ADS optic & low bloom",
    baseDmg: 26,
    headMult: 1.6,
    fireRate: 4.9,
    baseRange: 108,
    baseMag: 22,
    reloadSec: 1.7,
    adsFov: 44,
    spread: 0.013,
    adsSpread: 0.002,
    pellets: 1,
    burstCount: 1,
    auto: true,
    recoilPitch: 0.012,
    tracerColor: 0x4ade80,
  },
  olympia: {
    id: "olympia",
    name: "Olympia",
    category: "shotgun",
    categoryLabel: "Paintball Shotgun",
    desc: "double-barrel 8-ball scatter paintball blaster — devastating up close",
    baseDmg: 14,
    headMult: 1.4,
    fireRate: 2.3,
    baseRange: 25,
    baseMag: 2,
    reloadSec: 1.75,
    adsFov: 60,
    spread: 0.072,
    adsSpread: 0.048,
    pellets: 8,
    burstCount: 1,
    auto: false,
    recoilPitch: 0.042,
    tracerColor: 0xfb923c,
  },
  switchback: {
    id: "switchback",
    name: "Switchback Shotgun",
    category: "shotgun",
    categoryLabel: "Paintball Shotgun",
    desc: "rapid-pump 7-pellet tactical scattergun built for aggressive pushes",
    baseDmg: 16,
    headMult: 1.45,
    fireRate: 2.9,
    baseRange: 28,
    baseMag: 6,
    reloadSec: 1.85,
    adsFov: 58,
    spread: 0.064,
    adsSpread: 0.042,
    pellets: 7,
    burstCount: 1,
    auto: false,
    recoilPitch: 0.036,
    tracerColor: 0xfacc15,
  },
  multiblaster: {
    id: "multiblaster",
    name: "Multiblaster",
    category: "smg",
    categoryLabel: "Paintball SMG",
    desc: "twin-hopper ultra-RPM paintball shredder for close-range sprays",
    baseDmg: 12,
    headMult: 1.4,
    fireRate: 12.2,
    baseRange: 44,
    baseMag: 34,
    reloadSec: 1.65,
    adsFov: 58,
    spread: 0.035,
    adsSpread: 0.018,
    pellets: 1,
    burstCount: 1,
    auto: true,
    recoilPitch: 0.009,
    tracerColor: 0x22d3ee,
  },
  oblitterator: {
    id: "oblitterator",
    name: "Oblitterator",
    category: "smg",
    categoryLabel: "Paintball SMG",
    desc: "high-caliber drum paintball SMG that splashes shields in seconds",
    baseDmg: 17,
    headMult: 1.45,
    fireRate: 8.6,
    baseRange: 52,
    baseMag: 30,
    reloadSec: 1.95,
    adsFov: 56,
    spread: 0.029,
    adsSpread: 0.014,
    pellets: 1,
    burstCount: 1,
    auto: true,
    recoilPitch: 0.012,
    tracerColor: 0xc084fc,
  },
  dragonfire: {
    id: "dragonfire",
    name: "Dragonfire",
    category: "smg",
    categoryLabel: "Paintball SMG",
    desc: "blistering neon-orange paintball SMG with fast handling",
    baseDmg: 14,
    headMult: 1.45,
    fireRate: 10.4,
    baseRange: 48,
    baseMag: 32,
    reloadSec: 1.75,
    adsFov: 57,
    spread: 0.032,
    adsSpread: 0.016,
    pellets: 1,
    burstCount: 1,
    auto: true,
    recoilPitch: 0.01,
    tracerColor: 0xf97316,
  },
  zexer: {
    id: "zexer",
    name: "Zexer",
    category: "smg",
    categoryLabel: "Paintball SMG",
    desc: "stabilized mid-range tactical SMG with laser-tight ADS tracking",
    baseDmg: 16,
    headMult: 1.5,
    fireRate: 9.4,
    baseRange: 66,
    baseMag: 30,
    reloadSec: 1.65,
    adsFov: 53,
    spread: 0.024,
    adsSpread: 0.008,
    pellets: 1,
    burstCount: 1,
    auto: true,
    recoilPitch: 0.01,
    tracerColor: 0xa3e635,
  },
  surge_smg: {
    id: "surge_smg",
    name: "Surge SMG",
    category: "smg",
    categoryLabel: "Specialised Stun SMG",
    desc: "rapid-fire arc SMG that electro-stuns targets and slows enemy speed",
    baseDmg: 15,
    headMult: 1.45,
    fireRate: 11.4,
    baseRange: 56,
    baseMag: 36,
    reloadSec: 1.7,
    adsFov: 55,
    spread: 0.026,
    adsSpread: 0.011,
    pellets: 1,
    burstCount: 1,
    auto: true,
    recoilPitch: 0.01,
    tracerColor: 0x06b6d4,
    stunSec: 1.8,
    slowFactor: 0.42,
    preferredRarity: "specialised",
  },
  karra: {
    id: "karra",
    name: "KARRA",
    category: "sniper",
    categoryLabel: "Paintball Sniper",
    desc: "heavy bolt-action long-barrel paintball sniper — huge scoped splats",
    baseDmg: 82,
    headMult: 1.9,
    fireRate: 0.8,
    baseRange: 215,
    baseMag: 5,
    reloadSec: 2.3,
    adsFov: 25,
    spread: 0.044,
    adsSpread: 0.0005,
    pellets: 1,
    burstCount: 1,
    auto: false,
    hasScope: true,
    recoilPitch: 0.05,
    tracerColor: 0xf43f5e,
  },
  tremminton_t50: {
    id: "tremminton_t50",
    name: "Tremminton T50",
    category: "sniper",
    categoryLabel: "Hunting Rifle",
    desc: "hard-hitting precision hunting rifle built for clean long-range picks",
    baseDmg: 74,
    headMult: 1.85,
    fireRate: 1.05,
    baseRange: 205,
    baseMag: 6,
    reloadSec: 2.1,
    adsFov: 32,
    spread: 0.036,
    adsSpread: 0.0008,
    pellets: 1,
    burstCount: 1,
    auto: false,
    hasScope: true,
    recoilPitch: 0.042,
    tracerColor: 0xfbbf24,
  },
  pathfinder: {
    id: "pathfinder",
    name: "Pathfinder",
    category: "sniper",
    categoryLabel: "Paintball Sniper",
    desc: "semi-auto marksman paintball sniper for rapid scoped follow-ups",
    baseDmg: 54,
    headMult: 1.75,
    fireRate: 1.95,
    baseRange: 190,
    baseMag: 8,
    reloadSec: 2.0,
    adsFov: 31,
    spread: 0.032,
    adsSpread: 0.0012,
    pellets: 1,
    burstCount: 1,
    auto: false,
    hasScope: true,
    recoilPitch: 0.032,
    tracerColor: 0x34d399,
  },
  pathfinder_x: {
    id: "pathfinder_x",
    name: "Pathfinder X",
    category: "sniper",
    categoryLabel: "Twin-Shot Sniper",
    desc: "upgraded Pathfinder firing a devastating 2-round hyper-velocity double-tap",
    baseDmg: 62,
    headMult: 1.75,
    fireRate: 1.7,
    baseRange: 195,
    baseMag: 10,
    reloadSec: 2.0,
    adsFov: 30,
    spread: 0.028,
    adsSpread: 0.0009,
    pellets: 1,
    burstCount: 2,
    auto: false,
    hasScope: true,
    recoilPitch: 0.034,
    tracerColor: 0x10b981,
    preferredRarity: "legendary",
  },
  heavy_pistol: {
    id: "heavy_pistol",
    name: "Heavy Pistol",
    category: "pistol",
    categoryLabel: "Paintball Pistol",
    desc: "high-pressure hand-cannon paintball marker with massive single-ball punch",
    baseDmg: 42,
    headMult: 1.8,
    fireRate: 2.25,
    baseRange: 68,
    baseMag: 7,
    reloadSec: 1.55,
    adsFov: 56,
    spread: 0.022,
    adsSpread: 0.0042,
    pellets: 1,
    burstCount: 1,
    auto: false,
    recoilPitch: 0.034,
    tracerColor: 0xfbbf24,
  },
  revolver: {
    id: "revolver",
    name: "Revolver",
    category: "pistol",
    categoryLabel: "Paintball Pistol",
    desc: "6-chamber rotary paintball wheelgun with razor-sharp precision",
    baseDmg: 36,
    headMult: 1.75,
    fireRate: 2.85,
    baseRange: 65,
    baseMag: 6,
    reloadSec: 1.65,
    adsFov: 56,
    spread: 0.019,
    adsSpread: 0.0036,
    pellets: 1,
    burstCount: 1,
    auto: false,
    recoilPitch: 0.029,
    tracerColor: 0xec4899,
  },
  huntsmans_revolver: {
    id: "huntsmans_revolver",
    name: "The Huntsman's Revolver",
    category: "pistol",
    categoryLabel: "Scoped Hand Cannon",
    desc: "long-barrel scoped sidearm engineered for extreme super-long-distance tags",
    baseDmg: 54,
    headMult: 1.9,
    fireRate: 2.1,
    baseRange: 175,
    baseMag: 6,
    reloadSec: 1.75,
    adsFov: 34,
    spread: 0.024,
    adsSpread: 0.001,
    pellets: 1,
    burstCount: 1,
    auto: false,
    hasScope: true,
    recoilPitch: 0.036,
    tracerColor: 0xf97316,
  },
  dual_pistols: {
    id: "dual_pistols",
    name: "Dual Pistols",
    category: "pistol",
    categoryLabel: "Akimbo Sidearms",
    desc: "akimbo twin paintball sidearms firing rapid double-shot volleys",
    baseDmg: 18,
    headMult: 1.6,
    fireRate: 4.8,
    baseRange: 58,
    baseMag: 18,
    reloadSec: 1.45,
    adsFov: 58,
    spread: 0.025,
    adsSpread: 0.009,
    pellets: 1,
    burstCount: 2,
    auto: false,
    recoilPitch: 0.014,
    tracerColor: 0x38bdf8,
  },
  cougar: {
    id: "cougar",
    name: "Cougar Pistol",
    category: "pistol",
    categoryLabel: "Paintball Pistol",
    desc: "nimble tactical paintball sidearm with rapid trigger & snappy reload",
    baseDmg: 21,
    headMult: 1.55,
    fireRate: 6.2,
    baseRange: 54,
    baseMag: 14,
    reloadSec: 1.25,
    adsFov: 58,
    spread: 0.021,
    adsSpread: 0.006,
    pellets: 1,
    burstCount: 1,
    auto: false,
    recoilPitch: 0.014,
    tracerColor: 0x60a5fa,
  },
  ray_gun: {
    id: "ray_gun",
    name: "Ray Gun",
    category: "pistol",
    categoryLabel: "Prismatic Wonder Blaster",
    desc: "ultra-rare retro atomic blaster firing explosive emerald plasma splash bolts",
    baseDmg: 68,
    headMult: 1.65,
    fireRate: 3.6,
    baseRange: 115,
    baseMag: 20,
    reloadSec: 1.6,
    adsFov: 52,
    spread: 0.012,
    adsSpread: 0.002,
    pellets: 1,
    burstCount: 1,
    auto: true,
    recoilPitch: 0.018,
    tracerColor: 0x22c55e,
    splashRadius: 3.0,
    preferredRarity: "prismatic",
  },
};

export const WEAPON_LIST: WeaponDef[] = Object.values(WEAPONS);

export interface ComputedWeaponStats {
  damagePerPellet: number;
  headDamagePerPellet: number;
  totalBodyDamage: number;
  range: number;
  magSize: number;
  reloadSec: number;
  spread: number;
  adsSpread: number;
}

export function computeWeaponStats(weaponId: WeaponId, rarity: RarityId): ComputedWeaponStats {
  const w = WEAPONS[weaponId] || WEAPONS.cougar;
  const r = RARITIES[rarity] || RARITIES.common;
  const damagePerPellet = Math.max(1, Math.round(w.baseDmg * r.damageMult));
  const headDamagePerPellet = Math.max(1, Math.round(damagePerPellet * w.headMult));
  const magSize = Math.max(w.baseMag, Math.round(w.baseMag * r.magMult));
  return {
    damagePerPellet,
    headDamagePerPellet,
    totalBodyDamage: damagePerPellet * w.pellets,
    range: Math.round(w.baseRange * r.rangeMult),
    magSize,
    reloadSec: Number((w.reloadSec * r.reloadMult).toFixed(2)),
    spread: w.spread * r.spreadMult,
    adsSpread: w.adsSpread * r.spreadMult,
  };
}

export function rollRarity(rng: () => number = Math.random): RarityId {
  const total = RARITY_ORDER.reduce((acc, id) => acc + RARITIES[id].weight, 0);
  let r = rng() * total;
  for (const id of RARITY_ORDER) {
    r -= RARITIES[id].weight;
    if (r <= 0) return id;
  }
  return "common";
}

export function rollChestRarity(rng: () => number = Math.random): RarityId {
  const x = rng();
  if (x < 0.04) return "prismatic";
  if (x < 0.16) return "specialised";
  if (x < 0.4) return "legendary";
  if (x < 0.78) return "rare";
  return "common";
}

export function pickWeaponForRarity(rarity: RarityId, rng: () => number = Math.random): WeaponDef {
  if (rarity === "prismatic" && rng() < 0.48) {
    return WEAPONS.ray_gun;
  }
  if (rarity === "specialised" && rng() < 0.24) {
    return WEAPONS.surge_smg;
  }
  const pool = rarity === "prismatic" ? WEAPON_LIST : WEAPON_LIST.filter((w) => w.id !== "ray_gun");
  return pool[Math.floor(rng() * pool.length)];
}

export type MapId =
  | "bloc"
  | "hyper_bloc"
  | "pacific_island"
  | "raptor_isle"
  | "sunset_isle"
  | "snowy_village";
export type RoyaleMode = "solo" | "duo";

export interface MapDef {
  id: MapId;
  name: string;
  subtitle: string;
  recommendedPlayers: string;
  minPlayers: number;
  maxPlayers: number;
  defaultPlayers: number;
  arenaRadius: number;
  stormStartRadius: number;
  stormDurationSec: number;
  chestCount: number;
  lootCount: number;
  skyHex: number;
  fogHex: number;
  accentColor: string;
}

export const MAPS: Record<MapId, MapDef> = {
  bloc: {
    id: "bloc",
    name: "BLOC",
    subtitle: "Gulag-style concrete prison yard — fast tight CQB showdowns",
    recommendedPlayers: "2-4 Players",
    minPlayers: 2,
    maxPlayers: 4,
    defaultPlayers: 4,
    arenaRadius: 31,
    stormStartRadius: 34,
    stormDurationSec: 75,
    chestCount: 6,
    lootCount: 12,
    skyHex: 0x161b22,
    fogHex: 0x1a2028,
    accentColor: "#94a3b8",
  },
  hyper_bloc: {
    id: "hyper_bloc",
    name: "Hyper Bloc",
    subtitle: "Dark neon 2-story cyber prison with upper catwalks, ramps & bounce pads",
    recommendedPlayers: "2-4 Players",
    minPlayers: 2,
    maxPlayers: 4,
    defaultPlayers: 4,
    arenaRadius: 33,
    stormStartRadius: 36,
    stormDurationSec: 80,
    chestCount: 8,
    lootCount: 15,
    skyHex: 0x050214,
    fogHex: 0x0d0726,
    accentColor: "#e879f9",
  },
  pacific_island: {
    id: "pacific_island",
    name: "Pacific Island",
    subtitle: "Lush tropical atoll with palms, beach huts & central bunker",
    recommendedPlayers: "6-10 Players",
    minPlayers: 6,
    maxPlayers: 10,
    defaultPlayers: 8,
    arenaRadius: 72,
    stormStartRadius: 76,
    stormDurationSec: 125,
    chestCount: 14,
    lootCount: 24,
    skyHex: 0x5cc9f5,
    fogHex: 0x7fd8f7,
    accentColor: "#14b8a6",
  },
  raptor_isle: {
    id: "raptor_isle",
    name: "Raptor Isle",
    subtitle: "Lush rainforest island with a central timber village & bouncy lily pads",
    recommendedPlayers: "4-16 Players",
    minPlayers: 4,
    maxPlayers: 16,
    defaultPlayers: 10,
    arenaRadius: 78,
    stormStartRadius: 82,
    stormDurationSec: 135,
    chestCount: 18,
    lootCount: 30,
    skyHex: 0x0c2d23,
    fogHex: 0x134e3b,
    accentColor: "#4ade80",
  },
  sunset_isle: {
    id: "sunset_isle",
    name: "Sunset Isle",
    subtitle: "Golden-hour coastal cliff ruins & lighthouse vista",
    recommendedPlayers: "4-8 Players",
    minPlayers: 4,
    maxPlayers: 8,
    defaultPlayers: 6,
    arenaRadius: 54,
    stormStartRadius: 58,
    stormDurationSec: 100,
    chestCount: 10,
    lootCount: 18,
    skyHex: 0xf97316,
    fogHex: 0xfb923c,
    accentColor: "#f59e0b",
  },
  snowy_village: {
    id: "snowy_village",
    name: "Snowy Village",
    subtitle: "Alpine snow village with log cottages, town square & frosted pines",
    recommendedPlayers: "4-8 Players",
    minPlayers: 4,
    maxPlayers: 8,
    defaultPlayers: 6,
    arenaRadius: 56,
    stormStartRadius: 60,
    stormDurationSec: 105,
    chestCount: 11,
    lootCount: 20,
    skyHex: 0x1a3352,
    fogHex: 0xcbe3f7,
    accentColor: "#7dd3fc",
  },
};

export const MAP_LIST: MapDef[] = [
  MAPS.bloc,
  MAPS.hyper_bloc,
  MAPS.pacific_island,
  MAPS.raptor_isle,
  MAPS.sunset_isle,
  MAPS.snowy_village,
];

export function pickRandomMap(rng: () => number = Math.random): MapId {
  const ids: MapId[] = [
    "bloc",
    "hyper_bloc",
    "pacific_island",
    "raptor_isle",
    "sunset_isle",
    "snowy_village",
  ];
  return ids[Math.floor(rng() * ids.length)];
}

export function createSeededRng(seed: number): () => number {
  let s = seed >>> 0 || 1;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
