export type PaintballSkinPattern = "solid" | "stripes" | "camo" | "chrome" | "neon";

export interface PaintballSkinDef {
  id: string;
  name: string;
  suitColor: string;
  armorColor: string;
  visorColor: string;
  pattern: PaintballSkinPattern;
  tag: string;
  isCustom?: boolean;
}

export const PAINTBALL_SKINS: PaintballSkinDef[] = [
  {
    id: "skin_cobalt_striker",
    name: "Cobalt Striker",
    suitColor: "#2563eb",
    armorColor: "#1e293b",
    visorColor: "#22d3ee",
    pattern: "solid",
    tag: "01 · STRIKER",
  },
  {
    id: "skin_crimson_viper",
    name: "Crimson Viper",
    suitColor: "#dc2626",
    armorColor: "#18181b",
    visorColor: "#fbbf24",
    pattern: "stripes",
    tag: "02 · VIPER",
  },
  {
    id: "skin_toxic_volt",
    name: "Toxic Volt",
    suitColor: "#84cc16",
    armorColor: "#0f172a",
    visorColor: "#bef264",
    pattern: "neon",
    tag: "03 · VOLT",
  },
  {
    id: "skin_hyper_magenta",
    name: "Hyper Magenta",
    suitColor: "#ec4899",
    armorColor: "#1e1b4b",
    visorColor: "#f472b6",
    pattern: "neon",
    tag: "04 · HYPER",
  },
  {
    id: "skin_solar_flare",
    name: "Solar Flare",
    suitColor: "#f97316",
    armorColor: "#27272a",
    visorColor: "#fde047",
    pattern: "stripes",
    tag: "05 · SOLAR",
  },
  {
    id: "skin_arctic_ghost",
    name: "Arctic Ghost",
    suitColor: "#e2e8f0",
    armorColor: "#475569",
    visorColor: "#38bdf8",
    pattern: "camo",
    tag: "06 · ARCTIC",
  },
  {
    id: "skin_shadow_ops",
    name: "Shadow Ops",
    suitColor: "#18181b",
    armorColor: "#334155",
    visorColor: "#ef4444",
    pattern: "solid",
    tag: "07 · STEALTH",
  },
  {
    id: "skin_royal_gold",
    name: "24K Royal Gold",
    suitColor: "#f59e0b",
    armorColor: "#451a03",
    visorColor: "#fef08a",
    pattern: "chrome",
    tag: "08 · ROYAL",
  },
  {
    id: "skin_emerald_camo",
    name: "Emerald Commando",
    suitColor: "#16a34a",
    armorColor: "#14532d",
    visorColor: "#4ade80",
    pattern: "camo",
    tag: "09 · RANGER",
  },
  {
    id: "skin_cyber_synth",
    name: "Cyber Synth",
    suitColor: "#7c3aed",
    armorColor: "#090d16",
    visorColor: "#00e5ff",
    pattern: "neon",
    tag: "10 · SYNTH",
  },
  {
    id: "skin_sunset_chrome",
    name: "Sunset Chrome",
    suitColor: "#fb7185",
    armorColor: "#3f3f46",
    visorColor: "#fdba74",
    pattern: "chrome",
    tag: "11 · CHROME",
  },
  {
    id: "skin_void_nebula",
    name: "Void Nebula",
    suitColor: "#312e81",
    armorColor: "#0f172a",
    visorColor: "#e879f9",
    pattern: "neon",
    tag: "12 · NEBULA",
  },
  {
    id: "skin_titanium_hazard",
    name: "Titanium Hazard",
    suitColor: "#94a3b8",
    armorColor: "#1e293b",
    visorColor: "#facc15",
    pattern: "stripes",
    tag: "13 · TITAN",
  },
  {
    id: "skin_custom_studio",
    name: "Custom Paintballer",
    suitColor: "#06b6d4",
    armorColor: "#0f172a",
    visorColor: "#bef264",
    pattern: "stripes",
    tag: "14 · CUSTOM",
    isCustom: true,
  },
];

export const DEFAULT_PAINTBALL_SKIN = PAINTBALL_SKINS[0];

const HEX_COLOR_RE = /^#[0-9a-fA-F]{6}$/;
const VALID_PATTERNS: PaintballSkinPattern[] = ["solid", "stripes", "camo", "chrome", "neon"];

export function sanitizePaintballSkin(input: Partial<PaintballSkinDef> | null | undefined): PaintballSkinDef {
  if (!input) return DEFAULT_PAINTBALL_SKIN;
  const preset = PAINTBALL_SKINS.find((s) => s.id === input.id);
  const base = preset || DEFAULT_PAINTBALL_SKIN;
  const suitColor = typeof input.suitColor === "string" && HEX_COLOR_RE.test(input.suitColor) ? input.suitColor : base.suitColor;
  const armorColor = typeof input.armorColor === "string" && HEX_COLOR_RE.test(input.armorColor) ? input.armorColor : base.armorColor;
  const visorColor = typeof input.visorColor === "string" && HEX_COLOR_RE.test(input.visorColor) ? input.visorColor : base.visorColor;
  const pattern = VALID_PATTERNS.includes(input.pattern as PaintballSkinPattern)
    ? (input.pattern as PaintballSkinPattern)
    : base.pattern;
  return {
    id: base.id,
    name: typeof input.name === "string" && input.name.trim() ? input.name.trim().slice(0, 28) : base.name,
    suitColor,
    armorColor,
    visorColor,
    pattern,
    tag: base.tag,
    isCustom: base.isCustom,
  };
}

const STORAGE_KEY_ID = "eb_paintball_skin_id";
const STORAGE_KEY_CUSTOM = "eb_paintball_custom_skin";

export function loadSavedPaintballSkin(): { selectedId: string; customSkin: PaintballSkinDef } {
  const fallbackCustom = PAINTBALL_SKINS[13];
  if (typeof window === "undefined") {
    return { selectedId: DEFAULT_PAINTBALL_SKIN.id, customSkin: fallbackCustom };
  }
  try {
    const savedId = localStorage.getItem(STORAGE_KEY_ID) || DEFAULT_PAINTBALL_SKIN.id;
    const rawCustom = localStorage.getItem(STORAGE_KEY_CUSTOM);
    const parsedCustom = rawCustom ? sanitizePaintballSkin({ ...fallbackCustom, ...JSON.parse(rawCustom), id: "skin_custom_studio" }) : fallbackCustom;
    const validId = PAINTBALL_SKINS.some((s) => s.id === savedId) ? savedId : DEFAULT_PAINTBALL_SKIN.id;
    return { selectedId: validId, customSkin: parsedCustom };
  } catch {
    return { selectedId: DEFAULT_PAINTBALL_SKIN.id, customSkin: fallbackCustom };
  }
}

export function savePaintballSkinSelection(selectedId: string, customSkin: PaintballSkinDef): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(STORAGE_KEY_ID, selectedId);
    localStorage.setItem(STORAGE_KEY_CUSTOM, JSON.stringify(customSkin));
  } catch {
    // ignore storage errors
  }
}

export function resolvePaintballSkin(selectedId: string, customSkin: PaintballSkinDef): PaintballSkinDef {
  if (selectedId === "skin_custom_studio") return customSkin;
  return PAINTBALL_SKINS.find((s) => s.id === selectedId) || DEFAULT_PAINTBALL_SKIN;
}
