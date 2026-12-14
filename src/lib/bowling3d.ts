import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";

export const ALL_PINS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];

// Standard triangular 10-pin rack coordinates (meters in alley space)
export const PIN_LAYOUT: Array<{ n: number; x: number; z: number }> = [
  { n: 1, x: 0, z: -15.4 },
  { n: 2, x: -0.155, z: -15.67 },
  { n: 3, x: 0.155, z: -15.67 },
  { n: 4, x: -0.31, z: -15.94 },
  { n: 5, x: 0, z: -15.94 },
  { n: 6, x: 0.31, z: -15.94 },
  { n: 7, x: -0.465, z: -16.21 },
  { n: 8, x: -0.155, z: -16.21 },
  { n: 9, x: 0.155, z: -16.21 },
  { n: 10, x: 0.465, z: -16.21 },
];

export interface FrameCell {
  r1: number | null;
  r2: number | null;
  r3: number | null;
  cum: number | null;
  isStrike: boolean;
  isSpare: boolean;
}

export function scoreBowlingGame(rolls: number[]): number {
  let total = 0;
  let i = 0;
  for (let f = 0; f < 10; f++) {
    const a = rolls[i];
    const b = rolls[i + 1];
    const c = rolls[i + 2];
    if (a === undefined) break;
    if (a === 10) {
      total += 10 + (b ?? 0) + (c ?? 0);
      i += 1;
    } else if (b === undefined) {
      total += a;
      i += 2;
    } else if (a + b === 10) {
      total += 10 + (c ?? 0);
      i += 2;
    } else {
      total += a + b;
      i += 2;
    }
  }
  return total;
}

export function computeBowlingFrames(rolls: number[]): FrameCell[] {
  const frames: FrameCell[] = [];
  let i = 0;
  let running = 0;
  for (let f = 0; f < 10; f++) {
    const a = rolls[i];
    const b = rolls[i + 1];
    const c = rolls[i + 2];
    if (a === undefined) {
      frames.push({ r1: null, r2: null, r3: null, cum: null, isStrike: false, isSpare: false });
      continue;
    }
    if (f < 9) {
      if (a === 10) {
        const ready = b !== undefined && c !== undefined;
        if (ready) running += 10 + b + c;
        frames.push({ r1: 10, r2: null, r3: null, cum: ready ? running : null, isStrike: true, isSpare: false });
        i += 1;
      } else if (b === undefined) {
        frames.push({ r1: a, r2: null, r3: null, cum: null, isStrike: false, isSpare: false });
        i += 2;
      } else if (a + b === 10) {
        const ready = c !== undefined;
        if (ready) running += 10 + c;
        frames.push({ r1: a, r2: b, r3: null, cum: ready ? running : null, isStrike: false, isSpare: true });
        i += 2;
      } else {
        running += a + b;
        frames.push({ r1: a, r2: b, r3: null, cum: running, isStrike: false, isSpare: false });
        i += 2;
      }
    } else {
      // Frame 10
      const hasB = b !== undefined;
      const bonusNeeded = a === 10 || (hasB && a + b === 10);
      const ready = hasB && (!bonusNeeded || c !== undefined);
      if (ready) running += a + (b ?? 0) + (c ?? 0);
      frames.push({
        r1: a,
        r2: b ?? null,
        r3: c ?? null,
        cum: ready ? running : null,
        isStrike: a === 10,
        isSpare: a < 10 && hasB && a + b === 10,
      });
      i += 3;
    }
  }
  return frames;
}

// Seeded PRNG for reproducible pin scatter across multiplayer peers
function makePrng(seed: number) {
  let s = (Math.floor(seed) || 123456) >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

let sharedAudioCtx: AudioContext | null = null;
export function playBowlSfx(type: "roll" | "hit" | "strike" | "spare" | "gutter", soundEnabled = true) {
  if (!soundEnabled || typeof window === "undefined") return;
  try {
    const AudioCtx =
      window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!sharedAudioCtx) sharedAudioCtx = new AudioCtx();
    const ctx = sharedAudioCtx;
    if (ctx.state === "suspended") ctx.resume();
    const now = ctx.currentTime;

    if (type === "roll") {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(110, now);
      osc.frequency.exponentialRampToValueAtTime(58, now + 0.45);
      gain.gain.setValueAtTime(0.08, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.45);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.45);
    } else if (type === "hit") {
      // Crisp wooden pin clatter burst
      [620, 940, 1280].forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(freq, now + idx * 0.03);
        osc.frequency.exponentialRampToValueAtTime(freq * 0.45, now + idx * 0.03 + 0.14);
        gain.gain.setValueAtTime(0.11, now + idx * 0.03);
        gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.03 + 0.14);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + idx * 0.03);
        osc.stop(now + idx * 0.03 + 0.15);
      });
    } else if (type === "strike" || type === "spare") {
      const notes = type === "strike" ? [523.25, 659.25, 783.99, 1046.5] : [440, 554.37, 659.25];
      notes.forEach((f, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "triangle";
        osc.frequency.setValueAtTime(f, now + idx * 0.07);
        gain.gain.setValueAtTime(0.12, now + idx * 0.07);
        gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.07 + 0.35);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + idx * 0.07);
        osc.stop(now + idx * 0.07 + 0.36);
      });
    } else if (type === "gutter") {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(190, now);
      osc.frequency.exponentialRampToValueAtTime(75, now + 0.35);
      gain.gain.setValueAtTime(0.09, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.35);
    }
  } catch {
    // AudioContext blocked or unavailable
  }
}

function makeWoodPlankTexture(): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#d9a966";
  ctx.fillRect(0, 0, 512, 512);

  const boards = 16;
  const bw = 512 / boards;
  for (let i = 0; i < boards; i++) {
    const shade = (i % 3) * 8 - 8;
    const r = Math.min(255, Math.max(0, 218 + shade));
    const g = Math.min(255, Math.max(0, 168 + shade));
    const b = Math.min(255, Math.max(0, 102 + Math.floor(shade * 0.7)));
    ctx.fillStyle = `rgb(${r},${g},${b})`;
    ctx.fillRect(i * bw, 0, bw - 1, 512);
    ctx.fillStyle = "rgba(80,45,15,0.16)";
    ctx.fillRect((i + 1) * bw - 1, 0, 1, 512);
    // wood grain lines
    for (let k = 0; k < 6; k++) {
      ctx.fillStyle = "rgba(110,60,20,0.08)";
      ctx.fillRect(i * bw + ((k * 7) % Math.max(4, bw - 4)), (k * 79) % 512, 1.5, 95);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 6);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makePinTexture(bodyHex = "#fafaf7", stripeHex = "#dc2626"): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 128;
  c.height = 256;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = bodyHex;
  ctx.fillRect(0, 0, 128, 256);
  // Twin neck stripes
  ctx.fillStyle = stripeHex;
  ctx.fillRect(0, 62, 128, 12);
  ctx.fillRect(0, 82, 128, 12);
  // Base trim ring
  ctx.fillStyle = "rgba(0,0,0,0.16)";
  ctx.fillRect(0, 240, 128, 16);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export interface BallStyleSpec {
  color: string;
  pattern?: string;
  alt?: string;
}

export interface PinStyleSpec {
  color: string;
  stripeColor?: string;
  pattern?: string;
}

function makeBallTexture(hex: string, pattern = "solid", alt = "#ffffff"): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext("2d")!;

  if (pattern === "rainbow") {
    const grad = ctx.createLinearGradient(0, 0, 256, 256);
    grad.addColorStop(0, "#ff2fb9");
    grad.addColorStop(0.25, "#facc15");
    grad.addColorStop(0.5, "#4ade80");
    grad.addColorStop(0.75, "#38bdf8");
    grad.addColorStop(1, "#a855f7");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);
  } else {
    ctx.fillStyle = hex;
    ctx.fillRect(0, 0, 256, 256);
  }

  if (pattern === "stars") {
    for (let i = 0; i < 65; i++) {
      const sx = (i * 73) % 256;
      const sy = (i * 137) % 256;
      ctx.fillStyle = i % 3 === 0 ? alt : "#ffffff";
      ctx.beginPath();
      ctx.arc(sx, sy, (i % 3) + 1, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (pattern === "stripes") {
    ctx.fillStyle = alt;
    for (let y = 12; y < 256; y += 44) {
      ctx.fillRect(0, y, 256, 16);
    }
  }

  // Marbled glossy swirl bands
  ctx.strokeStyle = pattern === "chrome" ? alt : "rgba(255,255,255,0.28)";
  ctx.globalAlpha = pattern === "chrome" ? 0.35 : 1;
  ctx.lineWidth = 14;
  for (let i = 0; i < 6; i++) {
    ctx.beginPath();
    ctx.moveTo(0, i * 44);
    ctx.bezierCurveTo(85, i * 44 - 24, 170, i * 44 + 24, 256, i * 44);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  ctx.strokeStyle = "rgba(0,0,0,0.2)";
  ctx.lineWidth = 8;
  for (let i = 0; i < 4; i++) {
    ctx.beginPath();
    ctx.moveTo(0, 20 + i * 64);
    ctx.bezierCurveTo(90, 48 + i * 64, 166, -6 + i * 64, 256, 20 + i * 64);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export interface ThrowParams {
  laneX: number; // -0.55 .. 0.55
  aimAngle: number; // -0.22 .. 0.22 radians
  power: number; // 0.15 .. 1.0
  spin: number; // -1.0 .. 1.0
  seed: number;
  ballColor?: string;
  ballPattern?: string;
  ballAlt?: string;
}

export interface ThrowOutcome {
  knocked: number;
  standingAfter: number[];
  gutter: boolean;
}

interface PinSim {
  n: number;
  mesh: THREE.Group;
  baseX: number;
  baseZ: number;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  rx: number;
  rz: number;
  vrx: number;
  vrz: number;
  fallen: boolean;
  up: boolean;
}

export interface BowlingEngine {
  setAimGuide: (laneX: number, aimAngle: number, spin: number, visible: boolean) => void;
  setBallColor: (hex: string) => void;
  setBallStyle: (spec: BallStyleSpec) => void;
  setPinStyle: (spec: PinStyleSpec) => void;
  resetRack: (standingIds: number[], withSweep?: boolean) => void;
  roll: (params: ThrowParams) => Promise<ThrowOutcome>;
  resize: (width: number, height: number) => void;
  dispose: () => void;
}

export function createBowlingScene(canvas: HTMLCanvasElement): BowlingEngine {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;

  // Software WebGL guard
  let isSoftwareGl = false;
  try {
    const gl = renderer.getContext();
    const glRenderer = String(gl?.getParameter(gl.RENDERER) || "");
    isSoftwareGl = /SwiftShader|llvmpipe|softpipe/i.test(glRenderer);
  } catch {
    isSoftwareGl = true;
  }

  const w0 = canvas.clientWidth || 720;
  const h0 = canvas.clientHeight || 390;
  renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(w0, h0, false);
  renderer.shadowMap.enabled = !isSoftwareGl;
  if (!isSoftwareGl) renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x090d1a);
  scene.fog = new THREE.FogExp2(0x090d1a, 0.025);

  // Image-based environment reflections
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = envTex;

  const camera = new THREE.PerspectiveCamera(46, w0 / h0, 0.1, 80);
  camera.position.set(0, 1.55, 2.85);
  camera.lookAt(0, 0.28, -9);

  // Lighting
  const hemi = new THREE.HemisphereLight(0xdbeafe, 0x1e293b, 0.75);
  scene.add(hemi);

  const keyLight = new THREE.DirectionalLight(0xfffbeb, 1.6);
  keyLight.position.set(3.2, 7.5, 4.5);
  if (!isSoftwareGl) {
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 30;
    keyLight.shadow.camera.left = -4;
    keyLight.shadow.camera.right = 4;
    keyLight.shadow.camera.top = 12;
    keyLight.shadow.camera.bottom = -18;
  }
  scene.add(keyLight);

  const pinDeckLight = new THREE.SpotLight(0x38bdf8, 4.5, 18, Math.PI / 4, 0.5);
  pinDeckLight.position.set(0, 4.2, -14.2);
  pinDeckLight.target.position.set(0, 0, -15.8);
  scene.add(pinDeckLight, pinDeckLight.target);

  // Materials & textures
  const disposables: Array<{ dispose: () => void }> = [];
  const track = <T extends { dispose: () => void }>(d: T): T => {
    disposables.push(d);
    return d;
  };

  const woodTex = track(makeWoodPlankTexture());
  const pinTex = track(makePinTexture());
  let currentBallKey = "#38bdf8|solid|#ffffff";
  let currentPinKey = "#fafaf7|#dc2626|stripes";
  const ballTex = track(makeBallTexture("#38bdf8", "solid", "#ffffff"));

  // Alley deck (width 1.38m, length 19m from z=+1.8 to z=-17.2)
  const LANE_HALF = 0.69;
  const GUTTER_CENTER = 0.84;
  const laneGeo = track(new THREE.BoxGeometry(LANE_HALF * 2, 0.16, 19.2));
  const laneMat = track(
    new THREE.MeshStandardMaterial({
      map: woodTex,
      roughness: 0.14,
      metalness: 0.06,
      envMapIntensity: 1.25,
    })
  );
  const laneMesh = new THREE.Mesh(laneGeo, laneMat);
  laneMesh.position.set(0, -0.08, -7.7);
  laneMesh.receiveShadow = true;
  scene.add(laneMesh);

  // Gutters (U-troughs on left & right)
  const gutterGeo = track(new THREE.CylinderGeometry(0.14, 0.14, 19.2, 16, 1, false, 0, Math.PI));
  gutterGeo.rotateZ(Math.PI / 2);
  gutterGeo.rotateY(Math.PI / 2);
  const gutterMat = track(new THREE.MeshStandardMaterial({ color: 0x151926, roughness: 0.45, metalness: 0.45, side: THREE.DoubleSide }));
  [-GUTTER_CENTER, GUTTER_CENTER].forEach((gx) => {
    const g = new THREE.Mesh(gutterGeo, gutterMat);
    g.position.set(gx, -0.03, -7.7);
    scene.add(g);
  });

  // Neon outer rail dividers + overhead arcade light arches
  const railGeo = track(new THREE.BoxGeometry(0.14, 0.14, 19.4));
  const railMat = track(new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.25, metalness: 0.6 }));
  const neonStripGeo = track(new THREE.BoxGeometry(0.03, 0.03, 19.2));
  const neonCyanMat = track(new THREE.MeshStandardMaterial({ color: 0x00e5ff, emissive: 0x00e5ff, emissiveIntensity: 1.3 }));
  const neonPinkMat = track(new THREE.MeshStandardMaterial({ color: 0xff2fb9, emissive: 0xff2fb9, emissiveIntensity: 1.1 }));

  [-1.04, 1.04].forEach((rx, idx) => {
    const rail = new THREE.Mesh(railGeo, railMat);
    rail.position.set(rx, 0.04, -7.7);
    scene.add(rail);
    const strip = new THREE.Mesh(neonStripGeo, idx === 0 ? neonCyanMat : neonPinkMat);
    strip.position.set(rx + (idx === 0 ? 0.06 : -0.06), 0.12, -7.7);
    scene.add(strip);
  });

  // Neighboring visual side floor for arcade arena depth
  const sideFloorGeo = track(new THREE.PlaneGeometry(18, 26));
  const sideFloorMat = track(new THREE.MeshStandardMaterial({ color: 0x0b1222, roughness: 0.7 }));
  const sideFloor = new THREE.Mesh(sideFloorGeo, sideFloorMat);
  sideFloor.rotation.x = -Math.PI / 2;
  sideFloor.position.set(0, -0.17, -8);
  scene.add(sideFloor);

  // Foul line & 7 range arrows on lane
  const foulGeo = track(new THREE.PlaneGeometry(LANE_HALF * 2, 0.03));
  const foulMat = track(new THREE.MeshBasicMaterial({ color: 0xef4444 }));
  const foulLine = new THREE.Mesh(foulGeo, foulMat);
  foulLine.rotation.x = -Math.PI / 2;
  foulLine.position.set(0, 0.002, -0.6);
  scene.add(foulLine);

  const arrowGeo = track(new THREE.ConeGeometry(0.032, 0.12, 3));
  arrowGeo.rotateX(-Math.PI / 2);
  const arrowMat = track(new THREE.MeshBasicMaterial({ color: 0x3b1e08 }));
  for (let i = -3; i <= 3; i++) {
    const arr = new THREE.Mesh(arrowGeo, arrowMat);
    arr.position.set(i * 0.16, 0.003, -4.4 - Math.abs(i) * 0.14);
    arr.scale.set(1, 0.1, 1);
    scene.add(arr);
  }

  // Glowing archway & Pinsetter Hood at end of alley
  const archGeo = track(new THREE.TorusGeometry(1.18, 0.06, 12, 32, Math.PI));
  const archMat = track(new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 0.9 }));
  [-4.5, -10.5].forEach((az) => {
    const arch = new THREE.Mesh(archGeo, archMat);
    arch.position.set(0, 0.1, az);
    scene.add(arch);
  });

  const hoodGeo = track(new THREE.BoxGeometry(2.3, 1.35, 1.4));
  const hoodMat = track(new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.35, metalness: 0.5 }));
  const hood = new THREE.Mesh(hoodGeo, hoodMat);
  hood.position.set(0, 0.85, -17.3);
  scene.add(hood);

  // Sweeper bar (animates down on reset)
  const sweepGeo = track(new THREE.BoxGeometry(1.42, 0.08, 0.06));
  const sweepMat = track(new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.8, roughness: 0.2 }));
  const sweepBar = new THREE.Mesh(sweepGeo, sweepMat);
  sweepBar.position.set(0, 0.58, -14.8);
  scene.add(sweepBar);

  // Lathe geometry for realistic bowling pins (height ~0.38m)
  const pinPoints = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.028, 0.0),
    new THREE.Vector2(0.056, 0.08),
    new THREE.Vector2(0.062, 0.14),
    new THREE.Vector2(0.042, 0.22),
    new THREE.Vector2(0.024, 0.275),
    new THREE.Vector2(0.034, 0.325),
    new THREE.Vector2(0.032, 0.365),
    new THREE.Vector2(0.0, 0.382),
  ];
  const pinGeo = track(new THREE.LatheGeometry(pinPoints, 20));
  const pinMat = track(
    new THREE.MeshStandardMaterial({
      map: pinTex,
      roughness: 0.18,
      metalness: 0.05,
    })
  );

  const pins: PinSim[] = PIN_LAYOUT.map((p) => {
    const grp = new THREE.Group();
    const m = new THREE.Mesh(pinGeo, pinMat);
    m.castShadow = !isSoftwareGl;
    m.receiveShadow = true;
    grp.add(m);
    grp.position.set(p.x, 0, p.z);
    scene.add(grp);
    return {
      n: p.n,
      mesh: grp,
      baseX: p.x,
      baseZ: p.z,
      x: p.x,
      y: 0,
      z: p.z,
      vx: 0,
      vy: 0,
      vz: 0,
      rx: 0,
      rz: 0,
      vrx: 0,
      vrz: 0,
      fallen: false,
      up: true,
    };
  });

  // Bowling ball group (radius 0.109m) with 3 recessed dark finger holes
  const BALL_R = 0.109;
  const ballGroup = new THREE.Group();
  const ballGeo = track(new THREE.SphereGeometry(BALL_R, 32, 24));
  const ballMat = track(
    new THREE.MeshStandardMaterial({
      map: ballTex,
      roughness: 0.12,
      metalness: 0.22,
      envMapIntensity: 1.4,
    })
  );
  const ballSphere = new THREE.Mesh(ballGeo, ballMat);
  ballSphere.castShadow = !isSoftwareGl;
  ballGroup.add(ballSphere);

  const holeGeo = track(new THREE.CylinderGeometry(0.011, 0.011, 0.015, 10));
  const holeMat = track(new THREE.MeshBasicMaterial({ color: 0x050508 }));
  [
    [0.0, BALL_R * 0.96, 0.02],
    [-0.018, BALL_R * 0.94, -0.02],
    [0.018, BALL_R * 0.94, -0.02],
  ].forEach(([hx, hy, hz]) => {
    const h = new THREE.Mesh(holeGeo, holeMat);
    h.position.set(hx, hy, hz);
    ballGroup.add(h);
  });

  ballGroup.position.set(0, BALL_R, 0.8);
  scene.add(ballGroup);

  // High-contrast 3D glowing chevron aim guide + target reticle on lane
  const guideGroup = new THREE.Group();
  const GUIDE_SEGMENTS = 18;
  const segBackingGeo = track(new THREE.BoxGeometry(0.11, 0.006, 0.42));
  const segBackingMat = track(new THREE.MeshBasicMaterial({ color: 0x070b14, transparent: true, opacity: 0.85 }));
  const segGlowGeo = track(new THREE.BoxGeometry(0.068, 0.01, 0.36));
  const segGlowMat = track(new THREE.MeshBasicMaterial({ color: 0xb6ff00 }));
  const segTipGeo = track(new THREE.ConeGeometry(0.075, 0.18, 3));
  segTipGeo.rotateX(-Math.PI / 2);
  const segTipMat = track(new THREE.MeshBasicMaterial({ color: 0x00e5ff }));

  const guideSteps: Array<{ holder: THREE.Group; glow: THREE.Mesh }> = [];
  for (let i = 0; i < GUIDE_SEGMENTS; i++) {
    const holder = new THREE.Group();
    const back = new THREE.Mesh(segBackingGeo, segBackingMat);
    const glow = new THREE.Mesh(segGlowGeo, segGlowMat);
    glow.position.y = 0.004;
    holder.add(back, glow);
    if (i % 2 === 1) {
      const tip = new THREE.Mesh(segTipGeo, segTipMat);
      tip.position.set(0, 0.008, -0.2);
      tip.scale.set(1, 0.18, 1);
      holder.add(tip);
    }
    guideGroup.add(holder);
    guideSteps.push({ holder, glow });
  }

  // Glowing target ring near the pocket
  const reticleRingGeo = track(new THREE.RingGeometry(0.09, 0.15, 24));
  reticleRingGeo.rotateX(-Math.PI / 2);
  const reticleMat = track(new THREE.MeshBasicMaterial({ color: 0x00e5ff, side: THREE.DoubleSide }));
  const reticleMesh = new THREE.Mesh(reticleRingGeo, reticleMat);
  reticleMesh.position.y = 0.014;
  guideGroup.add(reticleMesh);

  scene.add(guideGroup);

  // Pre-allocated camera scratch vectors (Zero-GC inside RAF)
  const camTargetPos = new THREE.Vector3(0, 1.55, 2.85);
  const camLookAt = new THREE.Vector3(0, 0.28, -9);
  const camCurrentLook = new THREE.Vector3(0, 0.28, -9);

  // Active simulation state
  let mode: "idle" | "rolling" | "settling" = "idle";
  let ballX = 0;
  let ballY = BALL_R;
  let ballZ = 0.8;
  let ballVx = 0;
  let ballVz = 0;
  let ballSpin = 0;
  let inGutter = false;
  let impactHit = false;
  let sweepT = 0;
  let activePrng = makePrng(1);
  let settleTimer = 0;
  let resolveRoll: ((out: ThrowOutcome) => void) | null = null;
  let disposed = false;

  const updateGuideLine = (laneX: number, aimAngle: number, spin: number, visible: boolean) => {
    guideGroup.visible = visible;
    if (!visible) return;
    let gx = laneX;
    let gz = 0.45;
    const stepZ = -0.84;
    let vx = Math.sin(aimAngle);
    for (let i = 0; i < GUIDE_SEGMENTS; i++) {
      const nextVx = vx + spin * 0.022;
      const nextGx = gx + nextVx * 0.72;
      const nextGz = gz + stepZ;
      const dx = nextGx - gx;
      const dz = nextGz - gz;
      const clampedX = Math.max(-LANE_HALF + 0.06, Math.min(LANE_HALF - 0.06, (gx + nextGx) * 0.5));
      const item = guideSteps[i];
      item.holder.position.set(clampedX, 0.014, (gz + nextGz) * 0.5);
      item.holder.rotation.y = Math.atan2(-dx, -dz);
      item.holder.visible = Math.abs(gx) <= LANE_HALF + 0.04;
      gx = nextGx;
      gz = nextGz;
      vx = nextVx;
    }
    reticleMesh.position.set(Math.max(-LANE_HALF, Math.min(LANE_HALF, gx)), 0.016, Math.max(-15.5, gz));
  };

  let animId = 0;
  let lastNow = performance.now();

  const stepPhysics = (dt: number) => {
    if (sweepT > 0) {
      sweepT = Math.max(0, sweepT - dt);
      const wave = Math.sin((1 - sweepT / 0.55) * Math.PI);
      sweepBar.position.y = 0.58 - wave * 0.42;
      sweepBar.position.z = -14.8 - wave * 1.15;
    } else {
      sweepBar.position.set(0, 0.58, -14.8);
    }

    if (mode === "rolling") {
      guideGroup.visible = false;

      // Apply spin hook once ball passes down into drier lane section
      if (!inGutter) {
        const hookFactor = ballZ < -5 ? 1.55 : 0.48;
        ballVx += ballSpin * hookFactor * dt;
      }

      ballX += ballVx * dt;
      ballZ += ballVz * dt;

      // Gutter check
      if (!inGutter && Math.abs(ballX) > LANE_HALF + 0.03) {
        inGutter = true;
        ballX = Math.sign(ballX) * GUTTER_CENTER;
        ballY = BALL_R - 0.095;
        ballVx = 0;
      }
      if (inGutter) {
        ballX = Math.sign(ballX) * GUTTER_CENTER;
        ballY = BALL_R - 0.095;
      }

      // Spin ball forward visually
      ballGroup.rotation.x -= (Math.abs(ballVz) / BALL_R) * dt;
      ballGroup.rotation.z -= (ballSpin * 4.5) * dt;
      ballGroup.position.set(ballX, ballY, ballZ);

      // Ball -> pin collisions
      if (!inGutter && ballZ < -14.9 && ballZ > -16.8) {
        for (const p of pins) {
          if (!p.up) continue;
          const dx = p.x - ballX;
          const dz = p.z - ballZ;
          const minD = BALL_R + 0.062;
          const d = Math.hypot(dx, dz);
          if (d < minD) {
            if (!impactHit) {
              impactHit = true;
            }
            const nx = (dx / (d || 0.001)) + (activePrng() - 0.5) * 0.14;
            const nz = (dz / (d || 0.001)) - 0.35;
            const speedMag = Math.hypot(ballVx, ballVz) * 0.62;
            p.vx += nx * speedMag;
            p.vz += nz * speedMag;
            p.vy += 0.8 + activePrng() * 1.1;
            p.vrx = (activePrng() - 0.5) * 14 - 8;
            p.vrz = (activePrng() - 0.5) * 16;
            p.fallen = true;
            // Slight ball deflection
            ballVx += (ballX - p.x) * 1.2;
          }
        }
      }

      if (ballZ < -17.3) {
        mode = "settling";
        settleTimer = 1.05;
      }
    }

    if (mode === "rolling" || mode === "settling") {
      // Pin physics & pin-to-pin scatter chain
      for (let i = 0; i < pins.length; i++) {
        const a = pins[i];
        if (!a.up) continue;
        if (!a.fallen && (Math.abs(a.vx) > 0.25 || Math.abs(a.vz) > 0.25)) {
          a.fallen = true;
        }
        if (a.fallen) {
          a.x += a.vx * dt;
          a.z += a.vz * dt;
          a.y += a.vy * dt;
          a.vy -= 14 * dt;
          if (a.y < 0.05) {
            a.y = 0.05;
            a.vy = Math.abs(a.vy) > 1.2 ? -a.vy * 0.28 : 0;
          }
          a.vx *= 0.96;
          a.vz *= 0.96;
          a.rx += a.vrx * dt;
          a.rz += a.vrz * dt;
          a.vrx *= 0.94;
          a.vrz *= 0.94;

          // Keep pins inside alley pit bounds
          a.x = Math.max(-0.92, Math.min(0.92, a.x));
          a.z = Math.max(-17.1, Math.min(-14.3, a.z));

          a.mesh.position.set(a.x, a.y, a.z);
          a.mesh.rotation.set(a.rx, 0, a.rz);

          // Chain scatter against standing pins
          for (let j = 0; j < pins.length; j++) {
            if (i === j) continue;
            const b = pins[j];
            if (!b.up) continue;
            const dx = b.x - a.x;
            const dz = b.z - a.z;
            const d = Math.hypot(dx, dz);
            if (d < 0.19 && d > 0.001) {
              const spd = Math.hypot(a.vx, a.vz);
              if (!b.fallen && spd > 0.45) {
                b.fallen = true;
                b.vx += (dx / d) * spd * 0.72 + (activePrng() - 0.5) * 0.6;
                b.vz += (dz / d) * spd * 0.72 - 0.4;
                b.vy += 0.65;
                b.vrx = (activePrng() - 0.5) * 14;
                b.vrz = (activePrng() - 0.5) * 14;
              }
            }
          }
        }
      }
    }

    if (mode === "settling") {
      settleTimer -= dt;
      if (settleTimer <= 0 && resolveRoll) {
        const standingAfter: number[] = [];
        let newlyFallen = 0;
        for (const p of pins) {
          if (p.up && p.fallen) {
            p.up = false;
            p.mesh.visible = false;
            newlyFallen += 1;
          } else if (p.up) {
            standingAfter.push(p.n);
          }
        }
        mode = "idle";
        const cb = resolveRoll;
        resolveRoll = null;
        cb({ knocked: newlyFallen, standingAfter, gutter: inGutter });
      }
    }

    // Smooth camera follow
    if (mode === "idle") {
      camTargetPos.set(ballX * 0.55, 1.48, 2.75);
      camLookAt.set(ballX * 0.3, 0.25, -10.5);
    } else if (mode === "rolling") {
      const followZ = Math.max(-11.2, ballZ + 2.65);
      camTargetPos.set(ballX * 0.45, 1.18 + Math.max(0, (-ballZ / 16) * 0.22), followZ);
      camLookAt.set(ballX * 0.35, 0.18, Math.min(-15.5, ballZ - 6));
    } else {
      camTargetPos.set(0.25, 1.35, -11.4);
      camLookAt.set(0, 0.2, -15.8);
    }

    const lerpRate = Math.min(1, dt * 6.5);
    camera.position.lerp(camTargetPos, lerpRate);
    camCurrentLook.lerp(camLookAt, lerpRate);
    camera.lookAt(camCurrentLook);
  };

  const renderLoop = (now: number) => {
    if (disposed) return;
    const dt = Math.min(0.04, (now - lastNow) / 1000);
    lastNow = now;
    stepPhysics(dt);
    renderer.render(scene, camera);
    if (!isSoftwareGl) {
      animId = requestAnimationFrame(renderLoop);
    } else {
      // Yield neatly on software rasterizers without spinning hot
      animId = window.setTimeout(() => renderLoop(performance.now()), 33);
    }
  };
  animId = requestAnimationFrame(renderLoop);

  return {
    setAimGuide(laneX, aimAngle, spin, visible) {
      if (mode !== "idle") return;
      ballX = Math.max(-0.55, Math.min(0.55, laneX));
      ballY = BALL_R;
      ballZ = 0.8;
      ballGroup.position.set(ballX, ballY, ballZ);
      ballGroup.rotation.set(0, 0, 0);
      updateGuideLine(ballX, aimAngle, spin, visible);
    },

    setBallColor(hex: string) {
      this.setBallStyle({ color: hex, pattern: "solid", alt: "#ffffff" });
    },

    setBallStyle(spec: BallStyleSpec) {
      const pattern = spec.pattern || "solid";
      const alt = spec.alt || "#ffffff";
      const key = `${spec.color}|${pattern}|${alt}`;
      if (key === currentBallKey) return;
      currentBallKey = key;
      const tex = makeBallTexture(spec.color, pattern, alt);
      const prev = ballMat.map;
      ballMat.map = tex;
      ballMat.metalness = pattern === "chrome" ? 0.65 : 0.22;
      ballMat.roughness = pattern === "chrome" ? 0.08 : 0.14;
      ballMat.needsUpdate = true;
      if (prev) prev.dispose();
      disposables.push(tex);
    },

    setPinStyle(spec: PinStyleSpec) {
      const stripe = spec.stripeColor || "#dc2626";
      const pattern = spec.pattern || "stripes";
      const key = `${spec.color}|${stripe}|${pattern}`;
      if (key === currentPinKey) return;
      currentPinKey = key;
      const tex = makePinTexture(spec.color, stripe);
      const prev = pinMat.map;
      pinMat.map = tex;
      pinMat.metalness = pattern === "chrome" ? 0.55 : 0.08;
      pinMat.roughness = pattern === "chrome" ? 0.12 : 0.18;
      pinMat.needsUpdate = true;
      if (prev) prev.dispose();
      disposables.push(tex);
    },

    resetRack(standingIds: number[], withSweep = false) {
      const keep = new Set(standingIds);
      if (withSweep) sweepT = 0.55;
      for (const p of pins) {
        p.x = p.baseX;
        p.y = 0;
        p.z = p.baseZ;
        p.vx = 0;
        p.vy = 0;
        p.vz = 0;
        p.rx = 0;
        p.rz = 0;
        p.vrx = 0;
        p.vrz = 0;
        p.fallen = false;
        p.up = keep.has(p.n);
        p.mesh.visible = p.up;
        p.mesh.position.set(p.baseX, 0, p.baseZ);
        p.mesh.rotation.set(0, 0, 0);
      }
      ballX = 0;
      ballY = BALL_R;
      ballZ = 0.8;
      ballGroup.position.set(ballX, ballY, ballZ);
      ballGroup.rotation.set(0, 0, 0);
      mode = "idle";
    },

    roll(params: ThrowParams): Promise<ThrowOutcome> {
      return new Promise((resolve) => {
        if (params.ballColor) {
          this.setBallStyle({
            color: params.ballColor,
            pattern: params.ballPattern,
            alt: params.ballAlt,
          });
        }
        activePrng = makePrng(params.seed);
        ballX = Math.max(-0.55, Math.min(0.55, params.laneX));
        ballY = BALL_R;
        ballZ = 0.8;
        const spd = 8.2 + Math.max(0.15, Math.min(1, params.power)) * 8.8;
        ballVx = Math.sin(params.aimAngle) * spd;
        ballVz = -Math.cos(params.aimAngle) * spd;
        ballSpin = Math.max(-1, Math.min(1, params.spin));
        inGutter = false;
        impactHit = false;
        mode = "rolling";
        resolveRoll = resolve;
      });
    },

    resize(width: number, height: number) {
      if (disposed || width <= 0 || height <= 0) return;
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      renderer.setSize(width, height, false);
    },

    dispose() {
      disposed = true;
      cancelAnimationFrame(animId);
      clearTimeout(animId);
      pmrem.dispose();
      envTex.dispose();
      for (const d of disposables) {
        try {
          d.dispose();
        } catch {
          // ignore
        }
      }
      renderer.dispose();
    },
  };
}
