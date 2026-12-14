import { useSyncExternalStore } from "react";
import type { ShopItem } from "@/context/AuthContext";
import type { ThemeDef } from "@/lib/themes";

export interface ClientCosmeticItem extends ShopItem {
  client_only: true;
  bundle_id?: string;
  bundle_name?: string;
  price_diamonds?: number;
  desc?: string;
  meta?: Record<string, string>;
}

export interface DiamondBundle {
  id: string;
  name: string;
  tagline: string;
  price_diamonds: number;
  accent: string;
  secondary: string;
  bg: string;
  itemIds: string[];
}

interface StoredCosmeticState {
  ownedItems: string[];
  ownedBundles: string[];
  equipped: Record<string, string>;
  spentDiamonds: number;
  spentCoins: number;
  localCoins: number;
}

const DEFAULT_EQUIPPED: Record<string, string> = {
  wheelie_bike: "bike_lime",
  space_ship: "ship_classic",
  space_enemy: "enemy_retro",
  space_bg: "spacebg_stars",
  seeker_skin: "seeker_cobalt",
};

const BUNDLE_DEFS: Array<{
  slug: string;
  name: string;
  tagline: string;
  price_diamonds: number;
  style: string;
  colors: [string, string, string, string, string];
  pattern: string;
  bikeAccent: string;
}> = [
  {
    slug: "tiger",
    name: "Tiger",
    tagline: "Fierce amber-black predator stripes across site & arcade",
    price_diamonds: 8,
    style: "motorsport",
    colors: ["#140a02", "#fff5e6", "#ff7b00", "#111827", "#ffb703"],
    pattern: "stripes",
    bikeAccent: "#ff7b00",
  },
  {
    slug: "dorific",
    name: "Dorific",
    tagline: "24K gilded chrome & royal cobalt tournament set",
    price_diamonds: 12,
    style: "chrome",
    colors: ["#120d02", "#fff8dc", "#ffd700", "#ff8c00", "#00e5ff"],
    pattern: "chrome",
    bikeAccent: "#ffd700",
  },
  {
    slug: "lemon",
    name: "Lemon",
    tagline: "Electric citrus yellow & lime-leaf summer pack",
    price_diamonds: 6,
    style: "pastel",
    colors: ["#131602", "#fefce8", "#fde047", "#84cc16", "#fef08a"],
    pattern: "dots",
    bikeAccent: "#fde047",
  },
  {
    slug: "cotton_candy",
    name: "Cotton candy",
    tagline: "Dreamy spun-sugar pink & sky-blue pastel set",
    price_diamonds: 8,
    style: "pastel",
    colors: ["#170b1e", "#fff0fa", "#ff77cc", "#67e8f9", "#f9a8d4"],
    pattern: "stripes",
    bikeAccent: "#ff77cc",
  },
  {
    slug: "fire",
    name: "Fire",
    tagline: "Blazing molten ember & solar flare arcade pack",
    price_diamonds: 9,
    style: "neon",
    colors: ["#160502", "#fff5eb", "#ff4500", "#ff003c", "#facc15"],
    pattern: "chrome",
    bikeAccent: "#ff4500",
  },
  {
    slug: "candy_cane",
    name: "CANDY CANE",
    tagline: "Crisp peppermint crimson & frost white holiday stripes",
    price_diamonds: 7,
    style: "pastel",
    colors: ["#1a0608", "#fffafa", "#ff2a4b", "#ffffff", "#22c55e"],
    pattern: "stripes",
    bikeAccent: "#ff2a4b",
  },
  {
    slug: "wood",
    name: "Wood",
    tagline: "Hand-carved walnut, cedar & forest pine workshop set",
    price_diamonds: 5,
    style: "swiss",
    colors: ["#140d06", "#faf3e8", "#c27838", "#5c3317", "#84cc16"],
    pattern: "stripes",
    bikeAccent: "#c27838",
  },
  {
    slug: "ruby",
    name: "Ruby",
    tagline: "Faceted crimson gemstone brilliance across 9 cosmetics",
    price_diamonds: 10,
    style: "chrome",
    colors: ["#18040a", "#fff0f4", "#e11d48", "#881337", "#fda4af"],
    pattern: "chrome",
    bikeAccent: "#e11d48",
  },
  {
    slug: "ice",
    name: "Ice",
    tagline: "Sub-zero glacier crystal & aurora cyan loadout",
    price_diamonds: 8,
    style: "glass",
    colors: ["#04121c", "#f0f9ff", "#38bdf8", "#0284c7", "#e0f2fe"],
    pattern: "stars",
    bikeAccent: "#38bdf8",
  },
];

const generatedBundles: DiamondBundle[] = [];
const generatedBundleItems: ClientCosmeticItem[] = [];

for (const b of BUNDLE_DEFS) {
  const bundleId = `bundle_${b.slug}`;
  const [, , primary, secondary, accent3] = b.colors;
  const themeDef: ThemeDef = { style: b.style, c: b.colors };

  const siteId = b.slug === "ice" ? "site_ice_bundle" : `site_${b.slug}`;
  const bgId = b.slug === "ice" ? "bg_ice_bundle" : `bg_${b.slug}`;
  const birdId = `bird_${b.slug}`;
  const paddleId = `paddle_${b.slug}`;
  const snakeId = `snake_${b.slug}`;
  const slopeId = `slope_ball_${b.slug}`;
  const wrapId = `wrap_${b.slug}`;
  const bikeId = `bike_${b.slug}`;
  const shipId = `ship_${b.slug}`;

  const itemDefs: ClientCosmeticItem[] = [
    {
      id: siteId,
      slot: "site",
      name: `${b.name} Site Theme`,
      price: null,
      price_diamonds: b.price_diamonds,
      value: primary,
      alt: secondary,
      pattern: b.pattern,
      rarity: "legendary",
      theme: themeDef,
      client_only: true,
      bundle_id: bundleId,
      bundle_name: b.name,
    },
    {
      id: bgId,
      slot: "bg",
      name: `${b.name} Backdrop`,
      price: null,
      value: primary,
      alt: secondary,
      pattern: b.pattern,
      rarity: "epic",
      client_only: true,
      bundle_id: bundleId,
      bundle_name: b.name,
    },
    {
      id: birdId,
      slot: "bird",
      name: `${b.name} Flappy`,
      price: null,
      value: primary,
      alt: secondary,
      pattern: b.pattern,
      rarity: "epic",
      client_only: true,
      bundle_id: bundleId,
      bundle_name: b.name,
    },
    {
      id: paddleId,
      slot: "paddle",
      name: `${b.name} Paddle`,
      price: null,
      value: primary,
      alt: secondary,
      pattern: b.pattern,
      rarity: "epic",
      client_only: true,
      bundle_id: bundleId,
      bundle_name: b.name,
    },
    {
      id: snakeId,
      slot: "snake",
      name: `${b.name} Snake`,
      price: null,
      value: primary,
      alt: secondary,
      pattern: b.pattern,
      rarity: "epic",
      client_only: true,
      bundle_id: bundleId,
      bundle_name: b.name,
    },
    {
      id: slopeId,
      slot: "slope_ball",
      name: `${b.name} Slope Orb`,
      price: null,
      value: primary,
      alt: secondary,
      pattern: b.pattern,
      rarity: "epic",
      client_only: true,
      bundle_id: bundleId,
      bundle_name: b.name,
    },
    {
      id: wrapId,
      slot: "weapon_wrap",
      name: `${b.name} Paintball Wrap`,
      price: null,
      value: primary,
      alt: secondary,
      pattern: b.pattern,
      rarity: "legendary",
      client_only: true,
      bundle_id: bundleId,
      bundle_name: b.name,
    },
    {
      id: bikeId,
      slot: "wheelie_bike",
      name: `${b.name} Dirt Bike`,
      price: null,
      value: b.bikeAccent,
      alt: accent3,
      pattern: b.pattern,
      rarity: "epic",
      client_only: true,
      bundle_id: bundleId,
      bundle_name: b.name,
    },
    {
      id: shipId,
      slot: "space_ship",
      name: `${b.name} Starfighter`,
      price: null,
      value: primary,
      alt: accent3,
      pattern: b.pattern,
      rarity: "epic",
      client_only: true,
      bundle_id: bundleId,
      bundle_name: b.name,
    },
  ];

  generatedBundleItems.push(...itemDefs);
  generatedBundles.push({
    id: bundleId,
    name: b.name,
    tagline: b.tagline,
    price_diamonds: b.price_diamonds,
    accent: primary,
    secondary,
    bg: b.colors[0],
    itemIds: itemDefs.map((d) => d.id),
  });
}

export const DIAMOND_BUNDLES: DiamondBundle[] = generatedBundles;

export const WHEELIE_BIKE_COLORS: ClientCosmeticItem[] = [
  { id: "bike_lime", slot: "wheelie_bike", name: "Factory Kawasaki Green", price: 0, value: "#84cc16", alt: "#1a2e05", pattern: "solid", client_only: true },
  { id: "bike_crimson", slot: "wheelie_bike", name: "Honda Factory Red", price: 150, value: "#ef4444", alt: "#7f1d1d", pattern: "solid", client_only: true },
  { id: "bike_cobalt", slot: "wheelie_bike", name: "Yamaha Racing Blue", price: 150, value: "#3b82f6", alt: "#1e3a8a", pattern: "solid", client_only: true },
  { id: "bike_ktm", slot: "wheelie_bike", name: "KTM Sunset Orange", price: 220, value: "#f97316", alt: "#18181b", pattern: "stripes", client_only: true },
  { id: "bike_neon_pink", slot: "wheelie_bike", name: "Synthwave Magenta", price: 320, value: "#ff2fb9", alt: "#00e5ff", pattern: "chrome", client_only: true },
  { id: "bike_stealth", slot: "wheelie_bike", name: "Matte Carbon Black", price: 400, value: "#334155", alt: "#0f172a", pattern: "checker", client_only: true },
  { id: "bike_gold_pro", slot: "wheelie_bike", name: "Championship Gold", price: 650, value: "#facc15", alt: "#b45309", pattern: "chrome", client_only: true },
  { id: "bike_prismatic", slot: "wheelie_bike", name: "Prismatic Oil-Slick", price: 950, value: "#e879f9", alt: "#22d3ee", pattern: "rainbow", client_only: true },
];

export const SPACE_INVADERS_ITEMS: ClientCosmeticItem[] = [
  // Spaceships
  { id: "ship_classic", slot: "space_ship", name: "MK-I Defender", price: 0, value: "#22c55e", alt: "#bbf7d0", pattern: "solid", client_only: true, meta: { hull: "classic" } },
  { id: "ship_viper", slot: "space_ship", name: "Cyan Viper Interceptor", price: 200, value: "#00e5ff", alt: "#0f172a", pattern: "chrome", client_only: true, meta: { hull: "viper" } },
  { id: "ship_spear", slot: "space_ship", name: "Solar Spear Mk-II", price: 260, value: "#f59e0b", alt: "#fef08a", pattern: "chrome", client_only: true, meta: { hull: "spear" } },
  { id: "ship_crimson", slot: "space_ship", name: "Crimson Raptor", price: 350, value: "#ff2fb9", alt: "#facc15", pattern: "stripes", client_only: true, meta: { hull: "raptor" } },
  { id: "ship_falcon", slot: "space_ship", name: "Azure Star-Falcon", price: 420, value: "#38bdf8", alt: "#f472b6", pattern: "stripes", client_only: true, meta: { hull: "falcon" } },
  { id: "ship_stealth", slot: "space_ship", name: "Obsidian Stealth Wing", price: 550, value: "#a855f7", alt: "#1e1b4b", pattern: "chrome", client_only: true, meta: { hull: "stealth" } },
  { id: "ship_titan", slot: "space_ship", name: "Emerald Dreadnought", price: 580, value: "#10b981", alt: "#fef08a", pattern: "solid", client_only: true, meta: { hull: "titan" } },
  { id: "ship_phantom", slot: "space_ship", name: "Phantom Void-Blade", price: 720, value: "#c084fc", alt: "#22d3ee", pattern: "chrome", client_only: true, meta: { hull: "phantom" } },
  { id: "ship_prism", slot: "space_ship", name: "Prismatic Nova", price: 850, value: "#e879f9", alt: "#38bdf8", pattern: "rainbow", client_only: true, meta: { hull: "nova" } },

  // Enemy Packs
  { id: "enemy_retro", slot: "space_enemy", name: "Retro Arcade Pixeloids", price: 0, value: "#4ade80", alt: "#f43f5e", pattern: "solid", client_only: true, meta: { theme: "retro" } },
  { id: "enemy_cyber", slot: "space_enemy", name: "Cyber Neon Drones", price: 220, value: "#00e5ff", alt: "#ff2fb9", pattern: "chrome", client_only: true, meta: { theme: "cyber" } },
  { id: "enemy_swarm", slot: "space_enemy", name: "Acid Hive Raiders", price: 300, value: "#b6ff00", alt: "#10b981", pattern: "dots", client_only: true, meta: { theme: "hive" } },
  { id: "enemy_bio", slot: "space_enemy", name: "Bio-Xenomorph Swarm", price: 380, value: "#a3e635", alt: "#7c3aed", pattern: "dots", client_only: true, meta: { theme: "bio" } },
  { id: "enemy_solar", slot: "space_enemy", name: "Solar Flare Sentinels", price: 460, value: "#fb923c", alt: "#facc15", pattern: "stripes", client_only: true, meta: { theme: "solar" } },
  { id: "enemy_crimson", slot: "space_enemy", name: "Imperial Crimson Armada", price: 520, value: "#ef4444", alt: "#fbbf24", pattern: "stripes", client_only: true, meta: { theme: "imperial" } },
  { id: "enemy_frost", slot: "space_enemy", name: "Cryo Crystal Fleet", price: 640, value: "#7dd3fc", alt: "#e0f2fe", pattern: "stars", client_only: true, meta: { theme: "frost" } },
  { id: "enemy_void", slot: "space_enemy", name: "Phantom Shadow Fleet", price: 690, value: "#a855f7", alt: "#38bdf8", pattern: "chrome", client_only: true, meta: { theme: "void" } },

  // Space Backgrounds
  { id: "spacebg_stars", slot: "space_bg", name: "Deep Void Starfield", price: 0, value: "#04060d", alt: "#38bdf8", pattern: "stars", client_only: true, meta: { bg: "stars" } },
  { id: "spacebg_nebula", slot: "space_bg", name: "Violet Nebula Drift", price: 240, value: "#16082c", alt: "#e879f9", pattern: "chrome", client_only: true, meta: { bg: "nebula" } },
  { id: "spacebg_solar", slot: "space_bg", name: "Solar Corona Rift", price: 320, value: "#1f0a06", alt: "#fb923c", pattern: "stars", client_only: true, meta: { bg: "solar" } },
  { id: "spacebg_synth", slot: "space_bg", name: "Outrun Horizon Grid", price: 380, value: "#14041e", alt: "#ff2fb9", pattern: "stripes", client_only: true, meta: { bg: "synth" } },
  { id: "spacebg_matrix", slot: "space_bg", name: "Emerald Code Void", price: 460, value: "#021208", alt: "#22c55e", pattern: "dots", client_only: true, meta: { bg: "matrix" } },
  { id: "spacebg_void", slot: "space_bg", name: "Deep Abyss Pulsar", price: 500, value: "#050414", alt: "#818cf8", pattern: "stars", client_only: true, meta: { bg: "pulsar" } },
  { id: "spacebg_aurora", slot: "space_bg", name: "Arctic Ice Aurora", price: 580, value: "#031624", alt: "#67e8f9", pattern: "rainbow", client_only: true, meta: { bg: "aurora" } },
];

export interface SeekerSkinStyle {
  id: string;
  name: string;
  suitColor: string;
  trimColor: string;
  visorColor: string;
  beamColor: string;
  helmet: "standard" | "tactical" | "goggles" | "hood" | "visor" | "crown" | "stealth" | "halo";
  pattern: string;
}

export const PROPHUNT_SEEKER_SKINS: ClientCosmeticItem[] = [
  {
    id: "seeker_cobalt",
    slot: "seeker_skin",
    name: "Cobalt Scanner",
    price: 0,
    value: "#0ea5e9",
    alt: "#ff2fb9",
    pattern: "solid",
    client_only: true,
    meta: { trim: "#0f172a", beam: "#38bdf8", helmet: "standard" },
  },
  {
    id: "seeker_crimson",
    slot: "seeker_skin",
    name: "Crimson Enforcer",
    price: 220,
    value: "#dc2626",
    alt: "#fbbf24",
    pattern: "stripes",
    client_only: true,
    meta: { trim: "#18181b", beam: "#fb7185", helmet: "tactical" },
  },
  {
    id: "seeker_hazard",
    slot: "seeker_skin",
    name: "Biohazard Ranger",
    price: 340,
    value: "#84cc16",
    alt: "#bef264",
    pattern: "stripes",
    client_only: true,
    meta: { trim: "#1e293b", beam: "#a3e635", helmet: "goggles" },
  },
  {
    id: "seeker_arctic",
    slot: "seeker_skin",
    name: "Arctic Recon",
    price: 420,
    value: "#e2e8f0",
    alt: "#38bdf8",
    pattern: "chrome",
    client_only: true,
    meta: { trim: "#475569", beam: "#7dd3fc", helmet: "hood" },
  },
  {
    id: "seeker_cyber",
    slot: "seeker_skin",
    name: "Cyber Synth Hunter",
    price: 550,
    value: "#7c3aed",
    alt: "#00e5ff",
    pattern: "chrome",
    client_only: true,
    meta: { trim: "#090d16", beam: "#00e5ff", helmet: "visor" },
  },
  {
    id: "seeker_inferno",
    slot: "seeker_skin",
    name: "Solar Flare Agent",
    price: 680,
    value: "#f97316",
    alt: "#fde047",
    pattern: "stripes",
    client_only: true,
    meta: { trim: "#27272a", beam: "#fb923c", helmet: "crown" },
  },
  {
    id: "seeker_shadow",
    slot: "seeker_skin",
    name: "Shadow Spec-Ops",
    price: 820,
    value: "#18181b",
    alt: "#ef4444",
    pattern: "checker",
    client_only: true,
    meta: { trim: "#334155", beam: "#ef4444", helmet: "stealth" },
  },
  {
    id: "seeker_gold",
    slot: "seeker_skin",
    name: "24K Gilded Seeker",
    price: 1100,
    value: "#f59e0b",
    alt: "#fef08a",
    pattern: "chrome",
    client_only: true,
    meta: { trim: "#451a03", beam: "#fde047", helmet: "crown" },
  },
  {
    id: "seeker_prism",
    slot: "seeker_skin",
    name: "Prismatic Mirage",
    price: 1450,
    value: "#e879f9",
    alt: "#22d3ee",
    pattern: "rainbow",
    client_only: true,
    meta: { trim: "#0f172a", beam: "#e879f9", helmet: "halo" },
  },
];

export const CLIENT_COSMETIC_ITEMS: ClientCosmeticItem[] = [
  ...generatedBundleItems,
  ...WHEELIE_BIKE_COLORS,
  ...SPACE_INVADERS_ITEMS,
  ...PROPHUNT_SEEKER_SKINS,
];

export function resolveSeekerSkin(id?: string | null): SeekerSkinStyle {
  const targetId = id || getClientEquippedOrDefault("seeker_skin") || "seeker_cobalt";
  const found =
    PROPHUNT_SEEKER_SKINS.find((s) => s.id === targetId) || PROPHUNT_SEEKER_SKINS[0];
  return {
    id: found.id,
    name: found.name,
    suitColor: found.value || "#0ea5e9",
    visorColor: found.alt || "#ff2fb9",
    trimColor: found.meta?.trim || "#0f172a",
    beamColor: found.meta?.beam || "#38bdf8",
    helmet: (found.meta?.helmet as SeekerSkinStyle["helmet"]) || "standard",
    pattern: found.pattern || "solid",
  };
}

export const CLIENT_ITEMS_BY_ID: Record<string, ClientCosmeticItem> = Object.fromEntries(
  CLIENT_COSMETIC_ITEMS.map((item) => [item.id, item])
);

export const CLIENT_BUNDLES_BY_ID: Record<string, DiamondBundle> = Object.fromEntries(
  DIAMOND_BUNDLES.map((b) => [b.id, b])
);

const INITIAL_STATE: StoredCosmeticState = {
  ownedItems: [],
  ownedBundles: [],
  equipped: {},
  spentDiamonds: 0,
  spentCoins: 0,
  localCoins: 300,
};

let currentUserKey = "guest";
let state: StoredCosmeticState = { ...INITIAL_STATE };
const subs = new Set<() => void>();

function storageKey(key = currentUserKey) {
  return `eb_client_cosmetics_v1_${key || "guest"}`;
}

function loadState(key = currentUserKey): StoredCosmeticState {
  try {
    const raw = localStorage.getItem(storageKey(key));
    if (!raw) return { ...INITIAL_STATE, ownedItems: [], ownedBundles: [], equipped: {} };
    const parsed = JSON.parse(raw);
    return {
      ownedItems: Array.isArray(parsed.ownedItems) ? parsed.ownedItems : [],
      ownedBundles: Array.isArray(parsed.ownedBundles) ? parsed.ownedBundles : [],
      equipped: parsed.equipped && typeof parsed.equipped === "object" ? parsed.equipped : {},
      spentDiamonds: Math.max(0, Number(parsed.spentDiamonds) || 0),
      spentCoins: Math.max(0, Number(parsed.spentCoins) || 0),
      localCoins: Math.max(0, Number(parsed.localCoins ?? 300) || 0),
    };
  } catch {
    return { ...INITIAL_STATE, ownedItems: [], ownedBundles: [], equipped: {} };
  }
}

state = loadState("guest");

function saveState() {
  try {
    localStorage.setItem(storageKey(), JSON.stringify(state));
  } catch {
    // ignore storage errors
  }
  subs.forEach((fn) => fn());
}

export function setCosmeticUserKey(userId?: string | null) {
  const nextKey = userId || "guest";
  if (nextKey === currentUserKey) return;
  currentUserKey = nextKey;
  state = loadState(nextKey);
  subs.forEach((fn) => fn());
}

export function useClientCosmetics() {
  return useSyncExternalStore(
    (fn) => {
      subs.add(fn);
      return () => subs.delete(fn);
    },
    () => state
  );
}

export function isClientItemOwned(itemId: string): boolean {
  const item = CLIENT_ITEMS_BY_ID[itemId];
  if (item && item.price === 0 && !item.bundle_id) return true;
  return state.ownedItems.includes(itemId);
}

export function isClientBundleOwned(bundleId: string): boolean {
  return state.ownedBundles.includes(bundleId);
}

export function getClientEquipped(slot: string): string | undefined {
  return state.equipped[slot];
}

export function getClientEquippedOrDefault(slot: string): string | undefined {
  return state.equipped[slot] || DEFAULT_EQUIPPED[slot];
}

export function getEffectiveDiamonds(serverDiamonds?: number | null): number {
  const base = serverDiamonds ?? 10;
  return Math.max(0, base - state.spentDiamonds);
}

export function getEffectiveCoins(serverCoins?: number | null): number {
  if (serverCoins == null) return Math.max(0, state.localCoins - state.spentCoins);
  return Math.max(0, serverCoins - state.spentCoins);
}

export function addLocalArcadeCoins(amount: number) {
  if (amount <= 0) return;
  state = { ...state, localCoins: state.localCoins + Math.round(amount) };
  saveState();
}

export function equipClientItem(slot: string, itemId: string) {
  state = {
    ...state,
    equipped: { ...state.equipped, [slot]: itemId },
  };
  saveState();
}

export function clearClientSlotOverride(slot: string) {
  if (!(slot in state.equipped)) return;
  const next = { ...state.equipped };
  delete next[slot];
  state = { ...state, equipped: next };
  saveState();
}

export function buyDiamondBundle(
  bundleId: string,
  serverDiamonds?: number | null
): { ok: boolean; error?: string; bundle?: DiamondBundle } {
  const bundle = CLIENT_BUNDLES_BY_ID[bundleId];
  if (!bundle) return { ok: false, error: "Bundle not found." };
  if (state.ownedBundles.includes(bundleId)) {
    return { ok: false, error: "You already own this bundle." };
  }
  const available = getEffectiveDiamonds(serverDiamonds);
  if (available < bundle.price_diamonds) {
    return { ok: false, error: `Need ${bundle.price_diamonds} diamonds (you have ${available}).` };
  }
  const ownedSet = new Set(state.ownedItems);
  for (const id of bundle.itemIds) ownedSet.add(id);

  // Automatically equip bundle cosmetics so the user gets immediate delight
  const nextEq = { ...state.equipped };
  for (const id of bundle.itemIds) {
    const it = CLIENT_ITEMS_BY_ID[id];
    if (it) nextEq[it.slot] = it.id;
  }

  state = {
    ...state,
    ownedBundles: [...state.ownedBundles, bundleId],
    ownedItems: Array.from(ownedSet),
    equipped: nextEq,
    spentDiamonds: state.spentDiamonds + bundle.price_diamonds,
  };
  saveState();
  return { ok: true, bundle };
}

export function equipDiamondBundle(bundleId: string): boolean {
  const bundle = CLIENT_BUNDLES_BY_ID[bundleId];
  if (!bundle) return false;
  const nextEq = { ...state.equipped };
  for (const id of bundle.itemIds) {
    const it = CLIENT_ITEMS_BY_ID[id];
    if (it) nextEq[it.slot] = it.id;
  }
  state = { ...state, equipped: nextEq };
  saveState();
  return true;
}

export function buyClientCoinItem(
  itemId: string,
  serverCoins?: number | null
): { ok: boolean; error?: string; item?: ClientCosmeticItem } {
  const item = CLIENT_ITEMS_BY_ID[itemId];
  if (!item) return { ok: false, error: "Item not found." };
  if (isClientItemOwned(itemId)) {
    equipClientItem(item.slot, itemId);
    return { ok: true, item };
  }
  const price = Number(item.price || 0);
  const avail = getEffectiveCoins(serverCoins);
  if (avail < price) {
    return { ok: false, error: `Need ${price} coins (you have ${avail}).` };
  }
  state = {
    ...state,
    ownedItems: [...state.ownedItems, itemId],
    equipped: { ...state.equipped, [item.slot]: itemId },
    spentCoins: state.spentCoins + price,
  };
  saveState();
  return { ok: true, item };
}
