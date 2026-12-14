import * as THREE from "three";
import type { SeekerSkinStyle } from "@/lib/clientCosmetics";

export type MapId = "campsite" | "house" | "office";

export interface PropKindDef {
  id: string;
  label: string;
  size: [number, number, number];
  color: number;
  accent: number;
  shape:
    | "box"
    | "cylinder"
    | "chair"
    | "tent"
    | "tree"
    | "cooler"
    | "sofa"
    | "lamp"
    | "crate"
    | "monitor"
    | "cabinet"
    | "trash";
}

export interface WorldObstacle {
  x: number;
  z: number;
  w: number;
  d: number;
  h: number;
}

export interface MapPropInstance {
  id: string;
  kind: PropKindDef;
  x: number;
  y: number;
  z: number;
  rotY: number;
  groundReachable: boolean;
}

export const MAPS: Record<
  MapId,
  {
    name: string;
    subtitle: string;
    sky: number;
    fog: number;
    floor: number;
    floorAccent: number;
    wallColor: number;
    arenaRadius: number;
    waypoints: Array<[number, number]>;
    hunterSpawns: Array<[number, number]>;
    propSpawns: Array<[number, number]>;
    props: PropKindDef[];
  }
> = {
  campsite: {
    name: "Campsite",
    subtitle: "Central campfire ring, 3 tent pads, ranger cabin, picnic groves & pine border",
    sky: 0x0b1f1c,
    fog: 0x0b1f1c,
    floor: 0x1d3b24,
    floorAccent: 0x2d5935,
    wallColor: 0x452b17,
    arenaRadius: 36,
    waypoints: [
      [0, 6],
      [0, -6],
      [-7, 0],
      [7, 0],
      [-14, -9],
      [17, -10],
      [-17, 11],
      [17, 10],
      [-23, 0],
      [23, 0],
      [0, -21],
      [0, 21],
    ],
    hunterSpawns: [
      [-2, 30],
      [0, 30],
      [2, 30],
      [-4, 28],
      [4, 28],
    ],
    propSpawns: [
      [-9, 3],
      [9, 3],
      [-11, -11],
      [11, -11],
      [-15, 13],
      [15, 13],
      [-22, -4],
      [22, 4],
      [0, -16],
      [-6, 18],
      [6, -18],
      [19, -22],
    ],
    props: [
      { id: "cooler", label: "Cooler Box", size: [1.1, 0.85, 0.75], color: 0xef4444, accent: 0xf8fafc, shape: "cooler" },
      { id: "stump", label: "Oak Stump", size: [0.95, 0.9, 0.95], color: 0x784b2a, accent: 0xd6b07a, shape: "cylinder" },
      { id: "lantern_crate", label: "Supply Crate", size: [1.1, 1.0, 1.1], color: 0xb47b38, accent: 0x4b2e13, shape: "crate" },
      { id: "tent_small", label: "Pup Tent", size: [2.0, 1.45, 2.2], color: 0xf97316, accent: 0x1e293b, shape: "tent" },
      { id: "pine", label: "Young Pine", size: [1.3, 2.3, 1.3], color: 0x15803d, accent: 0x5c3a21, shape: "tree" },
      { id: "rock", label: "Moss Boulder", size: [1.35, 1.0, 1.2], color: 0x64748b, accent: 0x3f6212, shape: "box" },
      { id: "barrel_camp", label: "Water Barrel", size: [0.9, 1.25, 0.9], color: 0x0284c7, accent: 0x1e293b, shape: "cylinder" },
      { id: "camp_lantern", label: "Camp Lantern", size: [0.65, 1.45, 0.65], color: 0xfacc15, accent: 0x3f2a1d, shape: "lamp" },
    ],
  },
  house: {
    name: "House",
    subtitle: "Structured rooms: living room, kitchen island, dining room, study & master suite",
    sky: 0x1c1512,
    fog: 0x1c1512,
    floor: 0x6b462a,
    floorAccent: 0x855836,
    wallColor: 0xe6dac9,
    arenaRadius: 32,
    waypoints: [
      [0, 5],
      [0, -6],
      [-9, 0],
      [9, 0],
      [-18, -14],
      [18, -14],
      [-18, 17],
      [18, 16],
      [0, 18],
      [0, -18],
    ],
    hunterSpawns: [
      [-2, 26],
      [0, 26],
      [2, 26],
      [-4, 24],
      [4, 24],
    ],
    propSpawns: [
      [-5, 4],
      [5, 4],
      [-14, -15],
      [14, -15],
      [-22, -16],
      [23, -17],
      [-16, 17],
      [15, 16],
      [-24, 22],
      [23, 22],
      [-12, 2],
      [12, -2],
    ],
    props: [
      { id: "armchair", label: "Armchair", size: [1.3, 1.15, 1.2], color: 0x2563eb, accent: 0x1e3a8a, shape: "chair" },
      { id: "lamp", label: "Floor Lamp", size: [0.65, 1.9, 0.65], color: 0xfacc15, accent: 0x334155, shape: "lamp" },
      { id: "plant", label: "House Plant", size: [0.85, 1.45, 0.85], color: 0x22c55e, accent: 0xb45309, shape: "tree" },
      { id: "sofa", label: "Lounge Sofa", size: [2.3, 1.05, 1.1], color: 0xbe123c, accent: 0x881337, shape: "sofa" },
      { id: "ottoman", label: "Storage Box", size: [1.0, 0.75, 1.0], color: 0xd97706, accent: 0xfef3c7, shape: "crate" },
      { id: "fridge_mini", label: "Mini Fridge", size: [0.95, 1.35, 0.95], color: 0xe2e8f0, accent: 0x64748b, shape: "box" },
      { id: "kitchen_stool", label: "Bar Stool", size: [0.75, 1.1, 0.75], color: 0x991b1b, accent: 0xd4d4d8, shape: "cylinder" },
      { id: "house_trash", label: "Wicker Bin", size: [0.7, 0.95, 0.7], color: 0x92400e, accent: 0x451a03, shape: "trash" },
    ],
  },
  office: {
    name: "Office",
    subtitle: "Executive boardroom, 4 cubicle bays, copy corner, breakroom & south reception",
    sky: 0x0d1523,
    fog: 0x0d1523,
    floor: 0x2a3547,
    floorAccent: 0x394961,
    wallColor: 0xcbd5e1,
    arenaRadius: 34,
    waypoints: [
      [0, 14],
      [0, 0],
      [0, -16],
      [-9, -15],
      [9, -15],
      [-9, 13],
      [9, 13],
      [-26, 0],
      [26, 0],
      [-17, -25],
      [17, -25],
      [0, 26],
    ],
    hunterSpawns: [
      [-2, 29],
      [0, 29],
      [2, 29],
      [-4, 27],
      [4, 27],
    ],
    propSpawns: [
      [-11, -19],
      [11, -19],
      [-11, 17],
      [11, 17],
      [-24, -15],
      [24, -15],
      [-24, 13],
      [24, 13],
      [-15, -26],
      [15, -26],
      [-3, -3],
      [3, 3],
    ],
    props: [
      { id: "swivel", label: "Office Chair", size: [1.0, 1.25, 1.0], color: 0x0f172a, accent: 0x38bdf8, shape: "chair" },
      { id: "cooler_office", label: "Water Cooler", size: [0.8, 1.65, 0.8], color: 0xf8fafc, accent: 0x38bdf8, shape: "lamp" },
      { id: "printer", label: "Copy Printer", size: [1.25, 1.15, 1.0], color: 0xcbd5e1, accent: 0x1e293b, shape: "box" },
      { id: "fern", label: "Lobby Fern", size: [0.9, 1.4, 0.9], color: 0x10b981, accent: 0x475569, shape: "tree" },
      { id: "cabinet", label: "File Cabinet", size: [0.95, 1.55, 0.95], color: 0x64748b, accent: 0x94a3b8, shape: "cabinet" },
      { id: "desk_bin", label: "Paper Crate", size: [0.9, 0.85, 0.9], color: 0xeab308, accent: 0x713f12, shape: "cooler" },
      { id: "pc_station", label: "Monitor Rig", size: [1.05, 1.05, 0.75], color: 0x1e293b, accent: 0x38bdf8, shape: "monitor" },
      { id: "office_trash", label: "Recycling Bin", size: [0.7, 0.95, 0.7], color: 0x2563eb, accent: 0x93c5fd, shape: "trash" },
    ],
  },
};

export function makeProceduralTexture(
  kind: "office_floor" | "office_wall" | "house_floor" | "house_wall" | "camp_floor" | "camp_wall",
  maxAniso = 4
): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext("2d")!;

  if (kind === "office_floor") {
    ctx.fillStyle = "#283446";
    ctx.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 256; y += 64) {
      for (let x = 0; x < 256; x += 64) {
        const alt = ((x + y) / 64) % 2 === 0;
        ctx.fillStyle = alt ? "#2d3a4f" : "#253042";
        ctx.fillRect(x + 2, y + 2, 60, 60);
        ctx.strokeStyle = "rgba(148,163,184,0.14)";
        ctx.lineWidth = 2;
        ctx.strokeRect(x, y, 64, 64);
      }
    }
    for (let i = 0; i < 180; i++) {
      ctx.fillStyle = i % 2 === 0 ? "rgba(255,255,255,0.035)" : "rgba(0,0,0,0.08)";
      ctx.fillRect((i * 47) % 252, (i * 89) % 252, 3, 3);
    }
  } else if (kind === "office_wall") {
    ctx.fillStyle = "#d8e0ea";
    ctx.fillRect(0, 0, 256, 256);
    ctx.fillStyle = "#94a3b8";
    ctx.fillRect(0, 178, 256, 78);
    ctx.fillStyle = "#475569";
    ctx.fillRect(0, 174, 256, 6);
    ctx.strokeStyle = "rgba(15,23,42,0.09)";
    ctx.lineWidth = 2;
    for (let x = 0; x < 256; x += 64) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, 256);
      ctx.stroke();
    }
  } else if (kind === "house_floor") {
    ctx.fillStyle = "#6e472b";
    ctx.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 256; y += 24) {
      ctx.fillStyle = (y / 24) % 2 === 0 ? "#774e30" : "#644026";
      ctx.fillRect(0, y, 256, 22);
      ctx.fillStyle = "#3f2412";
      ctx.fillRect(0, y + 22, 256, 2);
      const joinX = ((y / 24) * 73) % 256;
      ctx.fillRect(joinX, y, 2, 22);
    }
  } else if (kind === "house_wall") {
    ctx.fillStyle = "#ebe0cf";
    ctx.fillRect(0, 0, 256, 256);
    ctx.fillStyle = "rgba(180,148,110,0.12)";
    for (let x = 0; x < 256; x += 16) ctx.fillRect(x, 0, 4, 256);
    ctx.fillStyle = "#f8f4ec";
    ctx.fillRect(0, 212, 256, 44);
    ctx.fillStyle = "#c7b299";
    ctx.fillRect(0, 208, 256, 5);
  } else if (kind === "camp_floor") {
    ctx.fillStyle = "#1c3c24";
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 95; i++) {
      const cx = (i * 59) % 256;
      const cy = (i * 107) % 256;
      ctx.fillStyle =
        i % 3 === 0 ? "rgba(74,222,128,0.11)" : i % 3 === 1 ? "rgba(120,76,42,0.16)" : "rgba(6,44,24,0.34)";
      ctx.beginPath();
      ctx.arc(cx, cy, 8 + (i % 14), 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    ctx.fillStyle = "#52321b";
    ctx.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 256; y += 32) {
      ctx.fillStyle = (y / 32) % 2 === 0 ? "#5f3b21" : "#4a2c17";
      ctx.fillRect(0, y, 256, 28);
      ctx.fillStyle = "#29170b";
      ctx.fillRect(0, y + 28, 256, 4);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = Math.max(1, maxAniso);
  return tex;
}

export function buildSeekerViewmodel(skin?: SeekerSkinStyle): THREE.Group {
  const g = new THREE.Group();
  const suitHex = skin?.suitColor || "#0ea5e9";
  const trimHex = skin?.trimColor || "#0f172a";
  const beamHex = skin?.beamColor || "#38bdf8";
  const visorHex = skin?.visorColor || "#ff2fb9";

  const matBody = new THREE.MeshStandardMaterial({ color: trimHex, metalness: 0.65, roughness: 0.28 });
  const matAccent = new THREE.MeshStandardMaterial({
    color: suitHex,
    metalness: skin?.pattern === "chrome" ? 0.8 : 0.3,
    roughness: skin?.pattern === "chrome" ? 0.2 : 0.45,
  });
  const matCore = new THREE.MeshStandardMaterial({
    color: beamHex,
    emissive: beamHex,
    emissiveIntensity: 0.9,
    roughness: 0.2,
  });
  const matSight = new THREE.MeshStandardMaterial({
    color: visorHex,
    emissive: visorHex,
    emissiveIntensity: 0.75,
    roughness: 0.2,
  });

  const receiver = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.16, 0.64), matBody);
  const shroud = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.08, 0.48), matAccent);
  shroud.position.set(0, 0.07, -0.04);
  const coreTube = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.56, 10), matCore);
  coreTube.rotation.x = Math.PI / 2;
  coreTube.position.set(0, 0.02, -0.08);
  const muzzle = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.1, 10), matAccent);
  muzzle.rotation.x = Math.PI / 2;
  muzzle.position.set(0, 0.01, -0.36);
  const sight = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.05, 0.08), matSight);
  sight.position.set(0, 0.13, 0.05);

  g.add(receiver, shroud, coreTube, muzzle, sight);
  g.position.set(0.32, -0.26, -0.52);
  g.rotation.set(0.04, 0.08, 0);
  return g;
}

export function buildPropMesh(
  kind: PropKindDef,
  isHunterModel = false,
  seekerSkin?: SeekerSkinStyle
): THREE.Group {
  const g = new THREE.Group();
  if (isHunterModel) {
    const suitCol = seekerSkin?.suitColor || "#0ea5e9";
    const trimCol = seekerSkin?.trimColor || "#0f172a";
    const visorCol = seekerSkin?.visorColor || "#ff2fb9";
    const beamCol = seekerSkin?.beamColor || "#38bdf8";
    const isChrome = seekerSkin?.pattern === "chrome";

    const suitMat = new THREE.MeshStandardMaterial({
      color: suitCol,
      roughness: isChrome ? 0.22 : 0.42,
      metalness: isChrome ? 0.72 : 0.18,
    });
    const trimMat = new THREE.MeshStandardMaterial({
      color: trimCol,
      roughness: 0.48,
      metalness: 0.35,
    });
    const visorMat = new THREE.MeshStandardMaterial({
      color: visorCol,
      emissive: visorCol,
      emissiveIntensity: 0.65,
      roughness: 0.2,
    });
    const beamMat = new THREE.MeshStandardMaterial({
      color: beamCol,
      emissive: beamCol,
      emissiveIntensity: 0.8,
      roughness: 0.2,
    });

    const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.4, 0.92, 6, 12), suitMat);
    body.position.y = 0.95;
    body.castShadow = true;
    g.add(body);

    // Chest armor & tactical belt
    const chest = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.48, 0.56), trimMat);
    chest.position.y = 1.06;
    chest.castShadow = true;
    const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.44, 0.44, 0.14, 12), trimMat);
    belt.position.y = 0.72;
    g.add(chest, belt);

    // Shoulder pads
    for (const sx of [-0.47, 0.47]) {
      const pad = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.24, 0.36), suitMat);
      pad.position.set(sx, 1.24, 0);
      pad.castShadow = true;
      g.add(pad);
    }

    // Visor / Goggles
    if (seekerSkin?.helmet === "goggles") {
      for (const gx of [-0.14, 0.14]) {
        const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.16, 12), visorMat);
        lens.rotation.x = Math.PI / 2;
        lens.position.set(gx, 1.44, 0.32);
        g.add(lens);
      }
    } else {
      const visor = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.22, 0.34), visorMat);
      visor.position.set(0, 1.44, 0.27);
      g.add(visor);
    }

    // Helmet variant accents
    if (seekerSkin?.helmet === "crown") {
      const crown = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.32, 5), visorMat);
      crown.position.set(0, 1.84, 0);
      g.add(crown);
    } else if (seekerSkin?.helmet === "halo") {
      const halo = new THREE.Mesh(new THREE.TorusGeometry(0.38, 0.045, 8, 18), beamMat);
      halo.rotation.x = Math.PI / 2;
      halo.position.set(0, 1.92, 0);
      g.add(halo);
    } else if (seekerSkin?.helmet === "hood" || seekerSkin?.helmet === "tactical") {
      const crest = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.2, 0.56), trimMat);
      crest.position.set(0, 1.72, -0.02);
      g.add(crest);
    }

    // Scanner Blaster with themed glowing core
    const blaster = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.2, 0.88), trimMat);
    blaster.position.set(0.45, 1.0, 0.38);
    const blasterCore = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.09, 0.62), beamMat);
    blasterCore.position.set(0.45, 1.04, 0.44);
    g.add(blaster, blasterCore);
    return g;
  }

  const [w, h, d] = kind.size;
  const matMain = new THREE.MeshStandardMaterial({ color: kind.color, roughness: 0.68, metalness: 0.08 });
  const matAcc = new THREE.MeshStandardMaterial({ color: kind.accent, roughness: 0.38, metalness: 0.22 });

  if (kind.shape === "cylinder") {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(w * 0.45, w * 0.5, h, 14), matMain);
    m.position.y = h / 2;
    m.castShadow = true;
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(w * 0.42, w * 0.42, 0.08, 14), matAcc);
    cap.position.y = h + 0.02;
    const ring = new THREE.Mesh(new THREE.CylinderGeometry(w * 0.49, w * 0.49, 0.08, 14), matAcc);
    ring.position.y = h * 0.35;
    g.add(m, cap, ring);
  } else if (kind.shape === "tent") {
    const tent = new THREE.Mesh(new THREE.ConeGeometry(w * 0.62, h, 4), matMain);
    tent.rotation.y = Math.PI / 4;
    tent.position.y = h / 2;
    tent.castShadow = true;
    const trim = new THREE.Mesh(new THREE.BoxGeometry(w * 0.9, 0.14, d * 0.9), matAcc);
    trim.position.y = 0.07;
    const flap = new THREE.Mesh(new THREE.BoxGeometry(w * 0.36, h * 0.56, 0.08), matAcc);
    flap.position.set(0, h * 0.32, d * 0.35);
    g.add(tent, trim, flap);
  } else if (kind.shape === "tree") {
    const isHouseOrOffice = kind.id === "plant" || kind.id === "fern";
    if (isHouseOrOffice) {
      const pot = new THREE.Mesh(new THREE.CylinderGeometry(w * 0.32, w * 0.24, h * 0.32, 12), matAcc);
      pot.position.y = h * 0.16;
      pot.castShadow = true;
      const soil = new THREE.Mesh(
        new THREE.CylinderGeometry(w * 0.29, w * 0.29, 0.04, 12),
        new THREE.MeshStandardMaterial({ color: 0x3b2314, roughness: 0.95 })
      );
      soil.position.y = h * 0.32;
      const bush1 = new THREE.Mesh(new THREE.ConeGeometry(w * 0.48, h * 0.48, 10), matMain);
      bush1.position.y = h * 0.56;
      bush1.castShadow = true;
      const bush2 = new THREE.Mesh(new THREE.ConeGeometry(w * 0.36, h * 0.42, 10), matMain);
      bush2.position.y = h * 0.78;
      g.add(pot, soil, bush1, bush2);
    } else {
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.24, h * 0.42, 10), matAcc);
      trunk.position.y = h * 0.21;
      const tier1 = new THREE.Mesh(new THREE.ConeGeometry(w * 0.58, h * 0.5, 10), matMain);
      tier1.position.y = h * 0.52;
      tier1.castShadow = true;
      const tier2 = new THREE.Mesh(new THREE.ConeGeometry(w * 0.42, h * 0.44, 10), matMain);
      tier2.position.y = h * 0.78;
      tier2.castShadow = true;
      g.add(trunk, tier1, tier2);
    }
  } else if (kind.shape === "chair" || kind.shape === "sofa") {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.18, h * 0.24, 10), matAcc);
    leg.position.y = h * 0.12;
    const seat = new THREE.Mesh(new THREE.BoxGeometry(w, h * 0.3, d), matMain);
    seat.position.y = h * 0.34;
    seat.castShadow = true;
    const back = new THREE.Mesh(new THREE.BoxGeometry(w, h * 0.56, d * 0.22), matAcc);
    back.position.set(0, h * 0.68, -d * 0.36);
    back.castShadow = true;
    const armL = new THREE.Mesh(new THREE.BoxGeometry(w * 0.12, h * 0.24, d * 0.78), matAcc);
    armL.position.set(-w * 0.44, h * 0.5, 0);
    const armR = new THREE.Mesh(new THREE.BoxGeometry(w * 0.12, h * 0.24, d * 0.78), matAcc);
    armR.position.set(w * 0.44, h * 0.5, 0);
    g.add(leg, seat, back, armL, armR);
  } else if (kind.shape === "lamp") {
    const base = new THREE.Mesh(new THREE.CylinderGeometry(w * 0.38, w * 0.42, 0.08, 12), matAcc);
    base.position.y = 0.04;
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.16, h * 0.72, 12), matAcc);
    pole.position.y = h * 0.36;
    const shade = new THREE.Mesh(
      new THREE.CylinderGeometry(w * 0.32, w * 0.48, h * 0.34, 14),
      new THREE.MeshStandardMaterial({
        color: kind.color,
        emissive: kind.color,
        emissiveIntensity: 0.35,
        roughness: 0.35,
      })
    );
    shade.position.y = h * 0.82;
    shade.castShadow = true;
    g.add(base, pole, shade);
  } else if (kind.shape === "cooler") {
    const body = new THREE.Mesh(new THREE.BoxGeometry(w, h * 0.82, d), matMain);
    body.position.y = h * 0.41;
    body.castShadow = true;
    const lid = new THREE.Mesh(new THREE.BoxGeometry(w * 1.04, h * 0.2, d * 1.04), matAcc);
    lid.position.y = h * 0.9;
    const handle = new THREE.Mesh(new THREE.BoxGeometry(w * 0.22, 0.08, 0.12), matAcc);
    handle.position.set(0, h * 1.02, 0);
    g.add(body, lid, handle);
  } else if (kind.shape === "monitor") {
    const stand = new THREE.Mesh(new THREE.BoxGeometry(w * 0.34, 0.22, d * 0.34), matMain);
    stand.position.y = 0.11;
    const bezel = new THREE.Mesh(new THREE.BoxGeometry(w, h * 0.58, 0.12), matMain);
    bezel.position.set(0, h * 0.55, 0);
    bezel.castShadow = true;
    const screen = new THREE.Mesh(
      new THREE.BoxGeometry(w * 0.88, h * 0.46, 0.04),
      new THREE.MeshStandardMaterial({
        color: kind.accent,
        emissive: kind.accent,
        emissiveIntensity: 0.65,
        roughness: 0.18,
      })
    );
    screen.position.set(0, h * 0.55, 0.06);
    g.add(stand, bezel, screen);
  } else if (kind.shape === "cabinet") {
    const metalMat = new THREE.MeshStandardMaterial({ color: kind.color, roughness: 0.38, metalness: 0.55 });
    const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), metalMat);
    body.position.y = h / 2;
    body.castShadow = true;
    g.add(body);
    for (let dy = 0.25; dy <= 0.78; dy += 0.26) {
      const drawer = new THREE.Mesh(new THREE.BoxGeometry(w * 0.84, 0.16, 0.06), matAcc);
      drawer.position.set(0, h * dy, d / 2 + 0.01);
      g.add(drawer);
    }
  } else if (kind.shape === "trash") {
    const bin = new THREE.Mesh(new THREE.CylinderGeometry(w * 0.46, w * 0.34, h, 12), matMain);
    bin.position.y = h / 2;
    bin.castShadow = true;
    const rim = new THREE.Mesh(new THREE.TorusGeometry(w * 0.46, 0.05, 6, 14), matAcc);
    rim.rotation.x = Math.PI / 2;
    rim.position.y = h;
    g.add(bin, rim);
  } else {
    const box = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), matMain);
    box.position.y = h / 2;
    box.castShadow = true;
    const band = new THREE.Mesh(new THREE.BoxGeometry(w * 1.03, h * 0.16, d * 1.03), matAcc);
    band.position.y = h * 0.5;
    const topCap = new THREE.Mesh(new THREE.BoxGeometry(w * 0.94, 0.08, d * 0.94), matAcc);
    topCap.position.y = h + 0.02;
    g.add(box, band, topCap);
  }
  return g;
}

export function buildMapGeometry(
  mapId: MapId,
  scene: THREE.Scene,
  maxAniso = 4
): {
  obstacles: WorldObstacle[];
  decoyProps: MapPropInstance[];
} {
  const cfg = MAPS[mapId];
  const R = cfg.arenaRadius;
  const obstacles: WorldObstacle[] = [];
  const decoyProps: MapPropInstance[] = [];
  const propById = Object.fromEntries(cfg.props.map((p) => [p.id, p]));

  const floorTex = makeProceduralTexture(
    mapId === "office" ? "office_floor" : mapId === "house" ? "house_floor" : "camp_floor",
    maxAniso
  );
  const floorScale = mapId === "campsite" ? 36 : 13;
  floorTex.repeat.set(floorScale, floorScale);

  const wallTex = makeProceduralTexture(
    mapId === "office" ? "office_wall" : mapId === "house" ? "house_wall" : "camp_wall",
    maxAniso
  );
  wallTex.repeat.set(10, 1);

  // Outdoor Campsite extends terrain smoothly into the fog; indoor maps fit snug room boundaries
  const floorSize = mapId === "campsite" ? R * 4.5 : R * 2.08;
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(floorSize, floorSize),
    new THREE.MeshStandardMaterial({ map: floorTex, roughness: mapId === "office" ? 0.72 : 0.88 })
  );
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);

  const addStruct = (
    x: number,
    z: number,
    w: number,
    h: number,
    d: number,
    col: number,
    blocks = true,
    emissive = 0,
    opacity = 1,
    metalness = 0.08
  ) => {
    const mat = new THREE.MeshStandardMaterial({
      color: col,
      roughness: opacity < 1 ? 0.15 : 0.68,
      metalness,
      emissive: emissive || 0x000000,
      emissiveIntensity: emissive ? 0.55 : 0,
      transparent: opacity < 1,
      opacity,
    });
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, h / 2, z);
    m.castShadow = opacity === 1;
    m.receiveShadow = true;
    scene.add(m);
    if (blocks) obstacles.push({ x, z, w, d, h });
  };

  const addZonePad = (x: number, z: number, w: number, d: number, col: number, y = 0.025) => {
    const pad = new THREE.Mesh(
      new THREE.PlaneGeometry(w, d),
      new THREE.MeshStandardMaterial({ color: col, roughness: 0.92 })
    );
    pad.rotation.x = -Math.PI / 2;
    pad.position.set(x, y, z);
    pad.receiveShadow = true;
    scene.add(pad);
  };

  let propCounter = 0;
  const placeProp = (
    kindId: string,
    x: number,
    z: number,
    rotY = 0,
    y = 0,
    groundReachable = true
  ) => {
    const kind = propById[kindId];
    if (!kind) return;
    const mesh = buildPropMesh(kind, false);
    mesh.position.set(x, y, z);
    mesh.rotation.y = rotY;
    scene.add(mesh);
    decoyProps.push({
      id: `decoy-${propCounter++}`,
      kind,
      x,
      y,
      z,
      rotY,
      groundReachable,
    });
  };

  // Perimeter walls for indoor maps (Office & House); natural rail fence + pine grove for Campsite
  if (mapId === "office" || mapId === "house") {
    const wallH = 5.6;
    const wallMat = new THREE.MeshStandardMaterial({ map: wallTex, roughness: 0.78 });
    const walls: Array<[number, number, number, number]> = [
      [0, -R, R * 2, 1.4],
      [0, R, R * 2, 1.4],
      [-R, 0, 1.4, R * 2],
      [R, 0, 1.4, R * 2],
    ];
    for (const [x, z, w, d] of walls) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, wallH, d), wallMat);
      m.position.set(x, wallH / 2, z);
      m.receiveShadow = true;
      scene.add(m);
      obstacles.push({ x, z, w, d, h: wallH });
    }
  } else {
    // Campsite natural perimeter: split-rail timber fence + dense pine grove & rock outcrops
    const fenceMat = new THREE.MeshStandardMaterial({ color: 0x5c3a21, roughness: 0.88 });
    const postGeo = new THREE.BoxGeometry(0.42, 1.55, 0.42);
    for (let s = -R; s <= R; s += 4.5) {
      for (const [px, pz] of [
        [s, -R],
        [s, R],
        [-R, s],
        [R, s],
      ]) {
        const post = new THREE.Mesh(postGeo, fenceMat);
        post.position.set(px, 0.77, pz);
        post.castShadow = true;
        scene.add(post);
      }
    }
    for (const [rx, rz, rw, rd] of [
      [0, -R, R * 2, 0.22],
      [0, R, R * 2, 0.22],
      [-R, 0, 0.22, R * 2],
      [R, 0, 0.22, R * 2],
    ]) {
      for (const ry of [0.65, 1.2]) {
        const rail = new THREE.Mesh(new THREE.BoxGeometry(rw, 0.16, rd), fenceMat);
        rail.position.set(rx, ry, rz);
        scene.add(rail);
      }
      obstacles.push({ x: rx, z: rz, w: Math.max(1.1, rw), d: Math.max(1.1, rd), h: 2.0 });
    }

    // Dense outer forest ring (visual depth outside the playable fence so there's zero floating void!)
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x4b2e19, roughness: 0.92 });
    const leafMat = new THREE.MeshStandardMaterial({ color: 0x134e2a, roughness: 0.86 });
    const treeCount = 72;
    const trunks = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.28, 0.42, 2.8, 7), trunkMat, treeCount);
    const leaves = new THREE.InstancedMesh(new THREE.ConeGeometry(2.1, 6.2, 8), leafMat, treeCount);
    const dummy = new THREE.Object3D();
    for (let i = 0; i < treeCount; i++) {
      const ang = (i / treeCount) * Math.PI * 2;
      const dist = R + 3.2 + (i % 4) * 3.1;
      const tx = Math.cos(ang) * dist;
      const tz = Math.sin(ang) * dist;
      const sc = 0.85 + ((i * 37) % 30) / 100;
      dummy.position.set(tx, 1.4 * sc, tz);
      dummy.scale.set(sc, sc, sc);
      dummy.updateMatrix();
      trunks.setMatrixAt(i, dummy.matrix);
      dummy.position.set(tx, 4.4 * sc, tz);
      dummy.updateMatrix();
      leaves.setMatrixAt(i, dummy.matrix);
    }
    trunks.instanceMatrix.needsUpdate = true;
    leaves.instanceMatrix.needsUpdate = true;
    trunks.computeBoundingSphere();
    leaves.computeBoundingSphere();
    scene.add(trunks, leaves);
  }

  // =========================================================================
  // MAP 1: ORGANIZED OFFICE FLOORPLAN
  // =========================================================================
  if (mapId === "office") {
    // 1. Central Executive Boardroom (centered at 0,0 with clear E/W glass entrances & N/S doorways)
    addZonePad(0, 0, 12.6, 10.6, 0x1e3a5f, 0.025);
    addStruct(0, 0, 6.6, 0.92, 3.0, 0x3b2618); // Conference table
    // Glass partition walls with central doorways
    addStruct(-6.8, -3.3, 0.36, 3.3, 4.0, 0x38bdf8, true, 0x0ea5e9, 0.34);
    addStruct(-6.8, 3.3, 0.36, 3.3, 4.0, 0x38bdf8, true, 0x0ea5e9, 0.34);
    addStruct(6.8, -3.3, 0.36, 3.3, 4.0, 0x38bdf8, true, 0x0ea5e9, 0.34);
    addStruct(6.8, 3.3, 0.36, 3.3, 4.0, 0x38bdf8, true, 0x0ea5e9, 0.34);
    addStruct(0, -5.8, 13.6, 3.3, 0.36, 0x38bdf8, true, 0x0ea5e9, 0.34); // North glass wall
    addStruct(-4.5, 5.8, 4.6, 3.3, 0.36, 0x38bdf8, true, 0x0ea5e9, 0.34); // South glass left
    addStruct(4.5, 5.8, 4.6, 3.3, 0.36, 0x38bdf8, true, 0x0ea5e9, 0.34); // South glass right

    // 6 Boardroom Chairs evenly aligned on both sides of the conference table
    for (const cx of [-2.2, 0, 2.2]) {
      placeProp("swivel", cx, -2.2, 0, 0, true);
      placeProp("swivel", cx, 2.2, Math.PI, 0, true);
    }
    placeProp("fern", -5.5, -4.4, 0.4, 0, true);
    placeProp("fern", 5.5, -4.4, -0.4, 0, true);
    placeProp("pc_station", 0, 0, 0, 0.92, false);

    // 2. South Reception Lobby (z = 19..28)
    addZonePad(0, 22.5, 16, 8, 0x312e81, 0.025);
    addStruct(0, 21.5, 7.2, 1.15, 1.7, 0x1e293b, true, 0, 1, 0.35);
    addStruct(0, 22.15, 6.8, 0.16, 0.4, 0x38bdf8, false, 0x38bdf8);
    placeProp("pc_station", -1.4, 21.4, Math.PI, 1.15, false);
    placeProp("pc_station", 1.4, 21.4, Math.PI, 1.15, false);
    placeProp("swivel", 0, 23.4, Math.PI, 0, true);
    // Lobby waiting benches/chairs neatly flanking left & right walls
    for (const lx of [-13, -10.5, -8]) {
      placeProp("swivel", lx, 24.5, Math.PI, 0, true);
    }
    for (const rx of [8, 10.5, 13]) {
      placeProp("swivel", rx, 24.5, Math.PI, 0, true);
    }
    placeProp("fern", -16, 25, 0, 0, true);
    placeProp("fern", 16, 25, 0, 0, true);
    placeProp("office_trash", -5.2, 21.5, 0, 0, true);
    placeProp("office_trash", 5.2, 21.5, 0, 0, true);

    // 3. Four Organized Cubicle Bays (NW, NE, SW, SE) — desks + aligned monitors + tucked chairs + bins
    const quads: Array<[number, number]> = [
      [-17.5, -13],
      [17.5, -13],
      [-17.5, 11],
      [17.5, 11],
    ];
    for (const [qx, qz] of quads) {
      addZonePad(qx, qz, 12.6, 10.4, 0x222d3e, 0.025);
      // Partition spine + cross divider
      addStruct(qx, qz, 10.2, 2.05, 0.34, 0x475569);
      addStruct(qx, qz, 0.34, 2.05, 8.2, 0x475569);
      // 4 identical tidy cubicles inside each quad
      for (const [dx, dz] of [
        [-2.7, -1.55],
        [2.7, -1.55],
        [-2.7, 1.55],
        [2.7, 1.55],
      ]) {
        const deskX = qx + dx;
        const deskZ = qz + dz;
        const chairZ = dz < 0 ? deskZ - 1.35 : deskZ + 1.35;
        const faceDesk = dz < 0 ? 0 : Math.PI;
        const faceRoom = dz < 0 ? Math.PI : 0;

        addStruct(deskX, deskZ, 3.2, 0.85, 1.25, 0x92623a);
        placeProp("pc_station", deskX, deskZ, faceRoom, 0.85, false);
        placeProp("swivel", deskX, chairZ, faceDesk, 0, true);
        placeProp("desk_bin", deskX + (dx < 0 ? -1.95 : 1.95), deskZ, 0, 0, true);
      }
    }

    // 4. North Breakroom & Copy Wing (z = -24..-32)
    addZonePad(0, -27.5, 58, 8.5, 0x1e293b, 0.025);
    // Center Breakroom Counter + 2 aligned Water Coolers + Recycling Bins
    addStruct(0, -29.5, 11.0, 1.08, 1.9, 0xf1f5f9);
    placeProp("cooler_office", -7.2, -29.5, 0, 0, true);
    placeProp("cooler_office", 7.2, -29.5, 0, 0, true);
    placeProp("office_trash", -9.2, -29.5, 0, 0, true);
    placeProp("office_trash", 9.2, -29.5, 0, 0, true);
    // NW Copy & Print Alcove (printers aligned side-by-side along north wall + paper crates)
    placeProp("printer", -19, -30.5, 0, 0, true);
    placeProp("printer", -15.5, -30.5, 0, 0, true);
    placeProp("desk_bin", -22.5, -30.5, 0, 0, true);
    placeProp("desk_bin", -12.5, -30.5, 0, 0, true);
    // NE Breakroom Cafe Tables + 4 Chairs per table
    for (const tx of [16, 24]) {
      addStruct(tx, -27.5, 3.0, 0.9, 2.0, 0xe2e8f0);
      placeProp("swivel", tx - 2.0, -27.5, Math.PI / 2, 0, true);
      placeProp("swivel", tx + 2.0, -27.5, -Math.PI / 2, 0, true);
    }

    // 5. Perimeter File Cabinet Banks flush against East & West walls
    for (const fz of [-20, -17.5, -15, -4, -1.5, 1, 12, 14.5, 17]) {
      placeProp("cabinet", -31.8, fz, Math.PI / 2, 0, true);
      placeProp("cabinet", 31.8, fz, -Math.PI / 2, 0, true);
    }
    // Corridor corner ferns
    for (const [fx, fz] of [
      [-29, -29],
      [29, -29],
      [-29, 27],
      [29, 27],
    ]) {
      placeProp("fern", fx, fz, 0, 0, true);
    }

    // Overhead fluorescent light panels aligned neatly with bays
    for (const lx of [-17.5, 0, 17.5]) {
      for (const lz of [-15, 0, 15]) {
        const panel = new THREE.Mesh(
          new THREE.BoxGeometry(3.8, 0.12, 1.5),
          new THREE.MeshBasicMaterial({ color: 0xe0f2fe })
        );
        panel.position.set(lx, 5.4, lz);
        scene.add(panel);
      }
    }
  }
  // =========================================================================
  // MAP 2: ORGANIZED RESIDENTIAL HOUSE FLOORPLAN
  // =========================================================================
  else if (mapId === "house") {
    // 1. Interior Room Divider Walls (4 corner rooms + central living room, all with wide doorways)
    addStruct(-9.2, -19.5, 0.7, 4.6, 17.5, cfg.wallColor);
    addStruct(-9.2, 19.5, 0.7, 4.6, 17.5, cfg.wallColor);
    addStruct(9.2, -19.5, 0.7, 4.6, 17.5, cfg.wallColor);
    addStruct(9.2, 19.5, 0.7, 4.6, 17.5, cfg.wallColor);
    addStruct(-20.5, -10.5, 19.0, 4.6, 0.7, cfg.wallColor);
    addStruct(20.5, -10.5, 19.0, 4.6, 0.7, cfg.wallColor);
    addStruct(-20.5, 10.5, 19.0, 4.6, 0.7, cfg.wallColor);
    addStruct(20.5, 10.5, 19.0, 4.6, 0.7, cfg.wallColor);

    // 2. Central Living Room (0, 0)
    addZonePad(0, 0, 11.0, 9.0, 0x7f1d1d, 0.025);
    addStruct(0, -9.4, 5.4, 1.05, 1.15, 0x451a03); // TV Console
    addStruct(0, -9.35, 3.8, 2.2, 0.16, 0x0f172a, false, 0x38bdf8); // TV screen
    addStruct(0, -2.8, 4.0, 0.65, 1.5, 0x451a03); // Coffee table
    placeProp("sofa", 0, 1.2, Math.PI, 0, true); // Facing north toward TV!
    placeProp("armchair", -4.3, -1.2, Math.PI / 2, 0, true);
    placeProp("armchair", 4.3, -1.2, -Math.PI / 2, 0, true);
    placeProp("lamp", -3.2, 2.2, 0, 0, true);
    placeProp("lamp", 3.2, 2.2, 0, 0, true);
    placeProp("plant", -6.5, -7.8, 0, 0, true);
    placeProp("plant", 6.5, -7.8, 0, 0, true);
    placeProp("ottoman", -5.2, 6.2, 0, 0, true);
    placeProp("house_trash", 6.8, 7.2, 0, 0, true);

    // 3. NW Kitchen (x = -30..-10, z = -30..-11)
    addZonePad(-20, -20.5, 16, 14, 0x1e3a8a, 0.025);
    addStruct(-21.5, -29.2, 13.0, 1.12, 2.0, 0xf8fafc); // North counter
    addStruct(-29.2, -21.0, 2.0, 1.12, 13.5, 0xf8fafc); // West counter
    addStruct(-19.5, -20.0, 5.2, 1.08, 2.3, 0xe2e8f0); // Center Kitchen Island
    // 3 Bar Stools neatly lined along South side of island facing north
    for (const sx of [-21.3, -19.5, -17.7]) {
      placeProp("kitchen_stool", sx, -17.6, Math.PI, 0, true);
    }
    placeProp("fridge_mini", -13.2, -29.2, 0, 0, true);
    placeProp("fridge_mini", -11.5, -29.2, 0, 0, true);
    placeProp("house_trash", -26.8, -13.2, 0, 0, true);
    placeProp("plant", -11.8, -12.8, 0, 0, true);

    // 4. NE Dining Room (x = +10..+30, z = -30..-11)
    addZonePad(20, -20.5, 14, 12, 0x3b2f2f, 0.025);
    addStruct(20, -20.5, 5.8, 1.0, 2.8, 0x5c3a21); // Dining table
    // 6 Dining Armchairs neatly lined along both sides and ends
    for (const dx of [17.8, 20.0, 22.2]) {
      placeProp("armchair", dx, -22.8, 0, 0, true);
      placeProp("armchair", dx, -18.2, Math.PI, 0, true);
    }
    addStruct(20, -29.4, 8.0, 1.15, 1.4, 0x451a03); // Sideboard
    placeProp("lamp", 14.5, -29.2, 0, 0, true);
    placeProp("lamp", 25.5, -29.2, 0, 0, true);
    placeProp("plant", 28.2, -13.0, 0, 0, true);

    // 5. SW Study & Storage Room (x = -30..-10, z = +11..+30)
    addZonePad(-20, 20.5, 13, 12, 0x334155, 0.025);
    addStruct(-27.8, 20.0, 2.2, 0.92, 6.4, 0x78350f); // Study desk along west wall
    placeProp("armchair", -25.2, 20.0, -Math.PI / 2, 0, true);
    placeProp("lamp", -27.8, 16.0, 0, 0, true);
    placeProp("sofa", -18.0, 28.6, Math.PI, 0, true); // Reading sofa against south wall
    // Neatly stacked storage boxes along north/east storage corner
    for (const bx of [-22, -20, -18]) {
      placeProp("ottoman", bx, 13.2, 0, 0, true);
    }
    placeProp("house_trash", -25.8, 24.5, 0, 0, true);
    placeProp("plant", -12.0, 28.2, 0, 0, true);

    // 6. SE Master Suite (x = +10..+30, z = +11..+30)
    addZonePad(20, 20.5, 13, 12, 0x365314, 0.025);
    addStruct(21, 25.0, 4.4, 1.0, 5.2, 0x334155); // King Bed
    addStruct(21, 27.6, 4.4, 2.2, 0.4, 0x451a03); // Headboard against south wall
    // Matching nightstands + floor lamps flanking the bed
    addStruct(17.5, 26.8, 1.4, 0.9, 1.4, 0x451a03);
    addStruct(24.5, 26.8, 1.4, 0.9, 1.4, 0x451a03);
    placeProp("lamp", 17.5, 25.4, 0, 0, true);
    placeProp("lamp", 24.5, 25.4, 0, 0, true);
    // Dresser against east wall + corner reading nook
    addStruct(29.0, 17.5, 1.5, 1.3, 4.8, 0x451a03);
    placeProp("armchair", 13.5, 14.5, Math.PI / 4, 0, true);
    placeProp("ottoman", 21.0, 20.8, 0, 0, true); // Bed-end storage bench
    placeProp("plant", 28.0, 28.0, 0, 0, true);
    placeProp("house_trash", 28.2, 13.2, 0, 0, true);

    // Entry Foyer Welcome Mat & Lamps (South Front Door z = 28)
    addZonePad(0, 26.5, 6.0, 4.0, 0x92400e, 0.025);
    placeProp("plant", -5.8, 28.8, 0, 0, true);
    placeProp("plant", 5.8, 28.8, 0, 0, true);
  }
  // =========================================================================
  // MAP 3: ORGANIZED CAMPSITE CLEARING & CABIN GROUNDS
  // =========================================================================
  else {
    // Dirt foot-trail ring + radial paths connecting all organized campsite zones
    const ringPath = new THREE.Mesh(
      new THREE.RingGeometry(4.2, 7.0, 32),
      new THREE.MeshStandardMaterial({ color: 0x5c4028, roughness: 0.95 })
    );
    ringPath.rotation.x = -Math.PI / 2;
    ringPath.position.y = 0.025;
    scene.add(ringPath);

    addZonePad(0, 0, 5.2, 42, 0x5c4028, 0.02); // N-S Trail
    addZonePad(0, 0, 42, 5.2, 0x5c4028, 0.02); // E-W Trail

    // Central Campfire Ring + Flame + 4 Organized Stump Seats + Corner Lanterns
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      addStruct(Math.cos(a) * 1.45, Math.sin(a) * 1.45, 0.72, 0.55, 0.72, 0x64748b);
    }
    const flame = new THREE.Mesh(
      new THREE.ConeGeometry(0.82, 1.85, 7),
      new THREE.MeshStandardMaterial({ color: 0xf97316, emissive: 0xff4500, emissiveIntensity: 1.55 })
    );
    flame.position.set(0, 1.15, 0);
    scene.add(flame);
    const fireLight = new THREE.PointLight(0xff7b29, 2.8, 30);
    fireLight.position.set(0, 2.8, 0);
    scene.add(fireLight);

    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2 + Math.PI / 4;
      placeProp("stump", Math.cos(a) * 4.1, Math.sin(a) * 4.1, a + Math.PI, 0, true);
    }
    placeProp("camp_lantern", -5.2, -5.2, 0, 0, true);
    placeProp("camp_lantern", 5.2, -5.2, 0, 0, true);
    placeProp("cooler", 4.6, 5.0, -Math.PI / 4, 0, true);

    // NW Ranger Cabin Compound (-18, -17)
    addZonePad(-18, -16, 13, 12, 0x4b3522, 0.025);
    addStruct(-18, -19, 7.2, 3.2, 5.2, 0x7c2d12);
    const cabinRoof = new THREE.Mesh(
      new THREE.ConeGeometry(5.6, 2.4, 4),
      new THREE.MeshStandardMaterial({ color: 0x3f2412, roughness: 0.85 })
    );
    cabinRoof.position.set(-18, 4.4, -19);
    cabinRoof.rotation.y = Math.PI / 4;
    scene.add(cabinRoof);
    // Porch deck & tidy cabin supplies
    addStruct(-18, -15.4, 6.2, 0.35, 2.0, 0x5c3a21);
    placeProp("lantern_crate", -23.0, -17.5, 0, 0, true);
    placeProp("lantern_crate", -23.0, -19.2, 0, 0, true);
    placeProp("barrel_camp", -13.2, -17.5, 0, 0, true);
    placeProp("barrel_camp", -13.2, -19.2, 0, 0, true);
    placeProp("camp_lantern", -14.8, -14.2, 0, 0, true);
    placeProp("cooler", -21.0, -14.2, 0, 0, true);

    // 3 Organized Tent Campsite Pads (West, East, South)
    const tentPads: Array<[number, number, number]> = [
      [-23, 0, Math.PI / 2],
      [23, 0, -Math.PI / 2],
      [0, -23, 0],
    ];
    for (const [tx, tz, faceCamp] of tentPads) {
      addZonePad(tx, tz, 9.5, 9.5, 0x4d3a27, 0.025);
      // Pair of tents pitched cleanly side by side facing the trail/campfire
      const sideX = faceCamp === 0 ? 2.4 : 0;
      const sideZ = faceCamp === 0 ? 0 : 2.4;
      placeProp("tent_small", tx - sideX, tz - sideZ, faceCamp, 0, true);
      placeProp("tent_small", tx + sideX, tz + sideZ, faceCamp, 0, true);
      // Matching gear organized beside each tent pad
      placeProp("cooler", tx + (sideX ? -4.2 : 2.2), tz + (sideZ ? -4.2 : 2.2), faceCamp, 0, true);
      placeProp("camp_lantern", tx + (sideX ? 4.2 : -2.2), tz + (sideZ ? 4.2 : 2.2), 0, 0, true);
      placeProp("stump", tx + (sideX ? 0 : -2.5), tz + (sideZ ? 0 : -2.5), 0, 0, true);
    }

    // NE Picnic Grove (17, -17) & SW Picnic Grove (-17, 17)
    for (const [gx, gz] of [
      [17, -17],
      [-17, 17],
    ]) {
      addZonePad(gx, gz, 11, 10, 0x4b3826, 0.025);
      addStruct(gx, gz - 2.0, 4.4, 1.05, 1.8, 0x7c2d12); // Picnic table 1
      addStruct(gx, gz + 2.2, 4.4, 1.05, 1.8, 0x7c2d12); // Picnic table 2
      placeProp("stump", gx - 3.0, gz - 2.0, 0, 0, true);
      placeProp("stump", gx + 3.0, gz - 2.0, 0, 0, true);
      placeProp("cooler", gx - 3.0, gz + 2.2, 0, 0, true);
      placeProp("camp_lantern", gx + 3.0, gz + 2.2, 0, 0, true);
    }

    // SE Supply Shed & Barrel Depot (17, 17)
    addZonePad(17, 17, 12, 11, 0x473625, 0.025);
    addStruct(18, 19, 6.2, 2.8, 4.6, 0x166534);
    for (let k = 0; k < 3; k++) {
      placeProp("lantern_crate", 13.5, 15.5 + k * 1.7, 0, 0, true);
      placeProp("barrel_camp", 22.5, 15.5 + k * 1.7, 0, 0, true);
    }
    placeProp("camp_lantern", 15.0, 14.0, 0, 0, true);

    // Organized Pine & Moss Boulder Border Groves around the 4 outer corners
    for (const [cx, cz] of [
      [-30, -30],
      [30, -30],
      [-30, 30],
      [30, 30],
    ]) {
      placeProp("pine", cx, cz, 0, 0, true);
      placeProp("pine", cx + (cx < 0 ? 3.2 : -3.2), cz + (cz < 0 ? 1.0 : -1.0), 0.4, 0, true);
      placeProp("rock", cx + (cx < 0 ? 1.5 : -1.5), cz + (cz < 0 ? 3.8 : -3.8), 0.2, 0, true);
    }
    // Mid-perimeter tree clusters
    for (const [px, pz] of [
      [-31, -11],
      [-31, 11],
      [31, -11],
      [31, 11],
      [-11, -31],
      [11, -31],
      [-11, 31],
      [11, 31],
    ]) {
      placeProp("pine", px, pz, 0, 0, true);
      placeProp("rock", px * 0.9, pz * 0.9, 0.3, 0, true);
    }
  }

  return { obstacles, decoyProps };
}
