import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import {
  ChevronLeft,
  ChevronRight,
  Compass,
  Crosshair,
  Eye,
  Flag,
  ListOrdered,
  LogOut,
  Map as MapIcon,
  RotateCcw,
  Volume2,
  VolumeX,
} from "lucide-react";
import {
  CLUB_BY_ID,
  COURSE_THEMES,
  ClubId,
  GOLF_CLUBS,
  GolferLook,
  HoleDef,
  METERS_TO_YARDS,
  TerrainSurface,
  recommendClub,
  sampleTerrain,
} from "@/lib/golf3dCourses";
import {
  BuiltHoleScene,
  GolfSkinDescriptor,
  GolferRigHandle,
  ShotPrediction,
  buildGolferRig,
  buildHoleEnvironment,
  computeAimArcPoints,
  computeShotVelocity,
  createGolfBallMaterial,
  createRoomEnv,
  detectSoftwareGl,
  playGolfSfx,
  predictShotPath,
  stepBallPhysics,
} from "@/lib/golf3dScene";

export interface OpponentLiveGolfState {
  name: string;
  holeIndex: number;
  bx: number;
  by: number;
  bz: number;
  strokes: number;
  totalStrokes: number;
  done: boolean;
  look?: GolferLook;
  ballSkin?: GolfSkinDescriptor | null;
  clubSkin?: GolfSkinDescriptor | null;
}

export interface HoleScoreRecord {
  holeId: number;
  holeName: string;
  courseId: string;
  par: number;
  strokes: number;
}

export interface Golf3DRoundSummary {
  holes: HoleScoreRecord[];
  totalStrokes: number;
  totalPar: number;
  relToPar: number;
  elapsedSec: number;
  scorePoints: number;
}

interface Golf3DArenaProps {
  holes: HoleDef[];
  playerName: string;
  golferLook: GolferLook;
  ballSkin?: GolfSkinDescriptor | null;
  clubSkin?: GolfSkinDescriptor | null;
  trailSkin?: GolfSkinDescriptor | null;
  opponentRef?: React.MutableRefObject<OpponentLiveGolfState | null>;
  onShotBroadcast?: (payload: {
    holeIndex: number;
    bx: number;
    by: number;
    bz: number;
    strokes: number;
    totalStrokes: number;
  }) => void;
  onHoleDoneBroadcast?: (payload: {
    holeIndex: number;
    strokes: number;
    totalStrokes: number;
    doneAll: boolean;
    elapsedSec: number;
  }) => void;
  onRoundComplete: (summary: Golf3DRoundSummary) => void;
  onExit: () => void;
  extraTopBadge?: string;
}

const MAX_TRAIL_DOTS = 44;

function trailColorAt(
  trailSkin: GolfSkinDescriptor | null | undefined,
  idx: number
): THREE.Color {
  const pat = trailSkin?.pattern || "solid";
  if (pat === "rainbow") {
    return new THREE.Color().setHSL((idx * 0.085) % 1, 0.95, 0.58);
  }
  const main = new THREE.Color(trailSkin?.value || "#f8fafc");
  const alt = new THREE.Color(trailSkin?.alt || trailSkin?.value || "#94a3b8");
  if (pat === "stripes" || pat === "dots" || pat === "chrome") {
    return idx % 2 === 0 ? main : alt;
  }
  return main;
}

function scoreLabel(strokes: number, par: number): string {
  const diff = strokes - par;
  if (strokes === 1) return "HOLE IN ONE!";
  if (diff <= -3) return "ALBATROSS!";
  if (diff === -2) return "EAGLE!";
  if (diff === -1) return "BIRDIE!";
  if (diff === 0) return "PAR";
  if (diff === 1) return "BOGEY";
  if (diff === 2) return "DOUBLE BOGEY";
  return `+${diff} OVER PAR`;
}

export default function Golf3DArena({
  holes,
  playerName,
  golferLook,
  ballSkin,
  clubSkin,
  trailSkin,
  opponentRef,
  onShotBroadcast,
  onHoleDoneBroadcast,
  onRoundComplete,
  onExit,
  extraTopBadge,
}: Golf3DArenaProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);

  const [holeIdx, setHoleIdx] = useState(0);
  const currentHole = holes[holeIdx] || holes[0];
  const courseTheme = COURSE_THEMES[currentHole.courseId];

  const [clubId, setClubId] = useState<ClubId>(() =>
    recommendClub(
      Math.hypot(currentHole.pin.x - currentHole.tee.x, currentHole.pin.z - currentHole.tee.z),
      "tee"
    )
  );
  const [surface, setSurface] = useState<TerrainSurface>("tee");
  const [distYards, setDistYards] = useState(() =>
    Math.round(
      Math.hypot(currentHole.pin.x - currentHole.tee.x, currentHole.pin.z - currentHole.tee.z) *
        METERS_TO_YARDS
    )
  );
  const [strokes, setStrokes] = useState(0);
  const [totalStrokes, setTotalStrokes] = useState(0);
  const [completedHoles, setCompletedHoles] = useState<HoleScoreRecord[]>([]);
  const [holePhase, setHolePhase] = useState<"aiming" | "flight" | "holed" | "round_over">("aiming");
  const [callout, setCallout] = useState("");
  const [scoutCam, setScoutCam] = useState(false);
  const [soundOn, setSoundOn] = useState(true);
  const [showMap, setShowMap] = useState(true);
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [showScorecard, setShowScorecard] = useState(false);
  const [previewPowerPct, setPreviewPowerPct] = useState(90);
  const [swingMeter, setSwingMeter] = useState(0);
  const [isCharging, setIsCharging] = useState(false);
  const [webglLost, setWebglLost] = useState(false);
  const [landHud, setLandHud] = useState<{
    carryYards: number;
    totalYards: number;
    surface: TerrainSurface;
    outcome: ShotPrediction["outcome"];
  } | null>(null);

  const minimapCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const minimapBaseRef = useRef<{ holeId: number; canvas: HTMLCanvasElement } | null>(null);
  const showMapRef = useRef(showMap);
  showMapRef.current = showMap;

  // Sync opponent snapshot readout periodically
  const [oppHud, setOppHud] = useState<{
    name: string;
    holeIndex: number;
    strokes: number;
    totalStrokes: number;
    done: boolean;
  } | null>(null);

  const roundStartRef = useRef(performance.now());
  const soundRef = useRef(soundOn);
  soundRef.current = soundOn;

  const clubRef = useRef(clubId);
  clubRef.current = clubId;

  const previewPowerRef = useRef(previewPowerPct);
  previewPowerRef.current = previewPowerPct;

  const scoutCamRef = useRef(scoutCam);
  scoutCamRef.current = scoutCam;

  const holePhaseRef = useRef(holePhase);
  holePhaseRef.current = holePhase;

  const strokesRef = useRef(strokes);
  strokesRef.current = strokes;

  const totalStrokesRef = useRef(totalStrokes);
  totalStrokesRef.current = totalStrokes;

  const holeIdxRef = useRef(holeIdx);
  holeIdxRef.current = holeIdx;

  const holesRef = useRef(holes);
  holesRef.current = holes;

  const completedRef = useRef(completedHoles);
  completedRef.current = completedHoles;

  const lookRef = useRef(golferLook);
  lookRef.current = golferLook;
  const ballSkinRef = useRef(ballSkin);
  ballSkinRef.current = ballSkin;
  const clubSkinRef = useRef(clubSkin);
  clubSkinRef.current = clubSkin;
  const trailSkinRef = useRef(trailSkin);
  trailSkinRef.current = trailSkin;

  const callbacksRef = useRef({ onShotBroadcast, onHoleDoneBroadcast, onRoundComplete });
  callbacksRef.current = { onShotBroadcast, onHoleDoneBroadcast, onRoundComplete };

  // Mutable 3D Simulation State
  const simRef = useRef({
    ballPos: new THREE.Vector3(currentHole.tee.x, 0.2, currentHole.tee.z),
    ballVel: new THREE.Vector3(0, 0, 0),
    safeLie: new THREE.Vector3(currentHole.tee.x, 0.2, currentHole.tee.z),
    aimYaw: Math.atan2(currentHole.pin.x - currentHole.tee.x, -(currentHole.pin.z - currentHole.tee.z)),
    camPos: new THREE.Vector3(currentHole.tee.x, 4, currentHole.tee.z + 10),
    camLook: new THREE.Vector3(currentHole.pin.x, 1, currentHole.pin.z),
    charging: false,
    chargeVal: 0,
    chargeDir: 1,
    followTimer: 0,
    trailPoints: [] as Array<{ pos: THREE.Vector3; life: number }>,
    trailAccum: 0,
    dragActive: false,
    dragLastX: 0,
    keys: new Set<string>(),
    needHoleRebuild: true,
    syncTimer: 0,
  });

  // Reset ball to current hole tee whenever holeIdx changes
  const initHoleState = useCallback((idx: number) => {
    const h = holesRef.current[idx] || holesRef.current[0];
    const teeY = sampleTerrain(h, h.tee.x, h.tee.z).height + 0.16;
    const sim = simRef.current;
    sim.ballPos.set(h.tee.x, teeY, h.tee.z);
    sim.safeLie.copy(sim.ballPos);
    sim.ballVel.set(0, 0, 0);
    sim.aimYaw = Math.atan2(h.pin.x - h.tee.x, -(h.pin.z - h.tee.z));
    sim.camPos.set(
      h.tee.x - Math.sin(sim.aimYaw) * 6.5,
      teeY + 3.2,
      h.tee.z + Math.cos(sim.aimYaw) * 6.5
    );
    sim.camLook.set(h.pin.x, teeY + 0.5, h.pin.z);
    sim.charging = false;
    sim.chargeVal = 0;
    sim.followTimer = 0;
    sim.trailPoints = [];
    sim.needHoleRebuild = true;

    const dMeters = Math.hypot(h.pin.x - h.tee.x, h.pin.z - h.tee.z);
    setDistYards(Math.round(dMeters * METERS_TO_YARDS));
    setSurface("tee");
    setStrokes(0);
    setCallout("");
    setScoutCam(false);
    setHolePhase("aiming");
    setSwingMeter(0);
    setIsCharging(false);
    setClubId(recommendClub(dMeters, "tee"));
  }, []);

  useEffect(() => {
    initHoleState(holeIdx);
  }, [holeIdx, initHoleState]);

  const strikeBall = useCallback((power01: number) => {
    if (holePhaseRef.current !== "aiming") return;
    const h = holesRef.current[holeIdxRef.current];
    const sim = simRef.current;
    const club = CLUB_BY_ID[clubRef.current];
    const lieSample = sampleTerrain(h, sim.ballPos.x, sim.ballPos.z);

    sim.safeLie.copy(sim.ballPos);
    sim.trailPoints = [{ pos: sim.ballPos.clone(), life: 1 }];
    sim.followTimer = 0.72;

    // Slight natural sweet-spot accuracy deviation around 92-100% power
    const accuracyOffset = Math.max(-0.5, Math.min(0.5, (power01 - 0.94) * 1.1));
    const v = computeShotVelocity(club, Math.max(0.12, power01), accuracyOffset, sim.aimYaw, lieSample.surface);
    sim.ballVel.copy(v);

    const nextS = strokesRef.current + 1;
    const nextTot = totalStrokesRef.current + 1;
    setStrokes(nextS);
    setTotalStrokes(nextTot);
    setHolePhase("flight");
    setCallout("");
    setScoutCam(false);

    if (club.id === "putter") playGolfSfx("putt", soundRef.current);
    else if (lieSample.surface === "bunker") playGolfSfx("bunker", soundRef.current);
    else if (club.id === "driver" || club.id === "3wood") playGolfSfx("drive", soundRef.current);
    else playGolfSfx("iron", soundRef.current);

    callbacksRef.current.onShotBroadcast?.({
      holeIndex: holeIdxRef.current,
      bx: sim.ballPos.x,
      by: sim.ballPos.y,
      bz: sim.ballPos.z,
      strokes: nextS,
      totalStrokes: nextTot,
    });
  }, []);

  const beginCharge = useCallback(() => {
    if (holePhaseRef.current !== "aiming") return;
    const sim = simRef.current;
    if (sim.charging) return;
    sim.charging = true;
    sim.chargeVal = 0.08;
    sim.chargeDir = 1;
    setIsCharging(true);
    setSwingMeter(8);
  }, []);

  const releaseCharge = useCallback(() => {
    const sim = simRef.current;
    if (!sim.charging) return;
    sim.charging = false;
    setIsCharging(false);
    const p = Math.max(0.12, sim.chargeVal);
    setSwingMeter(0);
    strikeBall(p);
  }, [strikeBall]);

  const quickSwingAtTarget = useCallback(() => {
    if (holePhaseRef.current !== "aiming") return;
    const sim = simRef.current;
    sim.charging = false;
    setIsCharging(false);
    setSwingMeter(0);
    strikeBall(previewPowerRef.current / 100);
  }, [strikeBall]);

  const aimAtPin = useCallback(() => {
    const h = holesRef.current[holeIdxRef.current];
    const sim = simRef.current;
    sim.aimYaw = Math.atan2(h.pin.x - sim.ballPos.x, -(h.pin.z - sim.ballPos.z));
  }, []);

  const dropToSafeLie = useCallback(() => {
    if (holePhaseRef.current !== "aiming") return;
    const sim = simRef.current;
    sim.ballPos.copy(sim.safeLie);
    setStrokes((s) => s + 1);
    setTotalStrokes((t) => t + 1);
    setCallout("UNPLAYABLE DROP (+1 PENALTY)");
  }, []);

  // Keyboard bindings
  useEffect(() => {
    const isTyping = (t: EventTarget | null) =>
      t instanceof HTMLElement && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.isContentEditable);

    const onDown = (e: KeyboardEvent) => {
      if (isTyping(e.target)) return;
      const k = e.key.toLowerCase();
      simRef.current.keys.add(k);

      if (k === "h" && !e.repeat) {
        setDockCollapsed((c) => !c);
      } else if (k === "v" && !e.repeat) {
        setScoutCam((c) => !c);
      } else if (k === "m" && !e.repeat) {
        setShowMap((m) => !m);
      } else if (k === "r" && !e.repeat) {
        aimAtPin();
      } else if (k >= "1" && k <= "8" && !e.repeat) {
        const idx = Number(k) - 1;
        if (GOLF_CLUBS[idx]) setClubId(GOLF_CLUBS[idx].id);
      } else if (e.code === "Space" && !e.repeat && holePhaseRef.current === "aiming") {
        e.preventDefault();
        beginCharge();
      }
    };

    const onUp = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      simRef.current.keys.delete(k);
      if (e.code === "Space" && simRef.current.charging) {
        e.preventDefault();
        releaseCharge();
      }
    };

    window.addEventListener("keydown", onDown);
    window.addEventListener("keyup", onUp);
    return () => {
      window.removeEventListener("keydown", onDown);
      window.removeEventListener("keyup", onUp);
    };
  }, [aimAtPin, beginCharge, releaseCharge]);

  // Core Three.js WebGL Mount + Physics Loop (Isolated once!)
  const rigRef = useRef<GolferRigHandle | null>(null);
  const ballMatRef = useRef<THREE.MeshStandardMaterial | null>(null);

  useEffect(() => {
    if (rigRef.current) {
      rigRef.current.applyLook(golferLook, clubSkin);
    }
  }, [golferLook, clubSkin]);

  useEffect(() => {
    if (ballMatRef.current) {
      const prevMap = ballMatRef.current.map;
      const nextMat = createGolfBallMaterial(ballSkin, 4);
      ballMatRef.current.map = nextMat.map;
      ballMatRef.current.roughness = nextMat.roughness;
      ballMatRef.current.metalness = nextMat.metalness;
      ballMatRef.current.emissive.copy(nextMat.emissive);
      ballMatRef.current.emissiveIntensity = nextMat.emissiveIntensity;
      ballMatRef.current.needsUpdate = true;
      prevMap?.dispose();
    }
  }, [ballSkin]);

  useEffect(() => {
    const el = mountRef.current;
    if (!el) return;

    const isSoftwareGl = detectSoftwareGl();
    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: "high-performance",
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setSize(el.clientWidth || 960, el.clientHeight || 620);

    el.innerHTML = "";
    el.appendChild(renderer.domElement);

    const onContextLost = (ev: Event) => {
      ev.preventDefault();
      setWebglLost(true);
    };
    const onContextRestored = () => {
      setWebglLost(false);
    };
    renderer.domElement.addEventListener("webglcontextlost", onContextLost);
    renderer.domElement.addEventListener("webglcontextrestored", onContextRestored);

    const scene = new THREE.Scene();
    const envTex = createRoomEnv(renderer);
    scene.environment = envTex;
    const maxAniso = renderer.capabilities.getMaxAnisotropy();

    const camera = new THREE.PerspectiveCamera(
      52,
      (el.clientWidth || 960) / (el.clientHeight || 620),
      0.2,
      1400
    );

    const hemiLight = new THREE.HemisphereLight("#bfe3ff", "#3b5e2b", 0.85);
    scene.add(hemiLight);

    const sunLight = new THREE.DirectionalLight("#fff1d0", 1.9);
    sunLight.castShadow = !isSoftwareGl;
    sunLight.shadow.mapSize.width = 2048;
    sunLight.shadow.mapSize.height = 2048;
    sunLight.shadow.camera.near = 10;
    sunLight.shadow.camera.far = 520;
    sunLight.shadow.camera.left = -120;
    sunLight.shadow.camera.right = 120;
    sunLight.shadow.camera.top = 150;
    sunLight.shadow.camera.bottom = -150;
    sunLight.shadow.bias = -0.0005;
    sunLight.shadow.normalBias = 0.02;
    scene.add(sunLight);
    scene.add(sunLight.target);

    // Golfer Rig
    const golfer = buildGolferRig(lookRef.current, clubSkinRef.current);
    scene.add(golfer.group);
    rigRef.current = golfer;

    // Opponent Golfer Rig (hidden unless online / opponent present)
    const oppRig = buildGolferRig(lookRef.current, null);
    oppRig.group.visible = false;
    scene.add(oppRig.group);
    const oppBall = new THREE.Mesh(
      new THREE.SphereGeometry(0.16, 14, 12),
      new THREE.MeshStandardMaterial({ color: "#ff2fb9", emissive: "#ff2fb9", emissiveIntensity: 0.25 })
    );
    oppBall.visible = false;
    scene.add(oppBall);

    // Player Golf Ball + Ground Contact Ring
    const ballMat = createGolfBallMaterial(ballSkinRef.current, maxAniso);
    ballMatRef.current = ballMat;
    const ballGeo = new THREE.SphereGeometry(0.16, 18, 14);
    const ballMesh = new THREE.Mesh(ballGeo, ballMat);
    ballMesh.castShadow = true;
    scene.add(ballMesh);

    const ballHaloGeo = new THREE.RingGeometry(0.22, 0.34, 24);
    ballHaloGeo.rotateX(-Math.PI / 2);
    const ballHaloMat = new THREE.MeshBasicMaterial({
      color: "#fde047",
      transparent: true,
      opacity: 0.65,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const ballHalo = new THREE.Mesh(ballHaloGeo, ballHaloMat);
    scene.add(ballHalo);

    // Live Aim Arc Preview Dots (InstancedMesh of 24 spheres)
    const AIM_COUNT = 24;
    const aimDotGeo = new THREE.SphereGeometry(0.16, 8, 8);
    const aimDotMat = new THREE.MeshBasicMaterial({
      color: "#ffffff",
      transparent: true,
      opacity: 0.85,
    });
    const aimInst = new THREE.InstancedMesh(aimDotGeo, aimDotMat, AIM_COUNT);
    aimInst.frustumCulled = false;
    scene.add(aimInst);

    // Dynamic 3D Ball Trail (InstancedMesh of MAX_TRAIL_DOTS spheres)
    const trailGeo = new THREE.SphereGeometry(0.14, 10, 8);
    const trailMat = new THREE.MeshBasicMaterial({
      color: "#ffffff",
      transparent: true,
      opacity: 0.85,
    });
    const trailInst = new THREE.InstancedMesh(trailGeo, trailMat, MAX_TRAIL_DOTS);
    trailInst.frustumCulled = false;
    scene.add(trailInst);

    // 3D Predicted Landing Target & Carry Rings on Terrain
    const landRingGeo = new THREE.RingGeometry(0.95, 1.42, 28);
    landRingGeo.rotateX(-Math.PI / 2);
    const landRingMat = new THREE.MeshBasicMaterial({
      color: "#a3e635",
      transparent: true,
      opacity: 0.9,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const landRingMesh = new THREE.Mesh(landRingGeo, landRingMat);
    landRingMesh.visible = false;
    scene.add(landRingMesh);

    const carryRingGeo = new THREE.RingGeometry(0.45, 0.72, 22);
    carryRingGeo.rotateX(-Math.PI / 2);
    const carryRingMat = new THREE.MeshBasicMaterial({
      color: "#38bdf8",
      transparent: true,
      opacity: 0.85,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const carryRingMesh = new THREE.Mesh(carryRingGeo, carryRingMat);
    carryRingMesh.visible = false;
    scene.add(carryRingMesh);

    let builtHole: BuiltHoleScene | null = null;
    let builtHoleId = -1;

    const rebuildHole = (h: HoleDef) => {
      if (builtHole) {
        scene.remove(builtHole.root);
        builtHole.cleanup();
        builtHole = null;
      }
      builtHole = buildHoleEnvironment(h, maxAniso, isSoftwareGl);
      scene.add(builtHole.root);
      builtHoleId = h.id;

      const theme = COURSE_THEMES[h.courseId];
      scene.fog = new THREE.FogExp2(theme.fogColor, 0.0021);
      scene.background = new THREE.Color(theme.skyHorizon);
      hemiLight.color.set(theme.hemiSky);
      hemiLight.groundColor.set(theme.hemiGround);
      sunLight.color.set(theme.sunColor);
      sunLight.intensity = theme.sunIntensity;
      sunLight.position.set(theme.sunPos[0], theme.sunPos[1], theme.sunPos[2]);
      sunLight.target.position.set(0, 0, (h.tee.z + h.pin.z) * 0.5);
    };

    rebuildHole(holesRef.current[holeIdxRef.current]);

    // Pre-allocated helpers (Zero GC in loop)
    const _dummy = new THREE.Object3D();
    const _targetCamPos = new THREE.Vector3();
    const _targetCamLook = new THREE.Vector3();
    const _tmpCol = new THREE.Color();

    // Pointer Drag Aiming
    const onPointerDown = (e: PointerEvent) => {
      simRef.current.dragActive = true;
      simRef.current.dragLastX = e.clientX;
    };
    const onPointerMove = (e: PointerEvent) => {
      if (!simRef.current.dragActive || holePhaseRef.current !== "aiming") return;
      const dx = e.clientX - simRef.current.dragLastX;
      simRef.current.dragLastX = e.clientX;
      simRef.current.aimYaw += dx * 0.0055;
    };
    const onPointerUp = () => {
      simRef.current.dragActive = false;
    };
    renderer.domElement.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", onPointerUp);

    let frameId = 0;
    let prev = performance.now();
    let hudTimer = 0;

    const afterDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        const st = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (st === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    };

    const tick = () => {
      const now = performance.now();
      const dt = Math.min(0.05, Math.max(0.001, (now - prev) / 1000));
      prev = now;
      const sim = simRef.current;
      const h = holesRef.current[holeIdxRef.current] || holesRef.current[0];

      if (sim.needHoleRebuild || builtHoleId !== h.id) {
        rebuildHole(h);
        sim.needHoleRebuild = false;
      }

      // Keyboard Aiming
      if (holePhaseRef.current === "aiming") {
        if (sim.keys.has("arrowleft") || sim.keys.has("a")) sim.aimYaw -= 1.25 * dt;
        if (sim.keys.has("arrowright") || sim.keys.has("d")) sim.aimYaw += 1.25 * dt;
      }

      // Swing Charge Sweep
      if (sim.charging && holePhaseRef.current === "aiming") {
        sim.chargeVal += sim.chargeDir * dt * 1.15;
        if (sim.chargeVal >= 1) {
          sim.chargeVal = 1;
          sim.chargeDir = -1;
        } else if (sim.chargeVal <= 0.08) {
          sim.chargeVal = 0.08;
          sim.chargeDir = 1;
        }
      }

      if (sim.followTimer > 0) sim.followTimer = Math.max(0, sim.followTimer - dt);

      // Animate Flag Flutter + Water Wave Shader
      if (builtHole) {
        builtHole.flagMesh.rotation.y =
          THREE.MathUtils.degToRad(h.windAngleDeg - 90) + Math.sin(now * 0.005) * 0.14;
        builtHole.updateWater(now * 0.001);
      }

      // Ball Physics During Flight
      if (holePhaseRef.current === "flight" && builtHole) {
        const res = stepBallPhysics(h, sim.ballPos, sim.ballVel, dt, builtHole.treePositions);
        if (res.bounced) playGolfSfx("bounce", soundRef.current);
        if (res.hitTree) playGolfSfx("bounce", soundRef.current);

        // Append trail dot every 0.025s while moving
        sim.trailAccum += dt;
        if (sim.trailAccum >= 0.025 && sim.ballVel.lengthSq() > 0.5) {
          sim.trailAccum = 0;
          sim.trailPoints.unshift({ pos: sim.ballPos.clone(), life: 1.0 });
          if (sim.trailPoints.length > MAX_TRAIL_DOTS) sim.trailPoints.pop();
        }

        // Periodic multiplayer live ball position sync
        sim.syncTimer += dt;
        if (sim.syncTimer >= 0.12) {
          sim.syncTimer = 0;
          callbacksRef.current.onShotBroadcast?.({
            holeIndex: holeIdxRef.current,
            bx: sim.ballPos.x,
            by: sim.ballPos.y,
            bz: sim.ballPos.z,
            strokes: strokesRef.current,
            totalStrokes: totalStrokesRef.current,
          });
        }

        if (res.sunk) {
          playGolfSfx("cup", soundRef.current);
          const finalStrokes = strokesRef.current;
          const record: HoleScoreRecord = {
            holeId: h.id,
            holeName: h.name,
            courseId: h.courseId,
            par: h.par,
            strokes: finalStrokes,
          };
          const nextCompleted = [...completedRef.current, record];
          setCompletedHoles(nextCompleted);
          setCallout(scoreLabel(finalStrokes, h.par));

          const isLastHole = holeIdxRef.current >= holesRef.current.length - 1;
          const elapsedSec = Math.round((performance.now() - roundStartRef.current) / 1000);
          callbacksRef.current.onHoleDoneBroadcast?.({
            holeIndex: holeIdxRef.current,
            strokes: finalStrokes,
            totalStrokes: totalStrokesRef.current,
            doneAll: isLastHole,
            elapsedSec,
          });

          if (isLastHole) {
            setHolePhase("round_over");
            const totalPar = nextCompleted.reduce((acc, r) => acc + r.par, 0);
            const totS = nextCompleted.reduce((acc, r) => acc + r.strokes, 0);
            const rel = totS - totalPar;
            const scorePoints = Math.max(100, 1200 * nextCompleted.length - rel * 250);
            callbacksRef.current.onRoundComplete({
              holes: nextCompleted,
              totalStrokes: totS,
              totalPar,
              relToPar: rel,
              elapsedSec,
              scorePoints,
            });
          } else {
            setHolePhase("holed");
          }
        } else if (res.waterHazard) {
          playGolfSfx("water", soundRef.current);
          sim.ballPos.copy(sim.safeLie);
          sim.ballVel.set(0, 0, 0);
          const nextS = strokesRef.current + 1;
          const nextTot = totalStrokesRef.current + 1;
          setStrokes(nextS);
          setTotalStrokes(nextTot);
          setCallout("WATER / OB HAZARD (+1 PENALTY)");
          setHolePhase("aiming");
        } else if (res.stopped) {
          const maxAllowed = h.par + 5;
          if (strokesRef.current >= maxAllowed) {
            // Double-par mercy pickup so round progresses cleanly
            const finalStrokes = strokesRef.current;
            const record: HoleScoreRecord = {
              holeId: h.id,
              holeName: h.name,
              courseId: h.courseId,
              par: h.par,
              strokes: finalStrokes,
            };
            const nextCompleted = [...completedRef.current, record];
            setCompletedHoles(nextCompleted);
            setCallout(`MAX STROKES (+5 OVER PAR)`);
            const isLastHole = holeIdxRef.current >= holesRef.current.length - 1;
            const elapsedSec = Math.round((performance.now() - roundStartRef.current) / 1000);
            callbacksRef.current.onHoleDoneBroadcast?.({
              holeIndex: holeIdxRef.current,
              strokes: finalStrokes,
              totalStrokes: totalStrokesRef.current,
              doneAll: isLastHole,
              elapsedSec,
            });
            if (isLastHole) {
              setHolePhase("round_over");
              const totalPar = nextCompleted.reduce((acc, r) => acc + r.par, 0);
              const totS = nextCompleted.reduce((acc, r) => acc + r.strokes, 0);
              const rel = totS - totalPar;
              const scorePoints = Math.max(100, 1200 * nextCompleted.length - rel * 250);
              callbacksRef.current.onRoundComplete({
                holes: nextCompleted,
                totalStrokes: totS,
                totalPar,
                relToPar: rel,
                elapsedSec,
                scorePoints,
              });
            } else {
              setHolePhase("holed");
            }
          } else {
            setHolePhase("aiming");
            const smp = sampleTerrain(h, sim.ballPos.x, sim.ballPos.z);
            setSurface(smp.surface);
            const dM = Math.hypot(h.pin.x - sim.ballPos.x, h.pin.z - sim.ballPos.z);
            setDistYards(Math.round(dM * METERS_TO_YARDS));
            sim.aimYaw = Math.atan2(h.pin.x - sim.ballPos.x, -(h.pin.z - sim.ballPos.z));
            setClubId(recommendClub(dM, smp.surface));
            if (smp.surface === "bunker") setCallout("IN BUNKER — SAND WEDGE READY");
            else if (smp.surface === "green") setCallout("ON THE GREEN");
            else setCallout("");
          }
        }
      }

      // Fade trail dots smoothly
      for (let i = sim.trailPoints.length - 1; i >= 0; i--) {
        sim.trailPoints[i].life -= dt * 0.45;
        if (sim.trailPoints[i].life <= 0) sim.trailPoints.splice(i, 1);
      }
      for (let i = 0; i < MAX_TRAIL_DOTS; i++) {
        const pt = sim.trailPoints[i];
        if (!pt) {
          _dummy.scale.setScalar(0);
          _dummy.updateMatrix();
          trailInst.setMatrixAt(i, _dummy.matrix);
        } else {
          _dummy.position.copy(pt.pos);
          _dummy.scale.setScalar(Math.max(0.15, pt.life * 1.15));
          _dummy.updateMatrix();
          trailInst.setMatrixAt(i, _dummy.matrix);
          _tmpCol.copy(trailColorAt(trailSkinRef.current, i));
          trailInst.setColorAt(i, _tmpCol);
        }
      }
      trailInst.instanceMatrix.needsUpdate = true;
      if (trailInst.instanceColor) trailInst.instanceColor.needsUpdate = true;

      // Update Ball Mesh & Ground Halo
      ballMesh.position.copy(sim.ballPos);
      if (sim.ballVel.lengthSq() > 0.2) {
        ballMesh.rotation.x += sim.ballVel.z * dt * 2.5;
        ballMesh.rotation.z -= sim.ballVel.x * dt * 2.5;
      }
      const groundUnderBall = sampleTerrain(h, sim.ballPos.x, sim.ballPos.z).height;
      ballHalo.position.set(sim.ballPos.x, groundUnderBall + 0.04, sim.ballPos.z);

      // Update Golfer Position & Swing Pose (stay anchored at shot origin during ball flight)
      const anchorPos = holePhaseRef.current === "flight" ? sim.safeLie : sim.ballPos;
      const anchorGround = sampleTerrain(h, anchorPos.x, anchorPos.z).height;
      const sideX = Math.cos(sim.aimYaw);
      const sideZ = Math.sin(sim.aimYaw);
      golfer.group.position.set(
        anchorPos.x - sideX * 0.85,
        anchorGround,
        anchorPos.z - sideZ * 0.85
      );
      golfer.group.rotation.y = -sim.aimYaw;
      golfer.setSwingPose(
        sim.charging ? sim.chargeVal : 0,
        sim.followTimer > 0 ? Math.sin((sim.followTimer / 0.72) * Math.PI * 0.5) : 0,
        clubRef.current
      );

      // Aim Arc Dots when aiming + Predicted Landing Calculation
      let latestPred: ShotPrediction | null = null;
      if (holePhaseRef.current === "aiming" && builtHole) {
        const activePower = sim.charging ? sim.chargeVal : previewPowerRef.current / 100;
        const lieSurface = sampleTerrain(h, sim.ballPos.x, sim.ballPos.z).surface;
        const arcPts = computeAimArcPoints(
          h,
          sim.ballPos.x,
          sim.ballPos.z,
          sim.aimYaw,
          CLUB_BY_ID[clubRef.current],
          activePower,
          lieSurface
        );
        for (let i = 0; i < AIM_COUNT; i++) {
          const p = arcPts[Math.min(i, arcPts.length - 1)];
          if (p && i < arcPts.length) {
            _dummy.position.copy(p);
            const fade = i === arcPts.length - 1 ? 1.7 : 0.75;
            _dummy.scale.setScalar(fade);
            _dummy.updateMatrix();
            aimInst.setMatrixAt(i, _dummy.matrix);
          } else {
            _dummy.scale.setScalar(0);
            _dummy.updateMatrix();
            aimInst.setMatrixAt(i, _dummy.matrix);
          }
        }
        aimInst.visible = true;
        aimInst.instanceMatrix.needsUpdate = true;

        latestPred = predictShotPath(
          h,
          sim.ballPos.x,
          sim.ballPos.z,
          sim.aimYaw,
          CLUB_BY_ID[clubRef.current],
          activePower,
          lieSurface,
          builtHole.treePositions
        );

        const fH = sampleTerrain(h, latestPred.finalPos.x, latestPred.finalPos.z).height;
        landRingMesh.position.set(latestPred.finalPos.x, fH + 0.12, latestPred.finalPos.z);
        landRingMat.color.set(
          latestPred.outcome === "water"
            ? "#f43f5e"
            : latestPred.outcome === "sunk"
              ? "#facc15"
              : latestPred.landSurface === "bunker" || latestPred.landSurface === "rough"
                ? "#fbbf24"
                : "#a3e635"
        );
        landRingMesh.visible = true;

        const cH = sampleTerrain(h, latestPred.carryPos.x, latestPred.carryPos.z).height;
        carryRingMesh.position.set(latestPred.carryPos.x, cH + 0.11, latestPred.carryPos.z);
        carryRingMesh.visible = CLUB_BY_ID[clubRef.current].id !== "putter";
      } else {
        aimInst.visible = false;
        landRingMesh.visible = false;
        carryRingMesh.visible = false;
      }

      // Update Opponent Golfer / Ball (if active and on same hole)
      const opp = opponentRef?.current;
      if (opp && opp.holeIndex === holeIdxRef.current) {
        oppBall.visible = true;
        oppBall.position.set(opp.bx, opp.by, opp.bz);
        oppRig.group.visible = true;
        const oppGround = sampleTerrain(h, opp.bx, opp.bz).height;
        oppRig.group.position.set(opp.bx - 1.1, oppGround, opp.bz + 0.5);
        if (opp.look) oppRig.applyLook(opp.look, opp.clubSkin);
      } else {
        oppBall.visible = false;
        oppRig.group.visible = false;
      }

      // Smooth 3rd-Person / Flight / Scout Camera Interpolation
      const dirX = Math.sin(sim.aimYaw);
      const dirZ = -Math.cos(sim.aimYaw);
      if (scoutCamRef.current) {
        _targetCamPos.set(
          (sim.ballPos.x + h.pin.x) * 0.5 + 24,
          62,
          (sim.ballPos.z + h.pin.z) * 0.5 + 24
        );
        _targetCamLook.set(h.pin.x, sampleTerrain(h, h.pin.x, h.pin.z).height, h.pin.z);
      } else if (holePhaseRef.current === "flight") {
        // Keep camera anchored behind the shot origin watching the ball fly downrange
        const isPutting = clubRef.current === "putter";
        const backDist = isPutting ? 5.6 : 7.0;
        const heightOffset = isPutting ? 2.8 : 3.9;
        _targetCamPos.set(
          sim.safeLie.x - dirX * backDist,
          anchorGround + heightOffset,
          sim.safeLie.z - dirZ * backDist
        );
        _targetCamLook.set(
          sim.ballPos.x,
          Math.max(groundUnderBall + 0.3, sim.ballPos.y + 0.4),
          sim.ballPos.z
        );
      } else {
        // Classic 3rd-Person Golfer Over-Shoulder Aim View
        const isPutting = clubRef.current === "putter";
        const backDist = isPutting ? 5.2 : 6.4;
        const heightOffset = isPutting ? 2.6 : 3.2;
        const lookAhead = isPutting ? 10 : 28;
        _targetCamPos.set(
          sim.ballPos.x - dirX * backDist,
          groundUnderBall + heightOffset,
          sim.ballPos.z - dirZ * backDist
        );
        _targetCamLook.set(
          sim.ballPos.x + dirX * lookAhead,
          groundUnderBall + (isPutting ? 0.2 : 2.1),
          sim.ballPos.z + dirZ * lookAhead
        );
      }

      const dampLambda = scoutCamRef.current ? 4.2 : holePhaseRef.current === "flight" ? 5.5 : 8.5;
      sim.camPos.x = THREE.MathUtils.damp(sim.camPos.x, _targetCamPos.x, dampLambda, dt);
      sim.camPos.y = THREE.MathUtils.damp(sim.camPos.y, _targetCamPos.y, dampLambda, dt);
      sim.camPos.z = THREE.MathUtils.damp(sim.camPos.z, _targetCamPos.z, dampLambda, dt);
      sim.camLook.x = THREE.MathUtils.damp(sim.camLook.x, _targetCamLook.x, dampLambda, dt);
      sim.camLook.y = THREE.MathUtils.damp(sim.camLook.y, _targetCamLook.y, dampLambda, dt);
      sim.camLook.z = THREE.MathUtils.damp(sim.camLook.z, _targetCamLook.z, dampLambda, dt);

      camera.position.copy(sim.camPos);
      camera.lookAt(sim.camLook);

      renderer.render(scene, camera);

      hudTimer += dt;
      if (hudTimer >= 0.06) {
        hudTimer = 0;
        if (sim.charging) {
          setSwingMeter(Math.round(sim.chargeVal * 100));
        }
        if (latestPred) {
          setLandHud({
            carryYards: latestPred.carryYards,
            totalYards: latestPred.totalYards,
            surface: latestPred.landSurface,
            outcome: latestPred.outcome,
          });
        } else if (holePhaseRef.current !== "aiming") {
          setLandHud(null);
        }
        if (opponentRef?.current) {
          const o = opponentRef.current;
          setOppHud({
            name: o.name,
            holeIndex: o.holeIndex,
            strokes: o.strokes,
            totalStrokes: o.totalStrokes,
            done: o.done,
          });
        }

        // Paint Overhead Hole Minimap & Ball Landing Indicator
        const mapCanvas = minimapCanvasRef.current;
        if (mapCanvas && showMapRef.current) {
          const W = mapCanvas.width;
          const H = mapCanvas.height;
          const minZ = Math.min(h.tee.z, h.pin.z) - 26;
          const maxZ = Math.max(h.tee.z, h.pin.z) + 22;
          const spanZ = Math.max(90, maxZ - minZ);
          const minX = -68;
          const spanX = 136;
          const toX = (wx: number) => ((wx - minX) / spanX) * W;
          const toY = (wz: number) => ((wz - minZ) / spanZ) * H;

          // Rebuild static hole terrain bitmap only when hole changes
          if (!minimapBaseRef.current || minimapBaseRef.current.holeId !== h.id) {
            const base = document.createElement("canvas");
            base.width = W;
            base.height = H;
            const bctx = base.getContext("2d")!;
            const ht = COURSE_THEMES[h.courseId];
            const step = 2;
            for (let py = 0; py < H; py += step) {
              const wz = minZ + ((py + step * 0.5) / H) * spanZ;
              for (let px = 0; px < W; px += step) {
                const wx = minX + ((px + step * 0.5) / W) * spanX;
                const smp = sampleTerrain(h, wx, wz);
                if (smp.surface === "green") bctx.fillStyle = ht.greenColor;
                else if (smp.surface === "fairway" || smp.surface === "tee") bctx.fillStyle = ht.fairwayB;
                else if (smp.surface === "bunker") bctx.fillStyle = ht.sandColor;
                else if (smp.surface === "water") bctx.fillStyle = ht.waterColor;
                else bctx.fillStyle = ht.roughColor;
                bctx.fillRect(px, py, step, step);
              }
            }
            // Pin & Flag icon on base map
            const pinPx = toX(h.pin.x);
            const pinPy = toY(h.pin.z);
            bctx.fillStyle = "#ffffff";
            bctx.beginPath();
            bctx.arc(pinPx, pinPy, 3.2, 0, Math.PI * 2);
            bctx.fill();
            bctx.fillStyle = "#ef4444";
            bctx.beginPath();
            bctx.moveTo(pinPx, pinPy - 9);
            bctx.lineTo(pinPx + 7, pinPy - 6);
            bctx.lineTo(pinPx, pinPy - 3);
            bctx.closePath();
            bctx.fill();
            bctx.strokeStyle = "#ffffff";
            bctx.lineWidth = 1.2;
            bctx.beginPath();
            bctx.moveTo(pinPx, pinPy);
            bctx.lineTo(pinPx, pinPy - 9);
            bctx.stroke();

            minimapBaseRef.current = { holeId: h.id, canvas: base };
          }

          const mctx = mapCanvas.getContext("2d");
          if (mctx) {
            mctx.clearRect(0, 0, W, H);
            mctx.drawImage(minimapBaseRef.current.canvas, 0, 0);

            // Draw predicted flight + rollout path & landing spot when aiming
            if (latestPred && holePhaseRef.current === "aiming") {
              mctx.lineWidth = 1.6;
              mctx.setLineDash([3, 3]);
              mctx.strokeStyle = "#38bdf8";
              mctx.beginPath();
              latestPred.points.forEach((pt, idx) => {
                const mx = toX(pt.x);
                const my = toY(pt.z);
                if (idx === 0) mctx.moveTo(mx, my);
                else mctx.lineTo(mx, my);
              });
              mctx.stroke();
              mctx.setLineDash([]);

              // Carry spot ring
              const cx = toX(latestPred.carryPos.x);
              const cy = toY(latestPred.carryPos.z);
              mctx.strokeStyle = "#38bdf8";
              mctx.lineWidth = 1.4;
              mctx.beginPath();
              mctx.arc(cx, cy, 3.5, 0, Math.PI * 2);
              mctx.stroke();

              // Final landing crosshair target
              const lx = toX(latestPred.finalPos.x);
              const ly = toY(latestPred.finalPos.z);
              const landCol =
                latestPred.outcome === "water"
                  ? "#f43f5e"
                  : latestPred.outcome === "sunk"
                    ? "#facc15"
                    : latestPred.landSurface === "bunker" || latestPred.landSurface === "rough"
                      ? "#fbbf24"
                      : "#a3e635";
              mctx.strokeStyle = "#090d16";
              mctx.lineWidth = 3.2;
              mctx.beginPath();
              mctx.arc(lx, ly, 5.5, 0, Math.PI * 2);
              mctx.stroke();
              mctx.strokeStyle = landCol;
              mctx.lineWidth = 1.8;
              mctx.beginPath();
              mctx.arc(lx, ly, 5.5, 0, Math.PI * 2);
              mctx.stroke();
              mctx.beginPath();
              mctx.moveTo(lx - 7, ly);
              mctx.lineTo(lx + 7, ly);
              mctx.moveTo(lx, ly - 7);
              mctx.lineTo(lx, ly + 7);
              mctx.stroke();
            }

            // Opponent ball dot (magenta)
            if (opp && opp.holeIndex === holeIdxRef.current) {
              mctx.fillStyle = "#ff2fb9";
              mctx.strokeStyle = "#ffffff";
              mctx.lineWidth = 1.2;
              mctx.beginPath();
              mctx.arc(toX(opp.bx), toY(opp.bz), 3.2, 0, Math.PI * 2);
              mctx.fill();
              mctx.stroke();
            }

            // Player ball dot (white)
            mctx.fillStyle = "#ffffff";
            mctx.strokeStyle = "#090d16";
            mctx.lineWidth = 1.5;
            mctx.beginPath();
            mctx.arc(toX(sim.ballPos.x), toY(sim.ballPos.z), 3.6, 0, Math.PI * 2);
            mctx.fill();
            mctx.stroke();

            // Wind arrow badge in top-left corner of minimap
            const wr = THREE.MathUtils.degToRad(h.windAngleDeg);
            const wx0 = 16;
            const wy0 = 16;
            mctx.fillStyle = "rgba(9,13,22,0.75)";
            mctx.beginPath();
            mctx.arc(wx0, wy0, 11, 0, Math.PI * 2);
            mctx.fill();
            mctx.strokeStyle = "#fbbf24";
            mctx.lineWidth = 1.6;
            mctx.beginPath();
            mctx.moveTo(wx0 - Math.sin(wr) * 6, wy0 - Math.cos(wr) * 6);
            mctx.lineTo(wx0 + Math.sin(wr) * 6, wy0 + Math.cos(wr) * 6);
            mctx.stroke();
            mctx.fillStyle = "#fbbf24";
            mctx.beginPath();
            mctx.arc(wx0 + Math.sin(wr) * 6, wy0 + Math.cos(wr) * 6, 2.2, 0, Math.PI * 2);
            mctx.fill();
          }
        }
      }

      if (isSoftwareGl) afterDraw(tick);
      else frameId = requestAnimationFrame(tick);
    };

    tick();

    const onResize = () => {
      if (!el) return;
      const w = el.clientWidth || 960;
      const h = el.clientHeight || 620;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener("resize", onResize);

    return () => {
      window.removeEventListener("resize", onResize);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
      renderer.domElement.removeEventListener("pointerdown", onPointerDown);
      renderer.domElement.removeEventListener("webglcontextlost", onContextLost);
      renderer.domElement.removeEventListener("webglcontextrestored", onContextRestored);
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      if (builtHole) builtHole.cleanup();
      ballGeo.dispose();
      ballMat.map?.dispose();
      ballMat.dispose();
      ballHaloGeo.dispose();
      ballHaloMat.dispose();
      aimDotGeo.dispose();
      aimDotMat.dispose();
      trailGeo.dispose();
      trailMat.dispose();
      landRingGeo.dispose();
      landRingMat.dispose();
      carryRingGeo.dispose();
      carryRingMat.dispose();
      envTex.dispose();
      renderer.dispose();
      el.innerHTML = "";
      rigRef.current = null;
      ballMatRef.current = null;
    };
  }, [opponentRef]);

  const activeClub = CLUB_BY_ID[clubId];
  const recommended = recommendClub(distYards / METERS_TO_YARDS, surface);
  const completedPar = completedHoles.reduce((acc, r) => acc + r.par, 0);
  const completedScore = completedHoles.reduce((acc, r) => acc + r.strokes, 0);
  const relPar = completedScore - completedPar;
  const relLabel = completedHoles.length === 0 ? "E" : relPar === 0 ? "E" : relPar > 0 ? `+${relPar}` : `${relPar}`;

  return (
    <div
      className="relative w-full h-[600px] sm:h-[650px] border border-[var(--eb-line)] bg-[#0b1724] overflow-hidden select-none text-slate-100"
      data-testid="golf3d-arena"
    >
      {/* Isolated WebGL Viewport */}
      <div ref={mountRef} className="absolute inset-0 cursor-grab active:cursor-grabbing" />

      {webglLost && (
        <div className="absolute inset-0 z-30 bg-slate-950/90 flex items-center justify-center p-6 text-center">
          <div className="space-y-2 max-w-sm">
            <div className="text-lg font-bold text-amber-300">WebGL Context Paused</div>
            <p className="text-xs text-slate-300">Restoring your 3D course viewport...</p>
          </div>
        </div>
      )}

      {/* Top-Left Telemetry + Collapsible Vertical Side Controls Column */}
      <div className="absolute top-3 left-3 bottom-3 z-10 pointer-events-none flex flex-col items-start gap-2 max-w-[calc(100%-176px)]">
        <div className="pointer-events-auto flex flex-wrap items-start gap-2">
          <div className="bg-[#090d16]/90 border border-white/15 px-3 py-2 shadow-lg">
            <div className="text-[10px] font-mono tracking-wider text-emerald-300 uppercase">
              {courseTheme.name} · Hole {holeIdx + 1}/{holes.length}
              {extraTopBadge ? ` · ${extraTopBadge}` : ""}
            </div>
            <div className="text-sm font-extrabold text-white flex items-center gap-2.5">
              <span>{currentHole.name}</span>
              <span className="text-xs font-mono text-amber-300">PAR {currentHole.par}</span>
              <span className="text-xs font-mono text-cyan-300 tabular-nums" data-testid="golf3d-dist">
                {distYards} YDS
              </span>
            </div>
            <div className="mt-1 flex items-center gap-3 text-[11px] font-mono text-slate-300 tabular-nums">
              <span>
                STROKES: <strong className="text-white">{strokes}</strong>
              </span>
              <span>
                ROUND: <strong className="text-lime-300">{relLabel}</strong>
              </span>
              <span className="text-sky-300">LIE: {surface.toUpperCase()}</span>
              <span className="inline-flex items-center gap-1 text-amber-200">
                <Compass size={11} /> {currentHole.windMph} MPH
              </span>
            </div>
          </div>

          {oppHud && (
            <div className="bg-[#090d16]/90 border border-pink-400/50 px-3 py-2 text-[11px] font-mono">
              <div className="text-pink-300 font-bold">{oppHud.name}</div>
              <div className="text-slate-200 tabular-nums">
                Hole {oppHud.holeIndex + 1} · {oppHud.totalStrokes} shots
                {oppHud.done ? " (FIN)" : ""}
              </div>
            </div>
          )}
        </div>

        {/* Vertical Left-Side Clubs & Shot Controls Column */}
        {holePhase !== "holed" && holePhase !== "round_over" && (
          <div
            className="pointer-events-auto flex-1 min-h-0 flex flex-col items-start gap-1"
            data-testid="golf3d-side-controls"
          >
            <button
              type="button"
              onClick={() => setDockCollapsed((c) => !c)}
              className="px-2.5 py-1 text-[10px] font-mono font-bold bg-[#090d16]/95 border border-white/20 text-slate-200 hover:border-lime-400 flex items-center gap-1 cursor-pointer shrink-0 shadow-lg"
              data-testid="golf3d-toggle-controls"
            >
              {dockCollapsed ? (
                <>
                  <ChevronRight size={12} /> CLUBS &amp; SHOT [H]
                </>
              ) : (
                <>
                  <ChevronLeft size={12} /> HIDE PANEL [H]
                </>
              )}
            </button>

            {!dockCollapsed && (
              <div className="w-[196px] sm:w-[210px] max-h-full overflow-y-auto bg-[#090d16]/95 border border-white/20 p-2 flex flex-col gap-2 shadow-2xl">
                {/* Vertical Club Selector (1-8) */}
                <div className="flex flex-col gap-1">
                  <div className="flex items-center justify-between text-[9px] font-mono text-slate-400 px-0.5">
                    <span>CLUB BAG</span>
                    <span className="text-cyan-300">KEYS 1–8</span>
                  </div>
                  {GOLF_CLUBS.map((cl) => {
                    const isActive = clubId === cl.id;
                    const isRec = recommended === cl.id;
                    return (
                      <button
                        key={cl.id}
                        type="button"
                        disabled={holePhase !== "aiming"}
                        onClick={() => setClubId(cl.id)}
                        className={`w-full px-2 py-1 border text-left transition-colors cursor-pointer disabled:opacity-60 flex items-center justify-between gap-1.5 ${
                          isActive
                            ? "border-lime-400 bg-lime-400/20 text-white"
                            : isRec
                              ? "border-cyan-400/70 bg-cyan-950/40 text-cyan-100"
                              : "border-white/15 bg-black/40 text-slate-300 hover:border-white/40"
                        }`}
                        data-testid={`club-btn-${cl.id}`}
                        title={`${cl.name} (${cl.loftDeg}° loft) — ${cl.desc}`}
                      >
                        <div className="flex items-center gap-1.5 min-w-0">
                          <span className="text-[9px] font-mono text-slate-400 shrink-0">[{cl.keyNum}]</span>
                          <span className="text-[11px] font-bold truncate">{cl.name}</span>
                        </div>
                        <span className="text-[9px] font-mono text-amber-300 shrink-0 tabular-nums">
                          {cl.maxYards}y
                        </span>
                      </button>
                    );
                  })}
                </div>

                {/* Aim & Drop Compact 2x2 Grid */}
                <div className="grid grid-cols-2 gap-1 pt-1 border-t border-white/10 text-[10px] font-mono">
                  <button
                    type="button"
                    disabled={holePhase !== "aiming"}
                    onClick={() => {
                      simRef.current.aimYaw -= 0.07;
                    }}
                    className="px-1.5 py-1 border border-white/20 bg-black/50 hover:border-cyan-400 cursor-pointer disabled:opacity-50"
                  >
                    ← AIM
                  </button>
                  <button
                    type="button"
                    disabled={holePhase !== "aiming"}
                    onClick={() => {
                      simRef.current.aimYaw += 0.07;
                    }}
                    className="px-1.5 py-1 border border-white/20 bg-black/50 hover:border-cyan-400 cursor-pointer disabled:opacity-50"
                  >
                    AIM →
                  </button>
                  <button
                    type="button"
                    disabled={holePhase !== "aiming"}
                    onClick={aimAtPin}
                    className="px-1.5 py-1 border border-white/20 bg-black/50 hover:border-lime-400 flex items-center justify-center gap-1 cursor-pointer disabled:opacity-50"
                    title="Reset aim toward pin [R]"
                  >
                    <Crosshair size={11} /> PIN [R]
                  </button>
                  <button
                    type="button"
                    disabled={holePhase !== "aiming"}
                    onClick={dropToSafeLie}
                    className="px-1.5 py-1 border border-white/15 bg-black/40 text-slate-300 hover:border-amber-400 flex items-center justify-center gap-1 cursor-pointer disabled:opacity-50"
                    title="Drop to previous lie (+1 penalty)"
                  >
                    <RotateCcw size={10} /> DROP
                  </button>
                </div>

                {/* Power Slider & Vertical Swing Actions */}
                <div className="pt-1 border-t border-white/10 flex flex-col gap-1.5">
                  <div className="flex items-center justify-between text-[9px] font-mono text-slate-300">
                    <span>
                      {activeClub.shortName} · {activeClub.loftDeg}°
                    </span>
                    <span className="text-lime-300 font-bold tabular-nums">
                      {isCharging ? `SWING ${swingMeter}%` : `PWR ${previewPowerPct}%`}
                    </span>
                  </div>
                  {isCharging ? (
                    <div className="h-3 bg-black border border-white/25 overflow-hidden relative">
                      <div
                        className="h-full bg-gradient-to-r from-emerald-400 via-amber-400 to-rose-500"
                        style={{ width: `${swingMeter}%` }}
                      />
                    </div>
                  ) : (
                    <input
                      type="range"
                      min={15}
                      max={100}
                      value={previewPowerPct}
                      onChange={(e) => setPreviewPowerPct(Number(e.target.value))}
                      className="w-full accent-lime-400 cursor-pointer"
                      aria-label="Preview shot power"
                    />
                  )}
                  <button
                    type="button"
                    disabled={holePhase !== "aiming"}
                    onPointerDown={beginCharge}
                    onPointerUp={releaseCharge}
                    onPointerLeave={releaseCharge}
                    className="w-full px-2 py-2 bg-lime-400 hover:bg-lime-300 active:bg-emerald-400 disabled:opacity-45 text-black font-black text-[11px] tracking-wider cursor-pointer"
                    data-testid="golf3d-swing-btn"
                  >
                    {isCharging ? "RELEASE!" : "HOLD SWING [SPACE]"}
                  </button>
                  <button
                    type="button"
                    disabled={holePhase !== "aiming"}
                    onClick={quickSwingAtTarget}
                    className="w-full px-2 py-1.5 border border-cyan-400 text-cyan-300 hover:bg-cyan-400 hover:text-black disabled:opacity-45 font-mono font-bold text-[10px] cursor-pointer"
                    title="Hit instantly at Preview Power %"
                    data-testid="golf3d-quick-hit-btn"
                  >
                    QUICK HIT {previewPowerPct}%
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Top-Right Compact Utility Actions + Small Landing Map */}
      <div className="absolute top-3 right-3 z-10 pointer-events-auto flex flex-col items-end gap-2">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setShowMap((m) => !m)}
            className={`px-2.5 py-1.5 text-xs font-mono font-bold border cursor-pointer flex items-center gap-1 ${
              showMap
                ? "bg-lime-400 text-black border-lime-300"
                : "bg-[#090d16]/90 text-slate-100 border-white/20 hover:border-lime-400"
            }`}
            data-testid="golf3d-map-btn"
          >
            <MapIcon size={13} /> MAP [M]
          </button>
          <button
            type="button"
            onClick={() => setScoutCam((c) => !c)}
            className={`px-2.5 py-1.5 text-xs font-mono font-bold border cursor-pointer flex items-center gap-1 ${
              scoutCam
                ? "bg-cyan-400 text-black border-cyan-300"
                : "bg-[#090d16]/90 text-slate-100 border-white/20 hover:border-cyan-400"
            }`}
            data-testid="golf3d-scout-btn"
          >
            <Eye size={13} /> SCOUT [V]
          </button>
          <button
            type="button"
            onClick={() => setShowScorecard((s) => !s)}
            className="px-2.5 py-1.5 text-xs font-mono font-bold bg-[#090d16]/90 text-slate-100 border border-white/20 hover:border-lime-400 cursor-pointer flex items-center gap-1"
            data-testid="golf3d-scorecard-btn"
          >
            <ListOrdered size={13} /> CARD
          </button>
          <button
            type="button"
            onClick={() => setSoundOn((s) => !s)}
            className="p-1.5 bg-[#090d16]/90 text-slate-100 border border-white/20 hover:border-white cursor-pointer"
            aria-label="Toggle sound"
          >
            {soundOn ? <Volume2 size={14} /> : <VolumeX size={14} />}
          </button>
          <button
            type="button"
            onClick={onExit}
            className="px-2.5 py-1.5 text-xs font-mono font-bold bg-rose-950/90 text-rose-200 border border-rose-500/60 hover:bg-rose-800 cursor-pointer flex items-center gap-1"
            data-testid="golf3d-exit-btn"
          >
            <LogOut size={13} /> EXIT
          </button>
        </div>

        {/* Small Interactive Overhead Hole & Ball Landing Map */}
        {showMap && !showScorecard && holePhase !== "holed" && holePhase !== "round_over" && (
          <div
            className="bg-[#090d16]/92 border border-white/20 p-1.5 shadow-xl w-[152px]"
            data-testid="golf3d-minimap"
          >
            <div className="flex items-center justify-between text-[9px] font-mono text-slate-300 px-0.5 pb-1">
              <span className="font-bold text-cyan-300">LANDING MAP</span>
              <span className="text-slate-400">TAP TO AIM</span>
            </div>
            <canvas
              ref={minimapCanvasRef}
              width={140}
              height={196}
              onClick={(e) => {
                if (holePhaseRef.current !== "aiming") return;
                const rect = e.currentTarget.getBoundingClientRect();
                const px = ((e.clientX - rect.left) / rect.width) * 140;
                const py = ((e.clientY - rect.top) / rect.height) * 196;
                const h = holesRef.current[holeIdxRef.current];
                const minZ = Math.min(h.tee.z, h.pin.z) - 26;
                const maxZ = Math.max(h.tee.z, h.pin.z) + 22;
                const spanZ = Math.max(90, maxZ - minZ);
                const wx = -68 + (px / 140) * 136;
                const wz = minZ + (py / 196) * spanZ;
                const sim = simRef.current;
                sim.aimYaw = Math.atan2(wx - sim.ballPos.x, -(wz - sim.ballPos.z));
              }}
              className="w-full h-auto block border border-white/15 cursor-crosshair"
              title="Click anywhere on the map to aim toward that spot"
            />
            {landHud ? (
              <div className="mt-1 pt-1 border-t border-white/10 text-[9px] font-mono leading-tight flex flex-col gap-0.5">
                <div className="flex items-center justify-between">
                  <span className="text-cyan-300">CARRY {landHud.carryYards}y</span>
                  <span className="text-white font-bold">TOTAL {landHud.totalYards}y</span>
                </div>
                <div
                  className={`font-bold text-center ${
                    landHud.outcome === "water"
                      ? "text-rose-400"
                      : landHud.outcome === "sunk"
                        ? "text-yellow-300"
                        : landHud.surface === "bunker" || landHud.surface === "rough"
                          ? "text-amber-300"
                          : "text-lime-300"
                  }`}
                >
                  {landHud.outcome === "water"
                    ? "HAZARD / OB!"
                    : landHud.outcome === "sunk"
                      ? "IN THE CUP!"
                      : `LANDS: ${landHud.surface.toUpperCase()}`}
                </div>
              </div>
            ) : (
              <div className="mt-1 pt-1 border-t border-white/10 text-[9px] font-mono text-center text-slate-400">
                BALL IN FLIGHT
              </div>
            )}
          </div>
        )}
      </div>

      {/* Transient Callout Banner */}
      {callout && holePhase !== "holed" && holePhase !== "round_over" && (
        <div className="absolute top-20 left-1/2 -translate-x-1/2 z-10 pointer-events-none bg-[#090d16]/95 border border-lime-400 px-4 py-1.5 text-xs font-mono font-extrabold text-lime-300 tracking-wider">
          {callout}
        </div>
      )}

      {/* Scorecard Overlay */}
      {showScorecard && (
        <div className="absolute top-16 right-3 z-20 w-[340px] max-w-[92vw] bg-[#090d16]/95 border border-white/20 p-3 shadow-2xl text-xs font-mono">
          <div className="flex items-center justify-between border-b border-white/15 pb-1.5 mb-2">
            <strong className="text-lime-300">{playerName.toUpperCase()} — SCORECARD</strong>
            <button type="button" onClick={() => setShowScorecard(false)} className="text-slate-400 hover:text-white cursor-pointer">
              CLOSE
            </button>
          </div>
          <div className="max-h-56 overflow-y-auto space-y-1">
            {holes.map((h, i) => {
              const rec = completedHoles[i];
              return (
                <div
                  key={h.id}
                  className={`flex items-center justify-between px-2 py-1 border ${
                    i === holeIdx ? "border-cyan-400 bg-cyan-950/40" : "border-white/10 bg-black/30"
                  }`}
                >
                  <span className="truncate max-w-[175px]">
                    {i + 1}. {h.name}
                  </span>
                  <span className="text-slate-400">P{h.par}</span>
                  <strong className={rec ? (rec.strokes <= h.par ? "text-lime-300" : "text-amber-300") : "text-slate-500"}>
                    {rec ? rec.strokes : i === holeIdx ? `${strokes}*` : "—"}
                  </strong>
                </div>
              );
            })}
          </div>
          <div className="mt-2 pt-2 border-t border-white/15 flex justify-between font-bold text-lime-300">
            <span>TOTAL ({completedHoles.length}/{holes.length})</span>
            <span>{totalStrokes} STROKES ({relLabel})</span>
          </div>
        </div>
      )}

      {/* Hole Complete Overlay */}
      {holePhase === "holed" && (
        <div className="absolute inset-0 z-20 bg-black/65 flex items-center justify-center p-4">
          <div className="bg-[#090d16] border-2 border-lime-400 p-5 max-w-sm w-full text-center space-y-3 shadow-2xl">
            <div className="text-xs font-mono text-cyan-300">
              HOLE {holeIdx + 1} COMPLETE · {currentHole.name.toUpperCase()}
            </div>
            <div className="text-2xl font-black text-lime-300 tracking-wide">
              {callout || scoreLabel(strokes, currentHole.par)}
            </div>
            <div className="grid grid-cols-3 gap-2 text-xs font-mono bg-black/50 p-2.5 border border-white/10">
              <div>
                <div className="text-slate-400 text-[10px]">PAR</div>
                <div className="text-base font-bold">{currentHole.par}</div>
              </div>
              <div>
                <div className="text-slate-400 text-[10px]">STROKES</div>
                <div className="text-base font-bold text-white">{strokes}</div>
              </div>
              <div>
                <div className="text-slate-400 text-[10px]">ROUND</div>
                <div className="text-base font-bold text-lime-300">{relLabel}</div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setHoleIdx((i) => i + 1)}
              className="eb-btn eb-btn-primary w-full justify-center py-2.5 font-extrabold cursor-pointer"
              data-testid="golf3d-next-hole"
            >
              <Flag size={15} /> NEXT HOLE ({holeIdx + 2}/{holes.length})
            </button>
          </div>
        </div>
      )}

    </div>
  );
}
