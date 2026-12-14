import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import {
  COURSE_THEMES,
  GolferLook,
  GolfClubDef,
  HoleDef,
  TerrainSurface,
  sampleTerrain,
  waterLevelForHole,
} from "./golf3dCourses";

export interface GolfSkinDescriptor {
  id?: string;
  name?: string;
  value?: string;
  alt?: string;
  pattern?: string;
}

export function detectSoftwareGl(): boolean {
  try {
    const gl = document.createElement("canvas").getContext("webgl2");
    if (!gl) return true;
    const ext = gl.getExtension("WEBGL_debug_renderer_info");
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || "");
    gl.getExtension("WEBGL_lose_context")?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

// Procedural Web Audio Golf SFX
let golfAudioCtx: AudioContext | null = null;
export function playGolfSfx(
  kind: "drive" | "iron" | "putt" | "bunker" | "water" | "cup" | "bounce",
  enabled = true
) {
  if (!enabled || typeof window === "undefined") return;
  try {
    const Ctor =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!golfAudioCtx) golfAudioCtx = new Ctor();
    if (golfAudioCtx.state === "suspended") golfAudioCtx.resume().catch(() => {});
    const ctx = golfAudioCtx;
    const now = ctx.currentTime;

    if (kind === "cup") {
      // Classic hollow cup rattle + cheerful chime
      [523.25, 659.25, 783.99, 1046.5].forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = idx === 0 ? "triangle" : "sine";
        osc.frequency.setValueAtTime(freq, now + idx * 0.055);
        gain.gain.setValueAtTime(0.0001, now + idx * 0.055);
        gain.gain.exponentialRampToValueAtTime(0.11, now + idx * 0.055 + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.055 + 0.28);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + idx * 0.055);
        osc.stop(now + idx * 0.055 + 0.3);
      });
      return;
    }

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    if (kind === "drive") {
      osc.type = "triangle";
      osc.frequency.setValueAtTime(240, now);
      osc.frequency.exponentialRampToValueAtTime(68, now + 0.14);
      gain.gain.setValueAtTime(0.2, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.17);
    } else if (kind === "iron" || kind === "bunker") {
      osc.type = "sine";
      osc.frequency.setValueAtTime(kind === "bunker" ? 150 : 320, now);
      osc.frequency.exponentialRampToValueAtTime(95, now + 0.1);
      gain.gain.setValueAtTime(0.16, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.13);
    } else if (kind === "putt") {
      osc.type = "sine";
      osc.frequency.setValueAtTime(420, now);
      osc.frequency.exponentialRampToValueAtTime(210, now + 0.05);
      gain.gain.setValueAtTime(0.11, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.07);
    } else if (kind === "water") {
      osc.type = "sine";
      osc.frequency.setValueAtTime(280, now);
      osc.frequency.exponentialRampToValueAtTime(110, now + 0.25);
      gain.gain.setValueAtTime(0.15, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.28);
    } else {
      osc.type = "sine";
      osc.frequency.setValueAtTime(190, now);
      osc.frequency.exponentialRampToValueAtTime(95, now + 0.04);
      gain.gain.setValueAtTime(0.06, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.06);
    }
  } catch {
    // ignore audio issues
  }
}

// Seeded PRNG
function makeRng(seed: number) {
  let s = (Math.floor(seed) || 1) >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

// Procedural turf micro-grain CanvasTexture (grayscale detail multiplied with vertex colors)
function createTurfDetailTexture(maxAniso: number): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#e8e8e8";
  ctx.fillRect(0, 0, 256, 256);
  const rng = makeRng(9911);
  for (let i = 0; i < 6500; i++) {
    const x = rng() * 256;
    const y = rng() * 256;
    const shade = 196 + Math.floor(rng() * 58);
    ctx.fillStyle = `rgb(${shade},${shade},${shade})`;
    ctx.fillRect(x, y, 1.8, 3.2);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(46, 68);
  tex.anisotropy = Math.max(1, maxAniso);
  return tex;
}

// Tileable turf & sand micro-relief normal map (linear NoColorSpace)
function createTurfNormalTexture(maxAniso: number): THREE.DataTexture {
  const size = 128;
  const data = new Uint8Array(size * size * 4);
  const h = new Float32Array(size * size);
  const rng = makeRng(4477);
  for (let i = 0; i < h.length; i++) {
    const y = Math.floor(i / size);
    const x = i % size;
    h[i] =
      Math.sin(x * 0.295 + y * 0.147) * 0.3 +
      Math.cos(y * 0.343 - x * 0.196) * 0.25 +
      (rng() - 0.5) * 0.65;
  }
  const strength = 1.45;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const hL = h[y * size + ((x - 1 + size) % size)];
      const hR = h[y * size + ((x + 1) % size)];
      const hD = h[((y - 1 + size) % size) * size + x];
      const hU = h[((y + 1) % size) * size + x];
      const nx = (hL - hR) * strength;
      const ny = (hD - hU) * strength;
      const nz = 1.0;
      const len = Math.hypot(nx, ny, nz);
      const idx = (y * size + x) * 4;
      data[idx] = Math.round(((nx / len) * 0.5 + 0.5) * 255);
      data[idx + 1] = Math.round(((ny / len) * 0.5 + 0.5) * 255);
      data[idx + 2] = Math.round(((nz / len) * 0.5 + 0.5) * 255);
      data[idx + 3] = 255;
    }
  }
  const tex = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(52, 76);
  tex.anisotropy = Math.max(1, maxAniso);
  tex.needsUpdate = true;
  return tex;
}

// Tileable multi-octave water ripple normal map (linear NoColorSpace)
function createWaterNormalTexture(maxAniso: number): THREE.DataTexture {
  const size = 128;
  const data = new Uint8Array(size * size * 4);
  const h = new Float32Array(size * size);
  const tau = Math.PI * 2;
  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      h[y * size + x] =
        Math.sin((u * 3 + v * 2) * tau) * 0.35 +
        Math.cos((u * 5 - v * 4) * tau) * 0.25 +
        Math.sin((u * 8 + v * 7) * tau) * 0.14 +
        Math.cos((u * 11 - v * 9) * tau) * 0.08;
    }
  }
  const strength = 2.4;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const hL = h[y * size + ((x - 1 + size) % size)];
      const hR = h[y * size + ((x + 1) % size)];
      const hD = h[((y - 1 + size) % size) * size + x];
      const hU = h[((y + 1) % size) * size + x];
      const nx = (hL - hR) * strength;
      const ny = (hD - hU) * strength;
      const nz = 1.0;
      const len = Math.hypot(nx, ny, nz);
      const idx = (y * size + x) * 4;
      data[idx] = Math.round(((nx / len) * 0.5 + 0.5) * 255);
      data[idx + 1] = Math.round(((ny / len) * 0.5 + 0.5) * 255);
      data[idx + 2] = Math.round(((nz / len) * 0.5 + 0.5) * 255);
      data[idx + 3] = 255;
    }
  }
  const tex = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(6, 6);
  tex.anisotropy = Math.max(1, maxAniso);
  tex.needsUpdate = true;
  return tex;
}

// Subdivided concentric disc geometry in XZ plane with normalized radial distance in UV.x
function createWaterDiscGeometry(rings = 16, segs = 36): THREE.BufferGeometry {
  const positions: number[] = [0, 0, 0];
  const normals: number[] = [0, 1, 0];
  const uvs: number[] = [0.5, 0.5];
  const radial: number[] = [0];
  const indices: number[] = [];

  for (let r = 1; r <= rings; r++) {
    const rad = r / rings;
    for (let s = 0; s <= segs; s++) {
      const th = (s / segs) * Math.PI * 2;
      const x = Math.cos(th) * rad;
      const z = Math.sin(th) * rad;
      positions.push(x, 0, z);
      normals.push(0, 1, 0);
      uvs.push(x * 0.5 + 0.5, z * 0.5 + 0.5);
      radial.push(rad);
    }
  }

  const stride = segs + 1;
  // Center fan
  for (let s = 0; s < segs; s++) {
    indices.push(0, 1 + s + 1, 1 + s);
  }
  // Concentric rings
  for (let r = 1; r < rings; r++) {
    const rowA = 1 + (r - 1) * stride;
    const rowB = 1 + r * stride;
    for (let s = 0; s < segs; s++) {
      const a0 = rowA + s;
      const a1 = rowA + s + 1;
      const b0 = rowB + s;
      const b1 = rowB + s + 1;
      indices.push(a0, a1, b0);
      indices.push(a1, b1, b0);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute("normal", new THREE.Float32BufferAttribute(normals, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geo.setAttribute("aRadial", new THREE.Float32BufferAttribute(radial, 1));
  geo.setIndex(indices);
  return geo;
}

function createSkyTexture(topHex: string, horizonHex: string): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 64;
  c.height = 256;
  const ctx = c.getContext("2d")!;
  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, topHex);
  grad.addColorStop(0.55, horizonHex);
  grad.addColorStop(1, horizonHex);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 256);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createGolfBallMaterial(
  ballSkin?: GolfSkinDescriptor | null,
  maxAniso = 4
): THREE.MeshStandardMaterial {
  const c = document.createElement("canvas");
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext("2d")!;
  const main = ballSkin?.value || "#f8fafc";
  const alt = ballSkin?.alt || "#0f172a";
  const pat = ballSkin?.pattern || "solid";

  if (pat === "rainbow") {
    const grd = ctx.createLinearGradient(0, 0, 128, 128);
    grd.addColorStop(0, "#ff0066");
    grd.addColorStop(0.25, "#ffbf00");
    grd.addColorStop(0.5, "#b6ff00");
    grd.addColorStop(0.75, "#00e5ff");
    grd.addColorStop(1, "#7c5cff");
    ctx.fillStyle = grd;
    ctx.fillRect(0, 0, 128, 128);
  } else {
    ctx.fillStyle = main;
    ctx.fillRect(0, 0, 128, 128);
    if (pat === "stripes") {
      ctx.fillStyle = alt;
      ctx.fillRect(0, 46, 128, 16);
      ctx.fillRect(0, 74, 128, 10);
    } else if (pat === "dots" || pat === "stars") {
      ctx.fillStyle = alt;
      for (let i = 0; i < 24; i++) {
        const dx = ((i * 53) % 118) + 5;
        const dy = ((i * 37) % 118) + 5;
        ctx.beginPath();
        ctx.arc(dx, dy, pat === "stars" ? 3.2 : 4.4, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  // Subtle golf ball dimple grid
  ctx.fillStyle = "rgba(15, 23, 42, 0.14)";
  for (let y = 6; y < 128; y += 12) {
    for (let x = 6; x < 128; x += 12) {
      ctx.beginPath();
      ctx.arc(x + ((y / 12) % 2) * 5, y, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.max(1, maxAniso);

  const isMetal = pat === "chrome" || pat === "rainbow";
  return new THREE.MeshStandardMaterial({
    map: tex,
    roughness: isMetal ? 0.18 : 0.34,
    metalness: isMetal ? 0.68 : 0.08,
    emissive: new THREE.Color(pat === "rainbow" || pat === "stars" ? main : "#000000"),
    emissiveIntensity: pat === "rainbow" || pat === "stars" ? 0.16 : 0,
  });
}

export interface GolferRigHandle {
  group: THREE.Group;
  bodyGroup: THREE.Group;
  armsPivot: THREE.Group;
  clubHead: THREE.Mesh;
  clubShaft: THREE.Mesh;
  applyLook: (look: GolferLook, clubSkin?: GolfSkinDescriptor | null) => void;
  setSwingPose: (backswing01: number, followThrough01: number, clubId: string) => void;
}

export function buildGolferRig(
  initialLook: GolferLook,
  clubSkin?: GolfSkinDescriptor | null
): GolferRigHandle {
  const group = new THREE.Group();
  const bodyGroup = new THREE.Group();
  group.add(bodyGroup);

  const skinMat = new THREE.MeshStandardMaterial({ color: initialLook.skinTone, roughness: 0.72 });
  const shirtMat = new THREE.MeshStandardMaterial({ color: initialLook.shirtColor, roughness: 0.65 });
  const stripeMat = new THREE.MeshStandardMaterial({ color: initialLook.accentColor, roughness: 0.55 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: initialLook.pantsColor, roughness: 0.75 });
  const hatMat = new THREE.MeshStandardMaterial({ color: initialLook.hatColor, roughness: 0.6 });
  const shoeMat = new THREE.MeshStandardMaterial({ color: "#f8fafc", roughness: 0.45 });
  const visorGlassMat = new THREE.MeshStandardMaterial({
    color: "#0f172a",
    roughness: 0.15,
    metalness: 0.8,
  });

  // Grounded bottom-center pivot: shoes rest at y = 0
  [-0.13, 0.13].forEach((sx) => {
    const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.08, 0.24), shoeMat);
    shoe.position.set(sx, 0.04, 0.03);
    shoe.castShadow = true;
    bodyGroup.add(shoe);

    const sole = new THREE.Mesh(new THREE.BoxGeometry(0.135, 0.025, 0.25), stripeMat);
    sole.position.set(sx, 0.013, 0.03);
    bodyGroup.add(sole);

    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.072, 0.72, 10), pantsMat);
    leg.position.set(sx, 0.44, 0);
    leg.castShadow = true;
    bodyGroup.add(leg);
  });

  // Waist & Belt
  const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.19, 0.07, 12), stripeMat);
  belt.position.set(0, 0.81, 0);
  bodyGroup.add(belt);

  // Athletic Torso + Collar
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.18, 0.52, 12), shirtMat);
  torso.position.set(0, 1.1, 0);
  torso.scale.set(1.15, 1, 0.78);
  torso.castShadow = true;
  bodyGroup.add(torso);

  const chestStripe = new THREE.Mesh(new THREE.CylinderGeometry(0.226, 0.214, 0.11, 12), stripeMat);
  chestStripe.position.set(0, 1.14, 0);
  chestStripe.scale.set(1.15, 1, 0.79);
  bodyGroup.add(chestStripe);

  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.025, 6, 14), stripeMat);
  collar.rotation.x = Math.PI / 2;
  collar.position.set(0, 1.37, 0);
  bodyGroup.add(collar);

  // Neck + Head
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 0.1, 10), skinMat);
  neck.position.set(0, 1.4, 0);
  bodyGroup.add(neck);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.145, 14, 12), skinMat);
  head.position.set(0, 1.56, 0);
  head.castShadow = true;
  bodyGroup.add(head);

  const glasses = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.048, 0.06), visorGlassMat);
  glasses.position.set(0, 1.57, -0.13);
  bodyGroup.add(glasses);

  // Headwear group
  const hatCrown = new THREE.Mesh(
    new THREE.SphereGeometry(0.152, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.56),
    hatMat
  );
  hatCrown.position.set(0, 1.58, 0);
  hatCrown.castShadow = true;
  bodyGroup.add(hatCrown);

  const capBrim = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.02, 12, 1, false, -0.9, 1.8), hatMat);
  capBrim.position.set(0, 1.605, -0.07);
  capBrim.rotation.y = Math.PI;
  bodyGroup.add(capBrim);

  const bucketBrim = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.27, 0.022, 16), hatMat);
  bucketBrim.position.set(0, 1.6, 0);
  bodyGroup.add(bucketBrim);

  // Swinging Arms + Club Pivot at chest height
  const armsPivot = new THREE.Group();
  armsPivot.position.set(0, 1.24, -0.06);
  bodyGroup.add(armsPivot);

  [-0.22, 0.22].forEach((ax) => {
    const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.055, 0.22, 10), shirtMat);
    sleeve.position.set(ax * 0.85, -0.08, -0.05);
    sleeve.rotation.z = ax > 0 ? 0.35 : -0.35;
    armsPivot.add(sleeve);

    const forearm = new THREE.Mesh(new THREE.CylinderGeometry(0.046, 0.038, 0.38, 10), skinMat);
    forearm.position.set(ax * 0.5, -0.28, -0.15);
    forearm.rotation.z = ax > 0 ? 0.42 : -0.42;
    forearm.rotation.x = 0.45;
    armsPivot.add(forearm);
  });

  const gloveHands = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 10), stripeMat);
  gloveHands.position.set(0, -0.45, -0.25);
  armsPivot.add(gloveHands);

  // Golf Club Group attached to hands
  const clubGroup = new THREE.Group();
  clubGroup.position.set(0, -0.45, -0.25);
  clubGroup.rotation.x = -0.32;
  armsPivot.add(clubGroup);

  const shaftMat = new THREE.MeshStandardMaterial({
    color: clubSkin?.alt || "#cbd5e1",
    roughness: 0.25,
    metalness: 0.85,
  });
  const headMat = new THREE.MeshStandardMaterial({
    color: clubSkin?.value || "#e2e8f0",
    roughness: 0.2,
    metalness: 0.9,
  });

  const clubGrip = new THREE.Mesh(
    new THREE.CylinderGeometry(0.022, 0.02, 0.24, 10),
    new THREE.MeshStandardMaterial({ color: "#0f172a", roughness: 0.8 })
  );
  clubGrip.position.set(0, -0.04, 0);
  clubGroup.add(clubGrip);

  const clubShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.01, 0.95, 8), shaftMat);
  clubShaft.position.set(0, -0.52, 0);
  clubShaft.castShadow = true;
  clubGroup.add(clubShaft);

  const clubHead = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.075, 0.09), headMat);
  clubHead.position.set(0.05, -0.99, 0);
  clubHead.castShadow = true;
  clubGroup.add(clubHead);

  const applyLook = (look: GolferLook, nextClubSkin?: GolfSkinDescriptor | null) => {
    skinMat.color.set(look.skinTone);
    shirtMat.color.set(look.shirtColor);
    stripeMat.color.set(look.accentColor);
    pantsMat.color.set(look.pantsColor);
    hatMat.color.set(look.hatColor);
    glasses.visible = look.sunglasses;
    chestStripe.visible = look.shirtPattern !== "solid";
    collar.visible = look.shirtPattern !== "solid";

    hatCrown.visible = look.hatStyle !== "visor";
    capBrim.visible = look.hatStyle === "cap" || look.hatStyle === "visor";
    bucketBrim.visible = look.hatStyle === "bucket";
    if (look.hatStyle === "hair") {
      hatCrown.scale.set(1.03, 1.0, 1.03);
    } else {
      hatCrown.scale.set(1, 1, 1);
    }

    if (nextClubSkin) {
      headMat.color.set(nextClubSkin.value || "#cbd5e1");
      shaftMat.color.set(nextClubSkin.alt || "#334155");
    }
  };

  applyLook(initialLook, clubSkin);

  const setSwingPose = (backswing01: number, followThrough01: number, clubId: string) => {
    // Backswing rotates shoulders/arms cleanly up and right; follow-through sweeps forward & high
    const backRot = backswing01 * 1.95;
    const followRot = followThrough01 * 2.15;
    armsPivot.rotation.z = -backRot + followRot;
    armsPivot.rotation.x = backswing01 * 0.25 + followThrough01 * 0.45;
    bodyGroup.rotation.y = -backswing01 * 0.45 + followThrough01 * 0.65;

    if (clubId === "driver" || clubId === "3wood") {
      clubHead.scale.set(1.35, 1.25, 1.45);
    } else if (clubId === "putter") {
      clubHead.scale.set(1.15, 0.72, 0.55);
    } else {
      clubHead.scale.set(0.95, 0.9, 0.65);
    }
  };

  return { group, bodyGroup, armsPivot, clubHead, clubShaft, applyLook, setSwingPose };
}

export interface BuiltHoleScene {
  root: THREE.Group;
  flagMesh: THREE.Mesh;
  waterMeshes: THREE.Mesh[];
  updateWater: (timeSec: number) => void;
  treePositions: Array<{ x: number; z: number; r: number }>;
  cleanup: () => void;
}

export function buildHoleEnvironment(
  hole: HoleDef,
  maxAniso: number,
  isSoftwareGl: boolean
): BuiltHoleScene {
  const theme = COURSE_THEMES[hole.courseId];
  const root = new THREE.Group();
  const disposables: Array<{ dispose: () => void }> = [];
  const track = <T extends { dispose: () => void }>(d: T): T => {
    disposables.push(d);
    return d;
  };

  // Sky Dome matched to course theme
  const skyTex = track(createSkyTexture(theme.skyTop, theme.skyHorizon));
  const skyMat = track(
    new THREE.MeshBasicMaterial({ map: skyTex, side: THREE.BackSide, fog: false, depthWrite: false })
  );
  const skyGeo = track(new THREE.SphereGeometry(850, 24, 16));
  const skyDome = new THREE.Mesh(skyGeo, skyMat);
  root.add(skyDome);

  // Course-specific Distant Horizons
  if (theme.landmark === "tokyo_fuji") {
    // Iconic snow-capped Mt. Fuji silhouette
    const fujiGroup = new THREE.Group();
    const fujiBase = new THREE.Mesh(
      track(new THREE.ConeGeometry(165, 108, 24)),
      track(new THREE.MeshStandardMaterial({ color: "#4f6282", roughness: 0.95, fog: true }))
    );
    fujiBase.position.set(-140, 42, -520);
    const fujiSnow = new THREE.Mesh(
      track(new THREE.ConeGeometry(62, 42, 24)),
      track(new THREE.MeshStandardMaterial({ color: "#f8fafc", roughness: 0.75, fog: true }))
    );
    fujiSnow.position.set(-140, 75, -520);
    fujiGroup.add(fujiBase, fujiSnow);
    root.add(fujiGroup);
  } else if (theme.landmark === "la_canyon") {
    // Downtown LA skyline silhouette beyond the canyon hills
    const skyGroup = new THREE.Group();
    const bldgMat = track(new THREE.MeshStandardMaterial({ color: "#8c899e", roughness: 0.85 }));
    const heights = [42, 68, 54, 88, 62, 49, 74, 40];
    heights.forEach((bh, i) => {
      const bm = new THREE.Mesh(track(new THREE.BoxGeometry(16, bh, 16)), bldgMat);
      bm.position.set(-120 + i * 26, bh / 2 - 4, -500 - (i % 2) * 18);
      skyGroup.add(bm);
    });
    root.add(skyGroup);
  } else if (theme.landmark === "florida_bay") {
    // Distant Florida Keys coastal cape with striped lighthouse
    const keysGroup = new THREE.Group();
    const cape = new THREE.Mesh(
      track(new THREE.CylinderGeometry(32, 46, 6, 18)),
      track(new THREE.MeshStandardMaterial({ color: "#e8dfb8", roughness: 0.9 }))
    );
    cape.position.set(170, -1, -460);
    const towerLow = new THREE.Mesh(
      track(new THREE.CylinderGeometry(4.4, 6.2, 26, 14)),
      track(new THREE.MeshStandardMaterial({ color: "#f8fafc", roughness: 0.6 }))
    );
    towerLow.position.set(170, 14, -460);
    const towerStripe = new THREE.Mesh(
      track(new THREE.CylinderGeometry(4.0, 4.5, 9, 14)),
      track(new THREE.MeshStandardMaterial({ color: "#e11d48", roughness: 0.6 }))
    );
    towerStripe.position.set(170, 29, -460);
    const lanternTop = new THREE.Mesh(
      track(new THREE.CylinderGeometry(2.8, 3.2, 4.5, 12)),
      track(new THREE.MeshStandardMaterial({ color: "#fde047", emissive: "#f59e0b", emissiveIntensity: 0.9 }))
    );
    lanternTop.position.set(170, 35.5, -460);
    const roofCap = new THREE.Mesh(
      track(new THREE.ConeGeometry(4.2, 4.5, 12)),
      track(new THREE.MeshStandardMaterial({ color: "#0f172a", roughness: 0.5 }))
    );
    roofCap.position.set(170, 39.8, -460);
    keysGroup.add(cape, towerLow, towerStripe, lanternTop, roofCap);
    root.add(keysGroup);
  }

  const waterTimeUniform = { value: 0 };
  const waterNormalTex = track(createWaterNormalTexture(maxAniso));
  const cWaterShallow = new THREE.Color(theme.waterColor).offsetHSL(-0.02, 0.08, 0.12);
  const cWaterDeep = new THREE.Color(theme.waterColor).offsetHSL(0.02, 0.05, -0.14);

  const createAnimatedWaterMaterial = (isOcean: boolean) => {
    const mat = track(
      new THREE.MeshPhysicalMaterial({
        color: theme.waterColor,
        roughness: 0.07,
        metalness: 0.22,
        clearcoat: 0.94,
        clearcoatRoughness: 0.06,
        normalMap: waterNormalTex,
        normalScale: new THREE.Vector2(0.55, 0.55),
        transparent: true,
        opacity: isOcean ? 0.95 : 0.88,
      })
    );
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.uTime = waterTimeUniform;
      shader.uniforms.uShallow = { value: cWaterShallow };
      shader.uniforms.uDeep = { value: cWaterDeep };
      shader.vertexShader = shader.vertexShader
        .replace(
          "#include <common>",
          `#include <common>
          uniform float uTime;
          attribute float aRadial;
          varying float vRadial;
          varying vec3 vWorldPosW;`
        )
        .replace(
          "#include <begin_vertex>",
          `#include <begin_vertex>
          vec4 wp0 = modelMatrix * vec4(transformed, 1.0);
          float w1 = sin(wp0.x * 0.42 + uTime * 1.9) * cos(wp0.z * 0.38 - uTime * 1.4);
          float w2 = sin((wp0.x + wp0.z) * 0.72 - uTime * 2.5);
          float edgeDamp = 1.0 - smoothstep(0.75, 1.0, aRadial);
          transformed.y += (w1 * 0.07 + w2 * 0.035) * (${isOcean ? "1.6" : "0.65"} * edgeDamp + 0.15);
          vRadial = aRadial;
          vWorldPosW = (modelMatrix * vec4(transformed, 1.0)).xyz;`
        );
      shader.fragmentShader = shader.fragmentShader
        .replace(
          "#include <common>",
          `#include <common>
          uniform float uTime;
          uniform vec3 uShallow;
          uniform vec3 uDeep;
          varying float vRadial;
          varying vec3 vWorldPosW;`
        )
        .replace(
          "#include <color_fragment>",
          `#include <color_fragment>
          float depthT = clamp(vRadial, 0.0, 1.0);
          vec3 waterGrad = mix(uDeep, uShallow, smoothstep(0.15, 0.88, depthT));
          float shimmer = sin(vWorldPosW.x * 1.35 + uTime * 2.4) * cos(vWorldPosW.z * 1.25 - uTime * 2.0);
          waterGrad += vec3(0.05, 0.08, 0.1) * max(0.0, shimmer);
          float foamBand = smoothstep(0.84, 0.99, depthT);
          float foamRipple = 0.55 + 0.45 * sin(vWorldPosW.x * 2.6 + vWorldPosW.z * 2.2 - uTime * 3.1);
          diffuseColor.rgb = mix(waterGrad, vec3(0.88, 0.95, 0.98), foamBand * foamRipple * ${isOcean ? "0.22" : "0.55"});`
        );
    };
    return mat;
  };

  if (theme.landmark === "zandvoort_coast" || theme.landmark === "florida_bay") {
    // Coastal ocean / Florida Bay expanse to the east with animated waves
    const seaGeo = track(new THREE.PlaneGeometry(520, 1200, isSoftwareGl ? 32 : 52, isSoftwareGl ? 48 : 72));
    seaGeo.rotateX(-Math.PI / 2);
    const posS = seaGeo.attributes.position as THREE.BufferAttribute;
    const radS = new Float32Array(posS.count);
    for (let i = 0; i < posS.count; i++) {
      const lx = posS.getX(i);
      radS[i] = lx < -190 ? 0.92 : 0.25;
    }
    seaGeo.setAttribute("aRadial", new THREE.BufferAttribute(radS, 1));
    const sea = new THREE.Mesh(seaGeo, createAnimatedWaterMaterial(true));
    sea.position.set(340, -1.6, -60);
    root.add(sea);
  }

  // Terrain Mesh Bounds (higher density for crisp bunkers, green crowns & shores)
  const minZ = Math.min(hole.tee.z, hole.pin.z) - 110;
  const maxZ = Math.max(hole.tee.z, hole.pin.z) + 110;
  const widthX = 210;
  const lenZ = maxZ - minZ;
  const segX = isSoftwareGl ? 96 : 136;
  const segZ = Math.round((lenZ / widthX) * segX);

  const terrainGeo = track(new THREE.PlaneGeometry(widthX, lenZ, segX, segZ));
  terrainGeo.rotateX(-Math.PI / 2);
  terrainGeo.translate(0, 0, (minZ + maxZ) / 2);

  const posAttr = terrainGeo.attributes.position as THREE.BufferAttribute;
  const colors = new Float32Array(posAttr.count * 3);

  const cFairA = new THREE.Color(theme.fairwayA);
  const cFairB = new THREE.Color(theme.fairwayB);
  const cCollar = new THREE.Color(theme.greenColor).offsetHSL(0, -0.05, -0.04);
  const cGreen = new THREE.Color(theme.greenColor);
  const cRough = new THREE.Color(theme.roughColor);
  const cSand = new THREE.Color(theme.sandColor);
  const cSandDeep = new THREE.Color(theme.sandColor).offsetHSL(0, 0.04, -0.09);
  const cShoreBank = new THREE.Color("#6b634e");
  const cWaterBed = new THREE.Color("#0b2c3b");
  const tmpColor = new THREE.Color();

  for (let i = 0; i < posAttr.count; i++) {
    const vx = posAttr.getX(i);
    const vz = posAttr.getZ(i);
    const sample = sampleTerrain(hole, vx, vz);
    posAttr.setY(i, sample.height);

    const slopeShade = (sample.normalX * 0.045 - sample.normalZ * 0.035);
    const pinD = Math.hypot(vx - hole.pin.x, vz - hole.pin.z);

    if (sample.surface === "green") {
      if (pinD > hole.greenRadius - 1.35) {
        tmpColor.copy(cCollar);
      } else {
        const ring = Math.floor(pinD / 2.1) % 2;
        tmpColor.copy(cGreen).offsetHSL(0, 0, (ring ? 0.028 : -0.015) + slopeShade * 0.5);
      }
    } else if (sample.surface === "fairway" || sample.surface === "tee") {
      const stripe = (Math.floor((vz + 400) / 5.2) + Math.floor((vx + 400) / 14)) % 2 === 0;
      tmpColor.copy(stripe ? cFairA : cFairB).offsetHSL(0, 0, slopeShade * 0.65);
    } else if (sample.surface === "bunker") {
      const ripple = Math.sin(vx * 1.4 + vz * 1.1) * 0.018;
      // Deeper sand in the bottom of the trap, brighter sunlit sand on top lip
      const depthMix = Math.max(0, Math.min(1, (-sample.height + 0.3) * 0.35));
      tmpColor.copy(cSand).lerp(cSandDeep, depthMix).offsetHSL(0, 0, ripple + slopeShade * 0.8);
    } else if (sample.surface === "water") {
      tmpColor.copy(cWaterBed);
    } else {
      // Check if right next to a water hazard bank for natural damp pebble shoreline
      let nearWater = false;
      for (const w of hole.water) {
        if (w.rx > 24 && w.rz > 120) continue;
        const dx = (vx - w.x) / (w.rx * 1.14);
        const dz = (vz - w.z) / (w.rz * 1.14);
        if (dx * dx + dz * dz < 1.0) {
          nearWater = true;
          break;
        }
      }
      if (nearWater) {
        tmpColor.copy(cShoreBank).offsetHSL(0, 0, slopeShade * 0.7);
      } else {
        const patch = Math.sin(vx * 0.14) * Math.cos(vz * 0.14) * 0.032;
        tmpColor.copy(cRough).offsetHSL(0, 0, patch + slopeShade * 0.85);
      }
    }

    colors[i * 3] = tmpColor.r;
    colors[i * 3 + 1] = tmpColor.g;
    colors[i * 3 + 2] = tmpColor.b;
  }

  terrainGeo.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  terrainGeo.computeVertexNormals();

  const turfTex = track(createTurfDetailTexture(maxAniso));
  const turfNorm = track(createTurfNormalTexture(maxAniso));
  const terrainMat = track(
    new THREE.MeshStandardMaterial({
      vertexColors: true,
      map: turfTex,
      normalMap: turfNorm,
      normalScale: new THREE.Vector2(0.45, 0.45),
      roughness: 0.86,
      metalness: 0.02,
    })
  );
  const terrainMesh = new THREE.Mesh(terrainGeo, terrainMat);
  terrainMesh.receiveShadow = true;
  root.add(terrainMesh);

  // Animated Subdivided Water Hazard Models + Shoreline Rocks & Reeds
  const waterMeshes: THREE.Mesh[] = [];
  const waterMat = createAnimatedWaterMaterial(false);
  const rockMat = track(new THREE.MeshStandardMaterial({ color: "#646970", roughness: 0.92, metalness: 0.05 }));
  const reedMat = track(new THREE.MeshStandardMaterial({ color: "#3d6b2e", roughness: 0.85 }));
  const cattailMat = track(new THREE.MeshStandardMaterial({ color: "#5c3b1e", roughness: 0.9 }));
  const shoreRng = makeRng(hole.id * 71 + 19);

  for (const w of hole.water) {
    const wl = waterLevelForHole(hole, w);
    const wGeo = track(createWaterDiscGeometry(isSoftwareGl ? 12 : 18, isSoftwareGl ? 28 : 40));
    wGeo.scale(w.rx * 1.03, 1, w.rz * 1.03);
    const wm = new THREE.Mesh(wGeo, waterMat);
    wm.position.set(w.x, wl, w.z);
    wm.rotation.y = w.rot || 0;
    wm.receiveShadow = true;
    root.add(wm);
    waterMeshes.push(wm);

    // Add grounded shoreline boulders and reed tufts around inland ponds/creeks
    if (w.rz < 120) {
      const bankCount = Math.min(22, Math.max(8, Math.round((w.rx + w.rz) * 0.42)));
      const rot = w.rot || 0;
      const cosR = Math.cos(rot);
      const sinR = Math.sin(rot);
      for (let b = 0; b < bankCount; b++) {
        const ang = (b / bankCount) * Math.PI * 2 + shoreRng() * 0.25;
        const lx = Math.cos(ang) * w.rx * (0.98 + shoreRng() * 0.07);
        const lz = Math.sin(ang) * w.rz * (0.98 + shoreRng() * 0.07);
        const wx = w.x + lx * cosR - lz * sinR;
        const wz = w.z + lx * sinR + lz * cosR;
        const smp = sampleTerrain(hole, wx, wz);
        if (smp.surface === "fairway" || smp.surface === "green" || smp.surface === "tee") continue;

        if (b % 3 !== 0) {
          const rScale = 0.35 + shoreRng() * 0.55;
          const rock = new THREE.Mesh(track(new THREE.DodecahedronGeometry(rScale, 0)), rockMat);
          rock.scale.set(1.2, 0.65, 1.0);
          rock.rotation.set(shoreRng() * 0.5, shoreRng() * Math.PI, shoreRng() * 0.4);
          rock.position.set(wx, Math.max(wl - 0.15, smp.height) + rScale * 0.2, wz);
          rock.castShadow = true;
          rock.receiveShadow = true;
          root.add(rock);
        } else {
          const clump = new THREE.Group();
          for (let r = 0; r < 3; r++) {
            const h = 0.85 + shoreRng() * 0.55;
            const stalk = new THREE.Mesh(track(new THREE.CylinderGeometry(0.025, 0.04, h, 5)), reedMat);
            stalk.position.set((r - 1) * 0.14, h * 0.5, (shoreRng() - 0.5) * 0.18);
            stalk.rotation.z = (shoreRng() - 0.5) * 0.18;
            clump.add(stalk);
            if (r === 1) {
              const tip = new THREE.Mesh(track(new THREE.CylinderGeometry(0.055, 0.055, 0.24, 6)), cattailMat);
              tip.position.set(stalk.position.x, h - 0.16, stalk.position.z);
              clump.add(tip);
            }
          }
          clump.position.set(wx, Math.max(wl - 0.08, smp.height), wz);
          root.add(clump);
        }
      }
    }
  }

  // Tee Markers (twin sculpted markers + distance plate)
  const teeGround = sampleTerrain(hole, hole.tee.x, hole.tee.z).height;
  const markerMat = track(new THREE.MeshStandardMaterial({ color: "#f8fafc", roughness: 0.35 }));
  const markerAccentMat = track(new THREE.MeshStandardMaterial({ color: theme.accent, roughness: 0.3 }));
  [-2.6, 2.6].forEach((ox) => {
    const mGroup = new THREE.Group();
    const post = new THREE.Mesh(track(new THREE.CylinderGeometry(0.14, 0.16, 0.24, 12)), markerMat);
    post.position.y = 0.12;
    const cap = new THREE.Mesh(track(new THREE.SphereGeometry(0.16, 12, 10)), markerAccentMat);
    cap.position.y = 0.24;
    mGroup.add(post, cap);
    mGroup.position.set(hole.tee.x + ox, teeGround, hole.tee.z + 1.2);
    root.add(mGroup);
  });

  // Cup + Flagstick on Green
  const pinGround = sampleTerrain(hole, hole.pin.x, hole.pin.z).height;
  const cupOuter = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.32, 0.32, 0.05, 20)),
    track(new THREE.MeshStandardMaterial({ color: "#0b0f17", roughness: 0.9 }))
  );
  cupOuter.position.set(hole.pin.x, pinGround + 0.005, hole.pin.z);
  root.add(cupOuter);

  const cupRim = new THREE.Mesh(
    track(new THREE.RingGeometry(0.28, 0.34, 24)),
    track(new THREE.MeshBasicMaterial({ color: "#f8fafc", side: THREE.DoubleSide }))
  );
  cupRim.rotation.x = -Math.PI / 2;
  cupRim.position.set(hole.pin.x, pinGround + 0.025, hole.pin.z);
  root.add(cupRim);

  const poleMat = track(new THREE.MeshStandardMaterial({ color: "#f8fafc", roughness: 0.25, metalness: 0.3 }));
  const pole = new THREE.Mesh(track(new THREE.CylinderGeometry(0.032, 0.036, 3.6, 10)), poleMat);
  pole.position.set(hole.pin.x, pinGround + 1.8, hole.pin.z);
  pole.castShadow = true;
  root.add(pole);

  const flagShape = new THREE.Shape();
  flagShape.moveTo(0, 0);
  flagShape.lineTo(1.25, 0.28);
  flagShape.lineTo(0, 0.62);
  flagShape.closePath();
  const flagGeo = track(new THREE.ShapeGeometry(flagShape));
  const flagMat = track(
    new THREE.MeshStandardMaterial({
      color:
        hole.courseId === "tokyo"
          ? "#f43f5e"
          : hole.courseId === "la"
            ? "#f59e0b"
            : hole.courseId === "florida"
              ? "#14b8a6"
              : "#ef4444",
      side: THREE.DoubleSide,
      roughness: 0.6,
    })
  );
  const flagMesh = new THREE.Mesh(flagGeo, flagMat);
  flagMesh.position.set(hole.pin.x, pinGround + 2.95, hole.pin.z);
  flagMesh.castShadow = true;
  root.add(flagMesh);

  // Composite Foliage Trees (Instanced or clean multi-part groups along corridor edges)
  const rng = makeRng(hole.treesSeed * 97 + hole.id * 13);
  const treePositions: Array<{ x: number; z: number; r: number }> = [];
  const treeCount = 46;

  const trunkMat = track(
    new THREE.MeshStandardMaterial({
      color:
        theme.treeStyle === "palm" || theme.treeStyle === "cypress_palm"
          ? "#7c5c3e"
          : theme.treeStyle === "sakura"
            ? "#4b362b"
            : "#5c4028",
      roughness: 0.9,
    })
  );
  const leafColors =
    theme.treeStyle === "sakura"
      ? ["#f9a8d4", "#fbcfe8", "#f472b6"]
      : theme.treeStyle === "palm"
        ? ["#3f7d2d", "#4d9136", "#64a13f"]
        : theme.treeStyle === "cypress_palm"
          ? ["#227038", "#2f8545", "#439c4c"]
          : theme.treeStyle === "dune_pine"
            ? ["#2a4f2d", "#366138", "#477043"]
            : ["#245c2a", "#2e7334", "#3d873e"];
  const leafMats = leafColors.map((col) =>
    track(new THREE.MeshStandardMaterial({ color: col, roughness: 0.82 }))
  );

  for (let i = 0; i < treeCount; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const tz = minZ + 35 + rng() * (lenZ - 70);
    const tx = side * (31 + rng() * 52);
    const smp = sampleTerrain(hole, tx, tz);
    if (smp.surface !== "rough") continue;
    // Don't block direct tee-to-green sightline near tee or pin
    if (Math.hypot(tx - hole.tee.x, tz - hole.tee.z) < 20) continue;
    if (Math.hypot(tx - hole.pin.x, tz - hole.pin.z) < hole.greenRadius + 11) continue;

    const sc = 0.85 + rng() * 0.55;
    const tGroup = new THREE.Group();
    const lMat = leafMats[i % leafMats.length];

    if (theme.treeStyle === "palm" || (theme.treeStyle === "cypress_palm" && i % 3 !== 0)) {
      // Curved multi-segment palm trunk + arching fronds
      const seg1 = new THREE.Mesh(track(new THREE.CylinderGeometry(0.22, 0.34, 4.5, 8)), trunkMat);
      seg1.position.y = 2.25;
      seg1.rotation.z = side * -0.06;
      const seg2 = new THREE.Mesh(track(new THREE.CylinderGeometry(0.16, 0.22, 4.2, 8)), trunkMat);
      seg2.position.set(side * 0.32, 6.2, 0);
      seg2.rotation.z = side * -0.14;
      seg1.castShadow = seg2.castShadow = true;
      tGroup.add(seg1, seg2);

      for (let f = 0; f < 6; f++) {
        const frond = new THREE.Mesh(track(new THREE.BoxGeometry(0.55, 0.08, 2.7)), lMat);
        const ang = (f / 6) * Math.PI * 2;
        frond.position.set(
          side * 0.55 + Math.cos(ang) * 1.15,
          8.15,
          Math.sin(ang) * 1.15
        );
        frond.rotation.y = -ang + Math.PI / 2;
        frond.rotation.x = 0.28;
        frond.castShadow = true;
        tGroup.add(frond);
      }
      treePositions.push({ x: tx, z: tz, r: 0.55 * sc });
    } else if (theme.treeStyle === "dune_pine") {
      const trunk = new THREE.Mesh(track(new THREE.CylinderGeometry(0.22, 0.35, 3.6, 8)), trunkMat);
      trunk.position.y = 1.8;
      trunk.castShadow = true;
      tGroup.add(trunk);
      [0, 1.3, 2.5].forEach((dy, layer) => {
        const cone = new THREE.Mesh(track(new THREE.ConeGeometry(2.3 - layer * 0.48, 2.4, 9)), lMat);
        cone.position.y = 3.6 + dy;
        cone.castShadow = true;
        tGroup.add(cone);
      });
      treePositions.push({ x: tx, z: tz, r: 1.3 * sc });
    } else {
      // Oak or Sakura: tapered trunk + 3 layered organic canopies
      const trunk = new THREE.Mesh(track(new THREE.CylinderGeometry(0.26, 0.42, 3.8, 8)), trunkMat);
      trunk.position.y = 1.9;
      trunk.castShadow = true;
      tGroup.add(trunk);
      const puffs = [
        [0, 4.6, 0, 2.25],
        [-1.05, 4.15, 0.7, 1.55],
        [1.0, 4.25, -0.65, 1.6],
      ];
      puffs.forEach(([px, py, pz, pr]) => {
        const canopy = new THREE.Mesh(track(new THREE.DodecahedronGeometry(pr, 1)), lMat);
        canopy.position.set(px, py, pz);
        canopy.castShadow = true;
        tGroup.add(canopy);
      });
      treePositions.push({ x: tx, z: tz, r: 1.5 * sc });
    }

    tGroup.scale.setScalar(sc);
    tGroup.position.set(tx, smp.height - 0.15, tz);
    root.add(tGroup);
  }

  // Extra course-authentic architectural props
  if (hole.extraProps) {
    for (const p of hole.extraProps) {
      const py = sampleTerrain(hole, p.x, p.z).height;
      if (p.kind === "clubhouse") {
        const ch = new THREE.Group();
        const wallColor =
          hole.courseId === "goodwood"
            ? "#d6d1c4"
            : hole.courseId === "la"
              ? "#f5e6cc"
              : hole.courseId === "tokyo"
                ? "#7c583b"
                : hole.courseId === "florida"
                  ? "#f8fafc"
                  : "#cbbba0";
        const roofColor =
          hole.courseId === "la"
            ? "#b84b2c"
            : hole.courseId === "tokyo"
              ? "#29323d"
              : hole.courseId === "florida"
                ? "#0f766e"
                : "#4b382a";
        const base = new THREE.Mesh(
          track(new THREE.BoxGeometry(16, 5.2, 10)),
          track(new THREE.MeshStandardMaterial({ color: wallColor, roughness: 0.8 }))
        );
        base.position.y = 2.6;
        base.castShadow = true;
        const roof = new THREE.Mesh(
          track(new THREE.ConeGeometry(11.5, 3.8, 4)),
          track(new THREE.MeshStandardMaterial({ color: roofColor, roughness: 0.72 }))
        );
        roof.rotation.y = Math.PI / 4;
        roof.position.y = 7.1;
        roof.castShadow = true;
        const veranda = new THREE.Mesh(
          track(new THREE.BoxGeometry(17.5, 0.35, 3.6)),
          track(new THREE.MeshStandardMaterial({ color: "#e2e8f0", roughness: 0.6 }))
        );
        veranda.position.set(0, 0.18, 6.2);
        ch.add(base, roof, veranda);
        ch.scale.setScalar(p.scale || 1);
        ch.rotation.y = p.rot || 0;
        ch.position.set(p.x, py, p.z);
        root.add(ch);
      } else if (p.kind === "bridge") {
        const br = new THREE.Group();
        const woodColor = hole.courseId === "tokyo" ? "#d92b2b" : "#8b643b";
        const bMat = track(new THREE.MeshStandardMaterial({ color: woodColor, roughness: 0.65 }));
        const deck = new THREE.Mesh(track(new THREE.BoxGeometry(4.2, 0.45, 16)), bMat);
        deck.position.y = 1.1;
        deck.castShadow = true;
        const railL = new THREE.Mesh(track(new THREE.BoxGeometry(0.22, 1.0, 16)), bMat);
        railL.position.set(-1.95, 1.75, 0);
        const railR = railL.clone();
        railR.position.x = 1.95;
        br.add(deck, railL, railR);
        br.rotation.y = p.rot || 0;
        br.position.set(p.x, Math.max(-0.4, py), p.z);
        root.add(br);
      } else if (p.kind === "lantern") {
        const ln = new THREE.Group();
        const stone = track(new THREE.MeshStandardMaterial({ color: "#94a3b8", roughness: 0.9 }));
        const glow = track(
          new THREE.MeshStandardMaterial({ color: "#fde047", emissive: "#f59e0b", emissiveIntensity: 0.85 })
        );
        const post = new THREE.Mesh(track(new THREE.CylinderGeometry(0.22, 0.3, 1.5, 6)), stone);
        post.position.y = 0.75;
        const box = new THREE.Mesh(track(new THREE.BoxGeometry(0.45, 0.42, 0.45)), glow);
        box.position.y = 1.65;
        const cap = new THREE.Mesh(track(new THREE.ConeGeometry(0.58, 0.38, 4)), stone);
        cap.rotation.y = Math.PI / 4;
        cap.position.y = 2.02;
        ln.add(post, box, cap);
        ln.position.set(p.x, py, p.z);
        root.add(ln);
      } else if (p.kind === "fence") {
        const fg = new THREE.Group();
        const fMat = track(new THREE.MeshStandardMaterial({ color: "#f1f5f9", roughness: 0.75 }));
        [-4, 0, 4].forEach((fx) => {
          const post = new THREE.Mesh(track(new THREE.BoxGeometry(0.18, 1.1, 0.18)), fMat);
          post.position.set(fx, 0.55, 0);
          fg.add(post);
        });
        [0.42, 0.85].forEach((fy) => {
          const rail = new THREE.Mesh(track(new THREE.BoxGeometry(8.6, 0.1, 0.09)), fMat);
          rail.position.set(0, fy, 0);
          fg.add(rail);
        });
        fg.rotation.y = p.rot || 0;
        fg.position.set(p.x, py, p.z);
        root.add(fg);
      } else if (p.kind === "cart") {
        const ct = new THREE.Group();
        const body = new THREE.Mesh(
          track(new THREE.BoxGeometry(1.4, 0.75, 2.3)),
          track(new THREE.MeshStandardMaterial({ color: "#f8fafc", roughness: 0.35 }))
        );
        body.position.y = 0.55;
        const canopy = new THREE.Mesh(
          track(new THREE.BoxGeometry(1.45, 0.12, 2.1)),
          track(new THREE.MeshStandardMaterial({ color: theme.accent, roughness: 0.5 }))
        );
        canopy.position.y = 1.75;
        const wheelGeo = track(new THREE.CylinderGeometry(0.24, 0.24, 0.16, 12));
        wheelGeo.rotateZ(Math.PI / 2);
        const wMat = track(new THREE.MeshStandardMaterial({ color: "#111827", roughness: 0.85 }));
        [
          [-0.72, -0.75],
          [0.72, -0.75],
          [-0.72, 0.75],
          [0.72, 0.75],
        ].forEach(([wx, wz]) => {
          const wh = new THREE.Mesh(wheelGeo, wMat);
          wh.position.set(wx, 0.24, wz);
          ct.add(wh);
        });
        ct.add(body, canopy);
        ct.rotation.y = p.rot || 0;
        ct.position.set(p.x, py, p.z);
        root.add(ct);
      }
    }
  }

  return {
    root,
    flagMesh,
    waterMeshes,
    updateWater: (timeSec: number) => {
      waterTimeUniform.value = timeSec;
      waterNormalTex.offset.set((timeSec * 0.024) % 1, (timeSec * 0.016) % 1);
    },
    treePositions,
    cleanup: () => {
      for (const d of disposables) d.dispose();
    },
  };
}

// Compute live parabolic aim trajectory preview points for the selected club
export function computeAimArcPoints(
  hole: HoleDef,
  startX: number,
  startZ: number,
  yawRad: number,
  club: GolfClubDef,
  power01: number,
  surface: TerrainSurface
): THREE.Vector3[] {
  const pts: THREE.Vector3[] = [];
  const startY = sampleTerrain(hole, startX, startZ).height + 0.14;
  const distScale = club.maxYards / 1.15; // meters
  const lieMult =
    surface === "bunker"
      ? 1 - club.bunkerPenalty
      : surface === "rough"
        ? 1 - club.roughPenalty
        : 1;
  const targetMeters = Math.max(2, distScale * power01 * lieMult);

  if (club.id === "putter") {
    const steps = 16;
    const dx = Math.sin(yawRad);
    const dz = -Math.cos(yawRad);
    for (let i = 0; i <= steps; i++) {
      const f = i / steps;
      const px = startX + dx * targetMeters * 0.45 * f;
      const pz = startZ + dz * targetMeters * 0.45 * f;
      const py = sampleTerrain(hole, px, pz).height + 0.14;
      pts.push(new THREE.Vector3(px, py, pz));
    }
    return pts;
  }

  const apex = Math.max(2.2, Math.sin(THREE.MathUtils.degToRad(club.loftDeg)) * targetMeters * 0.34);
  const dx = Math.sin(yawRad);
  const dz = -Math.cos(yawRad);
  const steps = 22;
  for (let i = 0; i <= steps; i++) {
    const f = i / steps;
    const px = startX + dx * targetMeters * 0.78 * f;
    const pz = startZ + dz * targetMeters * 0.78 * f;
    const groundY = sampleTerrain(hole, px, pz).height + 0.12;
    const arcY = startY + (groundY - startY) * f + 4 * apex * f * (1 - f);
    pts.push(new THREE.Vector3(px, Math.max(groundY, arcY), pz));
  }
  return pts;
}

// Compute realistic initial ball velocity vector from club + power + accuracy
export function computeShotVelocity(
  club: GolfClubDef,
  power01: number,
  accuracyOffset: number, // -1..1 slice/hook angle factor
  yawRad: number,
  surface: TerrainSurface
): THREE.Vector3 {
  const lieMult =
    surface === "bunker"
      ? 1 - club.bunkerPenalty
      : surface === "rough"
        ? 1 - club.roughPenalty
        : 1;
  const effectiveMeters = (club.maxYards / 1.15) * Math.max(0.08, power01) * lieMult;
  const shotYaw = yawRad + accuracyOffset * 0.08;
  const dirX = Math.sin(shotYaw);
  const dirZ = -Math.cos(shotYaw);

  if (club.id === "putter") {
    // Ground roll speed: v = sqrt(2 * friction * dist)
    const speed = Math.sqrt(2 * 4.8 * effectiveMeters * 0.82);
    return new THREE.Vector3(dirX * speed, 0, dirZ * speed);
  }

  // Calibrated ballistic speed for gravity = 14.5 m/s^2 so Driver ~240m carry+roll
  const g = 14.5;
  const loftRad = THREE.MathUtils.degToRad(Math.max(12, club.loftDeg));
  const carryMeters = effectiveMeters * (1 - club.rollFactor * 0.24);
  const speed = Math.sqrt((carryMeters * g) / Math.max(0.32, Math.sin(2 * loftRad)));
  const horiz = speed * Math.cos(loftRad);
  const vy = speed * Math.sin(loftRad);
  return new THREE.Vector3(dirX * horiz, vy, dirZ * horiz);
}

export interface ShotPrediction {
  carryPos: { x: number; z: number };
  finalPos: { x: number; y: number; z: number };
  points: Array<{ x: number; z: number; airborne: boolean }>;
  outcome: "land" | "water" | "sunk" | "tree";
  landSurface: TerrainSurface;
  carryYards: number;
  totalYards: number;
}

// Predict exact carry & final resting spot using the live ball physics integrator
export function predictShotPath(
  hole: HoleDef,
  startX: number,
  startZ: number,
  yawRad: number,
  club: GolfClubDef,
  power01: number,
  surface: TerrainSurface,
  treePositions: Array<{ x: number; z: number; r: number }>
): ShotPrediction {
  const startY = sampleTerrain(hole, startX, startZ).height + 0.15;
  const pos = new THREE.Vector3(startX, startY, startZ);
  const vel = computeShotVelocity(club, power01, 0, yawRad, surface);

  const points: Array<{ x: number; z: number; airborne: boolean }> = [
    { x: startX, z: startZ, airborne: false },
  ];
  let carryPos: { x: number; z: number } | null = null;
  let outcome: ShotPrediction["outcome"] = "land";
  let landSurface: TerrainSurface = surface;

  const dt = 1 / 30;
  for (let step = 0; step < 240; step++) {
    const res = stepBallPhysics(hole, pos, vel, dt, treePositions);
    const groundH = sampleTerrain(hole, pos.x, pos.z).height;
    const airborne = pos.y > groundH + 0.22;
    if (res.bounced && !carryPos) {
      carryPos = { x: pos.x, z: pos.z };
    }
    if (res.hitTree) outcome = "tree";
    if (step % 2 === 0 || res.stopped || res.sunk || res.waterHazard) {
      points.push({ x: pos.x, z: pos.z, airborne });
    }
    landSurface = res.surface;
    if (res.sunk) {
      outcome = "sunk";
      break;
    }
    if (res.waterHazard) {
      outcome = "water";
      break;
    }
    if (res.stopped) {
      break;
    }
  }

  const finalCarry = carryPos || { x: pos.x, z: pos.z };
  const carryYards = Math.round(Math.hypot(finalCarry.x - startX, finalCarry.z - startZ) * 1.15);
  const totalYards = Math.round(Math.hypot(pos.x - startX, pos.z - startZ) * 1.15);

  return {
    carryPos: finalCarry,
    finalPos: { x: pos.x, y: pos.y, z: pos.z },
    points,
    outcome,
    landSurface,
    carryYards,
    totalYards,
  };
}

// Sub-stepped golf ball flight & ground roll physics
export interface BallPhysicsResult {
  sunk: boolean;
  waterHazard: boolean;
  stopped: boolean;
  hitTree: boolean;
  surface: TerrainSurface;
  bounced: boolean;
}

export function stepBallPhysics(
  hole: HoleDef,
  pos: THREE.Vector3,
  vel: THREE.Vector3,
  dt: number,
  treePositions: Array<{ x: number; z: number; r: number }>
): BallPhysicsResult {
  const g = 14.5;
  const windRad = THREE.MathUtils.degToRad(hole.windAngleDeg);
  const windForce = hole.windMph * 0.075;
  const windAx = Math.sin(windRad) * windForce;
  const windAz = Math.cos(windRad) * windForce;

  const BALL_R = 0.15;
  const CUP_R = 0.44;
  let bounced = false;
  let hitTree = false;

  const sub = 4;
  const sdt = dt / sub;

  for (let i = 0; i < sub; i++) {
    const sampleBefore = sampleTerrain(hole, pos.x, pos.z);
    const airborne = pos.y > sampleBefore.height + BALL_R + 0.05;

    if (airborne) {
      vel.y -= g * sdt;
      // Subtle air drag & wind drift while airborne
      vel.x += (windAx - vel.x * 0.045) * sdt;
      vel.z += (windAz - vel.z * 0.045) * sdt;
    }

    pos.x += vel.x * sdt;
    pos.y += vel.y * sdt;
    pos.z += vel.z * sdt;

    // Tree collision check when low enough
    for (const tr of treePositions) {
      const dx = pos.x - tr.x;
      const dz = pos.z - tr.z;
      const d = Math.hypot(dx, dz);
      const groundH = sampleTerrain(hole, tr.x, tr.z).height;
      if (d < tr.r + 0.5 && pos.y < groundH + 6.5) {
        const nx = dx / (d || 1);
        const nz = dz / (d || 1);
        pos.x = tr.x + nx * (tr.r + 0.52);
        pos.z = tr.z + nz * (tr.r + 0.52);
        const dot = vel.x * nx + vel.z * nz;
        if (dot < 0) {
          vel.x = (vel.x - 1.55 * dot * nx) * 0.5;
          vel.z = (vel.z - 1.55 * dot * nz) * 0.5;
          hitTree = true;
        }
      }
    }

    // Cup sink detection (works smoothly on putts & chips)
    const dPin = Math.hypot(pos.x - hole.pin.x, pos.z - hole.pin.z);
    const pinY = sampleTerrain(hole, hole.pin.x, hole.pin.z).height;
    const hSpeed = Math.hypot(vel.x, vel.z);
    if (dPin <= CUP_R && pos.y <= pinY + 0.42) {
      if (hSpeed <= 9.2) {
        pos.set(hole.pin.x, pinY - 0.06, hole.pin.z);
        vel.set(0, 0, 0);
        return { sunk: true, waterHazard: false, stopped: true, hitTree, surface: "green", bounced };
      } else {
        // Lip-out speed deflection!
        vel.x *= 0.65;
        vel.z *= 0.65;
      }
    }

    const sample = sampleTerrain(hole, pos.x, pos.z);
    if (sample.surface === "water" && pos.y <= sample.height + 1.45) {
      return { sunk: false, waterHazard: true, stopped: true, hitTree, surface: "water", bounced };
    }

    // Out-of-bounds lateral guard
    if (Math.abs(pos.x) > 95 || pos.z < Math.min(hole.tee.z, hole.pin.z) - 85 || pos.z > Math.max(hole.tee.z, hole.pin.z) + 85) {
      return { sunk: false, waterHazard: true, stopped: true, hitTree, surface: "rough", bounced };
    }

    // Ground contact / bounce / rolling friction
    if (pos.y <= sample.height + BALL_R) {
      pos.y = sample.height + BALL_R;
      if (vel.y < -1.35) {
        bounced = true;
        const rest =
          sample.surface === "bunker"
            ? 0.14
            : sample.surface === "green"
              ? 0.44
              : sample.surface === "rough"
                ? 0.28
                : 0.46;
        vel.y = -vel.y * rest;
        const horizDecay = sample.surface === "bunker" ? 0.35 : sample.surface === "rough" ? 0.68 : 0.84;
        vel.x *= horizDecay;
        vel.z *= horizDecay;
      } else {
        vel.y = 0;
        // Rolling slope pull + surface friction
        const slopePull = sample.surface === "green" ? 4.2 : 6.0;
        vel.x += sample.normalX * slopePull * sdt;
        vel.z += sample.normalZ * slopePull * sdt;

        const decel =
          sample.surface === "bunker"
            ? 24.0
            : sample.surface === "rough"
              ? 12.5
              : sample.surface === "green"
                ? 4.6
                : 7.4;
        const speed = Math.hypot(vel.x, vel.z);
        if (speed > 0.001) {
          const drop = Math.min(speed, decel * sdt);
          const scale = (speed - drop) / speed;
          vel.x *= scale;
          vel.z *= scale;
        }
      }
    }
  }

  const endSample = sampleTerrain(hole, pos.x, pos.z);
  const grounded = pos.y <= endSample.height + BALL_R + 0.04;
  const speed = Math.hypot(vel.x, vel.z);
  const stopped = grounded && Math.abs(vel.y) < 0.25 && speed < 0.22;
  if (stopped) {
    vel.set(0, 0, 0);
    pos.y = endSample.height + BALL_R;
  }

  return { sunk: false, waterHazard: false, stopped, hitTree, surface: endSample.surface, bounced };
}

export function createRoomEnv(renderer: THREE.WebGLRenderer): THREE.Texture {
  const pmrem = new THREE.PMREMGenerator(renderer);
  const tex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  pmrem.dispose();
  return tex;
}
