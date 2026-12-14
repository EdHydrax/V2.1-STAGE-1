import React, { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { ChevronDown, ChevronUp, Crown, Flag, LogOut, RotateCcw, Trophy, Volume2, VolumeX } from "lucide-react";
import {
  STUMBL_COURSES_MAP,
  STUMBL_SKIN_PRESETS,
  StumblCourseId,
  StumblSkinDef,
  getStumblRoundConfig,
} from "@/lib/stumblData";
import {
  StumblBeanHandle,
  buildStumblBean,
  buildStumblCourse,
  createStudioRenderer,
  detectSoftwareGl,
  setupStudioEnv,
} from "@/lib/stumbl3d";
import { useGameActivity } from "@/lib/activeGame";

export interface StumblRunnerInit {
  id: string;
  name: string;
  isBot: boolean;
  skin: StumblSkinDef;
  x: number;
  y: number;
  z: number;
  yaw: number;
}

export interface StumblSnapshotRunner {
  id: string;
  name: string;
  isBot: boolean;
  x: number;
  y: number;
  z: number;
  yaw: number;
  anim: "idle" | "run" | "jump" | "dive" | "bonk";
  finished: boolean;
  finishPlace: number | null;
  finishTimeMs: number | null;
}

export interface StumblRaceSnapshot {
  elapsedMs: number;
  finishedCount: number;
  runners: StumblSnapshotRunner[];
}

export interface StumblOnlineCallbacks {
  myId: string;
  spawn: { x: number; y: number; z: number };
  runners: StumblRunnerInit[];
  snapshotRef: React.MutableRefObject<StumblRaceSnapshot | null>;
  onSendPose: (pose: {
    x: number;
    y: number;
    z: number;
    yaw: number;
    anim: "idle" | "run" | "jump" | "dive" | "bonk";
    checkpoint: number;
    finished: boolean;
  }) => void;
}

export interface StumblPodiumEntry {
  id: string;
  name: string;
  isBot: boolean;
  place: number;
  finishTimeMs: number | null;
  skin: StumblSkinDef;
}

export interface StumblResultInfo {
  courseId: StumblCourseId;
  yourPlace: number;
  won: boolean;
  coins_awarded: number;
  xp_awarded: number;
  podium: StumblPodiumEntry[];
}

// Reusable module-scope math helpers (zero GC inside render loop)
const _camTarget = new THREE.Vector3();
const _camDesired = new THREE.Vector3();

function playStumblSfx(
  ctxRef: React.MutableRefObject<AudioContext | null>,
  muted: boolean,
  kind: "jump" | "dive" | "bonk" | "bounce" | "checkpoint" | "finish" | "beep"
) {
  if (muted) return;
  try {
    if (!ctxRef.current) {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AC) ctxRef.current = new AC();
    }
    const ctx = ctxRef.current;
    if (!ctx) return;
    if (ctx.state === "suspended") ctx.resume().catch(() => {});

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);

    if (kind === "jump") {
      osc.type = "sine";
      osc.frequency.setValueAtTime(280, now);
      osc.frequency.exponentialRampToValueAtTime(580, now + 0.14);
      gain.gain.setValueAtTime(0.11, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
      osc.start(now);
      osc.stop(now + 0.16);
    } else if (kind === "dive") {
      osc.type = "triangle";
      osc.frequency.setValueAtTime(420, now);
      osc.frequency.exponentialRampToValueAtTime(220, now + 0.15);
      gain.gain.setValueAtTime(0.12, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
      osc.start(now);
      osc.stop(now + 0.16);
    } else if (kind === "bonk") {
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(160, now);
      osc.frequency.exponentialRampToValueAtTime(65, now + 0.22);
      gain.gain.setValueAtTime(0.14, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.23);
      osc.start(now);
      osc.stop(now + 0.23);
    } else if (kind === "bounce") {
      osc.type = "sine";
      osc.frequency.setValueAtTime(240, now);
      osc.frequency.exponentialRampToValueAtTime(760, now + 0.2);
      gain.gain.setValueAtTime(0.13, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
      osc.start(now);
      osc.stop(now + 0.22);
    } else if (kind === "checkpoint") {
      osc.type = "triangle";
      osc.frequency.setValueAtTime(523.25, now);
      osc.frequency.setValueAtTime(659.25, now + 0.08);
      gain.gain.setValueAtTime(0.11, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
      osc.start(now);
      osc.stop(now + 0.25);
    } else if (kind === "beep") {
      osc.type = "square";
      osc.frequency.setValueAtTime(440, now);
      gain.gain.setValueAtTime(0.06, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
      osc.start(now);
      osc.stop(now + 0.11);
    } else {
      // finish fanfare
      osc.type = "triangle";
      [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
        osc.frequency.setValueAtTime(f, now + i * 0.09);
      });
      gain.gain.setValueAtTime(0.14, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.52);
      osc.start(now);
      osc.stop(now + 0.54);
    }
  } catch {
    // ignore audio errors
  }
}

interface StumblArenaProps {
  courseId: StumblCourseId;
  playerName: string;
  playerSkin: StumblSkinDef;
  round?: number;
  online?: StumblOnlineCallbacks;
  onlineResult?: StumblResultInfo | null;
  onSoloFinish?: (result: StumblResultInfo) => void;
  onExit: () => void;
  onPlayAgain?: () => void;
  onNextRound?: () => void;
}

export default function StumblArena({
  courseId,
  playerName,
  playerSkin,
  round = 1,
  online,
  onlineResult,
  onSoloFinish,
  onExit,
  onPlayAgain,
  onNextRound,
}: StumblArenaProps) {
  useGameActivity("stumbl-rush", true);

  const course = STUMBL_COURSES_MAP[courseId];
  const roundCfg = getStumblRoundConfig(round);
  const mountRef = useRef<HTMLDivElement | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);

  const [muted, setMuted] = useState(false);
  const mutedRef = useRef(false);
  mutedRef.current = muted;

  const [hudCollapsed, setHudCollapsed] = useState(false);
  const [countdownText, setCountdownText] = useState<string>("3");
  const [progressPct, setProgressPct] = useState(0);
  const [placeEst, setPlaceEst] = useState(1);
  const [totalRunners, setTotalRunners] = useState(8);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [bannerNote, setBannerNote] = useState("");
  const [soloResult, setSoloResult] = useState<StumblResultInfo | null>(null);

  const onlineRef = useRef(online);
  onlineRef.current = online;
  const onSoloFinishRef = useRef(onSoloFinish);
  onSoloFinishRef.current = onSoloFinish;
  const keysRef = useRef<Record<string, boolean>>({});
  const virtualActionRef = useRef<{ jump: boolean; dive: boolean }>({ jump: false, dive: false });

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSw = detectSoftwareGl();
    const renderer = createStudioRenderer(container, isSw);
    const scene = new THREE.Scene();
    const envTex = setupStudioEnv(renderer, scene);
    const camera = new THREE.PerspectiveCamera(
      62,
      (container.clientWidth || 800) / (container.clientHeight || 520),
      0.1,
      450
    );

    const courseHandles = buildStumblCourse(course, scene);

    // Local Player State
    const spawn = onlineRef.current?.spawn || { x: 0, y: 1.8, z: 4 };
    const player = {
      x: spawn.x,
      y: spawn.y,
      z: spawn.z,
      vx: 0,
      vy: 0,
      vz: 0,
      yaw: Math.PI,
      grounded: false,
      onSlippery: false,
      coyote: 0,
      jumpBuf: 0,
      diveCooldown: 0,
      divingUntil: 0,
      bonkUntil: 0,
      squashY: 1,
      checkpointIdx: -1,
      lastCheckpointZ: 999,
      respawnX: spawn.x,
      respawnY: spawn.y + 0.5,
      respawnZ: spawn.z,
      finished: false,
      finishTimeMs: 0,
    };

    const localBean = buildStumblBean(playerSkin);
    localBean.group.position.set(player.x, player.y, player.z);
    scene.add(localBean.group);

    // Projected shadow ring beneath bean for crisp jump depth perception
    const shadowGeo = new THREE.CircleGeometry(0.62, 20);
    shadowGeo.rotateX(-Math.PI / 2);
    const shadowMat = new THREE.MeshBasicMaterial({
      color: 0x040710,
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
    });
    const shadowDisc = new THREE.Mesh(shadowGeo, shadowMat);
    shadowDisc.position.set(player.x, player.y + 0.02, player.z);
    scene.add(shadowDisc);

    // Remote / Bot Runners
    interface ActorVisual {
      id: string;
      name: string;
      isBot: boolean;
      skin: StumblSkinDef;
      bean: StumblBeanHandle;
      x: number;
      y: number;
      z: number;
      tx: number;
      ty: number;
      tz: number;
      yaw: number;
      tyaw: number;
      anim: string;
      finished: boolean;
      finishPlace: number | null;
      finishTimeMs: number | null;
      // Solo bot fields
      botSpeed: number;
      botLane: number;
      botPhase: number;
      botStumbleUntil: number;
    }

    const actors = new Map<string, ActorVisual>();

    if (onlineRef.current) {
      setTotalRunners(onlineRef.current.runners.length);
      for (const r of onlineRef.current.runners) {
        if (r.id === onlineRef.current.myId) continue;
        const bean = buildStumblBean(r.skin);
        bean.group.position.set(r.x, r.y, r.z);
        scene.add(bean.group);
        actors.set(r.id, {
          id: r.id,
          name: r.name,
          isBot: r.isBot,
          skin: r.skin,
          bean,
          x: r.x,
          y: r.y,
          z: r.z,
          tx: r.x,
          ty: r.y,
          tz: r.z,
          yaw: r.yaw,
          tyaw: r.yaw,
          anim: "idle",
          finished: false,
          finishPlace: null,
          finishTimeMs: null,
          botSpeed: 0,
          botLane: 0,
          botPhase: 0,
          botStumbleUntil: 0,
        });
      }
    } else {
      // Solo Practice: create 7 lively CPU Stumbl Bots
      const botNames = ["BeanKing", "WobbleBot", "CrownChaser", "GlitchBean", "TurboJelly", "FrostyBoi", "YeetMaster"];
      setTotalRunners(8);
      for (let i = 0; i < 7; i++) {
        const sk = STUMBL_SKIN_PRESETS[(i + 1) % STUMBL_SKIN_PRESETS.length];
        const bean = buildStumblBean(sk);
        const bx = ((i % 4) - 1.5) * 2.5;
        const bz = 4 + Math.floor((i + 1) / 4) * 2.6;
        bean.group.position.set(bx, 1.5, bz);
        scene.add(bean.group);
        actors.set(`solo_bot_${i}`, {
          id: `solo_bot_${i}`,
          name: botNames[i],
          isBot: true,
          skin: sk,
          bean,
          x: bx,
          y: 1.5,
          z: bz,
          tx: bx,
          ty: 1.5,
          tz: bz,
          yaw: Math.PI,
          tyaw: Math.PI,
          anim: "idle",
          finished: false,
          finishPlace: null,
          finishTimeMs: null,
          botSpeed: (7.1 + (i % 4) * 0.52 + Math.random() * 0.65) * roundCfg.botSpeedMult,
          botLane: ((i % 5) - 2) * 2.0,
          botPhase: Math.random() * Math.PI * 2,
          botStumbleUntil: 0,
        });
      }
    }

    if (!isSw) {
      renderer.compile(scene, camera);
    }

    // Camera orbit angles
    let camYaw = 0; // behind player looking toward -Z
    let camPitch = 0.36;
    let camDist = 9.2;
    let dragging = false;
    let lastMouseX = 0;
    let lastMouseY = 0;

    const onKeyDown = (e: KeyboardEvent) => {
      if (["Space", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(e.code)) {
        e.preventDefault();
      }
      keysRef.current[e.code] = true;
      if (e.code === "Space" && !e.repeat) player.jumpBuf = 0.16;
      if (e.code === "KeyH") setHudCollapsed((c) => !c);
    };
    const onKeyUp = (e: KeyboardEvent) => {
      keysRef.current[e.code] = false;
      if (e.code === "Space" && player.vy > 4.2 && player.divingUntil < (performance.now() - startWall) * 0.001) {
        player.vy *= 0.55;
      }
    };

    const dom = renderer.domElement;
    const onPointerDown = (e: PointerEvent) => {
      if (e.button === 2) {
        virtualActionRef.current.dive = true;
        return;
      }
      dragging = true;
      lastMouseX = e.clientX;
      lastMouseY = e.clientY;
    };
    const onPointerMove = (e: PointerEvent) => {
      if (!dragging) return;
      const dx = e.clientX - lastMouseX;
      const dy = e.clientY - lastMouseY;
      lastMouseX = e.clientX;
      lastMouseY = e.clientY;
      camYaw -= dx * 0.0065;
      camPitch = THREE.MathUtils.clamp(camPitch + dy * 0.005, 0.14, 0.85);
    };
    const onPointerUp = () => {
      dragging = false;
    };
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      camDist = THREE.MathUtils.clamp(camDist + e.deltaY * 0.006, 5.5, 16);
    };
    const onCtxMenu = (e: MouseEvent) => e.preventDefault();

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    dom.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", onPointerUp);
    dom.addEventListener("wheel", onWheel, { passive: false });
    dom.addEventListener("contextmenu", onCtxMenu);

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth || 800;
      const h = container.clientHeight || 520;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener("resize", onResize);

    // Loop timing & race state
    let alive = true;
    let frameId = 0;
    const clock = new THREE.Clock();
    const startWall = performance.now();
    let lastCountdownSec = 4;
    let lastPoseSent = 0;
    let lastUiSync = 0;
    let soloFinishedOrder: string[] = [];
    let soloSettled = false;

    const afterDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync?.(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (!alive) return;
        const st = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (st === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 6);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 6);
    };

    const tick = () => {
      if (!alive) return;
      const dt = Math.min(0.045, clock.getDelta());
      const nowMs = performance.now();
      const elapsedMs = nowMs - startWall;
      const tSec = elapsedMs * 0.001;

      // 3-2-1-GO countdown
      const racing = elapsedMs >= 3000;
      if (!racing) {
        const secLeft = Math.ceil((3000 - elapsedMs) / 1000);
        if (secLeft !== lastCountdownSec) {
          lastCountdownSec = secLeft;
          setCountdownText(String(secLeft));
          playStumblSfx(audioCtxRef, mutedRef.current, "beep");
        }
      } else if (lastCountdownSec !== 0) {
        lastCountdownSec = 0;
        setCountdownText("GO!");
        playStumblSfx(audioCtxRef, mutedRef.current, "checkpoint");
        window.setTimeout(() => {
          if (alive) setCountdownText("");
        }, 700);
      }

      // 1. Animate course moving platforms & sweepers & hex tiles & finish crown
      courseHandles.finishCrown.rotation.y += dt * 1.4;
      courseHandles.finishCrown.position.y = course.finishY + 2.6 + Math.sin(tSec * 2.5) * 0.28;

      const zoneMult = (z: number) => (z > -45 ? 0.9 : z < -100 ? 1.12 : 1.0);

      for (const m of courseHandles.movers) {
        const prevX = m.x;
        const prevY = m.y;
        const prevZ = m.z;
        const effSpeed = m.speed * roundCfg.speedMult * zoneMult(m.baseZ);
        const offset = Math.sin(tSec * effSpeed + m.phase) * m.amp;
        m.x = m.baseX + (m.axis === "x" ? offset : 0);
        m.y = m.baseY + (m.axis === "y" ? offset : 0);
        m.z = m.baseZ + (m.axis === "z" ? offset : 0);
        m.vx = dt > 0 ? (m.x - prevX) / dt : 0;
        m.vy = dt > 0 ? (m.y - prevY) / dt : 0;
        m.vz = dt > 0 ? (m.z - prevZ) / dt : 0;
        m.mesh.position.set(m.x, m.y, m.z);
      }

      for (const s of courseHandles.sweepers) {
        s.angle += s.speed * roundCfg.speedMult * zoneMult(s.z) * dt;
        s.group.rotation.y = s.angle;
      }

      for (const ht of courseHandles.hexTiles) {
        if (ht.state === "shaking") {
          ht.timer -= dt;
          ht.mesh.position.x = ht.x + Math.sin(tSec * 55) * 0.08;
          if (ht.timer <= 0) {
            ht.state = "gone";
            ht.timer = 2.8;
            ht.mesh.visible = false;
          }
        } else if (ht.state === "gone") {
          ht.timer -= dt;
          if (ht.timer <= 0) {
            ht.state = "solid";
            ht.mesh.position.x = ht.x;
            ht.mesh.visible = true;
          }
        }
      }

      // 2. Player Camera Rotation via Q / E
      if (keysRef.current["KeyQ"]) camYaw += 2.2 * dt;
      if (keysRef.current["KeyE"]) camYaw -= 2.2 * dt;

      // 3. Player Input & Sub-stepped Physics
      let animState: "idle" | "run" | "jump" | "dive" | "bonk" = "idle";
      if (racing && !player.finished) {
        const keys = keysRef.current;
        let inX = 0;
        let inZ = 0;
        if (keys["KeyW"] || keys["ArrowUp"]) inZ -= 1;
        if (keys["KeyS"] || keys["ArrowDown"]) inZ += 1;
        if (keys["KeyA"] || keys["ArrowLeft"]) inX -= 1;
        if (keys["KeyD"] || keys["ArrowRight"]) inX += 1;

        const len = Math.hypot(inX, inZ);
        if (len > 0) {
          inX /= len;
          inZ /= len;
        }

        // Rotate movement relative to camera yaw
        const sinY = Math.sin(camYaw);
        const cosY = Math.cos(camYaw);
        const moveX = inX * cosY + inZ * sinY;
        const moveZ = -inX * sinY + inZ * cosY;

        if (virtualActionRef.current.jump) {
          player.jumpBuf = 0.16;
          virtualActionRef.current.jump = false;
        }

        const wantDive = keys["ShiftLeft"] || keys["ShiftRight"] || keys["KeyF"] || virtualActionRef.current.dive;
        virtualActionRef.current.dive = false;
        if (wantDive && tSec > player.diveCooldown && tSec >= player.bonkUntil) {
          player.diveCooldown = tSec + 0.88;
          player.divingUntil = tSec + 0.42;
          const fx = Math.sin(player.yaw);
          const fz = Math.cos(player.yaw);
          player.vx = fx * 15.0;
          player.vz = fz * 15.0;
          player.vy = Math.max(player.vy, 5.6);
          player.grounded = false;
          player.squashY = 1.24;
          playStumblSfx(audioCtxRef, mutedRef.current, "dive");
        }

        const subSteps = Math.max(1, Math.min(4, Math.ceil(dt / (1 / 120))));
        const subDt = dt / subSteps;

        for (let step = 0; step < subSteps; step++) {
          const isBonked = tSec < player.bonkUntil;
          const isDiving = tSec < player.divingUntil;
          const wasGrounded = player.grounded;

          let carriedVx = 0;
          let carriedVy = 0;
          let carriedVz = 0;

          const maxSpeed = 10.6;
          const accel = isBonked
            ? 4
            : isDiving
            ? 3
            : player.grounded
            ? player.onSlippery
              ? 13
              : 42
            : 24;

          if (!isBonked && !isDiving && len > 0) {
            player.vx += (moveX * maxSpeed - player.vx) * Math.min(1, accel * subDt);
            player.vz += (moveZ * maxSpeed - player.vz) * Math.min(1, accel * subDt);
            const targetYaw = Math.atan2(moveX, moveZ);
            let diff = targetYaw - player.yaw;
            while (diff > Math.PI) diff -= Math.PI * 2;
            while (diff < -Math.PI) diff += Math.PI * 2;
            player.yaw += diff * Math.min(1, 16 * subDt);
          } else if (!isDiving && !isBonked) {
            const drag = player.grounded ? (player.onSlippery ? 1.35 : 11.5) : 1.2;
            player.vx -= player.vx * Math.min(1, drag * subDt);
            player.vz -= player.vz * Math.min(1, drag * subDt);
          }

          // Coyote & Jump Buffer
          if (player.grounded) player.coyote = 0.16;
          else player.coyote = Math.max(0, player.coyote - subDt);
          player.jumpBuf = Math.max(0, player.jumpBuf - subDt);

          if (player.jumpBuf > 0 && player.coyote > 0 && !isBonked) {
            player.vy = 11.8;
            player.grounded = false;
            player.coyote = 0;
            player.jumpBuf = 0;
            player.squashY = 1.28;
            playStumblSfx(audioCtxRef, mutedRef.current, "jump");
          }

          // Gravity
          player.vy -= 28 * subDt;

          // Integrate
          const prevY = player.y;
          player.x += player.vx * subDt;
          player.y += player.vy * subDt;
          player.z += player.vz * subDt;

          // Floor / Platform Collisions
          player.grounded = false;
          player.onSlippery = false;
          const rFoot = 0.46;

          const testBoxTop = (
            bx: number,
            by: number,
            bz: number,
            bw: number,
            bh: number,
            bd: number,
            slippery?: boolean,
            bounce?: number,
            mvx = 0,
            mvy = 0,
            mvz = 0
          ) => {
            const halfW = bw * 0.5 + rFoot;
            const halfD = bd * 0.5 + rFoot;
            const topY = by + bh * 0.5;
            const botY = by - bh * 0.5;

            if (Math.abs(player.x - bx) <= halfW && Math.abs(player.z - bz) <= halfD) {
              if (prevY >= topY - 0.55 && player.y <= topY + 0.16 && player.vy <= 1.6 + Math.max(0, mvy)) {
                player.y = topY;
                if (bounce) {
                  player.vy = bounce;
                  player.grounded = false;
                  player.squashY = 1.34;
                  playStumblSfx(audioCtxRef, mutedRef.current, "bounce");
                } else {
                  if (!wasGrounded && player.vy < -6) {
                    player.squashY = 0.74;
                  }
                  player.vy = mvy < 0 ? mvy : 0;
                  player.grounded = true;
                  if (slippery) player.onSlippery = true;
                  carriedVx = mvx;
                  carriedVy = mvy;
                  carriedVz = mvz;
                }
              } else if (player.y >= topY - 0.52 && player.y < topY - 0.05 && (len > 0 || isDiving) && player.vy > -9) {
                // Forgiving ledge mantle / step-up onto rim
                player.y = topY;
                player.vy = 0;
                player.grounded = true;
                if (slippery) player.onSlippery = true;
                carriedVx = mvx;
                carriedVy = mvy;
                carriedVz = mvz;
              } else if (player.y > botY - 1.4 && player.y < topY - 0.35) {
                // Side push out
                const penX = halfW - Math.abs(player.x - bx);
                const penZ = halfD - Math.abs(player.z - bz);
                if (penX < penZ) {
                  player.x += player.x > bx ? penX : -penX;
                  player.vx *= -0.15;
                } else {
                  player.z += player.z > bz ? penZ : -penZ;
                  player.vz *= -0.15;
                }
              }
            }
          };

          for (const p of course.platforms) {
            testBoxTop(p.x, p.y, p.z, p.w, p.h, p.d, p.slippery, p.bounce);
          }
          for (const m of courseHandles.movers) {
            testBoxTop(m.x, m.y, m.z, m.w, m.h, m.d, false, undefined, m.vx, m.vy, m.vz);
          }

          // Hex tiles
          for (const ht of courseHandles.hexTiles) {
            if (ht.state === "gone") continue;
            const dist = Math.hypot(player.x - ht.x, player.z - ht.z);
            const topY = ht.y + 0.23;
            if (dist <= ht.radius + 0.28 && prevY >= topY - 0.5 && player.y <= topY + 0.15 && player.vy <= 1.2) {
              if (!wasGrounded && player.vy < -6) player.squashY = 0.76;
              player.y = topY;
              player.vy = 0;
              player.grounded = true;
              if (ht.state === "solid") {
                ht.state = "shaking";
                ht.timer = roundCfg.hexHoldSec;
              }
            }
          }

          // Carry player on moving platform (X, Y, Z)
          if (carriedVx !== 0 || carriedVy !== 0 || carriedVz !== 0) {
            player.x += carriedVx * subDt;
            player.y += carriedVy * subDt;
            player.z += carriedVz * subDt;
          }

          // Boost Pads
          for (const bp of course.boosts) {
            if (
              Math.abs(player.x - bp.x) <= bp.w * 0.5 &&
              Math.abs(player.z - bp.z) <= bp.d * 0.5 &&
              Math.abs(player.y - bp.y) < 1.35
            ) {
              player.vz = Math.min(player.vz, bp.dirZ * bp.boostSpeed);
            }
          }

          // Bouncy Bumpers
          for (const b of course.bumpers) {
            const dx = player.x - b.x;
            const dz = player.z - b.z;
            const d = Math.hypot(dx, dz);
            const minR = b.radius + 0.52;
            if (d < minR && Math.abs(player.y - b.y) < b.height * 0.8 + 0.65) {
              const nx = d > 0.001 ? dx / d : 0;
              const nz = d > 0.001 ? dz / d : 1;
              const force = b.bounceForce * roundCfg.bumperForceMult;
              player.x = b.x + nx * minR;
              player.z = b.z + nz * minR;
              player.vx = nx * force;
              player.vz = nz * force;
              player.vy = Math.max(player.vy, 7.6);
              player.grounded = false;
              player.squashY = 0.72;
              playStumblSfx(audioCtxRef, mutedRef.current, "bounce");
            }
          }

          // Sweeper Arms
          for (const s of courseHandles.sweepers) {
            if (Math.abs(player.y + 0.7 - s.y) < s.thickness + 0.75) {
              for (let b = 0; b < s.bars; b++) {
                const barAngle = s.angle + (b / s.bars) * Math.PI;
                const ux = Math.cos(barAngle);
                const uz = -Math.sin(barAngle);
                const rx = player.x - s.x;
                const rz = player.z - s.z;
                const proj = THREE.MathUtils.clamp(rx * ux + rz * uz, -s.radius, s.radius);
                const cx = s.x + ux * proj;
                const cz = s.z + uz * proj;
                const dist = Math.hypot(player.x - cx, player.z - cz);
                if (dist < s.thickness * 0.5 + 0.45) {
                  const effSpeed = s.speed * roundCfg.speedMult * zoneMult(s.z);
                  const tx = -uz * Math.sign(effSpeed || 1);
                  const tz = ux * Math.sign(effSpeed || 1);
                  const knock = 13.5 * roundCfg.bumperForceMult;
                  player.vx = tx * knock + (player.x - cx) * 4;
                  player.vz = tz * knock + (player.z - cz) * 4;
                  player.vy = 7.2;
                  player.grounded = false;
                  player.bonkUntil = tSec + 0.46;
                  player.squashY = 0.7;
                  playStumblSfx(audioCtxRef, mutedRef.current, "bonk");
                }
              }
            }
          }

          // Bean-to-bean radial capsule bumps (bots & remote players)
          for (const av of actors.values()) {
            if (av.finished) continue;
            if (Math.abs(player.y - av.y) > 1.35) continue;
            const dx = player.x - av.x;
            const dz = player.z - av.z;
            const dist = Math.hypot(dx, dz);
            const minSep = 0.92;
            if (dist > 0.001 && dist < minSep) {
              const nx = dx / dist;
              const nz = dz / dist;
              const overlap = minSep - dist;
              player.x += nx * overlap * 0.65;
              player.z += nz * overlap * 0.65;
              const push = isDiving ? 8.5 : 4.2;
              player.vx += nx * push;
              player.vz += nz * push;
              if (!onlineRef.current) {
                av.tx -= nx * overlap * 0.5;
                av.tz -= nz * overlap * 0.5;
                if (isDiving) av.botStumbleUntil = Math.max(av.botStumbleUntil, tSec + 0.45);
              }
            }
          }
        }

        // Checkpoints: must physically run through the gate barrier zone ABOVE the platform deck (never below map)
        course.checkpoints.forEach((cp, idx) => {
          const cx = cp.x ?? 0;
          const gateHalfW = (cp.w ?? 10) * 0.48;
          const inLane = Math.abs(player.x - cx) <= gateHalfW;

          // Compute exact platform deck height at this checkpoint gate
          let deckTopY = cp.y - 1.0;
          for (const plat of course.platforms) {
            if (
              Math.abs(cx - plat.x) <= plat.w * 0.5 + 0.5 &&
              Math.abs(cp.z - plat.z) <= plat.d * 0.5 + 0.5
            ) {
              deckTopY = Math.max(deckTopY, plat.y + plat.h * 0.5);
            }
          }
          const minGateY = deckTopY - 0.15;
          const maxGateY = Math.max(deckTopY + 4.4, cp.y + 3.8);
          const inVerticalGate = player.y >= minGateY && player.y <= maxGateY;
          const passedThroughBarrier = player.z <= cp.z + 0.35 && player.z >= cp.z - 2.0;

          if (
            cp.z < player.lastCheckpointZ - 0.5 &&
            passedThroughBarrier &&
            inLane &&
            inVerticalGate
          ) {
            player.checkpointIdx = Math.max(player.checkpointIdx, idx);
            player.lastCheckpointZ = cp.z;
            player.respawnX = cx;
            player.respawnY = Math.max(deckTopY, cp.y - 0.5) + 0.65;
            player.respawnZ = cp.z + 1.2;
            const ring = courseHandles.checkpointRings[idx];
            if (ring) {
              (ring.material as THREE.MeshStandardMaterial).color.set("#b6ff00");
              (ring.material as THREE.MeshStandardMaterial).emissive.set("#b6ff00");
              const barrier = ring.userData.barrierMesh as THREE.Mesh | undefined;
              if (barrier) {
                const bMat = barrier.material as THREE.MeshBasicMaterial;
                bMat.color.set("#b6ff00");
                bMat.opacity = 0.08;
              }
            }
            setBannerNote("CHECKPOINT REACHED!");
            window.setTimeout(() => alive && setBannerNote(""), 1400);
            playStumblSfx(audioCtxRef, mutedRef.current, "checkpoint");
          }
        });

        // Fall Void Respawn
        if (player.y < course.fallVoidY) {
          player.x = player.respawnX;
          player.y = player.respawnY;
          player.z = player.respawnZ;
          player.vx = 0;
          player.vy = 0;
          player.vz = 0;
          player.squashY = 1.22;
          playStumblSfx(audioCtxRef, mutedRef.current, "bonk");
        }

        // Finish Crown Trigger
        if (player.z <= course.finishZ + 1.5 && player.y >= course.finishY - 1.5) {
          player.finished = true;
          player.finishTimeMs = elapsedMs;
          playStumblSfx(audioCtxRef, mutedRef.current, "finish");
          setBannerNote("FINISHED!!");
          if (!onlineRef.current && !soloSettled) {
            soloFinishedOrder.push("local");
            const place = soloFinishedOrder.length;
            const baseCoins = place === 1 ? 100 : place === 2 ? 60 : place === 3 ? 40 : 20;
            const baseXp = place === 1 ? 90 : 50;
            const coins = Math.round(baseCoins * roundCfg.rewardMult);
            const xp = Math.round(baseXp * roundCfg.rewardMult);
            soloSettled = true;
            const allList: StumblPodiumEntry[] = [
              { id: "local", name: playerName, isBot: false, place, finishTimeMs: elapsedMs, skin: playerSkin },
              ...[...actors.values()]
                .sort((a, b) => a.z - b.z)
                .map((a, idx) => ({
                  id: a.id,
                  name: a.name,
                  isBot: true,
                  place: a.finishPlace ?? (idx + 2),
                  finishTimeMs: a.finishTimeMs,
                  skin: a.skin,
                })),
            ].sort((a, b) => a.place - b.place);
            const res: StumblResultInfo = {
              courseId,
              yourPlace: place,
              won: place === 1,
              coins_awarded: coins,
              xp_awarded: xp,
              podium: allList,
            };
            setSoloResult(res);
            onSoloFinishRef.current?.(res);
          }
        }

        const speedHoriz = Math.hypot(player.vx, player.vz);
        if (tSec < player.bonkUntil) animState = "bonk";
        else if (tSec < player.divingUntil) animState = "dive";
        else if (!player.grounded) animState = "jump";
        else if (speedHoriz > 1.2) animState = "run";
        else animState = "idle";
      }

      // 4. Animate Local Bean + Squash & Stretch + Projected Ground Shadow
      player.squashY = THREE.MathUtils.damp(player.squashY, 1, 14, dt);
      const squashXZ = 1 / Math.sqrt(Math.max(0.5, player.squashY));
      localBean.bodyPivot.scale.set(squashXZ, player.squashY, squashXZ);

      localBean.group.position.set(player.x, player.y, player.z);
      localBean.group.rotation.y = player.yaw;
      if (localBean.propeller) localBean.propeller.rotation.y += dt * 14;
      if (animState === "dive") {
        localBean.bodyPivot.rotation.x = 1.15;
        localBean.leftArm.rotation.x = -2.2;
        localBean.rightArm.rotation.x = -2.2;
      } else if (animState === "bonk") {
        localBean.bodyPivot.rotation.x = Math.sin(tSec * 22) * 0.7;
        localBean.bodyPivot.rotation.z = Math.cos(tSec * 20) * 0.6;
      } else if (animState === "run") {
        localBean.bodyPivot.rotation.x = 0.14;
        localBean.bodyPivot.rotation.z = Math.sin(tSec * 14) * 0.08;
        localBean.leftLeg.rotation.x = Math.sin(tSec * 15) * 0.8;
        localBean.rightLeg.rotation.x = -Math.sin(tSec * 15) * 0.8;
        localBean.leftArm.rotation.x = -Math.sin(tSec * 15) * 0.75;
        localBean.rightArm.rotation.x = Math.sin(tSec * 15) * 0.75;
      } else if (animState === "jump") {
        localBean.bodyPivot.rotation.x = 0;
        localBean.bodyPivot.rotation.z = 0;
        localBean.leftArm.rotation.x = -2.1;
        localBean.rightArm.rotation.x = -2.1;
        localBean.leftLeg.rotation.x = 0.3;
        localBean.rightLeg.rotation.x = -0.3;
      } else {
        localBean.bodyPivot.rotation.x = 0;
        localBean.bodyPivot.rotation.z = 0;
        localBean.leftLeg.rotation.x = 0;
        localBean.rightLeg.rotation.x = 0;
        localBean.leftArm.rotation.x = Math.sin(tSec * 3) * 0.08;
        localBean.rightArm.rotation.x = -Math.sin(tSec * 3) * 0.08;
      }

      // Ray-free shadow projection onto highest platform/mover/hex below player
      let shadowY = -999;
      for (const p of course.platforms) {
        if (Math.abs(player.x - p.x) <= p.w * 0.5 + 0.3 && Math.abs(player.z - p.z) <= p.d * 0.5 + 0.3) {
          const topY = p.y + p.h * 0.5;
          if (topY <= player.y + 0.12 && topY > shadowY) shadowY = topY;
        }
      }
      for (const m of courseHandles.movers) {
        if (Math.abs(player.x - m.x) <= m.w * 0.5 + 0.3 && Math.abs(player.z - m.z) <= m.d * 0.5 + 0.3) {
          const topY = m.y + m.h * 0.5;
          if (topY <= player.y + 0.12 && topY > shadowY) shadowY = topY;
        }
      }
      for (const ht of courseHandles.hexTiles) {
        if (ht.state === "gone") continue;
        if (Math.hypot(player.x - ht.x, player.z - ht.z) <= ht.radius + 0.25) {
          const topY = ht.y + 0.23;
          if (topY <= player.y + 0.12 && topY > shadowY) shadowY = topY;
        }
      }
      if (shadowY > -500) {
        const heightAbove = Math.max(0, player.y - shadowY);
        const sScale = Math.max(0.35, 1 - heightAbove * 0.09);
        shadowDisc.visible = true;
        shadowDisc.position.set(player.x, shadowY + 0.03, player.z);
        shadowDisc.scale.set(sScale, 1, sScale);
        shadowMat.opacity = Math.max(0.1, 0.44 - heightAbove * 0.045);
      } else {
        shadowDisc.visible = false;
      }

      // 5. Update Remote Players / Solo Bots
      if (onlineRef.current) {
        const snap = onlineRef.current.snapshotRef.current;
        if (snap) {
          for (const sr of snap.runners) {
            if (sr.id === onlineRef.current.myId) continue;
            const av = actors.get(sr.id);
            if (!av) continue;
            av.tx = sr.x;
            av.ty = sr.y;
            av.tz = sr.z;
            av.tyaw = sr.yaw;
            av.anim = sr.anim;
            av.finished = sr.finished;
            av.finishPlace = sr.finishPlace;
            av.finishTimeMs = sr.finishTimeMs;
          }
        }
        // Broadcast local pose at 20Hz
        if (nowMs - lastPoseSent >= 50) {
          lastPoseSent = nowMs;
          onlineRef.current.onSendPose({
            x: player.x,
            y: player.y,
            z: player.z,
            yaw: player.yaw,
            anim: animState,
            checkpoint: player.checkpointIdx + 1,
            finished: player.finished,
          });
        }
      } else if (racing) {
        // Solo bot movement simulation
        for (const av of actors.values()) {
          if (av.finished) continue;
          if (tSec < av.botStumbleUntil) {
            av.anim = "bonk";
            av.tz += 2.0 * dt;
          } else {
            if (Math.random() < roundCfg.botStumbleChance && av.tz < -12 && av.tz > course.finishZ + 12) {
              av.botStumbleUntil = tSec + 0.7;
            }
            const tgtX = av.botLane + Math.sin(tSec * 1.4 + av.botPhase) * 2.2;
            const dx = tgtX - av.tx;
            av.tx += THREE.MathUtils.clamp(dx, -4.5 * dt, 4.5 * dt);
            av.tz -= av.botSpeed * dt;
            av.tyaw = Math.PI + Math.atan2(dx, av.botSpeed) * 0.25;
            const jw = Math.sin(tSec * 2.8 + av.botPhase);
            av.ty = (jw > 0.7 ? 1.8 + (jw - 0.7) * 4.5 : 1.0) + (av.tz < -125 ? 1.5 : 0);
            av.anim = av.ty > 1.3 ? "jump" : "run";
            if (av.tz <= course.finishZ) {
              av.tz = course.finishZ;
              av.finished = true;
              av.finishTimeMs = elapsedMs;
              soloFinishedOrder.push(av.id);
              av.finishPlace = soloFinishedOrder.length;
            }
          }
        }
      }

      for (const av of actors.values()) {
        av.x = THREE.MathUtils.damp(av.x, av.tx, 14, dt);
        av.y = THREE.MathUtils.damp(av.y, av.ty, 14, dt);
        av.z = THREE.MathUtils.damp(av.z, av.tz, 14, dt);
        av.yaw = THREE.MathUtils.damp(av.yaw, av.tyaw, 12, dt);
        av.bean.group.position.set(av.x, av.y, av.z);
        av.bean.group.rotation.y = av.yaw;
        if (av.bean.propeller) av.bean.propeller.rotation.y += dt * 14;
        if (av.anim === "run") {
          av.bean.leftLeg.rotation.x = Math.sin(tSec * 15) * 0.75;
          av.bean.rightLeg.rotation.x = -Math.sin(tSec * 15) * 0.75;
          av.bean.leftArm.rotation.x = -Math.sin(tSec * 15) * 0.7;
          av.bean.rightArm.rotation.x = Math.sin(tSec * 15) * 0.7;
        }
      }

      // 6. Smooth exponentially damped 3rd-person camera
      _camTarget.set(player.x, player.y + 1.5, player.z);
      const horizDist = Math.cos(camPitch) * camDist;
      const vertDist = Math.sin(camPitch) * camDist;
      _camDesired.set(
        player.x + Math.sin(camYaw) * horizDist,
        player.y + 1.6 + vertDist,
        player.z + Math.cos(camYaw) * horizDist
      );
      camera.position.x = THREE.MathUtils.damp(camera.position.x, _camDesired.x, 12, dt);
      camera.position.y = THREE.MathUtils.damp(camera.position.y, _camDesired.y, 10, dt);
      camera.position.z = THREE.MathUtils.damp(camera.position.z, _camDesired.z, 12, dt);
      camera.lookAt(_camTarget);

      // 7. Throttled HUD updates
      if (nowMs - lastUiSync > 120) {
        lastUiSync = nowMs;
        const pct = THREE.MathUtils.clamp(((4 - player.z) / (4 - course.finishZ)) * 100, 0, 100);
        setProgressPct(Math.round(pct));
        setElapsedSec(Math.max(0, Math.floor((elapsedMs - 3000) / 1000)));
        let ahead = 0;
        for (const av of actors.values()) {
          if (av.z < player.z) ahead += 1;
        }
        setPlaceEst(ahead + 1);
      }

      renderer.render(scene, camera);
      if (isSw) afterDraw(tick);
      else frameId = requestAnimationFrame(tick);
    };

    tick();

    return () => {
      alive = false;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      dom.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
      dom.removeEventListener("wheel", onWheel);
      dom.removeEventListener("contextmenu", onCtxMenu);
      window.removeEventListener("resize", onResize);
      localBean.dispose();
      shadowGeo.dispose();
      shadowMat.dispose();
      for (const av of actors.values()) av.bean.dispose();
      courseHandles.dispose();
      envTex.dispose();
      renderer.dispose();
      container.innerHTML = "";
    };
  }, [courseId, course, playerName, playerSkin, round]);

  const activeResult = onlineResult || soloResult;

  return (
    <div
      className="relative w-full border-2 border-[var(--eb-cyan)] bg-[#090d16] overflow-hidden select-none"
      style={{ height: 540 }}
      data-testid="stumbl-arena"
    >
      {/* Isolated WebGL mount */}
      <div ref={mountRef} className="w-full h-full" />

      {/* Top-Left Minimal Race Badge */}
      <div className="absolute top-3 left-3 flex flex-wrap items-center gap-2 pointer-events-none">
        <div className="px-2.5 py-1 bg-[#090d16]/90 border border-[var(--eb-lime)] text-xs font-mono text-white flex items-center gap-2">
          <Crown size={13} className="text-[#facc15]" />
          <b>{course.name.toUpperCase()}</b>
          <span
            className="px-1.5 py-0.5 text-[10px] font-bold border"
            style={{ borderColor: roundCfg.color, color: roundCfg.color }}
          >
            RD {round} · {roundCfg.tier}
          </span>
          <span className="text-[var(--eb-cyan)]">#{placeEst}/{totalRunners}</span>
          <span className="text-[var(--eb-lime)]">{progressPct}%</span>
          <span className="text-slate-300">{elapsedSec}s</span>
        </div>
      </div>

      {/* Top-Right Sound & Exit */}
      <div className="absolute top-3 right-3 flex items-center gap-1.5">
        <button
          className="px-2 py-1 bg-[#090d16]/90 border border-[var(--eb-line)] text-white text-xs font-mono cursor-pointer hover:border-[var(--eb-cyan)]"
          onClick={() => setMuted((m) => !m)}
          title={muted ? "Unmute SFX" : "Mute SFX"}
        >
          {muted ? <VolumeX size={14} /> : <Volume2 size={14} />}
        </button>
        <button
          className="px-2.5 py-1 bg-[#090d16]/90 border border-red-500/70 text-red-300 text-xs font-mono flex items-center gap-1 cursor-pointer hover:bg-red-500/20"
          onClick={onExit}
          data-testid="stumbl-exit-btn"
        >
          <LogOut size={13} /> EXIT
        </button>
      </div>

      {/* Center Countdown / Checkpoint Banner */}
      {(countdownText || bannerNote) && !activeResult && (
        <div className="absolute inset-x-0 top-16 flex justify-center pointer-events-none">
          <div
            className="px-5 py-2 bg-[#090d16]/92 border-2 text-2xl font-black tracking-wider text-white"
            style={{ borderColor: countdownText === "GO!" ? "#b6ff00" : "#facc15" }}
          >
            {countdownText || bannerNote}
          </div>
        </div>
      )}

      {/* Collapsible Bottom Control Dock (Zero Viewport Occlusion) */}
      {!activeResult && (
        <div
          className="absolute bottom-3 left-1/2 -translate-x-1/2 flex flex-col items-center gap-1"
          style={{ maxWidth: "min(760px, 95vw)" }}
        >
          <button
            className="px-2.5 py-0.5 bg-[#090d16]/90 border border-[var(--eb-line)] text-[10px] font-mono text-slate-300 flex items-center gap-1 cursor-pointer"
            onClick={() => setHudCollapsed((c) => !c)}
          >
            {hudCollapsed ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
            {hudCollapsed ? "SHOW CONTROLS (H)" : "HIDE HUD (H)"}
          </button>

          {!hudCollapsed && (
            <div className="px-3 py-2 bg-[#090d16]/92 border border-[var(--eb-line)] flex flex-wrap items-center justify-center gap-3 text-[11px] font-mono text-slate-200">
              <span><b>WASD / ARROWS</b> Run</span>
              <span><b>SPACE</b> Jump</span>
              <span><b>SHIFT / F / R-CLICK</b> Dive</span>
              <span><b>DRAG / Q·E</b> Camera</span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onPointerDown={() => {
                    virtualActionRef.current.jump = true;
                  }}
                  className="px-2.5 py-1 bg-[var(--eb-lime)] text-black font-bold cursor-pointer"
                >
                  JUMP
                </button>
                <button
                  type="button"
                  onPointerDown={() => {
                    virtualActionRef.current.dive = true;
                  }}
                  className="px-2.5 py-1 bg-[#ff2fb9] text-black font-bold cursor-pointer"
                >
                  DIVE
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Podium / Finish Results Overlay */}
      {activeResult && (
        <div
          className="absolute inset-0 bg-[#090d16]/92 flex items-center justify-center p-4"
          data-testid="stumbl-result-overlay"
        >
          <div className="w-full max-w-md border-2 border-[#facc15] bg-[#111827] p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div className="text-lg font-black text-[#facc15] flex items-center gap-2">
                <Trophy size={20} />
                {activeResult.won ? "CROWN VICTORY! #1" : `FINISHED #${activeResult.yourPlace}!`}
              </div>
              <span className="text-xs font-mono text-[var(--eb-cyan)]">
                {STUMBL_COURSES_MAP[activeResult.courseId]?.name}
              </span>
            </div>

            <div className="flex items-center gap-3 text-xs font-mono">
              <span className="px-2.5 py-1 border border-[#facc15] text-[#facc15] font-bold">
                +{activeResult.coins_awarded} COINS
              </span>
              <span className="px-2.5 py-1 border border-[var(--eb-cyan)] text-[var(--eb-cyan)] font-bold">
                +{activeResult.xp_awarded} XP
              </span>
            </div>

            <div className="space-y-1 max-h-48 overflow-y-auto pr-1">
              {activeResult.podium.slice(0, 8).map((p) => (
                <div
                  key={p.id}
                  className={`flex items-center justify-between px-2.5 py-1 text-xs font-mono border ${
                    !p.isBot && p.name === playerName
                      ? "border-[var(--eb-lime)] bg-[var(--eb-lime)]/15 text-white font-bold"
                      : "border-[var(--eb-line)] bg-[#090d16] text-slate-300"
                  }`}
                >
                  <span className="flex items-center gap-2">
                    <span className="text-[#facc15] w-5">#{p.place}</span>
                    <span
                      className="w-3 h-3 rounded-full inline-block"
                      style={{ background: p.skin?.bodyColor || "#ff2fb9" }}
                    />
                    <span>{p.name}</span>
                  </span>
                  <span className="text-[11px] opacity-80">
                    {p.finishTimeMs ? `${(p.finishTimeMs / 1000).toFixed(1)}s` : "DNF"}
                  </span>
                </div>
              ))}
            </div>

            <div className="flex flex-wrap gap-2 pt-1">
              {onNextRound && (
                <button
                  className="eb-btn eb-btn-primary flex-1 justify-center font-bold"
                  onClick={onNextRound}
                  data-testid="stumbl-next-round"
                >
                  <Crown size={14} /> NEXT ROUND (RD {round + 1} · HARDER)
                </button>
              )}
              {onPlayAgain && (
                <button className="eb-btn flex-1 justify-center" onClick={onPlayAgain}>
                  <RotateCcw size={14} /> RACE AGAIN
                </button>
              )}
              <button className="eb-toggle flex-1 justify-center" onClick={onExit}>
                <Flag size={14} /> BACK TO LOBBY
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
