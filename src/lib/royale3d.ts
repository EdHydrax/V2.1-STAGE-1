import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { MAPS, RARITIES, RarityId, WEAPONS, WeaponId } from "./royaleData";
import { LootSpawn, MapLayout } from "./royaleLayout";
import { PaintballSkinDef } from "./royaleSkins";

export interface WrapDescriptor {
  id?: string;
  name?: string;
  value?: string;
  alt?: string;
  pattern?: string;
}

export function detectSoftwareGl(): boolean {
  if (typeof document === "undefined") return false;
  try {
    const canvas = document.createElement("canvas");
    const gl = canvas.getContext("webgl2") || canvas.getContext("webgl");
    if (!gl) return true;
    const ext = gl.getExtension("WEBGL_debug_renderer_info");
    if (!ext) return false;
    const renderer = String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) || "");
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(renderer);
  } catch {
    return false;
  }
}

export function createWrapMaterial(
  wrap: WrapDescriptor | null | undefined,
  maxAnisotropy = 4,
): { material: THREE.MeshStandardMaterial; texture: THREE.CanvasTexture } {
  const primary = wrap?.value || "#475569";
  const secondary = wrap?.alt || "#0f172a";
  const pattern = wrap?.pattern || "solid";

  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext("2d")!;

  if (pattern === "rainbow") {
    const g = ctx.createLinearGradient(0, 0, 256, 256);
    g.addColorStop(0, "#ef4444");
    g.addColorStop(0.2, "#f59e0b");
    g.addColorStop(0.4, "#10b981");
    g.addColorStop(0.6, "#06b6d4");
    g.addColorStop(0.8, "#6366f1");
    g.addColorStop(1, "#ec4899");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 256, 256);
    ctx.strokeStyle = "rgba(255,255,255,0.28)";
    ctx.lineWidth = 4;
    for (let i = -256; i < 512; i += 24) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i + 256, 256);
      ctx.stroke();
    }
  } else if (pattern === "chrome") {
    const g = ctx.createLinearGradient(0, 0, 256, 256);
    g.addColorStop(0, secondary);
    g.addColorStop(0.35, primary);
    g.addColorStop(0.5, "#ffffff");
    g.addColorStop(0.7, primary);
    g.addColorStop(1, secondary);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 256, 256);
    ctx.strokeStyle = "rgba(255,255,255,0.25)";
    ctx.lineWidth = 3;
    for (let y = 16; y < 256; y += 32) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(256, y);
      ctx.stroke();
    }
  } else if (pattern === "stripes") {
    ctx.fillStyle = primary;
    ctx.fillRect(0, 0, 256, 256);
    ctx.fillStyle = secondary;
    for (let i = -256; i < 512; i += 32) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i + 16, 0);
      ctx.lineTo(i + 272, 256);
      ctx.lineTo(i + 256, 256);
      ctx.closePath();
      ctx.fill();
    }
  } else if (pattern === "checker") {
    for (let y = 0; y < 256; y += 32) {
      for (let x = 0; x < 256; x += 32) {
        ctx.fillStyle = ((x + y) / 32) % 2 === 0 ? primary : secondary;
        ctx.fillRect(x, y, 32, 32);
      }
    }
  } else if (pattern === "dots") {
    ctx.fillStyle = primary;
    ctx.fillRect(0, 0, 256, 256);
    ctx.fillStyle = secondary;
    for (let y = 16; y < 256; y += 32) {
      for (let x = 16; x < 256; x += 32) {
        ctx.beginPath();
        ctx.arc(x + ((y / 32) % 2 ? 12 : 0), y, 7, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  } else if (pattern === "stars") {
    const g = ctx.createLinearGradient(0, 0, 256, 256);
    g.addColorStop(0, primary);
    g.addColorStop(1, secondary);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 256, 256);
    ctx.fillStyle = "#ffffff";
    for (let i = 0; i < 42; i++) {
      const sx = ((i * 73) % 240) + 8;
      const sy = ((i * 137) % 240) + 8;
      const r = i % 3 === 0 ? 3.5 : 1.8;
      ctx.beginPath();
      ctx.arc(sx, sy, r, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    const g = ctx.createLinearGradient(0, 0, 256, 256);
    g.addColorStop(0, primary);
    g.addColorStop(1, secondary);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 256, 256);
    ctx.strokeStyle = "rgba(255,255,255,0.12)";
    ctx.lineWidth = 2;
    ctx.strokeRect(4, 4, 248, 248);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(1.5, 1.5);
  texture.anisotropy = Math.min(8, maxAnisotropy);

  const isMetallic = pattern === "chrome" || pattern === "rainbow" || wrap?.id === "wrap_gold";
  const material = new THREE.MeshStandardMaterial({
    map: texture,
    roughness: isMetallic ? 0.24 : 0.44,
    metalness: isMetallic ? 0.78 : 0.25,
  });

  return { material, texture };
}

export function buildWeaponViewmodel(
  weaponId: WeaponId,
  rarity: RarityId,
  wrapMat: THREE.MeshStandardMaterial,
  skin?: PaintballSkinDef | null,
): { group: THREE.Group; muzzleFlash: THREE.Mesh; dispose: () => void } {
  const group = new THREE.Group();
  const geometries: THREE.BufferGeometry[] = [];
  const localMaterials: THREE.Material[] = [];

  const rarityColor = RARITIES[rarity].hex;
  const paintColor = WEAPONS[weaponId].tracerColor;
  const darkMetal = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.35, metalness: 0.72 });
  const gunSteel = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.28, metalness: 0.82 });
  const rarityTrim = new THREE.MeshStandardMaterial({
    color: rarityColor,
    emissive: rarityColor,
    emissiveIntensity: 0.55,
    roughness: 0.3,
    metalness: 0.4,
  });
  const opticGlass = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0ea5e9,
    emissiveIntensity: 0.35,
    roughness: 0.1,
    metalness: 0.85,
    transparent: true,
    opacity: 0.22,
  });
  const hopperShellMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    roughness: 0.22,
    metalness: 0.35,
    transparent: true,
    opacity: 0.84,
  });
  const paintBallMat = new THREE.MeshStandardMaterial({
    color: paintColor,
    emissive: paintColor,
    emissiveIntensity: 0.45,
    roughness: 0.2,
    metalness: 0.15,
  });
  const airTankMat = new THREE.MeshStandardMaterial({
    color: 0x475569,
    roughness: 0.28,
    metalness: 0.85,
  });
  localMaterials.push(darkMetal, gunSteel, rarityTrim, opticGlass, hopperShellMat, paintBallMat, airTankMat);

  const addBox = (
    w: number,
    h: number,
    d: number,
    x: number,
    y: number,
    z: number,
    mat: THREE.Material,
    rx = 0,
  ) => {
    const geo = new THREE.BoxGeometry(w, h, d);
    geometries.push(geo);
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    if (rx) m.rotation.x = rx;
    group.add(m);
    return m;
  };

  const addCyl = (
    rt: number,
    rb: number,
    len: number,
    x: number,
    y: number,
    z: number,
    mat: THREE.Material,
    rotX = Math.PI / 2,
  ) => {
    const geo = new THREE.CylinderGeometry(rt, rb, len, 10);
    geometries.push(geo);
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.rotation.x = rotX;
    group.add(m);
    return m;
  };

  let muzzleZ = -0.58;
  let muzzleY = 0.03;

  if (weaponId === "scar" || weaponId === "burst" || weaponId === "tactial") {
    // Assault rifles (6–8 composite parts)
    addBox(0.075, 0.095, 0.36, 0, 0, -0.1, wrapMat); // receiver
    addBox(0.068, 0.068, 0.24, 0, 0.01, -0.36, wrapMat); // handguard
    addCyl(0.016, 0.016, 0.34, 0, 0.025, -0.52, gunSteel); // barrel
    addBox(0.05, 0.14, 0.07, 0, -0.1, -0.14, darkMetal, 0.18); // curved mag
    addBox(0.048, 0.11, 0.052, 0, -0.09, 0.04, darkMetal, 0.26); // grip
    addBox(0.065, 0.08, 0.22, 0, -0.01, 0.18, wrapMat); // stock
    addBox(0.078, 0.018, 0.26, 0, 0.056, -0.12, rarityTrim); // top rail trim
    if (weaponId === "tactial") {
      // Open U-frame reflex optic so center sightline is crystal clear
      addBox(0.048, 0.01, 0.08, 0, 0.068, -0.08, darkMetal);
      addBox(0.007, 0.036, 0.065, -0.021, 0.088, -0.08, darkMetal);
      addBox(0.007, 0.036, 0.065, 0.021, 0.088, -0.08, darkMetal);
      addBox(0.034, 0.03, 0.006, 0, 0.088, -0.095, opticGlass);
    } else if (weaponId === "burst") {
      // Open rear peep & front sight post instead of solid block
      addBox(0.009, 0.024, 0.014, 0, 0.076, -0.44, gunSteel);
      addBox(0.01, 0.024, 0.02, -0.016, 0.075, 0.01, darkMetal);
      addBox(0.01, 0.024, 0.02, 0.016, 0.075, 0.01, darkMetal);
    } else {
      // SCAR low-profile flip-up sights
      addBox(0.008, 0.024, 0.014, 0, 0.076, -0.44, gunSteel);
      addBox(0.01, 0.022, 0.018, -0.015, 0.074, 0.02, darkMetal);
      addBox(0.01, 0.022, 0.018, 0.015, 0.074, 0.02, darkMetal);
    }
    muzzleZ = -0.7;
    muzzleY = 0.025;
  } else if (weaponId === "olympia" || weaponId === "switchback") {
    if (weaponId === "olympia") {
      // Double-barrel Olympia shotgun
      addBox(0.08, 0.075, 0.22, 0, -0.01, 0.02, wrapMat); // action frame
      addBox(0.065, 0.09, 0.24, 0, -0.045, 0.22, wrapMat, -0.2); // stock
      addBox(0.072, 0.055, 0.28, 0, -0.015, -0.24, wrapMat); // forend
      addCyl(0.022, 0.022, 0.56, -0.021, 0.035, -0.34, gunSteel); // left barrel
      addCyl(0.022, 0.022, 0.56, 0.021, 0.035, -0.34, gunSteel); // right barrel
      addBox(0.082, 0.016, 0.18, 0, 0.035, 0.02, rarityTrim);
      addBox(0.009, 0.014, 0.014, 0, 0.062, -0.6, rarityTrim); // bead sight
      muzzleZ = -0.64;
      muzzleY = 0.035;
    } else {
      // Switchback tactical pump shotgun
      addBox(0.078, 0.09, 0.34, 0, 0.0, -0.06, wrapMat);
      addBox(0.062, 0.085, 0.23, 0, -0.035, 0.21, darkMetal, -0.14);
      addCyl(0.024, 0.024, 0.58, 0, 0.038, -0.42, gunSteel); // upper heavy barrel
      addCyl(0.018, 0.018, 0.48, 0, 0.002, -0.37, darkMetal); // under-barrel mag tube
      addBox(0.084, 0.06, 0.2, 0, -0.006, -0.32, wrapMat); // ribbed pump grip
      addBox(0.08, 0.016, 0.26, 0, 0.054, -0.12, rarityTrim);
      addBox(0.009, 0.016, 0.014, 0, 0.068, -0.68, rarityTrim);
      muzzleZ = -0.72;
      muzzleY = 0.038;
    }
  } else if (
    weaponId === "multiblaster" ||
    weaponId === "oblitterator" ||
    weaponId === "dragonfire" ||
    weaponId === "zexer" ||
    weaponId === "surge_smg"
  ) {
    // SMGs
    addBox(0.074, 0.088, 0.28, 0, 0.005, -0.08, wrapMat); // body
    addBox(0.048, 0.1, 0.05, 0, -0.08, 0.02, darkMetal, 0.22); // grip
    addBox(0.078, 0.018, 0.22, 0, 0.054, -0.08, rarityTrim); // rarity rib
    // Open micro reflex housing so enemy remains unobstructed in ADS
    addBox(0.044, 0.008, 0.05, 0, 0.066, -0.06, darkMetal);
    addBox(0.006, 0.028, 0.042, -0.019, 0.08, -0.06, darkMetal);
    addBox(0.006, 0.028, 0.042, 0.019, 0.08, -0.06, darkMetal);
    addBox(0.03, 0.022, 0.006, 0, 0.08, -0.074, opticGlass); // transparent reflex lens
    if (weaponId === "multiblaster") {
      addCyl(0.016, 0.016, 0.26, -0.022, 0.018, -0.31, gunSteel);
      addCyl(0.016, 0.016, 0.26, 0.022, 0.018, -0.31, gunSteel);
      addCyl(0.055, 0.055, 0.08, 0, -0.06, -0.14, darkMetal, Math.PI / 2); // twin drum
      muzzleZ = -0.45;
    } else if (weaponId === "oblitterator") {
      addCyl(0.028, 0.028, 0.28, 0, 0.02, -0.32, darkMetal); // suppressed shroud
      addCyl(0.052, 0.052, 0.09, 0, -0.07, -0.12, wrapMat, 0); // drum mag
      muzzleZ = -0.48;
    } else if (weaponId === "zexer") {
      // Mid-range stabilized tactical SMG with folding wire stock & long shrouded barrel
      addBox(0.056, 0.065, 0.22, 0, 0.012, -0.29, wrapMat);
      addCyl(0.017, 0.017, 0.26, 0, 0.022, -0.46, gunSteel);
      addBox(0.038, 0.14, 0.05, 0, -0.1, -0.13, darkMetal, 0.16);
      addBox(0.044, 0.05, 0.18, 0, 0.005, 0.14, gunSteel);
      muzzleZ = -0.6;
    } else if (weaponId === "surge_smg") {
      // Specialised arc-stun SMG with glowing cyan capacitor coils
      const arcGlow = new THREE.MeshStandardMaterial({
        color: 0x06b6d4,
        emissive: 0x22d3ee,
        emissiveIntensity: 1.15,
        roughness: 0.2,
      });
      localMaterials.push(arcGlow);
      addBox(0.072, 0.076, 0.26, 0, 0.015, -0.3, darkMetal);
      addCyl(0.027, 0.027, 0.028, 0, 0.02, -0.26, arcGlow);
      addCyl(0.027, 0.027, 0.028, 0, 0.02, -0.33, arcGlow);
      addCyl(0.027, 0.027, 0.028, 0, 0.02, -0.4, arcGlow);
      addCyl(0.018, 0.018, 0.18, 0, 0.02, -0.46, gunSteel);
      addBox(0.044, 0.14, 0.056, 0, -0.1, -0.11, arcGlow, 0.12);
      muzzleZ = -0.56;
    } else {
      // Dragonfire
      addBox(0.066, 0.068, 0.22, 0, 0.015, -0.28, gunSteel); // vented shroud
      addBox(0.04, 0.15, 0.055, 0, -0.1, -0.12, darkMetal, 0.12); // stick mag
      addCyl(0.024, 0.024, 0.05, 0, 0.018, -0.41, rarityTrim); // glowing dragon ring
      muzzleZ = -0.44;
    }
    muzzleY = 0.02;
  } else if (
    weaponId === "karra" ||
    weaponId === "pathfinder" ||
    weaponId === "pathfinder_x" ||
    weaponId === "tremminton_t50"
  ) {
    // Snipers & Hunting Rifle
    addBox(0.07, 0.086, 0.42, 0, 0, -0.08, wrapMat);
    addBox(0.062, 0.085, 0.25, 0, -0.025, 0.22, wrapMat); // sniper stock
    addCyl(0.017, 0.02, 0.64, 0, 0.028, -0.49, gunSteel); // long sniper barrel
    addBox(0.045, 0.11, 0.05, 0, -0.085, 0.05, darkMetal, 0.22);
    addBox(0.048, 0.095, 0.085, 0, -0.07, -0.12, darkMetal); // box mag
    // Scope
    addCyl(0.026, 0.026, 0.24, 0, 0.082, -0.12, darkMetal);
    addCyl(0.032, 0.028, 0.06, 0, 0.082, -0.24, rarityTrim);
    addCyl(0.027, 0.027, 0.02, 0, 0.082, -0.27, opticGlass);
    if (weaponId === "karra") {
      // Bolt knob
      addBox(0.05, 0.016, 0.016, 0.045, 0.025, 0.0, gunSteel);
    } else if (weaponId === "tremminton_t50") {
      // Hunting rifle timber forend & fluted muzzle
      const timberMat = new THREE.MeshStandardMaterial({ color: 0x7c2d12, roughness: 0.72, metalness: 0.08 });
      localMaterials.push(timberMat);
      addBox(0.076, 0.062, 0.36, 0, -0.015, -0.16, timberMat);
      addCyl(0.023, 0.021, 0.08, 0, 0.028, -0.79, rarityTrim);
    } else if (weaponId === "pathfinder_x") {
      // Pathfinder X twin hyper-rail barrels & glowing emerald core
      addCyl(0.012, 0.012, 0.6, 0, 0.054, -0.48, rarityTrim);
      addBox(0.076, 0.048, 0.12, 0, 0.028, -0.77, darkMetal);
    } else {
      // Pathfinder cheek rest & muzzle brake
      addBox(0.07, 0.04, 0.08, 0, 0.028, -0.78, darkMetal);
    }
    muzzleZ = -0.82;
    muzzleY = 0.028;
  } else if (weaponId === "ray_gun") {
    // Classic retro-atomic Emerald Plasma Ray Gun
    const rayRed = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.26, metalness: 0.58 });
    const rayChrome = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.18, metalness: 0.88 });
    const rayGlow = new THREE.MeshStandardMaterial({
      color: 0x22c55e,
      emissive: 0x4ade80,
      emissiveIntensity: 1.35,
      roughness: 0.15,
    });
    localMaterials.push(rayRed, rayChrome, rayGlow);
    addBox(0.052, 0.115, 0.062, 0, -0.075, 0.045, darkMetal, 0.24); // grip
    addBox(0.078, 0.078, 0.26, 0, 0.022, -0.07, rayRed); // main bulbous crimson housing
    addCyl(0.036, 0.048, 0.18, 0, 0.026, -0.27, rayRed); // tapered front cone
    addCyl(0.044, 0.044, 0.022, 0, 0.026, -0.22, rayChrome); // chrome rib 1
    addCyl(0.038, 0.038, 0.02, 0, 0.026, -0.29, rayChrome); // chrome rib 2
    addCyl(0.052, 0.022, 0.05, 0, 0.026, -0.37, rayGlow); // glowing parabolic plasma emitter dish
    addBox(0.042, 0.035, 0.08, 0, 0.068, 0.01, rayGlow); // glowing rear battery gauge
    addCyl(0.018, 0.018, 0.024, 0, 0.082, -0.19, rayChrome); // circular front iron ring
    muzzleZ = -0.41;
    muzzleY = 0.026;
  } else if (weaponId === "dual_pistols") {
    // Akimbo Dual Pistols (side-by-side twin markers)
    for (const sideX of [-0.115, 0.115]) {
      addBox(0.044, 0.1, 0.052, sideX, -0.065, 0.04, darkMetal, 0.24);
      addBox(0.044, 0.052, 0.23, sideX, 0.022, -0.07, wrapMat);
      addBox(0.046, 0.012, 0.16, sideX, 0.052, -0.07, rarityTrim);
      addCyl(0.014, 0.014, 0.04, sideX, 0.026, -0.19, gunSteel);
    }
    muzzleZ = -0.22;
    muzzleY = 0.026;
  } else {
    // Pistols: heavy_pistol, revolver, huntsmans_revolver, cougar
    addBox(0.052, 0.11, 0.06, 0, -0.07, 0.04, darkMetal, 0.24); // grip
    if (weaponId === "revolver" || weaponId === "huntsmans_revolver") {
      const isHuntsman = weaponId === "huntsmans_revolver";
      addBox(0.046, 0.065, 0.14, 0, 0.01, -0.04, wrapMat);
      addCyl(0.032, 0.032, 0.085, 0, 0.028, -0.06, gunSteel); // cylinder
      addCyl(0.015, 0.017, isHuntsman ? 0.36 : 0.24, 0, 0.038, isHuntsman ? -0.28 : -0.22, wrapMat); // barrel
      addBox(0.048, 0.016, isHuntsman ? 0.28 : 0.16, 0, 0.056, isHuntsman ? -0.22 : -0.16, rarityTrim);
      if (isHuntsman) {
        // Long-distance pistol scope
        addCyl(0.02, 0.02, 0.18, 0, 0.084, -0.12, darkMetal);
        addCyl(0.024, 0.021, 0.04, 0, 0.084, -0.22, rarityTrim);
        addCyl(0.019, 0.019, 0.016, 0, 0.084, -0.24, opticGlass);
        muzzleZ = -0.48;
      } else {
        addBox(0.008, 0.016, 0.012, 0, 0.07, -0.31, gunSteel); // front sight
        muzzleZ = -0.36;
      }
      muzzleY = 0.038;
    } else if (weaponId === "heavy_pistol") {
      addBox(0.064, 0.072, 0.31, 0, 0.025, -0.09, wrapMat); // thick Deagle slide
      addBox(0.056, 0.028, 0.24, 0, -0.012, -0.11, gunSteel); // underlug
      addBox(0.066, 0.015, 0.2, 0, 0.064, -0.09, rarityTrim);
      addBox(0.01, 0.016, 0.012, 0, 0.078, -0.22, gunSteel); // front blade
      muzzleZ = -0.27;
      muzzleY = 0.032;
    } else {
      // Cougar Pistol
      addBox(0.048, 0.056, 0.24, 0, 0.022, -0.07, wrapMat);
      addBox(0.042, 0.024, 0.18, 0, -0.008, -0.07, darkMetal);
      addBox(0.05, 0.012, 0.16, 0, 0.054, -0.07, rarityTrim);
      addBox(0.008, 0.014, 0.01, 0, 0.066, -0.17, gunSteel); // front blade
      muzzleZ = -0.21;
      muzzleY = 0.026;
    }
  }

  // Paintball marker attachments (offset feedneck + hopper pod + HPA air tank + colored muzzle tip)
  // Offset slightly right (+X) so center iron sights/optics stay clear when ADSing!
  const isPistol =
    weaponId === "heavy_pistol" ||
    weaponId === "revolver" ||
    weaponId === "huntsmans_revolver" ||
    weaponId === "dual_pistols" ||
    weaponId === "cougar" ||
    weaponId === "ray_gun";
  const skipHopper = weaponId === "ray_gun" || weaponId === "dual_pistols";
  const hopperX = isPistol ? 0.042 : 0.062;
  const hopperY = isPistol ? 0.072 : 0.092;
  const hopperZ = isPistol ? -0.05 : -0.11;
  const hopperScale = isPistol
    ? 0.65
    : weaponId === "karra" ||
        weaponId === "pathfinder" ||
        weaponId === "pathfinder_x" ||
        weaponId === "tremminton_t50"
      ? 0.78
      : 1.0;

  if (!skipHopper) {
    // Angled feedneck
    addCyl(0.014 * hopperScale, 0.016 * hopperScale, 0.055, hopperX * 0.55, hopperY - 0.03, hopperZ, gunSteel, 0.35);
    // Hopper body (capsule-like loader pod)
    const hopGeo = new THREE.SphereGeometry(0.056 * hopperScale, 10, 8);
    hopGeo.scale(0.85, 0.82, 1.55);
    geometries.push(hopGeo);
    const hopMesh = new THREE.Mesh(hopGeo, hopperShellMat);
    hopMesh.position.set(hopperX, hopperY, hopperZ);
    group.add(hopMesh);

    // Visible paintball ammo core inside hopper
    const coreBallGeo = new THREE.SphereGeometry(0.036 * hopperScale, 8, 8);
    coreBallGeo.scale(0.82, 0.78, 1.35);
    geometries.push(coreBallGeo);
    const coreBallMesh = new THREE.Mesh(coreBallGeo, paintBallMat);
    coreBallMesh.position.set(hopperX, hopperY, hopperZ);
    group.add(coreBallMesh);
  }

  // Pressurized HPA air tank (rear stock bottle on rifles/SMGs, under-grip mini CO2 cartridge on pistols)
  if (!skipHopper) {
    if (isPistol) {
      addCyl(0.015, 0.015, 0.11, 0, -0.095, -0.02, airTankMat, Math.PI / 2);
    } else {
      addCyl(0.034, 0.034, 0.16, 0, -0.068, 0.11, airTankMat, Math.PI / 2);
    }
  }

  // Paint-anodized barrel muzzle collar
  if (weaponId !== "dual_pistols") {
    addCyl(0.022, 0.022, 0.035, 0, muzzleY, muzzleZ + 0.02, paintBallMat);
  }

  // Subtle operator forearm/glove cuffs from player's custom skin (kept well below sightline)
  if (skin) {
    const sleeveMat = new THREE.MeshStandardMaterial({
      color: skin.suitColor,
      roughness: skin.pattern === "chrome" ? 0.25 : 0.52,
      metalness: skin.pattern === "chrome" ? 0.65 : 0.18,
    });
    const gloveArmorMat = new THREE.MeshStandardMaterial({
      color: skin.armorColor,
      roughness: 0.42,
      metalness: 0.4,
    });
    const cuffAccentMat = new THREE.MeshStandardMaterial({
      color: skin.visorColor,
      emissive: skin.visorColor,
      emissiveIntensity: skin.pattern === "neon" ? 0.65 : 0.25,
      roughness: 0.25,
    });
    localMaterials.push(sleeveMat, gloveArmorMat, cuffAccentMat);
    // Rear trigger-hand glove + forearm
    addBox(0.056, 0.052, 0.14, 0.015, -0.095, 0.075, sleeveMat, 0.22);
    addBox(0.058, 0.048, 0.055, 0.0, -0.088, 0.02, gloveArmorMat, 0.24);
    addBox(0.06, 0.012, 0.02, 0.015, -0.074, 0.06, cuffAccentMat, 0.22);
    // Support-hand cuff (rifles/SMGs/snipers)
    if (!isPistol) {
      addBox(0.052, 0.044, 0.11, -0.036, -0.078, -0.18, sleeveMat, 0.1);
      addBox(0.054, 0.04, 0.05, -0.015, -0.062, -0.21, gloveArmorMat, 0.08);
    }
  }

  // Paintball burst muzzle flash (matches gun's paintball color)
  const flashGeo = new THREE.OctahedronGeometry(0.058, 0);
  const flashMat = new THREE.MeshBasicMaterial({
    color: paintColor,
    transparent: true,
    opacity: 0.94,
  });
  geometries.push(flashGeo);
  localMaterials.push(flashMat);
  const muzzleFlash = new THREE.Mesh(flashGeo, flashMat);
  muzzleFlash.position.set(0, muzzleY, muzzleZ);
  muzzleFlash.visible = false;
  group.add(muzzleFlash);

  return {
    group,
    muzzleFlash,
    dispose: () => {
      geometries.forEach((g) => g.dispose());
      localMaterials.forEach((m) => m.dispose());
    },
  };
}

export interface CharacterModelHandle {
  group: THREE.Group;
  bodyMesh: THREE.Mesh;
  headMesh: THREE.Mesh;
  leftLeg: THREE.Mesh;
  rightLeg: THREE.Mesh;
  gunGroup: THREE.Group;
  setWalkPhase: (phase: number, speedFactor: number) => void;
  setAlive: (alive: boolean) => void;
  dispose: () => void;
}

function createSkinSuitTexture(skin: PaintballSkinDef): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = skin.suitColor;
  ctx.fillRect(0, 0, 128, 128);

  if (skin.pattern === "stripes") {
    ctx.fillStyle = skin.armorColor;
    for (let i = -128; i < 256; i += 24) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i + 10, 0);
      ctx.lineTo(i + 138, 128);
      ctx.lineTo(i + 128, 128);
      ctx.closePath();
      ctx.fill();
    }
  } else if (skin.pattern === "camo") {
    ctx.fillStyle = skin.armorColor;
    for (let y = 8; y < 128; y += 28) {
      for (let x = 8; x < 128; x += 28) {
        ctx.beginPath();
        ctx.ellipse(x + ((y / 28) % 2 ? 10 : 0), y, 10, 6, 0.4, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.fillStyle = skin.visorColor;
    ctx.globalAlpha = 0.28;
    for (let i = 16; i < 128; i += 36) {
      ctx.fillRect(i, (i * 2) % 108, 12, 8);
    }
    ctx.globalAlpha = 1;
  } else if (skin.pattern === "chrome") {
    const g = ctx.createLinearGradient(0, 0, 128, 128);
    g.addColorStop(0, skin.armorColor);
    g.addColorStop(0.45, skin.suitColor);
    g.addColorStop(0.55, "#ffffff");
    g.addColorStop(1, skin.armorColor);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
  } else if (skin.pattern === "neon") {
    ctx.strokeStyle = skin.visorColor;
    ctx.lineWidth = 4;
    ctx.strokeRect(10, 10, 108, 108);
    ctx.beginPath();
    ctx.moveTo(0, 64);
    ctx.lineTo(128, 64);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

export function buildCharacterModel(
  bodyHex: number,
  isTeammate: boolean,
  wrapMat?: THREE.MeshStandardMaterial,
  skin?: PaintballSkinDef | null,
): CharacterModelHandle {
  const group = new THREE.Group();
  const geos: THREE.BufferGeometry[] = [];
  const mats: THREE.Material[] = [];
  const textures: THREE.Texture[] = [];

  const suitTex = skin && skin.pattern !== "solid" ? createSkinSuitTexture(skin) : null;
  if (suitTex) textures.push(suitTex);

  const suitMat = new THREE.MeshStandardMaterial({
    color: suitTex ? 0xffffff : skin ? skin.suitColor : bodyHex,
    map: suitTex || undefined,
    roughness: skin?.pattern === "chrome" ? 0.24 : 0.5,
    metalness: skin?.pattern === "chrome" ? 0.72 : 0.18,
  });
  const armorMat = new THREE.MeshStandardMaterial({
    color: skin ? skin.armorColor : isTeammate ? 0x14b8a6 : 0x1e293b,
    roughness: 0.38,
    metalness: 0.48,
  });
  const skinMat = new THREE.MeshStandardMaterial({
    color: 0xe2b89b,
    roughness: 0.62,
    metalness: 0.05,
  });
  const visorColor = skin ? skin.visorColor : isTeammate ? 0x22d3ee : 0xf97316;
  const visorMat = new THREE.MeshStandardMaterial({
    color: visorColor,
    emissive: visorColor,
    emissiveIntensity: skin?.pattern === "neon" ? 0.85 : 0.6,
    roughness: 0.18,
    metalness: 0.72,
  });
  const tankMat = new THREE.MeshStandardMaterial({
    color: 0x64748b,
    roughness: 0.28,
    metalness: 0.82,
  });
  const gunMat = wrapMat || armorMat;
  mats.push(suitMat, armorMat, skinMat, visorMat, tankMat);

  // Legs (bottom-center grounded at y = 0)
  const legGeo = new THREE.BoxGeometry(0.24, 0.78, 0.26);
  geos.push(legGeo);
  const leftLeg = new THREE.Mesh(legGeo, armorMat);
  leftLeg.position.set(-0.16, 0.39, 0);
  leftLeg.castShadow = true;
  const rightLeg = new THREE.Mesh(legGeo, armorMat);
  rightLeg.position.set(0.16, 0.39, 0);
  rightLeg.castShadow = true;
  group.add(leftLeg, rightLeg);

  // Torso (clickable body hitbox)
  const torsoGeo = new THREE.BoxGeometry(0.64, 0.74, 0.36);
  geos.push(torsoGeo);
  const bodyMesh = new THREE.Mesh(torsoGeo, suitMat);
  bodyMesh.position.set(0, 1.15, 0);
  bodyMesh.castShadow = true;
  group.add(bodyMesh);

  // Chest rig plate + back HPA air bottle
  const rigGeo = new THREE.BoxGeometry(0.56, 0.46, 0.41);
  const backTankGeo = new THREE.CylinderGeometry(0.09, 0.09, 0.42, 8);
  geos.push(rigGeo, backTankGeo);
  const rig = new THREE.Mesh(rigGeo, armorMat);
  rig.position.set(0, 1.19, 0);
  const backTank = new THREE.Mesh(backTankGeo, tankMat);
  backTank.position.set(0, 1.18, 0.24);
  group.add(rig, backTank);

  // Arms
  const armGeo = new THREE.BoxGeometry(0.18, 0.56, 0.2);
  geos.push(armGeo);
  const leftArm = new THREE.Mesh(armGeo, suitMat);
  leftArm.position.set(-0.42, 1.16, -0.08);
  leftArm.rotation.x = 0.65;
  const rightArm = new THREE.Mesh(armGeo, suitMat);
  rightArm.position.set(0.42, 1.16, -0.12);
  rightArm.rotation.x = 1.05;
  group.add(leftArm, rightArm);

  // Head + paintball mask/visor (headshot hitbox)
  const headGeo = new THREE.BoxGeometry(0.42, 0.42, 0.42);
  geos.push(headGeo);
  const headMesh = new THREE.Mesh(headGeo, skinMat);
  headMesh.position.set(0, 1.75, 0);
  headMesh.castShadow = true;
  group.add(headMesh);

  const helmGeo = new THREE.BoxGeometry(0.46, 0.22, 0.46);
  geos.push(helmGeo);
  const helm = new THREE.Mesh(helmGeo, armorMat);
  helm.position.set(0, 1.88, 0);
  group.add(helm);

  const visorGeo = new THREE.BoxGeometry(0.38, 0.14, 0.08);
  geos.push(visorGeo);
  const visor = new THREE.Mesh(visorGeo, visorMat);
  visor.position.set(0, 1.76, -0.21);
  group.add(visor);

  // 3rd-person paintball marker carried in right hand (negative Z forward)
  const gunGroup = new THREE.Group();
  gunGroup.position.set(0.32, 1.24, -0.34);
  const gunBodyGeo = new THREE.BoxGeometry(0.1, 0.12, 0.48);
  const gunBarrelGeo = new THREE.BoxGeometry(0.05, 0.05, 0.28);
  const gunHopperGeo = new THREE.SphereGeometry(0.075, 8, 6);
  gunHopperGeo.scale(0.85, 0.85, 1.45);
  geos.push(gunBodyGeo, gunBarrelGeo, gunHopperGeo);
  const gunBody = new THREE.Mesh(gunBodyGeo, gunMat);
  const gunBarrel = new THREE.Mesh(gunBarrelGeo, armorMat);
  gunBarrel.position.set(0, 0.02, -0.34);
  const gunHopper = new THREE.Mesh(gunHopperGeo, visorMat);
  gunHopper.position.set(0.05, 0.11, -0.06);
  gunGroup.add(gunBody, gunBarrel, gunHopper);
  group.add(gunGroup);

  if (isTeammate) {
    const markerGeo = new THREE.OctahedronGeometry(0.16, 0);
    const markerMat = new THREE.MeshBasicMaterial({ color: 0x22d3ee });
    geos.push(markerGeo);
    mats.push(markerMat);
    const marker = new THREE.Mesh(markerGeo, markerMat);
    marker.position.set(0, 2.35, 0);
    group.add(marker);
  }

  return {
    group,
    bodyMesh,
    headMesh,
    leftLeg,
    rightLeg,
    gunGroup,
    setWalkPhase: (phase: number, speedFactor: number) => {
      const amp = Math.min(0.65, speedFactor * 0.55);
      leftLeg.rotation.x = Math.sin(phase) * amp;
      rightLeg.rotation.x = -Math.sin(phase) * amp;
    },
    setAlive: (alive: boolean) => {
      group.visible = alive;
    },
    dispose: () => {
      geos.forEach((g) => g.dispose());
      mats.forEach((m) => m.dispose());
      textures.forEach((t) => t.dispose());
    },
  };
}

export interface ChestVisual {
  id: string;
  x: number;
  z: number;
  y: number;
  rarity: RarityId;
  group: THREE.Group;
  lid: THREE.Group;
  glowRing: THREE.Mesh;
  opened: boolean;
}

export interface LootVisual {
  id: string;
  spawn: LootSpawn;
  group: THREE.Group;
  itemGroup: THREE.Group;
  ring: THREE.Mesh;
  beam: THREE.Mesh;
  label: THREE.Sprite;
  baseBeamOpacity: number;
  spawnedAt: number;
  originX: number;
  originY: number;
  originZ: number;
  dispose: () => void;
}

export interface ArenaSceneHandle {
  stormMesh: THREE.Mesh;
  chestVisuals: Map<string, ChestVisual>;
  createLootVisual: (spawn: LootSpawn, origin?: { x: number; y: number; z: number }) => LootVisual;
  removeLootVisual: (loot: LootVisual) => void;
  update: (timeSec: number, stormRadius: number) => void;
  dispose: () => void;
}

function makeSkyDomeTexture(mapId: MapLayout["mapId"]): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 16;
  canvas.height = 256;
  const ctx = canvas.getContext("2d")!;
  const grad = ctx.createLinearGradient(0, 0, 0, 256);

  if (mapId === "bloc") {
    grad.addColorStop(0.0, "#090d16");
    grad.addColorStop(0.38, "#131c2e");
    grad.addColorStop(0.56, "#243247");
    grad.addColorStop(1.0, "#0f172a");
  } else if (mapId === "hyper_bloc") {
    grad.addColorStop(0.0, "#04010f");
    grad.addColorStop(0.32, "#1e0845");
    grad.addColorStop(0.54, "#4c1d95");
    grad.addColorStop(0.7, "#0f172a");
    grad.addColorStop(1.0, "#050214");
  } else if (mapId === "pacific_island") {
    grad.addColorStop(0.0, "#0369a1");
    grad.addColorStop(0.32, "#0ea5e9");
    grad.addColorStop(0.52, "#7dd3fc");
    grad.addColorStop(0.62, "#bae6fd");
    grad.addColorStop(1.0, "#0284c7");
  } else if (mapId === "raptor_isle") {
    grad.addColorStop(0.0, "#052017");
    grad.addColorStop(0.3, "#0d4a36");
    grad.addColorStop(0.52, "#2dd4bf");
    grad.addColorStop(0.64, "#6ee7b7");
    grad.addColorStop(1.0, "#064e3b");
  } else if (mapId === "snowy_village") {
    // Crisp winter twilight / alpine frost horizon
    grad.addColorStop(0.0, "#0b1930");
    grad.addColorStop(0.3, "#1b365d");
    grad.addColorStop(0.48, "#5c88b8");
    grad.addColorStop(0.6, "#dbeafe");
    grad.addColorStop(1.0, "#1e293b");
  } else {
    // Sunset Isle rich twilight-to-amber coastal horizon
    grad.addColorStop(0.0, "#1e1b4b");
    grad.addColorStop(0.24, "#6d28d9");
    grad.addColorStop(0.41, "#db2777");
    grad.addColorStop(0.52, "#f97316");
    grad.addColorStop(0.61, "#fde047");
    grad.addColorStop(1.0, "#7c2d12");
  }

  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 16, 256);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeTerrainMaterial(
  mapId: MapLayout["mapId"],
  maxAniso: number,
): { material: THREE.MeshStandardMaterial; textures: THREE.Texture[] } {
  const colorCanvas = document.createElement("canvas");
  colorCanvas.width = 256;
  colorCanvas.height = 256;
  const ctx = colorCanvas.getContext("2d")!;

  const bumpCanvas = document.createElement("canvas");
  bumpCanvas.width = 256;
  bumpCanvas.height = 256;
  const bCtx = bumpCanvas.getContext("2d")!;

  bCtx.fillStyle = "#808080";
  bCtx.fillRect(0, 0, 256, 256);

  if (mapId === "bloc") {
    ctx.fillStyle = "#4b5563";
    ctx.fillRect(0, 0, 256, 256);
    ctx.strokeStyle = "#334155";
    ctx.lineWidth = 3;
    bCtx.strokeStyle = "#2b2b2b";
    bCtx.lineWidth = 3;
    for (let y = 0; y < 256; y += 32) {
      for (let x = 0; x < 256; x += 32) {
        ctx.strokeRect(x, y, 32, 32);
        bCtx.strokeRect(x, y, 32, 32);
        if (((x + y) / 32) % 2 === 0) {
          ctx.fillStyle = "rgba(255,255,255,0.035)";
          ctx.fillRect(x + 2, y + 2, 28, 28);
        }
      }
    }
    // Paintball yard grit & subtle court markings
    for (let i = 0; i < 160; i++) {
      const px = (i * 53) % 250;
      const py = (i * 89) % 250;
      ctx.fillStyle = i % 3 === 0 ? "rgba(255,255,255,0.06)" : "rgba(15,23,42,0.18)";
      ctx.fillRect(px, py, 4 + (i % 4), 4 + (i % 3));
      bCtx.fillStyle = i % 2 === 0 ? "#a0a0a0" : "#5e5e5e";
      bCtx.fillRect(px, py, 4, 4);
    }
  } else if (mapId === "hyper_bloc") {
    ctx.fillStyle = "#0a0f1f";
    ctx.fillRect(0, 0, 256, 256);
    ctx.strokeStyle = "#22d3ee";
    ctx.lineWidth = 2;
    bCtx.strokeStyle = "#404040";
    bCtx.lineWidth = 3;
    for (let y = 0; y < 256; y += 32) {
      for (let x = 0; x < 256; x += 32) {
        ctx.strokeStyle = ((x + y) / 32) % 2 === 0 ? "rgba(34,211,238,0.42)" : "rgba(232,121,249,0.34)";
        ctx.strokeRect(x, y, 32, 32);
        bCtx.strokeRect(x, y, 32, 32);
      }
    }
    for (let i = 0; i < 90; i++) {
      const px = (i * 59) % 250;
      const py = (i * 97) % 250;
      ctx.fillStyle = i % 2 === 0 ? "rgba(34,211,238,0.14)" : "rgba(232,121,249,0.12)";
      ctx.fillRect(px, py, 3, 3);
    }
  } else if (mapId === "pacific_island") {
    ctx.fillStyle = "#e2ca91";
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 60; i++) {
      const x = (i * 71) % 256;
      const y = (i * 113) % 256;
      const r = 10 + (i % 16);
      ctx.fillStyle = i % 2 === 0 ? "rgba(34, 197, 94, 0.22)" : "rgba(254, 243, 199, 0.22)";
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
    for (let i = 0; i < 220; i++) {
      const px = (i * 37) % 254;
      const py = (i * 61) % 254;
      bCtx.fillStyle = i % 2 === 0 ? "#9c9c9c" : "#626262";
      bCtx.fillRect(px, py, 3, 3);
    }
  } else if (mapId === "raptor_isle") {
    // Rich mossy emerald rainforest floor
    ctx.fillStyle = "#185733";
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 72; i++) {
      const x = (i * 67) % 256;
      const y = (i * 103) % 256;
      const r = 10 + (i % 18);
      ctx.fillStyle = i % 3 === 0 ? "rgba(74, 222, 128, 0.16)" : "rgba(6, 78, 59, 0.34)";
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
    for (let i = 0; i < 220; i++) {
      const px = (i * 41) % 254;
      const py = (i * 73) % 254;
      bCtx.fillStyle = i % 2 === 0 ? "#a4a4a4" : "#5a5a5a";
      bCtx.fillRect(px, py, 3, 3);
    }
  } else if (mapId === "snowy_village") {
    // Crisp winter snow & subtle village cobblestone patches
    ctx.fillStyle = "#eef6ff";
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 64; i++) {
      const x = (i * 67) % 256;
      const y = (i * 107) % 256;
      const r = 10 + (i % 14);
      ctx.fillStyle = i % 2 === 0 ? "rgba(186, 230, 253, 0.25)" : "rgba(255, 255, 255, 0.45)";
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
    for (let i = 0; i < 210; i++) {
      const px = (i * 41) % 254;
      const py = (i * 73) % 254;
      bCtx.fillStyle = i % 2 === 0 ? "#9e9e9e" : "#646464";
      bCtx.fillRect(px, py, 3, 3);
    }
  } else {
    // Sunset Isle terracotta / limestone coast
    ctx.fillStyle = "#ce8f5f";
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 55; i++) {
      const x = (i * 67) % 256;
      const y = (i * 97) % 256;
      const r = 12 + (i % 14);
      ctx.fillStyle = i % 2 === 0 ? "rgba(251, 191, 36, 0.16)" : "rgba(120, 53, 15, 0.12)";
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
    for (let i = 0; i < 200; i++) {
      const px = (i * 43) % 254;
      const py = (i * 79) % 254;
      bCtx.fillStyle = i % 2 === 0 ? "#a4a4a4" : "#5a5a5a";
      bCtx.fillRect(px, py, 4, 3);
    }
  }

  const isBlocLike = mapId === "bloc" || mapId === "hyper_bloc";
  const repeatCount = isBlocLike ? 12 : 24;
  const tex = new THREE.CanvasTexture(colorCanvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatCount, repeatCount);
  tex.anisotropy = Math.min(8, maxAniso);

  const bump = new THREE.CanvasTexture(bumpCanvas);
  bump.wrapS = THREE.RepeatWrapping;
  bump.wrapT = THREE.RepeatWrapping;
  bump.repeat.set(repeatCount, repeatCount);
  bump.anisotropy = Math.min(8, maxAniso);

  const material = new THREE.MeshStandardMaterial({
    map: tex,
    bumpMap: bump,
    bumpScale: isBlocLike ? 0.05 : 0.08,
    roughness: mapId === "hyper_bloc" ? 0.45 : isBlocLike ? 0.82 : 0.88,
    metalness: mapId === "hyper_bloc" ? 0.36 : isBlocLike ? 0.14 : 0.04,
  });
  return { material, textures: [tex, bump] };
}

function makeSurfaceTextures(
  kind: "concrete" | "crate" | "wood" | "ruin" | "rock" | "ocean",
  baseColor: string,
  accentColor: string,
  repeat: number,
  maxAniso: number,
): { map: THREE.CanvasTexture; bump: THREE.CanvasTexture } {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext("2d")!;

  const b = document.createElement("canvas");
  b.width = 256;
  b.height = 256;
  const bCtx = b.getContext("2d")!;

  ctx.fillStyle = baseColor;
  ctx.fillRect(0, 0, 256, 256);
  bCtx.fillStyle = "#808080";
  bCtx.fillRect(0, 0, 256, 256);

  if (kind === "concrete" || kind === "ruin") {
    const rowH = kind === "concrete" ? 32 : 42;
    ctx.strokeStyle = accentColor;
    ctx.lineWidth = 3;
    bCtx.strokeStyle = "#303030";
    bCtx.lineWidth = 4;
    for (let y = 0; y < 256; y += rowH) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(256, y);
      ctx.stroke();
      bCtx.beginPath();
      bCtx.moveTo(0, y);
      bCtx.lineTo(256, y);
      bCtx.stroke();
      const offset = (y / rowH) % 2 === 0 ? 0 : 32;
      for (let x = offset; x < 256; x += 64) {
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x, y + rowH);
        ctx.stroke();
        bCtx.beginPath();
        bCtx.moveTo(x, y);
        bCtx.lineTo(x, y + rowH);
        bCtx.stroke();
      }
    }
    for (let i = 0; i < 140; i++) {
      const sx = (i * 47) % 248;
      const sy = (i * 83) % 248;
      ctx.fillStyle = i % 2 === 0 ? "rgba(255,255,255,0.045)" : "rgba(0,0,0,0.08)";
      ctx.fillRect(sx, sy, 5, 5);
      bCtx.fillStyle = i % 2 === 0 ? "#9c9c9c" : "#646464";
      bCtx.fillRect(sx, sy, 4, 4);
    }
  } else if (kind === "crate") {
    // Tactical paintball crate with frame border, planks & X-brace
    ctx.strokeStyle = accentColor;
    ctx.lineWidth = 18;
    ctx.strokeRect(9, 9, 238, 238);
    bCtx.strokeStyle = "#c8c8c8";
    bCtx.lineWidth = 18;
    bCtx.strokeRect(9, 9, 238, 238);

    ctx.strokeStyle = "rgba(0,0,0,0.28)";
    ctx.lineWidth = 3;
    bCtx.strokeStyle = "#484848";
    bCtx.lineWidth = 3;
    for (let y = 32; y < 240; y += 32) {
      ctx.beginPath();
      ctx.moveTo(18, y);
      ctx.lineTo(238, y);
      ctx.stroke();
      bCtx.beginPath();
      bCtx.moveTo(18, y);
      bCtx.lineTo(238, y);
      bCtx.stroke();
    }
    ctx.strokeStyle = accentColor;
    ctx.lineWidth = 14;
    ctx.beginPath();
    ctx.moveTo(22, 22);
    ctx.lineTo(234, 234);
    ctx.moveTo(234, 22);
    ctx.lineTo(22, 234);
    ctx.stroke();

    bCtx.strokeStyle = "#bcbcbc";
    bCtx.lineWidth = 14;
    bCtx.beginPath();
    bCtx.moveTo(22, 22);
    bCtx.lineTo(234, 234);
    bCtx.moveTo(234, 22);
    bCtx.lineTo(22, 234);
    bCtx.stroke();
  } else if (kind === "wood") {
    for (let y = 0; y < 256; y += 24) {
      ctx.fillStyle = (y / 24) % 2 === 0 ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.1)";
      ctx.fillRect(0, y, 256, 22);
      ctx.fillStyle = accentColor;
      ctx.fillRect(0, y + 22, 256, 2);
      bCtx.fillStyle = "#404040";
      bCtx.fillRect(0, y + 22, 256, 2);
    }
  } else if (kind === "rock") {
    for (let i = 0; i < 190; i++) {
      const rx = (i * 59) % 244;
      const ry = (i * 101) % 244;
      const sz = 6 + (i % 10);
      ctx.fillStyle = i % 3 === 0 ? accentColor : "rgba(255,255,255,0.06)";
      ctx.fillRect(rx, ry, sz, sz);
      bCtx.fillStyle = i % 2 === 0 ? "#b8b8b8" : "#444444";
      bCtx.fillRect(rx, ry, sz, sz);
    }
  } else {
    // Ocean wave caustics
    for (let i = 0; i < 54; i++) {
      const wx = (i * 67) % 256;
      const wy = (i * 93) % 256;
      const rw = 26 + (i % 18);
      ctx.strokeStyle = accentColor;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(wx, wy, rw, 0.2, 2.6);
      ctx.stroke();
      bCtx.strokeStyle = "#b0b0b0";
      bCtx.lineWidth = 4;
      bCtx.beginPath();
      bCtx.arc(wx, wy, rw, 0.2, 2.6);
      bCtx.stroke();
    }
  }

  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(repeat, repeat);
  map.anisotropy = Math.min(8, maxAniso);

  const bump = new THREE.CanvasTexture(b);
  bump.wrapS = THREE.RepeatWrapping;
  bump.wrapT = THREE.RepeatWrapping;
  bump.repeat.set(repeat, repeat);
  bump.anisotropy = Math.min(8, maxAniso);

  return { map, bump };
}

function makeLootLabelTexture(
  topTag: string,
  itemTitle: string,
  accentColorCss: string,
): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 320;
  canvas.height = 96;
  const ctx = canvas.getContext("2d")!;

  ctx.clearRect(0, 0, 320, 96);

  // Dark crisp badge backing with bright rarity frame
  ctx.fillStyle = "rgba(7, 11, 22, 0.92)";
  ctx.fillRect(8, 8, 304, 80);

  // Colored top rarity header strip
  ctx.fillStyle = accentColorCss;
  ctx.fillRect(8, 8, 304, 28);

  // Outer glowing border
  ctx.strokeStyle = accentColorCss;
  ctx.lineWidth = 5;
  ctx.strokeRect(8, 8, 304, 80);

  // Top rarity text (dark crisp text on bright rarity strip)
  ctx.fillStyle = "#060913";
  ctx.font = "900 18px ui-monospace, SFMono-Regular, Menlo, monospace";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(topTag, 160, 23);

  // Weapon / Heal name
  ctx.fillStyle = "#f8fafc";
  ctx.font = "900 25px ui-sans-serif, system-ui, -apple-system, sans-serif";
  ctx.fillText(itemTitle, 160, 62);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function buildArenaScene(
  scene: THREE.Scene,
  renderer: THREE.WebGLRenderer,
  layout: MapLayout,
  isSoftwareGl: boolean,
  maxAniso: number,
): ArenaSceneHandle {
  const def = MAPS[layout.mapId];
  const disposables: Array<{ dispose: () => void }> = [];

  const isBlocLike = layout.mapId === "bloc" || layout.mapId === "hyper_bloc";

  scene.background = new THREE.Color(def.skyHex);
  scene.fog = new THREE.Fog(
    def.fogHex,
    isBlocLike ? 28 : 54,
    isBlocLike ? 98 : 195,
  );

  const pmrem = new THREE.PMREMGenerator(renderer);
  const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = envTex;
  if ("environmentIntensity" in scene) {
    (scene as THREE.Scene & { environmentIntensity: number }).environmentIntensity =
      layout.mapId === "hyper_bloc" ? 0.65 : 0.85;
  }
  pmrem.dispose();
  disposables.push(envTex);

  // Atmospheric gradient sky dome
  const skyTex = makeSkyDomeTexture(layout.mapId);
  const skyGeo = new THREE.SphereGeometry(230, 24, 16);
  const skyMat = new THREE.MeshBasicMaterial({
    map: skyTex,
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
  });
  disposables.push(skyTex, skyGeo, skyMat);
  const skyDome = new THREE.Mesh(skyGeo, skyMat);
  scene.add(skyDome);

  // 3-Point Lighting: Hemisphere + Shadow-casting Key Sun + Opposite Rim Light
  const hemi = new THREE.HemisphereLight(
    layout.mapId === "hyper_bloc"
      ? 0xc084fc
      : layout.mapId === "bloc"
        ? 0xdbeafe
        : layout.mapId === "pacific_island" || layout.mapId === "snowy_village"
          ? 0xe0f2fe
          : layout.mapId === "raptor_isle"
            ? 0xa7f3d0
            : 0xfef3c7,
    layout.mapId === "hyper_bloc"
      ? 0x090518
      : layout.mapId === "bloc"
        ? 0x1e293b
        : layout.mapId === "snowy_village"
          ? 0x334155
          : layout.mapId === "raptor_isle"
            ? 0x064e3b
            : 0x453224,
    layout.mapId === "hyper_bloc"
      ? 0.95
      : layout.mapId === "bloc"
        ? 0.92
        : layout.mapId === "snowy_village"
          ? 1.12
          : 1.05,
  );
  scene.add(hemi);

  const sun = new THREE.DirectionalLight(
    layout.mapId === "hyper_bloc"
      ? 0x22d3ee
      : layout.mapId === "bloc"
        ? 0xe2e8f0
        : layout.mapId === "sunset_isle"
          ? 0xffb36b
          : layout.mapId === "snowy_village"
            ? 0xf8fafc
            : layout.mapId === "raptor_isle"
              ? 0xd9f99d
              : 0xfffbeb,
    layout.mapId === "hyper_bloc"
      ? 1.15
      : layout.mapId === "bloc"
        ? 1.25
        : layout.mapId === "snowy_village"
          ? 1.65
          : 1.85,
  );
  sun.position.set(layout.mapId === "sunset_isle" ? -42 : 34, 48, 28);
  if (!isSoftwareGl) {
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    const d = layout.arenaRadius + 10;
    sun.shadow.camera.left = -d;
    sun.shadow.camera.right = d;
    sun.shadow.camera.top = d;
    sun.shadow.camera.bottom = -d;
    sun.shadow.camera.far = 145;
    sun.shadow.bias = -0.0004;
    sun.shadow.normalBias = 0.025;
    sun.shadow.radius = 2.4;
  }
  scene.add(sun);

  const rimLight = new THREE.DirectionalLight(
    layout.mapId === "hyper_bloc"
      ? 0xe879f9
      : layout.mapId === "sunset_isle"
        ? 0x818cf8
        : layout.mapId === "pacific_island"
          ? 0x38bdf8
          : layout.mapId === "raptor_isle"
            ? 0x34d399
            : layout.mapId === "snowy_village"
              ? 0x7dd3fc
              : 0x60a5fa,
    layout.mapId === "hyper_bloc" ? 0.95 : isBlocLike ? 0.55 : 0.48,
  );
  rimLight.position.set(layout.mapId === "sunset_isle" ? 40 : -34, 24, -30);
  scene.add(rimLight);

  // Ground terrain mesh + ocean
  const terrainBundle = makeTerrainMaterial(layout.mapId, maxAniso);
  const groundMat = terrainBundle.material;
  disposables.push(groundMat, ...terrainBundle.textures);

  let oceanTex: THREE.CanvasTexture | null = null;
  let lighthouseBeam: THREE.Group | null = null;
  let snowPoints: THREE.Points | null = null;
  let snowBasePositions: Float32Array | null = null;
  const animatedPadRings: THREE.Mesh[] = [];

  if (isBlocLike) {
    const floorGeo = new THREE.PlaneGeometry(58, 44, 1, 1);
    floorGeo.rotateX(-Math.PI / 2);
    disposables.push(floorGeo);
    const floor = new THREE.Mesh(floorGeo, groundMat);
    floor.receiveShadow = !isSoftwareGl;
    scene.add(floor);

    // Prison ceiling rafters & overhead industrial / neon skylight fixtures
    const isHyper = layout.mapId === "hyper_bloc";
    const ceilingY = isHyper ? 11.2 : 8.1;
    const beamMat = new THREE.MeshStandardMaterial({
      color: isHyper ? 0x0b0720 : 0x1e293b,
      roughness: 0.55,
      metalness: 0.7,
    });
    const lampMat = new THREE.MeshBasicMaterial({ color: isHyper ? 0x22d3ee : 0xe2e8f0 });
    const lampAltMat = isHyper ? new THREE.MeshBasicMaterial({ color: 0xe879f9 }) : lampMat;
    const beamGeo = new THREE.BoxGeometry(54, 0.5, 0.85);
    const lampGeo = new THREE.BoxGeometry(8, 0.14, 0.55);
    disposables.push(beamMat, lampMat, beamGeo, lampGeo);
    if (lampAltMat !== lampMat) disposables.push(lampAltMat);
    for (let z = -15; z <= 15; z += 6) {
      const b = new THREE.Mesh(beamGeo, beamMat);
      b.position.set(0, ceilingY, z);
      scene.add(b);
      if (Math.abs(z) <= 12) {
        const useAlt = isHyper && Math.abs(z) % 12 === 0;
        const l1 = new THREE.Mesh(lampGeo, useAlt ? lampAltMat : lampMat);
        l1.position.set(-10, ceilingY - 0.28, z);
        const l2 = new THREE.Mesh(lampGeo, useAlt ? lampAltMat : lampMat);
        l2.position.set(10, ceilingY - 0.28, z);
        scene.add(l1, l2);
      }
    }

    // 2nd-Story Upper Catwalk Decks & Neon Ramps (Hyper Bloc)
    if (layout.upperDecks.length > 0) {
      const deckMat = new THREE.MeshStandardMaterial({
        color: 0x13162b,
        roughness: 0.42,
        metalness: 0.65,
      });
      const neonEdgeCyan = new THREE.MeshBasicMaterial({ color: 0x22d3ee });
      const neonEdgeMag = new THREE.MeshBasicMaterial({ color: 0xe879f9 });
      disposables.push(deckMat, neonEdgeCyan, neonEdgeMag);

      layout.upperDecks.forEach((dk, idx) => {
        const w = dk.maxX - dk.minX;
        const d = dk.maxZ - dk.minZ;
        const cx = (dk.minX + dk.maxX) / 2;
        const cz = (dk.minZ + dk.maxZ) / 2;
        const slabGeo = new THREE.BoxGeometry(w, dk.thickness, d);
        disposables.push(slabGeo);
        const slab = new THREE.Mesh(slabGeo, deckMat);
        slab.position.set(cx, dk.topY - dk.thickness / 2, cz);
        slab.castShadow = !isSoftwareGl;
        slab.receiveShadow = !isSoftwareGl;
        scene.add(slab);

        const trimMat = idx % 2 === 0 ? neonEdgeCyan : neonEdgeMag;
        const trimGeoX = new THREE.BoxGeometry(w + 0.06, 0.09, 0.08);
        const trimGeoZ = new THREE.BoxGeometry(0.08, 0.09, d + 0.06);
        disposables.push(trimGeoX, trimGeoZ);
        const tn = new THREE.Mesh(trimGeoX, trimMat);
        tn.position.set(cx, dk.topY - 0.04, dk.minZ);
        const ts = new THREE.Mesh(trimGeoX, trimMat);
        ts.position.set(cx, dk.topY - 0.04, dk.maxZ);
        const tw = new THREE.Mesh(trimGeoZ, trimMat);
        tw.position.set(dk.minX, dk.topY - 0.04, cz);
        const te = new THREE.Mesh(trimGeoZ, trimMat);
        te.position.set(dk.maxX, dk.topY - 0.04, cz);
        scene.add(tn, ts, tw, te);
      });

      layout.ramps.forEach((rp, idx) => {
        const w = rp.maxX - rp.minX;
        const dz = rp.maxZ - rp.minZ;
        const dy = rp.yHigh - rp.yLow;
        const len = Math.hypot(dz, dy);
        const ang = Math.atan2(dy, dz) * (rp.dirZ === -1 ? 1 : -1);
        const rGeo = new THREE.BoxGeometry(w, 0.24, len);
        const rTrimGeo = new THREE.BoxGeometry(0.1, 0.14, len);
        disposables.push(rGeo, rTrimGeo);
        const rampMesh = new THREE.Mesh(rGeo, deckMat);
        rampMesh.position.set((rp.minX + rp.maxX) / 2, (rp.yLow + rp.yHigh) / 2, (rp.minZ + rp.maxZ) / 2);
        rampMesh.rotation.x = ang;
        rampMesh.receiveShadow = !isSoftwareGl;
        const trimL = new THREE.Mesh(rTrimGeo, idx % 2 === 0 ? neonEdgeCyan : neonEdgeMag);
        trimL.position.set(rp.minX + 0.06, (rp.yLow + rp.yHigh) / 2 + 0.1, (rp.minZ + rp.maxZ) / 2);
        trimL.rotation.x = ang;
        const trimR = new THREE.Mesh(rTrimGeo, idx % 2 === 0 ? neonEdgeCyan : neonEdgeMag);
        trimR.position.set(rp.maxX - 0.06, (rp.yLow + rp.yHigh) / 2 + 0.1, (rp.minZ + rp.maxZ) / 2);
        trimR.rotation.x = ang;
        scene.add(rampMesh, trimL, trimR);
      });
    }
  } else {
    // Sculpted island terrain + vast animated ocean/ice/lagoon horizon + shoreline foam
    const size = layout.arenaRadius * 2.25;
    const segs = 68;
    const islandGeo = new THREE.PlaneGeometry(size, size, segs, segs);
    islandGeo.rotateX(-Math.PI / 2);
    const pos = islandGeo.attributes.position;
    const colors = new Float32Array(pos.count * 3);
    const grassC = new THREE.Color(
      layout.mapId === "pacific_island"
        ? 0x38a156
        : layout.mapId === "raptor_isle"
          ? 0x15803d
          : layout.mapId === "snowy_village"
            ? 0xf8fafc
            : 0x8d9b48,
    );
    const sandC = new THREE.Color(
      layout.mapId === "pacific_island"
        ? 0xebd398
        : layout.mapId === "raptor_isle"
          ? 0x85663e
          : layout.mapId === "snowy_village"
            ? 0x94a3b8
            : 0xd99c66,
    );
    const tmpC = new THREE.Color();

    for (let i = 0; i < pos.count; i++) {
      const vx = pos.getX(i);
      const vz = pos.getZ(i);
      const vy = layout.groundHeightAt(vx, vz);
      pos.setY(i, vy);
      const t = Math.max(0, Math.min(1, (vy - 0.15) / 1.4));
      tmpC.copy(sandC).lerp(grassC, t);
      colors[i * 3] = tmpC.r;
      colors[i * 3 + 1] = tmpC.g;
      colors[i * 3 + 2] = tmpC.b;
    }
    islandGeo.setAttribute("color", new THREE.BufferAttribute(colors, 3));
    islandGeo.computeVertexNormals();
    groundMat.vertexColors = true;
    disposables.push(islandGeo);

    const islandMesh = new THREE.Mesh(islandGeo, groundMat);
    islandMesh.receiveShadow = !isSoftwareGl;
    scene.add(islandMesh);

    const oceanPack = makeSurfaceTextures(
      "ocean",
      layout.mapId === "pacific_island"
        ? "#0284c7"
        : layout.mapId === "raptor_isle"
          ? "#0d9488"
          : layout.mapId === "snowy_village"
            ? "#38bdf8"
            : "#0f766e",
      layout.mapId === "snowy_village" ? "rgba(255,255,255,0.34)" : "rgba(224,242,254,0.24)",
      36,
      maxAniso,
    );
    oceanTex = oceanPack.map;
    const oceanGeo = new THREE.PlaneGeometry(600, 600);
    oceanGeo.rotateX(-Math.PI / 2);
    const oceanMat = new THREE.MeshStandardMaterial({
      map: oceanPack.map,
      bumpMap: oceanPack.bump,
      bumpScale: 0.04,
      roughness: layout.mapId === "snowy_village" ? 0.12 : 0.16,
      metalness: layout.mapId === "snowy_village" ? 0.32 : 0.42,
      transparent: true,
      opacity: layout.mapId === "snowy_village" ? 0.94 : layout.mapId === "raptor_isle" ? 0.84 : 0.92,
    });
    disposables.push(oceanPack.map, oceanPack.bump, oceanGeo, oceanMat);
    const ocean = new THREE.Mesh(oceanGeo, oceanMat);
    ocean.position.y = layout.mapId === "raptor_isle" ? -0.28 : -0.55;
    scene.add(ocean);

    // Subtle shoreline foam/frost ring around the island edge
    const foamGeo = new THREE.RingGeometry(layout.arenaRadius * 0.92, layout.arenaRadius * 1.03, 56);
    foamGeo.rotateX(-Math.PI / 2);
    const foamMat = new THREE.MeshBasicMaterial({
      color: layout.mapId === "pacific_island" || layout.mapId === "snowy_village" || layout.mapId === "raptor_isle" ? 0xe0f2fe : 0xfef3c7,
      transparent: true,
      opacity: layout.mapId === "snowy_village" ? 0.48 : 0.34,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    disposables.push(foamGeo, foamMat);
    const foam = new THREE.Mesh(foamGeo, foamMat);
    foam.position.y = layout.mapId === "raptor_isle" ? -0.22 : -0.46;
    scene.add(foam);
  }

  // Bounce Pads (Hyper Bloc neon jump pads & Raptor Isle giant bouncy lily pads!)
  if (layout.bouncePads.length > 0) {
    const neonBaseGeo = new THREE.CylinderGeometry(1.5, 1.75, 0.2, 24);
    const neonRingGeo = new THREE.RingGeometry(1.15, 1.52, 24);
    neonRingGeo.rotateX(-Math.PI / 2);
    const neonBaseMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.3, metalness: 0.75 });
    const neonRingMat = new THREE.MeshBasicMaterial({ color: 0x22d3ee, side: THREE.DoubleSide });
    const neonCoreMat = new THREE.MeshBasicMaterial({ color: 0xe879f9 });

    const lilyLeafGeo = new THREE.CylinderGeometry(1.95, 1.8, 0.18, 20);
    const lilyPetalGeo = new THREE.ConeGeometry(0.45, 0.42, 6);
    const lilyMat = new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.55, metalness: 0.08 });
    const lilyRimMat = new THREE.MeshBasicMaterial({ color: 0x86efac, side: THREE.DoubleSide });
    const lilyFlowerMat = new THREE.MeshStandardMaterial({
      color: 0xf472b6,
      emissive: 0xec4899,
      emissiveIntensity: 0.65,
      roughness: 0.35,
    });
    disposables.push(
      neonBaseGeo,
      neonRingGeo,
      neonBaseMat,
      neonRingMat,
      neonCoreMat,
      lilyLeafGeo,
      lilyPetalGeo,
      lilyMat,
      lilyRimMat,
      lilyFlowerMat,
    );

    for (const bp of layout.bouncePads) {
      if (bp.kind === "neon_pad") {
        const base = new THREE.Mesh(neonBaseGeo, neonBaseMat);
        base.position.set(bp.x, bp.y + 0.08, bp.z);
        const core = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.95, 0.24, 18), neonCoreMat);
        disposables.push(core.geometry);
        core.position.set(bp.x, bp.y + 0.09, bp.z);
        const ring = new THREE.Mesh(neonRingGeo, neonRingMat);
        ring.position.set(bp.x, bp.y + 0.22, bp.z);
        scene.add(base, core, ring);
        animatedPadRings.push(ring);
      } else {
        const leaf = new THREE.Mesh(lilyLeafGeo, lilyMat);
        leaf.position.set(bp.x, bp.y + 0.04, bp.z);
        leaf.receiveShadow = !isSoftwareGl;
        const ring = new THREE.Mesh(neonRingGeo, lilyRimMat);
        ring.position.set(bp.x, bp.y + 0.16, bp.z);
        const flower = new THREE.Mesh(lilyPetalGeo, lilyFlowerMat);
        flower.position.set(bp.x, bp.y + 0.28, bp.z);
        scene.add(leaf, ring, flower);
        animatedPadRings.push(ring);
      }
    }
  }

  // Textured PBR Materials for colliders & props
  const wallPack = makeSurfaceTextures(
    "concrete",
    layout.mapId === "hyper_bloc"
      ? "#1e1b4b"
      : layout.mapId === "bloc"
        ? "#64748b"
        : layout.mapId === "pacific_island"
          ? "#6b7280"
          : layout.mapId === "snowy_village"
            ? "#94a3b8"
            : "#d6b08a",
    layout.mapId === "hyper_bloc"
      ? "#22d3ee"
      : layout.mapId === "bloc"
        ? "#334155"
        : layout.mapId === "snowy_village"
          ? "#e2e8f0"
          : "#4b5563",
    2,
    maxAniso,
  );
  const hutPack = makeSurfaceTextures(
    "wood",
    layout.mapId === "snowy_village" ? "#6b3f1d" : layout.mapId === "raptor_isle" ? "#713f12" : "#92400e",
    layout.mapId === "snowy_village" ? "#3b1d0a" : "#451a03",
    2,
    maxAniso,
  );
  const ruinPack = makeSurfaceTextures("ruin", "#c29b75", "#8a6646", 2, maxAniso);
  const cratePack = makeSurfaceTextures(
    "crate",
    layout.mapId === "hyper_bloc" ? "#312e81" : "#8c6239",
    layout.mapId === "hyper_bloc" ? "#e879f9" : "#5c3d1e",
    1,
    maxAniso,
  );
  const rockPack = makeSurfaceTextures(
    "rock",
    layout.mapId === "pacific_island"
      ? "#4b5563"
      : layout.mapId === "raptor_isle"
        ? "#365314"
        : layout.mapId === "snowy_village"
          ? "#64748b"
          : "#a16244",
    layout.mapId === "snowy_village"
      ? "rgba(241,245,249,0.36)"
      : layout.mapId === "raptor_isle"
        ? "rgba(74,222,128,0.28)"
        : "rgba(15,23,42,0.22)",
    2,
    maxAniso,
  );

  const wallMat = new THREE.MeshStandardMaterial({
    map: wallPack.map,
    bumpMap: wallPack.bump,
    bumpScale: 0.06,
    roughness: layout.mapId === "hyper_bloc" ? 0.55 : 0.82,
    metalness: layout.mapId === "hyper_bloc" ? 0.42 : 0.12,
  });
  const hutMat = new THREE.MeshStandardMaterial({
    map: hutPack.map,
    bumpMap: hutPack.bump,
    bumpScale: 0.05,
    roughness: 0.8,
    metalness: 0.06,
  });
  const ruinMat = new THREE.MeshStandardMaterial({
    map: ruinPack.map,
    bumpMap: ruinPack.bump,
    bumpScale: 0.07,
    roughness: 0.86,
    metalness: 0.06,
  });
  const crateMat = new THREE.MeshStandardMaterial({
    map: cratePack.map,
    bumpMap: cratePack.bump,
    bumpScale: 0.06,
    roughness: 0.72,
    metalness: 0.16,
  });
  const rockMat = new THREE.MeshStandardMaterial({
    map: rockPack.map,
    bumpMap: rockPack.bump,
    bumpScale: 0.11,
    roughness: 0.88,
    metalness: 0.08,
  });
  disposables.push(
    wallPack.map,
    wallPack.bump,
    hutPack.map,
    hutPack.bump,
    ruinPack.map,
    ruinPack.bump,
    cratePack.map,
    cratePack.bump,
    rockPack.map,
    rockPack.bump,
    wallMat,
    hutMat,
    ruinMat,
    crateMat,
    rockMat,
  );

  // Build walls/huts/ruins directly from layout colliders
  for (const c of layout.colliders) {
    if (c.kind === "crate" || c.kind === "pillar" || c.kind === "rock") continue; // instanced below
    const w = c.maxX - c.minX;
    const h = c.maxY - c.minY;
    const d = c.maxZ - c.minZ;
    const geo = new THREE.BoxGeometry(w, h, d);
    disposables.push(geo);
    const mat = c.kind === "hut" ? hutMat : c.kind === "ruin" ? ruinMat : wallMat;
    const m = new THREE.Mesh(geo, mat);
    m.position.set((c.minX + c.maxX) / 2, c.minY + h / 2, (c.minZ + c.maxZ) / 2);
    m.castShadow = !isSoftwareGl;
    m.receiveShadow = !isSoftwareGl;
    scene.add(m);
  }

  // Sloped roofs on Pacific Island Beach Huts, Raptor Isle Rainforest Village, Sunset Isle Lighthouse Beacon, or Snowy Village Chalets & Gazebo
  if (layout.mapId === "pacific_island") {
    const thatchGeo = new THREE.ConeGeometry(5.1, 2.3, 4);
    const thatchMat = new THREE.MeshStandardMaterial({ color: 0xca8a04, roughness: 0.88 });
    disposables.push(thatchGeo, thatchMat);
    const huts = [
      [-28, -22],
      [28, -20],
      [-26, 24],
      [30, 22],
    ];
    for (const [hx, hz] of huts) {
      const roof = new THREE.Mesh(thatchGeo, thatchMat);
      roof.position.set(hx, layout.groundHeightAt(hx, hz) + 4.15, hz);
      roof.rotation.y = Math.PI / 4;
      roof.castShadow = !isSoftwareGl;
      scene.add(roof);
    }
  } else if (layout.mapId === "raptor_isle") {
    const thatchGeo = new THREE.ConeGeometry(5.2, 2.4, 4);
    const thatchMat = new THREE.MeshStandardMaterial({ color: 0x3f6212, roughness: 0.86 });
    const lanternGeo = new THREE.OctahedronGeometry(0.45, 0);
    const lanternMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
    disposables.push(thatchGeo, thatchMat, lanternGeo, lanternMat);
    const villageHuts: Array<[number, number]> = [
      [-11.5, -11.5],
      [11.5, -11.5],
      [-12.0, 10.5],
      [12.0, 10.5],
      [0, -16.5],
    ];
    for (const [hx, hz] of villageHuts) {
      const hy = layout.groundHeightAt(hx, hz);
      const roof = new THREE.Mesh(thatchGeo, thatchMat);
      roof.position.set(hx, hy + 4.2, hz);
      roof.rotation.y = Math.PI / 4;
      roof.castShadow = !isSoftwareGl;
      scene.add(roof);
    }
    const centerTotem = new THREE.Mesh(lanternGeo, lanternMat);
    centerTotem.position.set(0, layout.groundHeightAt(0, 0) + 2.4, 0);
    scene.add(centerTotem);
  } else if (layout.mapId === "snowy_village") {
    // Snow-blanketed chalet roofs + warm glowing amber cabin windows + central plaza gazebo spire & festive lantern
    const snowRoofGeo = new THREE.ConeGeometry(5.15, 2.55, 4);
    const snowRoofMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.72, metalness: 0.05 });
    const windowGeo = new THREE.BoxGeometry(1.15, 0.95, 0.18);
    const windowMat = new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      emissive: 0xf59e0b,
      emissiveIntensity: 1.25,
      roughness: 0.3,
    });
    const gazeboRoofGeo = new THREE.ConeGeometry(5.9, 2.9, 4);
    const gazeboTrimMat = new THREE.MeshStandardMaterial({ color: 0x991b1b, roughness: 0.65 });
    const gazeboTrimGeo = new THREE.BoxGeometry(8.1, 0.38, 8.1);
    const lanternGeo = new THREE.OctahedronGeometry(0.55, 0);
    disposables.push(
      snowRoofGeo,
      snowRoofMat,
      windowGeo,
      windowMat,
      gazeboRoofGeo,
      gazeboTrimMat,
      gazeboTrimGeo,
      lanternGeo,
    );

    const cottages: Array<[number, number]> = [
      [-25, -22],
      [25, -20],
      [-27, 20],
      [24, 24],
      [0, -33],
    ];
    for (const [hx, hz] of cottages) {
      const hy = layout.groundHeightAt(hx, hz);
      const roof = new THREE.Mesh(snowRoofGeo, snowRoofMat);
      roof.position.set(hx, hy + 4.45, hz);
      roof.rotation.y = Math.PI / 4;
      roof.castShadow = !isSoftwareGl;
      scene.add(roof);

      const win = new THREE.Mesh(windowGeo, windowMat);
      if (Math.abs(hx) < 4) {
        win.position.set(hx, hy + 1.95, hz - 3.08);
      } else {
        win.rotation.y = Math.PI / 2;
        win.position.set(hx + (hx < 0 ? -3.02 : 3.02), hy + 1.95, hz);
      }
      scene.add(win);
    }

    // Central Town Square Snow Gazebo Spire + Glowing Lantern
    const centerY = layout.groundHeightAt(0, 0);
    const gTrim = new THREE.Mesh(gazeboTrimGeo, gazeboTrimMat);
    gTrim.position.set(0, centerY + 4.5, 0);
    const gRoof = new THREE.Mesh(gazeboRoofGeo, snowRoofMat);
    gRoof.position.set(0, centerY + 6.05, 0);
    gRoof.rotation.y = Math.PI / 4;
    const lantern = new THREE.Mesh(lanternGeo, windowMat);
    lantern.position.set(0, centerY + 4.0, 0);
    scene.add(gTrim, gRoof, lantern);

    // Gentle 3D falling snow particles across Snowy Village
    const flakeCount = 420;
    const flakePos = new Float32Array(flakeCount * 3);
    snowBasePositions = new Float32Array(flakeCount * 3);
    for (let i = 0; i < flakeCount; i++) {
      const fx = ((Math.sin(i * 12.9898) * 43758.5453) % 1) * 116 - 58;
      const fy = ((i * 7.13) % 24) + 1;
      const fz = ((Math.cos(i * 78.233) * 19341.123) % 1) * 116 - 58;
      flakePos[i * 3] = fx;
      flakePos[i * 3 + 1] = fy;
      flakePos[i * 3 + 2] = fz;
      snowBasePositions[i * 3] = fx;
      snowBasePositions[i * 3 + 1] = fy;
      snowBasePositions[i * 3 + 2] = fz;
    }
    const snowGeo = new THREE.BufferGeometry();
    snowGeo.setAttribute("position", new THREE.BufferAttribute(flakePos, 3));
    const snowMat = new THREE.PointsMaterial({
      color: 0xffffff,
      size: 0.34,
      transparent: true,
      opacity: 0.82,
      depthWrite: false,
    });
    disposables.push(snowGeo, snowMat);
    snowPoints = new THREE.Points(snowGeo, snowMat);
    scene.add(snowPoints);
  } else if (layout.mapId === "sunset_isle") {
    const lanternGeo = new THREE.CylinderGeometry(1.5, 1.5, 2.2, 12);
    const lanternMat = new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      emissive: 0xf59e0b,
      emissiveIntensity: 1.5,
      roughness: 0.2,
    });
    const beamConeGeo = new THREE.ConeGeometry(4.5, 26, 12, 1, true);
    beamConeGeo.rotateX(Math.PI / 2);
    beamConeGeo.translate(0, 0, -13);
    const beamConeMat = new THREE.MeshBasicMaterial({
      color: 0xfef08a,
      transparent: true,
      opacity: 0.14,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    disposables.push(lanternGeo, lanternMat, beamConeGeo, beamConeMat);
    const ly = layout.groundHeightAt(0, -18) + 12.6;
    const lantern = new THREE.Mesh(lanternGeo, lanternMat);
    lantern.position.set(0, ly, -18);
    scene.add(lantern);

    lighthouseBeam = new THREE.Group();
    lighthouseBeam.position.set(0, ly, -18);
    const cone1 = new THREE.Mesh(beamConeGeo, beamConeMat);
    const cone2 = new THREE.Mesh(beamConeGeo, beamConeMat);
    cone2.rotation.y = Math.PI;
    lighthouseBeam.add(cone1, cone2);
    scene.add(lighthouseBeam);
  }

  const dummy = new THREE.Object3D();

  // Instanced Crates
  if (layout.crates.length > 0) {
    const crateGeo = new THREE.BoxGeometry(1.6, 1.45, 1.6);
    disposables.push(crateGeo);
    const inst = new THREE.InstancedMesh(crateGeo, crateMat, layout.crates.length);
    inst.castShadow = !isSoftwareGl;
    inst.receiveShadow = !isSoftwareGl;
    layout.crates.forEach((cr, idx) => {
      dummy.position.set(cr.x, cr.y + (1.45 * cr.scale) / 2, cr.z);
      dummy.rotation.set(0, cr.rotY, 0);
      dummy.scale.setScalar(cr.scale);
      dummy.updateMatrix();
      inst.setMatrixAt(idx, dummy.matrix);
    });
    inst.computeBoundingSphere();
    scene.add(inst);
  }

  // Instanced Pillars
  if (layout.pillars.length > 0) {
    const h =
      layout.mapId === "hyper_bloc"
        ? 10.5
        : layout.mapId === "bloc"
          ? 7.5
          : layout.mapId === "snowy_village"
            ? 4.4
            : 4.6;
    const pilGeo = new THREE.BoxGeometry(1.75, h, 1.75);
    disposables.push(pilGeo);
    const inst = new THREE.InstancedMesh(
      pilGeo,
      isBlocLike ? wallMat : layout.mapId === "snowy_village" || layout.mapId === "raptor_isle" ? hutMat : ruinMat,
      layout.pillars.length,
    );
    inst.castShadow = !isSoftwareGl;
    inst.receiveShadow = !isSoftwareGl;
    layout.pillars.forEach((p, idx) => {
      dummy.position.set(p.x, p.y + (h * p.scale) / 2, p.z);
      dummy.rotation.set(0, p.rotY, 0);
      dummy.scale.setScalar(p.scale);
      dummy.updateMatrix();
      inst.setMatrixAt(idx, dummy.matrix);
    });
    inst.computeBoundingSphere();
    scene.add(inst);
  }

  // Instanced Rocks
  if (layout.rocks.length > 0) {
    const rockGeo = new THREE.DodecahedronGeometry(1.25, 0);
    disposables.push(rockGeo);
    const inst = new THREE.InstancedMesh(rockGeo, rockMat, layout.rocks.length);
    inst.castShadow = !isSoftwareGl;
    inst.receiveShadow = !isSoftwareGl;
    layout.rocks.forEach((rk, idx) => {
      dummy.position.set(rk.x, rk.y + 0.75 * rk.scale, rk.z);
      dummy.rotation.set(0.2, rk.rotY, 0.15);
      dummy.scale.set(rk.scale * 1.15, rk.scale * 0.85, rk.scale);
      dummy.updateMatrix();
      inst.setMatrixAt(idx, dummy.matrix);
    });
    inst.computeBoundingSphere();
    scene.add(inst);
  }

  // Instanced Trees (Multi-tiered Palms, Rainforest Canopy, Cypresses, or Frosted Pines)
  if (layout.trees.length > 0) {
    const trunkGeo = new THREE.CylinderGeometry(0.24, 0.42, 5.2, 8);
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.88 });
    const leafGeo =
      layout.mapId === "pacific_island"
        ? new THREE.ConeGeometry(2.65, 1.35, 7)
        : layout.mapId === "raptor_isle"
          ? new THREE.DodecahedronGeometry(2.55, 1)
          : layout.mapId === "snowy_village"
            ? new THREE.ConeGeometry(2.15, 3.6, 7)
            : new THREE.ConeGeometry(1.5, 4.5, 7);
    const leafMat = new THREE.MeshStandardMaterial({
      color:
        layout.mapId === "pacific_island"
          ? 0x16a34a
          : layout.mapId === "raptor_isle"
            ? 0x15803d
            : layout.mapId === "snowy_village"
              ? 0x14532d
              : 0x3f6212,
      roughness: 0.76,
    });
    disposables.push(trunkGeo, trunkMat, leafGeo, leafMat);

    const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, layout.trees.length);
    const leaves = new THREE.InstancedMesh(leafGeo, leafMat, layout.trees.length * 2);
    trunks.castShadow = !isSoftwareGl;
    leaves.castShadow = !isSoftwareGl;

    const snowCapGeo = layout.mapId === "snowy_village" ? new THREE.ConeGeometry(1.45, 2.0, 7) : null;
    const snowCapMat = layout.mapId === "snowy_village" ? new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.65 }) : null;
    const snowCaps =
      snowCapGeo && snowCapMat ? new THREE.InstancedMesh(snowCapGeo, snowCapMat, layout.trees.length) : null;
    if (snowCapGeo && snowCapMat) disposables.push(snowCapGeo, snowCapMat);

    layout.trees.forEach((tr, idx) => {
      dummy.position.set(tr.x, tr.y + 2.5 * tr.scale, tr.z);
      dummy.rotation.set(0, tr.rotY, layout.mapId === "pacific_island" ? 0.08 : 0);
      dummy.scale.setScalar(tr.scale);
      dummy.updateMatrix();
      trunks.setMatrixAt(idx, dummy.matrix);

      // Lower canopy tier
      dummy.position.set(
        tr.x + (layout.mapId === "pacific_island" ? Math.sin(tr.rotY) * 0.22 : 0),
        tr.y + (layout.mapId === "pacific_island" ? 5.05 : layout.mapId === "raptor_isle" ? 4.85 : layout.mapId === "snowy_village" ? 3.7 : 4.1) * tr.scale,
        tr.z,
      );
      dummy.rotation.set(0, tr.rotY, 0);
      dummy.scale.setScalar(tr.scale);
      dummy.updateMatrix();
      leaves.setMatrixAt(idx * 2, dummy.matrix);

      // Upper rotated canopy crown tier
      dummy.position.set(
        tr.x + (layout.mapId === "pacific_island" ? Math.sin(tr.rotY) * 0.25 : 0),
        tr.y + (layout.mapId === "pacific_island" ? 5.55 : layout.mapId === "raptor_isle" ? 6.05 : layout.mapId === "snowy_village" ? 5.05 : 5.35) * tr.scale,
        tr.z,
      );
      dummy.rotation.set(0, tr.rotY + Math.PI / 7, 0);
      dummy.scale.setScalar(tr.scale * 0.76);
      dummy.updateMatrix();
      leaves.setMatrixAt(idx * 2 + 1, dummy.matrix);

      if (snowCaps) {
        dummy.position.set(tr.x, tr.y + 6.05 * tr.scale, tr.z);
        dummy.rotation.set(0, tr.rotY + Math.PI / 5, 0);
        dummy.scale.setScalar(tr.scale * 0.85);
        dummy.updateMatrix();
        snowCaps.setMatrixAt(idx, dummy.matrix);
      }
    });
    trunks.computeBoundingSphere();
    leaves.computeBoundingSphere();
    scene.add(trunks, leaves);
    if (snowCaps) {
      snowCaps.computeBoundingSphere();
      scene.add(snowCaps);
    }
  }

  // Supply Chests
  const chestVisuals = new Map<string, ChestVisual>();
  const chestBaseGeo = new THREE.BoxGeometry(1.05, 0.55, 0.72);
  const chestLidGeo = new THREE.BoxGeometry(1.09, 0.22, 0.76);
  const chestRingGeo = new THREE.RingGeometry(0.68, 0.92, 22);
  chestRingGeo.rotateX(-Math.PI / 2);
  const chestWoodMat = new THREE.MeshStandardMaterial({ color: 0x7c2d12, roughness: 0.58, metalness: 0.22 });
  disposables.push(chestBaseGeo, chestLidGeo, chestRingGeo, chestWoodMat);

  for (const ch of layout.chests) {
    const rHex = RARITIES[ch.rarity].hex;
    const trimMat = new THREE.MeshStandardMaterial({
      color: rHex,
      emissive: rHex,
      emissiveIntensity: 0.72,
      roughness: 0.28,
      metalness: 0.6,
    });
    const ringMat = new THREE.MeshBasicMaterial({
      color: rHex,
      transparent: true,
      opacity: 0.78,
      side: THREE.DoubleSide,
    });
    disposables.push(trimMat, ringMat);

    const group = new THREE.Group();
    group.position.set(ch.x, ch.y, ch.z);
    group.rotation.y = ch.rotY;

    const base = new THREE.Mesh(chestBaseGeo, chestWoodMat);
    base.position.y = 0.28;
    base.castShadow = !isSoftwareGl;
    group.add(base);

    const lid = new THREE.Group();
    lid.position.set(0, 0.55, -0.36);
    const lidMesh = new THREE.Mesh(chestLidGeo, trimMat);
    lidMesh.position.set(0, 0.1, 0.36);
    lid.add(lidMesh);
    group.add(lid);

    const glowRing = new THREE.Mesh(chestRingGeo, ringMat);
    glowRing.position.y = 0.04;
    group.add(glowRing);

    scene.add(group);
    chestVisuals.set(ch.id, {
      id: ch.id,
      x: ch.x,
      z: ch.z,
      y: ch.y,
      rarity: ch.rarity,
      group,
      lid,
      glowRing,
      opened: false,
    });
  }

  // Loot pickup builder — unmistakable ground rarity rings, vertical rarity beacons, and floating rarity badges
  const lootRingGeo = new THREE.RingGeometry(0.46, 0.66, 24);
  lootRingGeo.rotateX(-Math.PI / 2);
  const lootDiscGeo = new THREE.CircleGeometry(0.46, 24);
  lootDiscGeo.rotateX(-Math.PI / 2);
  const lootBeamGeo = new THREE.CylinderGeometry(0.055, 0.3, 1, 12, 1, true);
  lootBeamGeo.translate(0, 0.5, 0);
  disposables.push(lootRingGeo, lootDiscGeo, lootBeamGeo);

  const createLootVisual = (
    spawn: LootSpawn,
    origin?: { x: number; y: number; z: number },
  ): LootVisual => {
    const rarity: RarityId = spawn.rarity || "common";
    const rarityDef = RARITIES[rarity];
    const colorHex =
      spawn.kind === "shield"
        ? 0x38bdf8
        : spawn.kind === "medkit"
          ? 0x22c55e
          : spawn.kind === "bandage"
            ? 0x4ade80
            : rarityDef.hex;
    const colorCss =
      spawn.kind === "shield"
        ? "#38bdf8"
        : spawn.kind === "medkit"
          ? "#22c55e"
          : spawn.kind === "bandage"
            ? "#4ade80"
            : rarityDef.color;

    const itemGeos: THREE.BufferGeometry[] = [];
    const itemMats: THREE.Material[] = [];
    const itemTextures: THREE.Texture[] = [];
    let vmDispose: (() => void) | null = null;

    const ringMat = new THREE.MeshBasicMaterial({
      color: colorHex,
      transparent: true,
      opacity: 0.94,
      side: THREE.DoubleSide,
    });
    const discMat = new THREE.MeshBasicMaterial({
      color: colorHex,
      transparent: true,
      opacity: 0.28,
      side: THREE.DoubleSide,
      depthWrite: false,
    });

    const beamHeight =
      spawn.kind !== "weapon"
        ? 1.5
        : rarity === "prismatic"
          ? 3.9
          : rarity === "specialised"
            ? 3.1
            : rarity === "legendary"
              ? 2.7
              : rarity === "rare"
                ? 2.15
                : 1.45;
    const baseBeamOpacity =
      spawn.kind !== "weapon"
        ? 0.22
        : rarity === "prismatic"
          ? 0.56
          : rarity === "specialised"
            ? 0.42
            : rarity === "legendary"
              ? 0.36
              : rarity === "rare"
                ? 0.28
                : 0.16;

    const beamMat = new THREE.MeshBasicMaterial({
      color: colorHex,
      transparent: true,
      opacity: baseBeamOpacity,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    itemMats.push(ringMat, discMat, beamMat);

    const group = new THREE.Group();
    const ox = origin ? origin.x : spawn.x;
    const oy = origin ? origin.y : spawn.y;
    const oz = origin ? origin.z : spawn.z;
    group.position.set(ox, oy, oz);

    const itemGroup = new THREE.Group();
    itemGroup.position.y = 0.56;

    let topTag = "HEAL";
    let itemTitle = "ITEM";

    if (spawn.kind === "shield") {
      topTag = "SHIELD +50";
      itemTitle = "SHIELD POTION";
      const glassMat = new THREE.MeshStandardMaterial({
        color: 0x0284c7,
        emissive: 0x0ea5e9,
        emissiveIntensity: 0.55,
        roughness: 0.14,
        metalness: 0.25,
        transparent: true,
        opacity: 0.9,
      });
      const coreMat = new THREE.MeshStandardMaterial({
        color: 0x38bdf8,
        emissive: 0x7dd3fc,
        emissiveIntensity: 0.95,
        roughness: 0.2,
      });
      const corkMat = new THREE.MeshStandardMaterial({
        color: 0xb45309,
        roughness: 0.78,
        metalness: 0.05,
      });
      const bodyGeo = new THREE.CylinderGeometry(0.16, 0.21, 0.34, 12);
      const coreGeo = new THREE.CylinderGeometry(0.11, 0.15, 0.24, 10);
      const neckGeo = new THREE.CylinderGeometry(0.068, 0.13, 0.11, 10);
      const corkGeo = new THREE.CylinderGeometry(0.075, 0.068, 0.075, 10);
      itemGeos.push(bodyGeo, coreGeo, neckGeo, corkGeo);
      itemMats.push(glassMat, coreMat, corkMat);

      const body = new THREE.Mesh(bodyGeo, glassMat);
      const core = new THREE.Mesh(coreGeo, coreMat);
      core.position.y = -0.02;
      const neck = new THREE.Mesh(neckGeo, glassMat);
      neck.position.y = 0.22;
      const cork = new THREE.Mesh(corkGeo, corkMat);
      cork.position.y = 0.3;
      itemGroup.add(body, core, neck, cork);
    } else if (spawn.kind === "medkit") {
      topTag = "HEAL +75 HP";
      itemTitle = "MEDKIT";
      const caseMat = new THREE.MeshStandardMaterial({
        color: 0xf8fafc,
        roughness: 0.36,
        metalness: 0.12,
      });
      const trimMat = new THREE.MeshStandardMaterial({
        color: 0x16a34a,
        emissive: 0x22c55e,
        emissiveIntensity: 0.35,
        roughness: 0.38,
      });
      const crossMat = new THREE.MeshStandardMaterial({
        color: 0xef4444,
        emissive: 0xdc2626,
        emissiveIntensity: 0.45,
        roughness: 0.35,
      });
      const handleMat = new THREE.MeshStandardMaterial({
        color: 0x1e293b,
        roughness: 0.5,
        metalness: 0.5,
      });
      const boxGeo = new THREE.BoxGeometry(0.46, 0.24, 0.34);
      const stripeGeo = new THREE.BoxGeometry(0.475, 0.065, 0.355);
      const handleGeo = new THREE.BoxGeometry(0.18, 0.055, 0.06);
      const crossHGeo = new THREE.BoxGeometry(0.18, 0.025, 0.055);
      const crossVGeo = new THREE.BoxGeometry(0.055, 0.025, 0.18);
      itemGeos.push(boxGeo, stripeGeo, handleGeo, crossHGeo, crossVGeo);
      itemMats.push(caseMat, trimMat, crossMat, handleMat);

      const box = new THREE.Mesh(boxGeo, caseMat);
      const stripe = new THREE.Mesh(stripeGeo, trimMat);
      const handle = new THREE.Mesh(handleGeo, handleMat);
      handle.position.y = 0.145;
      const crossH = new THREE.Mesh(crossHGeo, crossMat);
      crossH.position.y = 0.125;
      const crossV = new THREE.Mesh(crossVGeo, crossMat);
      crossV.position.y = 0.125;
      itemGroup.add(box, stripe, handle, crossH, crossV);
    } else if (spawn.kind === "bandage") {
      topTag = "HEAL +25 HP";
      itemTitle = "BANDAGES";
      const gauzeMat = new THREE.MeshStandardMaterial({
        color: 0xf1f5f9,
        roughness: 0.72,
        metalness: 0.04,
      });
      const bandMat = new THREE.MeshStandardMaterial({
        color: 0xef4444,
        emissive: 0xdc2626,
        emissiveIntensity: 0.35,
        roughness: 0.4,
      });
      const rollGeo = new THREE.CylinderGeometry(0.11, 0.11, 0.28, 12);
      const wrapGeo = new THREE.CylinderGeometry(0.116, 0.116, 0.08, 12);
      const coreGeo = new THREE.CylinderGeometry(0.045, 0.045, 0.29, 8);
      const coreMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.6 });
      itemGeos.push(rollGeo, wrapGeo, coreGeo);
      itemMats.push(gauzeMat, bandMat, coreMat);

      const r1 = new THREE.Mesh(rollGeo, gauzeMat);
      r1.rotation.z = Math.PI / 2;
      r1.position.set(0, 0.06, -0.07);
      const b1 = new THREE.Mesh(wrapGeo, bandMat);
      b1.rotation.z = Math.PI / 2;
      b1.position.set(0, 0.06, -0.07);
      const c1 = new THREE.Mesh(coreGeo, coreMat);
      c1.rotation.z = Math.PI / 2;
      c1.position.set(0, 0.06, -0.07);

      const r2 = new THREE.Mesh(rollGeo, gauzeMat);
      r2.rotation.z = Math.PI / 2;
      r2.position.set(0.02, -0.05, 0.09);
      const b2 = new THREE.Mesh(wrapGeo, bandMat);
      b2.rotation.z = Math.PI / 2;
      b2.position.set(0.02, -0.05, 0.09);
      itemGroup.add(r1, b1, c1, r2, b2);
    } else {
      const wDef = WEAPONS[spawn.weaponId || "scar"];
      topTag = rarityDef.label.toUpperCase();
      itemTitle = wDef.name.toUpperCase();
      const bodyMat = new THREE.MeshStandardMaterial({
        color: colorHex,
        emissive: colorHex,
        emissiveIntensity: 0.28,
        roughness: 0.3,
        metalness: 0.56,
      });
      itemMats.push(bodyMat);
      const vm = buildWeaponViewmodel(spawn.weaponId || "scar", rarity, bodyMat);
      vm.muzzleFlash.visible = false;
      vm.group.scale.setScalar(1.12);
      vm.group.position.set(0, 0, 0.12);
      vm.group.rotation.set(0.16, Math.PI * 0.25, 0.24);
      itemGroup.add(vm.group);
      vmDispose = vm.dispose;
    }

    group.add(itemGroup);

    const ring = new THREE.Mesh(lootRingGeo, ringMat);
    ring.position.y = 0.04;
    group.add(ring);

    const disc = new THREE.Mesh(lootDiscGeo, discMat);
    disc.position.y = 0.035;
    group.add(disc);

    const beam = new THREE.Mesh(lootBeamGeo, beamMat);
    beam.position.y = 0.04;
    beam.scale.set(1, beamHeight, 1);
    group.add(beam);

    // Floating crisp rarity + weapon billboard sprite above every dropped item
    const labelTex = makeLootLabelTexture(topTag, itemTitle, colorCss);
    const labelMat = new THREE.SpriteMaterial({
      map: labelTex,
      transparent: true,
      depthWrite: false,
    });
    itemTextures.push(labelTex);
    itemMats.push(labelMat);
    const label = new THREE.Sprite(labelMat);
    label.position.set(0, 1.38, 0);
    label.scale.set(1.55, 0.47, 1);
    group.add(label);

    scene.add(group);
    return {
      id: spawn.id,
      spawn,
      group,
      itemGroup,
      ring,
      beam,
      label,
      baseBeamOpacity,
      spawnedAt: performance.now(),
      originX: ox,
      originY: oy,
      originZ: oz,
      dispose: () => {
        if (vmDispose) vmDispose();
        itemGeos.forEach((g) => g.dispose());
        itemMats.forEach((m) => m.dispose());
        itemTextures.forEach((t) => t.dispose());
      },
    };
  };

  const removeLootVisual = (loot: LootVisual) => {
    scene.remove(loot.group);
    loot.dispose();
  };

  // Shrinking Storm Cylinder
  const stormGeo = new THREE.CylinderGeometry(1, 1, 60, 48, 1, true);
  const stormMat = new THREE.MeshBasicMaterial({
    color: 0xa855f7,
    transparent: true,
    opacity: 0.24,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  disposables.push(stormGeo, stormMat);
  const stormMesh = new THREE.Mesh(stormGeo, stormMat);
  stormMesh.position.set(0, 24, 0);
  stormMesh.scale.set(layout.stormStartRadius, 1, layout.stormStartRadius);
  scene.add(stormMesh);

  return {
    stormMesh,
    chestVisuals,
    createLootVisual,
    removeLootVisual,
    update: (timeSec: number, stormRadius: number) => {
      const r = Math.max(2, stormRadius);
      stormMesh.scale.set(r, 1, r);
      stormMat.opacity = 0.2 + Math.sin(timeSec * 3.5) * 0.04;

      if (oceanTex) {
        oceanTex.offset.x = (timeSec * 0.015) % 1;
        oceanTex.offset.y = (timeSec * 0.01) % 1;
      }
      if (lighthouseBeam) {
        lighthouseBeam.rotation.y = timeSec * 0.55;
      }
      if (snowPoints && snowBasePositions) {
        const attr = snowPoints.geometry.attributes.position as THREE.BufferAttribute;
        const arr = attr.array as Float32Array;
        const count = snowBasePositions.length / 3;
        for (let i = 0; i < count; i++) {
          const bx = snowBasePositions[i * 3];
          const by = snowBasePositions[i * 3 + 1];
          const bz = snowBasePositions[i * 3 + 2];
          arr[i * 3] = bx + Math.sin(timeSec * 0.65 + i) * 0.9;
          arr[i * 3 + 1] = 24 - (((24 - by) + timeSec * 2.2) % 24);
          arr[i * 3 + 2] = bz + Math.cos(timeSec * 0.55 + i * 0.7) * 0.9;
        }
        attr.needsUpdate = true;
      }

      for (let i = 0; i < animatedPadRings.length; i++) {
        const ring = animatedPadRings[i];
        const s = 1 + Math.sin(timeSec * 4.5 + i) * 0.08;
        ring.scale.set(s, s, 1);
      }

      for (const ch of chestVisuals.values()) {
        if (ch.opened) {
          ch.lid.rotation.x = THREE.MathUtils.lerp(ch.lid.rotation.x, -1.35, 0.14);
          ch.glowRing.visible = false;
        } else {
          ch.glowRing.scale.setScalar(1 + Math.sin(timeSec * 4) * 0.06);
        }
      }
    },
    dispose: () => {
      disposables.forEach((d) => d.dispose());
    },
  };
}
