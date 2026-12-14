import { useCallback, useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { Pause, Play, RotateCcw, Volume2, VolumeX } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import Leaderboard from "@/components/games/Leaderboard";
import ScoreSubmit from "@/components/games/ScoreSubmit";
import { useGameActivity } from "@/lib/activeGame";

interface ThemeConfig {
  id: string;
  name: string;
  bgColor: number;
  fogColor: number;
  platformColor: number;
  platformEdgeColor: number;
  ballColor: number;
  ballEmissive: number;
  obstacleColor: number;
  obstacleEmissive: number;
  rampColor: number;
  tunnelColor: number;
  starColor: number;
}

const THEMES: ThemeConfig[] = [
  {
    id: "og_neon",
    name: "OG NEON",
    bgColor: 0x050811,
    fogColor: 0x070c1e,
    platformColor: 0x0a1428,
    platformEdgeColor: 0x00f0ff,
    ballColor: 0x00ff88,
    ballEmissive: 0x00aa55,
    obstacleColor: 0xff0055,
    obstacleEmissive: 0xaa0033,
    rampColor: 0xb6ff00,
    tunnelColor: 0x00e5ff,
    starColor: 0x88ccff,
  },
  {
    id: "synthwave",
    name: "SYNTHWAVE",
    bgColor: 0x14052b,
    fogColor: 0x24084a,
    platformColor: 0x1c0938,
    platformEdgeColor: 0xff007f,
    ballColor: 0x00f5d4,
    ballEmissive: 0x00bbf9,
    obstacleColor: 0xfee440,
    obstacleEmissive: 0xf72585,
    rampColor: 0x00f5d4,
    tunnelColor: 0xff007f,
    starColor: 0xff99e6,
  },
  {
    id: "matrix",
    name: "MATRIX",
    bgColor: 0x010b05,
    fogColor: 0x02170a,
    platformColor: 0x052410,
    platformEdgeColor: 0x00ff66,
    ballColor: 0x55ff99,
    ballEmissive: 0x00cc44,
    obstacleColor: 0xff3300,
    obstacleEmissive: 0xbb1100,
    rampColor: 0x99ff33,
    tunnelColor: 0x00ff66,
    starColor: 0x44ff88,
  },
  {
    id: "inferno",
    name: "INFERNO",
    bgColor: 0x150303,
    fogColor: 0x260707,
    platformColor: 0x2b0d0d,
    platformEdgeColor: 0xff4500,
    ballColor: 0xffcc00,
    ballEmissive: 0xff6600,
    obstacleColor: 0xff1111,
    obstacleEmissive: 0x990000,
    rampColor: 0xffaa00,
    tunnelColor: 0xff4500,
    starColor: 0xff8844,
  },
  {
    id: "diamond",
    name: "DIAMOND 3D",
    bgColor: 0x030814,
    fogColor: 0x06112c,
    platformColor: 0x091c44,
    platformEdgeColor: 0x99e5ff,
    ballColor: 0xffffff,
    ballEmissive: 0x70d6ff,
    obstacleColor: 0xff006e,
    obstacleEmissive: 0x8338ec,
    rampColor: 0x38bdf8,
    tunnelColor: 0xc084fc,
    starColor: 0xe0f2fe,
  },
];

const ZONE_METERS = 650;

interface Obstacle {
  mesh: THREE.Mesh;
  x: number;
  baseRelX: number;
  segOffsetX: number;
  y: number;
  z: number;
  radius: number;
  moveAmp?: number;
  moveFreq?: number;
  movePhase?: number;
}

interface Ramp {
  mesh: THREE.Mesh;
  edgeMesh: THREE.LineSegments;
  x: number;
  width: number;
  zStart: number;
  zEnd: number;
  height: number;
}

interface Segment {
  mesh: THREE.Mesh;
  edgeMesh?: THREE.LineSegments;
  zStart: number;
  zEnd: number;
  xOffset: number;
  yOffset: number;
  tiltZ: number;
  width: number;
  obstacles: Obstacle[];
  ramps: Ramp[];
  isTunnel: boolean;
  tunnelMeshes: THREE.Object3D[];
  propMeshes: THREE.Object3D[];
}

export default function Slope() {
  const { skinItem } = useAuth();
  const equippedBall = skinItem("slope_ball", "slope_ball_default");
  const mountRef = useRef<HTMLDivElement>(null);

  const [phase, setPhase] = useState<"idle" | "playing" | "paused" | "gameover">("idle");
  const [score, setScore] = useState<number>(0);
  const [speedDisplay, setSpeedDisplay] = useState<number>(57);
  const [zoneBanner, setZoneBanner] = useState<string | null>(null);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(true);
  const [refreshKey, setRefreshKey] = useState<number>(0);

  const stateRef = useRef({
    phase: "idle" as "idle" | "playing" | "paused" | "gameover",
    score: 0,
    speed: 26,
    lastSpeedDisplay: 57,
    ballX: 0,
    ballY: 0.55,
    ballZ: 0,
    ballVx: 0,
    ballVy: 0,
    onRamp: false,
    wasOnRamp: false,
    falling: false,
    currentZoneIdx: 0,
    soundEnabled: true,
    equippedBall,
  });

  const keysRef = useRef<{ left: boolean; right: boolean; precision: boolean }>({ left: false, right: false, precision: false });
  const audioCtxRef = useRef<AudioContext | null>(null);
  const applyThemeRef = useRef<(() => void) | null>(null);
  const resetTrackRef = useRef<(() => void) | null>(null);
  const bannerTimerRef = useRef<number | null>(null);

  stateRef.current.phase = phase;
  stateRef.current.soundEnabled = soundEnabled;
  stateRef.current.equippedBall = equippedBall;
  useGameActivity("slope", phase === "playing");

  useEffect(() => {
    return () => {
      if (bannerTimerRef.current !== null) window.clearTimeout(bannerTimerRef.current);
    };
  }, []);

  const showZoneBanner = useCallback((text: string) => {
    setZoneBanner(text);
    if (bannerTimerRef.current !== null) window.clearTimeout(bannerTimerRef.current);
    bannerTimerRef.current = window.setTimeout(() => setZoneBanner(null), 2200);
  }, []);

  const playSfx = useCallback((type: "hit" | "fall" | "start" | "jump" | "tunnel") => {
    if (!stateRef.current.soundEnabled) return;
    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!audioCtxRef.current) audioCtxRef.current = new AudioCtx();
      const ctx = audioCtxRef.current;
      if (ctx.state === "suspended") ctx.resume();

      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);

      const now = ctx.currentTime;
      if (type === "hit") {
        osc.type = "sawtooth";
        osc.frequency.setValueAtTime(180, now);
        osc.frequency.exponentialRampToValueAtTime(40, now + 0.25);
        gain.gain.setValueAtTime(0.2, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
        osc.start(now);
        osc.stop(now + 0.25);
      } else if (type === "fall") {
        osc.type = "triangle";
        osc.frequency.setValueAtTime(320, now);
        osc.frequency.exponentialRampToValueAtTime(45, now + 0.6);
        gain.gain.setValueAtTime(0.18, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.6);
        osc.start(now);
        osc.stop(now + 0.6);
      } else if (type === "jump") {
        osc.type = "sine";
        osc.frequency.setValueAtTime(240, now);
        osc.frequency.exponentialRampToValueAtTime(640, now + 0.18);
        gain.gain.setValueAtTime(0.12, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
        osc.start(now);
        osc.stop(now + 0.18);
      } else if (type === "tunnel") {
        osc.type = "triangle";
        osc.frequency.setValueAtTime(420, now);
        osc.frequency.exponentialRampToValueAtTime(840, now + 0.14);
        gain.gain.setValueAtTime(0.08, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
        osc.start(now);
        osc.stop(now + 0.14);
      } else {
        osc.type = "sine";
        osc.frequency.setValueAtTime(280, now);
        osc.frequency.exponentialRampToValueAtTime(560, now + 0.15);
        gain.gain.setValueAtTime(0.1, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
        osc.start(now);
        osc.stop(now + 0.15);
      }
    } catch {
      // AudioContext unavailable
    }
  }, []);

  const startGame = useCallback(() => {
    const s = stateRef.current;
    s.phase = "playing";
    s.score = 0;
    s.speed = 26;
    s.lastSpeedDisplay = 57;
    s.ballX = 0;
    s.ballY = 0.55;
    s.ballZ = 0;
    s.ballVx = 0;
    s.ballVy = 0;
    s.onRamp = false;
    s.wasOnRamp = false;
    s.falling = false;
    s.currentZoneIdx = 0;
    resetTrackRef.current?.();
    setScore(0);
    setSpeedDisplay(57);
    setZoneBanner(null);
    setPhase("playing");
    playSfx("start");
  }, [playSfx]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const tag = document.activeElement?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA") return;
      if (["ArrowLeft", "KeyA"].includes(e.code)) {
        if (stateRef.current.phase === "playing") e.preventDefault();
        keysRef.current.left = true;
      }
      if (["ArrowRight", "KeyD"].includes(e.code)) {
        if (stateRef.current.phase === "playing") e.preventDefault();
        keysRef.current.right = true;
      }
      keysRef.current.precision = e.shiftKey;
      if (e.code === "Space" || e.code === "KeyP") {
        e.preventDefault();
        if (stateRef.current.phase === "idle" || stateRef.current.phase === "gameover") {
          startGame();
        } else if (stateRef.current.phase === "playing") {
          setPhase("paused");
        } else if (stateRef.current.phase === "paused") {
          setPhase("playing");
        }
      }
    };
    const handleKeyUp = (e: KeyboardEvent) => {
      if (["ArrowLeft", "KeyA"].includes(e.code)) keysRef.current.left = false;
      if (["ArrowRight", "KeyD"].includes(e.code)) keysRef.current.right = false;
      keysRef.current.precision = e.shiftKey;
    };
    const handleBlur = () => {
      keysRef.current.left = false;
      keysRef.current.right = false;
      keysRef.current.precision = false;
    };

    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("keyup", handleKeyUp);
    window.addEventListener("blur", handleBlur);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("keyup", handleKeyUp);
      window.removeEventListener("blur", handleBlur);
    };
  }, [startGame]);

  // Apply equipped ball skin cleanly without recreating the WebGL context
  useEffect(() => {
    applyThemeRef.current?.();
  }, [equippedBall?.id, equippedBall?.value, equippedBall?.alt]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const height = 380;
    const width = container.clientWidth || 720;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(65, width / height, 0.1, 800);
    camera.position.set(0, 3.4, 6.2);

    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.innerHTML = "";
    container.appendChild(renderer.domElement);

    const handleContextLost = (ev: Event) => ev.preventDefault();
    renderer.domElement.addEventListener("webglcontextlost", handleContextLost);

    const ambientLight = new THREE.AmbientLight(0xffffff, 0.72);
    scene.add(ambientLight);

    const dirLight = new THREE.DirectionalLight(0xffffff, 1.2);
    dirLight.position.set(10, 25, 15);
    dirLight.castShadow = true;
    dirLight.shadow.mapSize.width = 1024;
    dirLight.shadow.mapSize.height = 1024;
    scene.add(dirLight);

    const BALL_RADIUS = 0.55;
    const ballGeometry = new THREE.SphereGeometry(BALL_RADIUS, 32, 32);
    const ballMaterial = new THREE.MeshStandardMaterial({
      color: 0x00ff88,
      emissive: 0x00aa55,
      emissiveIntensity: 0.45,
      roughness: 0.15,
      metalness: 0.8,
    });
    const ball = new THREE.Mesh(ballGeometry, ballMaterial);
    ball.castShadow = true;
    ball.position.set(0, BALL_RADIUS, 0);
    scene.add(ball);

    const wireGeom = new THREE.SphereGeometry(BALL_RADIUS * 1.02, 16, 16);
    const wireMat = new THREE.MeshBasicMaterial({ color: 0xffffff, wireframe: true, transparent: true, opacity: 0.3 });
    const wireMesh = new THREE.Mesh(wireGeom, wireMat);
    ball.add(wireMesh);

    const starGeom = new THREE.BufferGeometry();
    const starCount = 380;
    const starPos = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount * 3; i += 3) {
      starPos[i] = (Math.random() - 0.5) * 400;
      starPos[i + 1] = Math.random() * 150 - 10;
      starPos[i + 2] = -Math.random() * 500;
    }
    starGeom.setAttribute("position", new THREE.BufferAttribute(starPos, 3));
    const starMat = new THREE.PointsMaterial({ color: 0x88ccff, size: 1.5 });
    const starPoints = new THREE.Points(starGeom, starMat);
    scene.add(starPoints);

    const segments: Segment[] = [];
    const SEGMENT_LENGTH = 45;
    const TRACK_WIDTH = 9.8;
    let nextZ = 0;
    let nextX = 0;
    let nextY = 0;
    let lastTrackY = 0;
    let segCounter = 0;

    const segmentGeom = new THREE.BoxGeometry(TRACK_WIDTH, 1.2, SEGMENT_LENGTH);
    const edgesGeom = new THREE.EdgesGeometry(segmentGeom);
    // Visual cone matched to forgiving core hitbox
    const pyramidGeom = new THREE.ConeGeometry(0.48, 1.08, 4);
    pyramidGeom.rotateY(Math.PI / 4);

    // Ramp wedge geometry (length 6.4, height 1.55, width 2.9)
    const RAMP_W = 2.9;
    const RAMP_L = 6.4;
    const RAMP_H = 1.55;
    const rampShape = new THREE.Shape();
    rampShape.moveTo(0, 0);
    rampShape.lineTo(RAMP_L, 0);
    rampShape.lineTo(RAMP_L, RAMP_H);
    rampShape.closePath();
    const rampGeom = new THREE.ExtrudeGeometry(rampShape, { depth: RAMP_W, bevelEnabled: false });
    // Orient so ramp slopes upward toward -Z and centers on X
    rampGeom.rotateY(Math.PI / 2);
    rampGeom.translate(-RAMP_W / 2, 0, RAMP_L / 2);
    const rampEdgesGeom = new THREE.EdgesGeometry(rampGeom);

    // Tunnel arch rib geometry & side wall geometry
    const tunnelArchGeom = new THREE.TorusGeometry(TRACK_WIDTH / 2 + 0.15, 0.16, 8, 24, Math.PI);
    const tunnelWallGeom = new THREE.BoxGeometry(0.25, 1.6, SEGMENT_LENGTH);
    const propPillarGeom = new THREE.BoxGeometry(1.2, 14, 1.2);

    const activeZoneTheme = () => {
      const s = stateRef.current;
      return THEMES[s.currentZoneIdx % THEMES.length] || THEMES[0];
    };

    const createSegment = (
      z: number,
      x: number,
      y: number,
      tiltZ: number,
      hasObstacles: boolean,
      idx: number,
      difficulty = 0
    ): Segment => {
      const theme = activeZoneTheme();
      const mat = new THREE.MeshStandardMaterial({
        color: theme.platformColor,
        roughness: 0.4,
        metalness: 0.3,
      });
      const mesh = new THREE.Mesh(segmentGeom, mat);
      mesh.receiveShadow = true;
      mesh.position.set(x, y - 0.6, z - SEGMENT_LENGTH / 2);
      mesh.rotation.z = tiltZ;
      scene.add(mesh);

      const edgeMat = new THREE.LineBasicMaterial({ color: theme.platformEdgeColor });
      const edgeLines = new THREE.LineSegments(edgesGeom, edgeMat);
      mesh.add(edgeLines);

      const obsList: Obstacle[] = [];
      const rampsList: Ramp[] = [];
      const tunnelMeshes: THREE.Object3D[] = [];
      const propMeshes: THREE.Object3D[] = [];

      // Every ~4th segment (after starter) can become a Neon Tunnel!
      const isTunnel = hasObstacles && idx > 1 && idx % 4 === 0;

      if (isTunnel) {
        const archMat = new THREE.MeshStandardMaterial({
          color: theme.tunnelColor,
          emissive: theme.tunnelColor,
          emissiveIntensity: 0.85,
          roughness: 0.2,
        });
        for (let r = 0; r < 6; r++) {
          const arch = new THREE.Mesh(tunnelArchGeom, archMat);
          arch.position.set(0, 0.6, -SEGMENT_LENGTH / 2 + 4 + r * 7.4);
          mesh.add(arch);
          tunnelMeshes.push(arch);
        }
        const wallMat = new THREE.MeshStandardMaterial({
          color: theme.tunnelColor,
          emissive: theme.tunnelColor,
          emissiveIntensity: 0.35,
          transparent: true,
          opacity: 0.42,
        });
        const leftWall = new THREE.Mesh(tunnelWallGeom, wallMat);
        leftWall.position.set(-TRACK_WIDTH / 2 + 0.12, 1.35, 0);
        const rightWall = new THREE.Mesh(tunnelWallGeom, wallMat);
        rightWall.position.set(TRACK_WIDTH / 2 - 0.12, 1.35, 0);
        mesh.add(leftWall, rightWall);
        tunnelMeshes.push(leftWall, rightWall);
      }

      // Spawn 1 Jump Ramp on non-tunnel segments (about 60% chance)
      let rampZone: { x: number; zStart: number; zEnd: number } | null = null;
      if (hasObstacles && !isTunnel && Math.random() < 0.6) {
        const rampXRel = (Math.random() - 0.5) * (TRACK_WIDTH - RAMP_W - 1.6);
        const rampRelZ = (Math.random() - 0.5) * (SEGMENT_LENGTH - RAMP_L - 12); // local Z inside segment mesh
        const rampMat = new THREE.MeshStandardMaterial({
          color: theme.rampColor,
          emissive: theme.rampColor,
          emissiveIntensity: 0.35,
          roughness: 0.25,
        });
        const rampMesh = new THREE.Mesh(rampGeom, rampMat);
        rampMesh.position.set(rampXRel, 0.6, rampRelZ);
        mesh.add(rampMesh);

        const rampEdgeMat = new THREE.LineBasicMaterial({ color: 0xffffff });
        const rampEdge = new THREE.LineSegments(rampEdgesGeom, rampEdgeMat);
        rampMesh.add(rampEdge);

        const cosT = Math.cos(tiltZ);
        const sinT = Math.sin(tiltZ);
        const worldCenterZ = z - SEGMENT_LENGTH / 2 + rampRelZ;
        const rZStart = worldCenterZ + RAMP_L / 2;
        const rZEnd = worldCenterZ - RAMP_L / 2;
        const rampWorldX = x + rampXRel * cosT - 0.6 * sinT;
        rampZone = { x: rampWorldX, zStart: rZStart, zEnd: rZEnd };
        rampsList.push({
          mesh: rampMesh,
          edgeMesh: rampEdge,
          x: rampWorldX,
          width: RAMP_W * cosT,
          zStart: rZStart,
          zEnd: rZEnd,
          height: RAMP_H * cosT,
        });
      }

      if (hasObstacles) {
        const extraSpikes = Math.round(difficulty * 4);
        const count = isTunnel
          ? 2 + (difficulty > 0.55 ? 1 : 0)
          : Math.floor(Math.random() * 3) + 2 + extraSpikes;
        for (let i = 0; i < count; i++) {
          const obsX = (Math.random() - 0.5) * (TRACK_WIDTH - 2.6);
          const obsRelZ = (Math.random() - 0.5) * (SEGMENT_LENGTH - 10); // local Z inside segment mesh [-17.5, +17.5]
          const worldZ = z - SEGMENT_LENGTH / 2 + obsRelZ;
          const cosT = Math.cos(tiltZ);
          const sinT = Math.sin(tiltZ);
          const obsWorldX = x + obsX * cosT - 0.6 * sinT;
          const obsWorldY = (y - 0.6) + obsX * sinT + 0.6 * cosT;
          // Don't spawn spikes directly inside a ramp footprint
          if (
            rampZone &&
            Math.abs(obsWorldX - rampZone.x) < RAMP_W * 0.75 &&
            worldZ <= rampZone.zStart + 1.5 &&
            worldZ >= rampZone.zEnd - 2.5
          ) {
            continue;
          }

          const isMover = !isTunnel && difficulty > 0.2 && Math.random() < 0.18 + difficulty * 0.25;
          const obsMat = new THREE.MeshStandardMaterial({
            color: theme.obstacleColor,
            emissive: theme.obstacleEmissive,
            emissiveIntensity: isMover ? 1.0 : 0.65,
            roughness: 0.2,
          });
          const obsMesh = new THREE.Mesh(pyramidGeom, obsMat);
          obsMesh.castShadow = true;
          // mesh center is at y - 0.6 (top surface is +0.6 in mesh local space)
          obsMesh.position.set(obsX, 0.6 + 0.54, obsRelZ);
          mesh.add(obsMesh);

          obsList.push({
            mesh: obsMesh,
            x: obsWorldX,
            baseRelX: obsX,
            segOffsetX: x,
            y: obsWorldY,
            z: worldZ,
            radius: 0.44,
            moveAmp: isMover ? 1.2 + difficulty * 1.4 : 0,
            moveFreq: isMover ? 1.6 + difficulty * 1.5 : 0,
            movePhase: Math.random() * Math.PI * 2,
          });
        }
      }

      // Environmental scenery pillars flanking the track
      if (idx % 2 === 1) {
        const propMat = new THREE.MeshStandardMaterial({
          color: theme.platformColor,
          emissive: theme.platformEdgeColor,
          emissiveIntensity: 0.35,
          transparent: true,
          opacity: 0.7,
        });
        const leftPillar = new THREE.Mesh(propPillarGeom, propMat);
        leftPillar.position.set(-TRACK_WIDTH / 2 - 5.5 - Math.random() * 4, -2, (Math.random() - 0.5) * 18);
        const rightPillar = new THREE.Mesh(propPillarGeom, propMat);
        rightPillar.position.set(TRACK_WIDTH / 2 + 5.5 + Math.random() * 4, -2, (Math.random() - 0.5) * 18);
        mesh.add(leftPillar, rightPillar);
        propMeshes.push(leftPillar, rightPillar);
      }

      return {
        mesh,
        edgeMesh: edgeLines,
        zStart: z,
        zEnd: z - SEGMENT_LENGTH,
        xOffset: x,
        yOffset: y,
        tiltZ,
        width: TRACK_WIDTH,
        obstacles: obsList,
        ramps: rampsList,
        isTunnel,
        tunnelMeshes,
        propMeshes,
      };
    };

    const disposeSeg = (seg: Segment) => {
      scene.remove(seg.mesh);
      (seg.mesh.material as THREE.Material).dispose();
      if (seg.edgeMesh) (seg.edgeMesh.material as THREE.Material).dispose();
      for (const obs of seg.obstacles) {
        (obs.mesh.material as THREE.Material).dispose();
      }
      for (const r of seg.ramps) {
        (r.mesh.material as THREE.Material).dispose();
        (r.edgeMesh.material as THREE.Material).dispose();
      }
      for (const tm of seg.tunnelMeshes) {
        const m = (tm as THREE.Mesh).material;
        if (m && !Array.isArray(m)) m.dispose();
      }
      for (const pm of seg.propMeshes) {
        const m = (pm as THREE.Mesh).material;
        if (m && !Array.isArray(m)) m.dispose();
      }
    };

    const rebuildInitialTrack = () => {
      while (segments.length) {
        const old = segments.pop();
        if (old) disposeSeg(old);
      }
      nextZ = 0;
      nextX = 0;
      nextY = 0;
      lastTrackY = 0;
      segCounter = 0;
      for (let i = 0; i < 6; i++) {
        const isSlanted = i > 1 && !(i > 1 && i % 4 === 0) && Math.random() < 0.42;
        const tilt = isSlanted ? (Math.random() < 0.5 ? -1 : 1) * (0.09 + Math.random() * 0.1) : 0;
        const seg = createSegment(nextZ, nextX, nextY, tilt, i > 0, segCounter++);
        segments.push(seg);
        lastTrackY = nextY;
        nextZ -= SEGMENT_LENGTH;
        if (i > 1) {
          if (Math.random() < 0.45) {
            nextY -= 1.6 + Math.random() * 2.0;
          }
          if (Math.random() > 0.5) {
            nextX = Math.max(-7, Math.min(7, nextX + (Math.random() - 0.5) * 2.0));
          }
        }
      }
    };

    const targetBgColor = new THREE.Color(THEMES[0].bgColor);
    const targetFogColor = new THREE.Color(THEMES[0].fogColor);

    const applyThemeToScene = (instant = true) => {
      const theme = activeZoneTheme();
      const eq = stateRef.current.equippedBall;
      targetBgColor.setHex(theme.bgColor);
      targetFogColor.setHex(theme.fogColor);
      if (instant) {
        scene.background = new THREE.Color(theme.bgColor);
        scene.fog = new THREE.FogExp2(theme.fogColor, 0.0068);
      }
      starMat.color.setHex(theme.starColor);

      ballMaterial.color.setHex(theme.ballColor);
      ballMaterial.emissive.setHex(theme.ballEmissive);
      if (eq && eq.id !== "slope_ball_default" && eq.value) {
        ballMaterial.color.set(eq.value);
        ballMaterial.emissive.set(eq.alt || eq.value);
      }

      segments.forEach((seg) => {
        (seg.mesh.material as THREE.MeshStandardMaterial).color.setHex(theme.platformColor);
        if (seg.edgeMesh) {
          (seg.edgeMesh.material as THREE.LineBasicMaterial).color.setHex(theme.platformEdgeColor);
        }
        seg.obstacles.forEach((obs) => {
          (obs.mesh.material as THREE.MeshStandardMaterial).color.setHex(theme.obstacleColor);
          (obs.mesh.material as THREE.MeshStandardMaterial).emissive.setHex(theme.obstacleEmissive);
        });
        seg.ramps.forEach((r) => {
          const rm = r.mesh.material as THREE.MeshStandardMaterial;
          rm.color.setHex(theme.rampColor);
          rm.emissive.setHex(theme.rampColor);
        });
        seg.tunnelMeshes.forEach((tm) => {
          const mat = (tm as THREE.Mesh).material as THREE.MeshStandardMaterial;
          if (mat) {
            mat.color.setHex(theme.tunnelColor);
            mat.emissive.setHex(theme.tunnelColor);
          }
        });
      });
    };

    applyThemeRef.current = () => applyThemeToScene(true);
    resetTrackRef.current = () => {
      rebuildInitialTrack();
      applyThemeToScene(true);
      ball.position.set(0, BALL_RADIUS, 0);
      ball.rotation.set(0, 0, 0);
      camera.position.set(0, 3.4, 6.2);
    };

    rebuildInitialTrack();
    applyThemeToScene();

    let lastTime = performance.now();
    let animId = 0;
    let lastTunnelId: Segment | null = null;

    const animate = () => {
      animId = requestAnimationFrame(animate);
      const now = performance.now();
      const dt = Math.min((now - lastTime) / 1000, 0.08);
      lastTime = now;

      const state = stateRef.current;

      if (state.phase === "playing") {
        const difficulty = Math.min(1, state.score / 2400);
        state.speed = Math.min(78, state.speed + dt * (0.48 + difficulty * 0.42));
        const spdInt = Math.round(state.speed * 2.2);
        if (spdInt !== state.lastSpeedDisplay) {
          state.lastSpeedDisplay = spdInt;
          setSpeedDisplay(spdInt);
        }

        // Smoothly glide background and fog colors during zone changes
        if (scene.background instanceof THREE.Color) {
          scene.background.lerp(targetBgColor, Math.min(1, dt * 0.85));
        }
        if (scene.fog instanceof THREE.FogExp2) {
          scene.fog.color.lerp(targetFogColor, Math.min(1, dt * 0.85));
        }

        const prevX = state.ballX;
        const prevY = state.ballY;
        const prevZ = state.ballZ;

        // Animate moving spikes in later zones (respecting slanted platform tilt)
        const tSec = now * 0.001;
        for (const seg of segments) {
          const cosT = Math.cos(seg.tiltZ);
          const sinT = Math.sin(seg.tiltZ);
          for (const obs of seg.obstacles) {
            if (obs.moveAmp && obs.moveFreq) {
              const halfLimit = TRACK_WIDTH / 2 - 1.1;
              const relX = Math.max(
                -halfLimit,
                Math.min(halfLimit, obs.baseRelX + Math.sin(tSec * obs.moveFreq + (obs.movePhase || 0)) * obs.moveAmp)
              );
              obs.mesh.position.x = relX;
              obs.x = obs.segOffsetX + relX * cosT - 0.6 * sinT;
              obs.y = (seg.yOffset - 0.6) + relX * sinT + 0.6 * cosT;
            }
          }
        }

        const SUB_STEPS = 4;
        const subDt = dt / SUB_STEPS;
        const precisionMul = keysRef.current.precision ? 0.45 : 1;
        const maxSteer = (15.0 + difficulty * 5.5) * precisionMul;
        const accel = (62 + difficulty * 20) * precisionMul;
        const steerDir = (keysRef.current.right ? 1 : 0) - (keysRef.current.left ? 1 : 0);

        for (let step = 0; step < SUB_STEPS && state.phase === "playing"; step++) {
          const stepPrevZ = state.ballZ;

          if (steerDir !== 0) {
            const dirBonus = state.ballVx * steerDir < 0 ? 2.1 : 1;
            state.ballVx += steerDir * accel * dirBonus * subDt;
            if (state.ballVx > maxSteer) state.ballVx = maxSteer;
            if (state.ballVx < -maxSteer) state.ballVx = -maxSteer;
            ball.rotation.z -= steerDir * subDt * 6.5 * precisionMul;
          } else {
            state.ballVx *= Math.exp(-13 * subDt);
            if (Math.abs(state.ballVx) < 0.05) state.ballVx = 0;
          }

          state.ballX += state.ballVx * subDt;
          state.ballZ -= state.speed * subDt;
          ball.rotation.x -= (state.speed / BALL_RADIUS) * subDt;

          // Evaluate all segments overlapping ballZ so seams, slant transitions & drops stay smooth
          const overlappingSegs = segments.filter(
            (s) => state.ballZ <= s.zStart + 0.2 && state.ballZ >= s.zEnd - 0.2
          );
          if (overlappingSegs.length > 0) {
            lastTrackY = overlappingSegs[overlappingSegs.length - 1].yOffset;
          }

          let activeSeg: Segment | undefined = overlappingSegs[0];
          let overTrack = false;
          let supportY = activeSeg ? activeSeg.yOffset : lastTrackY;
          let onRampNow = false;
          let segCenterX = activeSeg?.xOffset ?? 0;
          let segHalfW = (activeSeg?.width ?? TRACK_WIDTH) / 2;

          let bestSupport = -Infinity;
          for (const seg of overlappingSegs) {
            const cosT = Math.cos(seg.tiltZ);
            const sinT = Math.sin(seg.tiltZ);
            const pivotX = seg.xOffset - 0.6 * sinT;
            const pivotY = seg.yOffset - 0.6 + 0.6 * cosT;
            const sHalfW = (seg.width / 2) * cosT;
            const halfWCheck = sHalfW + 0.18;

            if (state.ballX >= pivotX - halfWCheck && state.ballX <= pivotX + halfWCheck) {
              let candY = pivotY + (state.ballX - pivotX) * Math.tan(seg.tiltZ);
              let candRamp = false;
              for (const ramp of seg.ramps) {
                if (
                  state.ballX >= ramp.x - ramp.width / 2 - 0.2 &&
                  state.ballX <= ramp.x + ramp.width / 2 + 0.2 &&
                  state.ballZ <= ramp.zStart + 0.1 &&
                  state.ballZ >= ramp.zEnd - 0.1
                ) {
                  const progress = (ramp.zStart - state.ballZ) / Math.max(0.01, ramp.zStart - ramp.zEnd);
                  const clamped = Math.max(0, Math.min(1, progress));
                  const rampY = candY + clamped * ramp.height;
                  if (rampY > candY) {
                    candY = rampY;
                    candRamp = true;
                  }
                }
              }

              // Prefer the highest valid floor that the ball hasn't fallen underneath
              if (candY <= state.ballY - BALL_RADIUS + 0.55 && candY > bestSupport) {
                bestSupport = candY;
                activeSeg = seg;
                overTrack = true;
                supportY = candY;
                onRampNow = candRamp;
                segCenterX = pivotX;
                segHalfW = sHalfW;
              } else if (!overTrack) {
                // Keep reference to nearest segment for edge/drop checks
                activeSeg = seg;
                segCenterX = pivotX;
                segHalfW = sHalfW;
                supportY = candY;
              }
            }
          }

          // Tunnel side-rail banking & sound cue
          if (activeSeg?.isTunnel) {
            if (lastTunnelId !== activeSeg) {
              lastTunnelId = activeSeg;
              playSfx("tunnel");
            }
            const innerHalf = activeSeg.width / 2 - BALL_RADIUS - 0.25;
            if (state.ballX < activeSeg.xOffset - innerHalf) {
              state.ballX = activeSeg.xOffset - innerHalf;
              state.ballVx = Math.max(0, state.ballVx * -0.4);
            } else if (state.ballX > activeSeg.xOffset + innerHalf) {
              state.ballX = activeSeg.xOffset + innerHalf;
              state.ballVx = Math.min(0, state.ballVx * -0.4);
            }
          } else if (activeSeg) {
            lastTunnelId = null;
          }

          // Lateral slope gravity when rolling across slanted platforms
          if (overTrack && activeSeg && !state.falling && Math.abs(activeSeg.tiltZ) > 0.01 && state.ballY <= supportY + BALL_RADIUS + 0.28) {
            state.ballVx += -Math.sin(activeSeg.tiltZ) * 26 * subDt;
          }

          // Launch off ramp lip!
          if (state.wasOnRamp && !onRampNow && !state.falling) {
            state.ballVy = Math.max(state.ballVy, 9.5 + state.speed * 0.12);
            playSfx("jump");
          }
          state.wasOnRamp = onRampNow;

          if (state.falling || !overTrack) {
            if (!overTrack && state.ballY <= supportY + BALL_RADIUS + 0.08) {
              state.falling = true;
            }
            state.ballVy -= 36 * subDt;
            state.ballY += state.ballVy * subDt;

            // Only apply side-slab rebound if ball wasn't just entering from a seam ahead
            if (activeSeg && state.falling && stepPrevZ < activeSeg.zStart - 0.45) {
              const halfSolid = segHalfW + BALL_RADIUS;
              const segBottom = supportY - 1.2 - BALL_RADIUS;
              if (
                state.ballX >= segCenterX - halfSolid &&
                state.ballX <= segCenterX + halfSolid &&
                state.ballY > segBottom &&
                state.ballY < supportY + BALL_RADIUS - 0.22
              ) {
                if (state.ballX < segCenterX) {
                  state.ballX = segCenterX - halfSolid - 0.02;
                  state.ballVx = -Math.max(3, Math.abs(state.ballVx) * 0.55);
                } else {
                  state.ballX = segCenterX + halfSolid + 0.02;
                  state.ballVx = Math.max(3, Math.abs(state.ballVx) * 0.55);
                }
              }
            }

            // Smooth landing onto track surface
            if (overTrack && state.ballY >= supportY + BALL_RADIUS - 0.3 && state.ballY <= supportY + BALL_RADIUS + 0.6 && state.ballVy <= 0.5) {
              state.falling = false;
              state.ballY = supportY + BALL_RADIUS;
              state.ballVy = 0;
            }

            if (state.ballY < lastTrackY - 18) {
              state.phase = "gameover";
              setPhase("gameover");
              playSfx("fall");
              break;
            }
          } else {
            // Smooth roll / slight slanted-seam step-up / drop physics
            const seamStep = supportY + BALL_RADIUS - state.ballY;
            if (seamStep > 0 && seamStep <= 0.55 && state.ballVy <= 0.5) {
              state.ballY += Math.min(seamStep, 18 * subDt + 0.04);
              state.ballVy = 0;
            } else if (state.ballY > supportY + BALL_RADIUS + 0.04 || state.ballVy > 0) {
              state.ballVy -= 36 * subDt;
              state.ballY += state.ballVy * subDt;
              if (state.ballY <= supportY + BALL_RADIUS && state.ballVy <= 0) {
                state.ballY = supportY + BALL_RADIUS;
                state.ballVy = 0;
              }
            } else {
              state.ballY = supportY + BALL_RADIUS;
              state.ballVy = 0;
            }
          }
        }

        const currentDist = Math.max(0, Math.floor(-state.ballZ * 2.5));
        if (currentDist > state.score) {
          state.score = currentDist;
          setScore(currentDist);

          const targetZoneIdx = Math.floor(currentDist / ZONE_METERS) % THEMES.length;
          if (targetZoneIdx !== state.currentZoneIdx) {
            state.currentZoneIdx = targetZoneIdx;
            applyThemeToScene(false);
            showZoneBanner(`ZONE ${Math.floor(currentDist / ZONE_METERS) + 1}: ${THEMES[targetZoneIdx].name}`);
          }
        }

        // Swept segment-to-spike collision check across nearby segments to prevent high-speed tunneling
        if (state.phase === "playing" && !state.falling) {
          const minZ = Math.min(prevZ, state.ballZ) - 1.5;
          const maxZ = Math.max(prevZ, state.ballZ) + 1.5;
          const minBallBottom = Math.min(prevY, state.ballY) - BALL_RADIUS;
          const segDx = state.ballX - prevX;
          const segDz = state.ballZ - prevZ;
          const segLenSq = segDx * segDx + segDz * segDz;

          outerSpike: for (const seg of segments) {
            if (seg.zEnd > maxZ || seg.zStart < minZ) continue;
            for (const obs of seg.obstacles) {
              const tProj =
                segLenSq > 1e-6
                  ? Math.max(0, Math.min(1, ((obs.x - prevX) * segDx + (obs.z - prevZ) * segDz) / segLenSq))
                  : 0;
              const closestX = prevX + tProj * segDx;
              const closestZ = prevZ + tProj * segDz;
              const dist2D = Math.hypot(closestX - obs.x, closestZ - obs.z);

              const hAboveObs = Math.max(0, minBallBottom - obs.y);
              const vertHit = minBallBottom < obs.y + 1.02;
              const coneRAtHeight = 0.48 * Math.max(0, 1 - hAboveObs / 1.08);
              const hitRadius = BALL_RADIUS * 0.7 + Math.max(0.16, coneRAtHeight);

              if (vertHit && dist2D < hitRadius) {
                state.phase = "gameover";
                setPhase("gameover");
                playSfx("hit");
                break outerSpike;
              }
            }
          }
        }

        if (segments.length && state.ballZ < segments[0].zEnd - 15) {
          const oldSeg = segments.shift();
          if (oldSeg) {
            disposeSeg(oldSeg);
            const difficulty = Math.min(1, state.score / 2400);
            const isTunnelNext = segCounter > 1 && segCounter % 4 === 0;
            const isSlanted = !isTunnelNext && Math.random() < 0.42 + difficulty * 0.16;
            const maxTilt = 0.13 + difficulty * 0.08;
            const tiltZ = isSlanted ? (Math.random() < 0.5 ? -1 : 1) * (0.08 + Math.random() * (maxTilt - 0.08)) : 0;
            const nextSeg = createSegment(nextZ, nextX, nextY, tiltZ, true, segCounter++, difficulty);
            segments.push(nextSeg);
            const gapZ = !isTunnelNext && Math.random() < 0.25 + difficulty * 0.15 ? 2.0 + Math.random() * 2.2 : 0;
            nextZ -= SEGMENT_LENGTH + gapZ;
            if (Math.random() < 0.52 + difficulty * 0.18) {
              nextY -= 1.6 + Math.random() * (2.0 + difficulty * 1.2);
            }
            if (Math.random() > 0.4 - difficulty * 0.18) {
              const maxOffset = 9 + difficulty * 2.5;
              const stepMax = gapZ > 0 ? 2.4 + difficulty * 2.0 : 1.8;
              nextX = Math.max(-maxOffset, Math.min(maxOffset, nextX + (Math.random() - 0.5) * stepMax));
            }
          }
        }

        ball.position.set(state.ballX, state.ballY, state.ballZ);
      } else if (state.phase === "idle") {
        ball.rotation.y += dt * 1.5;
        ball.position.set(0, BALL_RADIUS + Math.sin(now * 0.003) * 0.15, 0);
      }

      camera.position.x += (ball.position.x * 0.65 - camera.position.x) * 0.14;
      camera.position.y += (ball.position.y + 3.2 - camera.position.y) * 0.14;
      camera.position.z += (ball.position.z + 6.4 - camera.position.z) * 0.18;
      camera.lookAt(ball.position.x * 0.4, ball.position.y + 0.6, ball.position.z - 12);
      starPoints.position.z = camera.position.z - 150;

      renderer.render(scene, camera);
    };

    animId = requestAnimationFrame(animate);

    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth || 720;
      camera.aspect = w / height;
      camera.updateProjectionMatrix();
      renderer.setSize(w, height);
    };
    const ro = new ResizeObserver(handleResize);
    ro.observe(container);
    window.addEventListener("resize", handleResize);

    return () => {
      cancelAnimationFrame(animId);
      ro.disconnect();
      window.removeEventListener("resize", handleResize);
      renderer.domElement.removeEventListener("webglcontextlost", handleContextLost);
      applyThemeRef.current = null;
      resetTrackRef.current = null;
      renderer.dispose();
      ballGeometry.dispose();
      ballMaterial.dispose();
      wireGeom.dispose();
      wireMat.dispose();
      starGeom.dispose();
      starMat.dispose();
      segmentGeom.dispose();
      edgesGeom.dispose();
      pyramidGeom.dispose();
      rampGeom.dispose();
      rampEdgesGeom.dispose();
      tunnelArchGeom.dispose();
      tunnelWallGeom.dispose();
      propPillarGeom.dispose();
      segments.forEach(disposeSeg);
      container.innerHTML = "";
    };
  }, [playSfx, showZoneBanner]);

  return (
    <div className="eb-game wide" data-testid="game-slope">
      <div className="eb-game-main">
        <div className="eb-hud">
          <span className="eb-hud-item">
            DISTANCE <b data-testid="slope-score">{score}M</b>
          </span>
          <span className="eb-hud-item">
            SPEED <b>{speedDisplay} KM/H</b>
          </span>
          <span className="eb-hud-item hot">
            ZONE <b>{Math.floor(score / ZONE_METERS) + 1}</b>
          </span>
        </div>

        <div className="eb-canvas-wrap" style={{ width: "100%" }}>
          <div
            ref={mountRef}
            className="eb-canvas"
            style={{ width: "100%", height: 380, overflow: "hidden" }}
            data-testid="slope-canvas"
          />

          {zoneBanner && phase === "playing" && (
            <div
              className="absolute top-3 left-1/2 -translate-x-1/2 px-3 py-1 bg-black/80 border border-[var(--eb-lime)] text-[var(--eb-lime)] font-mono text-xs tracking-widest pointer-events-none"
              data-testid="slope-zone-banner"
            >
              {zoneBanner}
            </div>
          )}

          {phase !== "playing" && (
            <div className="eb-canvas-overlay" data-testid="slope-overlay">
              {phase === "idle" && (
                <>
                  <div className="eb-ov-title">SLOPE 3D</div>
                  <p>arrows or A / D to steer across drops & slanted platforms · hit ramps to jump spikes · space to pause</p>
                  <button className="eb-btn" onClick={startGame} data-testid="slope-start">
                    <Play size={14} /> START
                  </button>
                </>
              )}

              {phase === "paused" && (
                <>
                  <div className="eb-ov-title">PAUSED</div>
                  <button className="eb-btn" onClick={() => setPhase("playing")} data-testid="slope-resume">
                    <Play size={14} /> RESUME
                  </button>
                </>
              )}

              {phase === "gameover" && (
                <>
                  <div className="eb-ov-title">CRASHED OUT</div>
                  <p>
                    distance <b>{score}m</b>
                  </p>
                  <ScoreSubmit game="slope" score={score} onSaved={() => setRefreshKey((k) => k + 1)} />
                  <button className="eb-btn" onClick={startGame} data-testid="slope-restart">
                    <RotateCcw size={14} /> PLAY AGAIN
                  </button>
                </>
              )}
            </div>
          )}

          {phase === "playing" && (
            <div className="absolute bottom-3 inset-x-3 flex justify-between pointer-events-auto md:hidden">
              <button
                onPointerDown={() => (keysRef.current.left = true)}
                onPointerUp={() => (keysRef.current.left = false)}
                onPointerLeave={() => (keysRef.current.left = false)}
                onPointerCancel={() => (keysRef.current.left = false)}
                className="eb-btn"
              >
                ◀
              </button>
              <button
                onPointerDown={() => (keysRef.current.right = true)}
                onPointerUp={() => (keysRef.current.right = false)}
                onPointerLeave={() => (keysRef.current.right = false)}
                onPointerCancel={() => (keysRef.current.right = false)}
                className="eb-btn"
              >
                ▶
              </button>
            </div>
          )}
        </div>

        <div className="eb-controls">
          {phase === "playing" && (
            <button className="eb-btn" onClick={() => setPhase("paused")} data-testid="slope-pause">
              <Pause size={14} /> PAUSE
            </button>
          )}
          <button
            className={`eb-toggle ${soundEnabled ? "on" : ""}`}
            onClick={() => setSoundEnabled((s) => !s)}
          >
            {soundEnabled ? <Volume2 size={13} /> : <VolumeX size={13} />} SOUND: {soundEnabled ? "ON" : "OFF"}
          </button>
          <button className="eb-btn" onClick={startGame} data-testid="slope-reset">
            <RotateCcw size={14} /> RESET
          </button>
        </div>
      </div>

      <Leaderboard game="slope" refreshKey={refreshKey} />
    </div>
  );
}
