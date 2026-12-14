import React, { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { Volume2, VolumeX, LogOut, Shield, Heart, Crosshair } from "lucide-react";
import {
  MAPS,
  MapId,
  RARITIES,
  RarityId,
  RoyaleMode,
  WEAPONS,
  WEAPON_LIST,
  WeaponId,
  computeWeaponStats,
  createSeededRng,
  pickWeaponForRarity,
  rollRarity,
} from "@/lib/royaleData";
import {
  LootSpawn,
  hasLineOfSight,
  generateMapLayout,
  raycastCollidersDistance,
  resolveCircleCollision,
} from "@/lib/royaleLayout";
import {
  CharacterModelHandle,
  LootVisual,
  WrapDescriptor,
  buildArenaScene,
  buildCharacterModel,
  buildWeaponViewmodel,
  createWrapMaterial,
  detectSoftwareGl,
} from "@/lib/royale3d";
import {
  DEFAULT_PAINTBALL_SKIN,
  PAINTBALL_SKINS,
  PaintballSkinDef,
} from "@/lib/royaleSkins";

export interface WeaponSlotItem {
  weaponId: WeaponId;
  rarity: RarityId;
  ammo: number;
}

export interface KillFeedEntry {
  id: string;
  killer: string;
  victim: string;
  weaponName: string;
  rarity: RarityId;
  headshot?: boolean;
  ts: number;
}

export interface RemoteActorState {
  id: string;
  name: string;
  teamId: number;
  isBot: boolean;
  x: number;
  y: number;
  z: number;
  yaw: number;
  hp: number;
  shield: number;
  alive: boolean;
  weaponId: WeaponId;
  rarity: RarityId;
  wrap?: WrapDescriptor;
  skin?: PaintballSkinDef;
}

export interface OnlineArenaSnapshot {
  actors: RemoteActorState[];
  openedChests: string[];
  loot: LootSpawn[];
  stormRadius: number;
  stormTargetRadius: number;
  aliveCount: number;
  teamsAlive: number;
  totalPlayers?: number;
  yourPlacement?: number;
  yourHp: number;
  yourShield: number;
  yourAlive: boolean;
  yourKills: number;
  yourDamage: number;
  placement?: number;
  winnerText?: string;
  killFeed?: KillFeedEntry[];
}

export interface ArenaMatchResult {
  won: boolean;
  placement: number;
  totalPlayers: number;
  kills: number;
  damage: number;
  survivalSec: number;
  score: number;
  mapId: MapId;
  mode: RoyaleMode;
}

export interface OnlineArenaCallbacks {
  myId: string;
  myTeamId: number;
  initialSpawn: { x: number; z: number; y: number; yaw: number };
  snapshotRef: React.MutableRefObject<OnlineArenaSnapshot | null>;
  onSendPose: (pose: {
    x: number;
    y: number;
    z: number;
    yaw: number;
    pitch: number;
    weaponId: WeaponId;
    rarity: RarityId;
  }) => void;
  onShootEvent: (ev: {
    weaponId: WeaponId;
    rarity: RarityId;
    targetId?: string;
    headshot?: boolean;
    damage?: number;
    ox: number;
    oy: number;
    oz: number;
    tx: number;
    ty: number;
    tz: number;
  }) => void;
  onOpenChest: (chestId: string) => void;
  onPickupLoot: (lootId: string) => void;
  onUseConsumable: (kind: "shield" | "medkit" | "bandage") => void;
}

export interface OnlineMatchResult {
  won: boolean;
  placement: number;
  totalPlayers: number;
  kills: number;
  damage: number;
  coins_awarded: number;
  xp_awarded: number;
}

interface Royale3DArenaProps {
  mapId: MapId;
  mapSeed: number;
  mode: RoyaleMode;
  botCount: number; // used in offline mode
  wrapItem?: WrapDescriptor | null;
  playerSkin?: PaintballSkinDef | null;
  playerName: string;
  online?: OnlineArenaCallbacks;
  onlineMatchResult?: OnlineMatchResult | null;
  onExit: () => void;
  onQuickRedrop?: () => void;
  onMatchEnd: (result: ArenaMatchResult) => void;
}

const MAX_SLOTS = 4;
const PLAYER_EYE_HEIGHT = 1.66;
const CROUCH_EYE_HEIGHT = 1.12;
const GRAVITY = 22;

// Shared Web Audio synth for crisp lightweight Paintball marker SFX
let sharedCtx: AudioContext | null = null;
function playGunSfx(
  kind: "ar" | "shotgun" | "smg" | "sniper" | "pistol" | "hit" | "headshot" | "chest" | "heal" | "reload",
  enabled: boolean,
) {
  if (!enabled || typeof window === "undefined") return;
  try {
    const AudioCtor =
      window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!sharedCtx) sharedCtx = new AudioCtor();
    if (sharedCtx.state === "suspended") sharedCtx.resume().catch(() => {});
    const ctx = sharedCtx;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);

    if (kind === "headshot") {
      osc.type = "triangle";
      osc.frequency.setValueAtTime(1180, now);
      osc.frequency.exponentialRampToValueAtTime(1720, now + 0.08);
      gain.gain.setValueAtTime(0.16, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
      osc.start(now);
      osc.stop(now + 0.14);
      return;
    }
    if (kind === "hit") {
      osc.type = "sine";
      osc.frequency.setValueAtTime(640, now);
      osc.frequency.exponentialRampToValueAtTime(290, now + 0.065);
      gain.gain.setValueAtTime(0.11, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
      osc.start(now);
      osc.stop(now + 0.07);
      return;
    }
    if (kind === "chest") {
      osc.type = "triangle";
      osc.frequency.setValueAtTime(520, now);
      osc.frequency.setValueAtTime(780, now + 0.08);
      osc.frequency.setValueAtTime(1040, now + 0.16);
      gain.gain.setValueAtTime(0.12, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.34);
      osc.start(now);
      osc.stop(now + 0.35);
      return;
    }
    if (kind === "heal" || kind === "reload") {
      osc.type = "sine";
      osc.frequency.setValueAtTime(kind === "heal" ? 420 : 320, now);
      osc.frequency.exponentialRampToValueAtTime(kind === "heal" ? 760 : 540, now + 0.14);
      gain.gain.setValueAtTime(0.1, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
      osc.start(now);
      osc.stop(now + 0.18);
      return;
    }

    // Pneumatic paintball marker "thwip / pop"
    osc.type = kind === "sniper" || kind === "shotgun" ? "triangle" : "sine";
    const startFreq =
      kind === "sniper" ? 360 : kind === "shotgun" ? 260 : kind === "smg" ? 440 : kind === "pistol" ? 390 : 340;
    const dur = kind === "sniper" ? 0.13 : kind === "shotgun" ? 0.11 : 0.065;
    osc.frequency.setValueAtTime(startFreq, now);
    osc.frequency.exponentialRampToValueAtTime(92, now + dur);
    gain.gain.setValueAtTime(kind === "sniper" ? 0.17 : 0.13, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
    osc.start(now);
    osc.stop(now + dur);
  } catch {
    // ignore Web Audio errors
  }
}

interface TracerBeam {
  mesh: THREE.Line;
  expiresAt: number;
}

interface PaintballBolt {
  mesh: THREE.Mesh;
  x1: number;
  y1: number;
  z1: number;
  x2: number;
  y2: number;
  z2: number;
  startedAt: number;
  durationMs: number;
}

interface PaintSplatDecal {
  mesh: THREE.Mesh;
  expiresAt: number;
}

interface RawDamagePopup {
  id: number;
  worldX: number;
  worldY: number;
  worldZ: number;
  amount: number;
  isHeadshot: boolean;
  isShield: boolean;
  createdAt: number;
}

interface ScreenDamagePopup {
  id: number;
  x: number;
  y: number;
  amount: number;
  isHeadshot: boolean;
  isShield: boolean;
  alpha: number;
}

interface ScreenEnemyTag {
  id: string;
  name: string;
  x: number;
  y: number;
  hp: number;
  shield: number;
  dist: number;
}

// Pre-allocated math objects for render loop zero-GC raycasting
const _rayOrigin = new THREE.Vector3();
const _rayDir = new THREE.Vector3();
const _raycaster = new THREE.Raycaster();
const _euler = new THREE.Euler(0, 0, 0, "YXZ");
const _tmpVec = new THREE.Vector3();
const _projVec = new THREE.Vector3();

const TEAM_COLORS = [0x38bdf8, 0xf97316, 0xec4899, 0xa855f7, 0x22c55e, 0xeab308, 0xef4444, 0x6366f1];

export default function Royale3DArena({
  mapId,
  mapSeed,
  mode,
  botCount,
  wrapItem,
  playerSkin,
  playerName,
  online,
  onlineMatchResult,
  onExit,
  onQuickRedrop,
  onMatchEnd,
}: Royale3DArenaProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const minimapRef = useRef<HTMLCanvasElement | null>(null);

  const [readyToDrop, setReadyToDrop] = useState(false);
  const readyToDropRef = useRef(false);
  const beginDropRef = useRef<(() => void) | null>(null);

  const [locked, setLocked] = useState(false);
  const [muted, setMuted] = useState(false);
  const [sensitivity, setSensitivity] = useState(1.0);
  const [aimAssist, setAimAssist] = useState<boolean>(() => {
    try {
      return localStorage.getItem("eb_royale_aa") !== "0";
    } catch {
      return true;
    }
  });
  const mutedRef = useRef(false);
  const sensRef = useRef(1.0);
  const aimAssistRef = useRef(aimAssist);

  useEffect(() => {
    mutedRef.current = muted;
  }, [muted]);

  useEffect(() => {
    sensRef.current = sensitivity;
  }, [sensitivity]);

  useEffect(() => {
    aimAssistRef.current = aimAssist;
    try {
      localStorage.setItem("eb_royale_aa", aimAssist ? "1" : "0");
    } catch {
      // ignore
    }
  }, [aimAssist]);

  const [damagePopups, setDamagePopups] = useState<ScreenDamagePopup[]>([]);
  const [enemyTags, setEnemyTags] = useState<ScreenEnemyTag[]>([]);
  const [splatSummary, setSplatSummary] = useState<ArenaMatchResult | null>(null);
  const [victorySummary, setVictorySummary] = useState<ArenaMatchResult | null>(null);
  const [spectatingMode, setSpectatingMode] = useState(false);

  // Lightweight HUD state updated cleanly on meaningful changes / 15Hz throttle
  const [hud, setHud] = useState({
    hp: 100,
    shield: 50,
    alive: true,
    aliveCount: botCount + 1,
    teamsAlive: mode === "duo" ? Math.ceil((botCount + 1) / 2) : botCount + 1,
    totalPlayers: botCount + 1,
    placement: 0,
    kills: 0,
    damage: 0,
    stormRadius: MAPS[mapId].stormStartRadius,
    inStorm: false,
    slots: [{ weaponId: "cougar" as WeaponId, rarity: "common" as RarityId, ammo: 14 }] as WeaponSlotItem[],
    activeSlot: 0,
    shieldsCount: 1,
    medkitsCount: 0,
    bandagesCount: 2,
    reloadingUntil: 0,
    ads: false,
    aaActive: false,
    interactPrompt: "",
    interactColor: "#fbbf24",
    healBanner: "",
    healFlash: 0,
    hitMarker: "" as "" | "body" | "head",
    damageFlash: 0,
    spectatingName: "",
    killedBy: "",
    killedWeapon: "",
    killFeed: [] as KillFeedEntry[],
    bannerText: "",
    stunned: false,
  });

  const matchEndedRef = useRef(false);
  const splatRecordedRef = useRef(false);
  const victoryRecordedRef = useRef(false);
  const onMatchEndRef = useRef(onMatchEnd);
  onMatchEndRef.current = onMatchEnd;

  useEffect(() => {
    if (!onlineMatchResult) return;
    if (document.pointerLockElement) {
      try {
        document.exitPointerLock();
      } catch {
        // ignore
      }
    }
    if (onlineMatchResult.won) {
      playGunSfx("chest", !mutedRef.current);
    }
  }, [onlineMatchResult]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    matchEndedRef.current = false;
    splatRecordedRef.current = false;
    victoryRecordedRef.current = false;
    setSplatSummary(null);
    setVictorySummary(null);
    setSpectatingMode(false);
    const activeSkin = playerSkin || DEFAULT_PAINTBALL_SKIN;
    const isSoftwareGl = detectSoftwareGl();
    const mapDef = MAPS[mapId];
    const layout = generateMapLayout(mapId, mapSeed);
    const rng = createSeededRng(mapSeed ^ 0x9e3779b9);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: "high-performance",
    });
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(container.clientWidth || 900, container.clientHeight || 540);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.innerHTML = "";
    container.appendChild(renderer.domElement);

    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(
      76,
      (container.clientWidth || 900) / (container.clientHeight || 540),
      0.1,
      260,
    );
    scene.add(camera);

    const arenaHandle = buildArenaScene(scene, renderer, layout, isSoftwareGl, maxAniso);

    // Player Paintball Wrap material (applies to ALL markers in offline + online games!)
    const { material: playerWrapMat, texture: playerWrapTex } = createWrapMaterial(wrapItem, maxAniso);
    const extraWrapEntries: Array<{ mat: THREE.MeshStandardMaterial; tex: THREE.CanvasTexture }> = [];

    // First-person Viewmodel attached to camera
    const viewmodelAnchor = new THREE.Group();
    camera.add(viewmodelAnchor);
    let currentVm: ReturnType<typeof buildWeaponViewmodel> | null = null;
    let currentVmKey = "";

    const ensureViewmodel = (weaponId: WeaponId, rarity: RarityId) => {
      const key = `${weaponId}:${rarity}:${activeSkin.id}:${activeSkin.suitColor}`;
      if (key === currentVmKey && currentVm) return;
      if (currentVm) {
        viewmodelAnchor.remove(currentVm.group);
        currentVm.dispose();
      }
      currentVm = buildWeaponViewmodel(weaponId, rarity, playerWrapMat, activeSkin);
      viewmodelAnchor.add(currentVm.group);
      currentVmKey = key;
    };

    // Player state
    const spawn = online?.initialSpawn || layout.spawnPoints[0] || { x: 0, z: 12, y: 0, yaw: 0 };
    const pState = {
      x: spawn.x,
      z: spawn.z,
      y: spawn.y,
      vy: 0,
      yaw: spawn.yaw,
      pitch: 0,
      onGround: true,
      crouching: false,
      hp: 100,
      shield: 50,
      alive: true,
      kills: 0,
      damage: 0,
      slots: [
        {
          weaponId: "cougar" as WeaponId,
          rarity: "common" as RarityId,
          ammo: computeWeaponStats("cougar", "common").magSize,
        },
      ] as WeaponSlotItem[],
      activeSlot: 0,
      shieldsCount: 1,
      medkitsCount: 0,
      bandagesCount: 2,
      reloadingUntil: 0,
      reloadTargetSlot: -1,
      nextFireAt: 0,
      burstRemaining: 0,
      burstNextAt: 0,
      ads: false,
      adsBlend: 0,
      recoilKick: 0,
      muzzleFlashUntil: 0,
      walkPhase: 0,
      hitMarkerUntil: 0,
      hitMarkerKind: "" as "" | "body" | "head",
      damageFlashUntil: 0,
      healFlashUntil: 0,
      healBannerUntil: 0,
      healBannerText: "",
      dropGraceUntil: 0,
      stunnedUntil: 0,
      slowFactor: 1,
      killedBy: "",
      killedWeapon: "",
    };

    ensureViewmodel("cougar", "common");

    // Loot state (passes chest origin so chest drops burst out visually)
    const lootVisuals = new Map<string, LootVisual>();
    const syncLootList = (list: LootSpawn[]) => {
      const keepIds = new Set(list.map((l) => l.id));
      for (const [id, vis] of lootVisuals.entries()) {
        if (!keepIds.has(id)) {
          arenaHandle.removeLootVisual(vis);
          lootVisuals.delete(id);
        }
      }
      for (const item of list) {
        if (!lootVisuals.has(item.id)) {
          let origin: { x: number; y: number; z: number } | undefined;
          if (item.id.startsWith("chest_w_") || item.id.startsWith("chest_c_")) {
            const chestId = item.id.slice(8);
            const ch = arenaHandle.chestVisuals.get(chestId);
            if (ch) origin = { x: ch.x, y: ch.y + 0.55, z: ch.z };
          }
          lootVisuals.set(item.id, arenaHandle.createLootVisual(item, origin));
        }
      }
    };

    const rawDamagePopups: RawDamagePopup[] = [];
    let popupSeq = 1;

    let offlineLoot: LootSpawn[] = [...layout.initialLoot];
    const offlineOpenedChests = new Set<string>();
    if (!online) {
      syncLootList(offlineLoot);
    }

    // Bots / Actors setup
    interface OfflineBot {
      id: string;
      name: string;
      teamId: number;
      isTeammate: boolean;
      x: number;
      y: number;
      vy: number;
      z: number;
      yaw: number;
      hp: number;
      shield: number;
      alive: boolean;
      weaponId: WeaponId;
      rarity: RarityId;
      nextFireAt: number;
      stunnedUntil: number;
      slowFactor: number;
      strafeDir: number;
      strafeFlipAt: number;
      roamX: number;
      roamZ: number;
      roamFlipAt: number;
      walkPhase: number;
      model: CharacterModelHandle;
    }

    const offlineBots: OfflineBot[] = [];
    const remoteModels = new Map<
      string,
      {
        actor: RemoteActorState;
        model: CharacterModelHandle;
        wrapKey: string;
        walkPhase: number;
        lastX: number;
        lastZ: number;
      }
    >();

    const BOT_NAMES = [
      "Vortex",
      "Nova",
      "Ghost",
      "Apex",
      "Blaze",
      "Kestrel",
      "Riptide",
      "Cinder",
      "Maverick",
      "Sable",
      "Zenith",
      "Talon",
    ];

    if (!online) {
      const totalBots = Math.max(1, botCount);
      for (let i = 0; i < totalBots; i++) {
        const isMate = mode === "duo" && i === 0;
        const sp = layout.spawnPoints[(i + 1) % layout.spawnPoints.length];
        const teamId = isMate ? 0 : mode === "duo" ? Math.ceil(i / 2) : i + 1;
        const wPool = WEAPON_LIST;
        const startWeapon = isMate
          ? "scar"
          : wPool[Math.floor(rng() * wPool.length)].id;
        const startRarity = isMate ? "rare" : rollRarity(rng);
        const bodyHex = TEAM_COLORS[teamId % TEAM_COLORS.length];
        const botSkin = isMate ? activeSkin : PAINTBALL_SKINS[(i + 1) % 13];
        const model = buildCharacterModel(bodyHex, isMate, isMate ? playerWrapMat : undefined, botSkin);
        model.group.position.set(sp.x, sp.y, sp.z);
        model.group.rotation.y = sp.yaw;
        model.bodyMesh.userData.actorId = `bot_${i}`;
        model.headMesh.userData.actorId = `bot_${i}`;
        model.bodyMesh.userData.isHead = false;
        model.headMesh.userData.isHead = true;
        scene.add(model.group);

        offlineBots.push({
          id: `bot_${i}`,
          name: isMate ? `${BOT_NAMES[0]} [DUO]` : `${BOT_NAMES[(i + 1) % BOT_NAMES.length]} [CPU]`,
          teamId,
          isTeammate: isMate,
          x: sp.x + (isMate ? 2.2 : 0),
          y: sp.y,
          vy: 0,
          z: sp.z,
          yaw: sp.yaw,
          hp: 100,
          shield: isMate ? 50 : 35,
          alive: true,
          weaponId: startWeapon,
          rarity: startRarity,
          nextFireAt: performance.now() + 2400 + rng() * 1400,
          stunnedUntil: 0,
          slowFactor: 1,
          strafeDir: rng() > 0.5 ? 1 : -1,
          strafeFlipAt: performance.now() + 2000,
          roamX: (rng() - 0.5) * layout.arenaRadius * 0.7,
          roamZ: (rng() - 0.5) * layout.arenaRadius * 0.7,
          roamFlipAt: performance.now() + 3000,
          walkPhase: 0,
          model,
        });
      }
    }

    // Paintball Tracers, Flying Paintballs & Wall/Ground Paint Splats
    const tracers: TracerBeam[] = [];
    const paintballs: PaintballBolt[] = [];
    const paintSplats: PaintSplatDecal[] = [];
    const sharedPaintballGeo = new THREE.SphereGeometry(0.082, 8, 6);
    const sharedSplatGeo = new THREE.CircleGeometry(0.32, 10);

    const spawnPaintSplat = (x: number, y: number, z: number, colorHex: number) => {
      const mat = new THREE.MeshBasicMaterial({
        color: colorHex,
        transparent: true,
        opacity: 0.88,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const splat = new THREE.Mesh(sharedSplatGeo, mat);
      splat.position.set(x, Math.max(layout.groundHeightAt(x, z) + 0.04, y), z);
      splat.lookAt(camera.position);
      splat.rotation.z = Math.random() * Math.PI * 2;
      scene.add(splat);
      paintSplats.push({ mesh: splat, expiresAt: performance.now() + 6500 });
      while (paintSplats.length > 48) {
        const old = paintSplats.shift()!;
        scene.remove(old.mesh);
        (old.mesh.material as THREE.Material).dispose();
      }
    };

    const spawnTracer = (
      x1: number,
      y1: number,
      z1: number,
      x2: number,
      y2: number,
      z2: number,
      colorHex: number,
      showSplat = true,
    ) => {
      const nowT = performance.now();
      const geo = new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(x1, y1, z1),
        new THREE.Vector3(x2, y2, z2),
      ]);
      const mat = new THREE.LineBasicMaterial({ color: colorHex, transparent: true, opacity: 0.65 });
      const line = new THREE.Line(geo, mat);
      scene.add(line);
      tracers.push({ mesh: line, expiresAt: nowT + 85 });

      const pbMat = new THREE.MeshBasicMaterial({ color: colorHex });
      const pbMesh = new THREE.Mesh(sharedPaintballGeo, pbMat);
      pbMesh.position.set(x1, y1, z1);
      scene.add(pbMesh);
      const dist = Math.hypot(x2 - x1, y2 - y1, z2 - z1);
      const durationMs = Math.max(40, Math.min(260, (dist / 135) * 1000));
      paintballs.push({
        mesh: pbMesh,
        x1,
        y1,
        z1,
        x2,
        y2,
        z2,
        startedAt: nowT,
        durationMs,
      });

      if (showSplat) {
        const back = dist > 0.25 ? 0.06 / dist : 0;
        spawnPaintSplat(
          x2 - (x2 - x1) * back,
          y2 - (y2 - y1) * back,
          z2 - (z2 - z1) * back,
          colorHex,
        );
      }
    };

    const killFeedRef: KillFeedEntry[] = [];
    const pushKillFeed = (killer: string, victim: string, weaponName: string, rarity: RarityId, headshot?: boolean) => {
      killFeedRef.unshift({
        id: `${Date.now()}_${Math.random()}`,
        killer,
        victim,
        weaponName,
        rarity,
        headshot,
        ts: Date.now(),
      });
      if (killFeedRef.length > 5) killFeedRef.length = 5;
    };

    // Input listeners
    const keys = new Set<string>();
    let mouseDown = false;
    let spectatingBotId = "";

    const handleKeyDown = (e: KeyboardEvent) => {
      const code = e.code;
      keys.add(code);
      if (["Space", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(code)) {
        if (document.pointerLockElement === renderer.domElement) e.preventDefault();
      }
      if (!pState.alive || !readyToDropRef.current) return;

      if (code === "Digit1") selectSlot(0);
      else if (code === "Digit2") selectSlot(1);
      else if (code === "Digit3") selectSlot(2);
      else if (code === "Digit4") selectSlot(3);
      else if (code === "KeyQ") selectSlot((pState.activeSlot + 1) % Math.max(1, pState.slots.length));
      else if (code === "KeyR") startReload();
      else if (code === "KeyE") tryInteract();
      else if (code === "KeyF") tryConsumable("auto");
      else if (code === "Digit5" || code === "KeyG") tryConsumable("shield");
      else if (code === "Digit6" || code === "KeyH") tryConsumable("medheal");
      else if (code === "KeyC") pState.crouching = !pState.crouching;
      else if (code === "KeyV") pState.ads = !pState.ads;
      else if (code === "KeyX") setAimAssist((a) => !a);
      else if (code === "KeyP") {
        if (document.pointerLockElement === renderer.domElement) {
          try {
            document.exitPointerLock();
          } catch {
            // ignore
          }
        }
      } else if (code === "Space" && pState.onGround) {
        pState.vy = 7.6;
        pState.onGround = false;
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      keys.delete(e.code);
    };

    const handleMouseMove = (e: MouseEvent) => {
      if (!readyToDropRef.current || document.pointerLockElement !== renderer.domElement || !pState.alive) return;
      const scopeFactor =
        pState.ads && WEAPONS[pState.slots[pState.activeSlot]?.weaponId || "scar"].hasScope
          ? 0.36
          : pState.ads
            ? 0.62
            : 1.0;
      const mult = 0.0021 * sensRef.current * scopeFactor;
      pState.yaw -= e.movementX * mult;
      pState.pitch = Math.max(-1.42, Math.min(1.42, pState.pitch - e.movementY * mult));
    };

    const handleMouseDown = (e: MouseEvent) => {
      if (!readyToDropRef.current) return;
      if (e.button === 2) {
        e.preventDefault();
        if (pState.alive) pState.ads = true;
        return;
      }
      if (e.button !== 0) return;
      if (document.pointerLockElement !== renderer.domElement) {
        try {
          renderer.domElement.requestPointerLock();
        } catch {
          // ignore
        }
        return;
      }
      mouseDown = true;
      if (pState.alive) tryFire(true);
    };

    const handleMouseUp = (e: MouseEvent) => {
      if (e.button === 2) pState.ads = false;
      if (e.button === 0) mouseDown = false;
    };

    const handleWindowBlur = () => {
      keys.clear();
      mouseDown = false;
      pState.ads = false;
    };

    const handleWheel = (e: WheelEvent) => {
      if (!readyToDropRef.current || !pState.alive || pState.slots.length <= 1) return;
      const dir = e.deltaY > 0 ? 1 : -1;
      selectSlot((pState.activeSlot + dir + pState.slots.length) % pState.slots.length);
    };

    const handleContextMenu = (e: MouseEvent) => {
      e.preventDefault();
    };

    const handlePointerLockChange = () => {
      const isLocked = document.pointerLockElement === renderer.domElement;
      setLocked(isLocked);
      if (!isLocked) {
        mouseDown = false;
      }
    };

    function selectSlot(idx: number) {
      if (idx < 0 || idx >= pState.slots.length) return;
      if (idx !== pState.activeSlot) {
        pState.activeSlot = idx;
        pState.reloadingUntil = 0;
        pState.burstRemaining = 0;
        pState.ads = false;
        const item = pState.slots[idx];
        ensureViewmodel(item.weaponId, item.rarity);
      }
    }

    function startReload() {
      const slot = pState.slots[pState.activeSlot];
      if (!slot || pState.reloadingUntil > 0) return;
      const stats = computeWeaponStats(slot.weaponId, slot.rarity);
      if (slot.ammo >= stats.magSize) return;
      pState.reloadingUntil = performance.now() + stats.reloadSec * 1000;
      pState.reloadTargetSlot = pState.activeSlot;
      playGunSfx("reload", !mutedRef.current);
    }

    function applyShieldHeal(): boolean {
      if (pState.shield < 100 && pState.shieldsCount > 0) {
        pState.shieldsCount -= 1;
        pState.shield = Math.min(100, pState.shield + 50);
        pState.healFlashUntil = performance.now() + 260;
        pState.healBannerUntil = performance.now() + 1400;
        pState.healBannerText = "+50 SHIELD POTION";
        playGunSfx("heal", !mutedRef.current);
        online?.onUseConsumable("shield");
        return true;
      }
      return false;
    }

    function applyHpHeal(): boolean {
      if (pState.hp >= 100) return false;
      const preferMedkit = pState.hp <= 55 ? pState.medkitsCount > 0 : pState.bandagesCount === 0 && pState.medkitsCount > 0;
      if (preferMedkit) {
        pState.medkitsCount -= 1;
        pState.hp = Math.min(100, pState.hp + 75);
        pState.healFlashUntil = performance.now() + 280;
        pState.healBannerUntil = performance.now() + 1400;
        pState.healBannerText = "+75 HP MEDKIT";
        playGunSfx("heal", !mutedRef.current);
        online?.onUseConsumable("medkit");
        return true;
      }
      if (pState.bandagesCount > 0) {
        pState.bandagesCount -= 1;
        pState.hp = Math.min(100, pState.hp + 25);
        pState.healFlashUntil = performance.now() + 240;
        pState.healBannerUntil = performance.now() + 1300;
        pState.healBannerText = "+25 HP BANDAGE";
        playGunSfx("heal", !mutedRef.current);
        online?.onUseConsumable("bandage");
        return true;
      }
      if (pState.medkitsCount > 0) {
        pState.medkitsCount -= 1;
        pState.hp = Math.min(100, pState.hp + 75);
        pState.healFlashUntil = performance.now() + 280;
        pState.healBannerUntil = performance.now() + 1400;
        pState.healBannerText = "+75 HP MEDKIT";
        playGunSfx("heal", !mutedRef.current);
        online?.onUseConsumable("medkit");
        return true;
      }
      return false;
    }

    function tryConsumable(kind: "auto" | "shield" | "medheal" = "auto") {
      if (kind === "shield") {
        applyShieldHeal();
        return;
      }
      if (kind === "medheal") {
        applyHpHeal();
        return;
      }
      // Smart auto heal: if HP is low (<= 45) prioritize HP heal, otherwise fill shield first then HP
      if (pState.hp <= 45 && (pState.medkitsCount > 0 || pState.bandagesCount > 0)) {
        if (applyHpHeal()) return;
      }
      if (applyShieldHeal()) return;
      applyHpHeal();
    }

    function awardPickedLoot(loot: LootSpawn) {
      if (loot.kind === "shield") {
        pState.shieldsCount += 1;
        pState.healBannerUntil = performance.now() + 1100;
        pState.healBannerText = "PICKED UP SHIELD POTION";
        playGunSfx("heal", !mutedRef.current);
        return;
      }
      if (loot.kind === "medkit") {
        pState.medkitsCount += 1;
        pState.healBannerUntil = performance.now() + 1100;
        pState.healBannerText = "PICKED UP MEDKIT (+75 HP)";
        playGunSfx("heal", !mutedRef.current);
        return;
      }
      if (loot.kind === "bandage") {
        pState.bandagesCount += 1;
        pState.healBannerUntil = performance.now() + 1100;
        pState.healBannerText = "PICKED UP BANDAGE (+25 HP)";
        playGunSfx("heal", !mutedRef.current);
        return;
      }
      if (!loot.weaponId) return;
      const rarity = loot.rarity || "common";
      const stats = computeWeaponStats(loot.weaponId, rarity);
      const newWeapon: WeaponSlotItem = {
        weaponId: loot.weaponId,
        rarity,
        ammo: stats.magSize,
      };
      if (pState.slots.length < MAX_SLOTS) {
        pState.slots.push(newWeapon);
        pState.activeSlot = pState.slots.length - 1;
      } else {
        pState.slots[pState.activeSlot] = newWeapon;
      }
      pState.reloadingUntil = 0;
      ensureViewmodel(newWeapon.weaponId, newWeapon.rarity);
      playGunSfx("reload", !mutedRef.current);
    }

    function findNearbyInteractable():
      | { type: "chest"; id: string; label: string; color: string }
      | { type: "loot"; loot: LootSpawn; label: string; color: string }
      | null {
      for (const ch of arenaHandle.chestVisuals.values()) {
        if (ch.opened) continue;
        if (Math.hypot(ch.x - pState.x, ch.z - pState.z) <= 2.9) {
          return {
            type: "chest",
            id: ch.id,
            label: `[E] Open ${RARITIES[ch.rarity].label} Chest`,
            color: RARITIES[ch.rarity].color,
          };
        }
      }
      let bestLoot: LootSpawn | null = null;
      let bestDist = 2.6;
      for (const vis of lootVisuals.values()) {
        const d = Math.hypot(vis.spawn.x - pState.x, vis.spawn.z - pState.z);
        if (d <= bestDist) {
          bestDist = d;
          bestLoot = vis.spawn;
        }
      }
      if (bestLoot) {
        if (bestLoot.kind === "shield") {
          return { type: "loot", loot: bestLoot, label: "[E] Shield Potion (+50)", color: "#38bdf8" };
        }
        if (bestLoot.kind === "medkit") {
          return { type: "loot", loot: bestLoot, label: "[E] Medkit (+75 HP)", color: "#22c55e" };
        }
        if (bestLoot.kind === "bandage") {
          return { type: "loot", loot: bestLoot, label: "[E] Bandage (+25 HP)", color: "#4ade80" };
        }
        const w = WEAPONS[bestLoot.weaponId || "scar"];
        const r = RARITIES[bestLoot.rarity || "common"];
        return { type: "loot", loot: bestLoot, label: `[E] Equip ${r.label} ${w.name}`, color: r.color };
      }
      return null;
    }

    function tryInteract() {
      const target = findNearbyInteractable();
      if (!target) return;

      if (target.type === "chest") {
        if (online) {
          online.onOpenChest(target.id);
          playGunSfx("chest", !mutedRef.current);
          return;
        }
        const ch = arenaHandle.chestVisuals.get(target.id);
        if (!ch || ch.opened) return;
        ch.opened = true;
        offlineOpenedChests.add(ch.id);
        playGunSfx("chest", !mutedRef.current);

        // Spawn 1 paintball gun matching chest rarity + 1 heal item nearby
        const w = pickWeaponForRarity(ch.rarity, rng);
        const ox = Math.cos(rng() * Math.PI * 2) * 1.1;
        const oz = Math.sin(rng() * Math.PI * 2) * 1.1;
        offlineLoot.push({
          id: `chest_w_${ch.id}`,
          kind: "weapon",
          weaponId: w.id,
          rarity: ch.rarity,
          x: ch.x + ox,
          z: ch.z + oz,
          y: layout.supportHeightAt(ch.x + ox, ch.z + oz, ch.y + 0.5),
        });
        const hRoll = rng();
        offlineLoot.push({
          id: `chest_c_${ch.id}`,
          kind: hRoll < 0.42 ? "shield" : hRoll < 0.74 ? "bandage" : "medkit",
          x: ch.x - ox,
          z: ch.z - oz,
          y: layout.supportHeightAt(ch.x - ox, ch.z - oz, ch.y + 0.5),
        });
        syncLootList(offlineLoot);
        return;
      }

      if (target.type === "loot") {
        if (online) {
          awardPickedLoot(target.loot);
          online.onPickupLoot(target.loot.id);
          return;
        }
        offlineLoot = offlineLoot.filter((l) => l.id !== target.loot.id);
        syncLootList(offlineLoot);
        awardPickedLoot(target.loot);
      }
    }

    function findAimAssistTarget(
      maxConeRad: number,
      maxRange: number,
    ): { x: number; y: number; z: number; yaw: number; pitch: number; ang: number } | null {
      const eyeY = pState.y + (pState.crouching ? CROUCH_EYE_HEIGHT : PLAYER_EYE_HEIGHT);
      const lookX = -Math.sin(pState.yaw) * Math.cos(pState.pitch);
      const lookY = Math.sin(pState.pitch);
      const lookZ = -Math.cos(pState.yaw) * Math.cos(pState.pitch);

      let best: { x: number; y: number; z: number; yaw: number; pitch: number; ang: number } | null = null;

      const consider = (tx: number, ty: number, tz: number) => {
        const dx = tx - pState.x;
        const dy = ty + 1.44 - eyeY;
        const dz = tz - pState.z;
        const dist = Math.hypot(dx, dy, dz);
        if (dist < 0.8 || dist > maxRange) return;
        const ndx = dx / dist;
        const ndy = dy / dist;
        const ndz = dz / dist;
        const dot = Math.max(-1, Math.min(1, lookX * ndx + lookY * ndy + lookZ * ndz));
        const ang = Math.acos(dot);
        if (ang > maxConeRad) return;
        if (best && ang >= best.ang) return;
        if (!hasLineOfSight(layout, pState.x, eyeY, pState.z, tx, ty + 1.44, tz)) return;
        const targetYaw = Math.atan2(-dx, -dz);
        const horiz = Math.hypot(dx, dz) || 0.001;
        const targetPitch = Math.atan2(dy, horiz);
        best = { x: tx, y: ty + 1.44, z: tz, yaw: targetYaw, pitch: targetPitch, ang };
      };

      if (online) {
        for (const rm of remoteModels.values()) {
          if (rm.actor.alive && rm.actor.teamId !== online.myTeamId) {
            consider(rm.actor.x, rm.actor.y, rm.actor.z);
          }
        }
      } else {
        for (const b of offlineBots) {
          if (b.alive && b.teamId !== 0) {
            consider(b.x, b.y, b.z);
          }
        }
      }
      return best;
    }

    function executeSingleShot(slot: WeaponSlotItem) {
      const wDef = WEAPONS[slot.weaponId];
      const stats = computeWeaponStats(slot.weaponId, slot.rarity);
      if (slot.ammo <= 0) {
        startReload();
        return;
      }
      slot.ammo -= 1;
      if (slot.ammo === 0) {
        pState.reloadingUntil = performance.now() + stats.reloadSec * 1000;
        pState.reloadTargetSlot = pState.activeSlot;
      }

      pState.recoilKick = Math.min(0.08, pState.recoilKick + wDef.recoilPitch);
      pState.pitch = Math.min(1.42, pState.pitch + wDef.recoilPitch * 0.45);
      pState.muzzleFlashUntil = performance.now() + 45;
      playGunSfx(wDef.category, !mutedRef.current);

      const eyeY = pState.y + (pState.crouching ? CROUCH_EYE_HEIGHT : PLAYER_EYE_HEIGHT);
      _rayOrigin.set(pState.x, eyeY, pState.z);

      let shotYaw = pState.yaw;
      let shotPitch = pState.pitch;
      if (aimAssistRef.current) {
        const aaTarget = findAimAssistTarget(pState.ads ? 0.034 : 0.024, stats.range);
        if (aaTarget) {
          const dYaw = Math.atan2(Math.sin(aaTarget.yaw - shotYaw), Math.cos(aaTarget.yaw - shotYaw));
          shotYaw += dYaw * 0.2;
          shotPitch += (aaTarget.pitch - shotPitch) * 0.2;
        }
      }
      _euler.set(shotPitch, shotYaw, 0, "YXZ");

      const spread = pState.ads ? stats.adsSpread : stats.spread;

      // Gather target meshes
      const hitMeshes: THREE.Object3D[] = [];
      if (online) {
        for (const rm of remoteModels.values()) {
          if (rm.actor.alive && rm.actor.teamId !== online.myTeamId) {
            hitMeshes.push(rm.model.headMesh, rm.model.bodyMesh);
          }
        }
      } else {
        for (const b of offlineBots) {
          if (b.alive && b.teamId !== 0) {
            hitMeshes.push(b.model.headMesh, b.model.bodyMesh);
          }
        }
      }

      const shotAggHits = new Map<
        string,
        { dmg: number; isHead: boolean; isShield: boolean; tx: number; ty: number; tz: number }
      >();

      for (let p = 0; p < wDef.pellets; p++) {
        const sx = (Math.random() - 0.5) * 2 * spread;
        const sy = (Math.random() - 0.5) * 2 * spread;
        _rayDir.set(sx, sy, -1).normalize().applyEuler(_euler);

        // Check collider wall obstruction first
        const wallDist = hasWallHitDistance(
          _rayOrigin.x,
          _rayOrigin.y,
          _rayOrigin.z,
          _rayDir.x,
          _rayDir.y,
          _rayDir.z,
          stats.range,
        );

        _raycaster.set(_rayOrigin, _rayDir);
        _raycaster.far = wallDist;
        const hits = _raycaster.intersectObjects(hitMeshes, false);
        const endDist = hits.length > 0 ? hits[0].distance : wallDist;

        const tx = _rayOrigin.x + _rayDir.x * endDist;
        const ty = _rayOrigin.y + _rayDir.y * endDist;
        const tz = _rayOrigin.z + _rayDir.z * endDist;
        spawnTracer(
          _rayOrigin.x + 0.14 * Math.cos(pState.yaw),
          _rayOrigin.y - 0.12,
          _rayOrigin.z - 0.14 * Math.sin(pState.yaw),
          tx,
          ty,
          tz,
          wDef.tracerColor,
        );

        if (hits.length > 0) {
          const hitObj = hits[0].object;
          const actorId = String(hitObj.userData.actorId || "");
          const isHead = Boolean(hitObj.userData.isHead);
          const dmg = isHead ? stats.headDamagePerPellet : stats.damagePerPellet;

          let hadShield = false;
          if (online) {
            const rm = remoteModels.get(actorId);
            hadShield = Boolean(rm && rm.actor.shield > 0);
          } else {
            const bot = offlineBots.find((b) => b.id === actorId);
            hadShield = Boolean(bot && bot.shield > 0);
          }

          const prev = shotAggHits.get(actorId);
          if (prev) {
            prev.dmg += dmg;
            prev.isHead = prev.isHead || isHead;
            prev.isShield = prev.isShield || hadShield;
          } else {
            shotAggHits.set(actorId, { dmg, isHead, isShield: hadShield, tx, ty, tz });
          }

          pState.hitMarkerUntil = performance.now() + 140;
          pState.hitMarkerKind = isHead ? "head" : "body";
          playGunSfx(isHead ? "headshot" : "hit", !mutedRef.current);

          if (online) {
            online.onShootEvent({
              weaponId: slot.weaponId,
              rarity: slot.rarity,
              targetId: actorId,
              headshot: isHead,
              damage: dmg,
              ox: _rayOrigin.x,
              oy: _rayOrigin.y,
              oz: _rayOrigin.z,
              tx,
              ty,
              tz,
            });
          } else {
            applyDamageToBot(actorId, dmg, playerName, wDef.name, slot.rarity, isHead, true);
            if (wDef.stunSec) {
              const hitBot = offlineBots.find((b) => b.id === actorId);
              if (hitBot && hitBot.alive) {
                hitBot.stunnedUntil = performance.now() + wDef.stunSec * 1000;
                hitBot.slowFactor = wDef.slowFactor ?? 0.42;
              }
            }
          }
        } else if (online && p === 0) {
          online.onShootEvent({
            weaponId: slot.weaponId,
            rarity: slot.rarity,
            ox: _rayOrigin.x,
            oy: _rayOrigin.y,
            oz: _rayOrigin.z,
            tx,
            ty,
            tz,
          });
        }

        // Ray Gun emerald plasma AoE splash damage around impact point
        if (!online && wDef.splashRadius && wDef.splashRadius > 0) {
          const directActorId = hits.length > 0 ? String(hits[0].object.userData.actorId || "") : "";
          spawnPaintSplat(tx, ty + 0.06, tz, 0x4ade80);
          for (const b of offlineBots) {
            if (!b.alive || b.teamId === 0 || b.id === directActorId) continue;
            const dSplash = Math.hypot(b.x - tx, b.y + 1.1 - ty, b.z - tz);
            if (dSplash <= wDef.splashRadius) {
              const splashDmg = Math.max(
                10,
                Math.round(stats.damagePerPellet * 0.56 * (1 - (dSplash / wDef.splashRadius) * 0.45)),
              );
              const hadShield = b.shield > 0;
              applyDamageToBot(b.id, splashDmg, playerName, wDef.name, slot.rarity, false, true);
              const prev = shotAggHits.get(b.id);
              if (prev) prev.dmg += splashDmg;
              else shotAggHits.set(b.id, { dmg: splashDmg, isHead: false, isShield: hadShield, tx: b.x, ty: b.y + 1.4, tz: b.z });
              pState.hitMarkerUntil = performance.now() + 140;
              pState.hitMarkerKind = "body";
              playGunSfx("hit", !mutedRef.current);
            }
          }
        }
      }

      const hitNow = performance.now();
      for (const agg of shotAggHits.values()) {
        rawDamagePopups.push({
          id: popupSeq++,
          worldX: agg.tx + (Math.random() - 0.5) * 0.22,
          worldY: agg.ty + 0.25,
          worldZ: agg.tz + (Math.random() - 0.5) * 0.22,
          amount: agg.dmg,
          isHeadshot: agg.isHead,
          isShield: agg.isShield,
          createdAt: hitNow,
        });
      }
      if (rawDamagePopups.length > 16) {
        rawDamagePopups.splice(0, rawDamagePopups.length - 16);
      }
    }

    function hasWallHitDistance(
      ox: number,
      oy: number,
      oz: number,
      dx: number,
      dy: number,
      dz: number,
      maxDist: number,
    ): number {
      const hit = raycastCollidersDistance(layout, ox, oy, oz, dx, dy, dz, maxDist, false);
      return hit !== null ? hit : maxDist;
    }

    function tryFire(isInitialClick: boolean) {
      const now = performance.now();
      if (!pState.alive || pState.reloadingUntil > now) return;
      const slot = pState.slots[pState.activeSlot];
      if (!slot) return;
      const wDef = WEAPONS[slot.weaponId];
      if (!isInitialClick && !wDef.auto) return;
      if (now < pState.nextFireAt) return;

      pState.nextFireAt = now + 1000 / wDef.fireRate;
      executeSingleShot(slot);
      if (wDef.burstCount > 1) {
        pState.burstRemaining = wDef.burstCount - 1;
        pState.burstNextAt = now + 78;
      }
    }

    function dealHpAndShield(target: { hp: number; shield: number }, dmg: number) {
      let rem = dmg;
      if (target.shield > 0) {
        const absorbed = Math.min(target.shield, rem);
        target.shield -= absorbed;
        rem -= absorbed;
      }
      if (rem > 0) target.hp = Math.max(0, target.hp - rem);
    }

    function applySiphon(target: { hp: number; shield: number }, amount = 50) {
      let rem = amount;
      if (target.hp < 100) {
        const hpGain = Math.min(100 - target.hp, rem);
        target.hp += hpGain;
        rem -= hpGain;
      }
      if (rem > 0 && target.shield < 100) {
        target.shield = Math.min(100, target.shield + rem);
      }
    }

    function applyDamageToBot(
      botId: string,
      dmg: number,
      killerName: string,
      weaponName: string,
      rarity: RarityId,
      headshot: boolean,
      byPlayer: boolean,
      killerBot?: OfflineBot,
    ) {
      const bot = offlineBots.find((b) => b.id === botId);
      if (!bot || !bot.alive) return;
      if (byPlayer) pState.damage += dmg;
      dealHpAndShield(bot, dmg);
      if (bot.hp <= 0) {
        bot.alive = false;
        bot.model.setAlive(false);
        if (byPlayer) {
          pState.kills += 1;
          if (pState.alive) {
            applySiphon(pState, 50);
            pState.healFlashUntil = performance.now() + 280;
            pState.healBannerUntil = performance.now() + 1500;
            pState.healBannerText = "+50 SIPHON! (ELIM HEAL)";
            playGunSfx("heal", !mutedRef.current);
          }
        } else if (killerBot && killerBot.alive) {
          applySiphon(killerBot, 50);
        }
        pushKillFeed(killerName, bot.name, weaponName, rarity, headshot);
        // Drop bot's paintball gun + a heal item on death
        offlineLoot.push({
          id: `drop_${bot.id}_${Date.now()}`,
          kind: "weapon",
          weaponId: bot.weaponId,
          rarity: bot.rarity,
          x: bot.x,
          z: bot.z,
          y: layout.supportHeightAt(bot.x, bot.z, bot.y + 0.5),
        });
        const healDrop = rng() < 0.45 ? "shield" : rng() < 0.78 ? "bandage" : "medkit";
        offlineLoot.push({
          id: `drop_h_${bot.id}_${Date.now()}`,
          kind: healDrop,
          x: bot.x + 0.6,
          z: bot.z + 0.45,
          y: layout.supportHeightAt(bot.x + 0.6, bot.z + 0.45, bot.y + 0.5),
        });
        syncLootList(offlineLoot);
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("keyup", handleKeyUp);
    window.addEventListener("mousemove", handleMouseMove);
    window.addEventListener("mouseup", handleMouseUp);
    window.addEventListener("blur", handleWindowBlur);
    document.addEventListener("pointerlockchange", handlePointerLockChange);
    renderer.domElement.addEventListener("mousedown", handleMouseDown);
    renderer.domElement.addEventListener("wheel", handleWheel, { passive: true });
    renderer.domElement.addEventListener("contextmenu", handleContextMenu);

    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth || 900;
      const h = container.clientHeight || 540;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener("resize", handleResize);

    // Match simulation state (timers start once user clicks "I'M READY — DROP ME IN!")
    let matchStartTime = performance.now();
    let lastTime = performance.now();
    let stormRadius = mapDef.stormStartRadius;
    let lastStormTickAt = performance.now();
    let lastPoseSentAt = 0;
    let lastHudSyncAt = 0;
    let disposed = false;
    let rafId = 0;
    let softTimerId: number | null = null;

    beginDropRef.current = () => {
      if (readyToDropRef.current) return;
      readyToDropRef.current = true;
      setReadyToDrop(true);
      const dropNow = performance.now();
      matchStartTime = dropNow;
      lastStormTickAt = dropNow;
      pState.y = spawn.y + 10.5;
      pState.vy = -3.8;
      pState.onGround = false;
      pState.dropGraceUntil = dropNow + 2200;
      for (const b of offlineBots) {
        b.nextFireAt = dropNow + 2600 + rng() * 1400;
      }
      try {
        renderer.domElement.requestPointerLock();
      } catch {
        // ignore
      }
    };

    const buildMatchSummary = (
      won: boolean,
      placement: number,
      totalPlayers: number,
      kills: number,
      damage: number,
    ): ArenaMatchResult => {
      const survivalSec = Math.max(1, Math.round((performance.now() - matchStartTime) / 1000));
      const basePlace = won ? 950 : Math.max(60, Math.round((1 - (placement - 1) / Math.max(1, totalPlayers)) * 550));
      const score = Math.min(25000, basePlace + kills * 240 + Math.round(damage * 0.6));
      return {
        won,
        placement,
        totalPlayers,
        kills,
        damage,
        survivalSec,
        score,
        mapId,
        mode,
      };
    };

    const releasePointerIfLocked = () => {
      if (document.pointerLockElement === renderer.domElement) {
        try {
          document.exitPointerLock();
        } catch {
          // ignore
        }
      }
    };

    const finishMatch = (won: boolean, placement: number, totalPlayers: number, kills: number, damage: number) => {
      if (matchEndedRef.current) return;
      matchEndedRef.current = true;
      releasePointerIfLocked();
      onMatchEndRef.current(buildMatchSummary(won, placement, totalPlayers, kills, damage));
    };

    const updateMinimap = (actorsForMap: Array<{ x: number; z: number; alive: boolean; isMate: boolean; isMe: boolean }>, curStormR: number) => {
      const canvas = minimapRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      const size = canvas.width;
      const half = size / 2;
      const scale = half / (mapDef.stormStartRadius + 4);

      ctx.clearRect(0, 0, size, size);
      ctx.fillStyle = "rgba(8, 13, 24, 0.85)";
      ctx.fillRect(0, 0, size, size);

      // Arena circle
      ctx.strokeStyle = "rgba(148, 163, 184, 0.35)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(half, half, mapDef.arenaRadius * scale, 0, Math.PI * 2);
      ctx.stroke();

      // Storm circle
      ctx.strokeStyle = "#c084fc";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(half, half, Math.max(2, curStormR * scale), 0, Math.PI * 2);
      ctx.stroke();

      // Chests
      ctx.fillStyle = "#fbbf24";
      for (const ch of arenaHandle.chestVisuals.values()) {
        if (ch.opened) continue;
        ctx.fillRect(half + ch.x * scale - 1.5, half + ch.z * scale - 1.5, 3, 3);
      }

      // Actors
      for (const a of actorsForMap) {
        if (!a.alive) continue;
        const mx = half + a.x * scale;
        const mz = half + a.z * scale;
        if (a.isMe) {
          ctx.fillStyle = "#bef264";
          ctx.beginPath();
          ctx.arc(mx, mz, 3.8, 0, Math.PI * 2);
          ctx.fill();
        } else if (a.isMate) {
          ctx.fillStyle = "#22d3ee";
          ctx.beginPath();
          ctx.arc(mx, mz, 3.2, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    };

    const tick = () => {
      if (disposed) return;
      const now = performance.now();
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      const isReady = readyToDropRef.current;
      const elapsedSec = isReady ? (now - matchStartTime) / 1000 : 0;

      // 1. Reload completion & queued burst shots
      if (isReady && pState.alive && pState.reloadingUntil > 0 && now >= pState.reloadingUntil) {
        const s = pState.slots[pState.reloadTargetSlot];
        if (s) s.ammo = computeWeaponStats(s.weaponId, s.rarity).magSize;
        pState.reloadingUntil = 0;
        pState.reloadTargetSlot = -1;
      }
      if (isReady && pState.alive && pState.burstRemaining > 0 && now >= pState.burstNextAt) {
        const s = pState.slots[pState.activeSlot];
        if (s && s.ammo > 0) {
          executeSingleShot(s);
          pState.burstRemaining -= 1;
          pState.burstNextAt = now + 78;
        } else {
          pState.burstRemaining = 0;
        }
      }
      if (isReady && mouseDown && pState.alive && document.pointerLockElement === renderer.domElement) {
        tryFire(false);
      }

      // 2. Player movement & ground height + obstacle collision
      if (isReady && pState.alive) {
        let moveF = 0;
        let moveR = 0;
        if (keys.has("KeyW") || keys.has("ArrowUp")) moveF += 1;
        if (keys.has("KeyS") || keys.has("ArrowDown")) moveF -= 1;
        if (keys.has("KeyD") || keys.has("ArrowRight")) moveR += 1;
        if (keys.has("KeyA") || keys.has("ArrowLeft")) moveR -= 1;

        const len = Math.hypot(moveF, moveR);
        const stunned = now < pState.stunnedUntil;
        const sprinting = (keys.has("ShiftLeft") || keys.has("ShiftRight")) && moveF > 0 && !pState.ads && !pState.crouching && !stunned;
        const baseSpeed = pState.crouching ? 4.3 : pState.ads ? 4.9 : sprinting ? 9.6 : 7.1;
        const speed = stunned ? baseSpeed * pState.slowFactor : baseSpeed;

        if (len > 0) {
          moveF /= len;
          moveR /= len;
          const sinY = Math.sin(pState.yaw);
          const cosY = Math.cos(pState.yaw);
          // Forward is (-sinY, -cosY); Right is (cosY, -sinY)
          const vx = (-sinY * moveF + cosY * moveR) * speed;
          const vz = (-cosY * moveF - sinY * moveR) * speed;

          const resolved = resolveCircleCollision(
            layout,
            pState.x + vx * dt,
            pState.z + vz * dt,
            pState.y,
            0.46,
          );
          pState.x = resolved.x;
          pState.z = resolved.z;
          pState.walkPhase += dt * (sprinting ? 14 : 9.5);
        }

        // Bounce Pads (Hyper Bloc neon pads & Raptor Isle bouncy lily pads)
        for (const pad of layout.bouncePads) {
          if (
            Math.hypot(pState.x - pad.x, pState.z - pad.z) <= pad.radius &&
            Math.abs(pState.y - pad.y) <= 1.15 &&
            pState.vy <= 2.2
          ) {
            pState.vy = pad.power;
            pState.onGround = false;
            playGunSfx("heal", !mutedRef.current);
            break;
          }
        }

        const groundY = layout.supportHeightAt(pState.x, pState.z, pState.y);
        pState.vy -= GRAVITY * dt;
        pState.y += pState.vy * dt;
        if (pState.y <= groundY) {
          pState.y = groundY;
          pState.vy = 0;
          pState.onGround = true;
        }
      }

      // 3. Offline simulation OR Online snapshot sync
      let aliveCount = 1 + offlineBots.length;
      let teamsAlive = mode === "duo" ? Math.ceil((1 + offlineBots.length) / 2) : 1 + offlineBots.length;
      let spectatingName = "";

      if (online) {
        const snap = online.snapshotRef.current;
        if (snap) {
          stormRadius = snap.stormRadius;
          aliveCount = snap.aliveCount;
          teamsAlive = snap.teamsAlive;
          pState.hp = snap.yourHp;
          pState.shield = snap.yourShield;
          if (pState.alive && !snap.yourAlive) {
            pState.alive = false;
            pState.ads = false;
            pState.damageFlashUntil = now + 260;
            const myFeed = (snap.killFeed || []).find((kf) => kf.victim === playerName);
            if (myFeed) {
              pState.killedBy = myFeed.killer;
              pState.killedWeapon = myFeed.weaponName;
            }
            lastHudSyncAt = 0;
            releasePointerIfLocked();
          }
          if (snap.yourKills > pState.kills && snap.yourAlive) {
            pState.healFlashUntil = now + 280;
            pState.healBannerUntil = now + 1500;
            pState.healBannerText = "+50 SIPHON! (ELIM HEAL)";
            playGunSfx("heal", !mutedRef.current);
          }
          pState.kills = snap.yourKills;
          pState.damage = snap.yourDamage;

          for (const cid of snap.openedChests) {
            const cv = arenaHandle.chestVisuals.get(cid);
            if (cv) cv.opened = true;
          }
          syncLootList(snap.loot);
          if (snap.killFeed) {
            killFeedRef.splice(0, killFeedRef.length, ...snap.killFeed.slice(0, 5));
          }

          // Reconcile remote actor 3D models
          const activeIds = new Set<string>();
          for (const act of snap.actors) {
            if (act.id === online.myId) continue;
            activeIds.add(act.id);
            let rm = remoteModels.get(act.id);
            const wrapKey = act.wrap?.id || "default";
            if (!rm) {
              const isMate = act.teamId === online.myTeamId;
              let gunWrapMat = playerWrapMat;
              if (act.wrap && act.wrap.id && act.wrap.id !== wrapItem?.id) {
                const created = createWrapMaterial(act.wrap, maxAniso);
                extraWrapEntries.push({ mat: created.material, tex: created.texture });
                gunWrapMat = created.material;
              }
              const bodyHex = TEAM_COLORS[act.teamId % TEAM_COLORS.length];
              const model = buildCharacterModel(bodyHex, isMate, gunWrapMat, act.skin || PAINTBALL_SKINS[act.teamId % 13]);
              model.bodyMesh.userData.actorId = act.id;
              model.headMesh.userData.actorId = act.id;
              model.bodyMesh.userData.isHead = false;
              model.headMesh.userData.isHead = true;
              model.group.position.set(act.x, act.y, act.z);
              scene.add(model.group);
              rm = { actor: act, model, wrapKey, walkPhase: 0, lastX: act.x, lastZ: act.z };
              remoteModels.set(act.id, rm);
            } else {
              rm.actor = act;
            }
            rm.model.setAlive(act.alive);
            if (act.alive) {
              rm.model.group.position.lerp(_tmpVec.set(act.x, act.y, act.z), 0.35);
              rm.model.group.rotation.y = act.yaw;
              const distMoved = Math.hypot(act.x - rm.lastX, act.z - rm.lastZ);
              rm.lastX = act.x;
              rm.lastZ = act.z;
              if (distMoved > 0.01) {
                rm.walkPhase += dt * 11;
                rm.model.setWalkPhase(rm.walkPhase, 1);
              } else {
                rm.model.setWalkPhase(rm.walkPhase, 0);
              }
            }
          }

          for (const [id, rm] of remoteModels.entries()) {
            if (!activeIds.has(id)) {
              scene.remove(rm.model.group);
              rm.model.dispose();
              remoteModels.delete(id);
            }
          }

          if (!pState.alive && mode === "duo") {
            const aliveMate = snap.actors.find(
              (a) => a.id !== online.myId && a.teamId === online.myTeamId && a.alive,
            );
            if (aliveMate) {
              spectatingName = aliveMate.name;
              camera.position.set(aliveMate.x, aliveMate.y + PLAYER_EYE_HEIGHT, aliveMate.z);
              camera.rotation.order = "YXZ";
              camera.rotation.set(0, aliveMate.yaw, 0);
            }
          }

          if (snap.placement && snap.placement > 0) {
            finishMatch(
              snap.placement === 1,
              snap.placement,
              snap.actors.length,
              snap.yourKills,
              snap.yourDamage,
            );
          }
        }

        if (isReady && pState.alive && now - lastPoseSentAt >= 50) {
          lastPoseSentAt = now;
          const active = pState.slots[pState.activeSlot];
          online.onSendPose({
            x: Number(pState.x.toFixed(2)),
            y: Number(pState.y.toFixed(2)),
            z: Number(pState.z.toFixed(2)),
            yaw: Number(pState.yaw.toFixed(3)),
            pitch: Number(pState.pitch.toFixed(3)),
            weaponId: active?.weaponId || "cougar",
            rarity: active?.rarity || "common",
          });
        }
      } else if (isReady) {
        // Offline Storm shrinking (paused until user clicks I'm Ready)
        const stormFrac = Math.min(1, elapsedSec / mapDef.stormDurationSec);
        stormRadius = mapDef.stormStartRadius + (6 - mapDef.stormStartRadius) * stormFrac;

        if (now - lastStormTickAt >= 1000) {
          lastStormTickAt = now;
          if (pState.alive && Math.hypot(pState.x, pState.z) > stormRadius) {
            pState.hp = Math.max(0, pState.hp - 5);
            pState.damageFlashUntil = now + 200;
            if (pState.hp <= 0) {
              pState.alive = false;
              pState.ads = false;
              pState.killedBy = "Storm";
              pState.killedWeapon = "Storm Surge";
              lastHudSyncAt = 0;
              pushKillFeed("Storm", playerName, "Storm Surge", "common");
            }
          }
          for (const b of offlineBots) {
            if (!b.alive) continue;
            if (Math.hypot(b.x, b.z) > stormRadius) {
              b.hp = Math.max(0, b.hp - 5);
              if (b.hp <= 0) {
                b.alive = false;
                b.model.setAlive(false);
                pushKillFeed("Storm", b.name, "Storm Surge", "common");
              }
            }
          }
        }

        // Offline Bot AI (sharper tactical combat + stun physics + bounce pads + vertical traversal)
        for (const b of offlineBots) {
          if (!b.alive) continue;

          // Build candidate targets (player if enemy + enemy bots)
          let bestTarget: { id: string; name: string; x: number; y: number; z: number; dist: number; isPlayer: boolean } | null =
            null;
          if (pState.alive && !b.isTeammate && now >= pState.dropGraceUntil) {
            const d = Math.hypot(pState.x - b.x, pState.z - b.z);
            if (
              d < 60 &&
              hasLineOfSight(layout, b.x, b.y + 1.5, b.z, pState.x, pState.y + 1.4, pState.z)
            ) {
              bestTarget = { id: "player", name: playerName, x: pState.x, y: pState.y, z: pState.z, dist: d, isPlayer: true };
            }
          }
          for (const other of offlineBots) {
            if (!other.alive || other.teamId === b.teamId) continue;
            const d = Math.hypot(other.x - b.x, other.z - b.z);
            if (
              d < (bestTarget ? bestTarget.dist : 58) &&
              hasLineOfSight(layout, b.x, b.y + 1.5, b.z, other.x, other.y + 1.4, other.z)
            ) {
              bestTarget = { id: other.id, name: other.name, x: other.x, y: other.y, z: other.z, dist: d, isPlayer: false };
            }
          }

          const bStunned = now < b.stunnedUntil;
          const bSpeedMult = bStunned ? b.slowFactor : 1;
          let moveX = 0;
          let moveZ = 0;

          // Out-of-combat field recovery + opportunistic weapon upgrades
          if (!bestTarget && b.hp < 50 && rng() < 0.16 * dt) {
            b.hp = Math.min(100, b.hp + 12);
          }
          for (let li = 0; li < offlineLoot.length; li++) {
            const l = offlineLoot[li];
            if (l.kind === "weapon" && l.weaponId && l.rarity) {
              if (Math.hypot(l.x - b.x, l.z - b.z) < 2.2 && Math.abs(l.y - b.y) < 1.5) {
                const curRank = RARITIES[b.rarity].damageMult;
                const newRank = RARITIES[l.rarity].damageMult;
                if (newRank > curRank) {
                  b.weaponId = l.weaponId;
                  b.rarity = l.rarity;
                  offlineLoot.splice(li, 1);
                  syncLootList(offlineLoot);
                  break;
                }
              }
            }
          }

          if (bestTarget) {
            const dx = bestTarget.x - b.x;
            const dz = bestTarget.z - b.z;
            const targetYaw = Math.atan2(-dx, -dz);
            b.yaw = targetYaw;

            if (now > b.strafeFlipAt) {
              b.strafeDir = -b.strafeDir;
              b.strafeFlipAt = now + 950 + rng() * 1150;
              if (rng() < 0.22 && Math.abs(b.vy) < 0.05) {
                b.vy = 7.2;
              }
            }
            const rightX = Math.cos(b.yaw) * b.strafeDir;
            const rightZ = -Math.sin(b.yaw) * b.strafeDir;
            const wCat = WEAPONS[b.weaponId].category;
            const desiredDist = wCat === "shotgun" ? 8 : wCat === "sniper" ? 26 : 16;
            const approach = bestTarget.dist > desiredDist ? 0.68 : bestTarget.dist < desiredDist * 0.58 ? -0.48 : 0;
            moveX = (-Math.sin(b.yaw) * approach + rightX * 0.8) * 5.4 * bSpeedMult;
            moveZ = (-Math.cos(b.yaw) * approach + rightZ * 0.8) * 5.4 * bSpeedMult;

            if (now >= b.nextFireAt) {
              const wDef = WEAPONS[b.weaponId];
              const stats = computeWeaponStats(b.weaponId, b.rarity);
              b.nextFireAt = now + Math.max(300, 1000 / wDef.fireRate) * (1.28 + rng() * 0.56);
              if (bestTarget.dist <= stats.range) {
                spawnTracer(
                  b.x,
                  b.y + 1.38,
                  b.z,
                  bestTarget.x + (rng() - 0.5) * 0.45,
                  bestTarget.y + 1.32 + (rng() - 0.5) * 0.4,
                  bestTarget.z + (rng() - 0.5) * 0.45,
                  wDef.tracerColor,
                  false,
                );
                // Balanced CPU accuracy & damage: decent tactical threat without being laser-OP
                const hitProb = Math.max(0.16, Math.min(0.56, 0.54 - bestTarget.dist / (stats.range * 1.25)));
                if (rng() < hitProb) {
                  const hitDmg = Math.max(
                    4,
                    Math.min(26, Math.round(stats.damagePerPellet * (wDef.pellets > 1 ? 1.9 : 0.52))),
                  );
                  if (bestTarget.isPlayer) {
                    dealHpAndShield(pState, hitDmg);
                    pState.damageFlashUntil = now + 180;
                    if (wDef.stunSec) {
                      pState.stunnedUntil = now + 1500;
                      pState.slowFactor = wDef.slowFactor ?? 0.45;
                    }
                    if (pState.hp <= 0) {
                      pState.alive = false;
                      pState.ads = false;
                      pState.killedBy = b.name;
                      pState.killedWeapon = wDef.name;
                      lastHudSyncAt = 0;
                      pushKillFeed(b.name, playerName, wDef.name, b.rarity);
                    }
                  } else {
                    applyDamageToBot(bestTarget.id, hitDmg, b.name, wDef.name, b.rarity, false, false, b);
                    if (wDef.stunSec) {
                      const targetBot = offlineBots.find((ob) => ob.id === bestTarget!.id);
                      if (targetBot && targetBot.alive) {
                        targetBot.stunnedUntil = now + wDef.stunSec * 1000;
                        targetBot.slowFactor = wDef.slowFactor ?? 0.45;
                      }
                    }
                  }
                }
              }
            }
          } else {
            // Roam toward safe zone / partner
            if (now > b.roamFlipAt || Math.hypot(b.roamX - b.x, b.roamZ - b.z) < 3) {
              if (b.isTeammate && pState.alive) {
                b.roamX = pState.x + (rng() - 0.5) * 6;
                b.roamZ = pState.z + (rng() - 0.5) * 6;
              } else {
                const safeR = Math.max(4, stormRadius * 0.65);
                const ang = rng() * Math.PI * 2;
                b.roamX = Math.cos(ang) * rng() * safeR;
                b.roamZ = Math.sin(ang) * rng() * safeR;
              }
              b.roamFlipAt = now + 2400 + rng() * 2200;
            }
            const dx = b.roamX - b.x;
            const dz = b.roamZ - b.z;
            const dist = Math.hypot(dx, dz) || 1;
            b.yaw = Math.atan2(-dx, -dz);
            moveX = (dx / dist) * 5.8 * bSpeedMult;
            moveZ = (dz / dist) * 5.8 * bSpeedMult;
          }

          const res = resolveCircleCollision(layout, b.x + moveX * dt, b.z + moveZ * dt, b.y, 0.45);
          b.x = res.x;
          b.z = res.z;

          for (const pad of layout.bouncePads) {
            if (
              Math.hypot(b.x - pad.x, b.z - pad.z) <= pad.radius &&
              Math.abs(b.y - pad.y) <= 1.15 &&
              b.vy <= 2.2
            ) {
              b.vy = pad.power;
              break;
            }
          }
          b.vy -= GRAVITY * dt;
          b.y += b.vy * dt;
          const bGroundY = layout.supportHeightAt(b.x, b.z, b.y);
          if (b.y <= bGroundY) {
            b.y = bGroundY;
            b.vy = 0;
          }

          b.walkPhase += dt * 10 * bSpeedMult;
          b.model.group.position.set(b.x, b.y, b.z);
          b.model.group.rotation.y = b.yaw;
          b.model.setWalkPhase(b.walkPhase, Math.hypot(moveX, moveZ) > 0.2 ? 1 : 0);
        }

        // Check offline win / loss
        const activeTeamIds = new Set<number>();
        let totalAlive = 0;
        if (pState.alive) {
          activeTeamIds.add(0);
          totalAlive += 1;
        }
        for (const b of offlineBots) {
          if (b.alive) {
            activeTeamIds.add(b.teamId);
            totalAlive += 1;
          }
        }
        aliveCount = totalAlive;
        teamsAlive = activeTeamIds.size;

        const totalParticipants = 1 + offlineBots.length;
        const playerTeamAlive = activeTeamIds.has(0);

        if (!pState.alive) {
          releasePointerIfLocked();
        }

        if (!pState.alive && mode === "duo" && playerTeamAlive) {
          const mate = offlineBots.find((b) => b.isTeammate && b.alive);
          if (mate) {
            spectatingBotId = mate.id;
            spectatingName = mate.name;
            camera.position.set(mate.x, mate.y + PLAYER_EYE_HEIGHT, mate.z);
            camera.rotation.order = "YXZ";
            camera.rotation.set(0, mate.yaw, 0);
          }
        }

        if (!playerTeamAlive) {
          if (!splatRecordedRef.current && !victoryRecordedRef.current) {
            splatRecordedRef.current = true;
            releasePointerIfLocked();
            setSplatSummary(
              buildMatchSummary(false, teamsAlive + 1, totalParticipants, pState.kills, Math.round(pState.damage)),
            );
          }
        } else if (teamsAlive === 1 && playerTeamAlive) {
          if (!victoryRecordedRef.current) {
            victoryRecordedRef.current = true;
            pState.ads = false;
            releasePointerIfLocked();
            playGunSfx("chest", !mutedRef.current);
            setVictorySummary(
              buildMatchSummary(true, 1, totalParticipants, pState.kills, Math.round(pState.damage)),
            );
          }
        }
      }

      // 4. Camera, Aim Assist Rotational Tracking, Smooth Weapon ADS & Viewmodel pose
      let aaActive = false;
      if (pState.alive) {
        const activeSlot = pState.slots[pState.activeSlot];
        const wDef = activeSlot ? WEAPONS[activeSlot.weaponId] : WEAPONS.cougar;
        const wStats = activeSlot ? computeWeaponStats(activeSlot.weaponId, activeSlot.rarity) : computeWeaponStats("cougar", "common");

        if (isReady && aimAssistRef.current && document.pointerLockElement === renderer.domElement) {
          const cone = pState.ads ? (wDef.hasScope ? 0.045 : 0.098) : 0.068;
          const aaTarget = findAimAssistTarget(cone, wStats.range);
          if (aaTarget) {
            aaActive = true;
            const pullRate = (pState.ads || mouseDown ? 2.9 : 1.5) * dt;
            const blend = Math.min(0.16, pullRate);
            const dYaw = Math.atan2(Math.sin(aaTarget.yaw - pState.yaw), Math.cos(aaTarget.yaw - pState.yaw));
            pState.yaw += dYaw * blend;
            pState.pitch = Math.max(-1.42, Math.min(1.42, pState.pitch + (aaTarget.pitch - pState.pitch) * blend));
          }
        }

        const eyeOffset = pState.crouching ? CROUCH_EYE_HEIGHT : PLAYER_EYE_HEIGHT;
        if (!isReady) {
          // Elevated tactical briefing vantage overlooking spawn before drop
          camera.position.set(pState.x, pState.y + eyeOffset + 6.5, pState.z);
          camera.rotation.order = "YXZ";
          camera.rotation.set(-0.22, pState.yaw, 0);
        } else {
          camera.position.set(pState.x, pState.y + eyeOffset, pState.z);
          camera.rotation.order = "YXZ";
          camera.rotation.set(pState.pitch, pState.yaw, 0);
        }

        const adsTarget = isReady && pState.ads ? 1 : 0;
        pState.adsBlend = THREE.MathUtils.lerp(pState.adsBlend, adsTarget, Math.min(1, 15 * dt));

        const targetFov = THREE.MathUtils.lerp(76, wDef.adsFov, pState.adsBlend);
        if (Math.abs(camera.fov - targetFov) > 0.12) {
          camera.fov = targetFov;
          camera.updateProjectionMatrix();
        }

        pState.recoilKick = THREE.MathUtils.lerp(pState.recoilKick, 0, 0.22);
        const bobScale = 1 - pState.adsBlend * 0.82;
        const bobX = Math.sin(pState.walkPhase) * 0.012 * bobScale;
        const bobY = Math.abs(Math.cos(pState.walkPhase)) * 0.012 * bobScale;
        const hideForScope = Boolean(wDef.hasScope) && pState.adsBlend > 0.62;

        // Unobstructed ADS alignment: weapon frames lower crosshair so enemies stay 100% visible
        const adsY = wDef.category === "pistol" ? -0.104 : wDef.category === "shotgun" ? -0.098 : -0.116;
        const adsZ = wDef.category === "pistol" ? -0.23 : -0.25;
        const reloadDrop = pState.reloadingUntil > now ? 0.09 : 0;

        viewmodelAnchor.visible = isReady && !hideForScope;
        viewmodelAnchor.position.set(
          THREE.MathUtils.lerp(0.23 + bobX, 0.0, pState.adsBlend),
          THREE.MathUtils.lerp(-0.21 - bobY, adsY, pState.adsBlend) - reloadDrop,
          THREE.MathUtils.lerp(-0.34, adsZ, pState.adsBlend) + pState.recoilKick * (pState.ads ? 0.65 : 1.4),
        );
        viewmodelAnchor.rotation.set(
          pState.recoilKick * (pState.ads ? 1.1 : 2.2) - (pState.reloadingUntil > now ? 0.35 : 0),
          THREE.MathUtils.lerp(-0.05, 0, pState.adsBlend),
          0,
        );

        if (currentVm) {
          currentVm.muzzleFlash.visible = now < pState.muzzleFlashUntil;
          if (currentVm.muzzleFlash.visible) {
            currentVm.muzzleFlash.rotation.z = now * 0.1;
          }
        }
      } else {
        viewmodelAnchor.visible = false;
      }

      // 5. Animate loot pickups, rarity beacons, flying 3D paintballs, and paint splat decals
      for (const lv of lootVisuals.values()) {
        const popT = Math.min(1, (now - lv.spawnedAt) / 480);
        if (popT < 1) {
          lv.group.position.x = THREE.MathUtils.lerp(lv.originX, lv.spawn.x, popT);
          lv.group.position.z = THREE.MathUtils.lerp(lv.originZ, lv.spawn.z, popT);
          lv.group.position.y =
            THREE.MathUtils.lerp(lv.originY, lv.spawn.y, popT) + Math.sin(popT * Math.PI) * 1.15;
        } else {
          lv.group.position.set(lv.spawn.x, lv.spawn.y, lv.spawn.z);
        }
        lv.itemGroup.rotation.y += dt * 1.9;
        const bob = Math.sin(elapsedSec * 3.1 + lv.spawn.x);
        lv.itemGroup.position.y = 0.56 + bob * 0.08;
        lv.label.position.y = 1.38 + bob * 0.04;
        const beamMat = lv.beam.material as THREE.MeshBasicMaterial;
        beamMat.opacity = lv.baseBeamOpacity * (0.85 + 0.15 * Math.sin(elapsedSec * 4.2 + lv.spawn.z));
      }
      for (let i = paintballs.length - 1; i >= 0; i--) {
        const pb = paintballs[i];
        const t = (now - pb.startedAt) / pb.durationMs;
        if (t >= 1) {
          scene.remove(pb.mesh);
          (pb.mesh.material as THREE.Material).dispose();
          paintballs.splice(i, 1);
        } else {
          pb.mesh.position.set(
            THREE.MathUtils.lerp(pb.x1, pb.x2, t),
            THREE.MathUtils.lerp(pb.y1, pb.y2, t),
            THREE.MathUtils.lerp(pb.z1, pb.z2, t),
          );
        }
      }
      for (let i = paintSplats.length - 1; i >= 0; i--) {
        if (now >= paintSplats[i].expiresAt) {
          scene.remove(paintSplats[i].mesh);
          (paintSplats[i].mesh.material as THREE.Material).dispose();
          paintSplats.splice(i, 1);
        }
      }
      for (let i = tracers.length - 1; i >= 0; i--) {
        if (now >= tracers[i].expiresAt) {
          scene.remove(tracers[i].mesh);
          tracers[i].mesh.geometry.dispose();
          (tracers[i].mesh.material as THREE.Material).dispose();
          tracers.splice(i, 1);
        }
      }

      arenaHandle.update(elapsedSec, stormRadius);
      renderer.render(scene, camera);

      // Prune & project floating damage numbers (~30fps when popups active)
      for (let i = rawDamagePopups.length - 1; i >= 0; i--) {
        if (now - rawDamagePopups[i].createdAt > 900) rawDamagePopups.splice(i, 1);
      }

      const hudInterval = rawDamagePopups.length > 0 ? 33 : 66;
      // 6. Periodic HUD state sync + Damage Popups + Minimap draw
      if (now - lastHudSyncAt >= hudInterval) {
        lastHudSyncAt = now;

        const w = container.clientWidth || 900;
        const h = container.clientHeight || 540;
        const projected: ScreenDamagePopup[] = [];
        for (const dp of rawDamagePopups) {
          const age = (now - dp.createdAt) / 900;
          _projVec.set(dp.worldX, dp.worldY + age * 1.15, dp.worldZ).project(camera);
          if (_projVec.z <= 1 && _projVec.z >= -1) {
            projected.push({
              id: dp.id,
              x: (_projVec.x * 0.5 + 0.5) * w,
              y: (-_projVec.y * 0.5 + 0.5) * h,
              amount: dp.amount,
              isHeadshot: dp.isHeadshot,
              isShield: dp.isShield,
              alpha: Math.max(0, 1 - age * age),
            });
          }
        }
        setDamagePopups(projected);

        // Project clear target tags over line-of-sight enemies when ADSing
        if (isReady && pState.alive && pState.adsBlend > 0.25) {
          const eyeY = pState.y + (pState.crouching ? CROUCH_EYE_HEIGHT : PLAYER_EYE_HEIGHT);
          const nextTags: ScreenEnemyTag[] = [];
          const checkActor = (
            id: string,
            name: string,
            tx: number,
            ty: number,
            tz: number,
            hp: number,
            shield: number,
          ) => {
            const dist = Math.hypot(tx - pState.x, tz - pState.z);
            if (dist > 140) return;
            if (!hasLineOfSight(layout, pState.x, eyeY, pState.z, tx, ty + 1.4, tz)) return;
            _projVec.set(tx, ty + 2.32, tz).project(camera);
            if (_projVec.z <= 1 && _projVec.z >= -1) {
              const sx = (_projVec.x * 0.5 + 0.5) * w;
              const sy = (-_projVec.y * 0.5 + 0.5) * h;
              if (sx >= 24 && sx <= w - 24 && sy >= 24 && sy <= h - 24) {
                nextTags.push({
                  id,
                  name,
                  x: sx,
                  y: sy,
                  hp: Math.round(hp),
                  shield: Math.round(shield),
                  dist: Math.round(dist),
                });
              }
            }
          };

          if (online) {
            for (const rm of remoteModels.values()) {
              if (rm.actor.alive && rm.actor.teamId !== online.myTeamId) {
                checkActor(
                  rm.actor.id,
                  rm.actor.name,
                  rm.actor.x,
                  rm.actor.y,
                  rm.actor.z,
                  rm.actor.hp,
                  rm.actor.shield,
                );
              }
            }
          } else {
            for (const b of offlineBots) {
              if (b.alive && b.teamId !== 0) {
                checkActor(b.id, b.name, b.x, b.y, b.z, b.hp, b.shield);
              }
            }
          }
          setEnemyTags(nextTags);
        } else {
          setEnemyTags((prev) => (prev.length > 0 ? [] : prev));
        }

        const promptObj = isReady && pState.alive ? findNearbyInteractable() : null;
        const totalParticipants = online?.snapshotRef.current?.totalPlayers || (1 + offlineBots.length);
        const livePlacement = online
          ? (online.snapshotRef.current?.yourPlacement || (!pState.alive ? Math.max(2, teamsAlive + 1) : 0))
          : (!pState.alive ? Math.max(2, teamsAlive + 1) : 0);
        setHud({
          hp: Math.round(pState.hp),
          shield: Math.round(pState.shield),
          alive: pState.alive,
          aliveCount,
          teamsAlive,
          totalPlayers: totalParticipants,
          placement: livePlacement,
          kills: pState.kills,
          damage: Math.round(pState.damage),
          stormRadius: Math.round(stormRadius),
          inStorm: isReady && pState.alive && Math.hypot(pState.x, pState.z) > stormRadius,
          slots: pState.slots.map((s) => ({ ...s })),
          activeSlot: pState.activeSlot,
          shieldsCount: pState.shieldsCount,
          medkitsCount: pState.medkitsCount,
          bandagesCount: pState.bandagesCount,
          reloadingUntil: pState.reloadingUntil > now ? Math.ceil((pState.reloadingUntil - now) / 100) / 10 : 0,
          ads: pState.ads,
          aaActive,
          interactPrompt: promptObj ? promptObj.label : "",
          interactColor: promptObj ? promptObj.color : "#fbbf24",
          healBanner: now < pState.healBannerUntil ? pState.healBannerText : "",
          healFlash: now < pState.healFlashUntil ? 1 : 0,
          hitMarker: now < pState.hitMarkerUntil ? pState.hitMarkerKind : "",
          damageFlash: now < pState.damageFlashUntil ? 1 : 0,
          spectatingName: spectatingName || (spectatingBotId ? "Duo Partner" : ""),
          killedBy: pState.killedBy,
          killedWeapon: pState.killedWeapon,
          killFeed: [...killFeedRef],
          bannerText: online?.snapshotRef.current?.winnerText || "",
          stunned: now < pState.stunnedUntil,
        });

        const mapActors = [
          { x: pState.x, z: pState.z, alive: pState.alive, isMate: false, isMe: true },
          ...(online
            ? Array.from(remoteModels.values()).map((r) => ({
                x: r.actor.x,
                z: r.actor.z,
                alive: r.actor.alive,
                isMate: r.actor.teamId === online.myTeamId,
                isMe: false,
              }))
            : offlineBots.map((b) => ({
                x: b.x,
                z: b.z,
                alive: b.alive,
                isMate: b.isTeammate,
                isMe: false,
              }))),
        ];
        updateMinimap(mapActors, stormRadius);
      }

      // GPU-fence-aware pacing for SwiftShader / software WebGL
      if (isSoftwareGl) {
        const gl = renderer.getContext() as WebGL2RenderingContext;
        if (typeof gl.fenceSync === "function") {
          const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
          gl.flush();
          const waitFence = () => {
            if (disposed) return;
            const status = gl.clientWaitSync(sync!, 0, 0);
            if (status === gl.ALREADY_SIGNALED || status === gl.CONDITION_SATISFIED || status === gl.WAIT_FAILED) {
              gl.deleteSync(sync);
              softTimerId = window.setTimeout(() => {
                if (!disposed) rafId = requestAnimationFrame(tick);
              }, 80);
            } else {
              rafId = requestAnimationFrame(waitFence);
            }
          };
          rafId = requestAnimationFrame(waitFence);
          return;
        }
      }
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      if (softTimerId !== null) clearTimeout(softTimerId);
      if (document.pointerLockElement === renderer.domElement) {
        try {
          document.exitPointerLock();
        } catch {
          // ignore
        }
      }

      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("keyup", handleKeyUp);
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("mouseup", handleMouseUp);
      window.removeEventListener("blur", handleWindowBlur);
      window.removeEventListener("resize", handleResize);
      document.removeEventListener("pointerlockchange", handlePointerLockChange);
      renderer.domElement.removeEventListener("mousedown", handleMouseDown);
      renderer.domElement.removeEventListener("wheel", handleWheel);
      renderer.domElement.removeEventListener("contextmenu", handleContextMenu);

      if (currentVm) currentVm.dispose();
      offlineBots.forEach((b) => b.model.dispose());
      remoteModels.forEach((r) => r.model.dispose());
      tracers.forEach((t) => {
        t.mesh.geometry.dispose();
        (t.mesh.material as THREE.Material).dispose();
      });
      paintballs.forEach((pb) => {
        (pb.mesh.material as THREE.Material).dispose();
      });
      paintSplats.forEach((ps) => {
        (ps.mesh.material as THREE.Material).dispose();
      });
      sharedPaintballGeo.dispose();
      sharedSplatGeo.dispose();
      playerWrapMat.dispose();
      playerWrapTex.dispose();
      extraWrapEntries.forEach((e) => {
        e.mat.dispose();
        e.tex.dispose();
      });
      arenaHandle.dispose();
      renderer.dispose();
      container.innerHTML = "";
    };
  }, [
    mapId,
    mapSeed,
    mode,
    botCount,
    wrapItem?.id,
    playerSkin?.id,
    playerSkin?.suitColor,
    playerSkin?.armorColor,
    playerSkin?.visorColor,
    playerSkin?.pattern,
    playerName,
    Boolean(online),
  ]);

  const activeWeapon = hud.slots[hud.activeSlot];
  const activeDef = activeWeapon ? WEAPONS[activeWeapon.weaponId] : WEAPONS.cougar;
  const activeRarity = activeWeapon ? RARITIES[activeWeapon.rarity] : RARITIES.common;
  const activeStats = activeWeapon ? computeWeaponStats(activeWeapon.weaponId, activeWeapon.rarity) : null;
  const showScope = hud.ads && Boolean(activeDef.hasScope) && hud.alive && readyToDrop;

  return (
    <div
      className="relative w-full h-[540px] sm:h-[600px] border-2 border-[var(--eb-line)] bg-[#060811] select-none overflow-hidden"
      data-testid="royale3d-arena"
      onContextMenu={(e) => e.preventDefault()}
    >
      {/* Dedicated Three.js WebGL Mount */}
      <div ref={mountRef} className="w-full h-full cursor-crosshair" />

      {/* Damage / Storm / Heal Vignette */}
      {(hud.damageFlash > 0 || hud.inStorm || hud.healFlash > 0) && (
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            boxShadow: hud.inStorm
              ? "inset 0 0 90px rgba(168, 85, 247, 0.72)"
              : hud.healFlash > 0
                ? "inset 0 0 85px rgba(34, 197, 94, 0.58)"
                : "inset 0 0 85px rgba(239, 68, 68, 0.65)",
          }}
        />
      )}

      {/* Sniper Scope Overlay (KARRA / Pathfinder) — Wide Clear Aperture */}
      {showScope && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
          <div
            className="w-full h-full flex items-center justify-center"
            style={{
              background:
                "radial-gradient(circle at center, transparent 38%, rgba(4, 7, 15, 0.92) 39%)",
            }}
          >
            <div className="relative w-[380px] h-[380px] rounded-full border-2 border-cyan-300/75">
              <div className="absolute left-0 right-0 top-1/2 h-[1px] bg-cyan-300/55" />
              <div className="absolute top-0 bottom-0 left-1/2 w-[1px] bg-cyan-300/55" />
              <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-1.5 h-1.5 rounded-full bg-red-500" />
            </div>
          </div>
        </div>
      )}

      {/* ADS Enemy Target Sightline Indicators */}
      {readyToDrop && hud.alive && hud.ads && enemyTags.length > 0 && (
        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          {enemyTags.map((et) => (
            <div
              key={et.id}
              className="absolute -translate-x-1/2 -translate-y-full flex flex-col items-center gap-0.5 font-mono"
              style={{ left: `${et.x}px`, top: `${et.y}px` }}
            >
              <div className="px-1.5 py-0.5 bg-[#080d18]/85 border border-rose-500/80 text-[10px] font-bold text-rose-200 whitespace-nowrap">
                {et.name} · {et.dist}m
              </div>
              <div className="w-14 h-1 bg-slate-900 border border-slate-700 overflow-hidden flex">
                <div className="h-full bg-emerald-400" style={{ width: `${Math.min(100, et.hp)}%` }} />
              </div>
              {et.shield > 0 && (
                <div className="w-14 h-1 bg-slate-900 overflow-hidden flex">
                  <div className="h-full bg-sky-400" style={{ width: `${Math.min(100, et.shield)}%` }} />
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Floating 3D-Projected Opponent Damage Numbers */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        {damagePopups.map((dp) => (
          <div
            key={dp.id}
            className="absolute font-mono font-extrabold -translate-x-1/2 -translate-y-1/2 whitespace-nowrap"
            style={{
              left: `${dp.x}px`,
              top: `${dp.y}px`,
              opacity: dp.alpha,
              fontSize: dp.isHeadshot ? "20px" : "16px",
              color: dp.isHeadshot ? "#facc15" : dp.isShield ? "#38bdf8" : "#f8fafc",
              textShadow: dp.isHeadshot
                ? "0 2px 0 #b91c1c, 0 0 8px rgba(239,68,68,0.85)"
                : "0 2px 0 #090d16, 0 0 6px rgba(0,0,0,0.9)",
            }}
          >
            {dp.amount}
            {dp.isHeadshot ? "!" : ""}
          </div>
        ))}
      </div>

      {/* Top-Left: Minimap + Match Counters */}
      <div className="pointer-events-none absolute top-3 left-3 flex items-start gap-2.5">
        <canvas
          ref={minimapRef}
          width={98}
          height={98}
          className="border border-slate-600/80 bg-[#080d18]"
        />
        <div className="flex flex-col gap-1 text-[11px] font-mono">
          <div className="px-2.5 py-1 bg-[#080d18]/90 border border-slate-700 text-slate-100 flex items-center gap-3">
            <span>
              ALIVE <strong className="text-[var(--eb-lime)]">{hud.aliveCount}</strong>
            </span>
            {mode === "duo" && (
              <span>
                TEAMS <strong className="text-[var(--eb-cyan)]">{hud.teamsAlive}</strong>
              </span>
            )}
            <span>
              ELIMS <strong className="text-amber-400">{hud.kills}</strong>
            </span>
            <span>
              DMG <strong className="text-sky-300">{hud.damage}</strong>
            </span>
          </div>
          <div className="px-2.5 py-1 bg-[#080d18]/90 border border-slate-700 text-slate-300 flex items-center gap-2">
            <span>{MAPS[mapId].name.toUpperCase()}</span>
            <span className="text-purple-300">ZONE {hud.stormRadius}m</span>
          </div>
          {hud.inStorm && (
            <div className="px-2.5 py-1 bg-purple-950/90 border border-purple-400 text-purple-200 font-bold">
              IN THE STORM! MOVE TO CIRCLE
            </div>
          )}
          {hud.stunned && (
            <div className="px-2.5 py-1 bg-cyan-950/90 border border-cyan-400 text-cyan-200 font-bold">
              STUNNED! SPEED REDUCED
            </div>
          )}
        </div>
      </div>

      {/* Top-Right: Controls & Killfeed */}
      <div className="absolute top-3 right-3 flex flex-col items-end gap-1.5">
        <div className="flex flex-wrap items-center justify-end gap-1.5 text-xs font-mono">
          <button
            type="button"
            onClick={() => setAimAssist((a) => !a)}
            className="px-2 py-1 bg-[#080d18]/90 border text-[11px] font-bold"
            style={{
              borderColor: aimAssist ? "#22d3ee" : "#475569",
              color: aimAssist ? "#22d3ee" : "#94a3b8",
            }}
            title="Toggle Aim Assist (X)"
            data-testid="royale-aim-assist-btn"
          >
            AIM ASSIST: {aimAssist ? "ON" : "OFF"}
          </button>
          <label className="flex items-center gap-1 px-2 py-1 bg-[#080d18]/90 border border-slate-700 text-slate-300">
            SENS
            <input
              type="range"
              min="0.4"
              max="2.2"
              step="0.1"
              value={sensitivity}
              onChange={(e) => setSensitivity(Number(e.target.value))}
              className="w-16 accent-cyan-400"
            />
          </label>
          <button
            type="button"
            onClick={() => setMuted((m) => !m)}
            className="px-2 py-1 bg-[#080d18]/90 border border-slate-700 text-slate-200 hover:border-cyan-400"
            title={muted ? "Unmute SFX" : "Mute SFX"}
          >
            {muted ? <VolumeX size={14} /> : <Volume2 size={14} />}
          </button>
          <button
            type="button"
            onClick={onExit}
            className="px-2.5 py-1 bg-rose-950/90 border border-rose-500/70 text-rose-100 hover:bg-rose-800 flex items-center gap-1"
            data-testid="royale-exit-btn"
          >
            <LogOut size={13} /> LEAVE
          </button>
        </div>

        <div className="pointer-events-none flex flex-col items-end gap-1 mt-1">
          {hud.killFeed.map((kf) => (
            <div
              key={kf.id}
              className="px-2 py-0.5 text-[11px] font-mono bg-[#080d18]/88 border border-slate-700/80 text-slate-200"
            >
              <span className="text-[var(--eb-lime)]">{kf.killer}</span>{" "}
              <span style={{ color: RARITIES[kf.rarity].color }}>[{kf.weaponName}]</span>{" "}
              {kf.headshot && <span className="text-red-400 font-bold">HS </span>}
              <span className="text-rose-300">{kf.victim}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Center Crosshair & Hitmarkers */}
      {readyToDrop && hud.alive && !showScope && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
          <div
            className="relative flex items-center justify-center transition-all duration-100"
            style={{ width: hud.ads ? "22px" : "32px", height: hud.ads ? "22px" : "32px" }}
          >
            <div
              className={`w-1.5 h-1.5 rounded-full ${
                hud.aaActive ? "bg-lime-300" : hud.ads ? "bg-cyan-300" : "bg-white"
              }`}
            />
            <div className="absolute top-0 w-[1.5px] h-2 bg-white/85" />
            <div className="absolute bottom-0 w-[1.5px] h-2 bg-white/85" />
            <div className="absolute left-0 h-[1.5px] w-2 bg-white/85" />
            <div className="absolute right-0 h-[1.5px] w-2 bg-white/85" />
            {hud.hitMarker && (
              <div
                className={`absolute inset-0 flex items-center justify-center font-bold text-lg ${
                  hud.hitMarker === "head" ? "text-red-500" : "text-amber-300"
                }`}
              >
                ×
              </div>
            )}
          </div>
          <div className="absolute mt-12 flex items-center gap-1.5 text-[10px] font-mono font-bold">
            {hud.ads && <span className="px-1 bg-[#080d18]/85 text-cyan-300 border border-cyan-500/60">ADS</span>}
            {hud.aaActive && <span className="px-1 bg-[#080d18]/85 text-lime-300 border border-lime-500/60">AA</span>}
          </div>
        </div>
      )}

      {/* Interact / Heal / Reload / Spectate Center-Lower Prompts */}
      <div className="pointer-events-none absolute left-1/2 -translate-x-1/2 bottom-28 flex flex-col items-center gap-1.5 font-mono text-xs">
        {hud.healBanner && hud.alive && (
          <div className="px-3 py-1 bg-emerald-950/92 border border-emerald-400 text-emerald-200 font-bold">
            {hud.healBanner}
          </div>
        )}
        {hud.interactPrompt && hud.alive && (
          <div
            className="px-3 py-1 bg-[#080d18]/94 border-2 font-bold"
            style={{ borderColor: hud.interactColor, color: hud.interactColor }}
          >
            {hud.interactPrompt}
          </div>
        )}
        {hud.reloadingUntil > 0 && hud.alive && (
          <div className="px-3 py-1 bg-[#080d18]/92 border border-cyan-400 text-cyan-200">
            RELOADING HOPPER... {hud.reloadingUntil}s
          </div>
        )}
        {!hud.alive && hud.spectatingName && (
          <div className="px-3 py-1 bg-[#080d18]/92 border border-cyan-400 text-cyan-200 font-bold">
            ELIMINATED — SPECTATING DUO PARTNER: {hud.spectatingName}
          </div>
        )}
      </div>

      {/* Bottom HUD: Shield + HP + 4 Paintball Gun Slots + Heals */}
      <div className="pointer-events-none absolute bottom-3 left-3 right-3 flex flex-col sm:flex-row sm:items-end justify-between gap-2 font-mono">
        {/* Shield & Health */}
        <div className="w-72 p-2 bg-[#080d18]/90 border border-slate-700 flex flex-col gap-1.5">
          <div className="flex items-center justify-between text-[11px]">
            <span className="flex items-center gap-1 text-sky-300 font-bold">
              <Shield size={12} /> SHIELD {hud.shield}
            </span>
            <span className="text-slate-300">
              POT:{hud.shieldsCount} · MED:{hud.medkitsCount} · BND:{hud.bandagesCount}
            </span>
          </div>
          <div className="w-full h-2 bg-slate-800 overflow-hidden">
            <div className="h-full bg-sky-400 transition-all duration-100" style={{ width: `${hud.shield}%` }} />
          </div>
          <div className="flex items-center justify-between text-[11px]">
            <span className="flex items-center gap-1 text-emerald-300 font-bold">
              <Heart size={12} /> HP {hud.hp}
            </span>
            <span className="text-slate-400">PAINTBALL WRAP: {wrapItem?.name || "Factory Polymer Wrap"}</span>
          </div>
          <div className="w-full h-2.5 bg-slate-800 overflow-hidden">
            <div
              className="h-full transition-all duration-100"
              style={{
                width: `${hud.hp}%`,
                backgroundColor: hud.hp > 50 ? "#22c55e" : hud.hp > 25 ? "#f59e0b" : "#ef4444",
              }}
            />
          </div>
        </div>

        {/* Active Paintball Marker + 4 Gun Slots + Dedicated Heal Slots */}
        <div className="flex flex-col items-end gap-1.5">
          {activeWeapon && activeStats && (
            <div className="px-3 py-1 bg-[#080d18]/90 border border-slate-700 text-xs flex items-center gap-3">
              <span className="font-bold" style={{ color: activeRarity.color }}>
                {activeRarity.label.toUpperCase()} {activeDef.name.toUpperCase()}
              </span>
              <span className="text-slate-100 text-sm font-bold">
                {activeWeapon.ammo} / {activeStats.magSize}
              </span>
              <span className="text-slate-400 hidden sm:inline">
                DMG {activeStats.totalBodyDamage} · RNG {activeStats.range}m · RMB/V ADS
              </span>
            </div>
          )}

          <div className="flex items-center gap-1.5">
            {[0, 1, 2, 3].map((idx) => {
              const slot = hud.slots[idx];
              const isSelected = idx === hud.activeSlot;
              const r = slot ? RARITIES[slot.rarity] : null;
              const w = slot ? WEAPONS[slot.weaponId] : null;
              return (
                <div
                  key={idx}
                  className="w-20 sm:w-24 h-12 px-1.5 py-1 bg-[#080d18]/92 flex flex-col justify-between text-[10px]"
                  style={{
                    border: `2px solid ${isSelected ? "#bef264" : r ? r.color : "#334155"}`,
                    opacity: slot ? 1 : 0.45,
                  }}
                >
                  <div className="flex items-center justify-between text-slate-400">
                    <span>{idx + 1}</span>
                    {r && <span style={{ color: r.color }}>{r.short}</span>}
                  </div>
                  <div className="truncate font-bold text-slate-100">{w ? w.name : "EMPTY"}</div>
                </div>
              );
            })}
            <div className="w-16 h-12 px-1.5 py-1 bg-[#080d18]/92 border-2 border-sky-500/70 flex flex-col justify-between text-[10px]">
              <div className="flex items-center justify-between text-sky-300">
                <span>5/G</span>
                <span>SHD</span>
              </div>
              <div className="font-bold text-slate-100">POT: {hud.shieldsCount}</div>
            </div>
            <div className="w-20 h-12 px-1.5 py-1 bg-[#080d18]/92 border-2 border-emerald-500/70 flex flex-col justify-between text-[10px]">
              <div className="flex items-center justify-between text-emerald-300">
                <span>6/H/F</span>
                <span>HEAL</span>
              </div>
              <div className="font-bold text-slate-100">
                M:{hud.medkitsCount} B:{hud.bandagesCount}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Step 1: Pre-Drop Instruction Gate ("Press I'm Ready to be dropped in") */}
      {!readyToDrop && hud.alive && (
        <div
          className="absolute inset-0 flex items-center justify-center bg-[#060913]/82 p-3"
          data-testid="royale-pre-drop-briefing"
        >
          <div className="p-5 bg-[#0b101d] border-2 border-[var(--eb-lime)] max-w-lg w-full text-center font-mono space-y-3">
            <div className="text-xs font-bold text-[var(--eb-cyan)] tracking-widest">
              PAINTBALL BATTLEFIELD · {MAPS[mapId].name.toUpperCase()} · {mode.toUpperCase()}
            </div>
            <div className="flex items-center justify-center gap-2 text-xl font-extrabold text-[var(--eb-lime)]">
              <Crosshair size={22} /> BATTLEFIELD INSTRUCTIONS
            </div>
            <p className="text-xs text-slate-300">
              All 20 markers fire high-velocity paintballs! Loot rarity-beamed markers (Common → Prismatic), hit bounce
              pads &amp; lily pads for air launches, use <strong>ADS</strong> to tighten aim, and score elims for{" "}
              <strong>+50 Siphon</strong>!
            </p>
            <div className="grid grid-cols-2 gap-2 text-[11px] text-left text-slate-200 bg-slate-900/90 p-3 border border-slate-700">
              <span><strong>WASD + Shift</strong> Move / Sprint</span>
              <span><strong>Mouse Left</strong> Look &amp; Fire Paintballs</span>
              <span><strong>Right-Click / V</strong> Weapon ADS / Scope</span>
              <span><strong>F / 5(G) / 6(H)</strong> Smart / Shield / HP Heal</span>
              <span><strong>E</strong> Open Chests &amp; Pick Up Loot</span>
              <span><strong>1–4 / Wheel / R</strong> Switch Guns / Reload</span>
              <span><strong>Space / C</strong> Jump / Crouch</span>
              <span><strong>X</strong> Aim Assist · <strong>P</strong> Unlock Mouse</span>
            </div>
            <button
              type="button"
              onClick={() => beginDropRef.current?.()}
              className="eb-btn eb-btn-primary w-full py-3 text-sm font-extrabold tracking-wide cursor-pointer"
              data-testid="royale-ready-drop-btn"
            >
              I&apos;M READY — DROP ME IN!
            </button>
          </div>
        </div>
      )}

      {/* Post-Drop P-Key Pause & Settings Overlay (Sensitivity + Aim Assist + Sound) */}
      {readyToDrop && !locked && hud.alive && !victorySummary && !onlineMatchResult && (
        <div
          className="absolute inset-0 flex items-center justify-center bg-[#060913]/74 cursor-pointer p-3"
          data-testid="royale-pause-overlay"
          onClick={() => {
            try {
              mountRef.current?.querySelector("canvas")?.requestPointerLock();
            } catch {
              // ignore
            }
          }}
        >
          <div
            className="p-5 bg-[#0b101d] border-2 border-[var(--eb-cyan)] max-w-md w-full text-center font-mono space-y-3 cursor-default"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-center gap-2 text-lg font-extrabold text-[var(--eb-lime)]">
              <Crosshair size={20} /> PAUSED · AIM &amp; SETTINGS
            </div>
            <p className="text-[11px] text-slate-400">
              Press <strong className="text-slate-200">P</strong> anytime in-game to unlock mouse &amp; tweak settings
            </p>

            {/* Interactive Sensitivity & Aim Assist Controls */}
            <div className="p-3 bg-slate-900/90 border border-slate-700 space-y-2.5 text-left text-xs">
              <div className="flex items-center justify-between gap-3">
                <span className="font-bold text-slate-200">MOUSE SENSITIVITY</span>
                <span className="text-[var(--eb-cyan)] font-bold">{sensitivity.toFixed(1)}x</span>
              </div>
              <input
                type="range"
                min="0.4"
                max="2.2"
                step="0.1"
                value={sensitivity}
                onChange={(e) => setSensitivity(Number(e.target.value))}
                className="w-full accent-cyan-400 cursor-pointer"
                data-testid="pause-sensitivity-slider"
              />

              <div className="flex items-center justify-between pt-1 border-t border-slate-800">
                <div>
                  <div className="font-bold text-slate-200">AIM ASSIST</div>
                  <div className="text-[10px] text-slate-400">Magnetic target tracking (Shortcut: X)</div>
                </div>
                <button
                  type="button"
                  onClick={() => setAimAssist((a) => !a)}
                  className="px-3 py-1 border font-bold text-xs cursor-pointer"
                  style={{
                    borderColor: aimAssist ? "#22d3ee" : "#475569",
                    backgroundColor: aimAssist ? "rgba(34, 211, 238, 0.14)" : "rgba(15, 23, 42, 0.8)",
                    color: aimAssist ? "#22d3ee" : "#94a3b8",
                  }}
                  data-testid="pause-aim-assist-toggle"
                >
                  {aimAssist ? "ON" : "OFF"}
                </button>
              </div>

              <div className="flex items-center justify-between pt-1 border-t border-slate-800">
                <span className="font-bold text-slate-200">SOUND FX</span>
                <button
                  type="button"
                  onClick={() => setMuted((m) => !m)}
                  className="px-3 py-1 border border-slate-600 text-slate-200 hover:border-cyan-400 text-xs cursor-pointer"
                >
                  {muted ? "MUTED" : "ON"}
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-1.5 text-[11px] text-left text-slate-300 bg-slate-900/70 p-2 border border-slate-800">
              <span><strong>WASD</strong> Move · <strong>Shift</strong> Sprint</span>
              <span><strong>Right Click / V</strong> ADS</span>
              <span><strong>F / 5 / 6</strong> Heals · <strong>E</strong> Loot</span>
              <span><strong>1–4 / R</strong> Guns · <strong>P</strong> Pause</span>
            </div>

            <div className="flex items-center gap-2 pt-1">
              <button
                type="button"
                onClick={() => {
                  try {
                    mountRef.current?.querySelector("canvas")?.requestPointerLock();
                  } catch {
                    // ignore
                  }
                }}
                className="eb-btn eb-btn-primary flex-1 py-2 font-extrabold cursor-pointer"
                data-testid="pause-resume-btn"
              >
                RESUME GAME
              </button>
              <button
                type="button"
                onClick={onExit}
                className="eb-btn py-2 px-3 cursor-pointer"
                data-testid="pause-menu-btn"
              >
                BACK TO MENU
              </button>
            </div>
          </div>
        </div>
      )}

      {/* In-Game VICTORY! Celebration Screen */}
      {readyToDrop && (victorySummary || onlineMatchResult?.won) && (
        <div
          className="absolute inset-0 flex items-center justify-center bg-[#06120c]/84 p-3"
          data-testid="royale-victory-screen"
        >
          <div className="p-6 bg-[#0b101d] border-2 border-[var(--eb-lime)] max-w-md w-full text-center font-mono space-y-4">
            <div className="space-y-1">
              <div
                className="text-4xl sm:text-5xl font-black tracking-wider text-[var(--eb-lime)]"
                style={{ textShadow: "0 3px 0 #365314, 0 0 18px rgba(190, 242, 100, 0.55)" }}
              >
                VICTORY!
              </div>
              <div className="text-xs font-extrabold text-[var(--eb-cyan)] tracking-widest">
                #1 OF {onlineMatchResult ? onlineMatchResult.totalPlayers : victorySummary?.totalPlayers ?? hud.totalPlayers} · {MAPS[mapId].name.toUpperCase()}
              </div>
              {victorySummary && (
                <div className="text-[11px] font-bold text-slate-300">
                  SURVIVED {victorySummary.survivalSec}s · {mode.toUpperCase()} WIN
                </div>
              )}
              {onlineMatchResult && (
                <div className="text-[11px] font-bold text-amber-300">
                  REWARDS: +{onlineMatchResult.coins_awarded} COINS · +{onlineMatchResult.xp_awarded} XP
                </div>
              )}
            </div>

            <div className="grid grid-cols-3 gap-2 p-3 bg-slate-900/90 border border-slate-700 text-xs">
              <div>
                <div className="text-[10px] text-slate-400">POSITION</div>
                <div className="text-base font-extrabold text-[var(--eb-lime)]">
                  #1 / {onlineMatchResult ? onlineMatchResult.totalPlayers : victorySummary?.totalPlayers ?? hud.totalPlayers}
                </div>
              </div>
              <div>
                <div className="text-[10px] text-slate-400">ELIMS</div>
                <div className="text-base font-extrabold text-amber-300">
                  {onlineMatchResult ? onlineMatchResult.kills : victorySummary?.kills ?? hud.kills}
                </div>
              </div>
              <div>
                <div className="text-[10px] text-slate-400">DAMAGE</div>
                <div className="text-base font-extrabold text-sky-300">
                  {onlineMatchResult ? onlineMatchResult.damage : victorySummary?.damage ?? hud.damage}
                </div>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-2">
              {onQuickRedrop && (
                <button
                  type="button"
                  onClick={onQuickRedrop}
                  className="eb-btn eb-btn-primary flex-1 py-2.5 text-sm font-extrabold cursor-pointer"
                  data-testid="victory-redrop-btn"
                >
                  DROP STRAIGHT BACK IN
                </button>
              )}
              <button
                type="button"
                onClick={onExit}
                className="eb-btn flex-1 py-2.5 text-sm font-bold cursor-pointer"
                data-testid="victory-menu-btn"
              >
                BACK TO MENU
              </button>
            </div>
          </div>
        </div>
      )}

      {/* SPLAT! In-Game Death & Position Screen */}
      {readyToDrop &&
        !victorySummary &&
        !onlineMatchResult?.won &&
        (!hud.alive || Boolean(onlineMatchResult && !onlineMatchResult.won)) &&
        (!spectatingMode || !hud.spectatingName || Boolean(onlineMatchResult)) && (() => {
          const deathPos =
            onlineMatchResult?.placement ??
            splatSummary?.placement ??
            (hud.placement > 0 ? hud.placement : Math.max(2, hud.teamsAlive + 1));
          const deathTotal =
            onlineMatchResult?.totalPlayers ??
            splatSummary?.totalPlayers ??
            hud.totalPlayers;
          return (
            <div
              className="absolute inset-0 flex items-center justify-center bg-[#0d0310]/85 p-3"
              data-testid="royale-splat-screen"
            >
              <div className="p-6 bg-[#0b101d] border-2 border-rose-500 max-w-md w-full text-center font-mono space-y-4">
                <div className="space-y-1">
                  <div
                    className="text-4xl sm:text-5xl font-black tracking-wider text-rose-500"
                    style={{ textShadow: "0 3px 0 #881337, 0 0 18px rgba(244, 63, 94, 0.55)" }}
                  >
                    SPLAT!
                  </div>
                  <div className="text-sm font-extrabold text-rose-200 tracking-widest">
                    POSITION #{deathPos} OF {deathTotal}
                  </div>
                  {hud.killedBy && (
                    <div className="text-[11px] text-amber-300">
                      Eliminated by <strong>{hud.killedBy}</strong>
                      {hud.killedWeapon ? ` with ${hud.killedWeapon}` : ""}
                    </div>
                  )}
                  {splatSummary && (
                    <div className="text-[11px] font-bold text-slate-300">
                      SURVIVED {splatSummary.survivalSec}s · {MAPS[mapId].name.toUpperCase()}
                    </div>
                  )}
                  {onlineMatchResult && !onlineMatchResult.won && (
                    <div className="text-[11px] font-bold text-amber-200">
                      +{onlineMatchResult.coins_awarded} COINS · +{onlineMatchResult.xp_awarded} XP
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-4 gap-1.5 p-3 bg-slate-900/90 border border-slate-700 text-xs">
                  <div>
                    <div className="text-[10px] text-slate-400">POSITION</div>
                    <div className="text-base font-extrabold text-rose-400">#{deathPos}</div>
                  </div>
                  <div>
                    <div className="text-[10px] text-slate-400">ELIMS</div>
                    <div className="text-base font-extrabold text-amber-300">
                      {onlineMatchResult ? onlineMatchResult.kills : hud.kills}
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] text-slate-400">DAMAGE</div>
                    <div className="text-base font-extrabold text-sky-300">
                      {onlineMatchResult ? onlineMatchResult.damage : hud.damage}
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] text-slate-400">MAP</div>
                    <div className="text-[11px] font-bold text-slate-100 mt-1 truncate">
                      {MAPS[mapId].name.toUpperCase()}
                    </div>
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row gap-2">
                  {onQuickRedrop && (
                    <button
                      type="button"
                      onClick={onQuickRedrop}
                      className="eb-btn eb-btn-primary flex-1 py-2.5 text-sm font-extrabold cursor-pointer"
                      data-testid="splat-redrop-btn"
                    >
                      DROP STRAIGHT BACK IN
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={onExit}
                    className="eb-btn flex-1 py-2.5 text-sm font-bold cursor-pointer"
                    data-testid="splat-menu-btn"
                  >
                    BACK TO MENU
                  </button>
                </div>

                {hud.spectatingName && !splatSummary && !onlineMatchResult && (
                  <button
                    type="button"
                    onClick={() => setSpectatingMode(true)}
                    className="w-full py-1.5 border border-cyan-500/70 text-cyan-300 text-xs font-bold hover:bg-cyan-950/40 cursor-pointer"
                  >
                    SPECTATE DUO PARTNER ({hud.spectatingName})
                  </button>
                )}
              </div>
            </div>
          );
        })()}

      {/* Optional Duo Spectate Overlay Bar when Spectating Partner */}
      {readyToDrop && !hud.alive && spectatingMode && hud.spectatingName && !onlineMatchResult && !victorySummary && (
        <div className="absolute bottom-24 left-1/2 -translate-x-1/2 flex items-center gap-2 p-2 bg-[#0b101d]/95 border-2 border-cyan-400 font-mono text-xs">
          <span className="text-cyan-200 font-bold">SPECTATING: {hud.spectatingName}</span>
          <button
            type="button"
            onClick={() => setSpectatingMode(false)}
            className="px-2 py-1 border border-rose-400 text-rose-300 font-bold cursor-pointer"
          >
            DEATH SCREEN
          </button>
          {onQuickRedrop && (
            <button
              type="button"
              onClick={onQuickRedrop}
              className="px-2 py-1 bg-[var(--eb-lime)] text-black font-extrabold cursor-pointer"
            >
              DROP BACK IN
            </button>
          )}
        </div>
      )}
    </div>
  );
}
