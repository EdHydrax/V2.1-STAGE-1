import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import {
  StumblCourseDef,
  StumblSkinDef,
} from "@/lib/stumblData";

export function detectSoftwareGl(): boolean {
  try {
    const c = document.createElement("canvas");
    const gl = c.getContext("webgl2") || c.getContext("webgl");
    if (!gl) return true;
    const ext = gl.getExtension("WEBGL_debug_renderer_info");
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || "");
    gl.getExtension("WEBGL_lose_context")?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return false;
  }
}

export function createStudioRenderer(
  container: HTMLElement,
  isSoftwareGl: boolean
): THREE.WebGLRenderer {
  const renderer = new THREE.WebGLRenderer({
    antialias: !isSoftwareGl,
    powerPreference: "high-performance",
  });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
  renderer.shadowMap.enabled = !isSoftwareGl;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.setSize(container.clientWidth || 800, container.clientHeight || 520);
  container.appendChild(renderer.domElement);
  return renderer;
}

export function setupStudioEnv(renderer: THREE.WebGLRenderer, scene: THREE.Scene) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = envTex;
  pmrem.dispose();
  return envTex;
}

function makeBeanPatternTexture(skin: StumblSkinDef): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext("2d")!;

  ctx.fillStyle = skin.bodyColor;
  ctx.fillRect(0, 0, 256, 256);

  if (skin.pattern === "stripes") {
    ctx.fillStyle = skin.bellyColor;
    for (let y = 0; y < 256; y += 32) {
      ctx.fillRect(0, y, 256, 12);
    }
  } else if (skin.pattern === "polka") {
    ctx.fillStyle = skin.bellyColor;
    for (let y = 16; y < 256; y += 44) {
      for (let x = 16; x < 256; x += 44) {
        ctx.beginPath();
        ctx.arc(x + ((y / 44) % 2) * 20, y, 10, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  } else if (skin.pattern === "gradient") {
    const grad = ctx.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0, skin.bodyColor);
    grad.addColorStop(1, skin.bellyColor);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);
  } else if (skin.pattern === "galaxy") {
    const grad = ctx.createRadialGradient(128, 128, 20, 128, 128, 140);
    grad.addColorStop(0, skin.bellyColor);
    grad.addColorStop(0.5, skin.bodyColor);
    grad.addColorStop(1, "#090d16");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);
    ctx.fillStyle = "#ffffff";
    for (let i = 0; i < 60; i++) {
      const sx = (i * 73) % 256;
      const sy = (i * 137) % 256;
      ctx.fillRect(sx, sy, (i % 3) + 1, (i % 3) + 1);
    }
  } else if (skin.pattern === "neon_trim") {
    ctx.strokeStyle = skin.bellyColor;
    ctx.lineWidth = 10;
    ctx.strokeRect(8, 8, 240, 240);
    ctx.beginPath();
    ctx.moveTo(0, 128);
    ctx.lineTo(256, 128);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

function makeDeckTexture(baseHex: string, trimHex: string, slippery?: boolean): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 256, 256);

  ctx.fillStyle = slippery ? "rgba(255,255,255,0.22)" : "rgba(255,255,255,0.07)";
  const step = 32;
  for (let y = 0; y < 256; y += step) {
    for (let x = 0; x < 256; x += step) {
      if (((x + y) / step) % 2 === 0) {
        ctx.fillRect(x, y, step, step);
      }
    }
  }
  if (slippery) {
    ctx.strokeStyle = "rgba(255,255,255,0.45)";
    ctx.lineWidth = 3;
    for (let i = -256; i < 512; i += 48) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i + 256, 256);
      ctx.stroke();
    }
  }
  ctx.strokeStyle = trimHex;
  ctx.lineWidth = 6;
  ctx.strokeRect(3, 3, 250, 250);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

function makeBoostTexture(accentHex: string): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#111827";
  ctx.fillRect(0, 0, 256, 256);

  ctx.strokeStyle = accentHex;
  ctx.lineWidth = 18;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  for (let y = 48; y <= 220; y += 72) {
    ctx.beginPath();
    ctx.moveTo(40, y + 36);
    ctx.lineTo(128, y);
    ctx.lineTo(216, y + 36);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeFinishBannerTexture(): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 128;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#090d16";
  ctx.fillRect(0, 0, 512, 128);
  const sq = 24;
  for (let y = 0; y < 128; y += sq) {
    for (let x = 0; x < 512; x += sq) {
      if (((x + y) / sq) % 2 === 0) {
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(x, y, sq, sq);
      }
    }
  }
  ctx.fillStyle = "rgba(9,13,22,0.78)";
  ctx.fillRect(54, 24, 404, 80);
  ctx.strokeStyle = "#facc15";
  ctx.lineWidth = 4;
  ctx.strokeRect(54, 24, 404, 80);
  ctx.fillStyle = "#facc15";
  ctx.font = "bold 42px sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("STUMBL FINISH", 256, 65);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export interface StumblBeanHandle {
  group: THREE.Group;
  bodyPivot: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  propeller?: THREE.Group;
  cape?: THREE.Mesh;
  dispose: () => void;
}

export function buildStumblBean(skin: StumblSkinDef): StumblBeanHandle {
  const root = new THREE.Group();
  const bodyPivot = new THREE.Group();
  root.add(bodyPivot);

  const disposables: Array<{ dispose: () => void }> = [];
  const bodyTex = makeBeanPatternTexture(skin);
  disposables.push(bodyTex);

  const bodyMat = new THREE.MeshStandardMaterial({
    map: bodyTex,
    roughness: 0.32,
    metalness: skin.pattern === "neon_trim" ? 0.25 : 0.05,
  });
  const bellyMat = new THREE.MeshStandardMaterial({
    color: skin.bellyColor,
    roughness: 0.45,
    metalness: 0.05,
  });
  const visorMat = new THREE.MeshStandardMaterial({
    color: skin.visorColor,
    roughness: 0.2,
    metalness: 0.3,
  });
  const eyeMat = new THREE.MeshStandardMaterial({
    color: "#ffffff",
    emissive: skin.face === "robot" ? "#00e5ff" : "#ffffff",
    emissiveIntensity: skin.face === "robot" ? 0.9 : 0.15,
    roughness: 0.15,
  });
  const pupilMat = new THREE.MeshStandardMaterial({ color: "#090d16", roughness: 0.1 });
  disposables.push(bodyMat, bellyMat, visorMat, eyeMat, pupilMat);

  // 1. Primary rounded bean capsule torso (bottom-center pivot: feet at y=0)
  const torsoGeo = new THREE.CapsuleGeometry(0.46, 0.56, 10, 18);
  const torso = new THREE.Mesh(torsoGeo, bodyMat);
  torso.position.y = 0.88;
  torso.castShadow = true;
  bodyPivot.add(torso);
  disposables.push(torsoGeo);

  // 2. Belly accent patch
  const bellyGeo = new THREE.SphereGeometry(0.36, 14, 12);
  bellyGeo.scale(0.88, 1.05, 0.55);
  const belly = new THREE.Mesh(bellyGeo, bellyMat);
  belly.position.set(0, 0.78, 0.28);
  bodyPivot.add(belly);
  disposables.push(bellyGeo);

  // 3. Faceplate & expression
  const facePlateGeo = new THREE.SphereGeometry(0.31, 14, 12);
  facePlateGeo.scale(0.95, 0.78, 0.48);
  const facePlate = new THREE.Mesh(facePlateGeo, visorMat);
  facePlate.position.set(0, 1.24, 0.31);
  bodyPivot.add(facePlate);
  disposables.push(facePlateGeo);

  if (skin.face === "shades") {
    const shadeGeo = new THREE.BoxGeometry(0.46, 0.14, 0.12);
    const shadeMat = new THREE.MeshStandardMaterial({ color: "#050507", roughness: 0.08, metalness: 0.85 });
    const shades = new THREE.Mesh(shadeGeo, shadeMat);
    shades.position.set(0, 1.28, 0.43);
    bodyPivot.add(shades);
    disposables.push(shadeGeo, shadeMat);
  } else {
    const eyeGeo = new THREE.SphereGeometry(0.068, 10, 10);
    const pupilGeo = new THREE.SphereGeometry(0.036, 8, 8);
    [-0.12, 0.12].forEach((ex) => {
      const eye = new THREE.Mesh(eyeGeo, eyeMat);
      eye.scale.set(1, skin.face === "hyped" ? 1.35 : 1.15, 0.7);
      eye.position.set(ex, 1.27, 0.43);
      bodyPivot.add(eye);
      if (skin.face !== "robot") {
        const pupil = new THREE.Mesh(pupilGeo, pupilMat);
        pupil.position.set(ex, 1.27, 0.465);
        bodyPivot.add(pupil);
      }
    });
    disposables.push(eyeGeo, pupilGeo);

    if (skin.face === "cheeky" || skin.face === "hyped") {
      const mouthGeo = new THREE.TorusGeometry(0.075, 0.018, 6, 12, Math.PI);
      const mouth = new THREE.Mesh(mouthGeo, eyeMat);
      mouth.rotation.z = Math.PI;
      mouth.position.set(0, 1.17, 0.44);
      bodyPivot.add(mouth);
      disposables.push(mouthGeo);
    }
  }

  // 4. Articulated Left & Right Arms
  const armGeo = new THREE.CapsuleGeometry(0.11, 0.28, 6, 10);
  const leftArm = new THREE.Group();
  leftArm.position.set(-0.5, 1.0, 0);
  const leftArmMesh = new THREE.Mesh(armGeo, bodyMat);
  leftArmMesh.position.y = -0.15;
  leftArmMesh.rotation.z = 0.25;
  leftArmMesh.castShadow = true;
  leftArm.add(leftArmMesh);
  bodyPivot.add(leftArm);

  const rightArm = new THREE.Group();
  rightArm.position.set(0.5, 1.0, 0);
  const rightArmMesh = new THREE.Mesh(armGeo, bodyMat);
  rightArmMesh.position.y = -0.15;
  rightArmMesh.rotation.z = -0.25;
  rightArmMesh.castShadow = true;
  rightArm.add(rightArmMesh);
  bodyPivot.add(rightArm);
  disposables.push(armGeo);

  // 5. Articulated Left & Right Legs + Shoes
  const legGeo = new THREE.CapsuleGeometry(0.12, 0.16, 6, 10);
  const shoeGeo = new THREE.BoxGeometry(0.24, 0.14, 0.34);
  const leftLeg = new THREE.Group();
  leftLeg.position.set(-0.2, 0.36, 0);
  const lLegM = new THREE.Mesh(legGeo, bodyMat);
  lLegM.position.y = -0.14;
  const lShoe = new THREE.Mesh(shoeGeo, bellyMat);
  lShoe.position.set(0, -0.29, 0.05);
  leftLeg.add(lLegM, lShoe);
  bodyPivot.add(leftLeg);

  const rightLeg = new THREE.Group();
  rightLeg.position.set(0.2, 0.36, 0);
  const rLegM = new THREE.Mesh(legGeo, bodyMat);
  rLegM.position.y = -0.14;
  const rShoe = new THREE.Mesh(shoeGeo, bellyMat);
  rShoe.position.set(0, -0.29, 0.05);
  rightLeg.add(rLegM, rShoe);
  bodyPivot.add(rightLeg);
  disposables.push(legGeo, shoeGeo);

  // 6. Back Accessories (cape / jetpack / wings)
  let cape: THREE.Mesh | undefined;
  if (skin.accessory === "cape") {
    const capeGeo = new THREE.BoxGeometry(0.58, 0.72, 0.05);
    const capeMat = new THREE.MeshStandardMaterial({ color: skin.bellyColor, roughness: 0.65 });
    cape = new THREE.Mesh(capeGeo, capeMat);
    cape.position.set(0, 0.84, -0.46);
    cape.rotation.x = 0.22;
    bodyPivot.add(cape);
    disposables.push(capeGeo, capeMat);
  } else if (skin.accessory === "jetpack") {
    const packGeo = new THREE.CylinderGeometry(0.12, 0.12, 0.45, 10);
    const packMat = new THREE.MeshStandardMaterial({ color: "#cbd5e1", metalness: 0.75, roughness: 0.25 });
    const nozzleMat = new THREE.MeshStandardMaterial({ color: "#f97316", emissive: "#f97316", emissiveIntensity: 0.8 });
    const nozzleGeo = new THREE.ConeGeometry(0.09, 0.14, 8);
    [-0.14, 0.14].forEach((px) => {
      const tank = new THREE.Mesh(packGeo, packMat);
      tank.position.set(px, 0.92, -0.48);
      const noz = new THREE.Mesh(nozzleGeo, nozzleMat);
      noz.position.set(px, 0.66, -0.48);
      bodyPivot.add(tank, noz);
    });
    disposables.push(packGeo, packMat, nozzleMat, nozzleGeo);
  } else if (skin.accessory === "wings") {
    const wingGeo = new THREE.BoxGeometry(0.55, 0.28, 0.06);
    const wingMat = new THREE.MeshStandardMaterial({
      color: skin.bellyColor,
      emissive: skin.bellyColor,
      emissiveIntensity: 0.22,
      roughness: 0.3,
    });
    [-0.48, 0.48].forEach((wx, idx) => {
      const w = new THREE.Mesh(wingGeo, wingMat);
      w.position.set(wx, 1.0, -0.42);
      w.rotation.y = idx === 0 ? 0.45 : -0.45;
      w.rotation.z = idx === 0 ? 0.25 : -0.25;
      bodyPivot.add(w);
    });
    disposables.push(wingGeo, wingMat);
  }

  // 7. Hats / Headgear
  let propeller: THREE.Group | undefined;
  if (skin.hat === "crown") {
    const goldMat = new THREE.MeshStandardMaterial({ color: "#facc15", metalness: 0.88, roughness: 0.18 });
    const baseGeo = new THREE.CylinderGeometry(0.24, 0.21, 0.14, 12);
    const crownBase = new THREE.Mesh(baseGeo, goldMat);
    crownBase.position.set(0, 1.66, 0);
    bodyPivot.add(crownBase);
    const spikeGeo = new THREE.ConeGeometry(0.06, 0.16, 6);
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      const sp = new THREE.Mesh(spikeGeo, goldMat);
      sp.position.set(Math.cos(a) * 0.18, 1.78, Math.sin(a) * 0.18);
      bodyPivot.add(sp);
    }
    disposables.push(goldMat, baseGeo, spikeGeo);
  } else if (skin.hat === "tophat") {
    const hatMat = new THREE.MeshStandardMaterial({ color: "#111827", roughness: 0.65 });
    const bandMat = new THREE.MeshStandardMaterial({ color: skin.bellyColor, roughness: 0.3 });
    const brimGeo = new THREE.CylinderGeometry(0.36, 0.36, 0.04, 16);
    const topGeo = new THREE.CylinderGeometry(0.22, 0.24, 0.32, 16);
    const bandGeo = new THREE.CylinderGeometry(0.23, 0.23, 0.06, 16);
    const brim = new THREE.Mesh(brimGeo, hatMat);
    brim.position.set(0, 1.61, 0);
    const top = new THREE.Mesh(topGeo, hatMat);
    top.position.set(0, 1.78, 0);
    const band = new THREE.Mesh(bandGeo, bandMat);
    band.position.set(0, 1.66, 0);
    bodyPivot.add(brim, top, band);
    disposables.push(hatMat, bandMat, brimGeo, topGeo, bandGeo);
  } else if (skin.hat === "propeller") {
    const capGeo = new THREE.SphereGeometry(0.32, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2);
    const capMat = new THREE.MeshStandardMaterial({ color: "#3b82f6", roughness: 0.4 });
    const cap = new THREE.Mesh(capGeo, capMat);
    cap.position.set(0, 1.48, 0);
    bodyPivot.add(cap);

    propeller = new THREE.Group();
    propeller.position.set(0, 1.84, 0);
    const bladeGeo = new THREE.BoxGeometry(0.55, 0.03, 0.09);
    const bladeMat = new THREE.MeshStandardMaterial({ color: "#facc15", roughness: 0.25 });
    propeller.add(new THREE.Mesh(bladeGeo, bladeMat));
    bodyPivot.add(propeller);
    disposables.push(capGeo, capMat, bladeGeo, bladeMat);
  } else if (skin.hat === "halo") {
    const haloGeo = new THREE.TorusGeometry(0.28, 0.04, 8, 24);
    const haloMat = new THREE.MeshStandardMaterial({
      color: "#fef08a",
      emissive: "#facc15",
      emissiveIntensity: 1.1,
      roughness: 0.15,
    });
    const halo = new THREE.Mesh(haloGeo, haloMat);
    halo.rotation.x = Math.PI / 2;
    halo.position.set(0, 1.84, 0);
    bodyPivot.add(halo);
    disposables.push(haloGeo, haloMat);
  } else if (skin.hat === "horns") {
    const hornGeo = new THREE.ConeGeometry(0.08, 0.28, 8);
    const hornMat = new THREE.MeshStandardMaterial({ color: "#dc2626", roughness: 0.35 });
    [-0.22, 0.22].forEach((hx, idx) => {
      const h = new THREE.Mesh(hornGeo, hornMat);
      h.position.set(hx, 1.68, 0.05);
      h.rotation.z = idx === 0 ? 0.38 : -0.38;
      bodyPivot.add(h);
    });
    disposables.push(hornGeo, hornMat);
  } else if (skin.hat === "headphones") {
    const bandGeo = new THREE.TorusGeometry(0.46, 0.045, 8, 20, Math.PI);
    const padGeo = new THREE.CylinderGeometry(0.14, 0.14, 0.09, 12);
    const hpMat = new THREE.MeshStandardMaterial({ color: "#0f172a", roughness: 0.35, metalness: 0.5 });
    const glowMat = new THREE.MeshStandardMaterial({
      color: skin.bellyColor,
      emissive: skin.bellyColor,
      emissiveIntensity: 0.7,
    });
    const band = new THREE.Mesh(bandGeo, hpMat);
    band.position.set(0, 1.24, 0);
    bodyPivot.add(band);
    [-0.48, 0.48].forEach((px) => {
      const cup = new THREE.Mesh(padGeo, glowMat);
      cup.rotation.z = Math.PI / 2;
      cup.position.set(px, 1.24, 0);
      bodyPivot.add(cup);
    });
    disposables.push(bandGeo, padGeo, hpMat, glowMat);
  } else if (skin.hat === "santa") {
    const hatGeo = new THREE.ConeGeometry(0.32, 0.45, 14);
    const hatMat = new THREE.MeshStandardMaterial({ color: "#dc2626", roughness: 0.7 });
    const trimGeo = new THREE.TorusGeometry(0.3, 0.07, 8, 18);
    const whiteMat = new THREE.MeshStandardMaterial({ color: "#f8fafc", roughness: 0.85 });
    const pomGeo = new THREE.SphereGeometry(0.08, 10, 10);
    const cone = new THREE.Mesh(hatGeo, hatMat);
    cone.position.set(0, 1.74, -0.04);
    cone.rotation.x = -0.2;
    const trim = new THREE.Mesh(trimGeo, whiteMat);
    trim.rotation.x = Math.PI / 2;
    trim.position.set(0, 1.56, 0);
    const pom = new THREE.Mesh(pomGeo, whiteMat);
    pom.position.set(0, 1.94, -0.1);
    bodyPivot.add(cone, trim, pom);
    disposables.push(hatGeo, hatMat, trimGeo, whiteMat, pomGeo);
  }

  // 8. Soft contact shadow ring at feet (y = 0.02)
  const shadowGeo = new THREE.CircleGeometry(0.55, 20);
  const shadowMat = new THREE.MeshBasicMaterial({
    color: "#000000",
    transparent: true,
    opacity: 0.35,
    depthWrite: false,
  });
  const contactShadow = new THREE.Mesh(shadowGeo, shadowMat);
  contactShadow.rotation.x = -Math.PI / 2;
  contactShadow.position.y = 0.02;
  root.add(contactShadow);
  disposables.push(shadowGeo, shadowMat);

  return {
    group: root,
    bodyPivot,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
    propeller,
    cape,
    dispose: () => {
      for (const d of disposables) d.dispose();
    },
  };
}

export interface RuntimeMover {
  mesh: THREE.Mesh;
  baseX: number;
  baseY: number;
  baseZ: number;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  w: number;
  h: number;
  d: number;
  axis: "x" | "y" | "z";
  amp: number;
  speed: number;
  phase: number;
}

export interface RuntimeSweeper {
  group: THREE.Group;
  x: number;
  y: number;
  z: number;
  radius: number;
  thickness: number;
  speed: number;
  bars: number;
  angle: number;
}

export interface RuntimeHexTile {
  id: string;
  mesh: THREE.Mesh;
  x: number;
  y: number;
  z: number;
  radius: number;
  state: "solid" | "shaking" | "gone";
  timer: number;
}

export interface CourseSceneHandles {
  movers: RuntimeMover[];
  sweepers: RuntimeSweeper[];
  hexTiles: RuntimeHexTile[];
  finishCrown: THREE.Group;
  checkpointRings: THREE.Mesh[];
  dispose: () => void;
}

export function buildStumblCourse(
  course: StumblCourseDef,
  scene: THREE.Scene
): CourseSceneHandles {
  const disposables: Array<{ dispose: () => void }> = [];
  const movers: RuntimeMover[] = [];
  const sweepers: RuntimeSweeper[] = [];
  const hexTiles: RuntimeHexTile[] = [];
  const checkpointRings: THREE.Mesh[] = [];

  scene.background = new THREE.Color(course.skyColor);
  scene.fog = new THREE.FogExp2(course.fogColor, 0.0068);

  // Lighting: Warm Key + Cool Hemisphere Fill
  const hemi = new THREE.HemisphereLight(0xdbeafe, 0x1e1b4b, 0.95);
  scene.add(hemi);

  const key = new THREE.DirectionalLight(0xfff1d6, 1.65);
  key.position.set(28, 52, 22);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.camera.near = 5;
  key.shadow.camera.far = 220;
  key.shadow.camera.left = -45;
  key.shadow.camera.right = 45;
  key.shadow.camera.top = 95;
  key.shadow.camera.bottom = -130;
  key.shadow.bias = -0.0005;
  scene.add(key);

  const rim = new THREE.DirectionalLight(course.accent, 0.75);
  rim.position.set(-24, 18, -90);
  scene.add(rim);

  // Distant horizon & lower sea/void surface so world never looks empty
  const seaGeo = new THREE.PlaneGeometry(520, 520);
  const seaMat = new THREE.MeshStandardMaterial({
    color: course.sceneryKind === "lava" ? "#dc2626" : course.sceneryKind === "snow" ? "#0ea5e9" : "#0b1026",
    emissive: course.sceneryKind === "lava" ? "#ea580c" : course.accent,
    emissiveIntensity: course.sceneryKind === "lava" ? 0.65 : 0.12,
    roughness: 0.4,
    metalness: 0.25,
  });
  const sea = new THREE.Mesh(seaGeo, seaMat);
  sea.rotation.x = -Math.PI / 2;
  sea.position.set(0, course.fallVoidY - 4, -70);
  scene.add(sea);
  disposables.push(seaGeo, seaMat);

  // Scenery backdrop props on left/right flanks outside play corridor
  const propMat = new THREE.MeshStandardMaterial({
    color: course.sceneryKind === "snow" ? "#e0f2fe" : course.sceneryKind === "lava" ? "#27272a" : "#1e1b4b",
    roughness: 0.55,
    metalness: 0.2,
  });
  const propGlowMat = new THREE.MeshStandardMaterial({
    color: course.accent,
    emissive: course.accent,
    emissiveIntensity: 0.55,
    roughness: 0.3,
  });
  disposables.push(propMat, propGlowMat);

  for (let i = 0; i < 20; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const px = side * (22 + (i % 4) * 9);
    const pz = 15 - i * 11;
    const h = 14 + (i % 5) * 8;
    const geo =
      course.sceneryKind === "snow" || course.sceneryKind === "lava"
        ? new THREE.ConeGeometry(5 + (i % 3) * 2, h, 7)
        : new THREE.BoxGeometry(5 + (i % 3) * 2, h, 5 + (i % 2) * 2);
    const mesh = new THREE.Mesh(geo, i % 3 === 0 ? propGlowMat : propMat);
    mesh.position.set(px, course.fallVoidY - 4 + h * 0.5, pz);
    scene.add(mesh);
    disposables.push(geo);
  }

  // Static Platforms
  for (const p of course.platforms) {
    const tex = makeDeckTexture(p.color || course.floorColor, p.bounce ? "#facc15" : course.trimColor, p.slippery);
    tex.repeat.set(Math.max(1, Math.round(p.w / 4)), Math.max(1, Math.round(p.d / 4)));
    const mat = new THREE.MeshStandardMaterial({
      map: tex,
      roughness: p.slippery ? 0.14 : 0.48,
      metalness: p.slippery ? 0.25 : 0.1,
    });
    const geo = new THREE.BoxGeometry(p.w, p.h, p.d);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(p.x, p.y, p.z);
    mesh.receiveShadow = true;
    mesh.castShadow = true;
    scene.add(mesh);
    disposables.push(tex, mat, geo);

    if (p.bounce) {
      const ringGeo = new THREE.TorusGeometry(Math.min(p.w, p.d) * 0.34, 0.22, 8, 24);
      const ringMat = new THREE.MeshStandardMaterial({
        color: "#facc15",
        emissive: "#facc15",
        emissiveIntensity: 0.75,
      });
      const ring = new THREE.Mesh(ringGeo, ringMat);
      ring.rotation.x = Math.PI / 2;
      ring.position.set(p.x, p.y + p.h * 0.5 + 0.06, p.z);
      scene.add(ring);
      disposables.push(ringGeo, ringMat);
    }
  }

  // Moving Platforms
  for (const m of course.movers) {
    const tex = makeDeckTexture(m.color || course.accent, "#ffffff", false);
    const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.35, metalness: 0.15 });
    const geo = new THREE.BoxGeometry(m.w, m.h, m.d);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(m.x, m.y, m.z);
    mesh.receiveShadow = true;
    mesh.castShadow = true;
    scene.add(mesh);
    disposables.push(tex, mat, geo);
    movers.push({
      mesh,
      baseX: m.x,
      baseY: m.y,
      baseZ: m.z,
      x: m.x,
      y: m.y,
      z: m.z,
      vx: 0,
      vy: 0,
      vz: 0,
      w: m.w,
      h: m.h,
      d: m.d,
      axis: m.axis,
      amp: m.amp,
      speed: m.speed,
      phase: m.phase || 0,
    });
  }

  // Rotating Sweeper Arms
  for (const s of course.sweepers) {
    const g = new THREE.Group();
    g.position.set(s.x, s.y, s.z);
    const hubGeo = new THREE.CylinderGeometry(0.75, 0.9, 1.8, 14);
    const hubMat = new THREE.MeshStandardMaterial({ color: "#facc15", metalness: 0.65, roughness: 0.25 });
    const hub = new THREE.Mesh(hubGeo, hubMat);
    g.add(hub);

    const barGeo = new THREE.CylinderGeometry(s.thickness * 0.5, s.thickness * 0.5, s.radius * 2, 12);
    barGeo.rotateZ(Math.PI / 2);
    const barMat = new THREE.MeshStandardMaterial({
      color: s.color || course.hazardColor,
      emissive: s.color || course.hazardColor,
      emissiveIntensity: 0.25,
      roughness: 0.35,
    });
    for (let b = 0; b < s.bars; b++) {
      const bar = new THREE.Mesh(barGeo, barMat);
      bar.rotation.y = (b / s.bars) * Math.PI;
      bar.castShadow = true;
      g.add(bar);
    }
    scene.add(g);
    disposables.push(hubGeo, hubMat, barGeo, barMat);
    sweepers.push({
      group: g,
      x: s.x,
      y: s.y,
      z: s.z,
      radius: s.radius,
      thickness: s.thickness,
      speed: s.speed,
      bars: s.bars,
      angle: 0,
    });
  }

  // Bouncy Bumpers
  for (const b of course.bumpers) {
    const cylGeo = new THREE.CylinderGeometry(b.radius, b.radius * 1.06, b.height, 18);
    const cylMat = new THREE.MeshStandardMaterial({
      color: b.color || "#ff2fb9",
      emissive: b.color || "#ff2fb9",
      emissiveIntensity: 0.25,
      roughness: 0.25,
    });
    const capGeo = new THREE.TorusGeometry(b.radius * 0.98, 0.14, 8, 20);
    const capMat = new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.2 });
    const mesh = new THREE.Mesh(cylGeo, cylMat);
    mesh.position.set(b.x, b.y, b.z);
    mesh.castShadow = true;
    const cap = new THREE.Mesh(capGeo, capMat);
    cap.rotation.x = Math.PI / 2;
    cap.position.set(b.x, b.y + b.height * 0.4, b.z);
    scene.add(mesh, cap);
    disposables.push(cylGeo, cylMat, capGeo, capMat);
  }

  // Boost Conveyor Pads
  for (const bp of course.boosts) {
    const tex = makeBoostTexture(course.trimColor);
    const mat = new THREE.MeshStandardMaterial({
      map: tex,
      emissive: course.trimColor,
      emissiveIntensity: 0.22,
      roughness: 0.35,
    });
    const geo = new THREE.BoxGeometry(bp.w, 0.16, bp.d);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(bp.x, bp.y, bp.z);
    scene.add(mesh);
    disposables.push(tex, mat, geo);
  }

  // Hex Tiles (for Hex-a-Drop)
  if (course.hexTiles.length > 0) {
    const hexGeo = new THREE.CylinderGeometry(2.15, 2.0, 0.45, 6);
    disposables.push(hexGeo);
    for (const ht of course.hexTiles) {
      const mat = new THREE.MeshStandardMaterial({
        color: ht.color,
        emissive: ht.color,
        emissiveIntensity: 0.18,
        roughness: 0.32,
      });
      const mesh = new THREE.Mesh(hexGeo, mat);
      mesh.position.set(ht.x, ht.y, ht.z);
      mesh.receiveShadow = true;
      scene.add(mesh);
      disposables.push(mat);
      hexTiles.push({
        id: ht.id,
        mesh,
        x: ht.x,
        y: ht.y,
        z: ht.z,
        radius: ht.radius,
        state: "solid",
        timer: 0,
      });
    }
  }

  // Checkpoints (glowing gates + visible barrier curtain)
  const postGeo = new THREE.CylinderGeometry(0.18, 0.18, 4.4, 10);
  const ringGeo = new THREE.BoxGeometry(10, 0.45, 0.45);
  const barrierGeo = new THREE.PlaneGeometry(10, 3.6);
  disposables.push(postGeo, ringGeo, barrierGeo);
  for (const cp of course.checkpoints) {
    const cx = cp.x ?? 0;
    const width = cp.w ?? 10;
    const halfW = width / 2;
    const cpMat = new THREE.MeshStandardMaterial({
      color: "#38bdf8",
      emissive: "#38bdf8",
      emissiveIntensity: 0.55,
      roughness: 0.25,
    });
    const barrierMat = new THREE.MeshBasicMaterial({
      color: "#38bdf8",
      transparent: true,
      opacity: 0.2,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const lPost = new THREE.Mesh(postGeo, cpMat);
    lPost.position.set(cx - halfW, cp.y + 1.2, cp.z);
    const rPost = new THREE.Mesh(postGeo, cpMat);
    rPost.position.set(cx + halfW, cp.y + 1.2, cp.z);
    const top = new THREE.Mesh(ringGeo, cpMat);
    top.scale.x = width / 10;
    top.position.set(cx, cp.y + 3.4, cp.z);
    const barrier = new THREE.Mesh(barrierGeo, barrierMat);
    barrier.scale.x = width / 10;
    barrier.position.set(cx, cp.y + 1.4, cp.z);
    top.userData.barrierMesh = barrier;
    scene.add(lPost, rPost, top, barrier);
    checkpointRings.push(top);
    disposables.push(cpMat, barrierMat);
  }

  // Finish Line Arch + Floating Golden Crown
  const archMat = new THREE.MeshStandardMaterial({ color: "#facc15", metalness: 0.7, roughness: 0.2 });
  const pillarGeo = new THREE.CylinderGeometry(0.42, 0.52, 7.2, 14);
  const lPillar = new THREE.Mesh(pillarGeo, archMat);
  lPillar.position.set(-6.5, course.finishY + 3.6, course.finishZ);
  const rPillar = new THREE.Mesh(pillarGeo, archMat);
  rPillar.position.set(6.5, course.finishY + 3.6, course.finishZ);

  const bannerTex = makeFinishBannerTexture();
  const bannerGeo = new THREE.BoxGeometry(13.6, 2.5, 0.6);
  const bannerMat = new THREE.MeshStandardMaterial({ map: bannerTex, roughness: 0.35 });
  const banner = new THREE.Mesh(bannerGeo, bannerMat);
  banner.position.set(0, course.finishY + 6.8, course.finishZ);
  scene.add(lPillar, rPillar, banner);
  disposables.push(archMat, pillarGeo, bannerTex, bannerGeo, bannerMat);

  const finishCrown = new THREE.Group();
  finishCrown.position.set(0, course.finishY + 2.6, course.finishZ - 2.5);
  const crownBaseGeo = new THREE.CylinderGeometry(1.15, 0.95, 0.75, 16);
  const crownBase = new THREE.Mesh(crownBaseGeo, archMat);
  finishCrown.add(crownBase);
  const spikeGeo = new THREE.ConeGeometry(0.28, 0.75, 6);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const sp = new THREE.Mesh(spikeGeo, archMat);
    sp.position.set(Math.cos(a) * 0.85, 0.65, Math.sin(a) * 0.85);
    finishCrown.add(sp);
  }
  scene.add(finishCrown);
  disposables.push(crownBaseGeo, spikeGeo);

  return {
    movers,
    sweepers,
    hexTiles,
    finishCrown,
    checkpointRings,
    dispose: () => {
      for (const d of disposables) d.dispose();
    },
  };
}
