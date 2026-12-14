export const PB_W = 480;
export const PB_H = 760;
export const PB_BALL_R = 10;
export const PB_SHOOTER_X = 414;
export const PB_ARCH_CX = 240;
export const PB_ARCH_CY = 236;
export const PB_ARCH_R = 216;
export const PB_CENTER_X = 219;

export interface Vec2 {
  x: number;
  y: number;
}

export interface PinballWall {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  restitution?: number;
  isSling?: "left" | "right";
  oneWay?: "leftOnly";
}

export interface PinballBumper {
  id: string;
  x: number;
  y: number;
  r: number;
  color: string;
  glow: string;
  points: number;
  flash: number;
}

export interface PinballTarget {
  id: string;
  x: number;
  y: number;
  nx: number;
  ny: number;
  w: number;
  side: "left" | "right";
  lit: boolean;
  flash: number;
}

export interface PinballRollover {
  id: string;
  label: string;
  x: number;
  y: number;
  lit: boolean;
  cooldown: number;
}

export interface PinballParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  life: number;
  maxLife: number;
  color: string;
}

export interface PinballPopup {
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
}

export interface PinballFlipper {
  side: "left" | "right";
  x: number;
  y: number;
  len: number;
  restAngle: number;
  activeAngle: number;
  angle: number;
  prevAngle: number;
  angVel: number;
  pressed: boolean;
}

export interface PinballState {
  phase: "idle" | "playing" | "gameover";
  ball: {
    x: number;
    y: number;
    vx: number;
    vy: number;
    trail: Vec2[];
    inShooterLane: boolean;
  };
  plunger: {
    pull: number; // 0..1
    charging: boolean;
    springAnim: number;
  };
  flippers: [PinballFlipper, PinballFlipper];
  bumpers: PinballBumper[];
  targets: PinballTarget[];
  rollovers: PinballRollover[];
  spinner: {
    x: number;
    y: number;
    r: number;
    spinVel: number;
    angle: number;
    cooldown: number;
  };
  wormhole: {
    x: number;
    y: number;
    r: number;
    cooldown: number;
    pulse: number;
  };
  slingFlash: { left: number; right: number };
  particles: PinballParticle[];
  popups: PinballPopup[];
  score: number;
  highScore: number;
  ballNumber: number;
  totalBalls: number;
  multiplier: number;
  ballSaveTimer: number;
  kickbackLeft: boolean;
  nudgeCooldown: number;
  tiltMeter: number;
  tilted: boolean;
  shake: number;
  rankIndex: number;
  missionLabel: string;
  missionProgress: number;
  missionGoal: number;
  fuel: number; // 0..100 Space Cadet fuel gauge
  t: number;
  elapsedSeconds: number;
}

export const SPACE_RANKS = [
  "SPACE CADET",
  "ENSIGN",
  "LIEUTENANT",
  "CAPTAIN",
  "LT. COMMANDER",
  "COMMANDER",
  "COMMODORE",
  "ADMIRAL",
  "FLEET ADMIRAL",
];

export const RANK_THRESHOLDS = [
  0, 15000, 45000, 100000, 200000, 350000, 550000, 850000, 1250000,
];

const STATIC_WALLS: PinballWall[] = [
  // Left outer cabinet wall & drain funnel
  { x1: 24, y1: 236, x2: 24, y2: 622, restitution: 0.72 },
  { x1: 24, y1: 622, x2: 122, y2: 734, restitution: 0.65 },
  // Right outer wall (shooter lane outer boundary)
  { x1: 456, y1: 236, x2: 456, y2: 734, restitution: 0.7 },
  // Shooter lane divider + one-way upper gate
  { x1: PB_SHOOTER_X, y1: 108, x2: PB_SHOOTER_X, y2: 204, restitution: 0.78, oneWay: "leftOnly" },
  { x1: PB_SHOOTER_X, y1: 204, x2: PB_SHOOTER_X, y2: 622, restitution: 0.72 },
  { x1: PB_SHOOTER_X, y1: 622, x2: PB_SHOOTER_X, y2: 734, restitution: 0.7 },
  // Right playfield drain funnel
  { x1: PB_SHOOTER_X, y1: 622, x2: 316, y2: 734, restitution: 0.65 },
  // Left & Right inlane guides feeding flippers
  { x1: 66, y1: 536, x2: 66, y2: 614, restitution: 0.72 },
  { x1: 66, y1: 614, x2: 144, y2: 658, restitution: 0.55 },
  { x1: 372, y1: 536, x2: 372, y2: 614, restitution: 0.72 },
  { x1: 372, y1: 614, x2: 294, y2: 658, restitution: 0.55 },
  // Slingshot triangles (bouncy inner diagonal + side/bottom walls)
  { x1: 90, y1: 522, x2: 140, y2: 612, restitution: 1.35, isSling: "left" },
  { x1: 90, y1: 522, x2: 90, y2: 586, restitution: 0.72 },
  { x1: 90, y1: 586, x2: 140, y2: 612, restitution: 0.7 },
  { x1: 348, y1: 522, x2: 298, y2: 612, restitution: 1.35, isSling: "right" },
  { x1: 348, y1: 522, x2: 348, y2: 586, restitution: 0.72 },
  { x1: 348, y1: 586, x2: 298, y2: 612, restitution: 0.7 },
  // Top rollover lane dividers (3 lanes: 165-201, 201-237, 237-273)
  { x1: 165, y1: 112, x2: 165, y2: 166, restitution: 0.78 },
  { x1: 201, y1: 112, x2: 201, y2: 166, restitution: 0.78 },
  { x1: 237, y1: 112, x2: 237, y2: 166, restitution: 0.78 },
  { x1: 273, y1: 112, x2: 273, y2: 166, restitution: 0.78 },
  // Upper orbit deflector nubs
  { x1: 48, y1: 256, x2: 48, y2: 346, restitution: 0.76 },
  { x1: 390, y1: 256, x2: 390, y2: 346, restitution: 0.76 },
];

// Procedural Web Audio sound effects (zero external assets)
let pinAudioCtx: AudioContext | null = null;
export function playPinballSfx(
  kind: "flip" | "bumper" | "sling" | "target" | "launch" | "spinner" | "wormhole" | "drain" | "rank",
  enabled: boolean,
) {
  if (!enabled || typeof window === "undefined") return;
  try {
    const AudioCtor =
      window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!pinAudioCtx) pinAudioCtx = new AudioCtor();
    if (pinAudioCtx.state === "suspended") pinAudioCtx.resume().catch(() => {});
    const ctx = pinAudioCtx;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);

    if (kind === "flip") {
      osc.type = "triangle";
      osc.frequency.setValueAtTime(190, now);
      osc.frequency.exponentialRampToValueAtTime(75, now + 0.045);
      gain.gain.setValueAtTime(0.09, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
      osc.start(now);
      osc.stop(now + 0.05);
    } else if (kind === "bumper") {
      osc.type = "sine";
      osc.frequency.setValueAtTime(780, now);
      osc.frequency.exponentialRampToValueAtTime(320, now + 0.1);
      gain.gain.setValueAtTime(0.13, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
      osc.start(now);
      osc.stop(now + 0.11);
    } else if (kind === "sling") {
      osc.type = "square";
      osc.frequency.setValueAtTime(360, now);
      osc.frequency.exponentialRampToValueAtTime(140, now + 0.075);
      gain.gain.setValueAtTime(0.08, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
      osc.start(now);
      osc.stop(now + 0.08);
    } else if (kind === "target") {
      osc.type = "triangle";
      osc.frequency.setValueAtTime(920, now);
      osc.frequency.exponentialRampToValueAtTime(1320, now + 0.08);
      gain.gain.setValueAtTime(0.1, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
      osc.start(now);
      osc.stop(now + 0.09);
    } else if (kind === "spinner") {
      osc.type = "sine";
      osc.frequency.setValueAtTime(1180, now);
      osc.frequency.exponentialRampToValueAtTime(840, now + 0.03);
      gain.gain.setValueAtTime(0.05, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.032);
      osc.start(now);
      osc.stop(now + 0.032);
    } else if (kind === "launch") {
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(140, now);
      osc.frequency.exponentialRampToValueAtTime(520, now + 0.16);
      gain.gain.setValueAtTime(0.1, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.17);
      osc.start(now);
      osc.stop(now + 0.17);
    } else if (kind === "wormhole") {
      osc.type = "sine";
      osc.frequency.setValueAtTime(320, now);
      osc.frequency.exponentialRampToValueAtTime(1240, now + 0.18);
      gain.gain.setValueAtTime(0.12, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
      osc.start(now);
      osc.stop(now + 0.22);
    } else if (kind === "rank") {
      osc.type = "triangle";
      osc.frequency.setValueAtTime(523, now);
      osc.frequency.setValueAtTime(659, now + 0.07);
      osc.frequency.setValueAtTime(784, now + 0.14);
      osc.frequency.setValueAtTime(1046, now + 0.21);
      gain.gain.setValueAtTime(0.12, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.34);
      osc.start(now);
      osc.stop(now + 0.35);
    } else {
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(240, now);
      osc.frequency.exponentialRampToValueAtTime(68, now + 0.28);
      gain.gain.setValueAtTime(0.1, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
      osc.start(now);
      osc.stop(now + 0.3);
    }
  } catch {
    // ignore Web Audio errors
  }
}

export function createInitialPinballState(highScore = 0): PinballState {
  return {
    phase: "idle",
    ball: {
      x: 435,
      y: 678,
      vx: 0,
      vy: 0,
      trail: [],
      inShooterLane: true,
    },
    plunger: {
      pull: 0,
      charging: false,
      springAnim: 0,
    },
    flippers: [
      {
        side: "left",
        x: 144,
        y: 658,
        len: 64,
        restAngle: 0.45,
        activeAngle: -0.52,
        angle: 0.45,
        prevAngle: 0.45,
        angVel: 0,
        pressed: false,
      },
      {
        side: "right",
        x: 294,
        y: 658,
        len: 64,
        restAngle: Math.PI - 0.45,
        activeAngle: Math.PI + 0.52,
        angle: Math.PI - 0.45,
        prevAngle: Math.PI - 0.45,
        angVel: 0,
        pressed: false,
      },
    ],
    bumpers: [
      { id: "b1", x: 164, y: 262, r: 22, color: "#ec4899", glow: "#f472b6", points: 1000, flash: 0 },
      { id: "b2", x: 274, y: 262, r: 22, color: "#06b6d4", glow: "#38bdf8", points: 1000, flash: 0 },
      { id: "b3", x: 219, y: 326, r: 22, color: "#f59e0b", glow: "#fde047", points: 1500, flash: 0 },
    ],
    targets: [
      { id: "tl1", x: 52, y: 392, nx: 1, ny: 0, w: 18, side: "left", lit: false, flash: 0 },
      { id: "tl2", x: 52, y: 424, nx: 1, ny: 0, w: 18, side: "left", lit: false, flash: 0 },
      { id: "tl3", x: 52, y: 456, nx: 1, ny: 0, w: 18, side: "left", lit: false, flash: 0 },
      { id: "tr1", x: 386, y: 392, nx: -1, ny: 0, w: 18, side: "right", lit: false, flash: 0 },
      { id: "tr2", x: 386, y: 424, nx: -1, ny: 0, w: 18, side: "right", lit: false, flash: 0 },
      { id: "tr3", x: 386, y: 456, nx: -1, ny: 0, w: 18, side: "right", lit: false, flash: 0 },
    ],
    rollovers: [
      { id: "r1", label: "X", x: 183, y: 138, lit: false, cooldown: 0 },
      { id: "r2", label: "P", x: 219, y: 138, lit: false, cooldown: 0 },
      { id: "r3", label: "★", x: 255, y: 138, lit: false, cooldown: 0 },
    ],
    spinner: {
      x: 78,
      y: 230,
      r: 16,
      spinVel: 0,
      angle: 0,
      cooldown: 0,
    },
    wormhole: {
      x: 112,
      y: 344,
      r: 17,
      cooldown: 0,
      pulse: 0,
    },
    slingFlash: { left: 0, right: 0 },
    particles: [],
    popups: [],
    score: 0,
    highScore,
    ballNumber: 1,
    totalBalls: 3,
    multiplier: 1,
    ballSaveTimer: 10,
    kickbackLeft: true,
    nudgeCooldown: 0,
    tiltMeter: 0,
    tilted: false,
    shake: 0,
    rankIndex: 0,
    missionLabel: "TARGET PRACTICE",
    missionProgress: 0,
    missionGoal: 6,
    fuel: 100,
    t: 0,
    elapsedSeconds: 0,
  };
}

function addScore(st: PinballState, basePts: number, x: number, y: number, color: string, soundEnabled: boolean) {
  if (st.tilted) return;
  const pts = Math.round(basePts * st.multiplier);
  st.score += pts;
  if (st.score > st.highScore) st.highScore = st.score;
  st.popups.push({
    x,
    y: y - 10,
    text: `+${pts.toLocaleString()}`,
    color,
    life: 0.75,
  });
  if (st.popups.length > 14) st.popups.shift();

  // Check Rank promotion
  let nextRank = st.rankIndex;
  while (nextRank + 1 < RANK_THRESHOLDS.length && st.score >= RANK_THRESHOLDS[nextRank + 1]) {
    nextRank += 1;
  }
  if (nextRank > st.rankIndex) {
    st.rankIndex = nextRank;
    st.fuel = Math.min(100, st.fuel + 35);
    st.popups.push({
      x: PB_CENTER_X,
      y: 410,
      text: `PROMOTED: ${SPACE_RANKS[nextRank]}!`,
      color: "#fde047",
      life: 1.4,
    });
    playPinballSfx("rank", soundEnabled);
  }
}

function spawnBurst(st: PinballState, x: number, y: number, color: string, count = 8) {
  for (let i = 0; i < count; i++) {
    const a = (Math.PI * 2 * i) / count + Math.random() * 0.4;
    const spd = 60 + Math.random() * 160;
    st.particles.push({
      x,
      y,
      vx: Math.cos(a) * spd,
      vy: Math.sin(a) * spd,
      r: 2 + Math.random() * 2.5,
      life: 0.4,
      maxLife: 0.4,
      color,
    });
  }
  if (st.particles.length > 80) st.particles.splice(0, st.particles.length - 80);
}

export function launchPinball(st: PinballState, soundEnabled: boolean) {
  if (!st.ball.inShooterLane) return;
  const power = Math.max(0.45, st.plunger.pull || 0.85);
  st.ball.vy = -(1020 + power * 520);
  st.ball.vx = -(15 + Math.random() * 20);
  st.plunger.pull = 0;
  st.plunger.charging = false;
  st.plunger.springAnim = 1;
  st.ballSaveTimer = Math.max(st.ballSaveTimer, 10);
  playPinballSfx("launch", soundEnabled);
}

export function nudgeTable(st: PinballState, dirX: number, dirY: number, soundEnabled: boolean) {
  if (st.phase !== "playing" || st.tilted || st.nudgeCooldown > 0) return;
  st.nudgeCooldown = 0.28;
  st.tiltMeter += 1;
  st.shake = 6;
  if (st.tiltMeter >= 4) {
    st.tilted = true;
    st.popups.push({ x: PB_CENTER_X, y: 420, text: "TILT!", color: "#ef4444", life: 1.4 });
    playPinballSfx("drain", soundEnabled);
    return;
  }
  if (!st.ball.inShooterLane) {
    st.ball.vx += dirX * 115;
    st.ball.vy += dirY * 95;
  }
  playPinballSfx("sling", soundEnabled);
}

export function rotateRollovers(st: PinballState, dir: 1 | -1) {
  if (st.phase !== "playing" || st.tilted) return;
  const lits = st.rollovers.map((r) => r.lit);
  if (dir === 1) {
    st.rollovers[0].lit = lits[2];
    st.rollovers[1].lit = lits[0];
    st.rollovers[2].lit = lits[1];
  } else {
    st.rollovers[0].lit = lits[1];
    st.rollovers[1].lit = lits[2];
    st.rollovers[2].lit = lits[0];
  }
}

export function stepPinball(st: PinballState, rawDt: number, soundEnabled: boolean): void {
  const dt = Math.min(0.033, Math.max(0.001, rawDt));
  st.t += dt;

  // Decay visual flashes
  st.shake = Math.max(0, st.shake - dt * 26);
  st.slingFlash.left = Math.max(0, st.slingFlash.left - dt * 6);
  st.slingFlash.right = Math.max(0, st.slingFlash.right - dt * 6);
  st.plunger.springAnim = Math.max(0, st.plunger.springAnim - dt * 5);
  st.nudgeCooldown = Math.max(0, st.nudgeCooldown - dt);
  st.tiltMeter = Math.max(0, st.tiltMeter - dt * 0.42);
  st.wormhole.pulse += dt * 4;
  if (st.wormhole.cooldown > 0) st.wormhole.cooldown = Math.max(0, st.wormhole.cooldown - dt);
  if (st.spinner.cooldown > 0) st.spinner.cooldown = Math.max(0, st.spinner.cooldown - dt);

  for (const b of st.bumpers) b.flash = Math.max(0, b.flash - dt * 5.5);
  for (const tg of st.targets) tg.flash = Math.max(0, tg.flash - dt * 5);
  for (const ro of st.rollovers) ro.cooldown = Math.max(0, ro.cooldown - dt);

  // Spinner inertia
  if (Math.abs(st.spinner.spinVel) > 0.1) {
    const prevRot = Math.floor(st.spinner.angle / Math.PI);
    st.spinner.angle += st.spinner.spinVel * dt;
    const nextRot = Math.floor(st.spinner.angle / Math.PI);
    if (nextRot !== prevRot && st.phase === "playing" && !st.tilted) {
      addScore(st, 250, st.spinner.x, st.spinner.y, "#38bdf8", soundEnabled);
      playPinballSfx("spinner", soundEnabled);
    }
    st.spinner.spinVel *= Math.pow(0.28, dt);
  }

  for (let i = st.particles.length - 1; i >= 0; i--) {
    const p = st.particles[i];
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.life -= dt;
    if (p.life <= 0) st.particles.splice(i, 1);
  }
  for (let i = st.popups.length - 1; i >= 0; i--) {
    const pop = st.popups[i];
    pop.y -= 28 * dt;
    pop.life -= dt;
    if (pop.life <= 0) st.popups.splice(i, 1);
  }

  if (st.phase !== "playing") return;

  st.elapsedSeconds += dt;
  if (!st.ball.inShooterLane && st.ballSaveTimer > 0) {
    st.ballSaveTimer = Math.max(0, st.ballSaveTimer - dt);
  }
  if (!st.ball.inShooterLane) {
    st.fuel = Math.max(0, st.fuel - dt * 1.15);
  }

  if (st.plunger.charging && st.ball.inShooterLane) {
    st.plunger.pull = Math.min(1, st.plunger.pull + dt * 1.25);
  }

  // Flipper motion (smooth high-torque sweep)
  const FLIP_SPEED = 24;
  for (const fl of st.flippers) {
    fl.prevAngle = fl.angle;
    const target = !st.tilted && fl.pressed ? fl.activeAngle : fl.restAngle;
    const diff = target - fl.angle;
    const maxStep = FLIP_SPEED * dt;
    if (Math.abs(diff) <= maxStep) {
      fl.angle = target;
    } else {
      fl.angle += Math.sign(diff) * maxStep;
    }
    fl.angVel = (fl.angle - fl.prevAngle) / dt;
  }

  // Ball trail
  st.ball.trail.push({ x: st.ball.x, y: st.ball.y });
  if (st.ball.trail.length > 9) st.ball.trail.shift();

  // Sub-stepped physics to prevent tunneling
  const SUB = 8;
  const subDt = dt / SUB;
  const GRAVITY = 560;

  for (let s = 0; s < SUB; s++) {
    const ball = st.ball;
    if (ball.inShooterLane && ball.y >= 675 && ball.vy >= 0) {
      // Resting on plunger spring
      const restY = 678 + st.plunger.pull * 32;
      ball.x = 435;
      ball.y = restY;
      ball.vx = 0;
      ball.vy = 0;
      continue;
    }

    ball.vy += GRAVITY * subDt;
    // Slight air drag
    ball.vx *= 1 - 0.08 * subDt;
    ball.vy *= 1 - 0.08 * subDt;

    ball.x += ball.vx * subDt;
    ball.y += ball.vy * subDt;

    if (ball.x < PB_SHOOTER_X - PB_BALL_R) {
      ball.inShooterLane = false;
    }

    // Clamp max ball velocity
    const spd = Math.hypot(ball.vx, ball.vy);
    if (spd > 1580) {
      ball.vx = (ball.vx / spd) * 1580;
      ball.vy = (ball.vy / spd) * 1580;
    }

    // Top semicircular dome arch
    if (ball.y < PB_ARCH_CY) {
      const dx = ball.x - PB_ARCH_CX;
      const dy = ball.y - PB_ARCH_CY;
      const d = Math.hypot(dx, dy);
      const maxD = PB_ARCH_R - PB_BALL_R;
      if (d > maxD && d > 0.001) {
        const nx = dx / d;
        const ny = dy / d;
        ball.x = PB_ARCH_CX + nx * maxD;
        ball.y = PB_ARCH_CY + ny * maxD;
        const vn = ball.vx * nx + ball.vy * ny;
        if (vn > 0) {
          ball.vx -= 1.72 * vn * nx;
          ball.vy -= 1.72 * vn * ny;
        }
      }
    }

    // Static walls & slingshots
    for (const w of STATIC_WALLS) {
      const wx = w.x2 - w.x1;
      const wy = w.y2 - w.y1;
      const len2 = wx * wx + wy * wy || 1;
      const t = Math.max(0, Math.min(1, ((ball.x - w.x1) * wx + (ball.y - w.y1) * wy) / len2));
      const cx = w.x1 + t * wx;
      const cy = w.y1 + t * wy;
      const dx = ball.x - cx;
      const dy = ball.y - cy;
      const dist = Math.hypot(dx, dy);
      const minD = PB_BALL_R + 3;
      if (dist < minD && dist > 0.0001) {
        if (w.oneWay === "leftOnly" && ball.vx < 0) continue;
        const nx = dx / dist;
        const ny = dy / dist;
        ball.x = cx + nx * minD;
        ball.y = cy + ny * minD;
        const vn = ball.vx * nx + ball.vy * ny;
        if (vn < 0) {
          const rest = st.tilted ? 0.4 : (w.restitution ?? 0.72);
          ball.vx -= (1 + rest) * vn * nx;
          ball.vy -= (1 + rest) * vn * ny;
          if (w.isSling && !st.tilted) {
            const kick = 320;
            ball.vx += nx * kick;
            ball.vy += ny * kick - 80;
            st.slingFlash[w.isSling] = 1;
            addScore(st, 350, cx, cy, "#38bdf8", soundEnabled);
            spawnBurst(st, cx, cy, "#38bdf8", 5);
            playPinballSfx("sling", soundEnabled);
          }
        }
      }
    }

    // Flippers collision (capsule sweep)
    for (const fl of st.flippers) {
      const x2 = fl.x + Math.cos(fl.angle) * fl.len;
      const y2 = fl.y + Math.sin(fl.angle) * fl.len;
      const fx = x2 - fl.x;
      const fy = y2 - fl.y;
      const len2 = fx * fx + fy * fy || 1;
      const t = Math.max(0, Math.min(1, ((ball.x - fl.x) * fx + (ball.y - fl.y) * fy) / len2));
      const cx = fl.x + t * fx;
      const cy = fl.y + t * fy;
      const radiusAtT = 8.5 * (1 - t) + 5.2 * t;
      const minD = PB_BALL_R + radiusAtT;
      const dx = ball.x - cx;
      const dy = ball.y - cy;
      const dist = Math.hypot(dx, dy);
      if (dist < minD && dist > 0.0001) {
        const nx = dx / dist;
        const ny = dy / dist;
        ball.x = cx + nx * minD;
        ball.y = cy + ny * minD;
        // Surface velocity of flipper point
        const rArm = t * fl.len;
        const surfVx = -Math.sin(fl.angle) * fl.angVel * rArm;
        const surfVy = Math.cos(fl.angle) * fl.angVel * rArm;
        const relVx = ball.vx - surfVx;
        const relVy = ball.vy - surfVy;
        const relVn = relVx * nx + relVy * ny;
        if (relVn < 0) {
          const rest = Math.abs(fl.angVel) > 1 ? 0.72 : 0.42;
          ball.vx -= (1 + rest) * relVn * nx;
          ball.vy -= (1 + rest) * relVn * ny;
          if (Math.abs(fl.angVel) > 2) {
            ball.vx += surfVx * 0.55;
            ball.vy += surfVy * 0.55;
          }
        }
      }
    }

    // Pop bumpers
    for (const b of st.bumpers) {
      const dx = ball.x - b.x;
      const dy = ball.y - b.y;
      const dist = Math.hypot(dx, dy);
      const minD = PB_BALL_R + b.r;
      if (dist < minD && dist > 0.001) {
        const nx = dx / dist;
        const ny = dy / dist;
        ball.x = b.x + nx * (minD + 1);
        ball.y = b.y + ny * (minD + 1);
        if (!st.tilted) {
          const bounceSpd = Math.max(460, Math.min(820, Math.hypot(ball.vx, ball.vy) * 1.12));
          ball.vx = nx * bounceSpd;
          ball.vy = ny * bounceSpd;
          b.flash = 1;
          st.shake = Math.max(st.shake, 2.5);
          addScore(st, b.points, b.x, b.y, b.glow, soundEnabled);
          spawnBurst(st, b.x + nx * b.r, b.y + ny * b.r, b.glow, 8);
          playPinballSfx("bumper", soundEnabled);
        } else {
          const vn = ball.vx * nx + ball.vy * ny;
          if (vn < 0) {
            ball.vx -= 1.4 * vn * nx;
            ball.vy -= 1.4 * vn * ny;
          }
        }
      }
    }

    // Drop targets
    for (const tg of st.targets) {
      if (Math.abs(ball.x - tg.x) < PB_BALL_R + 7 && Math.abs(ball.y - tg.y) < PB_BALL_R + tg.w * 0.5) {
        ball.x = tg.x + tg.nx * (PB_BALL_R + 8);
        const vn = ball.vx * tg.nx + ball.vy * tg.ny;
        if (vn < 0) {
          ball.vx -= 1.75 * vn * tg.nx;
          ball.vy -= 1.75 * vn * tg.ny;
        }
        if (!tg.lit && !st.tilted) {
          tg.lit = true;
          tg.flash = 1;
          st.fuel = Math.min(100, st.fuel + 18);
          st.missionProgress += 1;
          addScore(st, 1200, tg.x, tg.y, "#bef264", soundEnabled);
          spawnBurst(st, tg.x, tg.y, "#bef264", 7);
          playPinballSfx("target", soundEnabled);

          if (st.targets.every((t) => t.lit)) {
            st.targets.forEach((t) => (t.lit = false));
            st.kickbackLeft = true;
            st.ballSaveTimer = Math.max(st.ballSaveTimer, 12);
            st.missionProgress = 0;
            st.missionLabel = "HYPERSPACE OVERDRIVE";
            addScore(st, 10000, PB_CENTER_X, 420, "#fde047", soundEnabled);
            playPinballSfx("rank", soundEnabled);
          }
        }
      }
    }

    // Rollover lanes
    for (const ro of st.rollovers) {
      if (ro.cooldown <= 0 && Math.hypot(ball.x - ro.x, ball.y - ro.y) < PB_BALL_R + 10) {
        ro.cooldown = 0.6;
        if (!st.tilted) {
          ro.lit = true;
          addScore(st, 750, ro.x, ro.y, "#22d3ee", soundEnabled);
          playPinballSfx("target", soundEnabled);
          if (st.rollovers.every((r) => r.lit)) {
            st.rollovers.forEach((r) => (r.lit = false));
            st.multiplier = Math.min(10, st.multiplier + 1);
            st.fuel = Math.min(100, st.fuel + 30);
            addScore(st, 5000, PB_CENTER_X, 165, "#fde047", soundEnabled);
            playPinballSfx("rank", soundEnabled);
          }
        }
      }
    }

    // Spinner orbit gate
    if (st.spinner.cooldown <= 0 && Math.hypot(ball.x - st.spinner.x, ball.y - st.spinner.y) < PB_BALL_R + st.spinner.r) {
      const spd = Math.hypot(ball.vx, ball.vy);
      if (spd > 110) {
        st.spinner.spinVel = Math.max(st.spinner.spinVel, spd * 0.085);
        st.spinner.cooldown = 0.25;
      }
    }

    // Wormhole vortex
    if (st.wormhole.cooldown <= 0 && Math.hypot(ball.x - st.wormhole.x, ball.y - st.wormhole.y) < st.wormhole.r) {
      st.wormhole.cooldown = 1.6;
      if (!st.tilted) {
        addScore(st, 5000, st.wormhole.x, st.wormhole.y, "#c084fc", soundEnabled);
        spawnBurst(st, st.wormhole.x, st.wormhole.y, "#c084fc", 14);
        playPinballSfx("wormhole", soundEnabled);
        st.fuel = Math.min(100, st.fuel + 25);
      }
      // Eject out toward upper bumpers
      ball.x = 220;
      ball.y = 205;
      ball.vx = (Math.random() - 0.5) * 180;
      ball.vy = 260;
    }

    // Left Outlane Kickback defense
    if (st.kickbackLeft && !st.tilted && ball.x < 64 && ball.y > 620 && ball.y < 680 && ball.vy > 0) {
      st.kickbackLeft = false;
      ball.vy = -820;
      ball.vx = 180;
      addScore(st, 2500, 46, 630, "#22d3ee", soundEnabled);
      spawnBurst(st, 46, 635, "#22d3ee", 10);
      playPinballSfx("launch", soundEnabled);
    }

    // Drain check
    if (ball.y > PB_H + 14 && !ball.inShooterLane) {
      if (st.ballSaveTimer > 0 && !st.tilted) {
        // Re-Entry Ball Save!
        ball.x = 435;
        ball.y = 678;
        ball.vx = 0;
        ball.vy = -1240;
        ball.trail = [];
        st.ballSaveTimer = 0;
        st.popups.push({ x: PB_CENTER_X, y: 580, text: "RE-ENTRY BALL SAVED!", color: "#4ade80", life: 1.3 });
        playPinballSfx("launch", soundEnabled);
      } else {
        playPinballSfx("drain", soundEnabled);
        st.tilted = false;
        st.tiltMeter = 0;
        if (st.ballNumber < st.totalBalls) {
          st.ballNumber += 1;
          st.multiplier = 1;
          st.kickbackLeft = true;
          st.ballSaveTimer = 10;
          st.fuel = 100;
          ball.x = 435;
          ball.y = 678;
          ball.vx = 0;
          ball.vy = 0;
          ball.trail = [];
          ball.inShooterLane = true;
        } else {
          st.phase = "gameover";
        }
      }
      break;
    }
  }
}

export function drawPinballScene25D(ctx: CanvasRenderingContext2D, st: PinballState): void {
  ctx.save();
  if (st.shake > 0.2) {
    ctx.translate((Math.random() - 0.5) * st.shake, (Math.random() - 0.5) * st.shake);
  }

  // 1. Brushed Metallic Cabinet Frame + Deep Space Cadet Playfield
  const cabGrad = ctx.createLinearGradient(0, 0, PB_W, PB_H);
  cabGrad.addColorStop(0, "#334155");
  cabGrad.addColorStop(0.5, "#1e293b");
  cabGrad.addColorStop(1, "#0f172a");
  ctx.fillStyle = cabGrad;
  ctx.fillRect(0, 0, PB_W, PB_H);

  // Playfield floor (recessed deep space navy with subtle nebula glow)
  ctx.save();
  ctx.beginPath();
  ctx.arc(PB_ARCH_CX, PB_ARCH_CY, PB_ARCH_R, Math.PI, 0, false);
  ctx.lineTo(456, 734);
  ctx.lineTo(316, 734);
  ctx.lineTo(240, 760);
  ctx.lineTo(122, 734);
  ctx.lineTo(24, 622);
  ctx.closePath();
  const pfGrad = ctx.createRadialGradient(PB_CENTER_X, 340, 20, PB_CENTER_X, 380, 420);
  pfGrad.addColorStop(0, "#172554");
  pfGrad.addColorStop(0.55, "#090f26");
  pfGrad.addColorStop(1, "#040712");
  ctx.fillStyle = pfGrad;
  ctx.fill();
  ctx.clip();

  // Subtle starfield & tactical grid decals
  ctx.fillStyle = "rgba(255,255,255,0.45)";
  for (let i = 0; i < 42; i++) {
    const sx = ((i * 97 + 19) % 430) + 24;
    const sy = ((i * 151 + 43) % 700) + 24;
    ctx.fillRect(sx, sy, i % 4 === 0 ? 2 : 1.2, i % 4 === 0 ? 2 : 1.2);
  }

  // Space Cadet Center Rank Star Emblem
  ctx.save();
  ctx.translate(PB_CENTER_X, 468);
  ctx.strokeStyle = "rgba(56, 189, 248, 0.35)";
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(0, 0, 56, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, 0, 42, 0, Math.PI * 2);
  ctx.strokeStyle = "rgba(250, 204, 21, 0.42)";
  ctx.stroke();
  ctx.fillStyle = "rgba(56, 189, 248, 0.14)";
  ctx.fill();

  // Rank text & Bonus Multiplier inside floor glass decal
  ctx.fillStyle = "#38bdf8";
  ctx.font = "bold 11px monospace";
  ctx.textAlign = "center";
  ctx.fillText(SPACE_RANKS[st.rankIndex], 0, -10);
  ctx.fillStyle = "#fde047";
  ctx.font = "900 19px monospace";
  ctx.fillText(`${st.multiplier}X`, 0, 12);
  ctx.fillStyle = "#94a3b8";
  ctx.font = "bold 9px monospace";
  ctx.fillText("BONUS MULT", 0, 26);
  ctx.restore();

  // Directional glowing orbit chevrons on playfield
  const drawChevron = (x: number, y: number, ang: number, color: string) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(ang);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, -10);
    ctx.lineTo(10, 6);
    ctx.lineTo(0, 1);
    ctx.lineTo(-10, 6);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  };
  const pulseA = 0.35 + 0.45 * Math.abs(Math.sin(st.t * 3.5));
  drawChevron(78, 285, -0.25, `rgba(34, 211, 238, ${pulseA})`);
  drawChevron(356, 285, 0.25, `rgba(236, 72, 153, ${pulseA})`);
  drawChevron(219, 396, 0, `rgba(250, 204, 21, ${pulseA})`);

  // Re-Entry Ball Save Shield Light between flippers
  const saveLit = st.ballSaveTimer > 0 && (st.ballSaveTimer > 3 || Math.floor(st.t * 8) % 2 === 0);
  ctx.beginPath();
  ctx.arc(PB_CENTER_X, 686, 17, 0, Math.PI * 2);
  ctx.fillStyle = saveLit ? "rgba(74, 222, 128, 0.28)" : "rgba(30, 41, 59, 0.65)";
  ctx.fill();
  ctx.strokeStyle = saveLit ? "#4ade80" : "#334155";
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = saveLit ? "#bbf7d0" : "#64748b";
  ctx.font = "bold 7px monospace";
  ctx.textAlign = "center";
  ctx.fillText("SAVE", PB_CENTER_X, 689);

  // Kickback light in left outlane
  ctx.beginPath();
  ctx.arc(45, 628, 10, 0, Math.PI * 2);
  ctx.fillStyle = st.kickbackLeft ? "rgba(34, 211, 238, 0.35)" : "rgba(15, 23, 42, 0.7)";
  ctx.fill();
  ctx.strokeStyle = st.kickbackLeft ? "#22d3ee" : "#334155";
  ctx.stroke();

  // 2. Wormhole Vortex
  ctx.save();
  ctx.translate(st.wormhole.x, st.wormhole.y);
  const wg = ctx.createRadialGradient(0, 0, 2, 0, 0, st.wormhole.r + 6);
  wg.addColorStop(0, "#020617");
  wg.addColorStop(0.55, "#7c3aed");
  wg.addColorStop(1, "rgba(192, 132, 252, 0)");
  ctx.fillStyle = wg;
  ctx.beginPath();
  ctx.arc(0, 0, st.wormhole.r + 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.rotate(st.wormhole.pulse);
  ctx.strokeStyle = "#e879f9";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, st.wormhole.r - 3, 0, Math.PI * 1.35);
  ctx.stroke();
  ctx.restore();

  // 3. Top Rollover Lanes ("X - P - ★")
  for (const ro of st.rollovers) {
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(ro.x - 13, ro.y - 18, 26, 36, 8);
    ctx.fillStyle = ro.lit ? "rgba(34, 211, 238, 0.35)" : "rgba(15, 23, 42, 0.85)";
    ctx.fill();
    ctx.strokeStyle = ro.lit ? "#22d3ee" : "#475569";
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = ro.lit ? "#ffffff" : "#94a3b8";
    ctx.font = "bold 12px monospace";
    ctx.textAlign = "center";
    ctx.fillText(ro.label, ro.x, ro.y + 4);
    ctx.restore();
  }

  // 4. Left & Right 3-Bank Drop Targets
  for (const tg of st.targets) {
    ctx.save();
    ctx.fillStyle = "rgba(0,0,0,0.45)";
    ctx.fillRect(tg.x - 4 + 2, tg.y - tg.w / 2 + 3, 8, tg.w);
    ctx.fillStyle = tg.flash > 0.1 ? "#ffffff" : tg.lit ? "#bef264" : "#f97316";
    ctx.strokeStyle = "#0f172a";
    ctx.lineWidth = 1.5;
    ctx.fillRect(tg.x - 4, tg.y - tg.w / 2, 8, tg.w);
    ctx.strokeRect(tg.x - 4, tg.y - tg.w / 2, 8, tg.w);
    ctx.restore();
  }

  // 5. Chrome Spinner Gate
  ctx.save();
  ctx.translate(st.spinner.x, st.spinner.y);
  const bladeH = Math.max(3, Math.abs(Math.cos(st.spinner.angle)) * 16);
  ctx.fillStyle = "#e2e8f0";
  ctx.strokeStyle = "#38bdf8";
  ctx.lineWidth = 1.5;
  ctx.fillRect(-13, -bladeH / 2, 26, bladeH);
  ctx.strokeRect(-13, -bladeH / 2, 26, bladeH);
  ctx.restore();

  // 6. Raised 2.5D Walls, Bevelled Chrome Rails & Slingshots
  for (const w of STATIC_WALLS) {
    if (w.oneWay) {
      ctx.save();
      ctx.setLineDash([4, 4]);
      ctx.strokeStyle = "rgba(148, 163, 184, 0.55)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(w.x1, w.y1);
      ctx.lineTo(w.x2, w.y2);
      ctx.stroke();
      ctx.restore();
      continue;
    }
    // 2.5D shadow underneath wall
    ctx.strokeStyle = "rgba(0,0,0,0.55)";
    ctx.lineWidth = 7;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(w.x1 + 2, w.y1 + 4);
    ctx.lineTo(w.x2 + 2, w.y2 + 4);
    ctx.stroke();

    // Chrome/Electric rail body
    ctx.strokeStyle = w.isSling
      ? st.slingFlash[w.isSling] > 0.1
        ? "#ffffff"
        : "#38bdf8"
      : "#94a3b8";
    ctx.lineWidth = w.isSling ? 5 : 4.5;
    ctx.beginPath();
    ctx.moveTo(w.x1, w.y1);
    ctx.lineTo(w.x2, w.y2);
    ctx.stroke();

    // Specular highlight top edge
    ctx.strokeStyle = w.isSling ? "#bae6fd" : "#e2e8f0";
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(w.x1, w.y1 - 1);
    ctx.lineTo(w.x2, w.y2 - 1);
    ctx.stroke();
  }

  // Raised Slingshot 2.5D Caps
  const drawSlingCap = (pts: [number, number][], flash: number) => {
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    ctx.lineTo(pts[1][0], pts[1][1]);
    ctx.lineTo(pts[2][0], pts[2][1]);
    ctx.closePath();
    const g = ctx.createLinearGradient(pts[0][0], pts[0][1], pts[2][0], pts[2][1]);
    g.addColorStop(0, flash > 0.1 ? "#7dd3fc" : "#1e3a8a");
    g.addColorStop(1, "#0f172a");
    ctx.fillStyle = g;
    ctx.fill();
    ctx.strokeStyle = flash > 0.1 ? "#ffffff" : "#38bdf8";
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();
  };
  drawSlingCap([[90, 522], [90, 586], [140, 612]], st.slingFlash.left);
  drawSlingCap([[348, 522], [348, 586], [298, 612]], st.slingFlash.right);

  // 7. 2.5D Space Cadet Pop Bumpers
  for (const b of st.bumpers) {
    ctx.save();
    const scale = 1 + b.flash * 0.14;
    ctx.translate(b.x, b.y);
    ctx.scale(scale, scale);

    // Drop shadow
    ctx.beginPath();
    ctx.arc(3, 5, b.r + 2, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(0,0,0,0.55)";
    ctx.fill();

    // Outer glowing shock ring
    if (b.flash > 0.05) {
      ctx.beginPath();
      ctx.arc(0, 0, b.r + 8 * b.flash, 0, Math.PI * 2);
      ctx.strokeStyle = b.glow;
      ctx.lineWidth = 2.5;
      ctx.globalAlpha = b.flash;
      ctx.stroke();
      ctx.globalAlpha = 1;
    }

    // 2.5D Skirt & Domed Cap
    const bg = ctx.createRadialGradient(-b.r * 0.3, -b.r * 0.35, 2, 0, 0, b.r);
    bg.addColorStop(0, "#ffffff");
    bg.addColorStop(0.28, b.glow);
    bg.addColorStop(0.75, b.color);
    bg.addColorStop(1, "#090d16");
    ctx.beginPath();
    ctx.arc(0, 0, b.r, 0, Math.PI * 2);
    ctx.fillStyle = bg;
    ctx.fill();
    ctx.strokeStyle = "#f8fafc";
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = "#090d16";
    ctx.font = "900 9px monospace";
    ctx.textAlign = "center";
    ctx.fillText(String(b.points), 0, 3);
    ctx.restore();
  }

  // 8. Plunger Spring in Shooter Lane
  ctx.save();
  const plungerTop = 688 + st.plunger.pull * 32 - st.plunger.springAnim * 8;
  // Coiled spring
  ctx.strokeStyle = "#cbd5e1";
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  const coils = 7;
  for (let i = 0; i <= coils; i++) {
    const cy = plungerTop + ((734 - plungerTop) * i) / coils;
    const cx = i % 2 === 0 ? 426 : 444;
    if (i === 0) ctx.moveTo(435, plungerTop);
    else ctx.lineTo(cx, cy);
  }
  ctx.stroke();
  // Plunger chrome tip
  ctx.fillStyle = st.plunger.charging ? "#fbbf24" : "#e2e8f0";
  ctx.fillRect(424, plungerTop - 5, 22, 6);
  ctx.restore();

  // 9. 2.5D Bevelled Flippers
  for (const fl of st.flippers) {
    ctx.save();
    ctx.translate(fl.x, fl.y);
    ctx.rotate(fl.angle);

    // Shadow
    ctx.beginPath();
    ctx.moveTo(2, -5);
    ctx.lineTo(fl.len + 2, 0);
    ctx.lineTo(2, 12);
    ctx.closePath();
    ctx.fillStyle = "rgba(0,0,0,0.52)";
    ctx.fill();

    // Flipper body (tapered capsule)
    const fg = ctx.createLinearGradient(0, -9, 0, 9);
    fg.addColorStop(0, "#f8fafc");
    fg.addColorStop(0.45, "#0ea5e9");
    fg.addColorStop(1, "#0369a1");
    ctx.beginPath();
    ctx.arc(0, 0, 8.5, Math.PI * 0.5, Math.PI * 1.5);
    ctx.lineTo(fl.len, -5.2);
    ctx.arc(fl.len, 0, 5.2, -Math.PI * 0.5, Math.PI * 0.5);
    ctx.closePath();
    ctx.fillStyle = fg;
    ctx.fill();
    ctx.strokeStyle = "#e0f2fe";
    ctx.lineWidth = 1.6;
    ctx.stroke();

    // Pivot cap
    ctx.beginPath();
    ctx.arc(0, 0, 4, 0, Math.PI * 2);
    ctx.fillStyle = "#fde047";
    ctx.fill();
    ctx.restore();
  }

  // 10. Ball Trail & 2.5D Chrome Steel Pinball
  for (let i = 0; i < st.ball.trail.length; i++) {
    const pt = st.ball.trail[i];
    const frac = (i + 1) / st.ball.trail.length;
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, PB_BALL_R * frac * 0.72, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(56, 189, 248, ${frac * 0.24})`;
    ctx.fill();
  }

  // Pinball drop shadow + sphere shading
  ctx.beginPath();
  ctx.arc(st.ball.x + 2.5, st.ball.y + 4, PB_BALL_R, 0, Math.PI * 2);
  ctx.fillStyle = "rgba(0,0,0,0.55)";
  ctx.fill();

  const ballGrad = ctx.createRadialGradient(
    st.ball.x - 3.5,
    st.ball.y - 3.5,
    1.5,
    st.ball.x,
    st.ball.y,
    PB_BALL_R,
  );
  ballGrad.addColorStop(0, "#ffffff");
  ballGrad.addColorStop(0.35, "#e2e8f0");
  ballGrad.addColorStop(0.75, "#64748b");
  ballGrad.addColorStop(1, "#0f172a");
  ctx.beginPath();
  ctx.arc(st.ball.x, st.ball.y, PB_BALL_R, 0, Math.PI * 2);
  ctx.fillStyle = ballGrad;
  ctx.fill();

  // Particles & Score Popups
  for (const p of st.particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  for (const pop of st.popups) {
    ctx.globalAlpha = Math.min(1, pop.life * 1.4);
    ctx.font = "900 13px monospace";
    ctx.textAlign = "center";
    ctx.fillStyle = "#020617";
    ctx.fillText(pop.text, pop.x + 1, pop.y + 1);
    ctx.fillStyle = pop.color;
    ctx.fillText(pop.text, pop.x, pop.y);
  }
  ctx.globalAlpha = 1;

  // Shooter Lane Prompt if ball resting
  if (st.phase === "playing" && st.ball.inShooterLane && st.ball.y >= 670) {
    ctx.fillStyle = "rgba(8, 13, 24, 0.85)";
    ctx.fillRect(108, 492, 222, 26);
    ctx.strokeStyle = "#bef264";
    ctx.strokeRect(108, 492, 222, 26);
    ctx.fillStyle = "#bef264";
    ctx.font = "bold 11px monospace";
    ctx.textAlign = "center";
    ctx.fillText("HOLD & RELEASE [SPACE] TO LAUNCH", PB_CENTER_X, 509);
  }

  ctx.restore(); // end playfield clip

  // Outer dome chrome arch border
  ctx.beginPath();
  ctx.arc(PB_ARCH_CX, PB_ARCH_CY, PB_ARCH_R, Math.PI, 0, false);
  ctx.strokeStyle = "#94a3b8";
  ctx.lineWidth = 4;
  ctx.stroke();

  // Cabinet Corner Bolts
  for (const [bx, by] of [[12, 12], [PB_W - 12, 12], [12, PB_H - 12], [PB_W - 12, PB_H - 12]]) {
    ctx.beginPath();
    ctx.arc(bx, by, 5, 0, Math.PI * 2);
    ctx.fillStyle = "#94a3b8";
    ctx.fill();
    ctx.strokeStyle = "#0f172a";
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }

  ctx.restore();
}
