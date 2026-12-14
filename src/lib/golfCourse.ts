export const GOLF_W = 620;
export const GOLF_H = 380;
export const GOLF_R = 7;
export const GOLF_HOLE_R = 11.5;
export const GOLF_HOLES = 18;
export const GOLF_MAX_SPEED = 11.5;
export const GOLF_WALL_PAD = 10;

export interface GolfWall { x: number; y: number; w: number; h: number; }
export interface GolfSlider extends GolfWall { axis: "x" | "y"; min: number; max: number; speed: number; phase?: number; }
export interface GolfSpinner { x: number; y: number; len: number; blades: number; speed: number; phase?: number; }
export interface GolfBumper { x: number; y: number; r: number; axis?: "x" | "y"; min?: number; max?: number; vx?: number; vy?: number; }
export interface GolfBoost extends GolfWall { dx: number; dy: number; }

export interface GolfHoleDef {
  name: string;
  par: number;
  tee: { x: number; y: number };
  hole: { x: number; y: number };
  walls: GolfWall[];
  sliders: GolfSlider[];
  spinners: GolfSpinner[];
  bumpers: GolfBumper[];
  sand: GolfWall[];
  water: GolfWall[];
  boosts: GolfBoost[];
}

export interface GolfBallSkin {
  id: string;
  name: string;
  value: string;
  pattern: string;
  alt?: string;
}

export interface GolfCourseTheme {
  id: string;
  name: string;
  turfA: string;
  turfB: string;
  border: string;
  wallFill: string;
  wallStroke: string;
  sandFill: string;
  sandStroke: string;
  waterFill: string;
  waterStroke: string;
  flagColor: string;
  bumperFill: string;
  decorKind: "seaside" | "neon" | "sakura" | "canyon" | "alpine" | "royal" | "crystal";
}

export const GOLF_COURSE_THEMES: Record<string, GolfCourseTheme> = {
  golf_theme_default: {
    id: "golf_theme_default",
    name: "Seaside Pier Links",
    turfA: "#2bc468",
    turfB: "rgba(255,255,255,0.11)",
    border: "#38bdf8",
    wallFill: "#e2e8f0",
    wallStroke: "#0284c7",
    sandFill: "#fde68a",
    sandStroke: "#d97706",
    waterFill: "#06b6d4",
    waterStroke: "#e0f2fe",
    flagColor: "#f43f5e",
    bumperFill: "#fb923c",
    decorKind: "seaside",
  },
  golf_theme_sakura: {
    id: "golf_theme_sakura",
    name: "Cherry Blossom Garden",
    turfA: "#162d24",
    turfB: "rgba(255, 138, 209, 0.05)",
    border: "#ff8ad1",
    wallFill: "#3c1d2e",
    wallStroke: "#fbcfe8",
    sandFill: "#e5d3b3",
    sandStroke: "#b69870",
    waterFill: "#0e4d64",
    waterStroke: "#7dd3fc",
    flagColor: "#ff4fa3",
    bumperFill: "#f472b6",
    decorKind: "sakura",
  },
  golf_theme_sunset: {
    id: "golf_theme_sunset",
    name: "Desert Canyon Resort",
    turfA: "#5a2d14",
    turfB: "rgba(251, 191, 36, 0.06)",
    border: "#fbbf24",
    wallFill: "#7c2d12",
    wallStroke: "#fde68a",
    sandFill: "#eab308",
    sandStroke: "#a16207",
    waterFill: "#0c4a6e",
    waterStroke: "#38bdf8",
    flagColor: "#ef4444",
    bumperFill: "#f97316",
    decorKind: "canyon",
  },
  golf_theme_frost: {
    id: "golf_theme_frost",
    name: "Alpine Ice Glade",
    turfA: "#0c2942",
    turfB: "rgba(186, 230, 253, 0.07)",
    border: "#bae6fd",
    wallFill: "#1e3a5f",
    wallStroke: "#e0f2fe",
    sandFill: "#cbd5e1",
    sandStroke: "#94a3b8",
    waterFill: "#0369a1",
    waterStroke: "#e0f2fe",
    flagColor: "#38bdf8",
    bumperFill: "#7dd3fc",
    decorKind: "alpine",
  },
  golf_theme_royal: {
    id: "golf_theme_royal",
    name: "Championship Emerald",
    turfA: "#064e3b",
    turfB: "rgba(250, 204, 21, 0.05)",
    border: "#facc15",
    wallFill: "#1e293b",
    wallStroke: "#fde047",
    sandFill: "#d6b87c",
    sandStroke: "#92703a",
    waterFill: "#0f3f6c",
    waterStroke: "#60a5fa",
    flagColor: "#facc15",
    bumperFill: "#eab308",
    decorKind: "royal",
  },
  ltd_diamond_golf_theme: {
    id: "ltd_diamond_golf_theme",
    name: "Crystal Sky Course Decor",
    turfA: "#082f49",
    turfB: "rgba(56, 189, 248, 0.1)",
    border: "#38bdf8",
    wallFill: "#172554",
    wallStroke: "#bae6fd",
    sandFill: "#ddd6fe",
    sandStroke: "#8b5cf6",
    waterFill: "#1e1b4b",
    waterStroke: "#67e8f9",
    flagColor: "#c084fc",
    bumperFill: "#38bdf8",
    decorKind: "crystal",
  },
};

export function getGolfCourseTheme(id?: string): GolfCourseTheme {
  return (id && GOLF_COURSE_THEMES[id]) || GOLF_COURSE_THEMES.golf_theme_default;
}

export function buildHole(idx: number): GolfHoleDef {
  const H = GOLF_H;
  const holes: GolfHoleDef[] = [
    {
      name: "Welcome Green",
      par: 2,
      tee: { x: 80, y: H / 2 },
      hole: { x: 530, y: H / 2 },
      walls: [
        { x: 240, y: 70, w: 18, h: 85 },
        { x: 240, y: H - 155, w: 18, h: 85 },
      ],
      sliders: [],
      spinners: [],
      bumpers: [],
      sand: [{ x: 350, y: 55, w: 95, h: 60 }],
      water: [],
      boosts: [],
    },
    {
      name: "Sliding Gate",
      par: 2,
      tee: { x: 75, y: H - 90 },
      hole: { x: 535, y: 90 },
      walls: [
        { x: 200, y: 15, w: 18, h: 170 },
        { x: 390, y: 180, w: 18, h: 185 },
      ],
      sliders: [{ x: 295, y: 145, w: 18, h: 95, axis: "y", min: 45, max: H - 135, speed: 1.8, phase: 0 }],
      spinners: [],
      bumpers: [],
      sand: [],
      water: [{ x: 430, y: 240, w: 150, h: 105 }],
      boosts: [],
    },
    {
      name: "Old Windmill",
      par: 3,
      tee: { x: 70, y: H / 2 },
      hole: { x: 545, y: H / 2 },
      walls: [
        { x: 300, y: 12, w: 22, h: 112 },
        { x: 300, y: H - 124, w: 22, h: 112 },
      ],
      sliders: [],
      spinners: [{ x: 311, y: H / 2, len: 56, blades: 4, speed: 1.75, phase: 0.4 }],
      bumpers: [{ x: 185, y: 120, r: 16 }, { x: 185, y: H - 120, r: 16 }],
      sand: [{ x: 415, y: 40, w: 75, h: 85 }, { x: 415, y: H - 125, w: 75, h: 85 }],
      water: [],
      boosts: [],
    },
    {
      name: "Bumper Alley",
      par: 3,
      tee: { x: 75, y: 80 },
      hole: { x: 540, y: H - 85 },
      walls: [
        { x: 185, y: 15, w: 18, h: 210 },
        { x: 395, y: 145, w: 18, h: 220 },
      ],
      sliders: [],
      spinners: [],
      bumpers: [
        { x: 290, y: 110, r: 18, vx: 0, vy: 1.7, min: 70, max: H - 70, axis: "y" },
        { x: 490, y: 180, r: 16, vx: 1.4, vy: 0, min: 440, max: 565, axis: "x" },
      ],
      sand: [{ x: 230, y: 270, w: 110, h: 65 }],
      water: [],
      boosts: [{ x: 220, y: 55, w: 95, h: 30, dx: 0.42, dy: 0 }],
    },
    {
      name: "Nitro Bridge",
      par: 3,
      tee: { x: 70, y: H / 2 },
      hole: { x: 550, y: H / 2 },
      walls: [
        { x: 225, y: 145, w: 190, h: 16 },
        { x: 225, y: H - 161, w: 190, h: 16 },
      ],
      sliders: [{ x: 455, y: 145, w: 16, h: 80, axis: "y", min: 55, max: H - 135, speed: 2.1, phase: 1.2 }],
      spinners: [],
      bumpers: [],
      sand: [],
      water: [
        { x: 215, y: 25, w: 210, h: 105 },
        { x: 215, y: H - 130, w: 210, h: 105 },
      ],
      boosts: [{ x: 135, y: H / 2 - 18, w: 80, h: 36, dx: 0.48, dy: 0 }],
    },
    {
      name: "Twin Pistons",
      par: 3,
      tee: { x: 75, y: H - 75 },
      hole: { x: 540, y: 75 },
      walls: [{ x: 280, y: 145, w: 70, h: 90 }],
      sliders: [
        { x: 180, y: 100, w: 18, h: 85, axis: "y", min: 30, max: H - 115, speed: 2.0, phase: 0 },
        { x: 430, y: 180, w: 18, h: 85, axis: "y", min: 30, max: H - 115, speed: 2.0, phase: Math.PI },
      ],
      spinners: [],
      bumpers: [{ x: 230, y: 70, r: 15 }, { x: 390, y: H - 70, r: 15 }],
      sand: [{ x: 100, y: 40, w: 65, h: 75 }],
      water: [{ x: 455, y: 240, w: 135, h: 110 }],
      boosts: [],
    },
    {
      name: "S-Curve",
      par: 3,
      tee: { x: 70, y: 75 },
      hole: { x: 545, y: 75 },
      walls: [
        { x: 185, y: 12, w: 18, h: 245 },
        { x: 410, y: 12, w: 18, h: 245 },
      ],
      sliders: [{ x: 290, y: 180, w: 90, h: 16, axis: "x", min: 215, max: 310, speed: 2.1, phase: 0 }],
      spinners: [],
      bumpers: [],
      sand: [{ x: 235, y: 35, w: 140, h: 55 }],
      water: [{ x: 255, y: 105, w: 100, h: 50 }],
      boosts: [
        { x: 110, y: 250, w: 36, h: 85, dx: 0, dy: 0.44 },
        { x: 480, y: 150, w: 36, h: 85, dx: 0, dy: -0.44 },
      ],
    },
    {
      name: "Clockwork",
      par: 3,
      tee: { x: 68, y: H / 2 },
      hole: { x: 550, y: H / 2 },
      walls: [{ x: 305, y: 165, w: 14, h: 50 }],
      sliders: [],
      spinners: [
        { x: 215, y: 120, len: 52, blades: 4, speed: 1.9, phase: 0 },
        { x: 215, y: H - 120, len: 52, blades: 4, speed: -1.9, phase: 0.7 },
        { x: 415, y: H / 2, len: 58, blades: 4, speed: 2.2, phase: 0.3 },
      ],
      bumpers: [],
      sand: [{ x: 495, y: 40, w: 90, h: 70 }, { x: 495, y: H - 110, w: 90, h: 70 }],
      water: [],
      boosts: [],
    },
    {
      name: "Lagoon",
      par: 3,
      tee: { x: 75, y: H - 70 },
      hole: { x: 540, y: H - 70 },
      walls: [{ x: 300, y: 225, w: 20, h: 140 }],
      sliders: [{ x: 265, y: 95, w: 90, h: 16, axis: "x", min: 215, max: 325, speed: 2.2, phase: 0 }],
      spinners: [],
      bumpers: [{ x: 185, y: 145, r: 16 }, { x: 435, y: 145, r: 16 }],
      sand: [{ x: 120, y: 35, w: 80, h: 55 }, { x: 420, y: 35, w: 80, h: 55 }],
      water: [
        { x: 160, y: 235, w: 125, h: 120 },
        { x: 335, y: 235, w: 125, h: 120 },
      ],
      boosts: [{ x: 80, y: 140, w: 34, h: 75, dx: 0, dy: -0.45 }],
    },
    {
      name: "Orbital",
      par: 3,
      tee: { x: 70, y: H / 2 },
      hole: { x: 545, y: H / 2 },
      walls: [
        { x: 185, y: 50, w: 18, h: 90 },
        { x: 185, y: H - 140, w: 18, h: 90 },
      ],
      sliders: [{ x: 430, y: 130, w: 16, h: 90, axis: "y", min: 45, max: H - 135, speed: 2.4, phase: 0.8 }],
      spinners: [],
      bumpers: [
        { x: 310, y: 110, r: 18, axis: "y", min: 65, max: 175, vy: 2.1 },
        { x: 310, y: H - 110, r: 18, axis: "y", min: H - 175, max: H - 65, vy: -2.1 },
      ],
      sand: [],
      water: [{ x: 365, y: 20, w: 50, h: 65 }, { x: 365, y: H - 85, w: 50, h: 65 }],
      boosts: [{ x: 225, y: H / 2 - 16, w: 68, h: 32, dx: 0.45, dy: 0 }],
    },
    {
      name: "Canyon Run",
      par: 4,
      tee: { x: 65, y: H - 65 },
      hole: { x: 550, y: 65 },
      walls: [
        { x: 155, y: 115, w: 16, h: 250 },
        { x: 295, y: 12, w: 16, h: 250 },
        { x: 445, y: 115, w: 16, h: 250 },
      ],
      sliders: [
        { x: 195, y: 55, w: 72, h: 14, axis: "x", min: 180, max: 215, speed: 2.0, phase: 0 },
        { x: 345, y: H - 70, w: 72, h: 14, axis: "x", min: 322, max: 362, speed: 2.0, phase: 1.5 },
      ],
      spinners: [],
      bumpers: [{ x: 515, y: 195, r: 16 }],
      sand: [{ x: 195, y: 190, w: 65, h: 70 }],
      water: [{ x: 335, y: 80, w: 75, h: 55 }],
      boosts: [],
    },
    {
      name: "Cyclone",
      par: 3,
      tee: { x: 75, y: 75 },
      hole: { x: 540, y: H - 75 },
      walls: [
        { x: 230, y: 185, w: 16, h: 180 },
        { x: 375, y: 12, w: 16, h: 180 },
      ],
      sliders: [],
      spinners: [{ x: 302, y: H / 2, len: 68, blades: 4, speed: 2.5, phase: 0 }],
      bumpers: [
        { x: 150, y: 185, r: 17, axis: "x", min: 75, max: 195, vx: 1.9 },
        { x: 475, y: 185, r: 17, axis: "x", min: 415, max: 555, vx: -1.9 },
      ],
      sand: [{ x: 445, y: 40, w: 125, h: 75 }],
      water: [{ x: 40, y: H - 115, w: 145, h: 75 }],
      boosts: [],
    },
    {
      name: "The Vault",
      par: 4,
      tee: { x: 70, y: H / 2 },
      hole: { x: 515, y: H / 2 },
      walls: [
        { x: 440, y: 85, w: 16, h: 75 },
        { x: 440, y: H - 160, w: 16, h: 75 },
        { x: 440, y: 85, w: 135, h: 16 },
        { x: 440, y: H - 101, w: 135, h: 16 },
      ],
      sliders: [
        { x: 438, y: 165, w: 18, h: 52, axis: "y", min: 155, max: H - 208, speed: 2.3, phase: 0 },
        { x: 245, y: 80, w: 18, h: 95, axis: "y", min: 30, max: H - 125, speed: 2.4, phase: 2.1 },
      ],
      spinners: [],
      bumpers: [{ x: 345, y: 120, r: 18 }, { x: 345, y: H - 120, r: 18 }],
      sand: [],
      water: [{ x: 145, y: 20, w: 80, h: 65 }, { x: 145, y: H - 85, w: 80, h: 65 }],
      boosts: [{ x: 140, y: H / 2 - 16, w: 85, h: 32, dx: 0.45, dy: 0 }],
    },
    {
      name: "Bumper Blitz",
      par: 3,
      tee: { x: 68, y: H - 80 },
      hole: { x: 545, y: H / 2 },
      walls: [{ x: 255, y: 12, w: 18, h: 135 }],
      sliders: [{ x: 410, y: 120, w: 18, h: 85, axis: "y", min: 35, max: H - 120, speed: 2.6, phase: 1.0 }],
      spinners: [],
      bumpers: [
        { x: 180, y: 190, r: 18, axis: "y", min: 70, max: H - 70, vy: 2.2 },
        { x: 315, y: 215, r: 19, axis: "y", min: 80, max: H - 65, vy: -2.4 },
        { x: 485, y: 125, r: 15 },
        { x: 485, y: H - 125, r: 15 },
      ],
      sand: [{ x: 110, y: 35, w: 110, h: 65 }],
      water: [],
      boosts: [{ x: 340, y: 40, w: 60, h: 28, dx: 0.4, dy: 0 }],
    },
    {
      name: "Twin Bridges",
      par: 4,
      tee: { x: 68, y: 75 },
      hole: { x: 545, y: H - 75 },
      walls: [
        { x: 180, y: 140, w: 130, h: 16 },
        { x: 320, y: H - 156, w: 130, h: 16 },
      ],
      sliders: [{ x: 295, y: 40, w: 18, h: 75, axis: "y", min: 25, max: H - 100, speed: 2.5, phase: 0.5 }],
      spinners: [{ x: 475, y: 175, len: 50, blades: 4, speed: 2.4, phase: 0 }],
      bumpers: [],
      sand: [{ x: 210, y: H - 85, w: 90, h: 55 }],
      water: [
        { x: 180, y: 162, w: 130, h: 85 },
        { x: 320, y: 125, w: 130, h: 90 },
      ],
      boosts: [{ x: 195, y: 55, w: 80, h: 30, dx: 0.42, dy: 0 }],
    },
    {
      name: "Ricochet",
      par: 3,
      tee: { x: 75, y: H - 70 },
      hole: { x: 75, y: 70 },
      walls: [{ x: 14, y: H / 2 - 12, w: 325, h: 24 }],
      sliders: [{ x: 415, y: 135, w: 18, h: 90, axis: "y", min: 30, max: H - 120, speed: 2.6, phase: 0 }],
      spinners: [{ x: 515, y: H / 2, len: 58, blades: 4, speed: -2.4, phase: 0.5 }],
      bumpers: [{ x: 230, y: 95, r: 16 }, { x: 230, y: H - 95, r: 16 }],
      sand: [{ x: 330, y: 45, w: 65, h: 65 }],
      water: [{ x: 330, y: H - 110, w: 65, h: 65 }],
      boosts: [{ x: 150, y: H - 80, w: 85, h: 30, dx: 0.45, dy: 0 }],
    },
    {
      name: "The Gauntlet",
      par: 4,
      tee: { x: 65, y: H / 2 },
      hole: { x: 555, y: H / 2 },
      walls: [
        { x: 165, y: 12, w: 16, h: 115 },
        { x: 165, y: H - 127, w: 16, h: 115 },
        { x: 430, y: 12, w: 16, h: 115 },
        { x: 430, y: H - 127, w: 16, h: 115 },
      ],
      sliders: [{ x: 285, y: 130, w: 18, h: 85, axis: "y", min: 35, max: H - 120, speed: 2.9, phase: 0 }],
      spinners: [
        { x: 225, y: H / 2, len: 48, blades: 4, speed: 2.5, phase: 0 },
        { x: 365, y: H / 2, len: 48, blades: 4, speed: -2.5, phase: 0.7 },
      ],
      bumpers: [{ x: 495, y: 115, r: 16 }, { x: 495, y: H - 115, r: 16 }],
      sand: [],
      water: [{ x: 195, y: 20, w: 75, h: 55 }, { x: 195, y: H - 75, w: 75, h: 55 }],
      boosts: [{ x: 110, y: H / 2 - 15, w: 50, h: 30, dx: 0.45, dy: 0 }],
    },
    {
      name: "Crown Finale",
      par: 4,
      tee: { x: 70, y: H - 75 },
      hole: { x: 540, y: 75 },
      walls: [
        { x: 180, y: 125, w: 18, h: 240 },
        { x: 425, y: 12, w: 18, h: 240 },
      ],
      sliders: [
        { x: 295, y: 65, w: 18, h: 78, axis: "y", min: 25, max: H - 105, speed: 2.9, phase: 0 },
        { x: 490, y: 190, w: 75, h: 16, axis: "x", min: 455, max: 525, speed: 2.4, phase: 0.9 },
      ],
      spinners: [
        { x: 240, y: H / 2, len: 46, blades: 4, speed: 2.6, phase: 0 },
        { x: 365, y: H / 2, len: 46, blades: 4, speed: -2.6, phase: 0.8 },
      ],
      bumpers: [
        { x: 120, y: 140, r: 16 },
        { x: 495, y: H - 90, r: 18, axis: "x", min: 460, max: 560, vx: 2.1 },
      ],
      sand: [{ x: 225, y: 25, w: 60, h: 55 }],
      water: [{ x: 315, y: H - 78, w: 90, h: 55 }],
      boosts: [
        { x: 115, y: 225, w: 32, h: 70, dx: 0, dy: -0.45 },
        { x: 450, y: 28, w: 40, h: 30, dx: 0.45, dy: 0 },
      ],
    },
  ];
  return JSON.parse(JSON.stringify(holes[idx % holes.length]));
}

export function pointToSegmentDist(px: number, py: number, x1: number, y1: number, x2: number, y2: number) {
  const vx = x2 - x1;
  const vy = y2 - y1;
  const len2 = vx * vx + vy * vy || 1;
  const t = Math.max(0, Math.min(1, ((px - x1) * vx + (py - y1) * vy) / len2));
  const cx = x1 + vx * t;
  const cy = y1 + vy * t;
  const dx = px - cx;
  const dy = py - cy;
  return { dist: Math.hypot(dx, dy), cx, cy, nx: dx, ny: dy };
}

export function resolveRectCollision(bx: number, by: number, vx: number, vy: number, r: GolfWall) {
  const cx = Math.max(r.x, Math.min(bx, r.x + r.w));
  const cy = Math.max(r.y, Math.min(by, r.y + r.h));
  const dx = bx - cx;
  const dy = by - cy;
  const dist = Math.hypot(dx, dy);
  if (dist >= GOLF_R || dist === 0) {
    if (bx >= r.x && bx <= r.x + r.w && by >= r.y && by <= r.y + r.h) {
      const oL = bx - r.x;
      const oR = r.x + r.w - bx;
      const oT = by - r.y;
      const oB = r.y + r.h - by;
      const m = Math.min(oL, oR, oT, oB);
      if (m === oL) return { bx: r.x - GOLF_R, by, vx: -Math.abs(vx) * 0.82, vy };
      if (m === oR) return { bx: r.x + r.w + GOLF_R, by, vx: Math.abs(vx) * 0.82, vy };
      if (m === oT) return { bx, by: r.y - GOLF_R, vx, vy: -Math.abs(vy) * 0.82 };
      return { bx, by: r.y + r.h + GOLF_R, vx, vy: Math.abs(vy) * 0.82 };
    }
    return null;
  }
  const nx = dx / dist;
  const ny = dy / dist;
  const nbx = cx + nx * (GOLF_R + 0.4);
  const nby = cy + ny * (GOLF_R + 0.4);
  const dot = vx * nx + vy * ny;
  if (dot < 0) {
    return {
      bx: nbx,
      by: nby,
      vx: (vx - 2 * dot * nx) * 0.82,
      vy: (vy - 2 * dot * ny) * 0.82,
    };
  }
  return { bx: nbx, by: nby, vx, vy };
}

// 2.5D Oblique Pseudo-3D Depth Constants
const WALL_DEPTH = 11;
const WALL_SKEW_X = 4;

function shadeHex(hex: string, amt: number): string {
  const clean = hex.replace("#", "");
  if (clean.length !== 6) return hex;
  const num = parseInt(clean, 16);
  const r = Math.max(0, Math.min(255, ((num >> 16) & 255) + amt));
  const g = Math.max(0, Math.min(255, ((num >> 8) & 255) + amt));
  const b = Math.max(0, Math.min(255, (num & 255) + amt));
  return `rgb(${r}, ${g}, ${b})`;
}

export function drawGolfCourseDecor(
  ctx: CanvasRenderingContext2D,
  theme: GolfCourseTheme,
  t: number
) {
  const isSeaside = theme.decorKind === "seaside";

  // Ambient backdrop around the raised 2.5D course table
  const bgGrad = ctx.createLinearGradient(0, 0, 0, GOLF_H);
  if (isSeaside) {
    bgGrad.addColorStop(0, "#7dd3fc");
    bgGrad.addColorStop(0.5, "#38bdf8");
    bgGrad.addColorStop(1, "#0ea5e9");
  } else {
    bgGrad.addColorStop(0, "#070b14");
    bgGrad.addColorStop(1, "#0d1322");
  }
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, GOLF_W, GOLF_H);

  // Subtle sunny ocean wave lines around the outer boardwalk edge
  if (isSeaside) {
    ctx.save();
    ctx.strokeStyle = "rgba(255,255,255,0.35)";
    ctx.lineWidth = 1.6;
    for (let i = 0; i < 6; i++) {
      const wy = 24 + i * 62;
      const shift = Math.sin(t * 1.8 + i) * 8;
      ctx.beginPath();
      ctx.moveTo(shift, wy);
      ctx.quadraticCurveTo(GOLF_W * 0.5 + shift, wy - 4, GOLF_W + shift, wy);
      ctx.stroke();
    }
    ctx.restore();
  }

  // Outer drop shadow under the raised 2.5D deck
  ctx.save();
  ctx.fillStyle = isSeaside ? "rgba(3, 105, 161, 0.34)" : "rgba(0,0,0,0.58)";
  ctx.beginPath();
  ctx.roundRect(4, 7, GOLF_W - 4, GOLF_H - 2, 10);
  ctx.fill();
  ctx.restore();

  // Extruded outer table skirt (front & side boardwalk/metallic bezel)
  ctx.fillStyle = isSeaside ? "#cbd5e1" : shadeHex(theme.wallFill, -24);
  ctx.beginPath();
  ctx.roundRect(1, 3, GOLF_W - 2, GOLF_H - 3, 9);
  ctx.fill();

  // Top rail rim frame
  ctx.fillStyle = theme.wallFill;
  ctx.beginPath();
  ctx.roundRect(0, 0, GOLF_W - 2, GOLF_H - 6, 8);
  ctx.fill();
  ctx.strokeStyle = theme.border;
  ctx.lineWidth = 2;
  ctx.stroke();

  // Playing green turf surface (clipped inside outer rails)
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(GOLF_WALL_PAD, GOLF_WALL_PAD, GOLF_W - GOLF_WALL_PAD * 2, GOLF_H - GOLF_WALL_PAD * 2, 4);
  ctx.clip();

  const turfGrad = ctx.createLinearGradient(0, 0, GOLF_W, GOLF_H);
  turfGrad.addColorStop(0, shadeHex(theme.turfA, isSeaside ? 26 : 12));
  turfGrad.addColorStop(0.55, theme.turfA);
  turfGrad.addColorStop(1, shadeHex(theme.turfA, isSeaside ? -14 : -10));
  ctx.fillStyle = turfGrad;
  ctx.fillRect(0, 0, GOLF_W, GOLF_H);

  // Perspective-angled manicured fairway mow stripes
  ctx.save();
  ctx.translate(GOLF_W / 2, GOLF_H / 2);
  ctx.transform(1, 0, -0.18, 1, 0, 0);
  for (let x = -GOLF_W; x < GOLF_W; x += 36) {
    if (Math.floor((x + GOLF_W) / 36) % 2 === 0) {
      ctx.fillStyle = theme.turfB;
      ctx.fillRect(x, -GOLF_H, 36, GOLF_H * 2);
    }
  }
  ctx.restore();

  // Soft sunlit glare sheen across the upper-left corner for seaside vibe
  if (isSeaside) {
    const sunGrad = ctx.createRadialGradient(80, 40, 20, 120, 80, 380);
    sunGrad.addColorStop(0, "rgba(255, 251, 235, 0.22)");
    sunGrad.addColorStop(0.55, "rgba(255, 251, 235, 0.05)");
    sunGrad.addColorStop(1, "rgba(255, 251, 235, 0)");
    ctx.fillStyle = sunGrad;
    ctx.fillRect(0, 0, GOLF_W, GOLF_H);
  }

  // Inner top/left rail cast shadow onto the turf (gives strong recessed 2.5D feel)
  const topShadow = ctx.createLinearGradient(0, GOLF_WALL_PAD, 0, GOLF_WALL_PAD + 14);
  topShadow.addColorStop(0, isSeaside ? "rgba(15, 23, 42, 0.22)" : "rgba(0,0,0,0.48)");
  topShadow.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = topShadow;
  ctx.fillRect(GOLF_WALL_PAD, GOLF_WALL_PAD, GOLF_W - GOLF_WALL_PAD * 2, 14);

  const leftShadow = ctx.createLinearGradient(GOLF_WALL_PAD, 0, GOLF_WALL_PAD + 10, 0);
  leftShadow.addColorStop(0, isSeaside ? "rgba(15, 23, 42, 0.14)" : "rgba(0,0,0,0.34)");
  leftShadow.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = leftShadow;
  ctx.fillRect(GOLF_WALL_PAD, GOLF_WALL_PAD, 10, GOLF_H - GOLF_WALL_PAD * 2);

  // Atmospheric theme decor with soft ground shadows
  if (isSeaside) {
    // Subtle corner starfish & seashells along the edge of the green
    const shells: Array<[number, number, string, number]> = [
      [28, 28, "#fb7185", 0.3],
      [GOLF_W - 30, 30, "#fbbf24", -0.4],
      [GOLF_W - 28, GOLF_H - 28, "#fb923c", 0.8],
      [30, GOLF_H - 28, "#fef3c7", -0.2],
    ];
    shells.forEach(([sx, sy, col, rot]) => {
      ctx.save();
      ctx.translate(sx, sy);
      ctx.rotate(rot);
      ctx.fillStyle = "rgba(0,0,0,0.14)";
      ctx.beginPath();
      ctx.arc(2, 3, 6.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = col;
      for (let p = 0; p < 5; p++) {
        ctx.save();
        ctx.rotate((p * Math.PI * 2) / 5);
        ctx.beginPath();
        ctx.ellipse(0, -4.2, 2.1, 4.2, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      ctx.fillStyle = "rgba(255,255,255,0.6)";
      ctx.beginPath();
      ctx.arc(0, 0, 1.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });
    // Gentle sunlit sparkles
    for (let i = 0; i < 8; i++) {
      const px = ((i * 97 + 40) % (GOLF_W - 60)) + 30;
      const py = ((i * 61 + 35) % (GOLF_H - 60)) + 30;
      const pulse = 0.25 + 0.35 * Math.sin(t * 2.4 + i * 1.3);
      ctx.fillStyle = `rgba(255, 255, 255, ${pulse.toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(px, py, 1.8, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (theme.decorKind === "sakura") {
    for (let i = 0; i < 14; i++) {
      const px = ((i * 83 + t * 14) % (GOLF_W - 28)) + 14;
      const py = ((i * 59 + Math.sin(t + i) * 16 + GOLF_H) % (GOLF_H - 28)) + 14;
      ctx.save();
      ctx.fillStyle = "rgba(0,0,0,0.22)";
      ctx.beginPath();
      ctx.ellipse(px + 3, py + 5, 3.6, 1.8, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.translate(px, py);
      ctx.rotate(t * 0.7 + i);
      ctx.fillStyle = "rgba(255, 158, 219, 0.75)";
      ctx.beginPath();
      ctx.ellipse(0, 0, 4.2, 2.4, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  } else if (theme.decorKind === "canyon") {
    [
      [26, 26],
      [GOLF_W - 26, GOLF_H - 26],
      [GOLF_W - 26, 26],
    ].forEach(([cx, cy]) => {
      ctx.save();
      ctx.fillStyle = "rgba(0,0,0,0.35)";
      ctx.beginPath();
      ctx.ellipse(cx + 4, cy + 5, 9, 6, 0, 0, Math.PI * 2);
      ctx.fill();
      const cg = ctx.createRadialGradient(cx - 2, cy - 3, 1, cx, cy, 8);
      cg.addColorStop(0, "#4ade80");
      cg.addColorStop(1, "#15803d");
      ctx.fillStyle = cg;
      ctx.beginPath();
      ctx.arc(cx, cy, 7.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });
  } else if (theme.decorKind === "alpine") {
    for (let i = 0; i < 16; i++) {
      const sx = ((i * 97 + t * 10) % (GOLF_W - 24)) + 12;
      const sy = ((i * 47 + t * 14) % (GOLF_H - 24)) + 12;
      ctx.fillStyle = "rgba(224, 242, 254, 0.45)";
      ctx.beginPath();
      ctx.arc(sx, sy, 2, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (theme.decorKind === "crystal") {
    for (let i = 0; i < 6; i++) {
      const cx = 34 + i * 110;
      const cy = i % 2 === 0 ? 22 : GOLF_H - 22;
      ctx.save();
      ctx.fillStyle = "rgba(0,0,0,0.35)";
      ctx.beginPath();
      ctx.ellipse(cx + 3, cy + 5, 6, 3, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.translate(cx, cy - 2);
      ctx.rotate(Math.sin(t + i) * 0.14);
      ctx.fillStyle = "rgba(125, 211, 252, 0.55)";
      ctx.beginPath();
      ctx.moveTo(0, -7);
      ctx.lineTo(5, 0);
      ctx.lineTo(0, 7);
      ctx.lineTo(-5, 0);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = "#e0f2fe";
      ctx.lineWidth = 0.8;
      ctx.stroke();
      ctx.restore();
    }
  }

  ctx.restore();

  // Inner beveled bumper highlight along the turf perimeter
  ctx.strokeStyle = theme.wallStroke;
  ctx.lineWidth = 1.6;
  ctx.strokeRect(GOLF_WALL_PAD, GOLF_WALL_PAD, GOLF_W - GOLF_WALL_PAD * 2, GOLF_H - GOLF_WALL_PAD * 2);
}

function drawExtrudedBlock(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  topColor: string,
  edgeColor: string,
  depth = WALL_DEPTH,
  skewX = WALL_SKEW_X,
  shadowAlpha = 0.38
) {
  ctx.save();
  // Cast ground shadow onto turf
  ctx.fillStyle = `rgba(0,0,0,${shadowAlpha})`;
  ctx.beginPath();
  ctx.roundRect(x + skewX + 3, y + 4, w + 2, h + 3, 3);
  ctx.fill();

  // Right side extruded 3D face
  ctx.fillStyle = shadeHex(topColor, -34);
  ctx.beginPath();
  ctx.moveTo(x + w, y - depth);
  ctx.lineTo(x + w + skewX, y);
  ctx.lineTo(x + w + skewX, y + h);
  ctx.lineTo(x + w, y + h - depth);
  ctx.closePath();
  ctx.fill();

  // Front extruded 3D face (facing viewer)
  const frontGrad = ctx.createLinearGradient(x, y + h - depth, x, y + h);
  frontGrad.addColorStop(0, shadeHex(topColor, -12));
  frontGrad.addColorStop(1, shadeHex(topColor, -42));
  ctx.fillStyle = frontGrad;
  ctx.beginPath();
  ctx.moveTo(x, y + h - depth);
  ctx.lineTo(x + w, y + h - depth);
  ctx.lineTo(x + w + skewX, y + h);
  ctx.lineTo(x + skewX, y + h);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = "rgba(0,0,0,0.4)";
  ctx.lineWidth = 1;
  ctx.stroke();

  // Lit top cap elevated above base footprint
  const topGrad = ctx.createLinearGradient(x, y - depth, x + w, y + h - depth);
  topGrad.addColorStop(0, shadeHex(topColor, 26));
  topGrad.addColorStop(1, topColor);
  ctx.fillStyle = topGrad;
  ctx.fillRect(x, y - depth, w, h);

  // Specular top bevel border
  ctx.strokeStyle = edgeColor;
  ctx.lineWidth = 1.6;
  ctx.strokeRect(x, y - depth, w, h);

  // Subtle glossy inner highlight edge
  ctx.strokeStyle = "rgba(255,255,255,0.28)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(x + 1.5, y - depth + h - 1.5);
  ctx.lineTo(x + 1.5, y - depth + 1.5);
  ctx.lineTo(x + w - 1.5, y - depth + 1.5);
  ctx.stroke();
  ctx.restore();
}

export function drawGolfBall(
  ctx: CanvasRenderingContext2D,
  bx: number,
  by: number,
  skin: { value?: string; pattern?: string; alt?: string } | undefined,
  t: number,
  alpha = 1
) {
  ctx.save();
  ctx.globalAlpha = alpha;

  // Soft 2.5D ground contact shadow shifted down-right
  ctx.beginPath();
  ctx.ellipse(bx + 3.2, by + 4.2, GOLF_R * 1.05, GOLF_R * 0.72, 0.2, 0, Math.PI * 2);
  ctx.fillStyle = "rgba(0,0,0,0.48)";
  ctx.fill();

  const main = skin?.value || "#f8fafc";
  const alt = skin?.alt || "#0f172a";
  const pattern = skin?.pattern || "solid";

  const drawY = by - 2; // slightly elevated ball center above shadow
  let fillStyle: string | CanvasGradient = main;
  if (pattern === "rainbow") {
    const g = ctx.createRadialGradient(bx - 2.5, drawY - 2.5, 1, bx, drawY, GOLF_R);
    g.addColorStop(0, "#ffffff");
    g.addColorStop(0.35, `hsl(${(t * 140) % 360}, 95%, 60%)`);
    g.addColorStop(0.75, `hsl(${(t * 140 + 140) % 360}, 95%, 52%)`);
    g.addColorStop(1, `hsl(${(t * 140 + 250) % 360}, 85%, 34%)`);
    fillStyle = g;
  } else if (pattern === "chrome") {
    const g = ctx.createRadialGradient(bx - 2.8, drawY - 2.8, 0.8, bx, drawY, GOLF_R);
    g.addColorStop(0, "#ffffff");
    g.addColorStop(0.45, main);
    g.addColorStop(1, alt);
    fillStyle = g;
  } else {
    const g = ctx.createRadialGradient(bx - 2.6, drawY - 2.6, 0.8, bx + 1, drawY + 1, GOLF_R * 1.15);
    g.addColorStop(0, "#ffffff");
    g.addColorStop(0.32, main);
    g.addColorStop(1, shadeHex(main, -55));
    fillStyle = g;
  }

  ctx.beginPath();
  ctx.arc(bx, drawY, GOLF_R, 0, Math.PI * 2);
  ctx.fillStyle = fillStyle;
  ctx.fill();
  ctx.strokeStyle = "rgba(4,8,12,0.75)";
  ctx.lineWidth = 1.1;
  ctx.stroke();

  if (pattern === "stars") {
    ctx.fillStyle = alt || "#38bdf8";
    ctx.fillRect(bx - 2, drawY - 1, 2, 2);
    ctx.fillRect(bx + 1.5, drawY + 1.2, 2, 2);
  }

  // Crisp glossy specular dot + dimple texture dots
  ctx.fillStyle = "rgba(0,0,0,0.12)";
  ctx.beginPath();
  ctx.arc(bx + 2, drawY + 1.5, 0.9, 0, Math.PI * 2);
  ctx.arc(bx - 0.5, drawY + 3, 0.9, 0, Math.PI * 2);
  ctx.fill();

  ctx.beginPath();
  ctx.arc(bx - 2.2, drawY - 2.4, 2.1, 0, Math.PI * 2);
  ctx.fillStyle = "rgba(255,255,255,0.88)";
  ctx.fill();
  ctx.restore();
}

export interface GolfSceneRenderOpts {
  course: GolfHoleDef;
  theme: GolfCourseTheme;
  t: number;
  bx: number;
  by: number;
  vx?: number;
  vy?: number;
  sunk?: boolean;
  splashT?: number;
  ballSkin?: { value?: string; pattern?: string; alt?: string };
  drag?: { x: number; y: number } | null;
  aim?: { angle: number; power: number; charging: boolean } | null;
  particles?: Array<{ x: number; y: number; r: number; life: number; color: string }>;
  opponent?: {
    bx: number;
    by: number;
    skin?: { value?: string; pattern?: string; alt?: string };
    label?: string;
    visible: boolean;
  };
}

export function drawGolfCourseScene25D(ctx: CanvasRenderingContext2D, opts: GolfSceneRenderOpts) {
  const { course: c, theme, t, bx, by, sunk, splashT, ballSkin, drag, aim, particles = [], opponent } = opts;

  drawGolfCourseDecor(ctx, theme, t);

  // 1. Recessed 2.5D Sand Bunkers
  c.sand.forEach((b) => {
    ctx.save();
    // Recessed lip wall along top
    ctx.fillStyle = theme.sandStroke;
    ctx.beginPath();
    ctx.roundRect(b.x, b.y, b.w, b.h, 12);
    ctx.fill();

    // Sand floor shifted down slightly to show inner basin wall
    ctx.beginPath();
    ctx.roundRect(b.x + 2, b.y + 4, b.w - 4, b.h - 5, 10);
    const sg = ctx.createRadialGradient(b.x + b.w * 0.4, b.y + b.h * 0.4, 4, b.x + b.w / 2, b.y + b.h / 2, Math.max(b.w, b.h) * 0.7);
    sg.addColorStop(0, shadeHex(theme.sandFill, 20));
    sg.addColorStop(1, theme.sandFill);
    ctx.fillStyle = sg;
    ctx.fill();

    // Subtle sculpted rake lines
    ctx.clip();
    ctx.strokeStyle = "rgba(0,0,0,0.08)";
    ctx.lineWidth = 1.2;
    for (let ry = b.y + 10; ry < b.y + b.h; ry += 8) {
      ctx.beginPath();
      ctx.moveTo(b.x + 6, ry);
      ctx.quadraticCurveTo(b.x + b.w / 2, ry + 3, b.x + b.w - 6, ry);
      ctx.stroke();
    }
    ctx.restore();
  });

  // 2. Recessed 2.5D Water Hazards with depth gradient & shimmering caustics
  c.water.forEach((w) => {
    ctx.save();
    // Concrete/stone rim wall
    ctx.fillStyle = shadeHex(theme.waterFill, -28);
    ctx.beginPath();
    ctx.roundRect(w.x, w.y, w.w, w.h, 10);
    ctx.fill();

    // Deep water surface inset 5px from top rim
    ctx.beginPath();
    ctx.roundRect(w.x + 2, w.y + 5, w.w - 4, w.h - 6, 8);
    const wg = ctx.createLinearGradient(w.x, w.y, w.x, w.y + w.h);
    wg.addColorStop(0, shadeHex(theme.waterFill, -12));
    wg.addColorStop(0.55, theme.waterFill);
    wg.addColorStop(1, shadeHex(theme.waterFill, 18));
    ctx.fillStyle = wg;
    ctx.fill();
    ctx.strokeStyle = theme.waterStroke;
    ctx.lineWidth = 1.8;
    ctx.stroke();

    // Animated caustic waves
    ctx.clip();
    ctx.strokeStyle = "rgba(186,230,253,0.4)";
    ctx.lineWidth = 1.4;
    for (let ry = w.y + 18; ry < w.y + w.h - 10; ry += 16) {
      const shift = Math.sin(t * 2.8 + ry * 0.25) * 7;
      ctx.beginPath();
      ctx.moveTo(w.x + 12 + shift, ry);
      ctx.quadraticCurveTo(w.x + w.w * 0.5 + shift, ry - 3, w.x + w.w - 14 + shift, ry);
      ctx.stroke();
    }
    ctx.restore();
  });

  const isSeaside = theme.decorKind === "seaside";

  // 3. Illuminated 2.5D Boost Ramps
  c.boosts.forEach((bs) => {
    ctx.save();
    ctx.fillStyle = isSeaside ? "rgba(15,23,42,0.18)" : "rgba(0,0,0,0.35)";
    ctx.fillRect(bs.x + 2, bs.y + 2, bs.w, bs.h);
    ctx.fillStyle = isSeaside ? "rgba(250, 204, 21, 0.34)" : "rgba(182, 255, 0, 0.2)";
    ctx.fillRect(bs.x, bs.y, bs.w, bs.h);
    ctx.strokeStyle = isSeaside ? "#fef08a" : theme.border;
    ctx.lineWidth = 1.6;
    ctx.strokeRect(bs.x, bs.y, bs.w, bs.h);

    const ang = Math.atan2(bs.dy, bs.dx);
    ctx.translate(bs.x + bs.w / 2, bs.y + bs.h / 2);
    ctx.rotate(ang);
    ctx.strokeStyle = isSeaside ? "#fef9c3" : theme.border;
    ctx.lineWidth = 2.4;
    for (let off = -14; off <= 14; off += 14) {
      const pulse = ((t * 28 + off + 28) % 36) - 18;
      ctx.beginPath();
      ctx.moveTo(pulse - 6, -6);
      ctx.lineTo(pulse + 2, 0);
      ctx.lineTo(pulse - 6, 6);
      ctx.stroke();
    }
    ctx.restore();
  });

  // 4. Raised 3D Tee Pad Mat
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(c.tee.x + 2, c.tee.y + 3, 13, 11, 0, 0, Math.PI * 2);
  ctx.fillStyle = "rgba(0,0,0,0.32)";
  ctx.fill();
  ctx.beginPath();
  ctx.arc(c.tee.x, c.tee.y, 12, 0, Math.PI * 2);
  ctx.fillStyle = "rgba(255,255,255,0.12)";
  ctx.fill();
  ctx.strokeStyle = "rgba(255,255,255,0.4)";
  ctx.lineWidth = 1.4;
  ctx.stroke();
  ctx.restore();

  // 5. Recessed 3D Cup Cylinder (drawn before tall obstacles / flags)
  const hl = c.hole;
  ctx.save();
  // Outer bevel lip
  ctx.beginPath();
  ctx.arc(hl.x, hl.y, GOLF_HOLE_R + 1.5, 0, Math.PI * 2);
  ctx.fillStyle = "rgba(255,255,255,0.85)";
  ctx.fill();
  // Inner cup cavity gradient (shows depth at top rim)
  const holeGrad = ctx.createRadialGradient(hl.x, hl.y + 3, 2, hl.x, hl.y, GOLF_HOLE_R);
  holeGrad.addColorStop(0, "#020305");
  holeGrad.addColorStop(0.75, "#0f172a");
  holeGrad.addColorStop(1, "#475569");
  ctx.beginPath();
  ctx.arc(hl.x, hl.y, GOLF_HOLE_R, 0, Math.PI * 2);
  ctx.fillStyle = holeGrad;
  ctx.fill();
  ctx.restore();

  // 6. Moving Slider Tracks (recessed floor rails)
  c.sliders.forEach((sl) => {
    ctx.save();
    ctx.strokeStyle = isSeaside ? "rgba(15,23,42,0.28)" : "rgba(0,0,0,0.5)";
    ctx.lineWidth = 5;
    if (sl.axis === "y") {
      ctx.beginPath();
      ctx.moveTo(sl.x + sl.w / 2, sl.min);
      ctx.lineTo(sl.x + sl.w / 2, sl.max + sl.h);
      ctx.stroke();
      ctx.strokeStyle = isSeaside ? "rgba(255,255,255,0.75)" : "rgba(255,47,185,0.45)";
      ctx.lineWidth = 2;
      ctx.setLineDash([4, 4]);
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.moveTo(sl.min, sl.y + sl.h / 2);
      ctx.lineTo(sl.max + sl.w, sl.y + sl.h / 2);
      ctx.stroke();
      ctx.strokeStyle = isSeaside ? "rgba(255,255,255,0.75)" : "rgba(255,47,185,0.45)";
      ctx.lineWidth = 2;
      ctx.setLineDash([4, 4]);
      ctx.stroke();
    }
    ctx.restore();
  });

  // 7. Fixed 2.5D Extruded Walls & Moving 2.5D Slider Gates
  const blockShadow = isSeaside ? 0.24 : 0.38;
  c.walls.forEach((r) => {
    drawExtrudedBlock(ctx, r.x, r.y, r.w, r.h, theme.wallFill, theme.wallStroke, WALL_DEPTH, WALL_SKEW_X, blockShadow);
  });
  c.sliders.forEach((sl) => {
    drawExtrudedBlock(
      ctx,
      sl.x,
      sl.y,
      sl.w,
      sl.h,
      isSeaside ? "#fb7185" : "#701a57",
      isSeaside ? "#fff1f2" : "#ff2fb9",
      WALL_DEPTH + 1,
      WALL_SKEW_X,
      blockShadow
    );
  });

  // 8. 3D Cylindrical Bumpers
  c.bumpers.forEach((bm) => {
    ctx.save();
    // Cast shadow
    ctx.beginPath();
    ctx.ellipse(bm.x + 5, bm.y + 6, bm.r + 1, bm.r * 0.85, 0, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(0,0,0,0.45)";
    ctx.fill();

    // Cylinder side skirt
    ctx.beginPath();
    ctx.arc(bm.x, bm.y, bm.r, 0, Math.PI * 2);
    ctx.fillStyle = shadeHex(theme.bumperFill, -48);
    ctx.fill();

    // Raised domed top face
    const capY = bm.y - 6;
    const bg = ctx.createRadialGradient(bm.x - bm.r * 0.3, capY - bm.r * 0.3, 1, bm.x, capY, bm.r);
    bg.addColorStop(0, "#ffffff");
    bg.addColorStop(0.28, shadeHex(theme.bumperFill, 28));
    bg.addColorStop(1, theme.bumperFill);
    ctx.beginPath();
    ctx.arc(bm.x, capY, bm.r, 0, Math.PI * 2);
    ctx.fillStyle = bg;
    ctx.fill();
    ctx.lineWidth = 2.2;
    ctx.strokeStyle = "#ffffff";
    ctx.stroke();

    // Inner glowing crown jewel
    ctx.beginPath();
    ctx.arc(bm.x, capY, bm.r * 0.42, 0, Math.PI * 2);
    ctx.fillStyle = "#fde047";
    ctx.fill();
    ctx.restore();
  });

  // 9. Opponent Ball (if live multiplayer on same hole)
  if (opponent?.visible) {
    drawGolfBall(ctx, opponent.bx, opponent.by, opponent.skin, t, 0.76);
    if (opponent.label) {
      ctx.fillStyle = "rgba(255,255,255,0.9)";
      ctx.font = "bold 9px monospace";
      ctx.textAlign = "center";
      ctx.fillText(opponent.label, opponent.bx, opponent.by - 14);
    }
  }

  // 10. Aim Trajectory Line & Power Meter
  if (aim && !sunk) {
    const ux = Math.cos(aim.angle);
    const uy = Math.sin(aim.angle);
    const powerNorm = aim.charging ? Math.max(0.04, Math.min(1, aim.power)) : 0.45;
    const pct = Math.round(aim.power * 100);

    let rx = bx;
    let ry = by;
    let rdx = ux;
    let rdy = uy;
    const stepLen = 3;
    const totalSteps = Math.floor((60 + powerNorm * 145) / stepLen);
    ctx.save();
    ctx.strokeStyle = "rgba(0,0,0,0.42)";
    ctx.lineWidth = 4;
    ctx.setLineDash([6, 4]);
    ctx.beginPath();
    ctx.moveTo(rx + 2, ry + 2);
    for (let k = 0; k < totalSteps; k++) {
      rx += rdx * stepLen;
      ry += rdy * stepLen;
      if (rx < GOLF_R + GOLF_WALL_PAD || rx > GOLF_W - GOLF_R - GOLF_WALL_PAD) rdx *= -1;
      if (ry < GOLF_R + GOLF_WALL_PAD || ry > GOLF_H - GOLF_R - GOLF_WALL_PAD) rdy *= -1;
      ctx.lineTo(rx + 2, ry + 2);
    }
    ctx.stroke();

    rx = bx;
    ry = by;
    rdx = ux;
    rdy = uy;
    const lineColor = !aim.charging
      ? "#ffffff"
      : pct > 80
      ? "#f43f5e"
      : pct > 45
      ? "#facc15"
      : "#22c55e";
    ctx.strokeStyle = lineColor;
    ctx.lineWidth = aim.charging ? 2.8 : 2.2;
    ctx.beginPath();
    ctx.moveTo(rx, ry - 2);
    for (let k = 0; k < totalSteps; k++) {
      rx += rdx * stepLen;
      ry += rdy * stepLen;
      if (rx < GOLF_R + GOLF_WALL_PAD || rx > GOLF_W - GOLF_R - GOLF_WALL_PAD) rdx *= -1;
      if (ry < GOLF_R + GOLF_WALL_PAD || ry > GOLF_H - GOLF_R - GOLF_WALL_PAD) rdy *= -1;
      ctx.lineTo(rx, ry - 2);
    }
    ctx.stroke();
    ctx.setLineDash([]);

    // Tip dot along aim line
    ctx.fillStyle = lineColor;
    ctx.beginPath();
    ctx.arc(rx, ry - 2, 3.2, 0, Math.PI * 2);
    ctx.fill();

    // Compact live power bar above the ball while charging (or hint badge when idle)
    if (aim.charging) {
      const bw = 64;
      const bh = 9;
      const bx0 = Math.max(GOLF_WALL_PAD + 4, Math.min(GOLF_W - GOLF_WALL_PAD - bw - 4, bx - bw / 2));
      const by0 = by > 42 ? by - 28 : by + 18;
      ctx.fillStyle = "rgba(6,10,20,0.92)";
      ctx.fillRect(bx0, by0, bw, bh);
      const fillG = ctx.createLinearGradient(bx0, by0, bx0 + bw, by0);
      fillG.addColorStop(0, "#22c55e");
      fillG.addColorStop(0.55, "#facc15");
      fillG.addColorStop(1, "#f43f5e");
      ctx.fillStyle = fillG;
      ctx.fillRect(bx0 + 1, by0 + 1, (bw - 2) * Math.max(0.02, aim.power), bh - 2);
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 1.2;
      ctx.strokeRect(bx0, by0, bw, bh);
      ctx.fillStyle = "#ffffff";
      ctx.font = "bold 9px monospace";
      ctx.textAlign = "center";
      ctx.fillText(`${pct}%`, bx0 + bw / 2, by0 - 3);
    }
    ctx.restore();
  } else if (drag && !sunk) {
    const dx = bx - drag.x;
    const dy = by - drag.y;
    const pull = Math.min(Math.hypot(dx, dy), 165);
    if (pull > 6) {
      const ang = Math.atan2(dy, dx);
      const ux = Math.cos(ang);
      const uy = Math.sin(ang);
      const pct = Math.round((pull / 165) * 100);

      let rx = bx;
      let ry = by;
      let rdx = ux;
      let rdy = uy;
      const stepLen = 3;
      const totalSteps = Math.floor((45 + (pull / 165) * 145) / stepLen);
      ctx.save();
      ctx.strokeStyle = "rgba(0,0,0,0.45)";
      ctx.lineWidth = 4;
      ctx.setLineDash([6, 4]);
      ctx.beginPath();
      ctx.moveTo(rx + 2, ry + 2);
      for (let k = 0; k < totalSteps; k++) {
        rx += rdx * stepLen;
        ry += rdy * stepLen;
        if (rx < GOLF_R + GOLF_WALL_PAD || rx > GOLF_W - GOLF_R - GOLF_WALL_PAD) rdx *= -1;
        if (ry < GOLF_R + GOLF_WALL_PAD || ry > GOLF_H - GOLF_R - GOLF_WALL_PAD) rdy *= -1;
        ctx.lineTo(rx + 2, ry + 2);
      }
      ctx.stroke();

      rx = bx;
      ry = by;
      rdx = ux;
      rdy = uy;
      ctx.strokeStyle = pct > 80 ? "#ff2fb9" : pct > 45 ? "#facc15" : theme.border;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(rx, ry - 2);
      for (let k = 0; k < totalSteps; k++) {
        rx += rdx * stepLen;
        ry += rdy * stepLen;
        if (rx < GOLF_R + GOLF_WALL_PAD || rx > GOLF_W - GOLF_R - GOLF_WALL_PAD) rdx *= -1;
        if (ry < GOLF_R + GOLF_WALL_PAD || ry > GOLF_H - GOLF_R - GOLF_WALL_PAD) rdy *= -1;
        ctx.lineTo(rx, ry - 2);
      }
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.fillStyle = "rgba(6,10,20,0.9)";
      ctx.fillRect(bx - 22, by - 32, 44, 16);
      ctx.strokeStyle = theme.border;
      ctx.lineWidth = 1.2;
      ctx.strokeRect(bx - 22, by - 32, 44, 16);
      ctx.fillStyle = "#ffffff";
      ctx.font = "bold 10px monospace";
      ctx.textAlign = "center";
      ctx.fillText(`${pct}%`, bx, by - 20);
      ctx.restore();
    }
  }

  // 11. Active Golf Ball
  if (!sunk || (splashT ?? 0) > 0) {
    drawGolfBall(ctx, bx, by, ballSkin, t, 1);
  }

  // 12. Elevated 3D Windmill Spinners (with cast blade shadows below!)
  c.spinners.forEach((sp) => {
    ctx.save();
    const baseAngle = t * sp.speed + (sp.phase || 0);

    // Pedestal base shadow & base cylinder
    ctx.fillStyle = "rgba(0,0,0,0.4)";
    ctx.beginPath();
    ctx.ellipse(sp.x + 5, sp.y + 6, 11, 8, 0, 0, Math.PI * 2);
    ctx.fill();

    // Moving shadows of blades on the turf
    for (let b = 0; b < sp.blades; b++) {
      const a = baseAngle + (b * Math.PI * 2) / sp.blades;
      const sx2 = sp.x + 6 + Math.cos(a) * sp.len;
      const sy2 = sp.y + 8 + Math.sin(a) * sp.len;
      ctx.strokeStyle = "rgba(0,0,0,0.28)";
      ctx.lineWidth = 7;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(sp.x + 6, sp.y + 8);
      ctx.lineTo(sx2, sy2);
      ctx.stroke();
    }

    // Elevated hub tower & 2.5D blades
    ctx.translate(sp.x, sp.y - 10);
    for (let b = 0; b < sp.blades; b++) {
      const a = baseAngle + (b * Math.PI * 2) / sp.blades;
      const x2 = Math.cos(a) * sp.len;
      const y2 = Math.sin(a) * sp.len;
      ctx.strokeStyle = "#b45309";
      ctx.lineWidth = 8;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(0, 3);
      ctx.lineTo(x2, y2 + 3);
      ctx.stroke();

      ctx.strokeStyle = "#facc15";
      ctx.lineWidth = 6.5;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(x2, y2);
      ctx.stroke();

      ctx.strokeStyle = "#1e293b";
      ctx.lineWidth = 2.2;
      ctx.stroke();
    }
    // 3D Hub Cap
    ctx.beginPath();
    ctx.arc(0, 0, 9.5, 0, Math.PI * 2);
    ctx.fillStyle = "#f8fafc";
    ctx.fill();
    ctx.strokeStyle = theme.flagColor;
    ctx.lineWidth = 2.4;
    ctx.stroke();
    ctx.restore();
  });

  // 13. 3D Flagstick with Turf Shadow & Animated Waving Pennant
  const distBall = Math.hypot(bx - hl.x, by - hl.y);
  if (distBall > 28) {
    ctx.save();
    // Cast pole shadow diagonally across turf
    ctx.strokeStyle = "rgba(0,0,0,0.34)";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(hl.x, hl.y);
    ctx.lineTo(hl.x + 18, hl.y + 11);
    ctx.stroke();

    // Tall metallic pole
    ctx.fillStyle = "#f8fafc";
    ctx.fillRect(hl.x - 1.2, hl.y - 36, 2.4, 34);

    // Waving pennant flag
    const wave = Math.sin(t * 4.8) * 2.4;
    const fg = ctx.createLinearGradient(hl.x, hl.y - 36, hl.x + 19, hl.y - 22);
    fg.addColorStop(0, theme.flagColor);
    fg.addColorStop(1, shadeHex(theme.flagColor, 35));
    ctx.fillStyle = fg;
    ctx.beginPath();
    ctx.moveTo(hl.x + 1, hl.y - 36);
    ctx.quadraticCurveTo(hl.x + 10, hl.y - 34 + wave, hl.x + 19, hl.y - 29 + wave * 0.7);
    ctx.lineTo(hl.x + 1, hl.y - 22);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,0.45)";
    ctx.lineWidth = 0.8;
    ctx.stroke();
    ctx.restore();
  }

  // 14. Cup / Splash Particles
  particles.forEach((p) => {
    ctx.fillStyle = p.color;
    ctx.globalAlpha = Math.max(0, p.life);
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.globalAlpha = 1;
}

