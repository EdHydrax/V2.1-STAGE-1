import {
  MAPS,
  MapId,
  RarityId,
  WeaponId,
  createSeededRng,
  pickWeaponForRarity,
  rollChestRarity,
  rollRarity,
} from "./royaleData";

export interface BoxCollider {
  id: string;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  minY: number;
  maxY: number;
  blocksSight: boolean;
  kind: "wall" | "crate" | "pillar" | "hut" | "rock" | "ruin";
}

export interface UpperDeckDef {
  id: string;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  topY: number;
  thickness: number;
}

export interface RampDef {
  id: string;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  dirZ: 1 | -1; // -1 means rises as Z decreases (toward minZ), 1 means rises as Z increases
  yLow: number;
  yHigh: number;
}

export interface BouncePadDef {
  id: string;
  x: number;
  y: number;
  z: number;
  radius: number;
  power: number;
  kind: "neon_pad" | "lily_pad";
}

export interface ChestSpawn {
  id: string;
  x: number;
  z: number;
  y: number;
  rotY: number;
  rarity: RarityId;
}

export interface LootSpawn {
  id: string;
  kind: "weapon" | "shield" | "medkit" | "bandage";
  weaponId?: WeaponId;
  rarity?: RarityId;
  x: number;
  z: number;
  y: number;
}

export interface PropCluster {
  x: number;
  z: number;
  y: number;
  scale: number;
  rotY: number;
}

export interface MapLayout {
  mapId: MapId;
  seed: number;
  arenaRadius: number;
  stormStartRadius: number;
  colliders: BoxCollider[];
  upperDecks: UpperDeckDef[];
  ramps: RampDef[];
  bouncePads: BouncePadDef[];
  spawnPoints: Array<{ x: number; z: number; y: number; yaw: number }>;
  chests: ChestSpawn[];
  initialLoot: LootSpawn[];
  trees: PropCluster[];
  rocks: PropCluster[];
  crates: PropCluster[];
  pillars: PropCluster[];
  groundHeightAt: (x: number, z: number) => number;
  supportHeightAt: (x: number, z: number, footY: number) => number;
}

export function createGroundHeightFn(mapId: MapId): (x: number, z: number) => number {
  if (mapId === "bloc" || mapId === "hyper_bloc") {
    return () => 0;
  }
  if (mapId === "pacific_island") {
    return (x: number, z: number) => {
      const r = Math.hypot(x, z);
      const centerPlateau = Math.max(0, 1 - r / 36) * 2.1;
      const dune = Math.sin(x * 0.085) * Math.cos(z * 0.085) * 0.55;
      const shoreDrop = r > 58 ? -Math.min(1.6, (r - 58) * 0.14) : 0;
      return Math.max(-1.2, centerPlateau + dune * Math.min(1, r / 18) + shoreDrop);
    };
  }
  if (mapId === "raptor_isle") {
    return (x: number, z: number) => {
      const r = Math.hypot(x, z);
      // Raised central village plateau (r < 20), sunken lagoon ring (21 < r < 31), lush outer jungle ridge
      const villageHill = r < 21 ? 1.35 * Math.max(0.35, 1 - (r / 24) * 0.45) : 0;
      const lagoonDip = r >= 20 && r <= 33 ? -Math.sin(((r - 20) / 13) * Math.PI) * 1.45 : 0;
      const outerCanopyHills =
        r > 32 ? Math.sin(x * 0.075) * Math.cos(z * 0.08) * 1.1 + 0.95 : 0;
      const shoreDrop = r > 66 ? -Math.min(1.8, (r - 66) * 0.16) : 0;
      return Math.max(-1.15, villageHill + lagoonDip + outerCanopyHills + shoreDrop);
    };
  }
  if (mapId === "snowy_village") {
    return (x: number, z: number) => {
      const r = Math.hypot(x, z);
      const plazaFlat = r < 14 ? 1.1 : 1.1 * Math.max(0, 1 - (r - 14) / 30);
      const ridge = Math.sin(x * 0.08) * Math.cos(z * 0.075) * 0.72 * Math.min(1, Math.max(0, (r - 10) / 14));
      const northHill = Math.max(0, 1 - Math.hypot(x, z + 33) / 16) * 1.15;
      const shoreDrop = r > 46 ? -Math.min(1.5, (r - 46) * 0.14) : 0;
      return Math.max(-1.1, plazaFlat + ridge + northHill + shoreDrop);
    };
  }
  // sunset_isle: gentle terraced coastal plateau + lighthouse crest near (0, -18)
  return (x: number, z: number) => {
    const r = Math.hypot(x, z);
    const mainRise = Math.max(0, 1 - r / 48) * 2.4;
    const ridge = Math.max(0, 1 - Math.hypot(x, z + 16) / 18) * 1.4;
    const wave = Math.cos(x * 0.1) * Math.sin(z * 0.09) * 0.4;
    const cliff = r > 44 ? -Math.min(1.5, (r - 44) * 0.15) : 0;
    return Math.max(-1.2, mainRise + ridge + wave * 0.7 + cliff);
  };
}

function addBox(
  colliders: BoxCollider[],
  id: string,
  cx: number,
  cz: number,
  w: number,
  d: number,
  baseY: number,
  h: number,
  kind: BoxCollider["kind"],
  blocksSight = true,
) {
  colliders.push({
    id,
    minX: cx - w / 2,
    maxX: cx + w / 2,
    minZ: cz - d / 2,
    maxZ: cz + d / 2,
    minY: baseY,
    maxY: baseY + h,
    blocksSight,
    kind,
  });
}

function overlapsAnyCollider(
  x: number,
  z: number,
  pad: number,
  colliders: BoxCollider[],
): boolean {
  for (const c of colliders) {
    if (c.minY > 1.8) continue;
    if (
      x + pad > c.minX &&
      x - pad < c.maxX &&
      z + pad > c.minZ &&
      z - pad < c.maxZ
    ) {
      return true;
    }
  }
  return false;
}

export function generateMapLayout(mapId: MapId, seed: number): MapLayout {
  const def = MAPS[mapId];
  const rng = createSeededRng(seed);
  const groundHeightAt = createGroundHeightFn(mapId);
  const colliders: BoxCollider[] = [];
  const upperDecks: UpperDeckDef[] = [];
  const ramps: RampDef[] = [];
  const bouncePads: BouncePadDef[] = [];
  const trees: PropCluster[] = [];
  const rocks: PropCluster[] = [];
  const crates: PropCluster[] = [];
  const pillars: PropCluster[] = [];

  if (mapId === "bloc") {
    // Tactical 3-lane concrete shower-block arena (54m x 40m) with broken spawn sightlines
    addBox(colliders, "bloc_n", 0, -19.5, 52, 2, 0, 8, "wall");
    addBox(colliders, "bloc_s", 0, 19.5, 52, 2, 0, 8, "wall");
    addBox(colliders, "bloc_w", -26.5, 0, 2, 41, 0, 8, "wall");
    addBox(colliders, "bloc_e", 26.5, 0, 2, 41, 0, 8, "wall");

    // Staggered inner shower-stall walls breaking long cross-map sightlines
    addBox(colliders, "bloc_div1_a", -8.5, -7.2, 8.2, 1.4, 0, 3.6, "wall");
    addBox(colliders, "bloc_div1_b", 8.5, -7.2, 8.2, 1.4, 0, 3.6, "wall");
    addBox(colliders, "bloc_div2_a", -8.5, 7.2, 8.2, 1.4, 0, 3.6, "wall");
    addBox(colliders, "bloc_div2_b", 8.5, 7.2, 8.2, 1.4, 0, 3.6, "wall");

    // Flanking side stall dividers for CQC lane battles
    addBox(colliders, "bloc_flank_w", -18.5, 0, 1.4, 9.5, 0, 3.4, "wall");
    addBox(colliders, "bloc_flank_e", 18.5, 0, 1.4, 9.5, 0, 3.4, "wall");
    addBox(colliders, "bloc_spawn_n", 0, -13.8, 7.5, 1.3, 0, 2.2, "wall", false);
    addBox(colliders, "bloc_spawn_s", 0, 13.8, 7.5, 1.3, 0, 2.2, "wall", false);

    // Center tactical cover ring
    addBox(colliders, "bloc_mid_cover", 0, 0, 4.4, 2.8, 0, 1.5, "crate", false);
    addBox(colliders, "bloc_mid_w", -4.8, 0, 1.3, 4.4, 0, 1.35, "wall", false);
    addBox(colliders, "bloc_mid_e", 4.8, 0, 1.3, 4.4, 0, 1.35, "wall", false);

    const pillarCoords = [
      [-15.5, -11],
      [-15.5, 11],
      [15.5, -11],
      [15.5, 11],
      [-5.5, -12.8],
      [5.5, 12.8],
    ];
    pillarCoords.forEach(([px, pz], i) => {
      addBox(colliders, `bloc_pil_${i}`, px, pz, 1.8, 1.8, 0, 7.5, "pillar");
      pillars.push({ x: px, z: pz, y: 0, scale: 1, rotY: 0 });
    });

    const crateCoords = [
      [-21.5, -14, 1.2],
      [-21.5, 14, 1.2],
      [21.5, -14, 1.2],
      [21.5, 14, 1.2],
      [-12.5, -2.5, 1.1],
      [12.5, 2.5, 1.1],
      [-22, -4.5, 1.0],
      [22, 4.5, 1.0],
      [-4.2, -15.2, 1.05],
      [4.2, 15.2, 1.05],
    ];
    crateCoords.forEach(([cx, cz, sc], i) => {
      addBox(colliders, `bloc_crate_${i}`, cx, cz, 1.7 * sc, 1.7 * sc, 0, 1.55 * sc, "crate", false);
      crates.push({ x: cx, z: cz, y: 0, scale: sc, rotY: (i * 0.7) % Math.PI });
    });
  } else if (mapId === "hyper_bloc") {
    // 2-story Dark Neon Cyber Bloc with dual catwalks, sky-bridge, flank baffles, ramps & bounce pads
    addBox(colliders, "hbloc_n", 0, -19.5, 52, 2, 0, 11, "wall");
    addBox(colliders, "hbloc_s", 0, 19.5, 52, 2, 0, 11, "wall");
    addBox(colliders, "hbloc_w", -26.5, 0, 2, 41, 0, 11, "wall");
    addBox(colliders, "hbloc_e", 26.5, 0, 2, 41, 0, 11, "wall");

    // 1st-floor staggered cyber walls & flanking partitions
    addBox(colliders, "hbloc_div1_a", -8.2, -7.8, 7.6, 1.4, 0, 3.6, "wall");
    addBox(colliders, "hbloc_div1_b", 8.2, -7.8, 7.6, 1.4, 0, 3.6, "wall");
    addBox(colliders, "hbloc_div2_a", -8.2, 7.8, 7.6, 1.4, 0, 3.6, "wall");
    addBox(colliders, "hbloc_div2_b", 8.2, 7.8, 7.6, 1.4, 0, 3.6, "wall");
    addBox(colliders, "hbloc_under_w", -19.2, -3.5, 1.4, 6.2, 0, 3.2, "wall");
    addBox(colliders, "hbloc_under_e", 19.2, 3.5, 1.4, 6.2, 0, 3.2, "wall");
    addBox(colliders, "hbloc_mid_cover", 0, 0, 4.2, 2.6, 0, 1.5, "crate", false);

    // Solid 2nd Story Catwalk Decks (topY = 4.2m — solid overhead & underfoot!)
    upperDecks.push(
      { id: "hbloc_deck_w", minX: -25.2, maxX: -14.8, minZ: -18.2, maxZ: 18.2, topY: 4.2, thickness: 0.48 },
      { id: "hbloc_deck_e", minX: 14.8, maxX: 25.2, minZ: -18.2, maxZ: 18.2, topY: 4.2, thickness: 0.48 },
      { id: "hbloc_bridge", minX: -14.8, maxX: 14.8, minZ: -3.2, maxZ: 3.2, topY: 4.2, thickness: 0.48 },
      { id: "hbloc_cat_n", minX: -14.8, maxX: 14.8, minZ: -18.2, maxZ: -13.6, topY: 4.2, thickness: 0.48 },
      { id: "hbloc_cat_s", minX: -14.8, maxX: 14.8, minZ: 13.6, maxZ: 18.2, topY: 4.2, thickness: 0.48 },
    );

    // 2nd Story Tactical Cover & Guardrails (y >= 4.2)
    addBox(colliders, "hbloc_rail_bridge_n", 0, -3.0, 11, 0.55, 4.2, 1.2, "wall", false);
    addBox(colliders, "hbloc_rail_bridge_s", 0, 3.0, 11, 0.55, 4.2, 1.2, "wall", false);
    addBox(colliders, "hbloc_bridge_mid", 0, 0, 2.2, 2.2, 4.2, 1.55, "crate", false);
    addBox(colliders, "hbloc_rail_w1", -15.0, -8.8, 0.55, 6.8, 4.2, 1.2, "wall", false);
    addBox(colliders, "hbloc_rail_w2", -15.0, 8.8, 0.55, 6.8, 4.2, 1.2, "wall", false);
    addBox(colliders, "hbloc_rail_e1", 15.0, -8.8, 0.55, 6.8, 4.2, 1.2, "wall", false);
    addBox(colliders, "hbloc_rail_e2", 15.0, 8.8, 0.55, 6.8, 4.2, 1.2, "wall", false);
    addBox(colliders, "hbloc_balc_n", 0, -13.8, 8.2, 0.55, 4.2, 1.15, "wall", false);
    addBox(colliders, "hbloc_balc_s", 0, 13.8, 8.2, 0.55, 4.2, 1.15, "wall", false);

    // Wide Sloped Ramps connecting ground to 2nd floor decks
    ramps.push(
      { id: "hbloc_ramp_w", minX: -14.6, maxX: -11.0, minZ: -13.6, maxZ: -4.8, dirZ: -1, yLow: 0, yHigh: 4.2 },
      { id: "hbloc_ramp_e", minX: 11.0, maxX: 14.6, minZ: 4.8, maxZ: 13.6, dirZ: 1, yLow: 0, yHigh: 4.2 },
    );

    // Neon Bounce Pads (launch cleanly onto 2nd story catwalks & balconies!)
    bouncePads.push(
      { id: "hbloc_pad_sw", x: -11.2, y: 0.05, z: 10.6, radius: 1.65, power: 15.8, kind: "neon_pad" },
      { id: "hbloc_pad_ne", x: 11.2, y: 0.05, z: -10.6, radius: 1.65, power: 15.8, kind: "neon_pad" },
      { id: "hbloc_pad_cw", x: -20.2, y: 0.05, z: 2.2, radius: 1.65, power: 15.8, kind: "neon_pad" },
      { id: "hbloc_pad_ce", x: 20.2, y: 0.05, z: -2.2, radius: 1.65, power: 15.8, kind: "neon_pad" },
    );

    // Tall neon pillars supporting upper catwalks
    const pillarCoords = [
      [-15.2, -13.4],
      [-15.2, 13.4],
      [15.2, -13.4],
      [15.2, 13.4],
      [-7.2, -2.8],
      [7.2, 2.8],
    ];
    pillarCoords.forEach(([px, pz], i) => {
      addBox(colliders, `hbloc_pil_${i}`, px, pz, 1.5, 1.5, 0, 10.5, "pillar");
      pillars.push({ x: px, z: pz, y: 0, scale: 1, rotY: 0 });
    });

    const crateCoords = [
      [-21.2, -10.5, 1.15, 0],
      [-21.2, 10.5, 1.15, 0],
      [21.2, -10.5, 1.15, 0],
      [21.2, 10.5, 1.15, 0],
      [-9.8, 0, 1.1, 0],
      [9.8, 0, 1.1, 0],
      [-20.2, -15.4, 1.05, 4.2],
      [20.2, 15.4, 1.05, 4.2],
      [-20.2, 14.8, 1.0, 4.2],
      [20.2, -14.8, 1.0, 4.2],
    ];
    crateCoords.forEach(([cx, cz, sc, cy], i) => {
      addBox(colliders, `hbloc_crate_${i}`, cx, cz, 1.6 * sc, 1.6 * sc, cy, 1.5 * sc, "crate", false);
      crates.push({ x: cx, z: cz, y: cy, scale: sc, rotY: (i * 0.7) % Math.PI });
    });
  } else if (mapId === "pacific_island") {
    addBox(colliders, "pac_bunk_nw", -6.5, -6.5, 6, 1.2, groundHeightAt(-6.5, -6.5), 3.2, "wall");
    addBox(colliders, "pac_bunk_ne", 6.5, -6.5, 6, 1.2, groundHeightAt(6.5, -6.5), 3.2, "wall");
    addBox(colliders, "pac_bunk_sw", -6.5, 6.5, 6, 1.2, groundHeightAt(-6.5, 6.5), 3.2, "wall");
    addBox(colliders, "pac_bunk_se", 6.5, 6.5, 6, 1.2, groundHeightAt(6.5, 6.5), 3.2, "wall");

    const huts = [
      [-28, -22],
      [28, -20],
      [-26, 24],
      [30, 22],
    ];
    huts.forEach(([hx, hz], i) => {
      const hy = groundHeightAt(hx, hz);
      addBox(colliders, `pac_hut_${i}_back`, hx + (hx < 0 ? -3 : 3), hz, 0.7, 6.4, hy, 3.2, "hut");
      addBox(colliders, `pac_hut_${i}_s1`, hx, hz - 3.1, 6.0, 0.7, hy, 3.2, "hut");
      addBox(colliders, `pac_hut_${i}_s2`, hx, hz + 3.1, 6.0, 0.7, hy, 3.2, "hut");
    });

    for (let i = 0; i < 36; i++) {
      const ang = (i / 36) * Math.PI * 2 + rng() * 0.16;
      const dist = 16 + rng() * 44;
      const tx = Math.cos(ang) * dist;
      const tz = Math.sin(ang) * dist;
      if (overlapsAnyCollider(tx, tz, 3.2, colliders)) continue;
      const ty = groundHeightAt(tx, tz);
      const sc = 0.85 + rng() * 0.55;
      addBox(colliders, `pac_palm_${i}`, tx, tz, 0.9, 0.9, ty, 5.5, "pillar", false);
      trees.push({ x: tx, z: tz, y: ty, scale: sc, rotY: rng() * Math.PI * 2 });
    }

    for (let i = 0; i < 24; i++) {
      const ang = rng() * Math.PI * 2;
      const dist = 14 + rng() * 48;
      const rx = Math.cos(ang) * dist;
      const rz = Math.sin(ang) * dist;
      if (overlapsAnyCollider(rx, rz, 3.5, colliders)) continue;
      const ry = groundHeightAt(rx, rz);
      const sc = 0.9 + rng() * 1.1;
      addBox(colliders, `pac_rock_${i}`, rx, rz, 2.2 * sc, 2.0 * sc, ry, 1.7 * sc, "rock", sc > 1.25);
      rocks.push({ x: rx, z: rz, y: ry, scale: sc, rotY: rng() * Math.PI * 2 });
    }

    for (let i = 0; i < 12; i++) {
      const ang = (i / 12) * Math.PI * 2 + 0.2;
      const dist = i < 4 ? 4.2 : 20 + rng() * 26;
      const cx = Math.cos(ang) * dist;
      const cz = Math.sin(ang) * dist;
      if (overlapsAnyCollider(cx, cz, 2.2, colliders)) continue;
      const cy = groundHeightAt(cx, cz);
      const sc = 1.05 + rng() * 0.35;
      addBox(colliders, `pac_crate_${i}`, cx, cz, 1.6 * sc, 1.6 * sc, cy, 1.45 * sc, "crate", false);
      crates.push({ x: cx, z: cz, y: cy, scale: sc, rotY: rng() * Math.PI });
    }
  } else if (mapId === "raptor_isle") {
    // Central Rainforest Village (5 timber huts + plaza totem pillars)
    const villageHuts: Array<[number, number]> = [
      [-11.5, -11.5],
      [11.5, -11.5],
      [-12.0, 10.5],
      [12.0, 10.5],
      [0, -16.5],
    ];
    villageHuts.forEach(([hx, hz], i) => {
      const hy = groundHeightAt(hx, hz);
      if (Math.abs(hx) < 3) {
        addBox(colliders, `rap_hut_${i}_b`, hx, hz - 3.0, 6.2, 0.72, hy, 3.3, "hut");
        addBox(colliders, `rap_hut_${i}_s1`, hx - 2.9, hz, 0.72, 5.8, hy, 3.3, "hut");
        addBox(colliders, `rap_hut_${i}_s2`, hx + 2.9, hz, 0.72, 5.8, hy, 3.3, "hut");
      } else {
        addBox(colliders, `rap_hut_${i}_b`, hx + (hx < 0 ? -3.0 : 3.0), hz, 0.72, 6.2, hy, 3.3, "hut");
        addBox(colliders, `rap_hut_${i}_s1`, hx, hz - 2.9, 5.8, 0.72, hy, 3.3, "hut");
        addBox(colliders, `rap_hut_${i}_s2`, hx, hz + 2.9, 5.8, 0.72, hy, 3.3, "hut");
      }
    });

    // Central Village Square Totem Pillars
    const plazaPillars: Array<[number, number]> = [
      [-4.2, -4.2],
      [4.2, -4.2],
      [-4.2, 4.2],
      [4.2, 4.2],
    ];
    plazaPillars.forEach(([px, pz], i) => {
      const py = groundHeightAt(px, pz);
      addBox(colliders, `rap_pil_${i}`, px, pz, 1.45, 1.45, py, 4.6, "pillar");
      pillars.push({ x: px, z: pz, y: py, scale: 0.95, rotY: 0 });
    });

    // 8 Giant Bouncy Lily Pads floating around the Rainforest Lagoon Ring (r = 26.5)
    for (let i = 0; i < 8; i++) {
      const ang = (i / 8) * Math.PI * 2 + 0.18;
      const lx = Number((Math.cos(ang) * 26.5).toFixed(2));
      const lz = Number((Math.sin(ang) * 26.5).toFixed(2));
      bouncePads.push({
        id: `rap_lily_${i}`,
        x: lx,
        y: -0.02,
        z: lz,
        radius: 2.05,
        power: 16.4,
        kind: "lily_pad",
      });
    }

    // Dense Rainforest Jungle Canopy Trees
    for (let i = 0; i < 50; i++) {
      const ang = (i / 50) * Math.PI * 2 + rng() * 0.14;
      const dist = 33 + rng() * 34;
      const tx = Math.cos(ang) * dist;
      const tz = Math.sin(ang) * dist;
      if (overlapsAnyCollider(tx, tz, 3.1, colliders)) continue;
      const ty = groundHeightAt(tx, tz);
      const sc = 1.0 + rng() * 0.72;
      addBox(colliders, `rap_tree_${i}`, tx, tz, 1.0, 1.0, ty, 6.2, "pillar", false);
      trees.push({ x: tx, z: tz, y: ty, scale: sc, rotY: rng() * Math.PI * 2 });
    }

    // Mossy Rainforest Boulders
    for (let i = 0; i < 28; i++) {
      const ang = rng() * Math.PI * 2;
      const dist = i < 4 ? 7.5 : 34 + rng() * 32;
      const rx = Math.cos(ang) * dist;
      const rz = Math.sin(ang) * dist;
      if (overlapsAnyCollider(rx, rz, 3.2, colliders)) continue;
      const ry = groundHeightAt(rx, rz);
      const sc = 0.95 + rng() * 1.15;
      addBox(colliders, `rap_rock_${i}`, rx, rz, 2.2 * sc, 2.0 * sc, ry, 1.75 * sc, "rock", sc > 1.25);
      rocks.push({ x: rx, z: rz, y: ry, scale: sc, rotY: rng() * Math.PI * 2 });
    }

    // Village Supply Crates
    for (let i = 0; i < 16; i++) {
      const ang = (i / 16) * Math.PI * 2 + 0.12;
      const dist = i < 5 ? 3.5 + rng() * 4.5 : 33 + rng() * 28;
      const cx = Math.cos(ang) * dist;
      const cz = Math.sin(ang) * dist;
      if (overlapsAnyCollider(cx, cz, 2.2, colliders)) continue;
      const cy = groundHeightAt(cx, cz);
      const sc = 1.05 + rng() * 0.35;
      addBox(colliders, `rap_crate_${i}`, cx, cz, 1.6 * sc, 1.6 * sc, cy, 1.45 * sc, "crate", false);
      crates.push({ x: cx, z: cz, y: cy, scale: sc, rotY: rng() * Math.PI });
    }
  } else if (mapId === "snowy_village") {
    const plazaPillars: Array<[number, number]> = [
      [-3.4, -3.4],
      [3.4, -3.4],
      [-3.4, 3.4],
      [3.4, 3.4],
    ];
    plazaPillars.forEach(([px, pz], i) => {
      const py = groundHeightAt(px, pz);
      addBox(colliders, `snow_pil_${i}`, px, pz, 1.4, 1.4, py, 4.4, "pillar");
      pillars.push({ x: px, z: pz, y: py, scale: 0.9, rotY: 0 });
    });

    addBox(colliders, "snow_mid_w", -7.8, 0, 1.3, 5.4, groundHeightAt(-7.8, 0), 1.45, "wall", false);
    addBox(colliders, "snow_mid_e", 7.8, 0, 1.3, 5.4, groundHeightAt(7.8, 0), 1.45, "wall", false);
    addBox(colliders, "snow_mid_s", 0, 8.2, 5.4, 1.3, groundHeightAt(0, 8.2), 1.45, "wall", false);

    const cottages: Array<[number, number]> = [
      [-25, -22],
      [25, -20],
      [-27, 20],
      [24, 24],
      [0, -33],
    ];
    cottages.forEach(([hx, hz], i) => {
      const hy = groundHeightAt(hx, hz);
      if (Math.abs(hx) < 4) {
        addBox(colliders, `snow_hut_${i}_back`, hx, hz - 3.1, 6.4, 0.75, hy, 3.3, "hut");
        addBox(colliders, `snow_hut_${i}_s1`, hx - 3.0, hz, 0.75, 6.0, hy, 3.3, "hut");
        addBox(colliders, `snow_hut_${i}_s2`, hx + 3.0, hz, 0.75, 6.0, hy, 3.3, "hut");
      } else {
        addBox(colliders, `snow_hut_${i}_back`, hx + (hx < 0 ? -3 : 3), hz, 0.75, 6.4, hy, 3.3, "hut");
        addBox(colliders, `snow_hut_${i}_s1`, hx, hz - 3.0, 6.0, 0.75, hy, 3.3, "hut");
        addBox(colliders, `snow_hut_${i}_s2`, hx, hz + 3.0, 6.0, 0.75, hy, 3.3, "hut");
      }
    });

    for (let i = 0; i < 28; i++) {
      const ang = (i / 28) * Math.PI * 2 + rng() * 0.18;
      const dist = 14 + rng() * 34;
      const tx = Math.cos(ang) * dist;
      const tz = Math.sin(ang) * dist;
      if (overlapsAnyCollider(tx, tz, 3.1, colliders)) continue;
      const ty = groundHeightAt(tx, tz);
      const sc = 0.85 + rng() * 0.55;
      addBox(colliders, `snow_pine_${i}`, tx, tz, 0.9, 0.9, ty, 5.4, "pillar", false);
      trees.push({ x: tx, z: tz, y: ty, scale: sc, rotY: rng() * Math.PI * 2 });
    }

    for (let i = 0; i < 18; i++) {
      const ang = rng() * Math.PI * 2;
      const dist = 12 + rng() * 36;
      const rx = Math.cos(ang) * dist;
      const rz = Math.sin(ang) * dist;
      if (overlapsAnyCollider(rx, rz, 3.2, colliders)) continue;
      const ry = groundHeightAt(rx, rz);
      const sc = 0.9 + rng() * 1.05;
      addBox(colliders, `snow_rock_${i}`, rx, rz, 2.1 * sc, 2.1 * sc, ry, 1.65 * sc, "rock", sc > 1.25);
      rocks.push({ x: rx, z: rz, y: ry, scale: sc, rotY: rng() * Math.PI * 2 });
    }

    for (let i = 0; i < 12; i++) {
      const ang = (i / 12) * Math.PI * 2 + 0.25;
      const dist = i < 3 ? 5.2 : 13 + rng() * 28;
      const cx = Math.cos(ang) * dist;
      const cz = Math.sin(ang) * dist;
      if (overlapsAnyCollider(cx, cz, 2.1, colliders)) continue;
      const cy = groundHeightAt(cx, cz);
      const sc = 1.0 + rng() * 0.32;
      addBox(colliders, `snow_crate_${i}`, cx, cz, 1.6 * sc, 1.6 * sc, cy, 1.45 * sc, "crate", false);
      crates.push({ x: cx, z: cz, y: cy, scale: sc, rotY: rng() * Math.PI });
    }
  } else {
    // Sunset Isle: Lighthouse tower + ancient Mediterranean cliff ruins
    const lhX = 0;
    const lhZ = -18;
    const lhY = groundHeightAt(lhX, lhZ);
    addBox(colliders, "sun_lighthouse", lhX, lhZ, 4.4, 4.4, lhY, 12, "ruin");

    addBox(colliders, "sun_ruin_w", -11, 2, 1.5, 11, groundHeightAt(-11, 2), 3.4, "ruin");
    addBox(colliders, "sun_ruin_e", 11, 2, 1.5, 11, groundHeightAt(11, 2), 3.4, "ruin");
    addBox(colliders, "sun_ruin_s1", -5.5, 12, 6, 1.4, groundHeightAt(-5.5, 12), 2.8, "ruin");
    addBox(colliders, "sun_ruin_s2", 5.5, 12, 6, 1.4, groundHeightAt(5.5, 12), 2.8, "ruin");

    const colonnade = [
      [-6.5, -5],
      [6.5, -5],
      [-6.5, 5],
      [6.5, 5],
      [-22, -10],
      [-22, 10],
      [22, -10],
      [22, 10],
    ];
    colonnade.forEach(([px, pz], i) => {
      const py = groundHeightAt(px, pz);
      addBox(colliders, `sun_pil_${i}`, px, pz, 1.7, 1.7, py, 4.6, "pillar");
      pillars.push({ x: px, z: pz, y: py, scale: 1.05, rotY: 0 });
    });

    for (let i = 0; i < 26; i++) {
      const ang = (i / 26) * Math.PI * 2 + rng() * 0.2;
      const dist = 16 + rng() * 29;
      const tx = Math.cos(ang) * dist;
      const tz = Math.sin(ang) * dist;
      if (overlapsAnyCollider(tx, tz, 3.0, colliders)) continue;
      const ty = groundHeightAt(tx, tz);
      const sc = 0.85 + rng() * 0.5;
      addBox(colliders, `sun_tree_${i}`, tx, tz, 0.9, 0.9, ty, 5.2, "pillar", false);
      trees.push({ x: tx, z: tz, y: ty, scale: sc, rotY: rng() * Math.PI * 2 });
    }

    for (let i = 0; i < 18; i++) {
      const ang = rng() * Math.PI * 2;
      const dist = 13 + rng() * 34;
      const rx = Math.cos(ang) * dist;
      const rz = Math.sin(ang) * dist;
      if (overlapsAnyCollider(rx, rz, 3.2, colliders)) continue;
      const ry = groundHeightAt(rx, rz);
      const sc = 0.9 + rng() * 1.05;
      addBox(colliders, `sun_rock_${i}`, rx, rz, 2.1 * sc, 2.1 * sc, ry, 1.65 * sc, "rock", sc > 1.25);
      rocks.push({ x: rx, z: rz, y: ry, scale: sc, rotY: rng() * Math.PI * 2 });
    }

    for (let i = 0; i < 10; i++) {
      const ang = rng() * Math.PI * 2;
      const dist = 7 + rng() * 30;
      const cx = Math.cos(ang) * dist;
      const cz = Math.sin(ang) * dist;
      if (overlapsAnyCollider(cx, cz, 2.2, colliders)) continue;
      const cy = groundHeightAt(cx, cz);
      const sc = 1.0 + rng() * 0.3;
      addBox(colliders, `sun_crate_${i}`, cx, cz, 1.6 * sc, 1.6 * sc, cy, 1.45 * sc, "crate", false);
      crates.push({ x: cx, z: cz, y: cy, scale: sc, rotY: rng() * Math.PI });
    }
  }

  const supportHeightAt = (x: number, z: number, footY: number): number => {
    let h = groundHeightAt(x, z);
    for (const rp of ramps) {
      if (x >= rp.minX && x <= rp.maxX && z >= rp.minZ && z <= rp.maxZ) {
        const span = Math.max(0.01, rp.maxZ - rp.minZ);
        const t = rp.dirZ === -1 ? (rp.maxZ - z) / span : (z - rp.minZ) / span;
        const ry = rp.yLow + Math.max(0, Math.min(1, t)) * (rp.yHigh - rp.yLow);
        if (footY >= ry - 0.95) h = Math.max(h, ry);
      }
    }
    for (const dk of upperDecks) {
      if (x >= dk.minX && x <= dk.maxX && z >= dk.minZ && z <= dk.maxZ) {
        if (footY >= dk.topY - 0.9) h = Math.max(h, dk.topY);
      }
    }
    return h;
  };

  const isBlocLike = mapId === "bloc" || mapId === "hyper_bloc";

  // Generate up to maxPlayers perimeter-ish clear spawn points
  const spawnPoints: Array<{ x: number; z: number; y: number; yaw: number }> = [];
  const spawnRadius = isBlocLike ? 19.5 : def.arenaRadius * 0.72;
  const totalSlots = Math.max(16, def.maxPlayers + 2);
  for (let i = 0; i < totalSlots; i++) {
    const baseAng = (i / totalSlots) * Math.PI * 2;
    let sx = Math.cos(baseAng) * spawnRadius;
    let sz = Math.sin(baseAng) * (isBlocLike ? 14.5 : spawnRadius);
    for (let step = 0; step < 8; step++) {
      if (!overlapsAnyCollider(sx, sz, 1.4, colliders)) break;
      sx *= 0.9;
      sz *= 0.9;
    }
    const sy = groundHeightAt(sx, sz);
    const yaw = Math.atan2(-sx, -sz);
    spawnPoints.push({ x: sx, z: sz, y: sy, yaw });
  }

  // Generate Supply Chests (includes 2nd-story chests on Hyper Bloc)
  const chests: ChestSpawn[] = [];
  for (let i = 0; i < def.chestCount; i++) {
    if (mapId === "hyper_bloc" && i < 2) {
      const cx = i === 0 ? -20 : 20;
      const cz = i === 0 ? 12 : -12;
      chests.push({
        id: `chest_${i}`,
        x: cx,
        z: cz,
        y: 4.2,
        rotY: i === 0 ? 0.5 : -0.5,
        rarity: rollChestRarity(rng),
      });
      continue;
    }
    let cx = 0;
    let cz = 0;
    for (let attempt = 0; attempt < 24; attempt++) {
      const ang = (i / def.chestCount) * Math.PI * 2 + rng() * 0.5;
      const r = isBlocLike ? 4 + rng() * 17 : 5 + rng() * (def.arenaRadius * 0.68);
      cx = Math.cos(ang) * r;
      cz = Math.sin(ang) * (isBlocLike ? Math.min(15, r * 0.75) : r);
      if (!overlapsAnyCollider(cx, cz, 1.5, colliders)) break;
    }
    chests.push({
      id: `chest_${i}`,
      x: Number(cx.toFixed(2)),
      z: Number(cz.toFixed(2)),
      y: Number(groundHeightAt(cx, cz).toFixed(2)),
      rotY: Number((rng() * Math.PI * 2).toFixed(2)),
      rarity: rollChestRarity(rng),
    });
  }

  // Generate Ground + Balcony Loot (all 20 weapons across 5 rarities)
  const initialLoot: LootSpawn[] = [];
  for (let i = 0; i < def.lootCount; i++) {
    let lx = 0;
    let lz = 0;
    let ly = 0;
    if (mapId === "hyper_bloc" && i < 3) {
      const spots = [
        [-20, -6, 4.2],
        [20, 6, 4.2],
        [0, 0, 4.2],
      ];
      [lx, lz, ly] = spots[i];
    } else {
      for (let attempt = 0; attempt < 24; attempt++) {
        const ang = rng() * Math.PI * 2;
        const r = isBlocLike ? 2 + rng() * 19 : 3 + rng() * (def.arenaRadius * 0.76);
        lx = Math.cos(ang) * r;
        lz = Math.sin(ang) * (isBlocLike ? Math.min(16, r * 0.78) : r);
        if (!overlapsAnyCollider(lx, lz, 1.2, colliders)) break;
      }
      ly = Number(groundHeightAt(lx, lz).toFixed(2));
    }
    const kindRoll = rng();
    if (kindRoll < 0.64) {
      const rarity = rollRarity(rng);
      const weapon = pickWeaponForRarity(rarity, rng);
      initialLoot.push({
        id: `loot_${i}`,
        kind: "weapon",
        weaponId: weapon.id,
        rarity,
        x: Number(lx.toFixed(2)),
        z: Number(lz.toFixed(2)),
        y: ly,
      });
    } else if (kindRoll < 0.8) {
      initialLoot.push({
        id: `loot_${i}`,
        kind: "shield",
        x: Number(lx.toFixed(2)),
        z: Number(lz.toFixed(2)),
        y: ly,
      });
    } else if (kindRoll < 0.9) {
      initialLoot.push({
        id: `loot_${i}`,
        kind: "medkit",
        x: Number(lx.toFixed(2)),
        z: Number(lz.toFixed(2)),
        y: ly,
      });
    } else {
      initialLoot.push({
        id: `loot_${i}`,
        kind: "bandage",
        x: Number(lx.toFixed(2)),
        z: Number(lz.toFixed(2)),
        y: ly,
      });
    }
  }

  return {
    mapId,
    seed,
    arenaRadius: def.arenaRadius,
    stormStartRadius: def.stormStartRadius,
    colliders,
    upperDecks,
    ramps,
    bouncePads,
    spawnPoints,
    chests,
    initialLoot,
    trees,
    rocks,
    crates,
    pillars,
    groundHeightAt,
    supportHeightAt,
  };
}

export function resolveCircleCollision(
  layout: MapLayout,
  x: number,
  z: number,
  footY: number,
  radius: number,
): { x: number; z: number } {
  let px = x;
  let pz = z;

  for (const c of layout.colliders) {
    if (footY >= c.maxY - 0.15 || footY + 1.82 <= c.minY) continue;
    const closestX = Math.max(c.minX, Math.min(px, c.maxX));
    const closestZ = Math.max(c.minZ, Math.min(pz, c.maxZ));
    const dx = px - closestX;
    const dz = pz - closestZ;
    const distSq = dx * dx + dz * dz;
    if (distSq < radius * radius) {
      if (distSq > 1e-6) {
        const dist = Math.sqrt(distSq);
        const push = radius - dist;
        px += (dx / dist) * push;
        pz += (dz / dist) * push;
      } else {
        const dLeft = Math.abs(px - c.minX);
        const dRight = Math.abs(c.maxX - px);
        const dTop = Math.abs(pz - c.minZ);
        const dBot = Math.abs(c.maxZ - pz);
        const m = Math.min(dLeft, dRight, dTop, dBot);
        if (m === dLeft) px = c.minX - radius;
        else if (m === dRight) px = c.maxX + radius;
        else if (m === dTop) pz = c.minZ - radius;
        else pz = c.maxZ + radius;
      }
    }
  }

  if (layout.mapId === "bloc" || layout.mapId === "hyper_bloc") {
    px = Math.max(-24.8 + radius, Math.min(24.8 - radius, px));
    pz = Math.max(-17.8 + radius, Math.min(17.8 - radius, pz));
  } else {
    const r = Math.hypot(px, pz);
    const maxR = layout.arenaRadius - radius;
    if (r > maxR && r > 0) {
      px = (px / r) * maxR;
      pz = (pz / r) * maxR;
    }
  }

  return { x: px, z: pz };
}

/**
 * Fast slab test for ray-vs-colliders distance (returns nearest hit distance or null).
 */
export function raycastCollidersDistance(
  layout: MapLayout,
  ox: number,
  oy: number,
  oz: number,
  dx: number,
  dy: number,
  dz: number,
  maxDist: number,
  sightOnly = false,
): number | null {
  let best: number | null = null;
  const invX = dx !== 0 ? 1 / dx : 1e9;
  const invY = dy !== 0 ? 1 / dy : 1e9;
  const invZ = dz !== 0 ? 1 / dz : 1e9;

  const testBox = (minX: number, maxX: number, minY: number, maxY: number, minZ: number, maxZ: number) => {
    const t1 = (minX - ox) * invX;
    const t2 = (maxX - ox) * invX;
    const t3 = (minY - oy) * invY;
    const t4 = (maxY - oy) * invY;
    const t5 = (minZ - oz) * invZ;
    const t6 = (maxZ - oz) * invZ;

    const tmin = Math.max(Math.min(t1, t2), Math.min(t3, t4), Math.min(t5, t6));
    const tmax = Math.min(Math.max(t1, t2), Math.max(t3, t4), Math.max(t5, t6));
    if (tmax >= Math.max(0, tmin) && tmin <= maxDist) {
      const hitT = Math.max(0, tmin);
      if (best === null || hitT < best) best = hitT;
    }
  };

  for (const c of layout.colliders) {
    if (sightOnly && !c.blocksSight) continue;
    testBox(c.minX, c.maxX, c.minY, c.maxY, c.minZ, c.maxZ);
  }

  // Solid 2nd-story floor slabs always block bullets & line of sight vertically
  for (const d of layout.upperDecks) {
    testBox(d.minX, d.maxX, d.topY - d.thickness, d.topY, d.minZ, d.maxZ);
  }

  // Ramps block bullets & vertical shots through stepped wedge slabs
  for (const r of layout.ramps) {
    const steps = 6;
    const span = r.maxZ - r.minZ;
    for (let s = 0; s < steps; s++) {
      const z0 = r.minZ + (s / steps) * span;
      const z1 = r.minZ + ((s + 1) / steps) * span;
      const midFrac = (s + 0.5) / steps;
      const frac = r.dirZ === 1 ? midFrac : 1 - midFrac;
      const topY = r.yLow + frac * (r.yHigh - r.yLow);
      testBox(r.minX, r.maxX, Math.max(0, topY - 0.55), topY + 0.08, z0, z1);
    }
  }

  return best;
}

export function hasLineOfSight(
  layout: MapLayout,
  x1: number,
  y1: number,
  z1: number,
  x2: number,
  y2: number,
  z2: number,
): boolean {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const dz = z2 - z1;
  const dist = Math.hypot(dx, dy, dz);
  if (dist < 0.05) return true;
  const hit = raycastCollidersDistance(
    layout,
    x1,
    y1,
    z1,
    dx / dist,
    dy / dist,
    dz / dist,
    dist - 0.15,
    false,
  );
  return hit === null;
}
