export const FACTORY_PAINT_PRICE = 250;
export const CUSTOM_HEX_PAINT_PRICE = 1000;
export const TUNE_SAVE_PRICE = 150;

export interface CarPaintOption {
  id: string;
  name: string;
  bodyColor: string;
  accentColor: string;
  factory: boolean;
  price?: number;
}

export interface EngineSwapDef {
  id: string;
  name: string;
  code: string;
  desc: string;
  price: number;
  powerMult: number;
  topMult: number;
  gripDelta: number;
  piBonus: number;
  pitchMult: number;
}

export const ENGINE_SWAPS: EngineSwapDef[] = [
  { id: "stock", name: "Stock Engine", code: "OEM", desc: "original factory powerplant", price: 0, powerMult: 1.0, topMult: 1.0, gripDelta: 0, piBonus: 0, pitchMult: 1.0 },
  { id: "k20_turbo", name: "2.0L Turbo I4", code: "K20T", desc: "lightweight high-rev boost swap", price: 2500, powerMult: 1.12, topMult: 1.06, gripDelta: 0.03, piBonus: 35, pitchMult: 1.18 },
  { id: "2jz_gte", name: "3.0L Twin-Turbo I6", code: "2JZ-GTE", desc: "legendary forged inline-six boost monster", price: 6000, powerMult: 1.24, topMult: 1.14, gripDelta: 0.0, piBonus: 70, pitchMult: 1.06 },
  { id: "ls3_v8", name: "6.2L Supercharged V8", code: "LS-SC", desc: "brutal V8 torque (unlocks blower hood)", price: 11000, powerMult: 1.36, topMult: 1.18, gripDelta: -0.02, piBonus: 105, pitchMult: 0.86 },
  { id: "v10_52", name: "5.2L High-Rev V10", code: "5.2 V10", desc: "razor-sharp exotic naturally aspirated V10", price: 18000, powerMult: 1.48, topMult: 1.26, gripDelta: 0.02, piBonus: 140, pitchMult: 1.22 },
  { id: "v12_tt", name: "6.5L Twin-Turbo V12", code: "TT V12", desc: "relentless 12-cylinder hypercar pull", price: 28000, powerMult: 1.62, topMult: 1.34, gripDelta: 0.01, piBonus: 180, pitchMult: 1.12 },
  { id: "quad_w16", name: "8.0L Quad-Turbo W16", code: "QUAD W16", desc: "four turbos, pure top-speed madness", price: 45000, powerMult: 1.78, topMult: 1.44, gripDelta: 0.04, piBonus: 220, pitchMult: 0.94 },
];

export function resolveEngineSwap(engineId: string | undefined, list: EngineSwapDef[] = ENGINE_SWAPS): EngineSwapDef {
  return list.find((e) => e.id === engineId) || list[0] || ENGINE_SWAPS[0];
}

export interface CarLiveryDef {
  id: string;
  name: string;
  desc: string;
  price: number;
  exclusive_to?: string;
}

export const DEFAULT_LIVERIES: CarLiveryDef[] = [
  { id: "none", name: "Clean Stock", desc: "pure factory paint, no decals", price: 0 },
  { id: "stripes_twin", name: "Twin Stripes", desc: "classic over-the-top racing stripes", price: 400 },
  { id: "stripe_side", name: "Side Speed Stripe", desc: "crisp horizontal motorsport stripe", price: 350 },
  { id: "two_tone", name: "Rally Two-Tone", desc: "contrasting lower rocker band & trim", price: 500 },
  { id: "checker", name: "Checkered Flag", desc: "pixel-checker racing skirt", price: 600 },
  { id: "carbon_hood", name: "Carbon Hood", desc: "exposed weave bonnet & dark roof", price: 750 },
  { id: "subaru_stars", name: "555 Rally Stars", desc: "iconic gold Subaru star cluster", price: 2500, exclusive_to: "impreza" },
  { id: "r5_turbo_rally", name: "Turbo Elf Rally", desc: "classic French Group B blocks", price: 2200, exclusive_to: "renault5_turbo" },
  { id: "audi_rally_e", name: "Audi Sport Rally", desc: "quattro diagonal slash livery", price: 2800, exclusive_to: "audi_a1_rally_e" },
  { id: "mini_rally", name: "Cooper Rally 37", desc: "bonnet stripes & roundel #37", price: 1500, exclusive_to: "mini_cooper" },
  { id: "rx7_spirit", name: "Rotary Street", desc: "katana side slash & rotor mark", price: 2000, exclusive_to: "rx7" },
  { id: "dark_horse_track", name: "Dark Horse Pack", desc: "matte track stripe & cyan pin", price: 2400, exclusive_to: "mustang_dark_horse" },
  { id: "gtr_nismo", name: "NISMO Track Spec", desc: "red aero skirt & white slash", price: 3000, exclusive_to: "gtr" },
  { id: "bentley_gt3", name: "Continental GT3", desc: "endurance gold slash & #07", price: 3200, exclusive_to: "bentley_continental" },
  { id: "sls_gt3", name: "AMG GT3 Silver", desc: "red/cyan gullwing race livery", price: 3500, exclusive_to: "mercedes_sls" },
];

export function liveriesForCar(carId: string, catalog: CarLiveryDef[] = DEFAULT_LIVERIES): CarLiveryDef[] {
  return catalog.filter((l) => !l.exclusive_to || l.exclusive_to === carId);
}

export type ForzaCarClass = "C" | "B" | "A" | "S" | "X";
export type RaceDifficulty = "easy" | "medium" | "hard";
export type RaceDistance = "quarter" | "half";
export type DragLocationId = "strip" | "saku" | "castelletto" | "colorado" | "uk";

export interface DragLocationDef {
  id: DragLocationId;
  name: string;
  region: string;
  short: string;
}

export const DRAG_LOCATIONS: DragLocationDef[] = [
  { id: "strip", name: "Standard Drag Strip", region: "Classic", short: "STRIP" },
  { id: "saku", name: "Saku City", region: "Japan", short: "SAKU CITY" },
  { id: "castelletto", name: "Castelletto", region: "Italy", short: "CASTELLETTO" },
  { id: "colorado", name: "Colorado Springs", region: "USA", short: "COLORADO" },
  { id: "uk", name: "UK Drag Strip", region: "United Kingdom", short: "UK STRIP" },
];

export interface CarTune {
  gear_ratio: number;
  nitro_tune: number;
  tire_psi: number;
}

export const DEFAULT_TUNE: CarTune = { gear_ratio: 3.5, nitro_tune: 50, tire_psi: 28 };

export interface CarDef {
  id: string;
  name: string;
  year: string;
  price: number;
  power: number;
  top: number;
  grip: number;
  gears: number;
  base_pi: number;
  car_class: ForzaCarClass;
  blurb: string;
  bodyColor: string;
  accentColor: string;
}

export interface CarThreeStats {
  acceleration: number; // 0-100 rating
  zeroToSixty: number; // estimated 0-60 mph in seconds
  topSpeed: number; // 0-100 rating
  topSpeedMph: number; // MPH
  grip: number; // 0-100 rating
  gripRating: number; // numeric grip index (e.g. 100)
}

export function computeCarThreeStats(
  car: Pick<CarDef, "power" | "top" | "grip">,
  swap?: Pick<EngineSwapDef, "powerMult" | "topMult" | "gripDelta"> | null,
  upgrades?: Record<string, number> | null
): CarThreeStats {
  const powerMult = swap?.powerMult ?? 1;
  const topMult = swap?.topMult ?? 1;
  const gripDelta = swap?.gripDelta ?? 0;

  const engLvl = upgrades?.engine || 0;
  const turboLvl = upgrades?.turbo || 0;
  const ecuLvl = upgrades?.ecu || 0;
  const tyreLvl = upgrades?.tyres || 0;
  const suspLvl = upgrades?.suspension || 0;
  const weightLvl = upgrades?.weight || 0;

  const effPower = car.power * powerMult * (1 + engLvl * 0.065 + turboLvl * 0.055 + ecuLvl * 0.03);
  const effGrip = Math.max(0.5, car.grip + gripDelta) * (1 + tyreLvl * 0.075 + suspLvl * 0.055);
  const effTop = car.top * topMult * (1 + turboLvl * 0.02 + engLvl * 0.015);
  const weightBonus = 1 + weightLvl * 0.03;

  const rawAccel = (effPower * 0.72 + effGrip * 0.28) * weightBonus;
  const acceleration = Math.max(10, Math.min(100, Math.round(18 + (rawAccel - 0.8) * 58)));
  const zeroToSixty = Math.max(1.4, Number((8.2 / Math.pow(Math.max(0.6, rawAccel), 1.85)).toFixed(1)));

  const topSpeedMph = Math.round(effTop * 125);
  const topSpeed = Math.max(10, Math.min(100, Math.round(((topSpeedMph - 90) / 225) * 100)));

  const gripRating = Math.round(effGrip * 100);
  const grip = Math.max(10, Math.min(100, Math.round(((gripRating - 72) / 118) * 100)));

  return {
    acceleration,
    zeroToSixty,
    topSpeed,
    topSpeedMph,
    grip,
    gripRating,
  };
}

export function carClassFromPi(pi: number): ForzaCarClass {
  if (pi >= 950) return "X";
  if (pi >= 800) return "S";
  if (pi >= 651) return "A";
  if (pi >= 501) return "B";
  return "C";
}

export const CLASS_STYLE: Record<ForzaCarClass, { bg: string; text: string; border: string }> = {
  C: { bg: "#eab308", text: "#111827", border: "#fde047" },
  B: { bg: "#f97316", text: "#111827", border: "#fdba74" },
  A: { bg: "#ef4444", text: "#ffffff", border: "#fca5a5" },
  S: { bg: "#9333ea", text: "#ffffff", border: "#d8b4fe" },
  X: { bg: "#65a30d", text: "#090d16", border: "#bef264" },
};

export const DRIVER_NAMES = [
  "ViperKai", "TurboMika", "ApexNadia", "DriftSoren", "BoostElena", "NitroJax",
  "RedlineTariq", "ShiftMaya", "ClutchTheo", "TarmacZoe", "SlickDamon", "RevChloe",
  "CamLeo", "TorqueAisha", "PistonLuca", "SpoolRohan", "GripHana", "ApexMarco",
  "BurnoutTess", "VeloceNico", "TorqueLiam", "OverboostEva", "ChromeZane", "ApexMaya",
];

export const DEFAULT_NON_FACTORY_PAINTS: CarPaintOption[] = [
  { id: "custom_acid_lime", name: "Acid Lime", bodyColor: "#b6ff00", accentColor: "#111111", factory: false, price: 650 },
  { id: "custom_hot_magenta", name: "Hot Magenta", bodyColor: "#ff2fb9", accentColor: "#ffffff", factory: false, price: 650 },
  { id: "custom_electric_cyan", name: "Electric Cyan", bodyColor: "#00e5ff", accentColor: "#0f172a", factory: false, price: 650 },
  { id: "custom_midnight_purple", name: "Midnight Purple", bodyColor: "#5b21b6", accentColor: "#f0abfc", factory: false, price: 750 },
  { id: "custom_nardo_grey", name: "Nardo Grey", bodyColor: "#71717a", accentColor: "#ef4444", factory: false, price: 600 },
  { id: "custom_papaya", name: "Papaya Track", bodyColor: "#ff8000", accentColor: "#0090d0", factory: false, price: 750 },
  { id: "custom_stealth", name: "Matte Stealth", bodyColor: "#18181b", accentColor: "#b6ff00", factory: false, price: 850 },
  { id: "custom_gold", name: "24K Gold Foil", bodyColor: "#eab308", accentColor: "#18181b", factory: false, price: 1200 },
];

export const DEFAULT_FACTORY_PAINTS: Record<string, CarPaintOption[]> = {
  fiesta: [
    { id: "factory_race_blue", name: "Performance Blue", bodyColor: "#2563eb", accentColor: "#ffffff", factory: true },
    { id: "factory_race_red", name: "Race Red", bodyColor: "#dc2626", accentColor: "#f8fafc", factory: true },
    { id: "factory_frozen_white", name: "Frozen White", bodyColor: "#f1f5f9", accentColor: "#1e293b", factory: true },
    { id: "factory_hot_mustard", name: "Hot Mustard", bodyColor: "#eab308", accentColor: "#18181b", factory: true },
  ],
  granada: [
    { id: "factory_arizona_gold", name: "Arizona Gold", bodyColor: "#9c6429", accentColor: "#1c1917", factory: true },
    { id: "factory_roman_bronze", name: "Roman Bronze", bodyColor: "#92400e", accentColor: "#fde68a", factory: true },
    { id: "factory_daytona_yellow", name: "Daytona Yellow", bodyColor: "#eab308", accentColor: "#111111", factory: true },
    { id: "factory_stardust_silver", name: "Stardust Silver", bodyColor: "#94a3b8", accentColor: "#1e293b", factory: true },
  ],
  focus_rs_2008: [
    { id: "factory_focusrs_ultimate_green", name: "Ultimate Green", bodyColor: "#65a30d", accentColor: "#18181b", factory: true },
    { id: "factory_focusrs_performance_blue", name: "Performance Blue", bodyColor: "#1d4ed8", accentColor: "#18181b", factory: true },
    { id: "factory_focusrs_frozen_white", name: "Frozen White", bodyColor: "#f8fafc", accentColor: "#18181b", factory: true },
    { id: "factory_focusrs_panther_black", name: "Panther Black", bodyColor: "#18181b", accentColor: "#84cc16", factory: true },
  ],
  discovery: [
    { id: "factory_collarin_red", name: "Collarin Red", bodyColor: "#8f1d2c", accentColor: "#e2e8f0", factory: true },
    { id: "factory_epsom_green", name: "Epsom Green", bodyColor: "#15803d", accentColor: "#fef08a", factory: true },
    { id: "factory_camel_sand", name: "Camel Sandglow", bodyColor: "#ca8a04", accentColor: "#1c1917", factory: true },
    { id: "factory_windjammer_blue", name: "Windjammer Blue", bodyColor: "#1e40af", accentColor: "#e2e8f0", factory: true },
  ],
  falcon_xa_gt: [
    { id: "factory_wild_violet", name: "Wild Violet", bodyColor: "#6d28d9", accentColor: "#111827", factory: true },
    { id: "factory_brambles_red", name: "Brambles Red", bodyColor: "#991b1b", accentColor: "#111827", factory: true },
    { id: "factory_yellow_fire", name: "Yellow Fire", bodyColor: "#f59e0b", accentColor: "#111827", factory: true },
    { id: "factory_polar_white", name: "Polar White", bodyColor: "#f8fafc", accentColor: "#111827", factory: true },
  ],
  impreza: [
    { id: "factory_rally_blue", name: "World Rally Blue", bodyColor: "#1d4ed8", accentColor: "#eab308", factory: true },
    { id: "factory_feather_white", name: "Feather White", bodyColor: "#f8fafc", accentColor: "#dc2626", factory: true },
    { id: "factory_sonic_yellow", name: "Sonic Yellow", bodyColor: "#facc15", accentColor: "#111111", factory: true },
    { id: "factory_royal_silver", name: "Royal Silver", bodyColor: "#9ca3af", accentColor: "#1d4ed8", factory: true },
  ],
  gt500: [
    { id: "factory_wimbledon_white", name: "Wimbledon White", bodyColor: "#f5f5f0", accentColor: "#1d4ed8", factory: true },
    { id: "factory_guardsman_blue", name: "Guardsman Blue", bodyColor: "#1d4ed8", accentColor: "#f8fafc", factory: true },
    { id: "factory_raven_black", name: "Raven Black", bodyColor: "#18181b", accentColor: "#eab308", factory: true },
    { id: "factory_candyapple_red", name: "Candyapple Red", bodyColor: "#b91c1c", accentColor: "#f8fafc", factory: true },
    { id: "factory_ivy_green", name: "Ivy Green", bodyColor: "#14532d", accentColor: "#f8fafc", factory: true },
  ],
  bmwm5: [
    { id: "factory_interlagos_blue", name: "Interlagos Blue", bodyColor: "#1e40af", accentColor: "#e2e8f0", factory: true },
    { id: "factory_sepang_bronze", name: "Sepang Bronze", bodyColor: "#8b6f47", accentColor: "#18181b", factory: true },
    { id: "factory_silverstone", name: "Silverstone II", bodyColor: "#cbd5e1", accentColor: "#0f172a", factory: true },
    { id: "factory_indianapolis_red", name: "Indianapolis Red", bodyColor: "#b91c1c", accentColor: "#f8fafc", factory: true },
    { id: "factory_alpine_white", name: "Alpine White", bodyColor: "#f8fafc", accentColor: "#1d4ed8", factory: true },
  ],
  audirs6: [
    { id: "factory_nardo_rs6", name: "Nardo Grey", bodyColor: "#71717a", accentColor: "#111827", factory: true },
    { id: "factory_tango_red", name: "Tango Red", bodyColor: "#dc2626", accentColor: "#18181b", factory: true },
    { id: "factory_navarra_blue", name: "Navarra Blue", bodyColor: "#1e3a8a", accentColor: "#e2e8f0", factory: true },
    { id: "factory_mythos_black", name: "Mythos Black", bodyColor: "#18181b", accentColor: "#dc2626", factory: true },
  ],
  porsche911: [
    { id: "factory_guards_red", name: "Guards Red", bodyColor: "#dc2626", accentColor: "#18181b", factory: true },
    { id: "factory_shark_blue", name: "Shark Blue", bodyColor: "#0284c7", accentColor: "#18181b", factory: true },
    { id: "factory_racing_yellow", name: "Racing Yellow", bodyColor: "#facc15", accentColor: "#18181b", factory: true },
    { id: "factory_gt_silver", name: "GT Silver", bodyColor: "#cbd5e1", accentColor: "#dc2626", factory: true },
  ],
  aston_db11: [
    { id: "factory_db11_sunburst_orange", name: "Sunburst Orange (Brown)", bodyColor: "#b85418", accentColor: "#18181b", factory: true },
    { id: "factory_db11_british_green", name: "Aston Racing Green", bodyColor: "#14532d", accentColor: "#eab308", factory: true },
    { id: "factory_db11_skyfall_silver", name: "Skyfall Silver", bodyColor: "#cbd5e1", accentColor: "#18181b", factory: true },
    { id: "factory_db11_jet_black", name: "Onyx Black", bodyColor: "#18181b", accentColor: "#b85418", factory: true },
  ],
  aventador: [
    { id: "factory_arancio_argos", name: "Arancio Argos", bodyColor: "#f97316", accentColor: "#111111", factory: true },
    { id: "factory_giallo_orion", name: "Giallo Orion", bodyColor: "#facc15", accentColor: "#111111", factory: true },
    { id: "factory_rosso_mars", name: "Rosso Mars", bodyColor: "#dc2626", accentColor: "#18181b", factory: true },
    { id: "factory_nero_nemesis", name: "Nero Nemesis", bodyColor: "#18181b", accentColor: "#f97316", factory: true },
  ],
  ferrari458: [
    { id: "factory_rosso_corsa", name: "Rosso Corsa", bodyColor: "#dc2626", accentColor: "#facc15", factory: true },
    { id: "factory_giallo_modena", name: "Giallo Modena", bodyColor: "#facc15", accentColor: "#18181b", factory: true },
    { id: "factory_bianco_avus", name: "Bianco Avus", bodyColor: "#f8fafc", accentColor: "#dc2626", factory: true },
    { id: "factory_nero_daytona", name: "Nero Daytona", bodyColor: "#18181b", accentColor: "#facc15", factory: true },
    { id: "factory_blu_tdf", name: "Blu Tour de France", bodyColor: "#1e3a8a", accentColor: "#e2e8f0", factory: true },
  ],
  mclarenp1: [
    { id: "factory_volcano_orange", name: "Volcano Orange", bodyColor: "#f97316", accentColor: "#18181b", factory: true },
    { id: "factory_volcano_yellow", name: "Volcano Yellow", bodyColor: "#eab308", accentColor: "#18181b", factory: true },
    { id: "factory_papaya_spark", name: "Papaya Spark", bodyColor: "#ff7a00", accentColor: "#0f172a", factory: true },
    { id: "factory_amethyst_black", name: "Amethyst Black", bodyColor: "#2e1065", accentColor: "#c084fc", factory: true },
    { id: "factory_supernova_silver", name: "Supernova Silver", bodyColor: "#cbd5e1", accentColor: "#f97316", factory: true },
  ],
  veyron: [
    { id: "factory_bugatti_blue", name: "French Racing Blue", bodyColor: "#0284c7", accentColor: "#0f172a", factory: true },
    { id: "factory_sang_noir", name: "Sang Noir Black", bodyColor: "#0f172a", accentColor: "#06b6d4", factory: true },
    { id: "factory_pur_blanc", name: "Pur Blanc White", bodyColor: "#f8fafc", accentColor: "#1e293b", factory: true },
    { id: "factory_crimson_noir", name: "Crimson & Carbon", bodyColor: "#991b1b", accentColor: "#18181b", factory: true },
  ],
  chiron: [
    { id: "factory_chiron_french_blue", name: "French Racing Blue", bodyColor: "#0284c7", accentColor: "#0f172a", factory: true },
    { id: "factory_chiron_nocturne", name: "Nocturne Carbon", bodyColor: "#09090b", accentColor: "#38bdf8", factory: true },
    { id: "factory_chiron_italian_red", name: "Italian Red", bodyColor: "#b91c1c", accentColor: "#18181b", factory: true },
    { id: "factory_chiron_glacier", name: "Glacier White", bodyColor: "#f8fafc", accentColor: "#0284c7", factory: true },
  ],
  jesko: [
    { id: "factory_jesko_tang", name: "Tang Orange", bodyColor: "#f97316", accentColor: "#18181b", factory: true },
    { id: "factory_jesko_crystal", name: "Crystal White", bodyColor: "#f8fafc", accentColor: "#84cc16", factory: true },
    { id: "factory_jesko_carbon", name: "Exposed Carbon", bodyColor: "#18181b", accentColor: "#eab308", factory: true },
    { id: "factory_jesko_imperial", name: "Imperial Blue", bodyColor: "#1d4ed8", accentColor: "#f8fafc", factory: true },
  ],
  mini_cooper: [
    { id: "factory_mini_chili_red", name: "Chili Red", bodyColor: "#dc2626", accentColor: "#f8fafc", factory: true },
    { id: "factory_mini_brg", name: "British Racing Green", bodyColor: "#14532d", accentColor: "#f8fafc", factory: true },
    { id: "factory_mini_electric_blue", name: "Electric Blue", bodyColor: "#0284c7", accentColor: "#f8fafc", factory: true },
    { id: "factory_mini_pepper_white", name: "Pepper White", bodyColor: "#f5f5f0", accentColor: "#18181b", factory: true },
  ],
  renault5_turbo: [
    { id: "factory_r5_red", name: "Grenade Red", bodyColor: "#dc2626", accentColor: "#1d4ed8", factory: true },
    { id: "factory_r5_olympe_blue", name: "Olympe Blue", bodyColor: "#1d4ed8", accentColor: "#dc2626", factory: true },
    { id: "factory_r5_pearl_white", name: "Pearl White", bodyColor: "#f1f5f9", accentColor: "#dc2626", factory: true },
    { id: "factory_r5_sun_yellow", name: "Renault Yellow", bodyColor: "#eab308", accentColor: "#18181b", factory: true },
  ],
  audi_a1_rally_e: [
    { id: "factory_a1_audi_red", name: "Audi Sport Red", bodyColor: "#e11d48", accentColor: "#f8fafc", factory: true },
    { id: "factory_a1_glacier", name: "Glacier White", bodyColor: "#f8fafc", accentColor: "#dc2626", factory: true },
    { id: "factory_a1_chronos", name: "Chronos Grey", bodyColor: "#52525b", accentColor: "#ef4444", factory: true },
    { id: "factory_a1_python_yellow", name: "Python Yellow", bodyColor: "#facc15", accentColor: "#18181b", factory: true },
  ],
  rx7: [
    { id: "factory_rx7_sunburst", name: "Sunburst Yellow", bodyColor: "#facc15", accentColor: "#18181b", factory: true },
    { id: "factory_rx7_vintage_red", name: "Vintage Red", bodyColor: "#dc2626", accentColor: "#18181b", factory: true },
    { id: "factory_rx7_innocent_blue", name: "Innocent Blue", bodyColor: "#2563eb", accentColor: "#e2e8f0", factory: true },
    { id: "factory_rx7_titanium", name: "Titanium Grey", bodyColor: "#64748b", accentColor: "#dc2626", factory: true },
  ],
  mustang_dark_horse: [
    { id: "factory_dh_blue_ember", name: "Blue Ember", bodyColor: "#1e3a8a", accentColor: "#38bdf8", factory: true },
    { id: "factory_dh_vapor_blue", name: "Vapor Blue", bodyColor: "#475569", accentColor: "#0f172a", factory: true },
    { id: "factory_dh_shadow_black", name: "Shadow Black", bodyColor: "#111827", accentColor: "#38bdf8", factory: true },
    { id: "factory_dh_race_red", name: "Race Red", bodyColor: "#dc2626", accentColor: "#18181b", factory: true },
  ],
  gtr: [
    { id: "factory_gtr_bayside", name: "Bayside Blue", bodyColor: "#1d4ed8", accentColor: "#e2e8f0", factory: true },
    { id: "factory_gtr_millennium", name: "Millennium Jade", bodyColor: "#6b7d65", accentColor: "#18181b", factory: true },
    { id: "factory_gtr_pearl_white", name: "Pearl White", bodyColor: "#f8fafc", accentColor: "#dc2626", factory: true },
    { id: "factory_gtr_gun_metal", name: "Gun Metallic", bodyColor: "#3f3f46", accentColor: "#dc2626", factory: true },
  ],
  bentley_continental: [
    { id: "factory_bentley_brg", name: "British Racing Green", bodyColor: "#14532d", accentColor: "#eab308", factory: true },
    { id: "factory_bentley_tourmaline", name: "Tourmaline Green", bodyColor: "#065f46", accentColor: "#e2e8f0", factory: true },
    { id: "factory_bentley_beluga", name: "Beluga Black", bodyColor: "#18181b", accentColor: "#eab308", factory: true },
    { id: "factory_bentley_ice", name: "Ice Metallic", bodyColor: "#e2e8f0", accentColor: "#0f172a", factory: true },
  ],
  mercedes_sls: [
    { id: "factory_sls_alubeam", name: "Alubeam Silver", bodyColor: "#cbd5e1", accentColor: "#dc2626", factory: true },
    { id: "factory_sls_le_mans_red", name: "Le Mans Red", bodyColor: "#b91c1c", accentColor: "#18181b", factory: true },
    { id: "factory_sls_solarbeam", name: "Solarbeam Yellow", bodyColor: "#eab308", accentColor: "#18181b", factory: true },
    { id: "factory_sls_obsidian", name: "Obsidian Black", bodyColor: "#111827", accentColor: "#cbd5e1", factory: true },
  ],
  challenger_1970: [
    { id: "factory_challenger70_tor_red", name: "Tor Red (White Roof)", bodyColor: "#dc2626", accentColor: "#f8fafc", factory: true },
    { id: "factory_challenger70_plum_crazy", name: "Plum Crazy (White Roof)", bodyColor: "#6d28d9", accentColor: "#f8fafc", factory: true },
    { id: "factory_challenger70_sublime", name: "Sub-Lime Green (Black Roof)", bodyColor: "#84cc16", accentColor: "#18181b", factory: true },
    { id: "factory_challenger70_go_mango", name: "Go Mango (Black Roof)", bodyColor: "#ea580c", accentColor: "#18181b", factory: true },
  ],
  challenger_2018: [
    { id: "factory_challenger18_torred", name: "TorRed", bodyColor: "#dc2626", accentColor: "#18181b", factory: true },
    { id: "factory_challenger18_b5_blue", name: "B5 Blue", bodyColor: "#0284c7", accentColor: "#18181b", factory: true },
    { id: "factory_challenger18_destroyer", name: "Destroyer Grey", bodyColor: "#71717a", accentColor: "#dc2626", factory: true },
    { id: "factory_challenger18_pitch_black", name: "Pitch Black", bodyColor: "#111827", accentColor: "#dc2626", factory: true },
  ],
  cortina_mk1: [
    { id: "factory_cortina1_glacier_blue", name: "Glacier Blue", bodyColor: "#7cb9e8", accentColor: "#f8fafc", factory: true },
    { id: "factory_cortina1_ermine_white", name: "Ermine White", bodyColor: "#f8fafc", accentColor: "#16a34a", factory: true },
    { id: "factory_cortina1_ambassador_blue", name: "Ambassador Blue", bodyColor: "#1e3a8a", accentColor: "#e2e8f0", factory: true },
    { id: "factory_cortina1_dragoon_red", name: "Dragoon Red", bodyColor: "#b91c1c", accentColor: "#f8fafc", factory: true },
  ],
  cortina_mk3_gxl: [
    { id: "factory_cortina3_pacific_blue", name: "Pacific Blue", bodyColor: "#1d4e89", accentColor: "#18181b", factory: true },
    { id: "factory_cortina3_maize_yellow", name: "Maize Yellow", bodyColor: "#eab308", accentColor: "#18181b", factory: true },
    { id: "factory_cortina3_sunset_red", name: "Sunset Red", bodyColor: "#dc2626", accentColor: "#18181b", factory: true },
    { id: "factory_cortina3_fern_green", name: "Fern Green", bodyColor: "#166534", accentColor: "#18181b", factory: true },
  ],
  bmw_m2_2026: [
    { id: "factory_m2_zandvoort", name: "Zandvoort Blue", bodyColor: "#38bdf8", accentColor: "#111827", factory: true },
    { id: "factory_m2_toronto_red", name: "Toronto Red", bodyColor: "#dc2626", accentColor: "#111827", factory: true },
    { id: "factory_m2_portimao", name: "Portimao Blue", bodyColor: "#1d4ed8", accentColor: "#111827", factory: true },
    { id: "factory_m2_black_sapphire", name: "Black Sapphire", bodyColor: "#111827", accentColor: "#38bdf8", factory: true },
  ],
  corvette_zr1_2008: [
    { id: "factory_zr1_jetstream", name: "Jetstream Blue", bodyColor: "#0284c7", accentColor: "#111827", factory: true },
    { id: "factory_zr1_victory_red", name: "Victory Red", bodyColor: "#dc2626", accentColor: "#111827", factory: true },
    { id: "factory_zr1_velocity_yellow", name: "Velocity Yellow", bodyColor: "#eab308", accentColor: "#111827", factory: true },
    { id: "factory_zr1_cyber_grey", name: "Cyber Grey", bodyColor: "#52525b", accentColor: "#dc2626", factory: true },
  ],
  audi_r8: [
    { id: "factory_r8_vegas_yellow", name: "Vegas Yellow", bodyColor: "#facc15", accentColor: "#18181b", factory: true },
    { id: "factory_r8_suzuka_grey", name: "Suzuka Grey", bodyColor: "#e2e8f0", accentColor: "#18181b", factory: true },
    { id: "factory_r8_tango_red", name: "Tango Red", bodyColor: "#dc2626", accentColor: "#18181b", factory: true },
    { id: "factory_r8_kemora_grey", name: "Kemora Grey", bodyColor: "#475569", accentColor: "#0f172a", factory: true },
  ],
  hennessey_exorcist: [
    { id: "factory_exorcist_red_hot", name: "Red Hot", bodyColor: "#dc2626", accentColor: "#18181b", factory: true },
    { id: "factory_exorcist_summit_white", name: "Summit White", bodyColor: "#f8fafc", accentColor: "#dc2626", factory: true },
    { id: "factory_exorcist_satin_steel", name: "Satin Steel", bodyColor: "#64748b", accentColor: "#18181b", factory: true },
    { id: "factory_exorcist_mosaic_black", name: "Mosaic Black", bodyColor: "#111827", accentColor: "#dc2626", factory: true },
  ],
  mustang_code_red: [
    { id: "factory_codered_crimson", name: "Code Red Metallic", bodyColor: "#b91c1c", accentColor: "#18181b", factory: true },
    { id: "factory_codered_oxford", name: "Oxford White", bodyColor: "#f8fafc", accentColor: "#b91c1c", factory: true },
    { id: "factory_codered_dark_matter", name: "Dark Matter Grey", bodyColor: "#334155", accentColor: "#dc2626", factory: true },
    { id: "factory_codered_shadow_black", name: "Shadow Black", bodyColor: "#0f172a", accentColor: "#ef4444", factory: true },
  ],
};

export const CAR_VISUALS: Record<string, { bodyColor: string; accentColor: string }> = {
  fiesta: { bodyColor: "#2563eb", accentColor: "#ffffff" },
  cortina_mk1: { bodyColor: "#7cb9e8", accentColor: "#f8fafc" },
  granada: { bodyColor: "#9c6429", accentColor: "#1c1917" },
  focus_rs_2008: { bodyColor: "#65a30d", accentColor: "#18181b" },
  cortina_mk3_gxl: { bodyColor: "#1d4e89", accentColor: "#18181b" },
  discovery: { bodyColor: "#8f1d2c", accentColor: "#e2e8f0" },
  mini_cooper: { bodyColor: "#dc2626", accentColor: "#f8fafc" },
  falcon_xa_gt: { bodyColor: "#6d28d9", accentColor: "#111827" },
  renault5_turbo: { bodyColor: "#dc2626", accentColor: "#1d4ed8" },
  impreza: { bodyColor: "#1d4ed8", accentColor: "#eab308" },
  rx7: { bodyColor: "#facc15", accentColor: "#18181b" },
  gt500: { bodyColor: "#f5f5f0", accentColor: "#1d4ed8" },
  challenger_1970: { bodyColor: "#dc2626", accentColor: "#f8fafc" },
  bmwm5: { bodyColor: "#1e40af", accentColor: "#e2e8f0" },
  audi_a1_rally_e: { bodyColor: "#e11d48", accentColor: "#f8fafc" },
  bmw_m2_2026: { bodyColor: "#38bdf8", accentColor: "#111827" },
  mustang_dark_horse: { bodyColor: "#1e3a8a", accentColor: "#38bdf8" },
  challenger_2018: { bodyColor: "#dc2626", accentColor: "#18181b" },
  audirs6: { bodyColor: "#71717a", accentColor: "#111827" },
  porsche911: { bodyColor: "#dc2626", accentColor: "#18181b" },
  corvette_zr1_2008: { bodyColor: "#0284c7", accentColor: "#111827" },
  gtr: { bodyColor: "#1d4ed8", accentColor: "#e2e8f0" },
  aston_db11: { bodyColor: "#b85418", accentColor: "#18181b" },
  audi_r8: { bodyColor: "#facc15", accentColor: "#18181b" },
  aventador: { bodyColor: "#f97316", accentColor: "#111111" },
  ferrari458: { bodyColor: "#dc2626", accentColor: "#facc15" },
  bentley_continental: { bodyColor: "#14532d", accentColor: "#eab308" },
  mercedes_sls: { bodyColor: "#cbd5e1", accentColor: "#dc2626" },
  hennessey_exorcist: { bodyColor: "#dc2626", accentColor: "#18181b" },
  mustang_code_red: { bodyColor: "#b91c1c", accentColor: "#18181b" },
  mclarenp1: { bodyColor: "#f97316", accentColor: "#18181b" },
  veyron: { bodyColor: "#0284c7", accentColor: "#0f172a" },
  chiron: { bodyColor: "#0284c7", accentColor: "#0f172a" },
  jesko: { bodyColor: "#f97316", accentColor: "#18181b" },
};

export const FALLBACK_CARS: CarDef[] = [
  { id: "fiesta", name: "Ford Fiesta", year: "2012", price: 0, power: 1.0, top: 1.0, grip: 1.0, gears: 5, base_pi: 360, car_class: "C", blurb: "the starter shopping trolley", ...CAR_VISUALS.fiesta },
  { id: "cortina_mk1", name: "Ford Cortina Mk1", year: "1964", price: 2400, power: 1.06, top: 1.02, grip: 0.94, gears: 4, base_pi: 395, car_class: "C", blurb: "classic 60s British saloon in Glacier Blue", ...CAR_VISUALS.cortina_mk1 },
  { id: "cortina_mk3_gxl", name: "Ford Cortina Mk3 GXL", year: "1971", price: 3800, power: 1.14, top: 1.08, grip: 0.92, gears: 4, base_pi: 435, car_class: "C", blurb: "Coke-bottle 70s saloon in Pacific Blue", ...CAR_VISUALS.cortina_mk3_gxl },
  { id: "discovery", name: "Land Rover Discovery 1", year: "1993", price: 5000, power: 1.05, top: 0.95, grip: 1.25, gears: 5, base_pi: 455, car_class: "C", blurb: "heavy, grippy, stubborn", ...CAR_VISUALS.discovery },
  { id: "mini_cooper", name: "Mini Cooper S", year: "2006", price: 7500, power: 1.2, top: 1.12, grip: 1.22, gears: 6, base_pi: 470, car_class: "C", blurb: "go-kart handling & contrast roof", ...CAR_VISUALS.mini_cooper },
  { id: "granada", name: "Ford Granada Mk1", year: "1974", price: 8000, power: 1.24, top: 1.15, grip: 0.96, gears: 4, base_pi: 525, car_class: "B", blurb: "rear-drive classic, zero grip", ...CAR_VISUALS.granada },
  { id: "falcon_xa_gt", name: "Ford Falcon XA GT", year: "1974", price: 11000, power: 1.34, top: 1.22, grip: 1.06, gears: 4, base_pi: 565, car_class: "B", blurb: "Aussie 351 Cleveland V8 fastback legend", ...CAR_VISUALS.falcon_xa_gt },
  { id: "renault5_turbo", name: "Renault 5 Turbo", year: "1980", price: 13500, power: 1.38, top: 1.2, grip: 1.28, gears: 5, base_pi: 590, car_class: "B", blurb: "classic widebody mid-engine Group B icon", ...CAR_VISUALS.renault5_turbo },
  { id: "impreza", name: "Subaru Impreza WRX", year: "1998", price: 14000, power: 1.42, top: 1.24, grip: 1.3, gears: 5, base_pi: 610, car_class: "B", blurb: "all-wheel-drive rocket launch", ...CAR_VISUALS.impreza },
  { id: "focus_rs_2008", name: "Ford Focus RS", year: "2008", price: 16500, power: 1.46, top: 1.3, grip: 1.24, gears: 6, base_pi: 618, car_class: "B", blurb: "305HP 2.5L 5-cylinder turbo Mk2 hot hatch", ...CAR_VISUALS.focus_rs_2008 },
  { id: "rx7", name: "Mazda RX-7 FD3S", year: "1995", price: 19500, power: 1.5, top: 1.36, grip: 1.26, gears: 5, base_pi: 625, car_class: "B", blurb: "twin-turbo 13B rotary legend", ...CAR_VISUALS.rx7 },
  { id: "gt500", name: "1965 Shelby GT500", year: "1965", price: 24000, power: 1.56, top: 1.35, grip: 1.05, gears: 4, base_pi: 640, car_class: "B", blurb: "big-block V8 muscle icon", ...CAR_VISUALS.gt500 },
  { id: "challenger_1970", name: "1970 Dodge Challenger R/T", year: "1970", price: 26500, power: 1.6, top: 1.38, grip: 1.08, gears: 4, base_pi: 648, car_class: "B", blurb: "426 Hemi classic muscle with vinyl roof", ...CAR_VISUALS.challenger_1970 },
  { id: "bmwm5", name: "BMW M5", year: "2008", price: 32000, power: 1.65, top: 1.45, grip: 1.22, gears: 7, base_pi: 715, car_class: "A", blurb: "5.0L V10 executive Autobahn missile", ...CAR_VISUALS.bmwm5 },
  { id: "audi_a1_rally_e", name: "Audi A1 Rally", year: "2014", price: 36000, power: 1.7, top: 1.42, grip: 1.44, gears: 6, base_pi: 725, car_class: "A", blurb: "2.0L turbo quattro rally hatch", ...CAR_VISUALS.audi_a1_rally_e },
  { id: "bmw_m2_2026", name: "BMW M2", year: "2026", price: 39000, power: 1.72, top: 1.48, grip: 1.34, gears: 8, base_pi: 735, car_class: "A", blurb: "473HP twin-turbo G87 widebody coupe", ...CAR_VISUALS.bmw_m2_2026 },
  { id: "mustang_dark_horse", name: "Ford Mustang Dark Horse", year: "2024", price: 41000, power: 1.73, top: 1.5, grip: 1.26, gears: 6, base_pi: 745, car_class: "A", blurb: "S650 5.0L Coyote V8 track weapon", ...CAR_VISUALS.mustang_dark_horse },
  { id: "challenger_2018", name: "Dodge Challenger SRT Hellcat", year: "2018", price: 42500, power: 1.78, top: 1.52, grip: 1.22, gears: 8, base_pi: 755, car_class: "A", blurb: "707HP supercharged 6.2L V8 widebody", ...CAR_VISUALS.challenger_2018 },
  { id: "audirs6", name: "Audi RS6 Avant", year: "2023", price: 44000, power: 1.74, top: 1.5, grip: 1.36, gears: 8, base_pi: 760, car_class: "A", blurb: "twin-turbo V8 quattro super-wagon", ...CAR_VISUALS.audirs6 },
  { id: "porsche911", name: "Porsche 911 GT3", year: "2022", price: 54000, power: 1.8, top: 1.54, grip: 1.42, gears: 7, base_pi: 790, car_class: "A", blurb: "9,000 RPM flat-six track scalpel", ...CAR_VISUALS.porsche911 },
  { id: "corvette_zr1_2008", name: "Chevrolet Corvette ZR1", year: "2008", price: 68000, power: 1.88, top: 1.62, grip: 1.32, gears: 6, base_pi: 835, car_class: "S", blurb: "638HP supercharged LS9 Blue Devil", ...CAR_VISUALS.corvette_zr1_2008 },
  { id: "gtr", name: "Nissan GT-R R35", year: "2024", price: 72000, power: 1.9, top: 1.6, grip: 1.45, gears: 6, base_pi: 855, car_class: "S", blurb: "Godzilla twin-turbo V6 AWD launch king", ...CAR_VISUALS.gtr },
  { id: "aston_db11", name: "Aston Martin DB11", year: "2017", price: 74000, power: 1.89, top: 1.63, grip: 1.38, gears: 8, base_pi: 825, car_class: "S", blurb: "5.2L twin-turbo V12 British grand tourer", ...CAR_VISUALS.aston_db11 },
  { id: "audi_r8", name: "Audi R8 V10 Plus", year: "2016", price: 76000, power: 1.91, top: 1.64, grip: 1.42, gears: 7, base_pi: 850, car_class: "S", blurb: "602HP mid-engine 5.2L V10 quattro", ...CAR_VISUALS.audi_r8 },
  { id: "ferrari458", name: "Ferrari 458 Italia", year: "2010", price: 78000, power: 1.92, top: 1.62, grip: 1.28, gears: 7, base_pi: 840, car_class: "S", blurb: "naturally aspirated V8 screamer", ...CAR_VISUALS.ferrari458 },
  { id: "bentley_continental", name: "Bentley Continental GT", year: "2024", price: 82000, power: 1.94, top: 1.65, grip: 1.36, gears: 8, base_pi: 830, car_class: "S", blurb: "new Speed V8 hybrid grand tourer", ...CAR_VISUALS.bentley_continental },
  { id: "aventador", name: "Lamborghini Aventador", year: "2011", price: 60000, power: 1.85, top: 1.55, grip: 1.15, gears: 7, base_pi: 880, car_class: "S", blurb: "v12, all noise, all speed", ...CAR_VISUALS.aventador },
  { id: "mercedes_sls", name: "Mercedes-AMG SLS", year: "2011", price: 92000, power: 1.98, top: 1.68, grip: 1.34, gears: 7, base_pi: 865, car_class: "S", blurb: "6.2L V8 gullwing icon", ...CAR_VISUALS.mercedes_sls },
  { id: "hennessey_exorcist", name: "Hennessey Exorcist", year: "2018", price: 96000, power: 1.99, top: 1.7, grip: 1.36, gears: 10, base_pi: 895, car_class: "S", blurb: "1,000HP supercharged Camaro ZL1 demon slayer", ...CAR_VISUALS.hennessey_exorcist },
  { id: "mustang_code_red", name: "Shelby Mustang Code Red", year: "2022", price: 108000, power: 2.05, top: 1.75, grip: 1.38, gears: 7, base_pi: 915, car_class: "S", blurb: "1,300HP twin-turbo GT500 drag monster", ...CAR_VISUALS.mustang_code_red },
  { id: "mclarenp1", name: "McLaren P1", year: "2013", price: 110000, power: 2.02, top: 1.72, grip: 1.38, gears: 7, base_pi: 925, car_class: "S", blurb: "twin-turbo hybrid hypercar weapon", ...CAR_VISUALS.mclarenp1 },
  { id: "veyron", name: "Bugatti Veyron", year: "2005", price: 150000, power: 2.1, top: 1.8, grip: 1.35, gears: 7, base_pi: 960, car_class: "X", blurb: "quad-turbo w16 madness", ...CAR_VISUALS.veyron },
  { id: "chiron", name: "Bugatti Chiron", year: "2018", price: 185000, power: 2.22, top: 1.92, grip: 1.42, gears: 7, base_pi: 980, car_class: "X", blurb: "1,500HP quad-turbo W16 hyper-GT", ...CAR_VISUALS.chiron },
  { id: "jesko", name: "Koenigsegg Jesko", year: "2021", price: 225000, power: 2.34, top: 2.05, grip: 1.44, gears: 9, base_pi: 995, car_class: "X", blurb: "1,600HP 9-speed Light Speed megacar", ...CAR_VISUALS.jesko },
];

export function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace("#", "");
  if (clean.length !== 6) return [128, 128, 128];
  const n = parseInt(clean, 16);
  if (Number.isNaN(n)) return [128, 128, 128];
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

export function shadeColor(hex: string, amount: number): string {
  const [r, g, b] = hexToRgb(hex);
  const clamp = (v: number) => Math.max(0, Math.min(255, Math.round(v)));
  const mix = (c: number) => (amount >= 0 ? c + (255 - c) * amount : c * (1 + amount));
  return `rgb(${clamp(mix(r))}, ${clamp(mix(g))}, ${clamp(mix(b))})`;
}

export function colorDistance(a: string, b: string): number {
  const [r1, g1, b1] = hexToRgb(a);
  const [r2, g2, b2] = hexToRgb(b);
  return Math.hypot(r1 - r2, g1 - g2, b1 - b2);
}

export function contrastAccent(hex: string): string {
  const [r, g, b] = hexToRgb(hex);
  const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return lum > 0.58 ? "#111827" : "#f8fafc";
}

export function resolveCarPaint(
  carId: string,
  colorId: string | undefined,
  factoryPaintsMap: Record<string, CarPaintOption[]>,
  nonFactoryPaints: CarPaintOption[]
): { name: string; bodyColor: string; accentColor: string; factory: boolean } {
  const factoryList = factoryPaintsMap[carId] || DEFAULT_FACTORY_PAINTS[carId] || [];
  if (colorId) {
    const found =
      factoryList.find((p) => p.id === colorId) ||
      nonFactoryPaints.find((p) => p.id === colorId);
    if (found) {
      return {
        name: found.name,
        bodyColor: found.bodyColor,
        accentColor: found.accentColor,
        factory: found.factory,
      };
    }
    if (/^#[0-9a-f]{6}$/i.test(colorId)) {
      return {
        name: `Custom (${colorId.toUpperCase()})`,
        bodyColor: colorId,
        accentColor: contrastAccent(colorId),
        factory: false,
      };
    }
  }
  const fallback = CAR_VISUALS[carId] || { bodyColor: "#3b82f6", accentColor: "#ffffff" };
  return {
    name: factoryList[0]?.name || "Stock",
    bodyColor: fallback.bodyColor,
    accentColor: fallback.accentColor,
    factory: true,
  };
}

function makeMetallicPaint(ctx: CanvasRenderingContext2D, bodyColor: string, topY: number, bottomY: number) {
  const grad = ctx.createLinearGradient(0, topY, 0, bottomY);
  grad.addColorStop(0, shadeColor(bodyColor, 0.5));
  grad.addColorStop(0.16, shadeColor(bodyColor, 0.28));
  grad.addColorStop(0.36, bodyColor);
  grad.addColorStop(0.52, shadeColor(bodyColor, 0.22));
  grad.addColorStop(0.75, shadeColor(bodyColor, -0.26));
  grad.addColorStop(1, shadeColor(bodyColor, -0.52));
  return grad;
}

function makeGlassGradient(ctx: CanvasRenderingContext2D, topY: number, bottomY: number) {
  const grad = ctx.createLinearGradient(0, topY, 22, bottomY);
  grad.addColorStop(0, "#1e293b");
  grad.addColorStop(0.28, "#475569");
  grad.addColorStop(0.45, "#cbd5e1");
  grad.addColorStop(0.54, "#1e293b");
  grad.addColorStop(1, "#050811");
  return grad;
}

export type WheelStyleId =
  | "stock"
  | "five_spoke"
  | "te37"
  | "mesh"
  | "beadlock"
  | "multi_spoke"
  | "aero_disc";

export const WHEEL_STYLES: Array<{ id: WheelStyleId; name: string; desc: string; price: number }> = [
  { id: "stock", name: "Stock", desc: "factory wheel setup", price: 0 },
  { id: "five_spoke", name: "5-Spoke Star", desc: "classic deep-dish alloy", price: 350 },
  { id: "te37", name: "TE37 6-Spoke", desc: "chunky forged street rim", price: 550 },
  { id: "mesh", name: "BBS Mesh", desc: "split Y-spoke motorsport", price: 600 },
  { id: "beadlock", name: "Drag Beadlock", desc: "fat slick & bolted ring", price: 850 },
  { id: "multi_spoke", name: "Multi-Spoke", desc: "fine touring rim", price: 500 },
  { id: "aero_disc", name: "Aero Turbofan", desc: "solid track wheel cover", price: 750 },
];

export const WHEEL_COLORS: Array<{ id: string; name: string; hex: string; price: number }> = [
  { id: "stock", name: "Stock", hex: "", price: 0 },
  { id: "silver", name: "Silver", hex: "#e4e4e7", price: 150 },
  { id: "black", name: "Matte Black", hex: "#18181b", price: 200 },
  { id: "bronze", name: "Bronze", hex: "#b45309", price: 300 },
  { id: "gold", name: "Gold", hex: "#eab308", price: 400 },
  { id: "gunmetal", name: "Gunmetal", hex: "#64748b", price: 200 },
  { id: "white", name: "White", hex: "#f8fafc", price: 220 },
  { id: "lime", name: "Acid Lime", hex: "#b6ff00", price: 350 },
  { id: "cyan", name: "Cyan", hex: "#00e5ff", price: 350 },
  { id: "red", name: "Hot Red", hex: "#ef4444", price: 350 },
];

export const FRONT_BUMPER_MODS: Array<{ id: string; name: string; desc: string; price: number }> = [
  { id: "stock", name: "Stock", desc: "factory front bumper", price: 0 },
  { id: "lip", name: "Chin Lip", desc: "low street lip spoiler", price: 400 },
  { id: "splitter", name: "Race Splitter", desc: "extended blade + struts", price: 750 },
  { id: "canards", name: "Aero Canards", desc: "splitter + dive planes", price: 1100 },
];

export const REAR_BUMPER_MODS: Array<{ id: string; name: string; desc: string; price: number }> = [
  { id: "stock", name: "Stock", desc: "factory rear bumper", price: 0 },
  { id: "diffuser", name: "Diffuser", desc: "finned lower valance", price: 450 },
  { id: "track", name: "Track Aero", desc: "deep diffuser + tow hook", price: 800 },
  { id: "chute", name: "Drag Chute", desc: "diffuser + chute pack", price: 1250 },
];

export const UNDERGLOW_COLORS: Array<{ id: string; name: string; hex: string; price: number }> = [
  { id: "none", name: "Off", hex: "", price: 0 },
  { id: "lime", name: "Acid Lime", hex: "#b6ff00", price: 500 },
  { id: "cyan", name: "Neon Cyan", hex: "#00e5ff", price: 500 },
  { id: "pink", name: "Hot Pink", hex: "#ff2fb9", price: 500 },
  { id: "purple", name: "Violet", hex: "#a855f7", price: 500 },
  { id: "red", name: "Crimson", hex: "#ef4444", price: 500 },
  { id: "blue", name: "Blue", hex: "#3b82f6", price: 500 },
  { id: "amber", name: "Amber", hex: "#f59e0b", price: 500 },
  { id: "white", name: "Ice White", hex: "#f8fafc", price: 450 },
];

export type DragTimeOfDay = "dawn" | "day" | "sunset" | "dusk" | "night";

export const DRAG_TIMES_OF_DAY: Array<{ id: DragTimeOfDay; label: string }> = [
  { id: "dawn", label: "Dawn" },
  { id: "day", label: "Daylight" },
  { id: "sunset", label: "Sunset" },
  { id: "dusk", label: "Dusk" },
  { id: "night", label: "Night" },
];

export const TIRE_STYLES: Array<{ id: string; name: string; desc: string; price: number }> = [
  { id: "street", name: "Street Radial", desc: "clean factory sidewall", price: 0 },
  { id: "semi_slick", name: "Semi-Slick", desc: "track compound stripe", price: 400 },
  { id: "drag_slick", name: "Drag Slick", desc: "fat meaty wrinkle wall", price: 800 },
  { id: "whitewall", name: "Whitewall", desc: "classic retro cream band", price: 450 },
  { id: "lettered", name: "Race Lettered", desc: "yellow/white markings", price: 550 },
  { id: "redline", name: "Redline", desc: "heritage crimson ring", price: 450 },
];

export const BLOWER_ELIGIBLE_CARS = new Set<string>([
  "cortina_mk1",
  "cortina_mk3_gxl",
  "granada",
  "focus_rs_2008",
  "discovery",
  "falcon_xa_gt",
  "gt500",
  "challenger_1970",
  "challenger_2018",
  "bmwm5",
  "bmw_m2_2026",
  "mustang_dark_horse",
  "audirs6",
  "corvette_zr1_2008",
  "gtr",
  "aston_db11",
  "bentley_continental",
  "mercedes_sls",
  "hennessey_exorcist",
  "mustang_code_red",
]);

export const BLOWER_MODS: Array<{ id: string; name: string; desc: string; price: number }> = [
  { id: "none", name: "Stock Hood", desc: "clean factory bonnet", price: 0 },
  { id: "blower", name: "Chrome Blower", desc: "supercharger w/ butterflies", price: 1400 },
  { id: "drag_scoop", name: "Drag Bugcatcher", desc: "tall matte intake scoop", price: 1650 },
];

function drawRealisticWheel(
  ctx: CanvasRenderingContext2D,
  wx: number,
  wy: number,
  radius: number,
  rimColor: string,
  caliperColor: string,
  spokes: number,
  wheelSpin: number,
  chunky = false,
  wheelStyle: string = "stock",
  tireStyle: string = "street"
) {
  const effChunky = tireStyle === "drag_slick" ? true : chunky;
  // Deep wheel-arch cavity + fender lip rim highlight
  ctx.fillStyle = "#030407";
  ctx.beginPath();
  ctx.arc(wx, wy - 0.8, radius + 3.0, Math.PI * 0.92, Math.PI * 2.08);
  ctx.fill();

  // Subtle metallic arch rim
  ctx.strokeStyle = "rgba(255,255,255,0.22)";
  ctx.lineWidth = 0.8;
  ctx.beginPath();
  ctx.arc(wx, wy - 0.8, radius + 3.0, Math.PI * 1.05, Math.PI * 1.95);
  ctx.stroke();

  // Rubber tyre carcass
  const tyreGrad = ctx.createRadialGradient(wx - radius * 0.25, wy - radius * 0.25, radius * 0.4, wx, wy, radius);
  tyreGrad.addColorStop(0, "#242834");
  tyreGrad.addColorStop(0.75, "#0e1017");
  tyreGrad.addColorStop(1, "#040507");
  ctx.fillStyle = tyreGrad;
  ctx.beginPath();
  ctx.arc(wx, wy, radius, 0, Math.PI * 2);
  ctx.fill();

  // Spinning sidewall ticks / custom tire styling
  ctx.strokeStyle = effChunky ? "#404654" : "#2d3240";
  ctx.lineWidth = effChunky ? 2.1 : 1.3;
  ctx.beginPath();
  ctx.arc(wx, wy, radius - 1.4, 0, Math.PI * 2);
  ctx.stroke();

  if (tireStyle === "whitewall") {
    ctx.strokeStyle = "#f1f5f9";
    ctx.lineWidth = 1.45;
    ctx.beginPath();
    ctx.arc(wx, wy, radius - 1.85, 0, Math.PI * 2);
    ctx.stroke();
  } else if (tireStyle === "redline") {
    ctx.strokeStyle = "#dc2626";
    ctx.lineWidth = 1.0;
    ctx.beginPath();
    ctx.arc(wx, wy, radius - 1.65, 0, Math.PI * 2);
    ctx.stroke();
  } else if (tireStyle === "semi_slick") {
    ctx.strokeStyle = "rgba(250, 204, 21, 0.72)";
    ctx.lineWidth = 0.75;
    for (let i = 0; i < 6; i++) {
      const ta = wheelSpin + (i * Math.PI * 2) / 6;
      ctx.beginPath();
      ctx.arc(wx, wy, radius - 1.3, ta, ta + 0.36);
      ctx.stroke();
    }
  } else if (tireStyle === "lettered") {
    for (let i = 0; i < 2; i++) {
      const base = wheelSpin + i * Math.PI;
      ctx.strokeStyle = i === 0 ? "#f8fafc" : "#facc15";
      ctx.lineWidth = 1.1;
      for (let k = 0; k < 4; k++) {
        ctx.beginPath();
        ctx.arc(wx, wy, radius - 1.55, base + k * 0.22, base + k * 0.22 + 0.14);
        ctx.stroke();
      }
    }
  } else if (tireStyle === "drag_slick") {
    ctx.strokeStyle = "rgba(255,255,255,0.22)";
    ctx.lineWidth = 0.9;
    for (let i = 0; i < 8; i++) {
      const wa = wheelSpin + (i * Math.PI * 2) / 8;
      ctx.beginPath();
      ctx.moveTo(wx + Math.cos(wa) * (radius - 2.6), wy + Math.sin(wa) * (radius - 2.6));
      ctx.lineTo(wx + Math.cos(wa + 0.12) * (radius - 0.5), wy + Math.sin(wa + 0.12) * (radius - 0.5));
      ctx.stroke();
    }
  } else {
    ctx.fillStyle = "rgba(255,255,255,0.26)";
    for (let i = 0; i < 4; i++) {
      const ta = wheelSpin + (i * Math.PI) / 2;
      ctx.beginPath();
      ctx.arc(wx, wy, radius - 1.4, ta, ta + 0.16);
      ctx.strokeStyle = "rgba(255,255,255,0.22)";
      ctx.lineWidth = 0.8;
      ctx.stroke();
    }
  }

  const innerR = radius * (effChunky ? 0.56 : 0.69);

  // Anodized inner rim barrel
  ctx.fillStyle = "#0b0d12";
  ctx.beginPath();
  ctx.arc(wx, wy, innerR, 0, Math.PI * 2);
  ctx.fill();

  // Cross-drilled steel brake rotor
  const discGrad = ctx.createRadialGradient(wx, wy, innerR * 0.2, wx, wy, innerR * 0.82);
  discGrad.addColorStop(0, "#475569");
  discGrad.addColorStop(0.65, "#94a3b8");
  discGrad.addColorStop(1, "#334155");
  ctx.fillStyle = discGrad;
  ctx.beginPath();
  ctx.arc(wx, wy, innerR * 0.8, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "rgba(15,23,42,0.75)";
  for (let i = 0; i < 6; i++) {
    const da = wheelSpin + (i * Math.PI * 2) / 6;
    ctx.beginPath();
    ctx.arc(wx + Math.cos(da) * innerR * 0.54, wy + Math.sin(da) * innerR * 0.54, 0.55, 0, Math.PI * 2);
    ctx.fill();
  }

  // Multi-piston brake caliper
  ctx.fillStyle = caliperColor;
  ctx.beginPath();
  ctx.arc(wx, wy, innerR * 0.75, -0.58, 0.68);
  ctx.lineTo(wx + 1.5, wy);
  ctx.closePath();
  ctx.fill();

  // Forged alloy spokes / custom wheel styles
  if (wheelStyle === "aero_disc") {
    const discCol = rimColor;
    ctx.fillStyle = discCol;
    ctx.beginPath();
    ctx.arc(wx, wy, innerR * 0.94, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "rgba(0,0,0,0.45)";
    ctx.lineWidth = 0.9;
    for (let i = 0; i < 8; i++) {
      const a = wheelSpin + (i * Math.PI * 2) / 8;
      ctx.beginPath();
      ctx.moveTo(wx + Math.cos(a) * (innerR * 0.36), wy + Math.sin(a) * (innerR * 0.36));
      ctx.lineTo(wx + Math.cos(a) * (innerR * 0.88), wy + Math.sin(a) * (innerR * 0.88));
      ctx.stroke();
    }
  } else if (wheelStyle === "te37") {
    ctx.strokeStyle = rimColor;
    ctx.lineWidth = 2.0;
    for (let i = 0; i < 6; i++) {
      const a = wheelSpin + (i * Math.PI * 2) / 6;
      ctx.beginPath();
      ctx.moveTo(wx + Math.cos(a) * 1.5, wy + Math.sin(a) * 1.5);
      ctx.lineTo(wx + Math.cos(a) * innerR, wy + Math.sin(a) * innerR);
      ctx.stroke();
    }
  } else {
    const effSpokes =
      wheelStyle === "five_spoke" ? 5 :
      wheelStyle === "mesh" ? 10 :
      wheelStyle === "multi_spoke" ? 12 :
      wheelStyle === "beadlock" ? 6 :
      spokes;
    const isSplit = wheelStyle === "mesh" || (wheelStyle === "stock" && effSpokes >= 8);
    ctx.strokeStyle = rimColor;
    ctx.lineWidth = wheelStyle === "multi_spoke" ? 0.9 : isSplit ? 1.0 : wheelStyle === "five_spoke" ? 1.9 : 1.55;
    for (let i = 0; i < effSpokes; i++) {
      const a = wheelSpin + (i * Math.PI * 2) / effSpokes;
      if (isSplit) {
        for (const off of [-0.09, 0.09]) {
          ctx.beginPath();
          ctx.moveTo(wx + Math.cos(a) * 1.8, wy + Math.sin(a) * 1.8);
          ctx.lineTo(wx + Math.cos(a + off) * innerR, wy + Math.sin(a + off) * innerR);
          ctx.stroke();
        }
      } else {
        ctx.beginPath();
        ctx.moveTo(wx + Math.cos(a) * 1.6, wy + Math.sin(a) * 1.6);
        ctx.lineTo(wx + Math.cos(a) * innerR, wy + Math.sin(a) * innerR);
        ctx.stroke();
      }
    }
  }

  // Outer diamond-cut rim lip
  ctx.strokeStyle = rimColor;
  ctx.lineWidth = wheelStyle === "beadlock" ? 1.75 : 1.4;
  ctx.beginPath();
  ctx.arc(wx, wy, innerR, 0, Math.PI * 2);
  ctx.stroke();

  if (wheelStyle === "beadlock") {
    ctx.fillStyle = "#f4f4f5";
    for (let i = 0; i < 12; i++) {
      const ba = wheelSpin + (i * Math.PI * 2) / 12;
      ctx.fillRect(
        wx + Math.cos(ba) * (innerR + 0.1) - 0.35,
        wy + Math.sin(ba) * (innerR + 0.1) - 0.35,
        0.7,
        0.7
      );
    }
  }

  // Center cap & 5 lug nuts
  ctx.fillStyle = "#090a0e";
  ctx.beginPath();
  ctx.arc(wx, wy, 2.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#f4f4f5";
  for (let i = 0; i < 5; i++) {
    const la = wheelSpin + (i * Math.PI * 2) / 5;
    ctx.fillRect(wx + Math.cos(la) * 1.35 - 0.35, wy + Math.sin(la) * 1.35 - 0.35, 0.7, 0.7);
  }
  ctx.fillStyle = caliperColor;
  ctx.beginPath();
  ctx.arc(wx, wy, 0.9, 0, Math.PI * 2);
  ctx.fill();
}

function drawPixelStar(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number, color: string) {
  ctx.fillStyle = color;
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    const rad = i % 2 === 0 ? r : r * 0.38;
    const px = Math.round(cx + Math.cos(a) * rad);
    const py = Math.round(cy + Math.sin(a) * rad);
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
}

function drawCarLivery(
  ctx: CanvasRenderingContext2D,
  livery: string,
  carId: string,
  bodyColor: string,
  accentColor: string
) {
  if (!livery || livery === "none") return;

  ctx.save();
  // Keep crisp pixel-car-vibe edges
  const stroke = accentColor || "#f8fafc";

  if (livery === "stripes_twin") {
    ctx.fillStyle = stroke;
    ctx.fillRect(10, 12.5, 86, 2);
    ctx.fillRect(10, 16, 86, 1.5);
  } else if (livery === "stripe_side") {
    ctx.fillStyle = stroke;
    ctx.fillRect(8, 16, 88, 2.5);
    ctx.fillStyle = "rgba(0,0,0,0.45)";
    ctx.fillRect(8, 18.5, 88, 1);
  } else if (livery === "two_tone") {
    ctx.fillStyle = shadeColor(bodyColor, -0.58);
    ctx.fillRect(8, 18, 88, 4.5);
    ctx.fillStyle = stroke;
    ctx.fillRect(8, 17, 88, 1.4);
  } else if (livery === "checker") {
    for (let i = 0; i < 20; i++) {
      ctx.fillStyle = i % 2 === 0 ? "#f8fafc" : "#111827";
      ctx.fillRect(10 + i * 4, 18, 4, 2);
      ctx.fillStyle = i % 2 === 1 ? "#f8fafc" : "#111827";
      ctx.fillRect(10 + i * 4, 20, 4, 2);
    }
  } else if (livery === "carbon_hood") {
    // Pixel carbon weave on hood + roof strip
    for (let px = 68; px < 96; px += 2) {
      for (let py = 10; py < 15; py += 2) {
        ctx.fillStyle = (px + py) % 4 === 0 ? "#18181b" : "#27272a";
        ctx.fillRect(px, py, 2, 2);
      }
    }
    ctx.fillStyle = "#18181b";
    ctx.fillRect(34, 1, 26, 2);
  } else if (livery === "subaru_stars" && carId === "impreza") {
    // Iconic gold Subaru 555 swoosh & crisp star cluster
    ctx.strokeStyle = "#facc15";
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(14, 17);
    ctx.lineTo(44, 15.5);
    ctx.lineTo(66, 12.5);
    ctx.stroke();

    drawPixelStar(ctx, 56, 14, 4.6, "#facc15");
    drawPixelStar(ctx, 43, 12.5, 2.7, "#fde047");
    drawPixelStar(ctx, 46, 17, 2.2, "#fde047");
    drawPixelStar(ctx, 35, 14.5, 2.4, "#fde047");
    drawPixelStar(ctx, 64, 16.5, 2.1, "#fde047");
    drawPixelStar(ctx, 32, 18, 1.8, "#facc15");
    // Gold rally door number box
    ctx.fillStyle = "#facc15";
    ctx.fillRect(46, 11.5, 9, 5);
    ctx.fillStyle = "#0f172a";
    ctx.font = "bold 4px monospace";
    ctx.fillText("555", 47, 15.2);
  } else if (livery === "r5_turbo_rally" && carId === "renault5_turbo") {
    // Classic French Group B blocks (yellow/white/blue/red)
    ctx.fillStyle = "#facc15";
    ctx.fillRect(10, 14, 30, 6);
    ctx.fillStyle = "#f8fafc";
    ctx.fillRect(36, 12, 22, 8);
    ctx.fillStyle = "#1d4ed8";
    ctx.fillRect(58, 14, 18, 6);
    ctx.fillStyle = "#111827";
    ctx.fillRect(40, 13, 10, 6);
    ctx.fillStyle = "#f8fafc";
    ctx.font = "bold 5px monospace";
    ctx.fillText("9", 43.2, 17.8);
  } else if (livery === "audi_rally_e" && carId === "audi_a1_rally_e") {
    ctx.fillStyle = "#f8fafc";
    ctx.beginPath();
    ctx.moveTo(28, 22);
    ctx.lineTo(44, 11);
    ctx.lineTo(54, 11);
    ctx.lineTo(38, 22);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#18181b";
    ctx.beginPath();
    ctx.moveTo(42, 22);
    ctx.lineTo(58, 11);
    ctx.lineTo(66, 11);
    ctx.lineTo(50, 22);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#ef4444";
    ctx.beginPath();
    ctx.moveTo(54, 22);
    ctx.lineTo(70, 11);
    ctx.lineTo(74, 11);
    ctx.lineTo(58, 22);
    ctx.closePath();
    ctx.fill();
  } else if (livery === "mini_rally" && carId === "mini_cooper") {
    // Bonnet stripes + white rally roundel #37
    ctx.fillStyle = "#f8fafc";
    ctx.fillRect(68, 11, 20, 2.2);
    ctx.beginPath();
    ctx.arc(46, 16, 4.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#111827";
    ctx.font = "bold 5px monospace";
    ctx.fillText("37", 42.8, 17.8);
  } else if (livery === "rx7_spirit" && carId === "rx7") {
    ctx.fillStyle = "#18181b";
    ctx.beginPath();
    ctx.moveTo(16, 19);
    ctx.lineTo(62, 13);
    ctx.lineTo(74, 13);
    ctx.lineTo(32, 19.5);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#dc2626";
    ctx.fillRect(18, 18.5, 44, 1.5);
    // Tiny rotor triangle
    ctx.fillStyle = "#facc15";
    ctx.beginPath();
    ctx.moveTo(50, 12);
    ctx.lineTo(53.5, 16);
    ctx.lineTo(46.5, 16);
    ctx.closePath();
    ctx.fill();
  } else if (livery === "dark_horse_track" && carId === "mustang_dark_horse") {
    ctx.fillStyle = "#09090b";
    ctx.fillRect(14, 12.5, 80, 3);
    ctx.fillStyle = "#38bdf8";
    ctx.fillRect(14, 15.5, 80, 1.2);
    ctx.fillRect(66, 11, 10, 1.2);
  } else if (livery === "gtr_nismo" && carId === "gtr") {
    ctx.fillStyle = "#dc2626";
    ctx.fillRect(7, 20.5, 90, 2);
    ctx.fillStyle = "#f8fafc";
    ctx.beginPath();
    ctx.moveTo(22, 20);
    ctx.lineTo(48, 12.5);
    ctx.lineTo(58, 12.5);
    ctx.lineTo(32, 20);
    ctx.closePath();
    ctx.fill();
  } else if (livery === "bentley_gt3" && carId === "bentley_continental") {
    ctx.fillStyle = "#eab308";
    ctx.beginPath();
    ctx.moveTo(14, 19);
    ctx.lineTo(76, 13);
    ctx.lineTo(82, 13.5);
    ctx.lineTo(22, 20);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#f8fafc";
    ctx.fillRect(42, 13.5, 10, 5.5);
    ctx.fillStyle = "#111827";
    ctx.font = "bold 4.5px monospace";
    ctx.fillText("07", 44, 17.8);
  } else if (livery === "sls_gt3" && carId === "mercedes_sls") {
    ctx.fillStyle = "#111827";
    ctx.fillRect(16, 13.5, 72, 2);
    ctx.fillStyle = "#dc2626";
    ctx.fillRect(16, 15.5, 72, 1.4);
    ctx.fillStyle = "#06b6d4";
    ctx.fillRect(16, 17, 72, 1.1);
    ctx.fillStyle = "#f8fafc";
    ctx.fillRect(46, 12, 8, 5.5);
    ctx.fillStyle = "#111827";
    ctx.font = "bold 5px monospace";
    ctx.fillText("1", 48.8, 16.5);
  }

  ctx.restore();
}

const SPRITE_W = 124;
const SPRITE_H = 48;
const SPRITE_OX = 8;
const SPRITE_OY = 8;
const SPRITE_SCALE = 2;
const SPRITE_PW = SPRITE_W * SPRITE_SCALE;
const SPRITE_PH = SPRITE_H * SPRITE_SCALE;

let _spriteCanvas: HTMLCanvasElement | null = null;
let _spriteCtx: CanvasRenderingContext2D | null = null;

function getSpriteBuffer(): { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D } | null {
  if (typeof document === "undefined") return null;
  if (!_spriteCanvas) {
    _spriteCanvas = document.createElement("canvas");
    _spriteCanvas.width = SPRITE_PW;
    _spriteCanvas.height = SPRITE_PH;
    _spriteCtx = _spriteCanvas.getContext("2d", { willReadFrequently: true });
  }
  if (!_spriteCtx) return null;
  return { canvas: _spriteCanvas, ctx: _spriteCtx };
}

function crunchPixelSprite(sctx: CanvasRenderingContext2D) {
  const img = sctx.getImageData(0, 0, SPRITE_PW, SPRITE_PH);
  const d = img.data;
  const solid = new Uint8Array(SPRITE_PW * SPRITE_PH);

  // 1. Harden alpha + quantized RGB shading for crisp retro pixel-car palette banding
  for (let i = 0; i < SPRITE_PW * SPRITE_PH; i++) {
    const idx = i * 4;
    if (d[idx + 3] >= 60) {
      solid[i] = 1;
      d[idx] = Math.min(255, Math.round(d[idx] / 14) * 14);
      d[idx + 1] = Math.min(255, Math.round(d[idx + 1] / 14) * 14);
      d[idx + 2] = Math.min(255, Math.round(d[idx + 2] / 14) * 14);
      d[idx + 3] = 255;
    } else {
      d[idx + 3] = 0;
    }
  }

  // 2. Crisp thin 1-subpixel dark outer silhouette outline hugging curves cleanly
  for (let y = 1; y < SPRITE_PH - 1; y++) {
    for (let x = 1; x < SPRITE_PW - 1; x++) {
      const p = y * SPRITE_PW + x;
      if (solid[p]) continue;
      if (solid[p - 1] || solid[p + 1] || solid[p - SPRITE_PW] || solid[p + SPRITE_PW]) {
        const idx = p * 4;
        d[idx] = 8;
        d[idx + 1] = 10;
        d[idx + 2] = 15;
        d[idx + 3] = 255;
      }
    }
  }

  sctx.putImageData(img, 0, 0);
}

export function drawCarModel(
  mainCtx: CanvasRenderingContext2D,
  carId: string,
  x: number,
  y: number,
  bodyColor: string,
  accentColor: string,
  opts: {
    scale?: number;
    hasNos?: boolean;
    backfire?: boolean;
    wheelSpin?: number;
    headlights?: boolean;
    pitch?: number;
    speedRatio?: number;
    livery?: string;
    wheelStyle?: string;
    wheelColor?: string;
    tireStyle?: string;
    frontBumper?: string;
    rearBumper?: string;
    underglow?: string;
    blower?: string;
    engineSwap?: string;
  } = {}
) {
  const scale = opts.scale ?? 1;
  const wheelSpin = opts.wheelSpin ?? 0;
  const pitch = opts.pitch ?? 0;
  const spd = opts.speedRatio ?? 0;

  mainCtx.save();
  mainCtx.translate(x, y);
  mainCtx.scale(scale, scale);

  // Crisp blocky contact shadow on the track/showroom floor
  mainCtx.fillStyle = "rgba(0,0,0,0.45)";
  mainCtx.fillRect(6, 30, 96, 4);
  mainCtx.fillStyle = "rgba(0,0,0,0.68)";
  mainCtx.fillRect(10, 29, 88, 3);

  // Underglow neon reflection radiating onto the asphalt/showroom floor
  if (opts.underglow) {
    const glowGrad = mainCtx.createRadialGradient(54, 30.5, 4, 54, 31, 52);
    glowGrad.addColorStop(0, opts.underglow);
    glowGrad.addColorStop(0.55, `${opts.underglow}88`);
    glowGrad.addColorStop(1, "rgba(0,0,0,0)");
    mainCtx.save();
    mainCtx.globalAlpha = 0.72;
    mainCtx.fillStyle = glowGrad;
    mainCtx.fillRect(2, 24, 104, 14);
    mainCtx.fillStyle = opts.underglow;
    mainCtx.fillRect(28, 28.5, 46, 2.2);
    mainCtx.restore();
  }

  // Launch squat / nose-lift rotation
  mainCtx.save();
  mainCtx.translate(52, 26);
  mainCtx.rotate(pitch);
  mainCtx.translate(-52, -26);

  // Volumetric dual headlight beam cone on track
  if (opts.headlights) {
    const beam = mainCtx.createLinearGradient(96, 15, 220, 20);
    beam.addColorStop(0, "rgba(224, 242, 254, 0.34)");
    beam.addColorStop(0.5, "rgba(186, 230, 253, 0.12)");
    beam.addColorStop(1, "rgba(224, 242, 254, 0)");
    mainCtx.fillStyle = beam;
    mainCtx.beginPath();
    mainCtx.moveTo(96, 13);
    mainCtx.lineTo(220, 2);
    mainCtx.lineTo(220, 34);
    mainCtx.lineTo(96, 20);
    mainCtx.closePath();
    mainCtx.fill();
  }

  // Draw the actual car onto a crisp low-resolution pixel sprite buffer
  const spriteBuf = getSpriteBuffer();
  const ctx = spriteBuf ? spriteBuf.ctx : mainCtx;
  if (spriteBuf) {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, SPRITE_PW, SPRITE_PH);
    ctx.save();
    ctx.scale(SPRITE_SCALE, SPRITE_SCALE);
    ctx.translate(SPRITE_OX, SPRITE_OY);
  }

  let exhaustX = 4;
  let exhaustY = 21;
  let tailX = 6;
  let tailY = 13;
  let wheelRear = { x: 21, y: 24, r: 8.5, rim: "#e4e4e7", caliper: "#dc2626", spokes: 6, chunky: false };
  let wheelFront = { x: 80, y: 24, r: 8.5, rim: "#e4e4e7", caliper: "#dc2626", spokes: 6, chunky: false };

  const bodyFill = makeMetallicPaint(ctx, bodyColor, -2, 26);
  const glassFill = makeGlassGradient(ctx, 0, 12);

  if (carId === "fiesta") {
    ctx.fillStyle = bodyFill;
    ctx.beginPath();
    ctx.moveTo(9, 23);
    ctx.lineTo(8, 12);
    ctx.quadraticCurveTo(11, 2, 19, 1);
    ctx.lineTo(48, 1);
    ctx.lineTo(72, 10);
    ctx.quadraticCurveTo(93, 12, 97, 19);
    ctx.lineTo(96, 23);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = bodyColor;
    ctx.fillRect(7, -1, 11, 3);
    ctx.fillStyle = "#18181b";
    ctx.fillRect(9, 22, 87, 2.5);

    ctx.fillStyle = glassFill;
    ctx.beginPath();
    ctx.moveTo(19, 3.5);
    ctx.lineTo(47, 3.5);
    ctx.lineTo(68, 10.5);
    ctx.lineTo(16, 10.5);
    ctx.closePath();
    ctx.fill();
    // Interior bucket seat headrest silhouette
    ctx.fillStyle = "rgba(10,12,18,0.65)";
    ctx.fillRect(31, 4.5, 5, 6);
    ctx.fillStyle = "#111827";
    ctx.fillRect(39, 3, 3, 8);

    ctx.fillStyle = accentColor;
    ctx.fillRect(14, 17, 58, 1.8);
    ctx.fillStyle = "#111827";
    ctx.fillRect(94, 17, 4, 4);
    ctx.fillStyle = "#e0f2fe";
    ctx.beginPath();
    ctx.moveTo(86, 13);
    ctx.lineTo(95, 14);
    ctx.lineTo(96, 17);
    ctx.lineTo(88, 16);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#ef4444";
    ctx.fillRect(8, 11, 4, 5);

    wheelRear = { x: 22, y: 24, r: 8.2, rim: "#e4e4e7", caliper: "#ef4444", spokes: 5, chunky: false };
    wheelFront = { x: 78, y: 24, r: 8.2, rim: "#e4e4e7", caliper: "#ef4444", spokes: 5, chunky: false };
    exhaustX = 7;
    exhaustY = 22;
    tailX = 8;
    tailY = 13;
  } else if (carId === "granada") {
    ctx.fillStyle = bodyFill;
    ctx.beginPath();
    ctx.moveTo(4, 23);
    ctx.lineTo(5, 11);
    ctx.lineTo(25, 10);
    ctx.lineTo(31, 0);
    ctx.lineTo(62, 0);
    ctx.lineTo(70, 10);
    ctx.lineTo(99, 12);
    ctx.lineTo(100, 23);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = "#1c1917";
    ctx.fillRect(30, -0.5, 33, 2);
    ctx.fillStyle = glassFill;
    ctx.beginPath();
    ctx.moveTo(29, 10);
    ctx.lineTo(33, 2);
    ctx.lineTo(59, 2);
    ctx.lineTo(66, 10);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "rgba(10,12,18,0.65)";
    ctx.fillRect(40, 3.5, 5, 6.5);
    ctx.fillStyle = "#e5e7eb";
    ctx.fillRect(46, 2, 2, 8);
    ctx.fillRect(38, 11, 22, 1.2);

    ctx.fillStyle = accentColor;
    ctx.fillRect(8, 15, 88, 1.5);
    ctx.fillStyle = "#e5e7eb";
    ctx.fillRect(1, 19, 8, 3.5);
    ctx.fillRect(94, 19, 8, 3.5);
    ctx.fillStyle = "#fef08a";
    ctx.fillRect(96, 13, 4, 4.5);
    ctx.fillStyle = "#f97316";
    ctx.fillRect(94, 15, 2, 2.5);
    ctx.fillStyle = "#dc2626";
    ctx.fillRect(4, 12, 3.5, 5);

    wheelRear = { x: 22, y: 24, r: 8.4, rim: "#d4d4d8", caliper: "#52525b", spokes: 8, chunky: false };
    wheelFront = { x: 80, y: 24, r: 8.4, rim: "#d4d4d8", caliper: "#52525b", spokes: 8, chunky: false };
    exhaustX = 2;
    exhaustY = 22;
    tailX = 5;
    tailY = 14;
  } else if (carId === "focus_rs_2008") {
    // 2008 Ford Focus RS (Mk2): aggressive wide-arch hot hatch with twin-tier rear wing, bonnet louvres & huge black grille
    ctx.fillStyle = "#18181b";
    ctx.fillRect(5, -1.5, 11.5, 3);
    ctx.fillRect(11.5, 1, 3, 9.5);
    ctx.fillStyle = bodyColor;
    ctx.fillRect(5, -1.5, 3.5, 3);

    ctx.fillStyle = bodyFill;
    ctx.beginPath();
    ctx.moveTo(8, 23);
    ctx.lineTo(7.5, 11);
    ctx.quadraticCurveTo(10.5, 1.5, 19, 1);
    ctx.lineTo(48, 1);
    ctx.quadraticCurveTo(56, 1.8, 69, 9.8);
    ctx.quadraticCurveTo(91, 10.6, 97, 15.2);
    ctx.quadraticCurveTo(99, 19, 97, 23);
    ctx.closePath();
    ctx.fill();

    // Bonnet RS cooling louvres + aggressive black lower splitter & side fender vent
    ctx.fillStyle = "#09090b";
    ctx.fillRect(74, 9.8, 8.5, 1.8);
    ctx.fillRect(8, 21, 90, 2.6);
    ctx.fillRect(67.5, 13.8, 2.5, 5.2);
    ctx.fillRect(92.5, 16.5, 5.5, 4.5);

    ctx.fillStyle = glassFill;
    ctx.beginPath();
    ctx.moveTo(19, 3.2);
    ctx.lineTo(47, 3.2);
    ctx.lineTo(66, 10.2);
    ctx.lineTo(16, 10.2);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#111827";
    ctx.fillRect(38, 3, 2.6, 7.5);

    ctx.fillStyle = accentColor;
    ctx.fillRect(14, 18.8, 52, 1.6);
    ctx.fillStyle = "#e0f2fe";
    ctx.beginPath();
    ctx.moveTo(84, 13);
    ctx.lineTo(94.5, 14.2);
    ctx.lineTo(95.5, 16.4);
    ctx.lineTo(86, 15.4);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#ef4444";
    ctx.fillRect(7.5, 11.5, 3.5, 5.2);

    wheelRear = { x: 22, y: 24, r: 8.6, rim: "#e4e4e7", caliper: "#84cc16", spokes: 10, chunky: false };
    wheelFront = { x: 79, y: 24, r: 8.6, rim: "#e4e4e7", caliper: "#84cc16", spokes: 10, chunky: false };
    exhaustX = 5;
    exhaustY = 22;
    tailX = 8;
    tailY = 13.5;
  } else if (carId === "discovery") {
    ctx.fillStyle = "#111827";
    ctx.fillRect(2, 4, 7, 15);
    ctx.fillStyle = "#374151";
    ctx.fillRect(1, 6, 4, 11);

    ctx.fillStyle = bodyFill;
    ctx.beginPath();
    ctx.moveTo(8, 21);
    ctx.lineTo(8, -3);
    ctx.lineTo(50, -3);
    ctx.lineTo(53, 0);
    ctx.lineTo(68, 0);
    ctx.lineTo(74, 9);
    ctx.lineTo(96, 10.5);
    ctx.lineTo(97, 21);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = "#27272a";
    ctx.fillRect(12, -6, 36, 2);
    ctx.fillRect(16, -4, 2, 1.5);
    ctx.fillRect(42, -4, 2, 1.5);

    ctx.fillStyle = glassFill;
    ctx.fillRect(13, -1, 13, 3);
    ctx.fillRect(13, 2, 15, 7);
    ctx.fillRect(31, 2, 17, 7);
    ctx.fillRect(51, 2, 18, 7);

    ctx.fillStyle = accentColor;
    ctx.fillRect(10, 12.5, 84, 2);
    ctx.fillStyle = "#18181b";
    ctx.fillRect(7, 17, 90, 4);
    ctx.fillRect(95, 11, 5, 9);
    ctx.fillStyle = "#fef08a";
    ctx.fillRect(92, 11, 4, 4);
    ctx.fillStyle = "#dc2626";
    ctx.fillRect(8, 11, 3, 5);

    wheelRear = { x: 23, y: 23, r: 9.8, rim: "#e5e7eb", caliper: "#52525b", spokes: 5, chunky: true };
    wheelFront = { x: 79, y: 23, r: 9.8, rim: "#e5e7eb", caliper: "#52525b", spokes: 5, chunky: true };
    exhaustX = 5;
    exhaustY = 19;
    tailX = 8;
    tailY = 13;
  } else if (carId === "impreza") {
    ctx.fillStyle = bodyColor;
    ctx.fillRect(7, 1, 4, 11);
    ctx.fillRect(2, -1.5, 14, 3.5);
    ctx.fillStyle = accentColor;
    ctx.fillRect(2, -1.5, 4, 3.5);

    ctx.fillStyle = bodyFill;
    ctx.beginPath();
    ctx.moveTo(6, 23);
    ctx.quadraticCurveTo(5, 13, 10, 11);
    ctx.quadraticCurveTo(18, 9.5, 25, 9.5);
    ctx.quadraticCurveTo(32, 1.5, 42, 1.2);
    ctx.lineTo(57, 1.2);
    ctx.quadraticCurveTo(65, 1.8, 72, 9.8);
    ctx.quadraticCurveTo(91, 10.5, 96, 14.5);
    ctx.quadraticCurveTo(99, 18.5, 97.5, 23);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = shadeColor(bodyColor, 0.2);
    ctx.beginPath();
    ctx.moveTo(75, 10.5);
    ctx.lineTo(79, 7.5);
    ctx.lineTo(88, 10.5);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#09090b";
    ctx.fillRect(85, 8.5, 3, 2);

    ctx.fillStyle = glassFill;
    ctx.beginPath();
    ctx.moveTo(29, 9.5);
    ctx.lineTo(38, 2.5);
    ctx.lineTo(59, 2.5);
    ctx.lineTo(68, 9.5);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "rgba(10,12,18,0.65)";
    ctx.fillRect(41, 3.5, 4.5, 6);
    ctx.fillStyle = "#111827";
    ctx.fillRect(48, 2.5, 2.5, 7);

    ctx.fillStyle = accentColor;
    ctx.fillRect(11, 16, 70, 2.5);
    ctx.fillStyle = "#18181b";
    ctx.fillRect(91, 20.5, 8, 3);
    ctx.fillStyle = "#facc15";
    ctx.beginPath();
    ctx.arc(94, 18.5, 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#e0f2fe";
    ctx.fillRect(92, 13, 5, 3.5);
    ctx.fillStyle = "#ef4444";
    ctx.fillRect(6, 12, 4, 4);

    wheelRear = { x: 22, y: 24, r: 8.4, rim: "#eab308", caliper: "#dc2626", spokes: 6, chunky: false };
    wheelFront = { x: 80, y: 24, r: 8.4, rim: "#eab308", caliper: "#dc2626", spokes: 6, chunky: false };
    exhaustX = 3;
    exhaustY = 22;
    tailX = 6;
    tailY = 14;
  } else if (carId === "gt500") {
    ctx.fillStyle = bodyFill;
    ctx.beginPath();
    ctx.moveTo(5, 23);
    ctx.quadraticCurveTo(4, 13, 9, 10.5);
    ctx.quadraticCurveTo(18, 8.8, 26, 8.5);
    ctx.quadraticCurveTo(33, 1.5, 42, 1);
    ctx.lineTo(56, 1);
    ctx.quadraticCurveTo(63, 1.8, 69, 9.2);
    ctx.quadraticCurveTo(88, 9.5, 98, 12);
    ctx.quadraticCurveTo(100.5, 17, 96.5, 23);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = accentColor;
    ctx.fillRect(37, 0.5, 23, 2);
    ctx.fillRect(69, 9.5, 29, 1.8);
    ctx.fillRect(29, 18.5, 42, 2.2);

    ctx.fillStyle = glassFill;
    ctx.beginPath();
    ctx.moveTo(31, 9.5);
    ctx.lineTo(40, 2.5);
    ctx.lineTo(59, 2.5);
    ctx.lineTo(66, 9.5);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#18181b";
    ctx.fillRect(26, 4.5, 5, 4.5);

    ctx.fillStyle = "#e5e7eb";
    ctx.fillRect(1, 19, 6, 3.5);
    ctx.fillRect(96, 18.5, 6, 3.5);
    ctx.fillStyle = "#18181b";
    ctx.fillRect(96, 12, 4, 5.5);
    ctx.fillStyle = "#fef08a";
    ctx.beginPath();
    ctx.arc(98, 13.5, 2.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#dc2626";
    ctx.fillRect(4, 12, 3, 5);

    wheelRear = { x: 22, y: 24, r: 9.0, rim: "#d4d4d8", caliper: "#52525b", spokes: 5, chunky: true };
    wheelFront = { x: 81, y: 24, r: 8.3, rim: "#d4d4d8", caliper: "#52525b", spokes: 5, chunky: false };
    exhaustX = 2;
    exhaustY = 22;
    tailX = 5;
    tailY = 14;
  } else if (carId === "bmwm5") {
    ctx.fillStyle = bodyFill;
    ctx.beginPath();
    ctx.moveTo(6, 23);
    ctx.quadraticCurveTo(5, 12.5, 10, 10.5);
    ctx.quadraticCurveTo(18, 9, 24, 8.8);
    ctx.quadraticCurveTo(30, 1.4, 39, 1);
    ctx.lineTo(55, 1);
    ctx.quadraticCurveTo(64, 1.8, 70, 9.2);
    ctx.quadraticCurveTo(88, 9.8, 97, 13);
    ctx.quadraticCurveTo(100.5, 17.5, 98.5, 23);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = "#18181b";
    ctx.fillRect(6, 8.5, 6, 2);

    ctx.fillStyle = glassFill;
    ctx.beginPath();
    ctx.moveTo(24, 9.5);
    ctx.lineTo(33, 2.2);
    ctx.lineTo(57, 2.2);
    ctx.lineTo(66, 9.5);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "rgba(10,12,18,0.65)";
    ctx.fillRect(38, 3.2, 4.5, 6.2);
    ctx.fillStyle = "#111827";
    ctx.fillRect(45, 2, 2.5, 7.5);

    ctx.fillStyle = "#09090b";
    ctx.fillRect(67, 13, 5, 2);
    ctx.fillStyle = accentColor;
    ctx.fillRect(67, 13.5, 2.5, 1);

    ctx.fillStyle = "#18181b";
    ctx.fillRect(28, 21.5, 44, 2);
    ctx.fillStyle = "#e0f2fe";
    ctx.fillRect(92, 13, 7, 3.5);
    ctx.fillStyle = "#dc2626";
    ctx.fillRect(5, 11.5, 5, 3.5);

    wheelRear = { x: 21, y: 24, r: 8.8, rim: "#e4e4e7", caliper: "#2563eb", spokes: 10, chunky: false };
    wheelFront = { x: 81, y: 24, r: 8.8, rim: "#e4e4e7", caliper: "#2563eb", spokes: 10, chunky: false };
    exhaustX = 3;
    exhaustY = 22;
    tailX = 6;
    tailY = 13;
  } else if (carId === "aventador") {
    ctx.fillStyle = "#111827";
    ctx.fillRect(6.5, 5.5, 2.8, 6.5);
    ctx.beginPath();
    ctx.moveTo(1.5, 4);
    ctx.quadraticCurveTo(9, 3.2, 16.5, 5.2);
    ctx.lineTo(15.5, 7);
    ctx.lineTo(0.8, 5.6);
    ctx.closePath();
    ctx.fill();

    // Sculpted wide low body with smooth rear haunch and front fender arch
    ctx.fillStyle = bodyFill;
    ctx.beginPath();
    ctx.moveTo(5.5, 23);
    ctx.quadraticCurveTo(4.8, 13.8, 11.5, 11.2);
    ctx.bezierCurveTo(18, 9.6, 25, 9.2, 32, 8.2);
    ctx.bezierCurveTo(40, 3.2, 52, 1.8, 63, 5.4);
    ctx.bezierCurveTo(70, 8.2, 76, 10.2, 83, 11.4);
    ctx.bezierCurveTo(91, 12.6, 97.5, 15.2, 100.2, 18.8);
    ctx.quadraticCurveTo(101.2, 21.4, 99, 23);
    ctx.closePath();
    ctx.fill();

    // Upper shoulder highlight line
    ctx.strokeStyle = "rgba(255,255,255,0.24)";
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.moveTo(12, 12.4);
    ctx.bezierCurveTo(32, 10.6, 62, 10.8, 92, 16);
    ctx.stroke();

    // Framed sleek canopy glass
    ctx.fillStyle = "#090c12";
    ctx.beginPath();
    ctx.moveTo(31.5, 10.2);
    ctx.bezierCurveTo(38, 5.6, 46, 2.8, 57.5, 3.8);
    ctx.bezierCurveTo(64.5, 5.6, 69.2, 8.8, 72.5, 11.0);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = glassFill;
    ctx.beginPath();
    ctx.moveTo(35.5, 9.8);
    ctx.bezierCurveTo(41.5, 5.8, 48, 3.6, 56.8, 4.6);
    ctx.bezierCurveTo(62.5, 6.2, 66.8, 8.8, 69.6, 10.6);
    ctx.closePath();
    ctx.fill();

    // Sculpted side air intake
    ctx.fillStyle = "#0b0f17";
    ctx.beginPath();
    ctx.moveTo(28.5, 12.4);
    ctx.quadraticCurveTo(35.5, 11.6, 43.2, 12.2);
    ctx.lineTo(39.4, 19.6);
    ctx.quadraticCurveTo(32.5, 20.0, 27.6, 18.8);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#18181b";
    ctx.fillRect(5.5, 21.4, 95, 2.1);

    ctx.fillStyle = accentColor;
    ctx.fillRect(32, 20.9, 38, 1.4);
    ctx.fillStyle = "#e0f2fe";
    ctx.beginPath();
    ctx.moveTo(88, 14.5);
    ctx.quadraticCurveTo(94, 15.6, 97.8, 17.6);
    ctx.lineTo(96.5, 18.8);
    ctx.quadraticCurveTo(92.5, 17.0, 87.5, 16.0);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#ef4444";
    ctx.fillRect(5.2, 13.0, 4.2, 2.3);

    wheelRear = { x: 21.5, y: 24, r: 9.0, rim: "#27272a", caliper: bodyColor, spokes: 7, chunky: false };
    wheelFront = { x: 81, y: 24, r: 8.4, rim: "#27272a", caliper: bodyColor, spokes: 7, chunky: false };
    exhaustX = 2;
    exhaustY = 20;
    tailX = 6;
    tailY = 14;
  } else if (carId === "ferrari458") {
    // Low sculpted Pininfarina rear-mid-engine V8 body
    ctx.fillStyle = bodyFill;
    ctx.beginPath();
    ctx.moveTo(5, 23);
    ctx.lineTo(4.5, 13.5);
    ctx.quadraticCurveTo(9, 10.2, 18, 9.6);
    ctx.bezierCurveTo(26, 9.1, 33, 7.6, 40.5, 3.8);
    ctx.bezierCurveTo(46.5, 1.3, 55.5, 1.2, 62.5, 5.2);
    ctx.quadraticCurveTo(68.5, 8.6, 74.5, 10.4);
    ctx.bezierCurveTo(84, 11.4, 94.5, 13.4, 100.5, 17.8);
    ctx.quadraticCurveTo(101.5, 20.4, 99.5, 23);
    ctx.closePath();
    ctx.fill();

    // Subtle sunlit upper shoulder highlight
    ctx.strokeStyle = "rgba(255,255,255,0.28)";
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.moveTo(14, 11.6);
    ctx.bezierCurveTo(26, 10.6, 36, 9.6, 48, 9.8);
    ctx.bezierCurveTo(64, 10, 82, 12.2, 95, 16.4);
    ctx.stroke();

    // Sleek teardrop cabin canopy + dark A-pillar visor
    ctx.fillStyle = "#090c12";
    ctx.beginPath();
    ctx.moveTo(31.5, 9.8);
    ctx.bezierCurveTo(38, 6.2, 43, 3.2, 50.5, 2.7);
    ctx.bezierCurveTo(56.5, 2.5, 62.2, 5.6, 68.2, 10.2);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = glassFill;
    ctx.beginPath();
    ctx.moveTo(35.5, 9.4);
    ctx.bezierCurveTo(40.5, 5.8, 45.2, 3.8, 50.6, 3.5);
    ctx.bezierCurveTo(56, 3.4, 60.8, 6, 65.8, 9.8);
    ctx.closePath();
    ctx.fill();

    // Rear glass louvers over the 4.5L V8 engine bay
    ctx.fillStyle = "rgba(15,23,42,0.75)";
    ctx.beginPath();
    ctx.moveTo(16, 10.4);
    ctx.lineTo(31, 9.8);
    ctx.lineTo(34, 11.4);
    ctx.lineTo(15, 11.6);
    ctx.closePath();
    ctx.fill();

    // Sculpted side air intake duct with horizontal aero vane
    ctx.fillStyle = "#0b0f17";
    ctx.beginPath();
    ctx.moveTo(27.5, 13.4);
    ctx.quadraticCurveTo(33.5, 11.8, 40.2, 11.8);
    ctx.lineTo(37.4, 18.8);
    ctx.quadraticCurveTo(31.5, 19.2, 27.2, 17.8);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = shadeColor(bodyColor, -0.2);
    ctx.fillRect(28.5, 15.2, 9.4, 1.0);

    // Classic yellow Scuderia fender shield
    ctx.fillStyle = "#facc15";
    ctx.beginPath();
    ctx.moveTo(67.5, 11.4);
    ctx.lineTo(70.5, 11.4);
    ctx.lineTo(70.2, 14.0);
    ctx.lineTo(69.0, 15.0);
    ctx.lineTo(67.8, 14.0);
    ctx.closePath();
    ctx.fill();

    // Carbon front splitter, rocker skirt & rear diffuser
    ctx.fillStyle = "#111318";
    ctx.fillRect(4.5, 21.4, 96, 2.2);
    ctx.fillStyle = "#27272a";
    ctx.fillRect(94, 21.2, 7.5, 1.6);
    ctx.fillStyle = "#0f172a";
    ctx.fillRect(4, 19.2, 6, 3.8);

    // Signature vertical swept LED headlight blade
    ctx.fillStyle = "#e0f2fe";
    ctx.beginPath();
    ctx.moveTo(82.5, 12.6);
    ctx.quadraticCurveTo(91, 14.2, 97.5, 17.2);
    ctx.lineTo(95.5, 18.4);
    ctx.quadraticCurveTo(89, 16.0, 82, 14.2);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#38bdf8";
    ctx.fillRect(89, 15.2, 5.2, 1.0);

    // Iconic round glowing tail lamp
    ctx.fillStyle = "#991b1b";
    ctx.beginPath();
    ctx.arc(6.6, 13.6, 2.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#ef4444";
    ctx.beginPath();
    ctx.arc(6.6, 13.6, 1.7, 0, Math.PI * 2);
    ctx.fill();

    wheelRear = { x: 22.5, y: 24, r: 9.0, rim: "#e4e4e7", caliper: "#facc15", spokes: 5, chunky: false };
    wheelFront = { x: 80.5, y: 24, r: 8.5, rim: "#e4e4e7", caliper: "#facc15", spokes: 5, chunky: false };
    exhaustX = 3;
    exhaustY = 21;
    tailX = 6.6;
    tailY = 13.6;
  } else if (carId === "mclarenp1") {
    ctx.fillStyle = "#18181b";
    ctx.fillRect(8, 5.2, 2.8, 6.8);
    ctx.fillStyle = bodyColor;
    ctx.beginPath();
    ctx.moveTo(1, 3.8);
    ctx.quadraticCurveTo(9, 2.6, 17.5, 4.6);
    ctx.lineTo(16, 6.8);
    ctx.lineTo(1.2, 5.5);
    ctx.closePath();
    ctx.fill();

    // Organic teardrop hypercar silhouette
    ctx.fillStyle = bodyFill;
    ctx.beginPath();
    ctx.moveTo(5.5, 23);
    ctx.quadraticCurveTo(4.8, 13, 14, 10.6);
    ctx.bezierCurveTo(22, 9.2, 29, 8.6, 36.5, 4.2);
    ctx.bezierCurveTo(44, 0.8, 55, 0.8, 63, 5.4);
    ctx.quadraticCurveTo(70, 9, 77, 10.4);
    ctx.bezierCurveTo(87, 11.4, 96, 14.2, 100.5, 18.4);
    ctx.quadraticCurveTo(101.2, 21.2, 99, 23);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = "rgba(255,255,255,0.22)";
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.moveTo(14, 12.2);
    ctx.bezierCurveTo(34, 10.2, 62, 10.4, 92, 16);
    ctx.stroke();

    // Wrap-around dark bubble canopy + glass
    ctx.fillStyle = "#090c12";
    ctx.beginPath();
    ctx.moveTo(31.5, 10.2);
    ctx.bezierCurveTo(38, 4.2, 46.5, 1.8, 58, 3.4);
    ctx.bezierCurveTo(64.5, 5.2, 68.5, 8.2, 71.5, 10.6);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = glassFill;
    ctx.beginPath();
    ctx.moveTo(35.5, 9.6);
    ctx.bezierCurveTo(41.5, 4.6, 48, 2.8, 57, 4.2);
    ctx.bezierCurveTo(62.2, 5.6, 65.8, 8.2, 68.5, 10.2);
    ctx.closePath();
    ctx.fill();

    // Iconic swooping dark carbon door channel
    ctx.fillStyle = "#0b0f17";
    ctx.beginPath();
    ctx.moveTo(28, 11.6);
    ctx.bezierCurveTo(41, 11.8, 52, 14.5, 60.5, 19.6);
    ctx.quadraticCurveTo(46, 20.6, 30, 20.2);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#18181b";
    ctx.fillRect(5.5, 21.4, 94.5, 2.1);

    ctx.fillStyle = "#e0f2fe";
    ctx.beginPath();
    ctx.moveTo(86, 13.5);
    ctx.quadraticCurveTo(92.5, 14.8, 97.5, 17.2);
    ctx.lineTo(95.8, 18.4);
    ctx.quadraticCurveTo(91, 16.4, 85.5, 15.0);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#ff2a55";
    ctx.fillRect(5, 13.2, 4.2, 2.8);

    wheelRear = { x: 22, y: 24, r: 9.0, rim: "#3f3f46", caliper: accentColor, spokes: 8, chunky: false };
    wheelFront = { x: 81, y: 24, r: 8.4, rim: "#3f3f46", caliper: accentColor, spokes: 8, chunky: false };
    exhaustX = 2;
    exhaustY = 20;
    tailX = 6;
    tailY = 14;
  } else if (carId === "veyron") {
    ctx.fillStyle = "#18181b";
    ctx.fillRect(8, 4.5, 3.6, 6.5);
    ctx.fillStyle = bodyColor;
    ctx.beginPath();
    ctx.roundRect(2.5, 2.4, 13.5, 2.8, 1);
    ctx.fill();

    // Smooth rounded grand-touring hypercar body
    ctx.fillStyle = bodyFill;
    ctx.beginPath();
    ctx.moveTo(5.5, 23);
    ctx.quadraticCurveTo(4.2, 12.2, 18, 10.0);
    ctx.bezierCurveTo(26, 8.8, 30, 4.2, 39.5, 2.0);
    ctx.bezierCurveTo(48, 0.2, 58, 0.5, 65.5, 4.0);
    ctx.bezierCurveTo(70.5, 6.5, 74, 9.6, 80, 10.8);
    ctx.bezierCurveTo(90, 11.8, 97.5, 14.5, 100.2, 18.8);
    ctx.quadraticCurveTo(100.8, 21.6, 98.5, 23);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = accentColor;
    ctx.beginPath();
    ctx.moveTo(35, 3.5);
    ctx.bezierCurveTo(46, 0.6, 56.5, 1.0, 64, 4.6);
    ctx.quadraticCurveTo(61, 8.4, 59, 11.2);
    ctx.lineTo(31, 11.2);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = accentColor;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(46, 13.8, 10.5, Math.PI * 0.52, Math.PI * 1.52);
    ctx.stroke();

    ctx.fillStyle = glassFill;
    ctx.beginPath();
    ctx.moveTo(36, 10.4);
    ctx.bezierCurveTo(40, 5.2, 46, 3.4, 56, 3.8);
    ctx.bezierCurveTo(62, 4.8, 66, 7.6, 69.5, 10.8);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = "#d4d4d8";
    ctx.fillRect(96.8, 16.2, 3.2, 5.8);
    ctx.fillStyle = "#38bdf8";
    ctx.beginPath();
    ctx.roundRect(90.5, 13.6, 6.4, 2.8, 1);
    ctx.fill();
    ctx.fillStyle = "#ef4444";
    ctx.beginPath();
    ctx.arc(8.0, 14.8, 2.2, 0, Math.PI * 2);
    ctx.fill();

    wheelRear = { x: 22, y: 24, r: 8.8, rim: "#e4e4e7", caliper: "#06b6d4", spokes: 10, chunky: false };
    wheelFront = { x: 81, y: 24, r: 8.8, rim: "#e4e4e7", caliper: "#06b6d4", spokes: 10, chunky: false };
    exhaustX = 3;
    exhaustY = 21;
    tailX = 7;
    tailY = 15;
  } else if (carId === "falcon_xa_gt") {
    ctx.fillStyle = bodyFill;
    ctx.beginPath();
    ctx.moveTo(6, 23);
    ctx.quadraticCurveTo(5, 13.5, 11, 11.5);
    ctx.quadraticCurveTo(22, 9.5, 28, 8.8);
    ctx.quadraticCurveTo(36, 2.2, 46, 2);
    ctx.lineTo(56, 2);
    ctx.quadraticCurveTo(66, 3.2, 73, 9.8);
    ctx.quadraticCurveTo(90, 10.8, 96.5, 13.5);
    ctx.quadraticCurveTo(99, 18, 97.5, 23);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = "#111827";
    ctx.fillRect(72, 7.5, 11, 3);
    ctx.fillStyle = accentColor;
    ctx.fillRect(10, 17, 80, 2.5);
    ctx.fillRect(9, 13, 14, 1.5);

    ctx.fillStyle = glassFill;
    ctx.beginPath();
    ctx.moveTo(27, 9.5);
    ctx.lineTo(40, 4);
    ctx.lineTo(58, 4);
    ctx.lineTo(70, 10);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = "#d4d4d8";
    ctx.fillRect(96, 18.5, 4, 3);
    ctx.fillRect(5, 19, 4, 3);
    ctx.fillStyle = "#fef08a";
    ctx.fillRect(94, 13.5, 4, 3.5);
    ctx.fillStyle = "#ef4444";
    ctx.fillRect(6, 14, 4, 3.5);

    wheelRear = { x: 23, y: 24, r: 9.0, rim: "#d4d4d8", caliper: "#dc2626", spokes: 5, chunky: true };
    wheelFront = { x: 80, y: 24, r: 8.2, rim: "#d4d4d8", caliper: "#dc2626", spokes: 5, chunky: false };
    exhaustX = 4;
    exhaustY = 22;
    tailX = 7;
    tailY = 15;
  } else if (carId === "audirs6") {
    ctx.fillStyle = bodyFill;
    ctx.beginPath();
    ctx.moveTo(7, 23);
    ctx.quadraticCurveTo(6.5, 13, 10, 10);
    ctx.quadraticCurveTo(12, 2.5, 19, 2.2);
    ctx.lineTo(52, 2.2);
    ctx.quadraticCurveTo(63, 2.8, 74, 10);
    ctx.quadraticCurveTo(92, 11.2, 97.5, 15);
    ctx.quadraticCurveTo(99.5, 19, 98.5, 23);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = "#18181b";
    ctx.fillRect(7, 2, 8, 2);
    ctx.fillRect(8, 21.5, 90, 2);

    ctx.fillStyle = glassFill;
    ctx.beginPath();
    ctx.moveTo(15, 10);
    ctx.lineTo(17, 4);
    ctx.lineTo(54, 4);
    ctx.lineTo(71, 10.5);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#111827";
    ctx.fillRect(34, 4, 2.5, 6.5);
    ctx.fillRect(50, 4, 2.5, 6.5);

    ctx.fillStyle = "#e0f2fe";
    ctx.fillRect(90, 14, 7.5, 2.5);
    ctx.fillStyle = "#ef4444";
    ctx.fillRect(6.5, 13, 5, 2.5);

    wheelRear = { x: 22, y: 24, r: 9.0, rim: "#27272a", caliper: "#dc2626", spokes: 10, chunky: false };
    wheelFront = { x: 81, y: 24, r: 9.0, rim: "#27272a", caliper: "#dc2626", spokes: 10, chunky: false };
    exhaustX = 4;
    exhaustY = 21;
    tailX = 7;
    tailY = 14;
  } else if (carId === "porsche911") {
    ctx.fillStyle = "#18181b";
    ctx.fillRect(7.5, 4.5, 2.8, 7);
    ctx.beginPath();
    ctx.roundRect(1, 3, 15, 2.4, 1);
    ctx.fill();

    // Classic curved 911 GT3 fastback flyline
    ctx.fillStyle = bodyFill;
    ctx.beginPath();
    ctx.moveTo(6.5, 23);
    ctx.quadraticCurveTo(5.6, 12.6, 20, 10.2);
    ctx.bezierCurveTo(30, 5.2, 41, 1.8, 53.5, 2.4);
    ctx.bezierCurveTo(62, 3.4, 67, 7.6, 73.5, 10.8);
    ctx.bezierCurveTo(84, 11.8, 94.5, 13.8, 99.2, 18.4);
    ctx.quadraticCurveTo(99.8, 21.4, 97.5, 23);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = "rgba(255,255,255,0.26)";
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.moveTo(12, 12.2);
    ctx.bezierCurveTo(36, 10.8, 66, 10.8, 92, 15.6);
    ctx.stroke();

    ctx.fillStyle = "#090c12";
    ctx.beginPath();
    ctx.moveTo(26.5, 10.2);
    ctx.bezierCurveTo(36, 4.8, 45.5, 2.8, 55.5, 3.6);
    ctx.bezierCurveTo(62.5, 5.4, 66.8, 8.6, 70.5, 11.0);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = glassFill;
    ctx.beginPath();
    ctx.moveTo(30, 9.8);
    ctx.bezierCurveTo(38, 5.2, 46, 3.6, 54.5, 4.3);
    ctx.bezierCurveTo(60.5, 5.8, 64.5, 8.4, 67.8, 10.6);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = "#111827";
    ctx.fillRect(6.5, 21.4, 90.5, 2.1);
    ctx.fillStyle = "#e0f2fe";
    ctx.beginPath();
    ctx.ellipse(90.5, 14.4, 4.2, 2.3, -0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#ef4444";
    ctx.fillRect(5.8, 13.0, 5.4, 2.0);

    wheelRear = { x: 23, y: 24, r: 9.0, rim: "#d4d4d8", caliper: "#eab308", spokes: 10, chunky: false };
    wheelFront = { x: 80, y: 24, r: 8.5, rim: "#d4d4d8", caliper: "#eab308", spokes: 10, chunky: false };
    exhaustX = 4;
    exhaustY = 21;
    tailX = 7;
    tailY = 14;
  } else if (carId === "chiron") {
    ctx.fillStyle = "#18181b";
    ctx.fillRect(6.5, 5.8, 3.6, 5.2);
    ctx.fillStyle = accentColor;
    ctx.beginPath();
    ctx.roundRect(2, 4.4, 13, 2.2, 1);
    ctx.fill();

    // Sculpted C-line hyper-GT silhouette
    ctx.fillStyle = bodyFill;
    ctx.beginPath();
    ctx.moveTo(5.5, 23);
    ctx.quadraticCurveTo(4.6, 12.2, 18.5, 10.0);
    ctx.bezierCurveTo(27.5, 8.6, 32, 4.2, 40.5, 2.0);
    ctx.bezierCurveTo(49.5, 0.2, 59.5, 0.6, 66.8, 4.0);
    ctx.bezierCurveTo(72, 6.6, 75.5, 9.6, 81, 10.8);
    ctx.bezierCurveTo(91, 11.8, 98.2, 14.5, 101, 18.6);
    ctx.quadraticCurveTo(101.6, 21.4, 99, 23);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = "#e2e8f0";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(47, 13.8, 11, Math.PI * 0.52, Math.PI * 1.5);
    ctx.stroke();

    ctx.fillStyle = glassFill;
    ctx.beginPath();
    ctx.moveTo(36.5, 10.2);
    ctx.bezierCurveTo(41, 5.0, 47, 3.3, 57.5, 3.8);
    ctx.bezierCurveTo(63.5, 4.8, 67.5, 7.6, 71.2, 10.8);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = "#38bdf8";
    ctx.beginPath();
    ctx.roundRect(90.5, 13.4, 7.4, 2.5, 1);
    ctx.fill();
    ctx.fillStyle = "#ef4444";
    ctx.fillRect(5, 13.5, 6.2, 2.1);

    wheelRear = { x: 22, y: 24, r: 9.0, rim: "#f4f4f5", caliper: "#0284c7", spokes: 10, chunky: false };
    wheelFront = { x: 82, y: 24, r: 8.8, rim: "#f4f4f5", caliper: "#0284c7", spokes: 10, chunky: false };
    exhaustX = 2;
    exhaustY = 21;
    tailX = 6;
    tailY = 14;
  } else if (carId === "mini_cooper") {
    // Classic compact hot hatch with contrasting flat roof & rounded arches
    ctx.fillStyle = bodyFill;
    ctx.beginPath();
    ctx.moveTo(14, 23);
    ctx.quadraticCurveTo(12.5, 15, 14, 10.5);
    ctx.quadraticCurveTo(16, 2.2, 22, 2);
    ctx.lineTo(51, 2);
    ctx.quadraticCurveTo(58, 2.5, 65, 10);
    ctx.quadraticCurveTo(80, 10.5, 87, 13.5);
    ctx.quadraticCurveTo(90.5, 17, 89.5, 23);
    ctx.closePath();
    ctx.fill();

    // Contrasting Mini roof
    ctx.fillStyle = accentColor;
    ctx.fillRect(18, 0.5, 37, 2.5);
    // Side mirror caps
    ctx.fillRect(58, 8.5, 4, 2.5);
    // Black lower cladding & wheel arch trim
    ctx.fillStyle = "#18181b";
    ctx.fillRect(14, 21.5, 75, 2.5);

    ctx.fillStyle = glassFill;
    ctx.beginPath();
    ctx.moveTo(20, 4);
    ctx.lineTo(52, 4);
    ctx.lineTo(62, 10.5);
    ctx.lineTo(18, 10.5);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#111827";
    ctx.fillRect(36, 3.5, 2.5, 7.5);
    // Iconic round headlight
    ctx.fillStyle = "#fef08a";
    ctx.fillRect(84, 12.5, 4.5, 4);
    ctx.fillStyle = "#18181b";
    ctx.fillRect(88, 16.5, 2, 4.5);
    // Vertical Union taillights
    ctx.fillStyle = "#ef4444";
    ctx.fillRect(13, 12, 3, 5.5);

    wheelRear = { x: 25, y: 24, r: 8.1, rim: "#f8fafc", caliper: "#dc2626", spokes: 8, chunky: false };
    wheelFront = { x: 76, y: 24, r: 8.1, rim: "#f8fafc", caliper: "#dc2626", spokes: 8, chunky: false };
    exhaustX = 11;
    exhaustY = 22;
    tailX = 13;
    tailY = 14;
  } else if (carId === "renault5_turbo") {
    // Classic 1980 Renault 5 Turbo Group B widebody rear-mid-engine hatch
    ctx.fillStyle = bodyFill;
    ctx.beginPath();
    ctx.moveTo(10, 23);
    ctx.quadraticCurveTo(8.5, 14, 10, 9.5);
    ctx.quadraticCurveTo(12.5, 1.8, 19, 1.5);
    ctx.lineTo(49, 1.5);
    ctx.quadraticCurveTo(56, 2.2, 64, 10);
    ctx.quadraticCurveTo(82, 10.5, 90, 13.5);
    ctx.quadraticCurveTo(93, 17.5, 91.5, 23);
    ctx.closePath();
    ctx.fill();

    // Boxy rear turbo widebody air intake flare
    ctx.fillStyle = shadeColor(bodyColor, -0.3);
    ctx.fillRect(12, 11.5, 20, 10);
    ctx.fillStyle = "#09090b";
    ctx.fillRect(28, 12, 5.5, 8);
    // Lower dark bumper & Turbo stripe
    ctx.fillStyle = "#18181b";
    ctx.fillRect(8, 19.5, 85, 3.5);
    ctx.fillStyle = accentColor;
    ctx.fillRect(34, 17, 50, 2);

    ctx.fillStyle = glassFill;
    ctx.beginPath();
    ctx.moveTo(20, 3.5);
    ctx.lineTo(50, 3.5);
    ctx.lineTo(62, 10.5);
    ctx.lineTo(16, 10.5);
    ctx.closePath();
    ctx.fill();
    // Yellow French rally headlamps
    ctx.fillStyle = "#fde047";
    ctx.fillRect(87, 13.5, 5, 3.5);
    ctx.fillStyle = "#ef4444";
    ctx.fillRect(9, 11.5, 3, 5);

    wheelRear = { x: 24, y: 24, r: 9.0, rim: "#e2e8f0", caliper: "#dc2626", spokes: 6, chunky: true };
    wheelFront = { x: 77, y: 24, r: 8.1, rim: "#e2e8f0", caliper: "#dc2626", spokes: 6, chunky: false };
    exhaustX = 7;
    exhaustY = 22;
    tailX = 9;
    tailY = 14;
  } else if (carId === "audi_a1_rally_e") {
    // Aggressive electric Audi A1 Rally E hot hatch with big wing & roof scoop
    ctx.fillStyle = "#18181b";
    ctx.fillRect(8, -2, 12, 3);
    ctx.fillRect(10, 1, 3, 8);
    // Roof scoop
    ctx.fillRect(38, -1, 10, 2.5);

    ctx.fillStyle = bodyFill;
    ctx.beginPath();
    ctx.moveTo(10, 23);
    ctx.quadraticCurveTo(9, 14, 11.5, 10);
    ctx.quadraticCurveTo(14.5, 1.8, 22, 1.5);
    ctx.lineTo(53, 1.5);
    ctx.quadraticCurveTo(61, 2.2, 70, 10);
    ctx.quadraticCurveTo(87, 11, 94.5, 14.5);
    ctx.quadraticCurveTo(97, 18.5, 95.5, 23);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = "#18181b";
    ctx.fillRect(10, 21, 86, 3);
    ctx.fillStyle = accentColor;
    ctx.fillRect(28, 19, 36, 1.5);

    ctx.fillStyle = glassFill;
    ctx.beginPath();
    ctx.moveTo(22, 3.5);
    ctx.lineTo(54, 3.5);
    ctx.lineTo(68, 10.5);
    ctx.lineTo(19, 10.5);
    ctx.closePath();
    ctx.fill();

    // Sharp Matrix LED headlight & rear bar
    ctx.fillStyle = "#e0f2fe";
    ctx.fillRect(88, 14, 7, 2.5);
    ctx.fillStyle = "#ef4444";
    ctx.fillRect(10, 12, 5, 2.5);

    wheelRear = { x: 24, y: 24, r: 8.6, rim: "#f8fafc", caliper: "#ef4444", spokes: 10, chunky: false };
    wheelFront = { x: 80, y: 24, r: 8.6, rim: "#f8fafc", caliper: "#ef4444", spokes: 10, chunky: false };
    exhaustX = 8;
    exhaustY = 22;
    tailX = 10;
    tailY = 13;
  } else if (carId === "rx7") {
    // Sleek 1995 Mazda RX-7 FD3S with iconic curved rear wing & low nose
    ctx.fillStyle = bodyColor;
    ctx.fillRect(4, 5.5, 13, 2.5);
    ctx.fillStyle = "#18181b";
    ctx.fillRect(7, 7.5, 3, 4.5);

    ctx.fillStyle = bodyFill;
    ctx.beginPath();
    ctx.moveTo(6, 23);
    ctx.quadraticCurveTo(5, 13.5, 10, 11.5);
    ctx.quadraticCurveTo(22, 8.8, 32, 8.5);
    ctx.bezierCurveTo(39, 2.2, 50, 1, 60, 4.2);
    ctx.quadraticCurveTo(66, 6.8, 70, 10);
    ctx.quadraticCurveTo(89, 11.2, 97, 15.8);
    ctx.quadraticCurveTo(99.5, 19.5, 97, 23);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = glassFill;
    ctx.beginPath();
    ctx.moveTo(31, 9.5);
    ctx.lineTo(43, 3.2);
    ctx.quadraticCurveTo(54, 3, 64, 10);
    ctx.closePath();
    ctx.fill();
    // Side fender vent
    ctx.fillStyle = "#09090b";
    ctx.fillRect(67, 14, 5, 2);
    ctx.fillRect(6, 21.5, 91, 2);
    // Sleek pop-up headlamp line & wide taillight bar
    ctx.fillStyle = "#e0f2fe";
    ctx.fillRect(88, 14.5, 7, 2.2);
    ctx.fillStyle = "#ef4444";
    ctx.fillRect(5, 12.5, 6, 2.5);

    wheelRear = { x: 23, y: 24, r: 8.6, rim: "#e4e4e7", caliper: "#dc2626", spokes: 5, chunky: false };
    wheelFront = { x: 80, y: 24, r: 8.6, rim: "#e4e4e7", caliper: "#dc2626", spokes: 5, chunky: false };
    exhaustX = 3;
    exhaustY = 22;
    tailX = 6;
    tailY = 14;
  } else if (carId === "mustang_dark_horse") {
    // New S650 2024 Ford Mustang Dark Horse fastback muscle coupe
    ctx.fillStyle = "#111827";
    ctx.fillRect(5, 7.5, 12, 2.5);
    ctx.fillRect(8, 9.5, 3, 3);

    ctx.fillStyle = bodyFill;
    ctx.beginPath();
    ctx.moveTo(6, 23);
    ctx.quadraticCurveTo(5, 13, 9, 10.5);
    ctx.quadraticCurveTo(18, 9, 25, 8.8);
    ctx.quadraticCurveTo(33, 2, 42, 1.5);
    ctx.lineTo(55, 1.5);
    ctx.quadraticCurveTo(64, 2.2, 71, 9.2);
    ctx.quadraticCurveTo(89, 9.8, 98, 12.8);
    ctx.quadraticCurveTo(100.5, 17.5, 99, 23);
    ctx.closePath();
    ctx.fill();

    // Sculpted Dark Horse black hood vent & aggressive front splitter
    ctx.fillStyle = "#09090b";
    ctx.fillRect(74, 9.8, 12, 2);
    ctx.fillRect(92, 20.5, 9, 2.5);
    ctx.fillRect(6, 21.5, 92, 2);

    ctx.fillStyle = glassFill;
    ctx.beginPath();
    ctx.moveTo(26, 9.5);
    ctx.lineTo(37, 3);
    ctx.lineTo(57, 3);
    ctx.lineTo(68, 9.5);
    ctx.closePath();
    ctx.fill();
    // Tri-bar LED headlamps & taillights
    ctx.fillStyle = "#e0f2fe";
    ctx.fillRect(91, 13, 8, 2.8);
    ctx.fillStyle = "#ef4444";
    ctx.fillRect(5, 12.5, 2, 4.5);
    ctx.fillRect(8, 12.5, 2, 4.5);

    wheelRear = { x: 22, y: 24, r: 9.0, rim: "#27272a", caliper: "#38bdf8", spokes: 10, chunky: true };
    wheelFront = { x: 81, y: 24, r: 8.6, rim: "#27272a", caliper: "#38bdf8", spokes: 10, chunky: false };
    exhaustX = 3;
    exhaustY = 22;
    tailX = 6;
    tailY = 14;
  } else if (carId === "gtr") {
    // Nissan GT-R R35 Godzilla coupe with curved fastback roof, wing & quad taillights
    ctx.fillStyle = bodyColor;
    ctx.beginPath();
    ctx.roundRect(4.5, 4.4, 13.5, 2.4, 1);
    ctx.fill();
    ctx.fillStyle = "#18181b";
    ctx.fillRect(8, 6.4, 2.8, 5.6);

    ctx.fillStyle = bodyFill;
    ctx.beginPath();
    ctx.moveTo(5.5, 23);
    ctx.quadraticCurveTo(4.8, 13.2, 9.5, 10.6);
    ctx.quadraticCurveTo(18, 9.2, 26, 8.8);
    ctx.bezierCurveTo(33, 2.4, 41, 1.5, 50, 1.6);
    ctx.bezierCurveTo(59, 1.7, 65, 4.4, 71.5, 9.6);
    ctx.bezierCurveTo(83, 10.4, 93, 11.8, 97.8, 14.6);
    ctx.quadraticCurveTo(100, 18.6, 98.5, 23);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = "rgba(255,255,255,0.24)";
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.moveTo(10, 12.2);
    ctx.bezierCurveTo(34, 10.8, 68, 10.8, 94, 14.6);
    ctx.stroke();

    // Signature blacked-out A-pillar, fender vent & lower side skirt
    ctx.fillStyle = "#09090b";
    ctx.fillRect(5.5, 21.1, 93.5, 2.4);
    ctx.fillRect(67, 13, 4.8, 2.6);

    ctx.fillStyle = "#090c12";
    ctx.beginPath();
    ctx.moveTo(26.5, 9.8);
    ctx.bezierCurveTo(33, 3.8, 41, 2.6, 51, 2.6);
    ctx.bezierCurveTo(59, 2.8, 64.5, 5.8, 69.5, 10.2);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = glassFill;
    ctx.beginPath();
    ctx.moveTo(29.5, 9.4);
    ctx.bezierCurveTo(35.5, 4.2, 42, 3.2, 50.5, 3.2);
    ctx.bezierCurveTo(58, 3.4, 62.5, 6.2, 66.8, 9.8);
    ctx.closePath();
    ctx.fill();

    // Signature R35 swept headlights + dual round glowing red taillights
    ctx.fillStyle = "#e0f2fe";
    ctx.beginPath();
    ctx.moveTo(87, 12.6);
    ctx.quadraticCurveTo(93.5, 13.6, 97.5, 15.8);
    ctx.lineTo(95.5, 17.0);
    ctx.quadraticCurveTo(91.5, 15.2, 86.5, 14.2);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#ef4444";
    ctx.beginPath();
    ctx.arc(7.6, 13.8, 1.9, 0, Math.PI * 2);
    ctx.arc(11.4, 13.8, 1.6, 0, Math.PI * 2);
    ctx.fill();

    wheelRear = { x: 22, y: 24, r: 9.0, rim: "#3f3f46", caliper: "#f97316", spokes: 10, chunky: true };
    wheelFront = { x: 81, y: 24, r: 9.0, rim: "#3f3f46", caliper: "#f97316", spokes: 10, chunky: false };
    exhaustX = 3;
    exhaustY = 21;
    tailX = 6;
    tailY = 14;
  } else if (carId === "bentley_continental") {
    // Sculpted Bentley Continental GT grand tourer with muscular rear haunches
    ctx.fillStyle = bodyFill;
    ctx.beginPath();
    ctx.moveTo(4.5, 23);
    ctx.quadraticCurveTo(4.2, 13.2, 8, 11.2);
    ctx.quadraticCurveTo(18, 8.8, 27, 8.4);
    ctx.bezierCurveTo(37, 2.2, 48, 0.8, 60, 2.4);
    ctx.bezierCurveTo(67, 4.4, 71.5, 8.4, 76, 10.6);
    ctx.bezierCurveTo(86, 11.2, 95, 11.8, 99, 13.6);
    ctx.quadraticCurveTo(100.5, 18.2, 99.5, 22.8);
    ctx.closePath();
    ctx.fill();

    // Bright chrome window & rocker trim + muscular power line
    ctx.fillStyle = "#e2e8f0";
    ctx.fillRect(28, 9.8, 42, 1.1);
    ctx.fillRect(10, 21.2, 84, 1.2);
    ctx.strokeStyle = "rgba(255,255,255,0.22)";
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.moveTo(10, 12.2);
    ctx.bezierCurveTo(28, 10.4, 58, 11.2, 95, 14.2);
    ctx.stroke();
    // Bold Bentley matrix grille
    ctx.fillStyle = "#09090b";
    ctx.fillRect(96, 14, 4, 7);

    ctx.fillStyle = glassFill;
    ctx.beginPath();
    ctx.moveTo(28, 9.5);
    ctx.quadraticCurveTo(44, 2.2, 60, 3.5);
    ctx.lineTo(72, 10.5);
    ctx.closePath();
    ctx.fill();

    // Oval jeweled LED headlamp & taillight
    ctx.fillStyle = "#fef08a";
    ctx.fillRect(91, 13.5, 6, 3);
    ctx.fillStyle = "#dc2626";
    ctx.fillRect(5, 13, 5, 2.8);

    wheelRear = { x: 22, y: 24, r: 9.2, rim: "#e4e4e7", caliper: "#eab308", spokes: 10, chunky: false };
    wheelFront = { x: 82, y: 24, r: 9.2, rim: "#e4e4e7", caliper: "#eab308", spokes: 10, chunky: false };
    exhaustX = 2;
    exhaustY = 21;
    tailX = 6;
    tailY = 14;
  } else if (carId === "mercedes_sls") {
    // Mercedes-AMG SLS Gullwing: iconic super-long hood & rear-set cabin
    ctx.fillStyle = bodyFill;
    ctx.beginPath();
    ctx.moveTo(6, 23);
    ctx.quadraticCurveTo(4.5, 14, 9, 11);
    ctx.quadraticCurveTo(18, 9.2, 27, 8.8);
    ctx.bezierCurveTo(33, 2, 46, 1.2, 55, 3);
    ctx.quadraticCurveTo(60, 5.8, 63, 9.8);
    ctx.quadraticCurveTo(85, 10, 97.5, 13);
    ctx.quadraticCurveTo(100.5, 17.5, 98.5, 23);
    ctx.closePath();
    ctx.fill();

    // Iconic SLS twin-fin side fender vent
    ctx.fillStyle = "#18181b";
    ctx.fillRect(63, 12, 7, 4.5);
    ctx.fillStyle = "#cbd5e1";
    ctx.fillRect(63, 13.3, 6.5, 0.8);
    ctx.fillRect(63, 15, 6.5, 0.8);
    // Low rear lip spoiler & splitter
    ctx.fillStyle = "#09090b";
    ctx.fillRect(5, 21.5, 94, 2);

    ctx.fillStyle = glassFill;
    ctx.beginPath();
    ctx.moveTo(27, 9.5);
    ctx.quadraticCurveTo(39, 2.8, 52, 3.8);
    ctx.lineTo(59, 10);
    ctx.closePath();
    ctx.fill();

    // Wide bi-xenon SLS headlight & slim tail
    ctx.fillStyle = "#e0f2fe";
    ctx.fillRect(91, 13.5, 7, 3.2);
    ctx.fillStyle = "#ef4444";
    ctx.fillRect(5, 13.5, 5, 2.5);

    wheelRear = { x: 22, y: 24, r: 9.2, rim: "#e4e4e7", caliper: "#dc2626", spokes: 10, chunky: false };
    wheelFront = { x: 83, y: 24, r: 8.8, rim: "#e4e4e7", caliper: "#dc2626", spokes: 10, chunky: false };
    exhaustX = 3;
    exhaustY = 21;
    tailX = 6;
    tailY = 14;
  } else if (carId === "challenger_1970") {
    // 1970 Dodge Challenger R/T: iconic muscular Coke-bottle hips & contrasting vinyl roof
    ctx.fillStyle = bodyFill;
    ctx.beginPath();
    ctx.moveTo(5, 23);
    ctx.quadraticCurveTo(4.5, 13.5, 8.5, 10.5);
    ctx.quadraticCurveTo(18, 9, 25, 8.8);
    ctx.quadraticCurveTo(31, 2, 39, 1.5);
    ctx.lineTo(58, 1.5);
    ctx.quadraticCurveTo(64, 2.2, 69, 9.2);
    ctx.quadraticCurveTo(88, 9.8, 97.5, 12.2);
    ctx.quadraticCurveTo(99.5, 17, 97.5, 23);
    ctx.closePath();
    ctx.fill();

    // Contrasting vinyl roof cap (Tor Red comes with crisp white roof!)
    ctx.fillStyle = accentColor;
    ctx.beginPath();
    ctx.moveTo(24.5, 9.5);
    ctx.quadraticCurveTo(31, 1.8, 39, 1.2);
    ctx.lineTo(58, 1.2);
    ctx.quadraticCurveTo(64, 1.9, 68.5, 8.8);
    ctx.lineTo(66, 8.8);
    ctx.quadraticCurveTo(61.5, 3.2, 57, 2.8);
    ctx.lineTo(40, 2.8);
    ctx.quadraticCurveTo(33, 3.2, 28, 9.5);
    ctx.closePath();
    ctx.fill();

    // R/T hood bulge / shaker scoop
    ctx.fillStyle = "#18181b";
    ctx.fillRect(74, 7.8, 11, 2.2);
    // Chrome bumpers & lower trim
    ctx.fillStyle = "#e5e7eb";
    ctx.fillRect(2, 19, 5, 3);
    ctx.fillRect(95, 18.5, 5, 3);
    ctx.fillRect(10, 20.8, 82, 1.2);

    ctx.fillStyle = glassFill;
    ctx.beginPath();
    ctx.moveTo(29, 9.5);
    ctx.quadraticCurveTo(34, 3.5, 40, 3.2);
    ctx.lineTo(57, 3.2);
    ctx.quadraticCurveTo(62, 3.6, 65.5, 9.5);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#111827";
    ctx.fillRect(46, 3.2, 2, 6.3);

    // Classic quad grille lights & full-width taillight bar
    ctx.fillStyle = "#fef08a";
    ctx.fillRect(93, 12.8, 4.5, 3.2);
    ctx.fillStyle = "#dc2626";
    ctx.fillRect(5, 12, 4, 4);

    wheelRear = { x: 22, y: 24, r: 9.0, rim: "#d4d4d8", caliper: "#52525b", spokes: 5, chunky: true };
    wheelFront = { x: 81, y: 24, r: 8.3, rim: "#d4d4d8", caliper: "#52525b", spokes: 5, chunky: false };
    exhaustX = 2;
    exhaustY = 22;
    tailX = 5;
    tailY = 14;
  } else if (carId === "challenger_2018") {
    // 2018 Dodge Challenger SRT Hellcat: widebody muscle coupe with smooth roofline & ducktail
    ctx.fillStyle = "#111827";
    ctx.fillRect(5, 8.8, 8, 2);

    ctx.fillStyle = bodyFill;
    ctx.beginPath();
    ctx.moveTo(5, 23);
    ctx.quadraticCurveTo(4.5, 13, 9, 10.2);
    ctx.quadraticCurveTo(19, 8.8, 26, 8.5);
    ctx.quadraticCurveTo(33, 1.8, 41, 1.4);
    ctx.lineTo(58, 1.4);
    ctx.quadraticCurveTo(65, 2, 71, 9.2);
    ctx.quadraticCurveTo(89, 9.8, 97.5, 12.5);
    ctx.quadraticCurveTo(100.5, 17, 98.5, 23);
    ctx.closePath();
    ctx.fill();

    // Hood intake scoop & black lower widebody splitter/skirt
    ctx.fillStyle = "#09090b";
    ctx.fillRect(74, 8.5, 10, 2);
    ctx.fillRect(6, 21, 93, 2.5);
    ctx.fillStyle = accentColor;
    ctx.fillRect(28, 19.5, 44, 1.2);

    ctx.fillStyle = glassFill;
    ctx.beginPath();
    ctx.moveTo(29, 9.5);
    ctx.quadraticCurveTo(35, 3, 41, 2.8);
    ctx.lineTo(57, 2.8);
    ctx.quadraticCurveTo(63, 3.2, 68, 9.5);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#111827";
    ctx.fillRect(46, 2.8, 2.5, 6.8);

    // Signature halo LED headlights & LED racetrack taillight
    ctx.fillStyle = "#fef08a";
    ctx.fillRect(92, 13.2, 6, 2.8);
    ctx.fillStyle = "#ef4444";
    ctx.fillRect(5, 12.2, 5.5, 2.8);

    wheelRear = { x: 22, y: 24, r: 9.2, rim: "#27272a", caliper: "#dc2626", spokes: 10, chunky: true };
    wheelFront = { x: 81, y: 24, r: 8.8, rim: "#27272a", caliper: "#dc2626", spokes: 10, chunky: false };
    exhaustX = 3;
    exhaustY = 22;
    tailX = 6;
    tailY = 14;
  } else if (carId === "cortina_mk1") {
    // 1964 Ford Cortina Mk1: classic British three-box saloon with chrome bumpers
    ctx.fillStyle = bodyFill;
    ctx.beginPath();
    ctx.moveTo(6, 22.5);
    ctx.lineTo(6.5, 11.5);
    ctx.lineTo(25, 10.5);
    ctx.quadraticCurveTo(28, 1.5, 34, 1);
    ctx.lineTo(59, 1);
    ctx.quadraticCurveTo(64, 1.5, 68, 10.2);
    ctx.lineTo(95, 11.5);
    ctx.quadraticCurveTo(98, 15, 97, 22.5);
    ctx.closePath();
    ctx.fill();

    // Side chrome trim strip & chrome bumpers
    ctx.fillStyle = accentColor;
    ctx.fillRect(8, 14.2, 86, 1.4);
    ctx.fillStyle = "#e2e8f0";
    ctx.fillRect(2, 18.8, 7, 3);
    ctx.fillRect(93, 18.8, 7, 3);

    // Classic upright greenhouse
    ctx.fillStyle = glassFill;
    ctx.beginPath();
    ctx.moveTo(28, 10);
    ctx.lineTo(32, 2.5);
    ctx.lineTo(58, 2.5);
    ctx.lineTo(64, 10);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#cbd5e1";
    ctx.fillRect(45, 2.5, 2, 7.5);

    ctx.fillStyle = "#fef08a";
    ctx.fillRect(93.5, 13, 3.8, 3.8);
    ctx.fillStyle = "#dc2626";
    ctx.beginPath();
    ctx.arc(8, 14, 2.6, 0, Math.PI * 2);
    ctx.fill();

    wheelRear = { x: 22, y: 24, r: 7.8, rim: "#e4e4e7", caliper: "#52525b", spokes: 5, chunky: false };
    wheelFront = { x: 78, y: 24, r: 7.8, rim: "#e4e4e7", caliper: "#52525b", spokes: 5, chunky: false };
    exhaustX = 4;
    exhaustY = 22;
    tailX = 6;
    tailY = 14;
  } else if (carId === "cortina_mk3_gxl") {
    // 1971 Ford Cortina Mk3 GXL: iconic Coke-bottle hip curve & black vinyl roof
    ctx.fillStyle = bodyFill;
    ctx.beginPath();
    ctx.moveTo(5, 22.8);
    ctx.quadraticCurveTo(4.5, 13, 8, 11);
    ctx.quadraticCurveTo(21, 9.2, 28, 10.2);
    ctx.quadraticCurveTo(33, 1.8, 40, 1.5);
    ctx.lineTo(59, 1.5);
    ctx.quadraticCurveTo(64, 2, 69, 9.8);
    ctx.quadraticCurveTo(88, 10.2, 97, 12.2);
    ctx.quadraticCurveTo(99.5, 16.5, 98.5, 22.8);
    ctx.closePath();
    ctx.fill();

    // Vinyl roof & GXL side trim
    ctx.fillStyle = accentColor;
    ctx.fillRect(36, 1, 25, 2.2);
    ctx.fillStyle = "#e5e7eb";
    ctx.fillRect(8, 15.2, 86, 1.3);
    ctx.fillRect(2, 19.2, 7, 3);
    ctx.fillRect(94, 19.2, 7, 3);

    ctx.fillStyle = glassFill;
    ctx.beginPath();
    ctx.moveTo(31, 9.8);
    ctx.lineTo(36, 3);
    ctx.lineTo(58, 3);
    ctx.lineTo(65, 9.8);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#18181b";
    ctx.fillRect(46, 3, 2, 6.8);

    ctx.fillStyle = "#fef08a";
    ctx.fillRect(94, 13.2, 4.2, 3.2);
    ctx.fillStyle = "#dc2626";
    ctx.fillRect(5.5, 12.5, 4, 3.6);

    wheelRear = { x: 22, y: 24, r: 8.2, rim: "#d4d4d8", caliper: "#52525b", spokes: 6, chunky: false };
    wheelFront = { x: 80, y: 24, r: 8.2, rim: "#d4d4d8", caliper: "#52525b", spokes: 6, chunky: false };
    exhaustX = 3;
    exhaustY = 22;
    tailX = 5;
    tailY = 14;
  } else if (carId === "bmw_m2_2026") {
    // 2026 BMW M2 (G87): taut widebody coupe with Hofmeister kink & subtle lip
    ctx.fillStyle = "#111827";
    ctx.fillRect(6, 9.4, 8, 1.8);

    ctx.fillStyle = bodyFill;
    ctx.beginPath();
    ctx.moveTo(6, 23);
    ctx.quadraticCurveTo(5, 13.2, 9.5, 10.6);
    ctx.quadraticCurveTo(19, 9.4, 27, 9);
    ctx.quadraticCurveTo(35, 1.6, 44, 1.4);
    ctx.lineTo(57, 1.4);
    ctx.quadraticCurveTo(64, 2, 70, 9.6);
    ctx.quadraticCurveTo(89, 10.4, 97, 13.2);
    ctx.quadraticCurveTo(100, 17.5, 98.5, 23);
    ctx.closePath();
    ctx.fill();

    // Black carbon roof strip, side skirt & splitter
    ctx.fillStyle = "#0f172a";
    ctx.fillRect(39, 1, 21, 1.8);
    ctx.fillRect(7, 21.2, 92, 2.2);
    ctx.fillStyle = accentColor;
    ctx.fillRect(32, 19.6, 36, 1.2);

    ctx.fillStyle = glassFill;
    ctx.beginPath();
    ctx.moveTo(31, 9.5);
    ctx.quadraticCurveTo(38, 2.8, 44, 2.6);
    ctx.lineTo(57, 2.6);
    ctx.quadraticCurveTo(62, 3, 67, 9.5);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#111827";
    ctx.fillRect(47, 2.6, 2.4, 7);

    ctx.fillStyle = "#e0f2fe";
    ctx.fillRect(90, 13.6, 7.2, 2.4);
    ctx.fillStyle = "#ef4444";
    ctx.fillRect(6, 12.2, 5.8, 2.8);

    wheelRear = { x: 22, y: 24, r: 8.8, rim: "#18181b", caliper: "#dc2626", spokes: 10, chunky: false };
    wheelFront = { x: 80, y: 24, r: 8.6, rim: "#18181b", caliper: "#dc2626", spokes: 10, chunky: false };
    exhaustX = 4;
    exhaustY = 22;
    tailX = 6;
    tailY = 13.5;
  } else if (carId === "aston_db11") {
    // 2017 Aston Martin DB11: sweeping long-clamshell V12 grand tourer with floating C-pillar strake & Sunburst Orange (Brown) finish
    ctx.fillStyle = bodyFill;
    ctx.beginPath();
    ctx.moveTo(5.5, 23);
    ctx.quadraticCurveTo(4.8, 13.8, 9.5, 11.0);
    ctx.quadraticCurveTo(21, 9.4, 28, 9.0);
    ctx.bezierCurveTo(36, 2.4, 48, 1.2, 58, 3.6);
    ctx.quadraticCurveTo(64.5, 6.2, 69, 9.8);
    ctx.bezierCurveTo(83, 10.6, 94.5, 12.8, 99.5, 17.5);
    ctx.quadraticCurveTo(100.8, 20.8, 98.5, 23);
    ctx.closePath();
    ctx.fill();

    // Signature Aston floating dark roof strake & clamshell bonnet line + fender gill strake
    ctx.fillStyle = accentColor;
    ctx.fillRect(27, 9.2, 7.5, 1.5);
    ctx.fillRect(68, 13.5, 6.5, 1.4);
    ctx.fillRect(7, 21.3, 91.5, 2.0);
    ctx.fillStyle = "#18181b";
    ctx.fillRect(94.5, 18.2, 4.8, 2.8);

    // Sculpted side crease
    ctx.strokeStyle = "rgba(255,255,255,0.22)";
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.moveTo(14, 13.2);
    ctx.bezierCurveTo(34, 12.2, 58, 12.5, 86, 15.2);
    ctx.stroke();

    ctx.fillStyle = glassFill;
    ctx.beginPath();
    ctx.moveTo(31, 9.4);
    ctx.bezierCurveTo(39, 3.2, 48, 2.4, 57, 4.2);
    ctx.quadraticCurveTo(63, 6.4, 66.5, 9.8);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#111827";
    ctx.fillRect(46.5, 3, 2.2, 6.8);

    // Sleek Aston LED headlamp & boomerang LED tail blade
    ctx.fillStyle = "#e0f2fe";
    ctx.beginPath();
    ctx.moveTo(88, 13.8);
    ctx.lineTo(96, 15.4);
    ctx.lineTo(94.5, 16.6);
    ctx.lineTo(87.5, 15.0);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#ef4444";
    ctx.fillRect(5.5, 12.8, 5.2, 2.2);

    wheelRear = { x: 22, y: 24, r: 9.0, rim: "#d4d4d8", caliper: "#f59e0b", spokes: 10, chunky: false };
    wheelFront = { x: 81, y: 24, r: 8.8, rim: "#d4d4d8", caliper: "#f59e0b", spokes: 10, chunky: false };
    exhaustX = 3;
    exhaustY = 22;
    tailX = 6;
    tailY = 14;
  } else if (carId === "corvette_zr1_2008") {
    // 2008 Corvette ZR1 (C6): sleek long-hood supercharged fastback
    ctx.fillStyle = bodyFill;
    ctx.beginPath();
    ctx.moveTo(5, 22.8);
    ctx.quadraticCurveTo(4.5, 13.5, 9, 11.2);
    ctx.quadraticCurveTo(20, 9.4, 29, 9);
    ctx.bezierCurveTo(36, 2.4, 49, 1.4, 58, 4.2);
    ctx.quadraticCurveTo(64, 6.8, 68, 10.2);
    ctx.quadraticCurveTo(88, 11.6, 98.5, 16.5);
    ctx.quadraticCurveTo(100.5, 20, 98.5, 22.8);
    ctx.closePath();
    ctx.fill();

    // Clear supercharger window bulge on hood + fender gill + carbon splitter
    ctx.fillStyle = "#cbd5e1";
    ctx.fillRect(73, 10.8, 10, 1.8);
    ctx.fillStyle = "#09090b";
    ctx.fillRect(64, 14.5, 5, 3.2);
    ctx.fillRect(6, 21.2, 93, 2.2);
    ctx.fillRect(6, 9.8, 6, 1.6);

    ctx.fillStyle = glassFill;
    ctx.beginPath();
    ctx.moveTo(31, 9.6);
    ctx.quadraticCurveTo(43, 2.6, 56, 4.6);
    ctx.quadraticCurveTo(62, 7.2, 65, 10.2);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = "#e0f2fe";
    ctx.fillRect(90, 15.2, 6.5, 2.2);
    ctx.fillStyle = "#dc2626";
    ctx.fillRect(5.5, 13.2, 3.2, 2.4);
    ctx.fillRect(9.2, 13.2, 3.2, 2.4);

    wheelRear = { x: 22, y: 24, r: 9.0, rim: "#e4e4e7", caliper: "#2563eb", spokes: 10, chunky: true };
    wheelFront = { x: 80, y: 24, r: 8.6, rim: "#e4e4e7", caliper: "#2563eb", spokes: 10, chunky: false };
    exhaustX = 3;
    exhaustY = 22;
    tailX = 6;
    tailY = 14;
  } else if (carId === "audi_r8") {
    // Audi R8 V10 Plus: smooth arched mid-engine supercar with iconic contrasting sideblade
    ctx.fillStyle = "#18181b";
    ctx.fillRect(10, 4.0, 2.2, 6.8);
    ctx.beginPath();
    ctx.roundRect(4, 3.5, 13, 2.0, 1);
    ctx.fill();

    ctx.fillStyle = bodyFill;
    ctx.beginPath();
    ctx.moveTo(5, 23);
    ctx.quadraticCurveTo(4.5, 13.5, 9.5, 11);
    ctx.bezierCurveTo(18, 9.2, 25, 8.8, 31, 8.2);
    ctx.bezierCurveTo(39, 2.0, 52, 1.0, 62.5, 4.4);
    ctx.bezierCurveTo(68.5, 6.8, 72.5, 9.6, 76, 10.6);
    ctx.bezierCurveTo(86, 11.8, 95, 14.0, 99.5, 17.6);
    ctx.quadraticCurveTo(101, 20.8, 99, 23);
    ctx.closePath();
    ctx.fill();

    // Signature contrasting carbon sideblade intake
    ctx.fillStyle = accentColor;
    ctx.beginPath();
    ctx.moveTo(31.5, 9.2);
    ctx.quadraticCurveTo(36, 9.2, 39.5, 9.6);
    ctx.quadraticCurveTo(38.2, 15.2, 35.0, 20.8);
    ctx.lineTo(27.5, 20.8);
    ctx.quadraticCurveTo(29.8, 14.8, 31.5, 9.2);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = "#09090b";
    ctx.fillRect(5.5, 21.2, 94.5, 2.2);

    ctx.fillStyle = "#090c12";
    ctx.beginPath();
    ctx.moveTo(35.5, 9.8);
    ctx.bezierCurveTo(42, 3.8, 50, 2.0, 59.5, 3.8);
    ctx.bezierCurveTo(65, 5.8, 69, 8.2, 72, 10.4);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = glassFill;
    ctx.beginPath();
    ctx.moveTo(38.5, 9.4);
    ctx.bezierCurveTo(44, 4.2, 51, 2.8, 59, 4.4);
    ctx.bezierCurveTo(63.8, 6.0, 67, 8.2, 69.5, 10.0);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = "#e0f2fe";
    ctx.beginPath();
    ctx.moveTo(89, 14.0);
    ctx.quadraticCurveTo(94, 15.0, 98, 16.8);
    ctx.lineTo(96.8, 18.0);
    ctx.quadraticCurveTo(93, 16.4, 88.5, 15.4);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#ef4444";
    ctx.fillRect(5.5, 12.8, 5.2, 2.2);

    wheelRear = { x: 22, y: 24, r: 9.0, rim: "#27272a", caliper: "#dc2626", spokes: 10, chunky: true };
    wheelFront = { x: 80, y: 24, r: 8.6, rim: "#27272a", caliper: "#dc2626", spokes: 10, chunky: false };
    exhaustX = 3;
    exhaustY = 22;
    tailX = 6;
    tailY = 14;
  } else if (carId === "hennessey_exorcist") {
    // Hennessey Exorcist (Camaro ZL1): low fierce widebody muscle with tall rear wing & splitter
    ctx.fillStyle = "#111827";
    ctx.fillRect(8, 3.8, 2.2, 7.2);
    ctx.fillRect(2.5, 3.4, 14, 2);

    ctx.fillStyle = bodyFill;
    ctx.beginPath();
    ctx.moveTo(5, 23);
    ctx.quadraticCurveTo(4.5, 13.5, 9, 10.6);
    ctx.quadraticCurveTo(20, 9.2, 28, 8.8);
    ctx.quadraticCurveTo(36, 2, 44, 1.8);
    ctx.lineTo(57, 1.8);
    ctx.quadraticCurveTo(64, 2.4, 70, 9.6);
    ctx.quadraticCurveTo(89, 10.6, 97.5, 13.8);
    ctx.quadraticCurveTo(100, 18, 98.5, 23);
    ctx.closePath();
    ctx.fill();

    // Carbon hood extractor, aggressive lower splitter & rocker stripe
    ctx.fillStyle = "#09090b";
    ctx.fillRect(72, 9.4, 12, 2);
    ctx.fillRect(6, 21.2, 94, 2.4);
    ctx.fillStyle = accentColor;
    ctx.fillRect(28, 19.2, 46, 1.6);

    ctx.fillStyle = glassFill;
    ctx.beginPath();
    ctx.moveTo(32, 9.4);
    ctx.quadraticCurveTo(38, 3, 44, 2.8);
    ctx.lineTo(56, 2.8);
    ctx.quadraticCurveTo(62, 3.4, 67, 9.6);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#111827";
    ctx.fillRect(46, 2.8, 2.4, 6.8);

    ctx.fillStyle = "#e0f2fe";
    ctx.fillRect(91, 14, 6.5, 2.2);
    ctx.fillStyle = "#ef4444";
    ctx.fillRect(5.5, 12.2, 5.5, 2.4);

    wheelRear = { x: 22, y: 24, r: 9.2, rim: "#18181b", caliper: "#ef4444", spokes: 10, chunky: true };
    wheelFront = { x: 80, y: 24, r: 8.8, rim: "#18181b", caliper: "#ef4444", spokes: 10, chunky: false };
    exhaustX = 3;
    exhaustY = 22;
    tailX = 6;
    tailY = 13.5;
  } else if (carId === "mustang_code_red") {
    // Shelby Mustang Code Red: twin-turbo widebody S550 GT500 fastback drag monster
    ctx.fillStyle = "#111827";
    ctx.fillRect(9, 4.2, 2.4, 6.8);
    ctx.fillRect(3, 3.8, 14, 2);

    ctx.fillStyle = bodyFill;
    ctx.beginPath();
    ctx.moveTo(5, 23);
    ctx.quadraticCurveTo(4.5, 13.2, 9.5, 10.6);
    ctx.quadraticCurveTo(21, 8.8, 29, 8.5);
    ctx.bezierCurveTo(37, 1.8, 50, 1.2, 58, 3.4);
    ctx.quadraticCurveTo(64, 5.6, 69, 9.6);
    ctx.quadraticCurveTo(89, 10.6, 98, 13.8);
    ctx.quadraticCurveTo(100.5, 18, 98.5, 23);
    ctx.closePath();
    ctx.fill();

    // Twin-turbo carbon hood bulge, side aero stripe & chin splitter
    ctx.fillStyle = "#09090b";
    ctx.fillRect(70, 9.2, 16, 2.2);
    ctx.fillRect(6, 21.2, 95, 2.4);
    ctx.fillStyle = accentColor;
    ctx.fillRect(14, 17.5, 76, 1.8);

    ctx.fillStyle = glassFill;
    ctx.beginPath();
    ctx.moveTo(31, 9.4);
    ctx.quadraticCurveTo(42, 2.6, 56, 3.6);
    ctx.quadraticCurveTo(62, 5.8, 66, 9.6);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#111827";
    ctx.fillRect(46, 3, 2.4, 6.6);

    ctx.fillStyle = "#e0f2fe";
    ctx.fillRect(91, 14, 6.8, 2.2);
    // Signature tri-bar Mustang taillights
    ctx.fillStyle = "#ef4444";
    ctx.fillRect(5.2, 12.2, 1.6, 3.2);
    ctx.fillRect(7.4, 12.2, 1.6, 3.2);
    ctx.fillRect(9.6, 12.2, 1.6, 3.2);

    wheelRear = { x: 22, y: 24, r: 9.2, rim: "#18181b", caliper: "#ef4444", spokes: 10, chunky: true };
    wheelFront = { x: 80, y: 24, r: 8.8, rim: "#18181b", caliper: "#ef4444", spokes: 10, chunky: false };
    exhaustX = 3;
    exhaustY = 22;
    tailX = 6;
    tailY = 13.5;
  } else {
    ctx.fillStyle = "#18181b";
    ctx.fillRect(10, 2, 2.5, 9);
    ctx.fillStyle = bodyColor;
    ctx.beginPath();
    ctx.moveTo(0, 1.5);
    ctx.lineTo(20, 3);
    ctx.lineTo(18, 5.5);
    ctx.lineTo(2, 4);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = bodyFill;
    ctx.beginPath();
    ctx.moveTo(6, 23);
    ctx.quadraticCurveTo(5, 13, 10, 11);
    ctx.quadraticCurveTo(22, 9, 31, 8.5);
    ctx.bezierCurveTo(39, 1.8, 52, 0.8, 62, 4.2);
    ctx.quadraticCurveTo(68, 6.8, 72, 9.8);
    ctx.quadraticCurveTo(91, 12.2, 99.5, 17.8);
    ctx.quadraticCurveTo(101.5, 21, 99.5, 23);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = glassFill;
    ctx.beginPath();
    ctx.moveTo(35, 9.5);
    ctx.quadraticCurveTo(46, 2.2, 58, 3.8);
    ctx.quadraticCurveTo(65, 6.5, 69, 10.2);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = "#09090b";
    ctx.fillRect(6, 21.2, 95, 2.5);
    ctx.fillStyle = accentColor;
    ctx.fillRect(28, 19.5, 42, 1.8);
    ctx.fillStyle = "#e0f2fe";
    ctx.fillRect(91, 15, 8, 2.2);
    ctx.fillStyle = "#ff2a55";
    ctx.fillRect(5, 13, 4.5, 2.5);

    wheelRear = { x: 22, y: 24, r: 9.0, rim: "#18181b", caliper: accentColor, spokes: 8, chunky: false };
    wheelFront = { x: 82, y: 24, r: 8.6, rim: "#18181b", caliper: accentColor, spokes: 8, chunky: false };
    exhaustX = 2;
    exhaustY = 21;
    tailX = 6;
    tailY = 14;
  }

  // Apply crisp pixel-car-vibe livery overlay
  if (opts.livery && opts.livery !== "none") {
    drawCarLivery(ctx, opts.livery, carId, bodyColor, accentColor);
  }

  // Subtle refined rocker shadow crease, crisp specular lip & clean door seams
  ctx.fillStyle = "rgba(0,0,0,0.26)";
  ctx.fillRect(30, 20.4, 42, 1.2);
  ctx.fillStyle = "rgba(255,255,255,0.14)";
  ctx.fillRect(30, 19.6, 42, 0.7);
  ctx.fillStyle = "rgba(0,0,0,0.24)";
  ctx.fillRect(40, 11.2, 0.8, 9.2);
  ctx.fillRect(63, 11.2, 0.8, 9.2);
  ctx.fillStyle = "rgba(11,15,23,0.75)";
  ctx.fillRect(42.5, 12.8, 3.6, 1.1);
  // Subtle rounded aero mirror
  ctx.fillStyle = shadeColor(bodyColor, -0.18);
  ctx.beginPath();
  ctx.roundRect(61.5, 9.6, 4.2, 2.2, 1);
  ctx.fill();

  // High-speed red taillight trail streak
  if (spd > 0.28) {
    const tGrad = ctx.createLinearGradient(tailX, tailY, tailX - 28 * spd, tailY);
    tGrad.addColorStop(0, "rgba(239, 68, 68, 0.72)");
    tGrad.addColorStop(1, "rgba(239, 68, 68, 0)");
    ctx.strokeStyle = tGrad;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(tailX, tailY);
    ctx.lineTo(tailX - 28 * spd, tailY);
    ctx.stroke();
  }

  // Heat-blued titanium exhaust tip
  ctx.fillStyle = "#cbd5e1";
  ctx.fillRect(exhaustX - 1.5, exhaustY - 0.9, 4.0, 2.2);
  ctx.fillStyle = "#38bdf8";
  ctx.fillRect(exhaustX - 1.5, exhaustY - 0.9, 1.2, 2.2);
  ctx.fillStyle = "#0f172a";
  ctx.fillRect(exhaustX - 1.2, exhaustY - 0.3, 1.4, 1.1);

  // Optional Front Bumper & Rear Bumper cosmetic mods
  const fBump = opts.frontBumper || "stock";
  if (fBump !== "stock") {
    ctx.fillStyle = "#111318";
    if (fBump === "lip") {
      ctx.fillRect(92, 22.8, 10.2, 2.2);
      ctx.fillStyle = "#3f3f46";
      ctx.fillRect(93, 22.8, 8.8, 0.8);
    } else if (fBump === "splitter" || fBump === "canards") {
      ctx.fillRect(91, 22.8, 13.8, 2.1);
      ctx.fillStyle = "#52525b";
      ctx.fillRect(92, 22.6, 12.6, 0.7);
      // Carbon splitter support rods
      ctx.fillStyle = "#d4d4d8";
      ctx.fillRect(98.5, 19.6, 0.8, 3.4);
      ctx.fillRect(101.2, 20.1, 0.8, 2.9);
      if (fBump === "canards") {
        ctx.fillStyle = "#18181b";
        ctx.beginPath();
        ctx.moveTo(93.5, 17.6);
        ctx.lineTo(100.5, 19.2);
        ctx.lineTo(99.8, 20.4);
        ctx.lineTo(93.0, 18.8);
        ctx.closePath();
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(94.5, 20.2);
        ctx.lineTo(101.0, 21.4);
        ctx.lineTo(100.4, 22.4);
        ctx.lineTo(94.0, 21.2);
        ctx.closePath();
        ctx.fill();
      }
    }
  }

  const rBump = opts.rearBumper || "stock";
  if (rBump !== "stock") {
    ctx.fillStyle = "#0f1116";
    ctx.fillRect(1.5, 21.8, 10.5, 3.0);
    ctx.fillStyle = "#27272a";
    ctx.fillRect(1.5, 22.0, 1.1, 3.4);
    ctx.fillRect(3.9, 22.2, 1.0, 3.2);
    ctx.fillRect(6.3, 22.2, 1.0, 3.2);
    if (rBump === "track") {
      ctx.fillRect(-1.2, 23.0, 4.5, 1.8);
      ctx.fillStyle = "#ef4444";
      ctx.fillRect(-1.6, 20.2, 2.4, 1.5);
    } else if (rBump === "chute") {
      ctx.fillStyle = "#18181b";
      ctx.fillRect(-3.8, 17.2, 6.2, 5.2);
      ctx.fillStyle = "#ef4444";
      ctx.fillRect(-4.2, 18.4, 1.2, 2.8);
      ctx.fillStyle = "#71717a";
      ctx.fillRect(-3.4, 17.5, 5.2, 0.8);
    }
  }

  // Bonnet Supercharger Blower (front-engine eligible cars or LS-SC V8 swap)
  const blower = opts.blower || "none";
  if (blower !== "none" && (BLOWER_ELIGIBLE_CARS.has(carId) || opts.engineSwap === "ls3_v8")) {
    const bx = carId === "discovery" ? 74 : carId === "mercedes_sls" ? 71 : 73;
    const by = carId === "discovery" ? 9.5 : 10.4;
    if (blower === "blower") {
      // Polished chrome supercharger case rising through bonnet
      ctx.fillStyle = "#27272a";
      ctx.fillRect(bx - 1, by - 1.5, 12, 2.2);
      ctx.fillStyle = "#d4d4d8";
      ctx.fillRect(bx, by - 5.2, 10, 4.2);
      ctx.fillStyle = "#f8fafc";
      ctx.fillRect(bx + 1, by - 4.8, 8, 1.2);
      // Cooling fins / belt pulley hint
      ctx.fillStyle = "#52525b";
      ctx.fillRect(bx + 1.5, by - 3.2, 1.2, 2.0);
      ctx.fillRect(bx + 4.0, by - 3.2, 1.2, 2.0);
      ctx.fillRect(bx + 6.5, by - 3.2, 1.2, 2.0);
      // Forward scoop mouth with triple red butterfly valves
      ctx.fillStyle = "#18181b";
      ctx.fillRect(bx + 8.6, by - 6.8, 3.8, 3.0);
      ctx.fillStyle = "#cbd5e1";
      ctx.fillRect(bx - 0.5, by - 7.1, 12.6, 1.2);
      ctx.fillStyle = "#dc2626";
      ctx.fillRect(bx + 10.6, by - 6.1, 1.6, 1.8);
    } else if (blower === "drag_scoop") {
      // Tall matte black drag bugcatcher scoop
      ctx.fillStyle = "#090a0e";
      ctx.beginPath();
      ctx.moveTo(bx - 1.5, by);
      ctx.lineTo(bx + 1.0, by - 7.2);
      ctx.lineTo(bx + 13.0, by - 7.8);
      ctx.lineTo(bx + 12.2, by - 3.8);
      ctx.lineTo(bx + 10.5, by);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "#3f3f46";
      ctx.fillRect(bx + 1.0, by - 7.2, 11.4, 0.9);
      ctx.fillStyle = "#ef4444";
      ctx.fillRect(bx + 11.4, by - 6.8, 1.6, 2.4);
    }
  }

  const customStyle = opts.wheelStyle || "stock";
  const customTire = opts.tireStyle || "street";
  const customRimRear = opts.wheelColor || wheelRear.rim;
  const customRimFront = opts.wheelColor || wheelFront.rim;
  const rearChunky = customStyle === "beadlock" || customTire === "drag_slick" ? true : wheelRear.chunky;
  drawRealisticWheel(ctx, wheelRear.x, wheelRear.y, wheelRear.r, customRimRear, wheelRear.caliper, wheelRear.spokes, wheelSpin, rearChunky, customStyle, customTire);
  drawRealisticWheel(ctx, wheelFront.x, wheelFront.y, wheelFront.r, customRimFront, wheelFront.caliper, wheelFront.spokes, wheelSpin, wheelFront.chunky, customStyle, customTire);

  // Restore & crunch the 2x supersampled sprite, then blit crisply pixelated!
  if (spriteBuf) {
    ctx.restore();
    crunchPixelSprite(ctx);
    mainCtx.imageSmoothingEnabled = false;
    mainCtx.drawImage(spriteBuf.canvas, -SPRITE_OX, -SPRITE_OY, SPRITE_W, SPRITE_H);
  }

  // Pixelated exhaust backfire / supersonic NOS flame on mainCtx
  if (opts.backfire) {
    mainCtx.fillStyle = "#f97316";
    mainCtx.fillRect(exhaustX - 15, exhaustY - 3, 12, 6);
    mainCtx.fillStyle = "#fef08a";
    mainCtx.fillRect(exhaustX - 11, exhaustY - 2, 8, 4);
    mainCtx.fillStyle = "#ffffff";
    mainCtx.fillRect(exhaustX - 6, exhaustY - 1, 4, 2);
  }
  if (opts.hasNos) {
    mainCtx.fillStyle = "#6366f1";
    mainCtx.fillRect(exhaustX - 34, exhaustY - 2, 16, 4);
    mainCtx.fillStyle = "#38bdf8";
    mainCtx.fillRect(exhaustX - 22, exhaustY - 3, 18, 6);
    mainCtx.fillStyle = "#ffffff";
    mainCtx.fillRect(exhaustX - 10, exhaustY - 2, 9, 4);
  }

  mainCtx.restore();
  mainCtx.restore();
}

export interface StripRenderOpts {
  W: number;
  H: number;
  playerDist: number;
  playerSpeedMs: number;
  oppDist: number;
  targetDistM: number;
  raceDistance: RaceDistance;
  location?: DragLocationId;
  timeOfDay?: DragTimeOfDay;
  playerCarId: string;
  playerBodyColor: string;
  playerAccentColor: string;
  playerLivery?: string;
  playerWheelStyle?: string;
  playerWheelColor?: string;
  playerTireStyle?: string;
  playerFrontBumper?: string;
  playerRearBumper?: string;
  playerUnderglow?: string;
  playerBlower?: string;
  playerEngineSwap?: string;
  playerNos: boolean;
  playerBackfire: boolean;
  playerWheelSpin: number;
  playerPitch: number;
  oppCarId: string;
  oppBodyColor: string;
  oppAccentColor: string;
  oppLivery?: string;
  oppWheelStyle?: string;
  oppWheelColor?: string;
  oppTireStyle?: string;
  oppFrontBumper?: string;
  oppRearBumper?: string;
  oppUnderglow?: string;
  oppBlower?: string;
  oppEngineSwap?: string;
  oppNos?: boolean;
  oppBackfire?: boolean;
  oppWheelSpin: number;
  smoke: Array<{ x: number; y: number; r: number; a: number; vx: number; vy: number }>;
  nowMs?: number;
}

export function drawDragStripScene(ctx: CanvasRenderingContext2D, opts: StripRenderOpts) {
  const { W, H, playerDist, playerSpeedMs, oppDist, targetDistM, raceDistance, smoke } = opts;
  const loc: DragLocationId = opts.location || "strip";
  const tod: DragTimeOfDay = opts.timeOfDay || (loc === "castelletto" || loc === "uk" ? "day" : loc === "colorado" ? "sunset" : "night");
  const nowS = (opts.nowMs ?? performance.now()) / 1000;
  ctx.clearRect(0, 0, W, H);

  const isDaylight = tod === "day" || tod === "dawn";
  const useHeadlights = tod === "night" || tod === "dusk" || tod === "sunset";

  // 1. Sky gradient driven by Time of Day (tinted subtly per location)
  const skyGrad = ctx.createLinearGradient(0, 0, 0, 148);
  if (tod === "day") {
    skyGrad.addColorStop(0, loc === "uk" ? "#475569" : "#2563eb");
    skyGrad.addColorStop(0.52, loc === "uk" ? "#94a3b8" : "#38bdf8");
    skyGrad.addColorStop(0.88, "#bae6fd");
    skyGrad.addColorStop(1, "#f0f9ff");
  } else if (tod === "dawn") {
    skyGrad.addColorStop(0, "#1e3a8a");
    skyGrad.addColorStop(0.45, "#a855f7");
    skyGrad.addColorStop(0.82, "#fb923c");
    skyGrad.addColorStop(1, "#fef08a");
  } else if (tod === "sunset") {
    skyGrad.addColorStop(0, "#2e1065");
    skyGrad.addColorStop(0.32, "#9a3412");
    skyGrad.addColorStop(0.68, "#ea580c");
    skyGrad.addColorStop(1, "#fde047");
  } else if (tod === "dusk") {
    skyGrad.addColorStop(0, "#0f172a");
    skyGrad.addColorStop(0.48, "#312e81");
    skyGrad.addColorStop(0.85, "#831843");
    skyGrad.addColorStop(1, "#f43f5e");
  } else {
    skyGrad.addColorStop(0, loc === "saku" ? "#090418" : "#04060f");
    skyGrad.addColorStop(0.48, loc === "saku" ? "#1e0b3a" : "#0f102c");
    skyGrad.addColorStop(0.84, loc === "saku" ? "#5b1a5e" : "#2f1545");
    skyGrad.addColorStop(1, loc === "saku" ? "#e11d74" : "#581c4a");
  }
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, W, 148);

  // Stars / Sun / Clouds matching Time of Day
  if (tod === "night" || tod === "dusk") {
    for (let i = 0; i < 38; i++) {
      ctx.fillStyle = `rgba(255,255,255,${(tod === "night" ? 0.35 : 0.18) + ((i * 19) % 7) * 0.09})`;
      ctx.fillRect((i * 59 + 11) % W, (i * 23 + 7) % 88, 1.5, 1.5);
    }
    if (tod === "night") {
      ctx.fillStyle = "#e2e8f0";
      ctx.beginPath();
      ctx.arc(W - 110, 38, 14, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (tod === "day") {
    ctx.fillStyle = "#fef9c3";
    ctx.beginPath();
    ctx.arc(W - 130, 42, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,0.72)";
    const cShift = (playerDist * 0.15) % 240;
    for (let cx = -240; cx < W + 240; cx += 240) {
      ctx.beginPath();
      ctx.ellipse(cx - cShift + 80, 46, 36, 12, 0, 0, Math.PI * 2);
      ctx.ellipse(cx - cShift + 104, 42, 26, 10, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (tod === "sunset" || tod === "dawn") {
    const sunX = tod === "dawn" ? W * 0.28 : W * 0.72;
    const sunG = ctx.createRadialGradient(sunX, 118, 6, sunX, 118, 72);
    sunG.addColorStop(0, "#fef9c3");
    sunG.addColorStop(0.45, "rgba(251, 146, 60, 0.85)");
    sunG.addColorStop(1, "rgba(234, 88, 12, 0)");
    ctx.fillStyle = sunG;
    ctx.beginPath();
    ctx.arc(sunX, 118, 72, 0, Math.PI * 2);
    ctx.fill();
  }

  // Far parallax hills / mountains / skyline
  if (loc === "saku") {
    // Distant Mt. Fuji silhouette with snow cap
    const fx = W * 0.68 - ((playerDist * 0.05) % 40);
    ctx.fillStyle = "#1e1b4b";
    ctx.beginPath();
    ctx.moveTo(fx - 130, 148);
    ctx.lineTo(fx - 26, 54);
    ctx.lineTo(fx + 26, 54);
    ctx.lineTo(fx + 130, 148);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#f1f5f9";
    ctx.beginPath();
    ctx.moveTo(fx - 46, 72);
    ctx.lineTo(fx - 26, 54);
    ctx.lineTo(fx + 26, 54);
    ctx.lineTo(fx + 46, 72);
    ctx.lineTo(fx + 24, 66);
    ctx.lineTo(fx + 8, 74);
    ctx.lineTo(fx - 12, 65);
    ctx.lineTo(fx - 30, 73);
    ctx.closePath();
    ctx.fill();

    // Dense neon city towers
    const farParallax = (playerDist * 0.65) % 72;
    const skyH = [52, 86, 64, 108, 58, 92, 74, 114, 60, 88, 76, 98];
    const neonCols = ["#ff2fb9", "#00e5ff", "#facc15", "#a855f7"];
    for (let i = -1; i < 13; i++) {
      const bx = i * 72 - farParallax;
      const idx = (i + skyH.length) % skyH.length;
      const bh = skyH[idx];
      ctx.fillStyle = "#100c24";
      ctx.fillRect(bx, 148 - bh, 64, bh);
      // Glowing vertical neon sign strip
      ctx.fillStyle = neonCols[idx % neonCols.length];
      ctx.fillRect(bx + 8, 148 - bh + 12, 4, Math.min(34, bh - 22));
      ctx.fillRect(bx + 4, 148 - bh, 56, 2);
      ctx.fillStyle = "rgba(224, 242, 254, 0.42)";
      for (let wy = 148 - bh + 10; wy < 140; wy += 12) {
        ctx.fillRect(bx + 20, wy, 6, 4);
        ctx.fillRect(bx + 36, wy, 6, 4);
        ctx.fillRect(bx + 50, wy, 5, 4);
      }
    }
  } else if (loc === "castelletto") {
    // Rolling Tuscan / coastal hills
    const hillShift = (playerDist * 0.25) % 240;
    ctx.fillStyle = "#15803d";
    ctx.beginPath();
    ctx.moveTo(0, 148);
    for (let x = -240; x <= W + 240; x += 60) {
      ctx.lineTo(x - hillShift, 104 + Math.sin(x * 0.018) * 18);
    }
    ctx.lineTo(W, 148);
    ctx.closePath();
    ctx.fill();

    // Terracotta Italian villas + cypress trees
    const villaShift = (playerDist * 0.9) % 210;
    for (let vx = -villaShift; vx < W + 210; vx += 210) {
      // Villa wall & roof
      ctx.fillStyle = "#fef3c7";
      ctx.fillRect(vx + 55, 118, 42, 30);
      ctx.fillStyle = "#c2410c";
      ctx.beginPath();
      ctx.moveTo(vx + 50, 118);
      ctx.lineTo(vx + 76, 104);
      ctx.lineTo(vx + 102, 118);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "#78350f";
      ctx.fillRect(vx + 63, 126, 7, 9);
      ctx.fillRect(vx + 82, 126, 7, 9);
      // Tall slender cypress trees
      ctx.fillStyle = "#14532d";
      for (const tx of [vx + 20, vx + 36, vx + 128, vx + 165]) {
        ctx.beginPath();
        ctx.ellipse(tx, 128, 5, 22, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  } else if (loc === "colorado") {
    // Distant Rockies ridge
    const rShift = (playerDist * 0.18) % 180;
    ctx.fillStyle = "#581c87";
    ctx.beginPath();
    ctx.moveTo(0, 148);
    for (let x = -180; x <= W + 180; x += 60) {
      ctx.lineTo(x - rShift, 92 + ((Math.abs(x) * 7) % 24));
    }
    ctx.lineTo(W, 148);
    ctx.closePath();
    ctx.fill();

    // Red Rock mesas (Garden of the Gods / FH1 Colorado)
    const mesaShift = (playerDist * 0.55) % 220;
    ctx.fillStyle = "#b45309";
    for (let mx = -mesaShift; mx < W + 220; mx += 220) {
      ctx.beginPath();
      ctx.moveTo(mx + 10, 148);
      ctx.lineTo(mx + 26, 86);
      ctx.lineTo(mx + 82, 86);
      ctx.lineTo(mx + 96, 118);
      ctx.lineTo(mx + 116, 102);
      ctx.lineTo(mx + 148, 102);
      ctx.lineTo(mx + 168, 148);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "#92400e";
      ctx.fillRect(mx + 34, 96, 40, 52);
      ctx.fillStyle = "#b45309";
    }
  } else if (loc === "uk") {
    // Scottish Highlands rolling moors & heather hills
    const mShift = (playerDist * 0.25) % 260;
    ctx.fillStyle = "#3f6212";
    ctx.beginPath();
    ctx.moveTo(0, 148);
    for (let x = -260; x <= W + 260; x += 65) {
      ctx.lineTo(x - mShift, 100 + Math.sin(x * 0.015) * 16);
    }
    ctx.lineTo(W, 148);
    ctx.closePath();
    ctx.fill();
    // Distant castle silhouette
    const castX = ((W * 0.55 - playerDist * 0.12) % (W + 180) + (W + 180)) % (W + 180) - 90;
    ctx.fillStyle = "#334155";
    ctx.fillRect(castX, 92, 46, 56);
    ctx.fillRect(castX - 8, 82, 14, 66);
    ctx.fillRect(castX + 38, 78, 16, 70);
    ctx.fillRect(castX + 14, 72, 16, 24);
    // Low purple heather strip
    ctx.fillStyle = "#6b21a8";
    ctx.globalAlpha = 0.28;
    ctx.fillRect(0, 134, W, 14);
    ctx.globalAlpha = 1;
  } else {
    // Standard strip mountains & skyline
    const ridgeShift = (playerDist * 0.25) % 160;
    ctx.fillStyle = "#090b18";
    ctx.beginPath();
    ctx.moveTo(0, 148);
    for (let x = -160; x <= W + 160; x += 80) {
      ctx.lineTo(x - ridgeShift, 102 + ((Math.abs(x) * 13) % 26));
    }
    ctx.lineTo(W, 148);
    ctx.closePath();
    ctx.fill();

    const farParallax = (playerDist * 0.6) % 80;
    const skyH = [42, 68, 54, 88, 46, 76, 62, 95, 48, 72, 64, 82, 44, 90, 58, 74];
    for (let i = -1; i < 12; i++) {
      const bx = i * 80 - farParallax;
      const bh = skyH[(i + skyH.length) % skyH.length];
      ctx.fillStyle = "#0b0d1b";
      ctx.fillRect(bx, 148 - bh, 76, bh);
      ctx.fillStyle = "rgba(253, 224, 71, 0.38)";
      for (let wy = 148 - bh + 10; wy < 140; wy += 14) {
        ctx.fillRect(bx + 12, wy, 5, 4);
        ctx.fillRect(bx + 32, wy, 5, 4);
        ctx.fillRect(bx + 54, wy, 5, 4);
      }
    }
  }

  // 2. Roadside towers / poles / trees / lanterns
  const towerScroll = (playerDist * 2.2) % 240;
  if (loc === "strip") {
    for (let tx = -towerScroll; tx < W + 240; tx += 240) {
      ctx.fillStyle = "#1e293b";
      ctx.fillRect(tx + 40, 22, 5, 126);
      ctx.fillStyle = "#334155";
      ctx.fillRect(tx + 26, 18, 32, 7);
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(tx + 29, 20, 6, 3.5);
      ctx.fillRect(tx + 39, 20, 6, 3.5);
      ctx.fillRect(tx + 49, 20, 6, 3.5);

      const cone = ctx.createRadialGradient(tx + 42, 24, 4, tx + 42, 195, 195);
      cone.addColorStop(0, "rgba(224,242,254,0.2)");
      cone.addColorStop(1, "rgba(224,242,254,0)");
      ctx.fillStyle = cone;
      ctx.beginPath();
      ctx.moveTo(tx + 28, 25);
      ctx.lineTo(tx + 150, 225);
      ctx.lineTo(tx - 65, 225);
      ctx.lineTo(tx + 56, 25);
      ctx.closePath();
      ctx.fill();
    }
  } else if (loc === "saku") {
    // Express light poles & warm red lanterns
    for (let tx = -towerScroll; tx < W + 240; tx += 180) {
      ctx.fillStyle = "#27272a";
      ctx.fillRect(tx + 36, 44, 4, 108);
      ctx.fillRect(tx + 28, 44, 24, 4);
      ctx.fillStyle = "#ff2fb9";
      ctx.beginPath();
      ctx.arc(tx + 48, 52, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "rgba(255,47,185,0.22)";
      ctx.beginPath();
      ctx.arc(tx + 48, 52, 20, 0, Math.PI * 2);
      ctx.fill();
    }
    // Floating sakura petals
    ctx.fillStyle = "#fbcfe8";
    for (let p = 0; p < 12; p++) {
      const px = ((p * 87 - playerDist * 2.8 - nowS * 38) % W + W) % W;
      const py = 24 + ((p * 41 + Math.sin(nowS * 2 + p) * 14) % 150);
      ctx.fillRect(px, py, 3.5, 2.2);
    }
  } else if (loc === "colorado") {
    // Pine trees along desert shoulder
    for (let tx = -((playerDist * 2.4) % 130); tx < W + 130; tx += 130) {
      ctx.fillStyle = "#451a03";
      ctx.fillRect(tx + 20, 126, 4, 24);
      ctx.fillStyle = "#166534";
      ctx.beginPath();
      ctx.moveTo(tx + 22, 92);
      ctx.lineTo(tx + 8, 130);
      ctx.lineTo(tx + 36, 130);
      ctx.closePath();
      ctx.fill();
    }
  } else if (loc === "uk") {
    // Festival flagpoles & windsocks
    for (let tx = -towerScroll; tx < W + 240; tx += 220) {
      ctx.fillStyle = "#475569";
      ctx.fillRect(tx + 30, 82, 3, 66);
      ctx.fillStyle = "#ef4444";
      ctx.beginPath();
      ctx.moveTo(tx + 33, 82);
      ctx.lineTo(tx + 56, 87);
      ctx.lineTo(tx + 33, 94);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "#f8fafc";
      ctx.fillRect(tx + 33, 87, 16, 2);
    }
  }

  // 3. Roadside strip / grandstands / stone walls / painted kerbs
  if (loc === "castelletto") {
    ctx.fillStyle = "#d6d3d1";
    ctx.fillRect(0, 146, W, 38);
    ctx.fillStyle = "#e7e5e4";
    for (let gx = -((playerDist * 3.5) % 60); gx < W + 60; gx += 60) {
      ctx.fillRect(gx, 148, 56, 32);
    }
    ctx.fillStyle = "#78716c";
    ctx.fillRect(0, 182, W, 16);
    const kerbScroll = (playerDist * 5) % 44;
    for (let kx = -kerbScroll; kx < W + 44; kx += 22) {
      const idx = Math.floor((kx + kerbScroll) / 22) % 3;
      ctx.fillStyle = idx === 0 ? "#16a34a" : idx === 1 ? "#f8fafc" : "#dc2626";
      ctx.fillRect(kx, 193, 22, 5);
    }
  } else if (loc === "colorado") {
    ctx.fillStyle = "#b45309";
    ctx.fillRect(0, 146, W, 38);
    ctx.fillStyle = "#92400e";
    for (let gx = -((playerDist * 3.5) % 48); gx < W + 48; gx += 48) {
      ctx.fillRect(gx, 148, 46, 34);
    }
    ctx.fillStyle = "#78350f";
    ctx.fillRect(0, 182, W, 16);
    const kerbScroll = (playerDist * 5) % 44;
    for (let kx = -kerbScroll; kx < W + 44; kx += 22) {
      ctx.fillStyle = Math.floor((kx + kerbScroll) / 22) % 2 === 0 ? "#f59e0b" : "#1c1917";
      ctx.fillRect(kx, 193, 22, 5);
    }
  } else if (loc === "uk") {
    // Scottish dry-stone wall & green grass verge
    ctx.fillStyle = "#4d7c0f";
    ctx.fillRect(0, 146, W, 36);
    ctx.fillStyle = "#64748b";
    ctx.fillRect(0, 174, W, 20);
    for (let gx = -((playerDist * 4.2) % 28); gx < W + 28; gx += 28) {
      ctx.fillStyle = "#475569";
      ctx.fillRect(gx, 175, 25, 8);
      ctx.fillStyle = "#94a3b8";
      ctx.fillRect(gx + 6, 184, 20, 7);
    }
    const kerbScroll = (playerDist * 5) % 44;
    for (let kx = -kerbScroll; kx < W + 44; kx += 22) {
      ctx.fillStyle = Math.floor((kx + kerbScroll) / 22) % 2 === 0 ? "#dc2626" : "#f8fafc";
      ctx.fillRect(kx, 193, 22, 5);
    }
  } else if (loc === "saku") {
    ctx.fillStyle = "#18181b";
    ctx.fillRect(0, 146, W, 38);
    ctx.fillStyle = "#27272a";
    for (let gx = -((playerDist * 3.5) % 48); gx < W + 48; gx += 48) {
      ctx.fillRect(gx, 148, 46, 34);
    }
    ctx.fillStyle = "#09090b";
    ctx.fillRect(0, 182, W, 16);
    // Neon strip rail
    ctx.fillStyle = "#00e5ff";
    ctx.fillRect(0, 192, W, 2);
    const kerbScroll = (playerDist * 5) % 44;
    for (let kx = -kerbScroll; kx < W + 44; kx += 22) {
      ctx.fillStyle = Math.floor((kx + kerbScroll) / 22) % 2 === 0 ? "#ff2fb9" : "#18181b";
      ctx.fillRect(kx, 194, 22, 4);
    }
  } else {
    ctx.fillStyle = "#161822";
    ctx.fillRect(0, 146, W, 38);
    const standScroll = (playerDist * 3.5) % 48;
    ctx.fillStyle = "#232635";
    for (let gx = -standScroll; gx < W + 48; gx += 48) {
      ctx.fillRect(gx, 148, 46, 34);
    }
    const crowd = ["#e11d48", "#38bdf8", "#facc15", "#22c55e", "#f8fafc", "#a855f7"];
    for (let row = 0; row < 2; row++) {
      for (let cx = -((playerDist * 3.5) % 10); cx < W; cx += 10) {
        ctx.fillStyle = crowd[Math.abs(Math.floor(cx + row * 3)) % crowd.length];
        ctx.fillRect(cx, 152 + row * 11, 5, 7);
      }
    }
    ctx.fillStyle = "#334155";
    ctx.fillRect(0, 182, W, 16);
    const kerbScroll = (playerDist * 5) % 44;
    for (let kx = -kerbScroll; kx < W + 44; kx += 22) {
      ctx.fillStyle = Math.floor((kx + kerbScroll) / 22) % 2 === 0 ? "#dc2626" : "#f8fafc";
      ctx.fillRect(kx, 193, 22, 5);
    }
  }

  // 4. Asphalt strip with depth gradient per location
  const roadGrad = ctx.createLinearGradient(0, 198, 0, H);
  if (loc === "saku") {
    roadGrad.addColorStop(0, "#151226");
    roadGrad.addColorStop(0.45, "#0f0d1c");
    roadGrad.addColorStop(1, "#090711");
  } else if (loc === "castelletto") {
    roadGrad.addColorStop(0, "#57534e");
    roadGrad.addColorStop(0.45, "#44403c");
    roadGrad.addColorStop(1, "#292524");
  } else if (loc === "colorado") {
    roadGrad.addColorStop(0, "#4b423c");
    roadGrad.addColorStop(0.45, "#3a322e");
    roadGrad.addColorStop(1, "#26201d");
  } else if (loc === "uk") {
    roadGrad.addColorStop(0, "#475569");
    roadGrad.addColorStop(0.45, "#334155");
    roadGrad.addColorStop(1, "#1e293b");
  } else {
    roadGrad.addColorStop(0, "#1c202a");
    roadGrad.addColorStop(0.45, "#151720");
    roadGrad.addColorStop(1, "#0d0f16");
  }
  ctx.fillStyle = roadGrad;
  ctx.fillRect(0, 198, W, H - 198);

  // Subtle wet neon shimmer on Saku City asphalt
  if (loc === "saku") {
    ctx.fillStyle = "rgba(255,47,185,0.08)";
    ctx.fillRect(0, 200, W, 18);
    ctx.fillStyle = "rgba(0,229,255,0.07)";
    ctx.fillRect(0, 316, W, 18);
  }

  // Rubber launch grooves
  ctx.fillStyle = isDaylight ? "rgba(0,0,0,0.18)" : "rgba(0,0,0,0.32)";
  ctx.fillRect(0, 222, W, 24);
  ctx.fillRect(0, 290, W, 26);

  // Motion blur speed streaks on road at high speed
  const speedRatio = Math.min(1, playerSpeedMs / 85);
  if (speedRatio > 0.12) {
    const streakScroll = (playerDist * 14) % 90;
    ctx.fillStyle = `rgba(255,255,255,${0.05 + speedRatio * 0.1})`;
    for (let sx = -streakScroll; sx < W + 90; sx += 90) {
      ctx.fillRect(sx, 206, 26 + speedRatio * 34, 1.2);
      ctx.fillRect(sx + 40, 250, 24 + speedRatio * 34, 1.2);
      ctx.fillRect(sx + 15, 326, 28 + speedRatio * 34, 1.2);
    }
  }

  ctx.fillStyle = "rgba(255,255,255,0.85)";
  ctx.fillRect(0, 198, W, 2);
  ctx.fillRect(0, 337, W, 3);

  const dashScroll = (playerDist * 5.2) % 64;
  ctx.fillStyle = loc === "uk" ? "#f8fafc" : "#facc15";
  for (let x = -dashScroll; x < W + 64; x += 64) {
    ctx.fillRect(x, 266, 30, 3.5);
  }

  // Distance markers along barrier
  const markers = [
    { dist: 18.3, label: "60FT" },
    { dist: 100.6, label: "330FT" },
    { dist: 201.1, label: "1/8 MI" },
    { dist: 304.8, label: "1000FT" },
    { dist: 402.3, label: "1/4 MI" },
    ...(raceDistance === "half"
      ? [
          { dist: 603.5, label: "3/8 MI" },
          { dist: 804.7, label: "1/2 MI" },
        ]
      : []),
  ];
  ctx.font = "bold 10px monospace";
  for (const m of markers) {
    const mx = 140 + (m.dist - playerDist) * 3.5 + 90;
    if (mx > -40 && mx < W + 40) {
      ctx.fillStyle = "#090d16";
      ctx.fillRect(mx - 18, 173, 44, 14);
      ctx.strokeStyle = loc === "saku" ? "#ff2fb9" : loc === "colorado" ? "#f59e0b" : "#38bdf8";
      ctx.lineWidth = 1;
      ctx.strokeRect(mx - 18, 173, 44, 14);
      ctx.fillStyle = "#f8fafc";
      ctx.fillText(m.label, mx - 14, 184);
    }
  }

  // Start Line + Overhead Launch Gantry
  const startLineX = 140 - playerDist * 3.5 + 94;
  if (startLineX > -35 && startLineX < W + 35) {
    ctx.fillStyle = "rgba(255,255,255,0.5)";
    ctx.fillRect(startLineX, 200, 4, 137);
    ctx.fillStyle = "#1e293b";
    ctx.fillRect(startLineX - 2, 132, 6, 68);
    ctx.fillStyle = "#090d16";
    ctx.fillRect(startLineX - 28, 128, 60, 15);
    ctx.strokeStyle = "#b6ff00";
    ctx.lineWidth = 1;
    ctx.strokeRect(startLineX - 28, 128, 60, 15);
    ctx.fillStyle = "#b6ff00";
    ctx.fillText("START", startLineX - 15, 139);
  }

  // Finish Line Checkered Strip + Timing Arch
  const finishLineX = 140 + (targetDistM - playerDist) * 3.5 + 94;
  if (finishLineX > -45 && finishLineX < W + 45) {
    for (let row = 0; row < 14; row++) {
      ctx.fillStyle = row % 2 === 0 ? "#f8fafc" : "#111827";
      ctx.fillRect(finishLineX, 200 + row * 10, 8, 10);
      ctx.fillStyle = row % 2 === 1 ? "#f8fafc" : "#111827";
      ctx.fillRect(finishLineX + 8, 200 + row * 10, 8, 10);
    }
    ctx.fillStyle = "#1e293b";
    ctx.fillRect(finishLineX + 5, 122, 6, 78);
    ctx.fillStyle = "#090d16";
    ctx.fillRect(finishLineX - 26, 118, 68, 16);
    ctx.strokeStyle = "#ff2fb9";
    ctx.lineWidth = 1.4;
    ctx.strokeRect(finishLineX - 26, 118, 68, 16);
    ctx.fillStyle = "#ff2fb9";
    ctx.fillText("FINISH", finishLineX - 12, 130);
  }

  const playerScreenX = 140;
  const oppScreenX = 140 + (oppDist - playerDist) * 3.5;

  // 5. Render upgraded realistic car models on both lanes
  drawCarModel(ctx, opts.oppCarId, oppScreenX, 212, opts.oppBodyColor, opts.oppAccentColor, {
    scale: 1.06,
    wheelSpin: opts.oppWheelSpin,
    hasNos: opts.oppNos,
    backfire: opts.oppBackfire,
    headlights: useHeadlights,
    speedRatio,
    livery: opts.oppLivery,
    wheelStyle: opts.oppWheelStyle,
    wheelColor: opts.oppWheelColor,
    tireStyle: opts.oppTireStyle,
    frontBumper: opts.oppFrontBumper,
    rearBumper: opts.oppRearBumper,
    underglow: opts.oppUnderglow,
    blower: opts.oppBlower,
    engineSwap: opts.oppEngineSwap,
  });

  drawCarModel(ctx, opts.playerCarId, playerScreenX, 278, opts.playerBodyColor, opts.playerAccentColor, {
    scale: 1.08,
    hasNos: opts.playerNos,
    backfire: opts.playerBackfire,
    wheelSpin: opts.playerWheelSpin,
    headlights: useHeadlights,
    pitch: opts.playerPitch,
    speedRatio,
    livery: opts.playerLivery,
    wheelStyle: opts.playerWheelStyle,
    wheelColor: opts.playerWheelColor,
    tireStyle: opts.playerTireStyle,
    frontBumper: opts.playerFrontBumper,
    rearBumper: opts.playerRearBumper,
    underglow: opts.playerUnderglow,
    blower: opts.playerBlower,
    engineSwap: opts.playerEngineSwap,
  });

  // 6. Volumetric tyre smoke particles
  for (let i = smoke.length - 1; i >= 0; i--) {
    const p = smoke[i];
    p.x += p.vx;
    p.y += p.vy;
    p.r += 0.25;
    p.a -= 0.012;
    if (p.a <= 0) {
      smoke.splice(i, 1);
      continue;
    }
    ctx.fillStyle = `rgba(226, 232, 240, ${p.a})`;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.fill();
  }
}
