export type CourseId = "goodwood" | "zandvoort" | "la" | "tokyo" | "florida";

export type ClubId =
  | "driver"
  | "3wood"
  | "4hybrid"
  | "7iron"
  | "9iron"
  | "pw"
  | "sw"
  | "putter";

export type TerrainSurface = "tee" | "fairway" | "green" | "rough" | "bunker" | "water";

export interface GolfClubDef {
  id: ClubId;
  keyNum: number;
  name: string;
  shortName: string;
  maxYards: number;
  loftDeg: number;
  spin: number;
  roughPenalty: number; // 0 = no penalty, 0.25 = -25% power in rough
  bunkerPenalty: number; // 0.05 = Sand Wedge shines
  rollFactor: number;
  desc: string;
}

export const GOLF_CLUBS: GolfClubDef[] = [
  {
    id: "driver",
    keyNum: 1,
    name: "Driver",
    shortName: "DR",
    maxYards: 275,
    loftDeg: 11,
    spin: 0.25,
    roughPenalty: 0.35,
    bunkerPenalty: 0.55,
    rollFactor: 1.0,
    desc: "Max tee distance, low penetrating arc, long rollout",
  },
  {
    id: "3wood",
    keyNum: 2,
    name: "3-Wood",
    shortName: "3W",
    maxYards: 235,
    loftDeg: 15,
    spin: 0.35,
    roughPenalty: 0.26,
    bunkerPenalty: 0.45,
    rollFactor: 0.86,
    desc: "Long fairway wood with controlled carry & roll",
  },
  {
    id: "4hybrid",
    keyNum: 3,
    name: "4-Hybrid",
    shortName: "4H",
    maxYards: 202,
    loftDeg: 22,
    spin: 0.48,
    roughPenalty: 0.12,
    bunkerPenalty: 0.35,
    rollFactor: 0.72,
    desc: "Rescue club — cuts cleanly through thick rough",
  },
  {
    id: "7iron",
    keyNum: 4,
    name: "7-Iron",
    shortName: "7i",
    maxYards: 165,
    loftDeg: 32,
    spin: 0.65,
    roughPenalty: 0.14,
    bunkerPenalty: 0.30,
    rollFactor: 0.52,
    desc: "Balanced mid-iron approach with crisp check",
  },
  {
    id: "9iron",
    keyNum: 5,
    name: "9-Iron",
    shortName: "9i",
    maxYards: 132,
    loftDeg: 41,
    spin: 0.78,
    roughPenalty: 0.1,
    bunkerPenalty: 0.24,
    rollFactor: 0.36,
    desc: "High scoring iron — lands soft & stops fast",
  },
  {
    id: "pw",
    keyNum: 6,
    name: "Pitching Wedge",
    shortName: "PW",
    maxYards: 102,
    loftDeg: 48,
    spin: 0.88,
    roughPenalty: 0.08,
    bunkerPenalty: 0.18,
    rollFactor: 0.24,
    desc: "Pin-seeking approach wedge with high backspin",
  },
  {
    id: "sw",
    keyNum: 7,
    name: "Sand Wedge",
    shortName: "SW",
    maxYards: 72,
    loftDeg: 56,
    spin: 0.94,
    roughPenalty: 0.04,
    bunkerPenalty: 0.05,
    rollFactor: 0.16,
    desc: "Escapes bunkers effortlessly with sky-high lob",
  },
  {
    id: "putter",
    keyNum: 8,
    name: "Putter",
    shortName: "PT",
    maxYards: 44,
    loftDeg: 0,
    spin: 0,
    roughPenalty: 0.45,
    bunkerPenalty: 0.75,
    rollFactor: 1.0,
    desc: "Pure true roll on manicured greens & fringes",
  },
];

export const CLUB_BY_ID: Record<ClubId, GolfClubDef> = Object.fromEntries(
  GOLF_CLUBS.map((c) => [c.id, c])
) as Record<ClubId, GolfClubDef>;

export interface GolferLook {
  skinTone: string;
  hatStyle: "cap" | "visor" | "bucket" | "beanie" | "hair";
  hatColor: string;
  shirtColor: string;
  shirtPattern: "solid" | "stripes" | "collar";
  pantsColor: string;
  accentColor: string;
  sunglasses: boolean;
}

export const DEFAULT_GOLFER_LOOK: GolferLook = {
  skinTone: "#e5b899",
  hatStyle: "cap",
  hatColor: "#0f3d2e",
  shirtColor: "#f8fafc",
  shirtPattern: "stripes",
  pantsColor: "#1e293b",
  accentColor: "#22c55e",
  sunglasses: true,
};

export const GOLFER_SKIN_TONES = [
  "#f6d2bd",
  "#e5b899",
  "#cf956c",
  "#a76c45",
  "#78482a",
  "#4c2b19",
];

export const GOLFER_COLOR_SWATCHES = [
  "#f8fafc",
  "#1e293b",
  "#0f3d2e",
  "#16a34a",
  "#0284c7",
  "#dc2626",
  "#eab308",
  "#ec4899",
  "#7c3aed",
  "#d97706",
];

const LS_GOLFER_LOOK = "eb_golf3d_golfer_v1";

export function loadSavedGolferLook(): GolferLook {
  try {
    const raw = localStorage.getItem(LS_GOLFER_LOOK);
    if (!raw) return DEFAULT_GOLFER_LOOK;
    const parsed = JSON.parse(raw) as Partial<GolferLook>;
    return {
      skinTone: parsed.skinTone || DEFAULT_GOLFER_LOOK.skinTone,
      hatStyle: parsed.hatStyle || DEFAULT_GOLFER_LOOK.hatStyle,
      hatColor: parsed.hatColor || DEFAULT_GOLFER_LOOK.hatColor,
      shirtColor: parsed.shirtColor || DEFAULT_GOLFER_LOOK.shirtColor,
      shirtPattern: parsed.shirtPattern || DEFAULT_GOLFER_LOOK.shirtPattern,
      pantsColor: parsed.pantsColor || DEFAULT_GOLFER_LOOK.pantsColor,
      accentColor: parsed.accentColor || DEFAULT_GOLFER_LOOK.accentColor,
      sunglasses: parsed.sunglasses ?? DEFAULT_GOLFER_LOOK.sunglasses,
    };
  } catch {
    return DEFAULT_GOLFER_LOOK;
  }
}

export function saveGolferLook(look: GolferLook) {
  try {
    localStorage.setItem(LS_GOLFER_LOOK, JSON.stringify(look));
  } catch {
    // ignore storage errors
  }
}

export interface CourseVisualTheme {
  id: CourseId;
  name: string;
  location: string;
  subtitle: string;
  accent: string;
  skyTop: string;
  skyHorizon: string;
  fogColor: string;
  sunColor: string;
  sunIntensity: number;
  sunPos: [number, number, number];
  hemiSky: string;
  hemiGround: string;
  fairwayA: string;
  fairwayB: string;
  greenColor: string;
  roughColor: string;
  sandColor: string;
  waterColor: string;
  treeStyle: "oak" | "dune_pine" | "palm" | "sakura" | "cypress_palm";
  landmark: "goodwood_manor" | "zandvoort_coast" | "la_canyon" | "tokyo_fuji" | "florida_bay";
}

export const COURSE_THEMES: Record<CourseId, CourseVisualTheme> = {
  goodwood: {
    id: "goodwood",
    name: "Goodwood Downs",
    location: "West Sussex, England",
    subtitle: "Rolling chalk downs, flint-walled manor & ancient oak groves",
    accent: "#4ade80",
    skyTop: "#3d85c6",
    skyHorizon: "#d9ecff",
    fogColor: "#cbe2f5",
    sunColor: "#fff1d0",
    sunIntensity: 1.9,
    sunPos: [95, 110, 55],
    hemiSky: "#a5d8ff",
    hemiGround: "#3b5e2b",
    fairwayA: "#2f853b",
    fairwayB: "#3a9746",
    greenColor: "#42ad52",
    roughColor: "#1f5327",
    sandColor: "#efe7cf",
    waterColor: "#1e6e8c",
    treeStyle: "oak",
    landmark: "goodwood_manor",
  },
  zandvoort: {
    id: "zandvoort",
    name: "Zandvoort Links",
    location: "North Sea Coast, Netherlands",
    subtitle: "Windswept coastal dunes, revetted pot bunkers & sea horizon",
    accent: "#38bdf8",
    skyTop: "#2f6ea8",
    skyHorizon: "#cce4f6",
    fogColor: "#c5dff0",
    sunColor: "#fff7e2",
    sunIntensity: 1.8,
    sunPos: [-90, 95, 45],
    hemiSky: "#b8e1ff",
    hemiGround: "#666b46",
    fairwayA: "#3c8441",
    fairwayB: "#47954b",
    greenColor: "#4da858",
    roughColor: "#4f6b36",
    sandColor: "#e2cf9e",
    waterColor: "#1b587a",
    treeStyle: "dune_pine",
    landmark: "zandvoort_coast",
  },
  la: {
    id: "la",
    name: "Los Angeles Country Club",
    location: "Beverly Hills, California",
    subtitle: "Golden-hour canyon ridges, towering palms & barranca carries",
    accent: "#fbbf24",
    skyTop: "#3367a8",
    skyHorizon: "#ffd9b3",
    fogColor: "#f0cfa8",
    sunColor: "#ffdca8",
    sunIntensity: 2.05,
    sunPos: [-110, 75, -80],
    hemiSky: "#ffd7b3",
    hemiGround: "#7b6036",
    fairwayA: "#2e883d",
    fairwayB: "#389948",
    greenColor: "#3fad53",
    roughColor: "#49672e",
    sandColor: "#ebd7ae",
    waterColor: "#1c7894",
    treeStyle: "palm",
    landmark: "la_canyon",
  },
  tokyo: {
    id: "tokyo",
    name: "Tokyo Championship",
    location: "Kasumigaseki / Tokyo, Japan",
    subtitle: "Sakura blossom fairways, red koi bridges & Mt. Fuji horizon",
    accent: "#f472b6",
    skyTop: "#3b76bd",
    skyHorizon: "#ffe2ec",
    fogColor: "#ebd7e4",
    sunColor: "#fff0f4",
    sunIntensity: 1.85,
    sunPos: [85, 92, -90],
    hemiSky: "#ffdce9",
    hemiGround: "#2f5732",
    fairwayA: "#277d42",
    fairwayB: "#308f4e",
    greenColor: "#3aa65e",
    roughColor: "#1a4d2c",
    sandColor: "#f3efe8",
    waterColor: "#176e88",
    treeStyle: "sakura",
    landmark: "tokyo_fuji",
  },
  florida: {
    id: "florida",
    name: "Sawgrass & Florida Bay",
    location: "Ponte Vedra / Florida Keys, USA",
    subtitle: "Island greens, turquoise lagoons, white silica bunkers & coastal palms",
    accent: "#2dd4bf",
    skyTop: "#1f78c8",
    skyHorizon: "#d6f5ff",
    fogColor: "#cbe9f2",
    sunColor: "#fff4d8",
    sunIntensity: 2.0,
    sunPos: [90, 108, -75],
    hemiSky: "#c4f1ff",
    hemiGround: "#2f6b3c",
    fairwayA: "#2b9044",
    fairwayB: "#36a652",
    greenColor: "#3db85c",
    roughColor: "#1d572a",
    sandColor: "#f7f1de",
    waterColor: "#12859c",
    treeStyle: "cypress_palm",
    landmark: "florida_bay",
  },
};

export interface BunkerDef {
  x: number;
  z: number;
  rx: number;
  rz: number;
  rot?: number;
}

export interface WaterZoneDef {
  x: number;
  z: number;
  rx: number;
  rz: number;
  rot?: number;
}

export interface HillDef {
  x: number;
  z: number;
  radius: number;
  height: number; // positive = mound, negative = hollow
}

export interface PropDef {
  kind: "tree" | "rock" | "bridge" | "lantern" | "clubhouse" | "fence" | "cart";
  x: number;
  z: number;
  scale?: number;
  rot?: number;
}

export interface HoleDef {
  id: number; // 1..48
  courseId: CourseId;
  holeInCourse: number; // 1..12
  name: string;
  par: 3 | 4 | 5;
  yards: number;
  tee: { x: number; z: number };
  pin: { x: number; z: number };
  greenRadius: number;
  fairwayPoints: Array<{ x: number; z: number; width: number }>;
  bunkers: BunkerDef[];
  water: WaterZoneDef[];
  hills: HillDef[];
  windMph: number;
  windAngleDeg: number; // direction wind blows TO in degrees (0 = +Z, 90 = +X, 180 = -Z)
  treesSeed: number;
  extraProps?: PropDef[];
}

// 1 world meter = 1.15 displayed yards for crisp, rewarding 3rd-person scale
export const METERS_TO_YARDS = 1.15;

interface CourseHoleBlueprint {
  name: string;
  par: 3 | 4 | 5;
  teeX: number;
  pinX: number;
  halfSpanZ: number;
  bendA: number;
  bendB: number;
  greenRadius?: number;
  bunkers: BunkerDef[];
  water?: WaterZoneDef[];
  hills: HillDef[];
  windMph: number;
  windAngleDeg: number;
  extraProps?: PropDef[];
}

function buildCourseHoles(
  courseId: CourseId,
  idOffset: number,
  seedOffset: number,
  specs: CourseHoleBlueprint[]
): HoleDef[] {
  return specs.map((s, idx) => {
    const holeNum = idx + 1;
    const tz = s.halfSpanZ;
    const pz = -s.halfSpanZ;
    const tx = s.teeX;
    const px = s.pinX;
    const mid1X = tx * 0.65 + s.bendA * 0.35;
    const mid2X = px * 0.65 + s.bendB * 0.35;

    const fairwayPoints =
      s.par === 3
        ? [
            { x: tx, z: Math.round(tz * 0.65), width: 11.5 },
            { x: (tx + px) * 0.5 + s.bendA * 0.25, z: 0, width: 12.5 },
            { x: px, z: Math.round(pz * 0.72), width: 13.5 },
          ]
        : s.par === 5
          ? [
              { x: tx, z: Math.round(tz * 0.76), width: 17.5 },
              { x: s.bendA, z: Math.round(tz * 0.34), width: 20.5 },
              { x: (s.bendA + s.bendB) * 0.5, z: -8, width: 19.5 },
              { x: s.bendB, z: Math.round(pz * 0.45), width: 18.5 },
              { x: px, z: Math.round(pz * 0.84), width: 16 },
            ]
          : [
              { x: tx, z: Math.round(tz * 0.74), width: 16.5 },
              { x: mid1X, z: Math.round(tz * 0.24), width: 19.5 },
              { x: mid2X, z: Math.round(pz * 0.28), width: 18.5 },
              { x: px, z: Math.round(pz * 0.8), width: 15.5 },
            ];

    // Path yardage approximation along tee -> pin
    const directMeters = Math.hypot(px - tx, pz - tz) + Math.abs(s.bendA - tx) * 0.22;
    const yards = Math.round(directMeters * METERS_TO_YARDS);

    return {
      id: idOffset + holeNum,
      courseId,
      holeInCourse: holeNum,
      name: s.name,
      par: s.par,
      yards,
      tee: { x: tx, z: tz },
      pin: { x: px, z: pz },
      greenRadius: s.greenRadius ?? (s.par === 3 ? 13 : s.par === 5 ? 14.5 : 13.5),
      fairwayPoints,
      bunkers: s.bunkers,
      water: s.water ?? [],
      hills: s.hills,
      windMph: s.windMph,
      windAngleDeg: s.windAngleDeg,
      treesSeed: seedOffset + holeNum,
      extraProps: s.extraProps,
    };
  });
}

const GOODWOOD_HOLES: HoleDef[] = [
  // Signature Holes 1–3
  {
    id: 1,
    courseId: "goodwood",
    holeInCourse: 1,
    name: "Kennels Ridge",
    par: 4,
    yards: 375,
    tee: { x: 0, z: 155 },
    pin: { x: 24, z: -158 },
    greenRadius: 13.5,
    fairwayPoints: [
      { x: 0, z: 120, width: 17 },
      { x: -4, z: 40, width: 20 },
      { x: 8, z: -50, width: 19 },
      { x: 22, z: -125, width: 16 },
    ],
    bunkers: [
      { x: -16, z: 15, rx: 7, rz: 10, rot: 0.2 },
      { x: 9, z: -146, rx: 6, rz: 8, rot: -0.3 },
      { x: 38, z: -152, rx: 6.5, rz: 7.5, rot: 0.4 },
    ],
    water: [],
    hills: [
      { x: -32, z: 75, radius: 38, height: 6.5 },
      { x: 35, z: -10, radius: 42, height: 7.2 },
      { x: -24, z: -90, radius: 36, height: 5.4 },
      { x: 24, z: -158, radius: 22, height: 2.2 },
    ],
    windMph: 6,
    windAngleDeg: 55,
    treesSeed: 101,
    extraProps: [
      { kind: "clubhouse", x: -26, z: 172, rot: 0.35, scale: 1.0 },
      { kind: "fence", x: -22, z: 145, rot: 0.1 },
      { kind: "fence", x: 22, z: 145, rot: -0.1 },
    ],
  },
  {
    id: 2,
    courseId: "goodwood",
    holeInCourse: 2,
    name: "Sussex Chalk Valley",
    par: 3,
    yards: 168,
    tee: { x: 0, z: 74 },
    pin: { x: -6, z: -72 },
    greenRadius: 13,
    fairwayPoints: [
      { x: 0, z: 40, width: 12 },
      { x: -3, z: -15, width: 13 },
      { x: -6, z: -58, width: 14 },
    ],
    bunkers: [
      { x: -20, z: -66, rx: 7.5, rz: 9, rot: 0.25 },
      { x: 11, z: -72, rx: 6.5, rz: 7.5, rot: -0.2 },
    ],
    water: [],
    hills: [
      { x: 0, z: 74, radius: 18, height: 4.5 },
      { x: 0, z: 5, radius: 28, height: -2.8 },
      { x: -6, z: -72, radius: 20, height: 1.5 },
      { x: -40, z: -20, radius: 35, height: 8.0 },
      { x: 38, z: -25, radius: 36, height: 7.5 },
    ],
    windMph: 8,
    windAngleDeg: 290,
    treesSeed: 102,
    extraProps: [{ kind: "cart", x: 14, z: 76, rot: 0.8 }],
  },
  {
    id: 3,
    courseId: "goodwood",
    holeInCourse: 3,
    name: "Goodwood Manor Long",
    par: 5,
    yards: 515,
    tee: { x: -16, z: 215 },
    pin: { x: 18, z: -215 },
    greenRadius: 14.5,
    fairwayPoints: [
      { x: -14, z: 160, width: 18 },
      { x: -22, z: 75, width: 21 },
      { x: -4, z: -15, width: 20 },
      { x: 18, z: -105, width: 19 },
      { x: 18, z: -182, width: 16 },
    ],
    bunkers: [
      { x: -2, z: 65, rx: 6.5, rz: 8.5, rot: 0.1 },
      { x: 34, z: -95, rx: 7, rz: 9, rot: -0.25 },
      { x: 3, z: -210, rx: 6, rz: 7.5, rot: 0.3 },
    ],
    water: [{ x: 34, z: -175, rx: 14, rz: 19, rot: -0.2 }],
    hills: [
      { x: -45, z: 120, radius: 42, height: 7.0 },
      { x: 38, z: 25, radius: 45, height: 8.5 },
      { x: -35, z: -135, radius: 40, height: 6.5 },
      { x: 18, z: -215, radius: 24, height: 1.8 },
    ],
    windMph: 7,
    windAngleDeg: 130,
    treesSeed: 103,
    extraProps: [{ kind: "clubhouse", x: 46, z: -226, rot: -0.6, scale: 1.1 }],
  },
  // Holes 4–12
  ...buildCourseHoles("goodwood", 3, 100, [
    {
      name: "Duke's Oak Corridor",
      par: 4,
      teeX: 12,
      pinX: -18,
      halfSpanZ: 168,
      bendA: 22,
      bendB: -10,
      bunkers: [
        { x: -4, z: 32, rx: 6.5, rz: 8.5, rot: 0.2 },
        { x: -34, z: -158, rx: 6.5, rz: 8, rot: -0.15 },
      ],
      hills: [
        { x: -36, z: 65, radius: 38, height: 7.4 },
        { x: 36, z: -45, radius: 40, height: 6.8 },
        { x: -18, z: -168, radius: 22, height: 2.2 },
      ],
      windMph: 9,
      windAngleDeg: 215,
      extraProps: [{ kind: "fence", x: -16, z: 155, rot: 0.08 }],
    },
    {
      name: "Trundle Hill Crest",
      par: 4,
      teeX: -14,
      pinX: 6,
      halfSpanZ: 152,
      bendA: -20,
      bendB: 12,
      bunkers: [
        { x: 18, z: 15, rx: 6, rz: 8, rot: -0.25 },
        { x: -9, z: -144, rx: 6, rz: 7.5, rot: 0.3 },
        { x: 21, z: -148, rx: 6, rz: 7, rot: -0.2 },
      ],
      hills: [
        { x: -14, z: 152, radius: 22, height: 5.2 },
        { x: 30, z: 50, radius: 36, height: 8.0 },
        { x: 6, z: -152, radius: 22, height: 3.1 },
      ],
      windMph: 10,
      windAngleDeg: 45,
    },
    {
      name: "Chalk Pit Carry",
      par: 3,
      teeX: 0,
      pinX: 12,
      halfSpanZ: 78,
      bendA: 4,
      bendB: 10,
      bunkers: [
        { x: 0, z: -56, rx: 8.5, rz: 5.5, rot: 0.1 },
        { x: 27, z: -76, rx: 6, rz: 7.5, rot: -0.2 },
      ],
      water: [{ x: -16, z: -18, rx: 22, rz: 14, rot: 0.12 }],
      hills: [
        { x: 0, z: 78, radius: 18, height: 4.4 },
        { x: -34, z: -20, radius: 32, height: 7.2 },
        { x: 12, z: -78, radius: 20, height: 1.8 },
      ],
      windMph: 8,
      windAngleDeg: 145,
      extraProps: [{ kind: "bridge", x: 10, z: -18, rot: 0.05 }],
    },
    {
      name: "Downs Dogleg Left",
      par: 4,
      teeX: 20,
      pinX: -24,
      halfSpanZ: 174,
      bendA: 24,
      bendB: -16,
      bunkers: [
        { x: 2, z: -10, rx: 7, rz: 9, rot: 0.18 },
        { x: -10, z: -168, rx: 6, rz: 7.5, rot: -0.3 },
      ],
      hills: [
        { x: -38, z: 95, radius: 42, height: 7.8 },
        { x: 40, z: -60, radius: 42, height: 8.4 },
        { x: -24, z: -174, radius: 24, height: 2.0 },
      ],
      windMph: 7,
      windAngleDeg: 275,
    },
    {
      name: "Flint Wall Reach",
      par: 5,
      teeX: 16,
      pinX: -14,
      halfSpanZ: 218,
      bendA: -14,
      bendB: 16,
      bunkers: [
        { x: 4, z: 75, rx: 6.5, rz: 8.5, rot: -0.2 },
        { x: -26, z: -25, rx: 7, rz: 9, rot: 0.25 },
        { x: 2, z: -210, rx: 6.5, rz: 7.5, rot: -0.2 },
      ],
      water: [{ x: -32, z: -165, rx: 14, rz: 20, rot: 0.15 }],
      hills: [
        { x: 42, z: 105, radius: 44, height: 8.2 },
        { x: -42, z: 15, radius: 44, height: 7.9 },
        { x: -14, z: -218, radius: 24, height: 2.1 },
      ],
      windMph: 9,
      windAngleDeg: 105,
      extraProps: [
        { kind: "fence", x: 32, z: 205, rot: -0.15 },
        { kind: "cart", x: -12, z: 218, rot: 0.4 },
      ],
    },
    {
      name: "South Downs Sweeper",
      par: 4,
      teeX: -18,
      pinX: 20,
      halfSpanZ: 164,
      bendA: -10,
      bendB: 22,
      bunkers: [
        { x: 8, z: 45, rx: 6.5, rz: 8.5, rot: 0.15 },
        { x: 35, z: -154, rx: 6, rz: 8, rot: -0.25 },
      ],
      hills: [
        { x: -40, z: 40, radius: 40, height: 7.6 },
        { x: 40, z: -85, radius: 38, height: 6.9 },
        { x: 20, z: -164, radius: 22, height: 2.3 },
      ],
      windMph: 11,
      windAngleDeg: 190,
    },
    {
      name: "Lavish Oak Short",
      par: 3,
      teeX: -8,
      pinX: 8,
      halfSpanZ: 66,
      bendA: 0,
      bendB: 6,
      bunkers: [
        { x: -6, z: -60, rx: 6, rz: 7.5, rot: 0.25 },
        { x: 23, z: -64, rx: 6, rz: 7.5, rot: -0.25 },
      ],
      hills: [
        { x: -8, z: 66, radius: 18, height: 3.4 },
        { x: 8, z: -66, radius: 20, height: 2.8 },
        { x: 38, z: 0, radius: 34, height: 7.2 },
      ],
      windMph: 6,
      windAngleDeg: 325,
    },
    {
      name: "Glorious Eleventh",
      par: 4,
      teeX: 0,
      pinX: -16,
      halfSpanZ: 184,
      bendA: -14,
      bendB: -22,
      bunkers: [
        { x: 14, z: 20, rx: 7, rz: 9.5, rot: -0.2 },
        { x: -32, z: -176, rx: 6.5, rz: 8, rot: 0.2 },
        { x: 0, z: -178, rx: 6, rz: 7.5, rot: -0.25 },
      ],
      water: [{ x: 22, z: -115, rx: 18, rz: 16, rot: 0.1 }],
      hills: [
        { x: -42, z: 100, radius: 40, height: 8.5 },
        { x: 40, z: -20, radius: 42, height: 7.8 },
        { x: -16, z: -184, radius: 24, height: 2.0 },
      ],
      windMph: 8,
      windAngleDeg: 70,
    },
    {
      name: "Goodwood Championship",
      par: 5,
      teeX: -10,
      pinX: 12,
      halfSpanZ: 228,
      bendA: 18,
      bendB: -12,
      bunkers: [
        { x: -6, z: 85, rx: 6.5, rz: 8.5, rot: 0.1 },
        { x: 26, z: -20, rx: 7, rz: 9, rot: -0.2 },
        { x: -4, z: -218, rx: 6.5, rz: 8, rot: 0.25 },
        { x: 28, z: -220, rx: 6, rz: 7.5, rot: -0.2 },
      ],
      water: [{ x: -28, z: -155, rx: 16, rz: 22, rot: 0.2 }],
      hills: [
        { x: -44, z: 120, radius: 44, height: 8.8 },
        { x: 44, z: 10, radius: 45, height: 9.0 },
        { x: 12, z: -228, radius: 26, height: 2.5 },
      ],
      windMph: 9,
      windAngleDeg: 245,
      extraProps: [{ kind: "clubhouse", x: 42, z: -240, rot: -0.55, scale: 1.15 }],
    },
  ]),
];

const ZANDVOORT_HOLES: HoleDef[] = [
  // Signature Holes 1–3
  {
    id: 13,
    courseId: "zandvoort",
    holeInCourse: 1,
    name: "North Sea Breeze",
    par: 4,
    yards: 392,
    tee: { x: 18, z: 165 },
    pin: { x: -22, z: -165 },
    greenRadius: 13.5,
    fairwayPoints: [
      { x: 16, z: 120, width: 16 },
      { x: 12, z: 40, width: 19 },
      { x: -6, z: -45, width: 18 },
      { x: -20, z: -130, width: 15 },
    ],
    bunkers: [
      { x: 30, z: 30, rx: 5.5, rz: 7, rot: 0.1 },
      { x: -19, z: -30, rx: 5.5, rz: 6.5, rot: -0.3 },
      { x: -7, z: -158, rx: 5.5, rz: 6.5, rot: 0.2 },
      { x: -36, z: -160, rx: 5.5, rz: 7.5, rot: -0.1 },
    ],
    water: [{ x: 64, z: -10, rx: 28, rz: 195, rot: 0.04 }],
    hills: [
      { x: -34, z: 95, radius: 36, height: 8.5 },
      { x: -42, z: -15, radius: 38, height: 9.5 },
      { x: 35, z: -90, radius: 26, height: 5.5 },
      { x: -22, z: -165, radius: 20, height: 1.8 },
    ],
    windMph: 13,
    windAngleDeg: 255,
    treesSeed: 201,
    extraProps: [{ kind: "clubhouse", x: -28, z: 182, rot: 0.25, scale: 0.95 }],
  },
  {
    id: 14,
    courseId: "zandvoort",
    holeInCourse: 2,
    name: "Kennemer Bowl",
    par: 3,
    yards: 154,
    tee: { x: 0, z: 68 },
    pin: { x: 8, z: -66 },
    greenRadius: 12.5,
    fairwayPoints: [
      { x: 0, z: 32, width: 11 },
      { x: 4, z: -18, width: 12 },
      { x: 8, z: -54, width: 13 },
    ],
    bunkers: [
      { x: -7, z: -56, rx: 5.5, rz: 6.5, rot: 0.3 },
      { x: 22, z: -62, rx: 6, rz: 7, rot: -0.25 },
      { x: 8, z: -83, rx: 8, rz: 5.5, rot: 0 },
    ],
    water: [],
    hills: [
      { x: 0, z: 68, radius: 16, height: 3.6 },
      { x: 4, z: -10, radius: 24, height: -2.2 },
      { x: -32, z: -30, radius: 30, height: 9.0 },
      { x: 36, z: -35, radius: 32, height: 8.6 },
      { x: 8, z: -108, radius: 34, height: 9.8 },
    ],
    windMph: 14,
    windAngleDeg: 110,
    treesSeed: 202,
  },
  {
    id: 15,
    courseId: "zandvoort",
    holeInCourse: 3,
    name: "Atlantic Dune Ridge",
    par: 5,
    yards: 530,
    tee: { x: 0, z: 222 },
    pin: { x: -16, z: -222 },
    greenRadius: 14,
    fairwayPoints: [
      { x: 2, z: 165, width: 16 },
      { x: 18, z: 75, width: 19 },
      { x: 4, z: -20, width: 18 },
      { x: -16, z: -115, width: 18 },
      { x: -16, z: -190, width: 15 },
    ],
    bunkers: [
      { x: 31, z: 60, rx: 6, rz: 8, rot: 0.2 },
      { x: -12, z: -15, rx: 6, rz: 7.5, rot: -0.2 },
      { x: -30, z: -125, rx: 6, rz: 8, rot: 0.15 },
      { x: -2, z: -212, rx: 6, rz: 6.5, rot: -0.3 },
    ],
    water: [{ x: 68, z: -20, rx: 32, rz: 245, rot: -0.05 }],
    hills: [
      { x: -40, z: 130, radius: 42, height: 9.2 },
      { x: -38, z: 15, radius: 40, height: 9.8 },
      { x: 28, z: -130, radius: 32, height: 7.4 },
      { x: -16, z: -222, radius: 22, height: 2.0 },
    ],
    windMph: 15,
    windAngleDeg: 225,
    treesSeed: 203,
  },
  // Holes 4–12
  ...buildCourseHoles("zandvoort", 15, 200, [
    {
      name: "Tarzan Bend",
      par: 4,
      teeX: -16,
      pinX: 20,
      halfSpanZ: 170,
      bendA: -22,
      bendB: 18,
      bunkers: [
        { x: 4, z: 20, rx: 5.5, rz: 7, rot: 0.1 },
        { x: 34, z: -158, rx: 6, rz: 7.5, rot: -0.2 },
        { x: 4, z: -164, rx: 5.5, rz: 6.5, rot: 0.2 },
      ],
      water: [{ x: 66, z: -25, rx: 28, rz: 195, rot: 0 }],
      hills: [
        { x: -42, z: 80, radius: 40, height: 9.6 },
        { x: -36, z: -70, radius: 38, height: 8.8 },
        { x: 20, z: -170, radius: 22, height: 2.1 },
      ],
      windMph: 14,
      windAngleDeg: 280,
    },
    {
      name: "Revetted Valley",
      par: 4,
      teeX: 10,
      pinX: -10,
      halfSpanZ: 156,
      bendA: 18,
      bendB: -16,
      bunkers: [
        { x: -8, z: 45, rx: 5.5, rz: 7, rot: -0.2 },
        { x: 6, z: -30, rx: 5.5, rz: 7, rot: 0.15 },
        { x: -24, z: -148, rx: 6, rz: 7, rot: 0.25 },
      ],
      hills: [
        { x: 10, z: 156, radius: 20, height: 4.5 },
        { x: -40, z: 10, radius: 38, height: 9.2 },
        { x: 42, z: -25, radius: 36, height: 8.8 },
        { x: -10, z: -156, radius: 22, height: 1.9 },
      ],
      windMph: 12,
      windAngleDeg: 95,
    },
    {
      name: "Marram Grass Reach",
      par: 5,
      teeX: -12,
      pinX: 16,
      halfSpanZ: 214,
      bendA: -20,
      bendB: 14,
      bunkers: [
        { x: -2, z: 85, rx: 6, rz: 8, rot: 0.1 },
        { x: 28, z: -25, rx: 6, rz: 7.5, rot: -0.25 },
        { x: 2, z: -206, rx: 6, rz: 7, rot: 0.2 },
      ],
      water: [{ x: 66, z: 0, rx: 28, rz: 230, rot: -0.02 }],
      hills: [
        { x: -44, z: 110, radius: 42, height: 9.8 },
        { x: -42, z: -80, radius: 42, height: 9.4 },
        { x: 16, z: -214, radius: 24, height: 2.2 },
      ],
      windMph: 15,
      windAngleDeg: 240,
    },
    {
      name: "Coastal Bluff Par 3",
      par: 3,
      teeX: 10,
      pinX: -12,
      halfSpanZ: 76,
      bendA: 0,
      bendB: -8,
      bunkers: [
        { x: -26, z: -72, rx: 6, rz: 7.5, rot: 0.2 },
        { x: 4, z: -74, rx: 5.5, rz: 7, rot: -0.2 },
        { x: -12, z: -92, rx: 7.5, rz: 5, rot: 0 },
      ],
      water: [{ x: 58, z: 0, rx: 28, rz: 110, rot: 0.05 }],
      hills: [
        { x: 10, z: 76, radius: 18, height: 5.0 },
        { x: -38, z: -15, radius: 36, height: 9.2 },
        { x: -12, z: -76, radius: 20, height: 2.0 },
      ],
      windMph: 16,
      windAngleDeg: 265,
    },
    {
      name: "Scheivlak Sweep",
      par: 4,
      teeX: 0,
      pinX: 22,
      halfSpanZ: 176,
      bendA: -14,
      bendB: 20,
      bunkers: [
        { x: -24, z: 42, rx: 6, rz: 8, rot: 0.2 },
        { x: 8, z: -168, rx: 6, rz: 7.5, rot: -0.3 },
        { x: 37, z: -170, rx: 5.5, rz: 7, rot: 0.2 },
      ],
      hills: [
        { x: -42, z: 70, radius: 40, height: 9.5 },
        { x: 42, z: -45, radius: 38, height: 8.2 },
        { x: 22, z: -176, radius: 24, height: 2.2 },
      ],
      windMph: 13,
      windAngleDeg: 315,
    },
    {
      name: "Driftwood Bunker",
      par: 4,
      teeX: 16,
      pinX: -14,
      halfSpanZ: 160,
      bendA: 12,
      bendB: -18,
      bunkers: [
        { x: -4, z: 22, rx: 6.5, rz: 8, rot: -0.2 },
        { x: 4, z: -152, rx: 6, rz: 7, rot: 0.25 },
        { x: -28, z: -154, rx: 6, rz: 7.5, rot: -0.2 },
      ],
      water: [{ x: 64, z: 0, rx: 28, rz: 185, rot: 0 }],
      hills: [
        { x: -40, z: 95, radius: 38, height: 9.0 },
        { x: -38, z: -70, radius: 36, height: 8.6 },
        { x: -14, z: -160, radius: 22, height: 1.9 },
      ],
      windMph: 14,
      windAngleDeg: 185,
    },
    {
      name: "Dutch Harbor Short",
      par: 3,
      teeX: -6,
      pinX: 6,
      halfSpanZ: 64,
      bendA: 0,
      bendB: 4,
      bunkers: [
        { x: 6, z: -46, rx: 8, rz: 5, rot: 0 },
        { x: -10, z: -64, rx: 5.5, rz: 7, rot: 0.25 },
        { x: 22, z: -64, rx: 5.5, rz: 7, rot: -0.25 },
      ],
      hills: [
        { x: -6, z: 64, radius: 18, height: 3.2 },
        { x: -36, z: -10, radius: 32, height: 8.8 },
        { x: 38, z: -15, radius: 32, height: 8.5 },
        { x: 6, z: -64, radius: 19, height: 2.0 },
      ],
      windMph: 15,
      windAngleDeg: 135,
    },
    {
      name: "Zandvoort Links Bend",
      par: 4,
      teeX: -14,
      pinX: -18,
      halfSpanZ: 182,
      bendA: 12,
      bendB: -16,
      bunkers: [
        { x: 26, z: 28, rx: 6, rz: 8, rot: 0.15 },
        { x: -32, z: -174, rx: 6, rz: 7.5, rot: 0.2 },
        { x: -3, z: -176, rx: 5.5, rz: 7, rot: -0.25 },
      ],
      water: [{ x: 64, z: 0, rx: 28, rz: 205, rot: -0.03 }],
      hills: [
        { x: -42, z: 110, radius: 42, height: 9.6 },
        { x: -40, z: -60, radius: 40, height: 9.0 },
        { x: -18, z: -182, radius: 22, height: 2.4 },
      ],
      windMph: 13,
      windAngleDeg: 295,
    },
    {
      name: "North Sea Finale",
      par: 5,
      teeX: 12,
      pinX: -12,
      halfSpanZ: 230,
      bendA: -14,
      bendB: 12,
      bunkers: [
        { x: -24, z: 80, rx: 6, rz: 8.5, rot: 0.2 },
        { x: 24, z: -20, rx: 6.5, rz: 8, rot: -0.2 },
        { x: -28, z: -222, rx: 6, rz: 7.5, rot: 0.2 },
        { x: 4, z: -222, rx: 6, rz: 7.5, rot: -0.2 },
      ],
      water: [{ x: 66, z: -10, rx: 30, rz: 255, rot: 0.02 }],
      hills: [
        { x: -44, z: 130, radius: 44, height: 9.8 },
        { x: -42, z: -40, radius: 42, height: 9.4 },
        { x: -12, z: -230, radius: 26, height: 2.3 },
      ],
      windMph: 16,
      windAngleDeg: 250,
      extraProps: [{ kind: "clubhouse", x: -36, z: -242, rot: 0.45, scale: 1.1 }],
    },
  ]),
];

const LA_HOLES: HoleDef[] = [
  // Signature Holes 1–3
  {
    id: 25,
    courseId: "la",
    holeInCourse: 1,
    name: "Barranca Canyon",
    par: 4,
    yards: 410,
    tee: { x: -10, z: 175 },
    pin: { x: 14, z: -175 },
    greenRadius: 13.5,
    fairwayPoints: [
      { x: -10, z: 130, width: 17 },
      { x: -6, z: 50, width: 20 },
      { x: 6, z: -45, width: 19 },
      { x: 14, z: -140, width: 16 },
    ],
    bunkers: [
      { x: 12, z: 32, rx: 7, rz: 9, rot: -0.2 },
      { x: -1, z: -166, rx: 7, rz: 8.5, rot: 0.35 },
      { x: 29, z: -172, rx: 6.5, rz: 8, rot: -0.25 },
    ],
    water: [{ x: -4, z: -85, rx: 42, rz: 10, rot: -0.18 }],
    hills: [
      { x: -10, z: 175, radius: 22, height: 4.8 },
      { x: -45, z: 60, radius: 44, height: 10.5 },
      { x: 46, z: -30, radius: 46, height: 11.0 },
      { x: 14, z: -175, radius: 22, height: 2.4 },
    ],
    windMph: 6,
    windAngleDeg: 40,
    treesSeed: 301,
    extraProps: [
      { kind: "clubhouse", x: -34, z: 190, rot: 0.4, scale: 1.05 },
      { kind: "bridge", x: 6, z: -85, rot: -0.18 },
    ],
  },
  {
    id: 26,
    courseId: "la",
    holeInCourse: 2,
    name: "Sunset Palms",
    par: 3,
    yards: 182,
    tee: { x: 0, z: 79 },
    pin: { x: 6, z: -78 },
    greenRadius: 14,
    fairwayPoints: [
      { x: 0, z: 52, width: 12 },
      { x: 6, z: -60, width: 14 },
    ],
    bunkers: [
      { x: -11, z: -72, rx: 6.5, rz: 8.5, rot: 0.25 },
      { x: 21, z: -82, rx: 6.5, rz: 7.5, rot: -0.2 },
    ],
    water: [{ x: 2, z: -8, rx: 48, rz: 24, rot: 0.08 }],
    hills: [
      { x: 0, z: 79, radius: 20, height: 5.5 },
      { x: -40, z: -20, radius: 38, height: 9.5 },
      { x: 42, z: -25, radius: 38, height: 9.2 },
      { x: 6, z: -78, radius: 20, height: 2.2 },
    ],
    windMph: 8,
    windAngleDeg: 315,
    treesSeed: 302,
    extraProps: [{ kind: "cart", x: -14, z: 80, rot: -0.5 }],
  },
  {
    id: 27,
    courseId: "la",
    holeInCourse: 3,
    name: "Bel-Air Summit",
    par: 5,
    yards: 540,
    tee: { x: 10, z: 228 },
    pin: { x: -18, z: -226 },
    greenRadius: 14.5,
    fairwayPoints: [
      { x: 10, z: 175, width: 18 },
      { x: 18, z: 85, width: 20 },
      { x: 2, z: -15, width: 19 },
      { x: -14, z: -110, width: 18 },
      { x: -18, z: -195, width: 16 },
    ],
    bunkers: [
      { x: 33, z: 75, rx: 7, rz: 9.5, rot: 0.15 },
      { x: -14, z: -10, rx: 6.5, rz: 8, rot: -0.2 },
      { x: -32, z: -215, rx: 6.5, rz: 8, rot: 0.25 },
      { x: -3, z: -220, rx: 6.5, rz: 7.5, rot: -0.2 },
    ],
    water: [{ x: 28, z: -145, rx: 16, rz: 22, rot: -0.2 }],
    hills: [
      { x: -45, z: 110, radius: 46, height: 11.5 },
      { x: 48, z: -40, radius: 48, height: 12.0 },
      { x: -18, z: -226, radius: 26, height: 4.5 },
    ],
    windMph: 7,
    windAngleDeg: 195,
    treesSeed: 303,
    extraProps: [{ kind: "clubhouse", x: -45, z: -242, rot: 0.5, scale: 1.15 }],
  },
  // Holes 4–12
  ...buildCourseHoles("la", 27, 300, [
    {
      name: "Wilshire Dogleg",
      par: 4,
      teeX: 16,
      pinX: -20,
      halfSpanZ: 172,
      bendA: 22,
      bendB: -14,
      bunkers: [
        { x: -2, z: 25, rx: 7, rz: 9, rot: 0.2 },
        { x: -35, z: -165, rx: 6.5, rz: 8, rot: 0.2 },
        { x: -4, z: -166, rx: 6, rz: 7.5, rot: -0.2 },
      ],
      hills: [
        { x: -46, z: 75, radius: 44, height: 10.5 },
        { x: 44, z: -35, radius: 44, height: 10.8 },
        { x: -20, z: -172, radius: 22, height: 2.3 },
      ],
      windMph: 7,
      windAngleDeg: 265,
    },
    {
      name: "Beverly Creek Carry",
      par: 4,
      teeX: -12,
      pinX: 12,
      halfSpanZ: 158,
      bendA: -16,
      bendB: 14,
      bunkers: [
        { x: 10, z: 35, rx: 6.5, rz: 8.5, rot: -0.2 },
        { x: -3, z: -150, rx: 6.5, rz: 7.5, rot: 0.3 },
      ],
      water: [{ x: 0, z: -62, rx: 46, rz: 12, rot: 0.12 }],
      hills: [
        { x: -12, z: 158, radius: 22, height: 5.0 },
        { x: 44, z: 20, radius: 42, height: 10.2 },
        { x: -42, z: -80, radius: 42, height: 9.8 },
        { x: 12, z: -158, radius: 22, height: 2.2 },
      ],
      windMph: 8,
      windAngleDeg: 55,
      extraProps: [{ kind: "bridge", x: 14, z: -62, rot: 0.12 }],
    },
    {
      name: "Hollywood Hills Ridge",
      par: 5,
      teeX: -14,
      pinX: 16,
      halfSpanZ: 222,
      bendA: 18,
      bendB: -12,
      bunkers: [
        { x: -2, z: 85, rx: 7, rz: 9, rot: 0.15 },
        { x: -24, z: -25, rx: 6.5, rz: 8.5, rot: -0.2 },
        { x: 1, z: -214, rx: 6.5, rz: 8, rot: 0.25 },
      ],
      hills: [
        { x: -48, z: 105, radius: 46, height: 11.4 },
        { x: 48, z: -30, radius: 46, height: 11.2 },
        { x: 16, z: -222, radius: 26, height: 3.4 },
      ],
      windMph: 6,
      windAngleDeg: 170,
    },
    {
      name: "Rodeo Par 3",
      par: 3,
      teeX: -6,
      pinX: 6,
      halfSpanZ: 70,
      bendA: 0,
      bendB: 4,
      bunkers: [
        { x: -10, z: -66, rx: 6.5, rz: 8, rot: 0.2 },
        { x: 22, z: -66, rx: 6.5, rz: 8, rot: -0.2 },
      ],
      hills: [
        { x: -6, z: 70, radius: 20, height: 4.8 },
        { x: -40, z: 0, radius: 36, height: 9.4 },
        { x: 40, z: 0, radius: 36, height: 9.4 },
        { x: 6, z: -70, radius: 20, height: 2.1 },
      ],
      windMph: 7,
      windAngleDeg: 295,
    },
    {
      name: "Sycamore Wash",
      par: 4,
      teeX: 14,
      pinX: 10,
      halfSpanZ: 178,
      bendA: -14,
      bendB: 16,
      bunkers: [
        { x: -26, z: 25, rx: 6.5, rz: 9, rot: 0.2 },
        { x: -5, z: -170, rx: 6.5, rz: 8, rot: -0.25 },
        { x: 26, z: -172, rx: 6, rz: 7.5, rot: 0.2 },
      ],
      water: [{ x: 30, z: -95, rx: 16, rz: 24, rot: -0.15 }],
      hills: [
        { x: -46, z: 80, radius: 44, height: 10.6 },
        { x: 46, z: -40, radius: 44, height: 10.4 },
        { x: 10, z: -178, radius: 22, height: 2.4 },
      ],
      windMph: 8,
      windAngleDeg: 115,
    },
    {
      name: "Santa Monica Sweeper",
      par: 4,
      teeX: -18,
      pinX: 18,
      halfSpanZ: 166,
      bendA: -8,
      bendB: 22,
      bunkers: [
        { x: 8, z: 42, rx: 6.5, rz: 8.5, rot: -0.15 },
        { x: 33, z: -158, rx: 6.5, rz: 8, rot: 0.2 },
      ],
      hills: [
        { x: -44, z: 65, radius: 42, height: 10.2 },
        { x: 46, z: -60, radius: 42, height: 10.5 },
        { x: 18, z: -166, radius: 22, height: 2.3 },
      ],
      windMph: 9,
      windAngleDeg: 235,
    },
    {
      name: "Canyon Crest Par 3",
      par: 3,
      teeX: 8,
      pinX: -8,
      halfSpanZ: 74,
      bendA: 0,
      bendB: -6,
      bunkers: [
        { x: -24, z: -70, rx: 6.5, rz: 8, rot: 0.25 },
        { x: 7, z: -68, rx: 6, rz: 7.5, rot: -0.2 },
      ],
      water: [{ x: 2, z: -14, rx: 46, rz: 18, rot: -0.08 }],
      hills: [
        { x: 8, z: 74, radius: 18, height: 5.2 },
        { x: -42, z: -15, radius: 38, height: 9.8 },
        { x: 42, z: -15, radius: 38, height: 9.8 },
        { x: -8, z: -74, radius: 20, height: 2.4 },
      ],
      windMph: 8,
      windAngleDeg: 350,
    },
    {
      name: "Palm Canyon Reach",
      par: 4,
      teeX: 0,
      pinX: -16,
      halfSpanZ: 186,
      bendA: 16,
      bendB: -18,
      bunkers: [
        { x: 28, z: 32, rx: 6.5, rz: 8.5, rot: 0.1 },
        { x: -31, z: -178, rx: 6.5, rz: 8, rot: 0.25 },
        { x: 0, z: -178, rx: 6, rz: 7.5, rot: -0.25 },
      ],
      hills: [
        { x: -46, z: 95, radius: 44, height: 10.8 },
        { x: 46, z: -30, radius: 44, height: 11.0 },
        { x: -16, z: -186, radius: 22, height: 2.2 },
      ],
      windMph: 7,
      windAngleDeg: 180,
    },
    {
      name: "LACC Championship",
      par: 5,
      teeX: -12,
      pinX: 14,
      halfSpanZ: 234,
      bendA: -18,
      bendB: 16,
      bunkers: [
        { x: 4, z: 85, rx: 7, rz: 9, rot: -0.15 },
        { x: -16, z: -20, rx: 6.5, rz: 8.5, rot: 0.2 },
        { x: -2, z: -224, rx: 6.5, rz: 8, rot: 0.25 },
        { x: 30, z: -224, rx: 6.5, rz: 8, rot: -0.25 },
      ],
      water: [{ x: -24, z: -145, rx: 18, rz: 24, rot: 0.15 }],
      hills: [
        { x: -48, z: 120, radius: 46, height: 11.6 },
        { x: 48, z: 10, radius: 46, height: 11.8 },
        { x: 14, z: -234, radius: 26, height: 3.2 },
      ],
      windMph: 8,
      windAngleDeg: 210,
      extraProps: [
        { kind: "clubhouse", x: 45, z: -246, rot: -0.5, scale: 1.15 },
        { kind: "bridge", x: -4, z: -145, rot: 0.15 },
      ],
    },
  ]),
];

const TOKYO_HOLES: HoleDef[] = [
  // Signature Holes 1–3
  {
    id: 37,
    courseId: "tokyo",
    holeInCourse: 1,
    name: "Sakura Crossing",
    par: 4,
    yards: 385,
    tee: { x: 0, z: 162 },
    pin: { x: -14, z: -162 },
    greenRadius: 13.5,
    fairwayPoints: [
      { x: 0, z: 115, width: 17 },
      { x: 6, z: 32, width: 19 },
      { x: -6, z: -90, width: 18 },
      { x: -14, z: -135, width: 16 },
    ],
    bunkers: [
      { x: -14, z: 25, rx: 6, rz: 8, rot: 0.15 },
      { x: 2, z: -156, rx: 6.5, rz: 7.5, rot: -0.3 },
      { x: -29, z: -158, rx: 6, rz: 7.5, rot: 0.25 },
    ],
    water: [{ x: 0, z: -38, rx: 46, rz: 14, rot: 0.05 }],
    hills: [
      { x: -38, z: 85, radius: 36, height: 6.2 },
      { x: 40, z: -10, radius: 38, height: 7.0 },
      { x: -14, z: -162, radius: 22, height: 2.0 },
    ],
    windMph: 5,
    windAngleDeg: 85,
    treesSeed: 401,
    extraProps: [
      { kind: "clubhouse", x: 28, z: 175, rot: -0.45, scale: 1.0 },
      { kind: "bridge", x: -2, z: -38, rot: 0.05 },
      { kind: "lantern", x: -14, z: 155 },
      { kind: "lantern", x: 14, z: 155 },
      { kind: "lantern", x: -27, z: -146 },
    ],
  },
  {
    id: 38,
    courseId: "tokyo",
    holeInCourse: 2,
    name: "Fuji Vista",
    par: 3,
    yards: 162,
    tee: { x: 0, z: 70 },
    pin: { x: 0, z: -70 },
    greenRadius: 13.5,
    fairwayPoints: [
      { x: 0, z: 45, width: 11 },
      { x: 0, z: -55, width: 14 },
    ],
    bunkers: [
      { x: -17, z: -68, rx: 6.5, rz: 8, rot: 0.2 },
      { x: 17, z: -68, rx: 6.5, rz: 8, rot: -0.2 },
      { x: 0, z: -87, rx: 8.5, rz: 5.5, rot: 0 },
    ],
    water: [{ x: 0, z: -4, rx: 52, rz: 24, rot: 0 }],
    hills: [
      { x: 0, z: 70, radius: 18, height: 4.2 },
      { x: -38, z: -20, radius: 35, height: 7.5 },
      { x: 38, z: -20, radius: 35, height: 7.5 },
      { x: 0, z: -70, radius: 20, height: 2.2 },
    ],
    windMph: 6,
    windAngleDeg: 340,
    treesSeed: 402,
    extraProps: [
      { kind: "lantern", x: -11, z: 66 },
      { kind: "lantern", x: 11, z: 66 },
      { kind: "bridge", x: 24, z: -4, rot: 0.1 },
    ],
  },
  {
    id: 39,
    courseId: "tokyo",
    holeInCourse: 3,
    name: "Kasumigaseki Finale",
    par: 5,
    yards: 525,
    tee: { x: -12, z: 220 },
    pin: { x: 14, z: -220 },
    greenRadius: 14.5,
    fairwayPoints: [
      { x: -12, z: 168, width: 18 },
      { x: -18, z: 80, width: 20 },
      { x: 4, z: -15, width: 19 },
      { x: 18, z: -105, width: 18 },
      { x: 14, z: -188, width: 16 },
    ],
    bunkers: [
      { x: -32, z: 72, rx: 6.5, rz: 8.5, rot: 0.2 },
      { x: 20, z: -10, rx: 6.5, rz: 8, rot: -0.25 },
      { x: -1, z: -214, rx: 6.5, rz: 7.5, rot: 0.3 },
      { x: 30, z: -214, rx: 6.5, rz: 7.5, rot: -0.25 },
    ],
    water: [
      { x: 24, z: 105, rx: 18, rz: 24, rot: -0.1 },
      { x: -24, z: -155, rx: 22, rz: 28, rot: 0.15 },
    ],
    hills: [
      { x: -46, z: 125, radius: 42, height: 8.0 },
      { x: 45, z: 20, radius: 44, height: 8.5 },
      { x: -42, z: -70, radius: 40, height: 7.8 },
      { x: 14, z: -220, radius: 24, height: 2.5 },
    ],
    windMph: 8,
    windAngleDeg: 210,
    treesSeed: 403,
    extraProps: [
      { kind: "clubhouse", x: 44, z: -234, rot: -0.5, scale: 1.15 },
      { kind: "lantern", x: -3, z: -230 },
      { kind: "lantern", x: 31, z: -230 },
    ],
  },
  // Holes 4–12
  ...buildCourseHoles("tokyo", 39, 400, [
    {
      name: "Koi Pond Bend",
      par: 4,
      teeX: 14,
      pinX: -16,
      halfSpanZ: 168,
      bendA: 18,
      bendB: -14,
      bunkers: [
        { x: -4, z: 22, rx: 6, rz: 8, rot: 0.15 },
        { x: -31, z: -160, rx: 6.5, rz: 7.5, rot: 0.2 },
      ],
      water: [{ x: 20, z: -98, rx: 20, rz: 22, rot: -0.1 }],
      hills: [
        { x: -40, z: 85, radius: 38, height: 7.2 },
        { x: 40, z: -25, radius: 38, height: 7.5 },
        { x: -16, z: -168, radius: 22, height: 2.1 },
      ],
      windMph: 6,
      windAngleDeg: 135,
      extraProps: [
        { kind: "bridge", x: 6, z: -98, rot: -0.1 },
        { kind: "lantern", x: 26, z: 160 },
      ],
    },
    {
      name: "Lantern Walk",
      par: 4,
      teeX: -14,
      pinX: 12,
      halfSpanZ: 154,
      bendA: -18,
      bendB: 16,
      bunkers: [
        { x: 8, z: 26, rx: 6, rz: 8, rot: -0.2 },
        { x: -3, z: -146, rx: 6, rz: 7.5, rot: 0.25 },
        { x: 27, z: -148, rx: 6, rz: 7.5, rot: -0.25 },
      ],
      hills: [
        { x: -40, z: 50, radius: 36, height: 7.0 },
        { x: 40, z: -50, radius: 38, height: 7.4 },
        { x: 12, z: -154, radius: 22, height: 2.2 },
      ],
      windMph: 5,
      windAngleDeg: 35,
      extraProps: [
        { kind: "lantern", x: -24, z: 146 },
        { kind: "lantern", x: -4, z: 146 },
        { kind: "lantern", x: 12, z: -172 },
      ],
    },
    {
      name: "Cedar Valley",
      par: 5,
      teeX: 12,
      pinX: -14,
      halfSpanZ: 218,
      bendA: -14,
      bendB: 16,
      bunkers: [
        { x: -26, z: 75, rx: 6.5, rz: 8.5, rot: 0.2 },
        { x: 26, z: -20, rx: 6.5, rz: 8, rot: -0.2 },
        { x: 1, z: -210, rx: 6, rz: 7.5, rot: -0.25 },
      ],
      water: [{ x: 0, z: -135, rx: 46, rz: 14, rot: 0.06 }],
      hills: [
        { x: 44, z: 105, radius: 42, height: 8.4 },
        { x: -44, z: -10, radius: 42, height: 8.2 },
        { x: -14, z: -218, radius: 24, height: 2.2 },
      ],
      windMph: 7,
      windAngleDeg: 255,
      extraProps: [{ kind: "bridge", x: 4, z: -135, rot: 0.06 }],
    },
    {
      name: "Imperial Par 3",
      par: 3,
      teeX: 6,
      pinX: -8,
      halfSpanZ: 68,
      bendA: 0,
      bendB: -4,
      bunkers: [
        { x: -23, z: -66, rx: 6, rz: 7.5, rot: 0.2 },
        { x: 7, z: -66, rx: 6, rz: 7.5, rot: -0.2 },
      ],
      water: [{ x: 2, z: -8, rx: 48, rz: 18, rot: -0.05 }],
      hills: [
        { x: 6, z: 68, radius: 18, height: 4.5 },
        { x: -38, z: -15, radius: 34, height: 7.6 },
        { x: 38, z: -15, radius: 34, height: 7.6 },
        { x: -8, z: -68, radius: 20, height: 2.0 },
      ],
      windMph: 6,
      windAngleDeg: 165,
      extraProps: [
        { kind: "bridge", x: -16, z: -8, rot: -0.05 },
        { kind: "lantern", x: -4, z: 62 },
        { kind: "lantern", x: 16, z: 62 },
      ],
    },
    {
      name: "Red Bridge Reach",
      par: 4,
      teeX: -12,
      pinX: 16,
      halfSpanZ: 176,
      bendA: 12,
      bendB: 16,
      bunkers: [
        { x: -10, z: 24, rx: 6.5, rz: 8.5, rot: 0.15 },
        { x: 1, z: -168, rx: 6, rz: 7.5, rot: 0.25 },
        { x: 31, z: -170, rx: 6, rz: 7.5, rot: -0.2 },
      ],
      water: [{ x: -2, z: -55, rx: 48, rz: 16, rot: 0.08 }],
      hills: [
        { x: -42, z: 95, radius: 40, height: 7.8 },
        { x: 42, z: -30, radius: 40, height: 8.0 },
        { x: 16, z: -176, radius: 22, height: 2.3 },
      ],
      windMph: 6,
      windAngleDeg: 290,
      extraProps: [
        { kind: "bridge", x: 12, z: -55, rot: 0.08 },
        { kind: "bridge", x: -18, z: -55, rot: 0.08 },
      ],
    },
    {
      name: "Cherry Blossom Sweep",
      par: 4,
      teeX: 18,
      pinX: -18,
      halfSpanZ: 164,
      bendA: 10,
      bendB: -20,
      bunkers: [
        { x: -8, z: 36, rx: 6, rz: 8, rot: -0.15 },
        { x: -33, z: -156, rx: 6, rz: 7.5, rot: 0.2 },
      ],
      hills: [
        { x: 42, z: 75, radius: 38, height: 7.4 },
        { x: -42, z: -55, radius: 38, height: 7.8 },
        { x: -18, z: -164, radius: 22, height: 2.1 },
      ],
      windMph: 5,
      windAngleDeg: 65,
      extraProps: [
        { kind: "lantern", x: 8, z: 158 },
        { kind: "lantern", x: 28, z: 158 },
      ],
    },
    {
      name: "Shogun's Bunker",
      par: 4,
      teeX: 0,
      pinX: 10,
      halfSpanZ: 182,
      bendA: -14,
      bendB: 14,
      bunkers: [
        { x: 16, z: 22, rx: 6.5, rz: 8.5, rot: -0.2 },
        { x: -10, z: -164, rx: 8.5, rz: 6, rot: 0.1 },
        { x: 26, z: -174, rx: 6, rz: 7.5, rot: -0.25 },
      ],
      water: [{ x: -24, z: -110, rx: 16, rz: 22, rot: 0.1 }],
      hills: [
        { x: -42, z: 95, radius: 40, height: 8.0 },
        { x: 42, z: -30, radius: 40, height: 8.2 },
        { x: 10, z: -182, radius: 22, height: 2.4 },
      ],
      windMph: 7,
      windAngleDeg: 205,
    },
    {
      name: "Zen Garden Par 3",
      par: 3,
      teeX: -8,
      pinX: 8,
      halfSpanZ: 74,
      bendA: 0,
      bendB: 6,
      bunkers: [
        { x: 8, z: -56, rx: 8, rz: 5.5, rot: 0 },
        { x: -7, z: -72, rx: 6, rz: 7, rot: 0.2 },
        { x: 23, z: -72, rx: 6, rz: 7, rot: -0.2 },
      ],
      hills: [
        { x: -8, z: 74, radius: 18, height: 4.0 },
        { x: -38, z: 0, radius: 34, height: 7.4 },
        { x: 38, z: 0, radius: 34, height: 7.4 },
        { x: 8, z: -74, radius: 20, height: 2.2 },
      ],
      windMph: 5,
      windAngleDeg: 310,
      extraProps: [
        { kind: "lantern", x: -18, z: 70 },
        { kind: "lantern", x: 2, z: 70 },
      ],
    },
    {
      name: "Tokyo Championship Finale",
      par: 5,
      teeX: 10,
      pinX: -12,
      halfSpanZ: 232,
      bendA: 16,
      bendB: -14,
      bunkers: [
        { x: -6, z: 85, rx: 6.5, rz: 8.5, rot: 0.15 },
        { x: 14, z: -15, rx: 6.5, rz: 8.5, rot: -0.2 },
        { x: -28, z: -224, rx: 6.5, rz: 8, rot: 0.25 },
        { x: 4, z: -224, rx: 6.5, rz: 8, rot: -0.25 },
      ],
      water: [
        { x: -26, z: 105, rx: 18, rz: 24, rot: 0.12 },
        { x: 24, z: -150, rx: 20, rz: 26, rot: -0.12 },
      ],
      hills: [
        { x: -46, z: 125, radius: 44, height: 8.6 },
        { x: 46, z: 15, radius: 44, height: 8.8 },
        { x: -12, z: -232, radius: 26, height: 2.6 },
      ],
      windMph: 8,
      windAngleDeg: 195,
      extraProps: [
        { kind: "clubhouse", x: -44, z: -244, rot: 0.45, scale: 1.15 },
        { kind: "bridge", x: 6, z: -150, rot: -0.12 },
        { kind: "lantern", x: -28, z: -242 },
        { kind: "lantern", x: 4, z: -242 },
      ],
    },
  ]),
];

const FLORIDA_HOLES: HoleDef[] = buildCourseHoles("florida", 48, 500, [
  {
    name: "Sawgrass Opening",
    par: 4,
    teeX: -12,
    pinX: 12,
    halfSpanZ: 162,
    bendA: -14,
    bendB: 16,
    bunkers: [
      { x: 10, z: 32, rx: 6.5, rz: 8.5, rot: -0.2 },
      { x: -3, z: -154, rx: 6, rz: 7.5, rot: 0.2 },
      { x: 27, z: -156, rx: 6.5, rz: 8, rot: -0.25 },
    ],
    water: [{ x: 28, z: -45, rx: 18, rz: 36, rot: -0.08 }],
    hills: [
      { x: -40, z: 75, radius: 36, height: 5.4 },
      { x: 42, z: -90, radius: 34, height: 5.2 },
      { x: 12, z: -162, radius: 22, height: 1.8 },
    ],
    windMph: 7,
    windAngleDeg: 115,
    extraProps: [
      { kind: "clubhouse", x: -42, z: 174, rot: 0.35, scale: 1.15 },
      { kind: "fence", x: -24, z: 168, rot: 0.2 },
    ],
  },
  {
    name: "Palmetto Corridor",
    par: 5,
    teeX: 10,
    pinX: -16,
    halfSpanZ: 222,
    bendA: 24,
    bendB: -12,
    bunkers: [
      { x: -12, z: 78, rx: 7, rz: 9, rot: 0.15 },
      { x: 18, z: -15, rx: 7, rz: 8.5, rot: -0.2 },
      { x: -31, z: -214, rx: 6.5, rz: 8, rot: 0.25 },
    ],
    water: [{ x: -26, z: -115, rx: 20, rz: 38, rot: 0.1 }],
    hills: [
      { x: 46, z: 110, radius: 40, height: 6.2 },
      { x: -44, z: 10, radius: 38, height: 5.8 },
      { x: -16, z: -222, radius: 24, height: 2.0 },
    ],
    windMph: 8,
    windAngleDeg: 245,
    extraProps: [{ kind: "bridge", x: -8, z: -115, rot: 0.1 }],
  },
  {
    name: "Pelican Lagoon Par 3",
    par: 3,
    teeX: -8,
    pinX: 8,
    halfSpanZ: 72,
    bendA: 0,
    bendB: 4,
    bunkers: [
      { x: -7, z: -70, rx: 6, rz: 7.5, rot: 0.2 },
      { x: 24, z: -68, rx: 6, rz: 8, rot: -0.2 },
    ],
    water: [{ x: 0, z: -6, rx: 48, rz: 20, rot: -0.05 }],
    hills: [
      { x: -8, z: 72, radius: 18, height: 3.4 },
      { x: -38, z: -12, radius: 32, height: 5.8 },
      { x: 38, z: -12, radius: 32, height: 5.8 },
      { x: 8, z: -72, radius: 20, height: 2.0 },
    ],
    windMph: 9,
    windAngleDeg: 195,
    extraProps: [{ kind: "bridge", x: -18, z: -6, rot: -0.05 }],
  },
  {
    name: "Gator Marsh Bend",
    par: 4,
    teeX: 14,
    pinX: -14,
    halfSpanZ: 172,
    bendA: 12,
    bendB: -22,
    bunkers: [
      { x: -8, z: 36, rx: 6.5, rz: 8, rot: 0.15 },
      { x: 2, z: -164, rx: 6, rz: 7.5, rot: -0.2 },
    ],
    water: [{ x: 24, z: -82, rx: 22, rz: 40, rot: -0.1 }],
    hills: [
      { x: -42, z: 85, radius: 38, height: 5.6 },
      { x: 44, z: -20, radius: 38, height: 6.0 },
      { x: -14, z: -172, radius: 22, height: 1.9 },
    ],
    windMph: 7,
    windAngleDeg: 75,
    extraProps: [{ kind: "bridge", x: 5, z: -82, rot: -0.1 }],
  },
  {
    name: "Mangrove Narrows",
    par: 4,
    teeX: -10,
    pinX: 10,
    halfSpanZ: 158,
    bendA: -16,
    bendB: 16,
    bunkers: [
      { x: 10, z: 22, rx: 6.5, rz: 8.5, rot: -0.18 },
      { x: -12, z: -48, rx: 6, rz: 8, rot: 0.18 },
      { x: -6, z: -150, rx: 6, rz: 7.5, rot: 0.22 },
      { x: 26, z: -150, rx: 6, rz: 7.5, rot: -0.22 },
    ],
    water: [{ x: -28, z: 45, rx: 16, rz: 32, rot: 0.08 }],
    hills: [
      { x: 40, z: 65, radius: 36, height: 5.6 },
      { x: -40, z: -55, radius: 36, height: 6.0 },
      { x: 10, z: -158, radius: 22, height: 2.0 },
    ],
    windMph: 6,
    windAngleDeg: 315,
  },
  {
    name: "Emerald Cay",
    par: 4,
    teeX: 0,
    pinX: 16,
    halfSpanZ: 180,
    bendA: -14,
    bendB: 14,
    bunkers: [
      { x: 14, z: 28, rx: 6.5, rz: 8.5, rot: -0.15 },
      { x: 32, z: -170, rx: 6, rz: 8, rot: -0.2 },
    ],
    water: [{ x: -20, z: -128, rx: 24, rz: 32, rot: 0.08 }],
    hills: [
      { x: -42, z: 95, radius: 38, height: 5.8 },
      { x: 44, z: -25, radius: 40, height: 6.4 },
      { x: 16, z: -180, radius: 22, height: 2.1 },
    ],
    windMph: 8,
    windAngleDeg: 145,
    extraProps: [{ kind: "bridge", x: 1, z: -128, rot: 0.08 }],
  },
  {
    name: "Biscayne Breeze Par 3",
    par: 3,
    teeX: 8,
    pinX: -10,
    halfSpanZ: 76,
    bendA: 4,
    bendB: -4,
    bunkers: [
      { x: -10, z: -58, rx: 9, rz: 5.5, rot: 0 },
      { x: 6, z: -74, rx: 6, rz: 7, rot: -0.2 },
    ],
    water: [{ x: -30, z: -36, rx: 14, rz: 32, rot: 0.1 }],
    hills: [
      { x: 8, z: 76, radius: 18, height: 3.6 },
      { x: 38, z: -5, radius: 32, height: 5.6 },
      { x: -10, z: -76, radius: 20, height: 2.0 },
    ],
    windMph: 10,
    windAngleDeg: 265,
  },
  {
    name: "Everglades Stretch",
    par: 5,
    teeX: -14,
    pinX: 16,
    halfSpanZ: 234,
    bendA: 18,
    bendB: -16,
    bunkers: [
      { x: -4, z: 88, rx: 7, rz: 9, rot: 0.15 },
      { x: -28, z: -24, rx: 6.5, rz: 8.5, rot: 0.2 },
      { x: 1, z: -226, rx: 6.5, rz: 8, rot: 0.22 },
      { x: 31, z: -226, rx: 6.5, rz: 8, rot: -0.22 },
    ],
    water: [
      { x: 30, z: 65, rx: 16, rz: 34, rot: -0.08 },
      { x: -24, z: -142, rx: 22, rz: 34, rot: 0.12 },
    ],
    hills: [
      { x: -46, z: 120, radius: 42, height: 6.4 },
      { x: 46, z: -25, radius: 42, height: 6.8 },
      { x: 16, z: -234, radius: 25, height: 2.2 },
    ],
    windMph: 8,
    windAngleDeg: 55,
    extraProps: [{ kind: "bridge", x: -4, z: -142, rot: 0.12 }],
  },
  {
    name: "Coral Sand Reach",
    par: 4,
    teeX: 12,
    pinX: -12,
    halfSpanZ: 166,
    bendA: -14,
    bendB: 10,
    bunkers: [
      { x: 18, z: 18, rx: 7.5, rz: 12, rot: -0.15 },
      { x: -18, z: -42, rx: 7.5, rz: 12, rot: 0.15 },
      { x: -27, z: -158, rx: 6, rz: 7.5, rot: 0.2 },
      { x: 3, z: -158, rx: 6, rz: 7.5, rot: -0.2 },
    ],
    hills: [
      { x: -40, z: 75, radius: 38, height: 5.5 },
      { x: 42, z: -45, radius: 38, height: 6.0 },
      { x: -12, z: -166, radius: 22, height: 2.1 },
    ],
    windMph: 7,
    windAngleDeg: 170,
  },
  {
    name: "Cypress Crossing",
    par: 4,
    teeX: -10,
    pinX: 14,
    halfSpanZ: 174,
    bendA: 12,
    bendB: 16,
    bunkers: [
      { x: -10, z: 32, rx: 6.5, rz: 8, rot: 0.15 },
      { x: 29, z: -166, rx: 6.5, rz: 8, rot: -0.25 },
    ],
    water: [{ x: 0, z: -58, rx: 46, rz: 16, rot: 0.06 }],
    hills: [
      { x: -42, z: 95, radius: 38, height: 6.0 },
      { x: 44, z: -20, radius: 38, height: 6.2 },
      { x: 14, z: -174, radius: 22, height: 2.0 },
    ],
    windMph: 6,
    windAngleDeg: 290,
    extraProps: [
      { kind: "bridge", x: 14, z: -58, rot: 0.06 },
      { kind: "bridge", x: -14, z: -58, rot: 0.06 },
    ],
  },
  {
    name: "Island Green Iconic",
    par: 3,
    teeX: 0,
    pinX: 0,
    halfSpanZ: 68,
    bendA: 0,
    bendB: 0,
    greenRadius: 13.5,
    bunkers: [{ x: -10, z: -76, rx: 5.5, rz: 4.5, rot: 0.25 }],
    water: [
      { x: 0, z: -12, rx: 48, rz: 30, rot: 0 },
      { x: -33, z: -68, rx: 16, rz: 36, rot: 0 },
      { x: 33, z: -68, rx: 16, rz: 36, rot: 0 },
      { x: 0, z: -104, rx: 42, rz: 18, rot: 0 },
    ],
    hills: [
      { x: 0, z: 68, radius: 18, height: 3.2 },
      { x: -42, z: -10, radius: 30, height: 5.5 },
      { x: 42, z: -10, radius: 30, height: 5.5 },
      { x: 0, z: -68, radius: 18, height: 2.2 },
    ],
    windMph: 9,
    windAngleDeg: 130,
    extraProps: [{ kind: "bridge", x: 15, z: -56, rot: -0.35 }],
  },
  {
    name: "Florida Bay Finale",
    par: 5,
    teeX: 12,
    pinX: -12,
    halfSpanZ: 236,
    bendA: 16,
    bendB: -18,
    bunkers: [
      { x: -6, z: 88, rx: 7, rz: 8.5, rot: 0.15 },
      { x: 14, z: -10, rx: 6.5, rz: 8.5, rot: -0.2 },
      { x: -28, z: -228, rx: 6.5, rz: 8, rot: 0.25 },
      { x: 4, z: -228, rx: 6.5, rz: 8, rot: -0.25 },
    ],
    water: [
      { x: -26, z: 95, rx: 18, rz: 28, rot: 0.1 },
      { x: 26, z: -145, rx: 22, rz: 34, rot: -0.1 },
    ],
    hills: [
      { x: -46, z: 125, radius: 44, height: 6.6 },
      { x: 46, z: 10, radius: 44, height: 6.8 },
      { x: -12, z: -236, radius: 26, height: 2.4 },
    ],
    windMph: 8,
    windAngleDeg: 215,
    extraProps: [
      { kind: "clubhouse", x: -44, z: -248, rot: 0.45, scale: 1.2 },
      { kind: "bridge", x: 5, z: -145, rot: -0.1 },
      { kind: "fence", x: -24, z: -246, rot: -0.15 },
    ],
  },
]);

export const GOLF3D_HOLES: HoleDef[] = [
  ...GOODWOOD_HOLES,
  ...ZANDVOORT_HOLES,
  ...LA_HOLES,
  ...TOKYO_HOLES,
  ...FLORIDA_HOLES,
];

export const COURSE_LIST: CourseVisualTheme[] = [
  COURSE_THEMES.goodwood,
  COURSE_THEMES.zandvoort,
  COURSE_THEMES.la,
  COURSE_THEMES.tokyo,
  COURSE_THEMES.florida,
];

export function clampHoleCount(count: number): number {
  const n = Math.round(Number(count) || 12);
  return Math.max(3, Math.min(12, n));
}

export function getHolesForSelection(
  selection: CourseId | "tour12",
  holeCount = 12
): HoleDef[] {
  const count = clampHoleCount(holeCount);
  if (selection === "tour12") {
    // Interleave across all 4 courses so any 3..12 hole World Tour samples all regions cleanly
    const byCourse = COURSE_LIST.map((c) => GOLF3D_HOLES.filter((h) => h.courseId === c.id));
    const mixed: HoleDef[] = [];
    for (let i = 0; i < 12; i++) {
      for (const arr of byCourse) {
        if (arr[i]) mixed.push(arr[i]);
      }
    }
    return mixed.slice(0, count);
  }
  return GOLF3D_HOLES.filter((h) => h.courseId === selection).slice(0, count);
}

// Helper: distance from point (x,z) to line segment (ax,az)-(bx,bz)
function distToSeg(x: number, z: number, ax: number, az: number, bx: number, bz: number): { dist: number; t: number } {
  const dx = bx - ax;
  const dz = bz - az;
  const lenSq = dx * dx + dz * dz;
  if (lenSq < 1e-6) return { dist: Math.hypot(x - ax, z - az), t: 0 };
  const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / lenSq));
  const px = ax + t * dx;
  const pz = az + t * dz;
  return { dist: Math.hypot(x - px, z - pz), t };
}

function rotatedEllipseDistSq(
  x: number,
  z: number,
  cx: number,
  cz: number,
  rx: number,
  rz: number,
  rot = 0
): number {
  const dx = x - cx;
  const dz = z - cz;
  const c = Math.cos(-rot);
  const s = Math.sin(-rot);
  const lx = dx * c - dz * s;
  const lz = dx * s + dz * c;
  return (lx * lx) / (rx * rx) + (lz * lz) / (rz * rz);
}

export interface TerrainSample {
  height: number;
  surface: TerrainSurface;
  normalX: number;
  normalZ: number;
}

export function sampleRawHeightAndSurface(
  hole: HoleDef,
  x: number,
  z: number
): { height: number; surface: TerrainSurface } {
  // Base gentle undulation
  let h =
    Math.sin(x * 0.032 + hole.id * 1.1) * Math.cos(z * 0.025) * 0.9 +
    Math.sin(x * 0.075 - z * 0.04) * 0.35;

  // Course hills & mounds
  for (const hill of hole.hills) {
    const d2 = (x - hill.x) ** 2 + (z - hill.z) ** 2;
    const r2 = hill.radius * hill.radius;
    if (d2 < r2) {
      const k = 1 - d2 / r2;
      h += hill.height * k * k;
    }
  }

  // Peripheral gentle framing hills outside main corridor
  const corrDist = Math.abs(x);
  if (corrDist > 52) {
    h += Math.min(18, ((corrDist - 52) / 14) ** 1.45 * 2.4);
  }

  let surface: TerrainSurface = "rough";

  // Fairway spline corridor
  for (let i = 0; i < hole.fairwayPoints.length - 1; i++) {
    const a = hole.fairwayPoints[i];
    const b = hole.fairwayPoints[i + 1];
    const { dist, t } = distToSeg(x, z, a.x, a.z, b.x, b.z);
    const w = a.width + (b.width - a.width) * t;
    if (dist <= w) {
      surface = "fairway";
      break;
    }
  }

  // Tee pad flattening
  const teeDist = Math.hypot(x - hole.tee.x, z - hole.tee.z);
  if (teeDist <= 7.5) {
    surface = "tee";
    // smooth flat tee box
    const baseTeeH = hole.hills
      .filter((hi) => Math.hypot(hole.tee.x - hi.x, hole.tee.z - hi.z) < hi.radius)
      .reduce((acc, hi) => {
        const k = 1 - ((hole.tee.x - hi.x) ** 2 + (hole.tee.z - hi.z) ** 2) / (hi.radius * hi.radius);
        return acc + hi.height * k * k;
      }, 0.25);
    const blend = Math.max(0, 1 - Math.max(0, teeDist - 4) / 3.5);
    h = h * (1 - blend) + baseTeeH * blend;
  }

  // Putting green plateau (gentle readable breaks)
  const greenDist = Math.hypot(x - hole.pin.x, z - hole.pin.z);
  if (greenDist <= hole.greenRadius) {
    surface = "green";
    // Subtle green break
    h += Math.sin((x - hole.pin.x) * 0.22 + hole.id) * 0.14;
  }

  // Sand bunkers (smooth depression)
  for (const b of hole.bunkers) {
    const ed = rotatedEllipseDistSq(x, z, b.x, b.z, b.rx, b.rz, b.rot);
    if (ed < 1.15) {
      const k = Math.max(0, 1 - ed / 1.15);
      h -= 1.35 * k;
      if (ed <= 1.0) surface = "bunker";
    }
  }

  // Water hazards (basins below y = -0.75)
  for (const w of hole.water) {
    const ed = rotatedEllipseDistSq(x, z, w.x, w.z, w.rx, w.rz, w.rot);
    if (ed < 1.25) {
      const k = Math.max(0, 1 - ed / 1.25);
      h = Math.min(h, 0.4) - 2.35 * k;
      if (ed <= 1.02) surface = "water";
    }
  }

  return { height: h, surface };
}

export function sampleTerrain(hole: HoleDef, x: number, z: number): TerrainSample {
  const { height, surface } = sampleRawHeightAndSurface(hole, x, z);
  const eps = 0.45;
  const hx = sampleRawHeightAndSurface(hole, x + eps, z).height;
  const hz = sampleRawHeightAndSurface(hole, x, z + eps).height;
  const dx = (hx - height) / eps;
  const dz = (hz - height) / eps;
  const invLen = 1 / Math.hypot(-dx, 1, -dz);
  return {
    height,
    surface,
    normalX: -dx * invLen,
    normalZ: -dz * invLen,
  };
}

export function waterLevelForHole(hole: HoleDef, w: WaterZoneDef): number {
  const edge = sampleRawHeightAndSurface(hole, w.x + w.rx * 0.92, w.z).height;
  return edge - 0.12;
}

export function recommendClub(distMeters: number, surface: TerrainSurface): ClubId {
  if (surface === "green") return "putter";
  if (surface === "bunker") return "sw";
  const yds = distMeters * METERS_TO_YARDS;
  if (surface === "tee" && yds >= 235) return "driver";
  if (yds >= 225) return "3wood";
  if (yds >= 185) return "4hybrid";
  if (yds >= 145) return "7iron";
  if (yds >= 112) return "9iron";
  if (yds >= 80) return "pw";
  if (yds >= 24) return "sw";
  return "putter";
}
