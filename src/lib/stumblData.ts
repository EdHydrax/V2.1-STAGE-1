export type StumblCourseId =
  | "neon_gauntlet"
  | "frostbite_slopes"
  | "hex_drop"
  | "skyline_spinners"
  | "lava_citadel";

export type StumblPattern = "solid" | "stripes" | "polka" | "gradient" | "galaxy" | "neon_trim";
export type StumblHat = "none" | "crown" | "tophat" | "propeller" | "halo" | "horns" | "headphones" | "santa";
export type StumblAccessory = "none" | "cape" | "jetpack" | "wings";
export type StumblFace = "happy" | "shades" | "hyped" | "robot" | "cheeky";

export interface StumblSkinDef {
  id: string;
  name: string;
  price: number;
  bodyColor: string;
  bellyColor: string;
  visorColor: string;
  pattern: StumblPattern;
  hat: StumblHat;
  accessory: StumblAccessory;
  face: StumblFace;
  isCustom?: boolean;
  isChallenge?: boolean;
}

export const STUMBL_STARTER_SKIN_ID = "bean_bubblegum";

export const STUMBL_SKIN_PRESETS: StumblSkinDef[] = [
  {
    id: "bean_bubblegum",
    name: "Bubblegum Bean",
    price: 0,
    bodyColor: "#ff2fb9",
    bellyColor: "#fbcfe8",
    visorColor: "#111827",
    pattern: "solid",
    hat: "none",
    accessory: "none",
    face: "happy",
  },
  {
    id: "bean_mint_propeller",
    name: "Mint Rookie",
    price: 250,
    bodyColor: "#34d399",
    bellyColor: "#ecfdf5",
    visorColor: "#064e3b",
    pattern: "polka",
    hat: "propeller",
    accessory: "none",
    face: "happy",
  },
  {
    id: "bean_sunset_surfer",
    name: "Sunset Turbo",
    price: 400,
    bodyColor: "#fb7185",
    bellyColor: "#fde047",
    visorColor: "#1f2937",
    pattern: "gradient",
    hat: "none",
    accessory: "jetpack",
    face: "shades",
  },
  {
    id: "bean_toxic_slime",
    name: "Toxic Slime",
    price: 550,
    bodyColor: "#84cc16",
    bellyColor: "#14532d",
    visorColor: "#052e16",
    pattern: "polka",
    hat: "headphones",
    accessory: "jetpack",
    face: "cheeky",
  },
  {
    id: "bean_frost_yeti",
    name: "Frosty Yeti",
    price: 700,
    bodyColor: "#e0f2fe",
    bellyColor: "#38bdf8",
    visorColor: "#0f172a",
    pattern: "gradient",
    hat: "santa",
    accessory: "wings",
    face: "hyped",
  },
  {
    id: "bean_lava_demon",
    name: "Magma Imp",
    price: 850,
    bodyColor: "#ef4444",
    bellyColor: "#fb923c",
    visorColor: "#18181b",
    pattern: "stripes",
    hat: "horns",
    accessory: "wings",
    face: "cheeky",
  },
  {
    id: "bean_gentleman",
    name: "Sir Wobbly",
    price: 950,
    bodyColor: "#1e293b",
    bellyColor: "#f8fafc",
    visorColor: "#334155",
    pattern: "stripes",
    hat: "tophat",
    accessory: "cape",
    face: "shades",
  },
  {
    id: "bean_cyber_volt",
    name: "Cyber Volt",
    price: 1100,
    bodyColor: "#06b6d4",
    bellyColor: "#b6ff00",
    visorColor: "#090d16",
    pattern: "neon_trim",
    hat: "headphones",
    accessory: "jetpack",
    face: "robot",
  },
  {
    id: "bean_galaxy_angel",
    name: "Starlight Halo",
    price: 1400,
    bodyColor: "#6366f1",
    bellyColor: "#e879f9",
    visorColor: "#0f172a",
    pattern: "galaxy",
    hat: "halo",
    accessory: "wings",
    face: "hyped",
  },
  {
    id: "bean_crown_royale",
    name: "Crown Champion",
    price: 1800,
    bodyColor: "#f59e0b",
    bellyColor: "#fef08a",
    visorColor: "#1e1b4b",
    pattern: "neon_trim",
    hat: "crown",
    accessory: "cape",
    face: "shades",
  },
  {
    id: "chal_stumbl_comet",
    name: "Comet Dash",
    price: 0,
    bodyColor: "#38bdf8",
    bellyColor: "#0284c7",
    visorColor: "#0f172a",
    pattern: "galaxy",
    hat: "headphones",
    accessory: "jetpack",
    face: "hyped",
    isChallenge: true,
  },
  {
    id: "chal_stumbl_champion",
    name: "Trophy Crown",
    price: 0,
    bodyColor: "#facc15",
    bellyColor: "#b6ff00",
    visorColor: "#111827",
    pattern: "neon_trim",
    hat: "crown",
    accessory: "wings",
    face: "shades",
    isChallenge: true,
  },
  {
    id: "bean_custom",
    name: "Custom Bean",
    price: 2200,
    bodyColor: "#a855f7",
    bellyColor: "#22d3ee",
    visorColor: "#0f172a",
    pattern: "stripes",
    hat: "crown",
    accessory: "cape",
    face: "happy",
    isCustom: true,
  },
];

export const DEFAULT_STUMBL_SKIN = STUMBL_SKIN_PRESETS[0];

export function isStumblSkinOwned(
  inventory: string[] | null | undefined,
  skinId: string
): boolean {
  if (skinId === STUMBL_STARTER_SKIN_ID) return true;
  return Array.isArray(inventory) && inventory.includes(skinId);
}

export interface StumblRoundConfig {
  round: number;
  label: string;
  tier: string;
  color: string;
  speedMult: number;
  hexHoldSec: number;
  bumperForceMult: number;
  botSpeedMult: number;
  botStumbleChance: number;
  rewardMult: number;
}

export function getStumblRoundConfig(roundInput = 1): StumblRoundConfig {
  const round = Math.max(1, Math.floor(roundInput || 1));
  if (round === 1) {
    return {
      round,
      label: "ROUND 1 · EASY WARM-UP",
      tier: "WARM-UP",
      color: "#4ade80",
      speedMult: 0.78,
      hexHoldSec: 1.0,
      bumperForceMult: 0.85,
      botSpeedMult: 0.84,
      botStumbleChance: 0.018,
      rewardMult: 1.0,
    };
  }
  if (round === 2) {
    return {
      round,
      label: "ROUND 2 · RISING HEAT",
      tier: "STANDARD",
      color: "#38bdf8",
      speedMult: 1.0,
      hexHoldSec: 0.72,
      bumperForceMult: 1.0,
      botSpeedMult: 0.98,
      botStumbleChance: 0.012,
      rewardMult: 1.25,
    };
  }
  if (round === 3) {
    return {
      round,
      label: "ROUND 3 · SPICY FINALS",
      tier: "SPICY",
      color: "#facc15",
      speedMult: 1.22,
      hexHoldSec: 0.54,
      bumperForceMult: 1.15,
      botSpeedMult: 1.1,
      botStumbleChance: 0.008,
      rewardMult: 1.5,
    };
  }
  if (round === 4) {
    return {
      round,
      label: "ROUND 4 · EXTREME OVERDRIVE",
      tier: "EXTREME",
      color: "#fb923c",
      speedMult: 1.42,
      hexHoldSec: 0.42,
      bumperForceMult: 1.28,
      botSpeedMult: 1.22,
      botStumbleChance: 0.005,
      rewardMult: 1.8,
    };
  }
  return {
    round,
    label: `ROUND ${round} · NIGHTMARE`,
    tier: "NIGHTMARE",
    color: "#ff2fb9",
    speedMult: Math.min(1.85, 1.42 + (round - 4) * 0.14),
    hexHoldSec: Math.max(0.28, 0.42 - (round - 4) * 0.04),
    bumperForceMult: Math.min(1.5, 1.28 + (round - 4) * 0.08),
    botSpeedMult: Math.min(1.42, 1.22 + (round - 4) * 0.06),
    botStumbleChance: 0.003,
    rewardMult: Math.round((2.0 + (round - 5) * 0.3) * 100) / 100,
  };
}

const HEX_RE = /^#[0-9a-fA-F]{6}$/;
const PATTERNS: StumblPattern[] = ["solid", "stripes", "polka", "gradient", "galaxy", "neon_trim"];
const HATS: StumblHat[] = ["none", "crown", "tophat", "propeller", "halo", "horns", "headphones", "santa"];
const ACCESSORIES: StumblAccessory[] = ["none", "cape", "jetpack", "wings"];
const FACES: StumblFace[] = ["happy", "shades", "hyped", "robot", "cheeky"];

export function sanitizeStumblSkin(input: Partial<StumblSkinDef> | null | undefined): StumblSkinDef {
  if (!input) return DEFAULT_STUMBL_SKIN;
  const base = STUMBL_SKIN_PRESETS.find((s) => s.id === input.id) || DEFAULT_STUMBL_SKIN;
  return {
    id: base.id,
    name: typeof input.name === "string" && input.name.trim() ? input.name.trim().slice(0, 28) : base.name,
    price: base.price,
    bodyColor: typeof input.bodyColor === "string" && HEX_RE.test(input.bodyColor) ? input.bodyColor : base.bodyColor,
    bellyColor: typeof input.bellyColor === "string" && HEX_RE.test(input.bellyColor) ? input.bellyColor : base.bellyColor,
    visorColor: typeof input.visorColor === "string" && HEX_RE.test(input.visorColor) ? input.visorColor : base.visorColor,
    pattern: PATTERNS.includes(input.pattern as StumblPattern) ? (input.pattern as StumblPattern) : base.pattern,
    hat: HATS.includes(input.hat as StumblHat) ? (input.hat as StumblHat) : base.hat,
    accessory: ACCESSORIES.includes(input.accessory as StumblAccessory) ? (input.accessory as StumblAccessory) : base.accessory,
    face: FACES.includes(input.face as StumblFace) ? (input.face as StumblFace) : base.face,
    isCustom: base.isCustom,
  };
}

const LS_KEY = "eb_stumbl_skin_v1";

export function loadSavedStumblSkin(): { selectedId: string; customSkin: StumblSkinDef } {
  const fallbackCustom = STUMBL_SKIN_PRESETS[STUMBL_SKIN_PRESETS.length - 1];
  if (typeof window === "undefined") {
    return { selectedId: DEFAULT_STUMBL_SKIN.id, customSkin: fallbackCustom };
  }
  try {
    const raw = localStorage.getItem(LS_KEY);
    if (!raw) return { selectedId: DEFAULT_STUMBL_SKIN.id, customSkin: fallbackCustom };
    const parsed = JSON.parse(raw);
    const customSkin = sanitizeStumblSkin({ ...fallbackCustom, ...(parsed.customSkin || {}), id: "bean_custom" });
    const selectedId = STUMBL_SKIN_PRESETS.some((s) => s.id === parsed.selectedId)
      ? parsed.selectedId
      : DEFAULT_STUMBL_SKIN.id;
    return { selectedId, customSkin };
  } catch {
    return { selectedId: DEFAULT_STUMBL_SKIN.id, customSkin: fallbackCustom };
  }
}

export function saveStumblSkinSelection(selectedId: string, customSkin: StumblSkinDef): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(LS_KEY, JSON.stringify({ selectedId, customSkin }));
  } catch {
    // ignore
  }
}

export function resolveStumblSkin(selectedId: string, customSkin: StumblSkinDef): StumblSkinDef {
  if (selectedId === "bean_custom") return customSkin;
  return STUMBL_SKIN_PRESETS.find((s) => s.id === selectedId) || DEFAULT_STUMBL_SKIN;
}

// ---------------------------------------------------------------------------
// 5 Distinct Fall Guys-style Courses
// ---------------------------------------------------------------------------
export interface StaticPlatform {
  x: number;
  y: number;
  z: number;
  w: number;
  h: number;
  d: number;
  color?: string;
  slippery?: boolean;
  bounce?: number; // upward launch velocity
}

export interface MovingPlatform {
  x: number;
  y: number;
  z: number;
  w: number;
  h: number;
  d: number;
  axis: "x" | "y" | "z";
  amp: number;
  speed: number;
  phase?: number;
  color?: string;
}

export interface SweeperObstacle {
  x: number;
  y: number;
  z: number;
  radius: number;
  thickness: number;
  speed: number;
  bars: number;
  color?: string;
}

export interface BumperObstacle {
  x: number;
  y: number;
  z: number;
  radius: number;
  height: number;
  bounceForce: number;
  color?: string;
}

export interface BoostPad {
  x: number;
  y: number;
  z: number;
  w: number;
  d: number;
  dirZ: number;
  boostSpeed: number;
}

export interface HexTileDef {
  id: string;
  x: number;
  y: number;
  z: number;
  radius: number;
  color: string;
}

export interface CheckpointDef {
  x?: number;
  w?: number;
  z: number;
  y: number;
}

export interface StumblCourseDef {
  id: StumblCourseId;
  name: string;
  tag: string;
  difficulty: "CHILL" | "MEDIUM" | "SPICY" | "EXTREME";
  description: string;
  accent: string;
  skyColor: string;
  fogColor: string;
  floorColor: string;
  trimColor: string;
  hazardColor: string;
  sceneryKind: "cyber" | "snow" | "hex" | "skyline" | "lava";
  finishZ: number;
  finishY: number;
  fallVoidY: number;
  platforms: StaticPlatform[];
  movers: MovingPlatform[];
  sweepers: SweeperObstacle[];
  bumpers: BumperObstacle[];
  boosts: BoostPad[];
  hexTiles: HexTileDef[];
  checkpoints: CheckpointDef[];
}

function buildHexGrid(
  prefix: string,
  y: number,
  startZ: number,
  rows: number,
  cols: number,
  radius: number,
  colors: string[]
): HexTileDef[] {
  const tiles: HexTileDef[] = [];
  const dx = radius * 1.82;
  const dz = radius * 1.58;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const xOff = (r % 2) * (dx * 0.5);
      const x = (c - (cols - 1) / 2) * dx + xOff;
      const z = startZ - r * dz;
      tiles.push({
        id: `${prefix}_${r}_${c}`,
        x,
        y,
        z,
        radius,
        color: colors[(r + c) % colors.length],
      });
    }
  }
  return tiles;
}

export const STUMBL_COURSES_MAP: Record<StumblCourseId, StumblCourseDef> = {
  neon_gauntlet: {
    id: "neon_gauntlet",
    name: "Neon Gauntlet",
    tag: "01 · CLASSIC OBSTACLE DASH",
    difficulty: "CHILL",
    description: "Bouncy bumpers, rotating sweeper bars, sliding neon bridges, and a turbo ramp sprint to the crown!",
    accent: "#ff2fb9",
    skyColor: "#140b2e",
    fogColor: "#190f38",
    floorColor: "#251b4d",
    trimColor: "#00e5ff",
    hazardColor: "#ff2fb9",
    sceneryKind: "cyber",
    finishZ: -146,
    finishY: 2.2,
    fallVoidY: -12,
    platforms: [
      { x: 0, y: 0, z: 0, w: 16, h: 1.5, d: 24, color: "#2d1f5e" },
      { x: 0, y: 0, z: -26, w: 14, h: 1.5, d: 28, color: "#24194c" },
      // Split twin lanes
      { x: -5.2, y: 0.4, z: -53, w: 5.5, h: 1.4, d: 22, color: "#1d2b53" },
      { x: 5.2, y: 0.4, z: -53, w: 5.5, h: 1.4, d: 22, color: "#1d2b53" },
      // Mid checkpoint island
      { x: 0, y: 0.5, z: -74, w: 15, h: 1.5, d: 16, color: "#2d1f5e" },
      // Sweeper gauntlet deck
      { x: 0, y: 0.5, z: -112, w: 15, h: 1.5, d: 26, color: "#24194c" },
      // Elevated finish ramp & podium
      { x: 0, y: 1.4, z: -131, w: 10, h: 1.4, d: 12, color: "#312e81", bounce: 13.5 },
      { x: 0, y: 2.2, z: -146, w: 16, h: 1.8, d: 18, color: "#3b0764" },
    ],
    movers: [
      { x: 0, y: 0.4, z: -87, w: 7, h: 1.2, d: 7, axis: "x", amp: 4.5, speed: 1.6, color: "#00e5ff" },
      { x: 0, y: 0.4, z: -95, w: 7, h: 1.2, d: 7, axis: "x", amp: 4.5, speed: 1.6, phase: Math.PI, color: "#b6ff00" },
    ],
    sweepers: [
      { x: 0, y: 1.5, z: -24, radius: 5.8, thickness: 0.6, speed: 2.1, bars: 2, color: "#ff2fb9" },
      { x: 0, y: 1.5, z: -106, radius: 6.4, thickness: 0.65, speed: -2.4, bars: 2, color: "#facc15" },
      { x: 0, y: 1.5, z: -118, radius: 6.4, thickness: 0.65, speed: 2.7, bars: 3, color: "#ff2fb9" },
    ],
    bumpers: [
      { x: -3.2, y: 1.5, z: -18, radius: 1.5, height: 1.6, bounceForce: 15, color: "#00e5ff" },
      { x: 3.2, y: 1.5, z: -18, radius: 1.5, height: 1.6, bounceForce: 15, color: "#00e5ff" },
      { x: -5.2, y: 1.8, z: -53, radius: 1.4, height: 1.6, bounceForce: 16, color: "#b6ff00" },
      { x: 5.2, y: 1.8, z: -53, radius: 1.4, height: 1.6, bounceForce: 16, color: "#b6ff00" },
      { x: 0, y: 1.9, z: -74, radius: 1.8, height: 1.8, bounceForce: 17, color: "#ff2fb9" },
    ],
    boosts: [
      { x: 0, y: 0.8, z: -6, w: 6, d: 7, dirZ: -1, boostSpeed: 18 },
      { x: 0, y: 1.3, z: -123, w: 6, d: 6, dirZ: -1, boostSpeed: 20 },
    ],
    hexTiles: [],
    checkpoints: [
      { z: -38, y: 2.0 },
      { x: -5.2, w: 5.5, z: -53, y: 1.1 },
      { x: 5.2, w: 5.5, z: -53, y: 1.1 },
      { z: -74, y: 2.2 },
      { z: -120, y: 2.2 },
    ],
  },

  frostbite_slopes: {
    id: "frostbite_slopes",
    name: "Frostbite Slopes",
    tag: "02 · SLIPPERY ICE SUMMIT",
    difficulty: "MEDIUM",
    description: "Low-friction glacier lanes, drifting ice ferries, frost sweepers, and snowy bounce pads!",
    accent: "#38bdf8",
    skyColor: "#0c223d",
    fogColor: "#143559",
    floorColor: "#bae6fd",
    trimColor: "#ffffff",
    hazardColor: "#38bdf8",
    sceneryKind: "snow",
    finishZ: -154,
    finishY: 3.0,
    fallVoidY: -14,
    platforms: [
      { x: 0, y: 0, z: 0, w: 16, h: 1.5, d: 22, color: "#e0f2fe" },
      // Slippery ice super-slide
      { x: 0, y: -0.4, z: -28, w: 14, h: 1.5, d: 34, color: "#7dd3fc", slippery: true },
      // Iceberg stepping blocks
      { x: -4.2, y: 0, z: -52, w: 5.5, h: 1.4, d: 10, color: "#bae6fd", slippery: true },
      { x: 4.2, y: 0, z: -52, w: 5.5, h: 1.4, d: 10, color: "#bae6fd", slippery: true },
      { x: 0, y: 0.4, z: -68, w: 14, h: 1.5, d: 16, color: "#e0f2fe" },
      // Slalom ice deck
      { x: 0, y: 0.6, z: -112, w: 15, h: 1.5, d: 28, color: "#7dd3fc", slippery: true },
      // Snow bounce launchpad
      { x: 0, y: 0.8, z: -133, w: 9, h: 1.4, d: 10, color: "#f0abfc", bounce: 15 },
      { x: 0, y: 3.0, z: -154, w: 16, h: 1.8, d: 20, color: "#e0f2fe" },
    ],
    movers: [
      { x: 0, y: 0.4, z: -83, w: 6.5, h: 1.2, d: 8, axis: "x", amp: 4.8, speed: 1.7, color: "#38bdf8" },
      { x: 0, y: 0.4, z: -93, w: 6.5, h: 1.2, d: 8, axis: "x", amp: 4.8, speed: 1.7, phase: Math.PI, color: "#ffffff" },
    ],
    sweepers: [
      { x: 0, y: 1.1, z: -28, radius: 6.2, thickness: 0.7, speed: 2.2, bars: 2, color: "#0284c7" },
      { x: 0, y: 2.0, z: -108, radius: 6.5, thickness: 0.7, speed: -2.6, bars: 2, color: "#ec4899" },
      { x: 0, y: 2.0, z: -121, radius: 6.5, thickness: 0.7, speed: 2.8, bars: 3, color: "#0284c7" },
    ],
    bumpers: [
      { x: -3.5, y: 1.1, z: -20, radius: 1.6, height: 1.6, bounceForce: 15, color: "#ffffff" },
      { x: 3.5, y: 1.1, z: -36, radius: 1.6, height: 1.6, bounceForce: 15, color: "#ffffff" },
      { x: 0, y: 1.8, z: -68, radius: 1.8, height: 1.8, bounceForce: 16, color: "#38bdf8" },
      { x: -3.6, y: 2.0, z: -114, radius: 1.5, height: 1.6, bounceForce: 16, color: "#f472b6" },
      { x: 3.6, y: 2.0, z: -114, radius: 1.5, height: 1.6, bounceForce: 16, color: "#f472b6" },
    ],
    boosts: [
      { x: 0, y: 0.35, z: -14, w: 6, d: 6, dirZ: -1, boostSpeed: 20 },
      { x: 0, y: 1.38, z: -101, w: 6, d: 6, dirZ: -1, boostSpeed: 19 },
    ],
    hexTiles: [],
    checkpoints: [
      { z: -43, y: 1.8 },
      { x: -4.2, w: 5.5, z: -52, y: 0.7 },
      { x: 4.2, w: 5.5, z: -52, y: 0.7 },
      { z: -68, y: 2.2 },
      { z: -125, y: 2.4 },
    ],
  },

  hex_drop: {
    id: "hex_drop",
    name: "Hex-a-Drop",
    tag: "03 · VANISHING HEX LAYERS",
    difficulty: "SPICY",
    description: "Race across glowing hex tiles that vanish beneath your feet — drop to lower rescue decks and leap to the crown!",
    accent: "#b6ff00",
    skyColor: "#0a1622",
    fogColor: "#0d2030",
    floorColor: "#164e63",
    trimColor: "#b6ff00",
    hazardColor: "#facc15",
    sceneryKind: "hex",
    finishZ: -136,
    finishY: 2.5,
    fallVoidY: -16,
    platforms: [
      { x: 0, y: 0, z: 0, w: 16, h: 1.5, d: 20, color: "#155e75" },
      // Mid bridge between two hex zones
      { x: 0, y: 0, z: -66, w: 13, h: 1.5, d: 14, color: "#0f766e" },
      // Lower rescue bounce pads under hex zones
      { x: 0, y: -5.2, z: -38, w: 18, h: 1.4, d: 36, color: "#312e81", bounce: 17 },
      { x: 0, y: -5.2, z: -98, w: 18, h: 1.4, d: 34, color: "#4c1d95", bounce: 17.5 },
      // Finish crown deck
      { x: 0, y: 2.5, z: -136, w: 16, h: 1.8, d: 20, color: "#115e59" },
    ],
    movers: [
      { x: 0, y: 1.2, z: -121, w: 7, h: 1.2, d: 7, axis: "x", amp: 4.5, speed: 2.0, color: "#b6ff00" },
    ],
    sweepers: [
      { x: 0, y: 1.4, z: -66, radius: 5.5, thickness: 0.65, speed: 2.3, bars: 2, color: "#facc15" },
    ],
    bumpers: [
      { x: -3.5, y: 1.4, z: -66, radius: 1.4, height: 1.6, bounceForce: 15, color: "#22d3ee" },
      { x: 3.5, y: 1.4, z: -66, radius: 1.4, height: 1.6, bounceForce: 15, color: "#22d3ee" },
    ],
    boosts: [
      { x: 0, y: 0.78, z: -6, w: 6, d: 6, dirZ: -1, boostSpeed: 18 },
    ],
    hexTiles: [
      ...buildHexGrid("h1", 0.3, -15, 11, 5, 2.3, ["#b6ff00", "#00e5ff", "#facc15"]),
      ...buildHexGrid("h2", 0.5, -77, 10, 5, 2.3, ["#ff2fb9", "#a855f7", "#38bdf8"]),
    ],
    checkpoints: [
      { z: -66, y: 2.0 },
      { z: -115, y: 2.5 },
    ],
  },

  skyline_spinners: {
    id: "skyline_spinners",
    name: "Skyline Spinners",
    tag: "04 · ROOFTOP WINDMILLS",
    difficulty: "SPICY",
    description: "High-altitude synthwave skyline with giant windmill sweepers, sky elevators, and narrow balance beams!",
    accent: "#a855f7",
    skyColor: "#1b0b36",
    fogColor: "#26124a",
    floorColor: "#2e1065",
    trimColor: "#f472b6",
    hazardColor: "#facc15",
    sceneryKind: "skyline",
    finishZ: -156,
    finishY: 4.2,
    fallVoidY: -14,
    platforms: [
      { x: 0, y: 0, z: 0, w: 16, h: 1.5, d: 22, color: "#3b0764" },
      { x: 0, y: 0.6, z: -26, w: 14, h: 1.5, d: 26, color: "#4c1d95" },
      // Twin narrow sky-beams
      { x: -4.2, y: 1.4, z: -66, w: 3.6, h: 1.4, d: 26, color: "#581c87" },
      { x: 4.2, y: 1.4, z: -66, w: 3.6, h: 1.4, d: 26, color: "#581c87" },
      // Sky plaza
      { x: 0, y: 1.6, z: -90, w: 16, h: 1.5, d: 18, color: "#3b0764" },
      // Hyper-boost skyway
      { x: 0, y: 2.2, z: -124, w: 12, h: 1.5, d: 24, color: "#4c1d95" },
      { x: 0, y: 4.2, z: -156, w: 16, h: 1.8, d: 20, color: "#701a75" },
    ],
    movers: [
      { x: 0, y: 1.2, z: -45, w: 8, h: 1.2, d: 7, axis: "y", amp: 1.6, speed: 2.1, color: "#f472b6" },
      { x: 0, y: 2.6, z: -105, w: 7, h: 1.2, d: 7, axis: "x", amp: 4.4, speed: 2.0, color: "#22d3ee" },
      { x: 0, y: 3.4, z: -140, w: 7.5, h: 1.2, d: 7.5, axis: "y", amp: 1.4, speed: 2.3, color: "#facc15" },
    ],
    sweepers: [
      { x: 0, y: 2.1, z: -22, radius: 6.4, thickness: 0.7, speed: 2.5, bars: 2, color: "#facc15" },
      { x: 0, y: 2.1, z: -34, radius: 6.4, thickness: 0.7, speed: -2.7, bars: 2, color: "#00e5ff" },
      { x: 0, y: 3.1, z: -90, radius: 6.8, thickness: 0.75, speed: 3.0, bars: 3, color: "#ff2fb9" },
      { x: 0, y: 3.7, z: -124, radius: 5.5, thickness: 0.7, speed: -2.8, bars: 2, color: "#facc15" },
    ],
    bumpers: [
      { x: -4.2, y: 2.8, z: -66, radius: 1.2, height: 1.5, bounceForce: 15, color: "#f472b6" },
      { x: 4.2, y: 2.8, z: -66, radius: 1.2, height: 1.5, bounceForce: 15, color: "#f472b6" },
      { x: -4.0, y: 3.0, z: -90, radius: 1.5, height: 1.6, bounceForce: 16, color: "#22d3ee" },
      { x: 4.0, y: 3.0, z: -90, radius: 1.5, height: 1.6, bounceForce: 16, color: "#22d3ee" },
    ],
    boosts: [
      { x: 0, y: 1.38, z: -17, w: 6, d: 6, dirZ: -1, boostSpeed: 19 },
      { x: 0, y: 2.98, z: -116, w: 6, d: 8, dirZ: -1, boostSpeed: 22 },
    ],
    hexTiles: [],
    checkpoints: [
      { z: -38, y: 2.2 },
      { x: -4.2, w: 3.6, z: -66, y: 2.1 },
      { x: 4.2, w: 3.6, z: -66, y: 2.1 },
      { z: -90, y: 3.2 },
      { z: -130, y: 3.8 },
    ],
  },

  lava_citadel: {
    id: "lava_citadel",
    name: "Lava Citadel",
    tag: "05 · VOLCANO FORTRESS",
    difficulty: "EXTREME",
    description: "Rising basalt platforms above molten magma, triple fire sweepers, obsidian bumpers, and a final volcano launch!",
    accent: "#fb923c",
    skyColor: "#240a08",
    fogColor: "#36110c",
    floorColor: "#27272a",
    trimColor: "#fb923c",
    hazardColor: "#ef4444",
    sceneryKind: "lava",
    finishZ: -162,
    finishY: 3.4,
    fallVoidY: -10,
    platforms: [
      { x: 0, y: 0, z: 0, w: 16, h: 1.5, d: 22, color: "#27272a" },
      // Basalt stepping stones over magma
      { x: -3.8, y: 0.4, z: -20, w: 5.5, h: 1.4, d: 9, color: "#3f3f46" },
      { x: 3.8, y: 0.4, z: -28, w: 5.5, h: 1.4, d: 9, color: "#3f3f46" },
      { x: 0, y: 0.8, z: -42, w: 14, h: 1.5, d: 18, color: "#27272a" },
      // Citadel mid-fortress
      { x: 0, y: 1.2, z: -84, w: 15, h: 1.5, d: 26, color: "#18181b" },
      // Magma sprint bridge
      { x: 0, y: 1.4, z: -128, w: 11, h: 1.5, d: 24, color: "#3f3f46" },
      // Volcano launch pad
      { x: 0, y: 1.5, z: -144, w: 8, h: 1.4, d: 8, color: "#f97316", bounce: 16.5 },
      { x: 0, y: 3.4, z: -162, w: 16, h: 1.8, d: 20, color: "#27272a" },
    ],
    movers: [
      { x: 0, y: 1.0, z: -57, w: 6.5, h: 1.2, d: 7, axis: "x", amp: 4.8, speed: 2.1, color: "#f97316" },
      { x: 0, y: 1.0, z: -66, w: 6.5, h: 1.2, d: 7, axis: "y", amp: 1.6, speed: 2.4, color: "#ef4444" },
      { x: 0, y: 1.4, z: -105, w: 6.5, h: 1.2, d: 7.5, axis: "x", amp: 4.8, speed: 2.2, phase: Math.PI, color: "#facc15" },
    ],
    sweepers: [
      { x: 0, y: 2.3, z: -42, radius: 6.2, thickness: 0.7, speed: 2.8, bars: 2, color: "#ef4444" },
      { x: 0, y: 2.7, z: -78, radius: 6.5, thickness: 0.75, speed: -3.0, bars: 3, color: "#f97316" },
      { x: 0, y: 2.7, z: -90, radius: 6.5, thickness: 0.75, speed: 3.1, bars: 2, color: "#facc15" },
      { x: 0, y: 2.9, z: -128, radius: 5.4, thickness: 0.7, speed: -3.2, bars: 3, color: "#ef4444" },
    ],
    bumpers: [
      { x: -3.5, y: 2.3, z: -42, radius: 1.5, height: 1.6, bounceForce: 16, color: "#f97316" },
      { x: 3.5, y: 2.3, z: -42, radius: 1.5, height: 1.6, bounceForce: 16, color: "#f97316" },
      { x: 0, y: 2.7, z: -84, radius: 1.8, height: 1.8, bounceForce: 18, color: "#ef4444" },
      { x: -3.2, y: 2.9, z: -122, radius: 1.4, height: 1.6, bounceForce: 16, color: "#facc15" },
      { x: 3.2, y: 2.9, z: -122, radius: 1.4, height: 1.6, bounceForce: 16, color: "#facc15" },
    ],
    boosts: [
      { x: 0, y: 0.78, z: -7, w: 6, d: 6, dirZ: -1, boostSpeed: 19 },
      { x: 0, y: 2.18, z: -118, w: 6, d: 7, dirZ: -1, boostSpeed: 22 },
    ],
    hexTiles: [],
    checkpoints: [
      { x: 3.8, w: 5.5, z: -28, y: 1.1 },
      { z: -42, y: 2.5 },
      { z: -84, y: 2.8 },
      { z: -128, y: 3.0 },
    ],
  },
};

export const STUMBL_COURSES_LIST: StumblCourseDef[] = [
  STUMBL_COURSES_MAP.neon_gauntlet,
  STUMBL_COURSES_MAP.frostbite_slopes,
  STUMBL_COURSES_MAP.hex_drop,
  STUMBL_COURSES_MAP.skyline_spinners,
  STUMBL_COURSES_MAP.lava_citadel,
];
