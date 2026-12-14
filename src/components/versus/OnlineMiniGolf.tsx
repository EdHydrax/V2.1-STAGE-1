import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Flag, RotateCcw, Sparkles, Timer, Trophy } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { useVersus } from "@/hooks/useVersus";
import Lobby from "@/components/versus/Lobby";
import { useGameActivity } from "@/lib/activeGame";
import {
  buildHole,
  drawGolfCourseScene25D,
  getGolfCourseTheme,
  GOLF_H,
  GOLF_HOLE_R,
  GOLF_MAX_SPEED,
  GOLF_R,
  GOLF_W,
  GOLF_WALL_PAD,
  pointToSegmentDist,
  resolveRectCollision,
  type GolfHoleDef,
} from "@/lib/golfCourse";

const MATCH_HOLES = 9;

interface OppState {
  holeIdx: number;
  bx: number;
  by: number;
  vx: number;
  vy: number;
  strokes: number;
  totalStrokes: number;
  done: boolean;
  elapsedMs: number;
  skin: { value: string; pattern: string; alt?: string };
}

export default function OnlineMiniGolf({ onLogin }: { onLogin: () => void }) {
  const { user, items, refreshUser } = useAuth();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const rafRef = useRef(0);
  const cpuShotTimerRef = useRef<number | null>(null);

  const meIdRef = useRef<string | null>(null);
  const oppIdRef = useRef<string | null>(null);
  const isCpuRef = useRef(false);

  const [selectedBallId, setSelectedBallId] = useState(() => user?.equipped?.golf_ball || "golf_ball_default");
  const ownedBalls = useMemo(() => {
    const ownedSet = new Set(user?.inventory || []);
    const list = (items || []).filter(
      (i: any) => i.slot === "golf_ball" && (i.price === 0 || ownedSet.has(i.id))
    );
    if (list.length > 0) return list;
    return [
      { id: "golf_ball_default", name: "Tour Dimple White", value: "#f8fafc", pattern: "solid", alt: "#0f172a" },
      { id: "house_neon", name: "Neon Lime", value: "#b6ff00", pattern: "solid", alt: "#14532d" },
      { id: "house_cyan", name: "Cyber Cyan", value: "#00e5ff", pattern: "chrome", alt: "#0284c7" },
    ];
  }, [items, user]);

  useEffect(() => {
    if (user?.equipped?.golf_ball) setSelectedBallId(user.equipped.golf_ball);
  }, [user?.equipped?.golf_ball]);

  const activeBall = useMemo(
    () => ownedBalls.find((b: any) => b.id === selectedBallId) || ownedBalls[0],
    [ownedBalls, selectedBallId]
  );

  const [myHole, setMyHole] = useState(1);
  const [myHoleName, setMyHoleName] = useState("Welcome Green");
  const [myHolePar, setMyHolePar] = useState(2);
  const [myStrokes, setMyStrokes] = useState(0);
  const [myTotalStrokes, setMyTotalStrokes] = useState(0);
  const [myDone, setMyDone] = useState(false);

  const [oppHole, setOppHole] = useState(1);
  const [oppTotalStrokes, setOppTotalStrokes] = useState(0);
  const [oppDone, setOppDone] = useState(false);

  const [elapsedSec, setElapsedSec] = useState(0);
  const [callout, setCallout] = useState("");

  const stateRef = useRef({
    playing: false,
    startTime: 0,
    holeIdx: 0,
    course: buildHole(0) as GolfHoleDef,
    bx: 80,
    by: GOLF_H / 2,
    lastX: 80,
    lastY: GOLF_H / 2,
    vx: 0,
    vy: 0,
    drag: null as { x: number; y: number } | null,
    sunk: false,
    holeStrokes: 0,
    totalStrokes: 0,
    done: false,
    elapsedMs: 0,
    t: 0,
    lastSyncSent: 0,
    settled: false,
    particles: [] as Array<{ x: number; y: number; vx: number; vy: number; r: number; life: number; color: string }>,
    opp: {
      holeIdx: 0,
      bx: 80,
      by: GOLF_H / 2,
      vx: 0,
      vy: 0,
      strokes: 0,
      totalStrokes: 0,
      done: false,
      elapsedMs: 0,
      skin: { value: "#ff2fb9", pattern: "chrome", alt: "#ffffff" },
    } as OppState,
  });

  const ballRef = useRef(activeBall);
  ballRef.current = activeBall;

  const sendRef = useRef<(msg: unknown) => void>(() => {});

  const checkMatchDecide = useCallback(() => {
    const s = stateRef.current;
    if (!s.playing || s.settled || !s.done || !s.opp.done) return;
    s.settled = true;

    const myS = s.totalStrokes;
    const opS = s.opp.totalStrokes;
    const myMs = s.elapsedMs;
    const opMs = s.opp.elapsedMs;

    const iWon = myS < opS || (myS === opS && myMs <= opMs);
    const reason =
      myS === opS
        ? `Tied ${myS} strokes — ${iWon ? "you finished faster" : "opponent finished faster"} (${(myMs / 1000).toFixed(1)}s vs ${(opMs / 1000).toFixed(1)}s)!`
        : iWon
        ? `Won ${myS} to ${opS} strokes across ${MATCH_HOLES} holes!`
        : `Lost ${myS} to ${opS} strokes across ${MATCH_HOLES} holes.`;

    if (iWon) {
      sendRef.current({ type: "game_win", reason });
    } else if (isCpuRef.current) {
      sendRef.current({ type: "forfeit" });
    }
  }, []);

  const loadHole = useCallback((idx: number) => {
    const course = buildHole(idx);
    const s = stateRef.current;
    s.holeIdx = idx;
    s.course = course;
    s.bx = course.tee.x;
    s.by = course.tee.y;
    s.lastX = course.tee.x;
    s.lastY = course.tee.y;
    s.vx = 0;
    s.vy = 0;
    s.drag = null;
    s.sunk = false;
    s.holeStrokes = 0;
    setMyHole(idx + 1);
    setMyHoleName(course.name);
    setMyHolePar(course.par);
    setMyStrokes(0);
    setCallout("");
  }, []);

  const onMessage = useCallback(
    (msg: Record<string, unknown>) => {
      if (msg.type === "matched") {
        const you = msg.you as { id?: string } | undefined;
        const opp = msg.opponent as { id?: string; cpu?: boolean } | undefined;
        meIdRef.current = you?.id || null;
        oppIdRef.current = opp?.id || null;
        isCpuRef.current = Boolean(opp?.cpu);
      }

      if (msg.type === "start") {
        const s = stateRef.current;
        const first = buildHole(0);
        s.playing = true;
        s.settled = false;
        s.startTime = performance.now();
        s.totalStrokes = 0;
        s.done = false;
        s.elapsedMs = 0;
        s.t = 0;
        s.particles = [];
        s.opp = {
          holeIdx: 0,
          bx: first.tee.x,
          by: first.tee.y,
          vx: 0,
          vy: 0,
          strokes: 0,
          totalStrokes: 0,
          done: false,
          elapsedMs: 0,
          skin: { value: "#ff2fb9", pattern: "chrome", alt: "#ffffff" },
        };
        setMyTotalStrokes(0);
        setMyDone(false);
        setOppHole(1);
        setOppTotalStrokes(0);
        setOppDone(false);
        setElapsedSec(0);
        loadHole(0);

        sendRef.current({
          type: "golf_sync",
          holeIdx: 0,
          bx: first.tee.x,
          by: first.tee.y,
          totalStrokes: 0,
          done: false,
          elapsedMs: 0,
          skin: ballRef.current,
        });
      }

      if (msg.type === "golf_sync") {
        const s = stateRef.current;
        const opp = s.opp;
        opp.holeIdx = Number(msg.holeIdx ?? opp.holeIdx);
        opp.bx = Number(msg.bx ?? opp.bx);
        opp.by = Number(msg.by ?? opp.by);
        opp.totalStrokes = Number(msg.totalStrokes ?? opp.totalStrokes);
        opp.done = Boolean(msg.done);
        opp.elapsedMs = Number(msg.elapsedMs ?? opp.elapsedMs);
        if (msg.skin && typeof msg.skin === "object") {
          const sk = msg.skin as { value?: string; pattern?: string; alt?: string };
          opp.skin = {
            value: sk.value || "#ff2fb9",
            pattern: sk.pattern || "solid",
            alt: sk.alt || "#ffffff",
          };
        }
        setOppHole(Math.min(MATCH_HOLES, opp.holeIdx + 1));
        setOppTotalStrokes(opp.totalStrokes);
        setOppDone(opp.done);
        if (opp.done) checkMatchDecide();
      }

      if (msg.type === "result") {
        stateRef.current.playing = false;
        refreshUser().catch(() => {});
      }
    },
    [checkMatchDecide, loadHole, refreshUser]
  );

  const { phase, info, connect, reset, send } = useVersus("golf", onMessage);
  useEffect(() => { sendRef.current = send; }, [send]);
  useGameActivity("versus-golf", phase === "matched" || phase === "playing");

  // CPU simulation loop when playing vs CPU
  useEffect(() => {
    if (phase !== "playing" || !isCpuRef.current) return;
    if (cpuShotTimerRef.current !== null) window.clearInterval(cpuShotTimerRef.current);

    cpuShotTimerRef.current = window.setInterval(() => {
      const s = stateRef.current;
      if (!s.playing || s.opp.done) return;
      const opp = s.opp;
      const hDef = buildHole(opp.holeIdx);
      const dist = Math.hypot(hDef.hole.x - opp.bx, hDef.hole.y - opp.by);
      opp.strokes += 1;
      opp.totalStrokes += 1;

      if (dist < 145 || opp.strokes >= hDef.par + 1) {
        // CPU sinks the putt!
        opp.bx = hDef.hole.x;
        opp.by = hDef.hole.y;
        if (opp.holeIdx + 1 >= MATCH_HOLES) {
          opp.done = true;
          opp.elapsedMs = Math.round(performance.now() - s.startTime);
          setOppDone(true);
          setOppTotalStrokes(opp.totalStrokes);
          checkMatchDecide();
        } else {
          opp.holeIdx += 1;
          opp.strokes = 0;
          const next = buildHole(opp.holeIdx);
          opp.bx = next.tee.x;
          opp.by = next.tee.y;
          setOppHole(opp.holeIdx + 1);
          setOppTotalStrokes(opp.totalStrokes);
        }
      } else {
        // Move CPU toward hole with natural scatter
        const ang = Math.atan2(hDef.hole.y - opp.by, hDef.hole.x - opp.bx) + (Math.random() - 0.5) * 0.45;
        const step = Math.min(dist * 0.62, 175);
        opp.bx = Math.max(24, Math.min(GOLF_W - 24, opp.bx + Math.cos(ang) * step));
        opp.by = Math.max(24, Math.min(GOLF_H - 24, opp.by + Math.sin(ang) * step));
        setOppTotalStrokes(opp.totalStrokes);
      }
    }, 2100);

    return () => {
      if (cpuShotTimerRef.current !== null) window.clearInterval(cpuShotTimerRef.current);
    };
  }, [phase, checkMatchDecide]);

  // Main physics + canvas render RAF loop
  const stageActive = phase === "playing" || phase === "over";
  useEffect(() => {
    if (!stageActive) return;
    let lastTs = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(0.035, (now - lastTs) / 1000);
      lastTs = now;
      const s = stateRef.current;
      const ctx = canvasRef.current?.getContext("2d");

      if (s && ctx) {
        s.t += dt;
        if (s.playing && !s.done) {
          setElapsedSec(Math.floor((now - s.startTime) / 1000));
        }

        const c = s.course;
        if (s.playing && !s.sunk && !s.done) {
          c.sliders.forEach((sl) => {
            const span = (sl.axis === "y" ? sl.max - sl.min : sl.max - sl.min) || 1;
            const norm = 0.5 + 0.5 * Math.sin(s.t * sl.speed + (sl.phase || 0));
            if (sl.axis === "y") sl.y = sl.min + norm * span;
            else sl.x = sl.min + norm * span;
          });

          c.bumpers.forEach((bm) => {
            if (bm.axis === "y" && bm.vy !== undefined && bm.max !== undefined && bm.min !== undefined) {
              bm.y += bm.vy * dt * 60;
              if (bm.y > bm.max) { bm.y = bm.max; bm.vy = -Math.abs(bm.vy); }
              if (bm.y < bm.min) { bm.y = bm.min; bm.vy = Math.abs(bm.vy); }
            } else if (bm.axis === "x" && bm.vx !== undefined && bm.max !== undefined && bm.min !== undefined) {
              bm.x += bm.vx * dt * 60;
              if (bm.x > bm.max) { bm.x = bm.max; bm.vx = -Math.abs(bm.vx); }
              if (bm.x < bm.min) { bm.x = bm.min; bm.vx = Math.abs(bm.vx); }
            }
          });

          const sub = 2;
          for (let stepIdx = 0; stepIdx < sub; stepIdx++) {
            const spd = Math.hypot(s.vx, s.vy);
            if (spd > 0.04) {
              s.bx += s.vx * (dt * 60 / sub);
              s.by += s.vy * (dt * 60 / sub);

              if (s.bx < GOLF_R + GOLF_WALL_PAD) { s.bx = GOLF_R + GOLF_WALL_PAD; s.vx = Math.abs(s.vx) * 0.84; }
              if (s.bx > GOLF_W - GOLF_R - GOLF_WALL_PAD) { s.bx = GOLF_W - GOLF_R - GOLF_WALL_PAD; s.vx = -Math.abs(s.vx) * 0.84; }
              if (s.by < GOLF_R + GOLF_WALL_PAD) { s.by = GOLF_R + GOLF_WALL_PAD; s.vy = Math.abs(s.vy) * 0.84; }
              if (s.by > GOLF_H - GOLF_R - GOLF_WALL_PAD) { s.by = GOLF_H - GOLF_R - GOLF_WALL_PAD; s.vy = -Math.abs(s.vy) * 0.84; }

              for (const r of [...c.walls, ...c.sliders]) {
                const hit = resolveRectCollision(s.bx, s.by, s.vx, s.vy, r);
                if (hit) { s.bx = hit.bx; s.by = hit.by; s.vx = hit.vx; s.vy = hit.vy; }
              }
            }

            for (const bm of c.bumpers) {
              const dx = s.bx - bm.x;
              const dy = s.by - bm.y;
              const minD = GOLF_R + bm.r;
              const d = Math.hypot(dx, dy);
              if (d < minD && d > 0.001) {
                const nx = dx / d;
                const ny = dy / d;
                s.bx = bm.x + nx * (minD + 0.5);
                s.by = bm.y + ny * (minD + 0.5);
                const bounceSpd = Math.max(4.8, Math.hypot(s.vx, s.vy) * 1.15);
                s.vx = nx * Math.min(GOLF_MAX_SPEED, bounceSpd);
                s.vy = ny * Math.min(GOLF_MAX_SPEED, bounceSpd);
              }
            }

            for (const sp of c.spinners) {
              const baseAngle = s.t * sp.speed + (sp.phase || 0);
              for (let b = 0; b < sp.blades; b++) {
                const a = baseAngle + (b * Math.PI * 2) / sp.blades;
                const x2 = sp.x + Math.cos(a) * sp.len;
                const y2 = sp.y + Math.sin(a) * sp.len;
                const seg = pointToSegmentDist(s.bx, s.by, sp.x, sp.y, x2, y2);
                const minBladeD = GOLF_R + 4;
                if (seg.dist < minBladeD) {
                  const nx = seg.nx / (seg.dist || 1);
                  const ny = seg.ny / (seg.dist || 1);
                  s.bx = seg.cx + nx * (minBladeD + 0.8);
                  s.by = seg.cy + ny * (minBladeD + 0.8);
                  const dot = s.vx * nx + s.vy * ny;
                  if (dot < 0) {
                    s.vx = s.vx - 2 * dot * nx;
                    s.vy = s.vy - 2 * dot * ny;
                  }
                  const tx = -Math.sin(a) * sp.speed * 1.6;
                  const ty = Math.cos(a) * sp.speed * 1.6;
                  s.vx = Math.max(-GOLF_MAX_SPEED, Math.min(GOLF_MAX_SPEED, s.vx + tx));
                  s.vy = Math.max(-GOLF_MAX_SPEED, Math.min(GOLF_MAX_SPEED, s.vy + ty));
                }
              }
            }
          }

          let friction = 0.978;
          for (const snd of c.sand) {
            if (s.bx > snd.x && s.bx < snd.x + snd.w && s.by > snd.y && s.by < snd.y + snd.h) friction = 0.905;
          }
          for (const bs of c.boosts) {
            if (s.bx > bs.x && s.bx < bs.x + bs.w && s.by > bs.y && s.by < bs.y + bs.h) {
              s.vx = Math.max(-GOLF_MAX_SPEED, Math.min(GOLF_MAX_SPEED, s.vx + bs.dx));
              s.vy = Math.max(-GOLF_MAX_SPEED, Math.min(GOLF_MAX_SPEED, s.vy + bs.dy));
            }
          }

          for (const wt of c.water) {
            if (s.bx > wt.x + 2 && s.bx < wt.x + wt.w - 2 && s.by > wt.y + 2 && s.by < wt.y + wt.h - 2) {
              s.bx = s.lastX;
              s.by = s.lastY;
              s.vx = 0;
              s.vy = 0;
              s.holeStrokes += 1;
              s.totalStrokes += 1;
              setMyStrokes(s.holeStrokes);
              setMyTotalStrokes(s.totalStrokes);
              setCallout("SPLASH! +1");
              break;
            }
          }

          s.vx *= friction;
          s.vy *= friction;
          const spd = Math.hypot(s.vx, s.vy);
          if (spd < 0.09) {
            s.vx = 0;
            s.vy = 0;
          }

          // Broadcast position periodically while rolling
          if (!isCpuRef.current && now - s.lastSyncSent > 120) {
            s.lastSyncSent = now;
            sendRef.current({
              type: "golf_sync",
              holeIdx: s.holeIdx,
              bx: s.bx,
              by: s.by,
              totalStrokes: s.totalStrokes,
              done: false,
              elapsedMs: Math.round(now - s.startTime),
              skin: ballRef.current,
            });
          }

          // Cup capture
          const hl = c.hole;
          const distCup = Math.hypot(s.bx - hl.x, s.by - hl.y);
          if (distCup < GOLF_HOLE_R + 3 && spd < 5.8) {
            if (distCup < GOLF_HOLE_R * 0.86 || spd < 2.2) {
              s.sunk = true;
              s.bx = hl.x;
              s.by = hl.y;
              s.vx = 0;
              s.vy = 0;
              setCallout(s.holeStrokes <= 1 ? "HOLE IN ONE!" : "SUNK!");
              for (let k = 0; k < 18; k++) {
                const a = Math.random() * Math.PI * 2;
                s.particles.push({
                  x: hl.x,
                  y: hl.y,
                  vx: Math.cos(a) * 2.2,
                  vy: Math.sin(a) * 2.2,
                  r: 2.2,
                  life: 1,
                  color: k % 2 === 0 ? "#b6ff00" : "#00e5ff",
                });
              }

              window.setTimeout(() => {
                if (!s.playing) return;
                if (s.holeIdx + 1 >= MATCH_HOLES) {
                  s.done = true;
                  s.elapsedMs = Math.round(performance.now() - s.startTime);
                  setMyDone(true);
                  if (!isCpuRef.current) {
                    sendRef.current({
                      type: "golf_sync",
                      holeIdx: s.holeIdx,
                      bx: hl.x,
                      by: hl.y,
                      totalStrokes: s.totalStrokes,
                      done: true,
                      elapsedMs: s.elapsedMs,
                      skin: ballRef.current,
                    });
                  }
                  checkMatchDecide();
                } else {
                  loadHole(s.holeIdx + 1);
                  if (!isCpuRef.current) {
                    sendRef.current({
                      type: "golf_sync",
                      holeIdx: s.holeIdx,
                      bx: s.bx,
                      by: s.by,
                      totalStrokes: s.totalStrokes,
                      done: false,
                      elapsedMs: Math.round(performance.now() - s.startTime),
                      skin: ballRef.current,
                    });
                  }
                }
              }, 700);
            } else {
              s.vx += ((hl.x - s.bx) / distCup) * 0.25;
              s.vy += ((hl.y - s.by) / distCup) * 0.25;
            }
          }
        }

        // Draw 2.5D pseudo-3D course + opponent ball + my ball
        s.particles = s.particles.filter((p) => {
          p.x += p.vx;
          p.y += p.vy;
          p.life -= 0.03;
          return p.life > 0;
        });

        const theme = getGolfCourseTheme(user?.equipped?.golf_theme || "golf_theme_default");
        drawGolfCourseScene25D(ctx, {
          course: c,
          theme,
          t: s.t,
          bx: s.bx,
          by: s.by,
          vx: s.vx,
          vy: s.vy,
          sunk: s.sunk || s.done,
          ballSkin: ballRef.current,
          drag: s.done ? null : s.drag,
          particles: s.particles,
          opponent: {
            visible: !s.opp.done && s.opp.holeIdx === s.holeIdx,
            bx: s.opp.bx,
            by: s.opp.by,
            skin: s.opp.skin,
            label: info.opponent?.username || "OPP",
          },
        });
      }
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafRef.current);
  }, [stageActive, checkMatchDecide, info.opponent?.username, loadHole]);

  const pos = (e: React.MouseEvent | React.TouchEvent) => {
    const rect = canvasRef.current!.getBoundingClientRect();
    const p = "touches" in e ? e.touches[0] : e;
    return {
      x: ((p.clientX - rect.left) / rect.width) * GOLF_W,
      y: ((p.clientY - rect.top) / rect.height) * GOLF_H,
    };
  };

  const onDown = (e: React.MouseEvent | React.TouchEvent) => {
    const s = stateRef.current;
    if (!s.playing || s.done || s.sunk || Math.hypot(s.vx, s.vy) > 0.1) return;
    s.drag = pos(e);
    setCallout("");
  };

  const onMove = (e: React.MouseEvent | React.TouchEvent) => {
    const s = stateRef.current;
    if (!s.playing || !s.drag) return;
    s.drag = pos(e);
  };

  const onUp = () => {
    const s = stateRef.current;
    if (!s.playing || !s.drag) return;
    const dx = s.bx - s.drag.x;
    const dy = s.by - s.drag.y;
    s.drag = null;
    const pull = Math.min(Math.hypot(dx, dy), 165);
    if (pull < 6) return;
    const pw = Math.min(GOLF_MAX_SPEED, pull * 0.072);
    const a = Math.atan2(dy, dx);
    s.lastX = s.bx;
    s.lastY = s.by;
    s.vx = Math.cos(a) * pw;
    s.vy = Math.sin(a) * pw;
    s.holeStrokes += 1;
    s.totalStrokes += 1;
    setMyStrokes(s.holeStrokes);
    setMyTotalStrokes(s.totalStrokes);
  };

  if (!user) {
    return (
      <div className="eb-vs-lobby" data-testid="ogolf-need-login">
        <h3 className="eb-shop-head">MINI GOLF ONLINE</h3>
        <p className="eb-muted">log in to race friends or CPU across 9 holes with custom golf balls!</p>
        <button className="eb-btn" onClick={onLogin} data-testid="ogolf-login">
          LOG IN
        </button>
      </div>
    );
  }

  if (phase === "idle" || phase === "queue" || phase === "room") {
    return (
      <div className="eb-game-single" data-testid="game-online-golf">
        <Lobby
          game="golf"
          phase={phase}
          info={info}
          onConnect={connect}
          onPlayCpu={() => send({ type: "play_cpu" })}
          onCancel={reset}
        />
      </div>
    );
  }

  return (
    <div className="eb-game-single" data-testid="game-online-golf">
      <div className="eb-hud">
        <span className="eb-hud-item">
          YOU <b>{myDone ? `DONE (${myTotalStrokes})` : `H${myHole}/${MATCH_HOLES} · ${myTotalStrokes} ST`}</b>
        </span>
        <span className="eb-hud-item">
          {myHoleName.toUpperCase()} · PAR <b>{myHolePar}</b> (THIS: {myStrokes})
        </span>
        <span className="eb-hud-item" style={{ color: "var(--eb-magenta)" }}>
          {info.opponent?.username || "OPP"}{" "}
          <b>{oppDone ? `DONE (${oppTotalStrokes})` : `H${oppHole}/${MATCH_HOLES} · ${oppTotalStrokes} ST`}</b>
        </span>
        <span className="eb-hud-item">
          <Timer size={12} /> <b>{elapsedSec}s</b>
        </span>
        <span className="eb-hud-item" style={{ color: "var(--eb-cyan)" }}>
          <Sparkles size={12} /> LIVE RACE
        </span>
      </div>

      <div className="eb-canvas-wrap" style={{ position: "relative" }}>
        <canvas
          ref={canvasRef}
          width={GOLF_W}
          height={GOLF_H}
          className="eb-canvas"
          data-testid="ogolf-canvas"
          onMouseDown={onDown}
          onMouseMove={onMove}
          onMouseUp={onUp}
          onMouseLeave={onUp}
          onTouchStart={onDown}
          onTouchMove={onMove}
          onTouchEnd={onUp}
        />

        {callout && phase === "playing" && (
          <div className="absolute top-3 left-1/2 -translate-x-1/2 px-3 py-1 bg-black/85 border border-[var(--eb-lime)] text-[var(--eb-lime)] font-mono text-xs font-bold tracking-wider pointer-events-none">
            {callout}
          </div>
        )}

        {myDone && phase === "playing" && !oppDone && (
          <div className="eb-canvas-overlay">
            <div className="eb-ov-title">FINISHED! {myTotalStrokes} STROKES</div>
            <p>
              <Flag size={13} /> Waiting for {info.opponent?.username || "opponent"} to finish Hole {oppHole}/{MATCH_HOLES}...
            </p>
          </div>
        )}

        {phase === "over" && info.result && (
          <div className="eb-canvas-overlay" data-testid="ogolf-result">
            <div className="eb-ov-title">{info.result.you_won ? "VICTORY" : "DEFEAT"}</div>
            <p>{info.result.reason}</p>
            {info.result.coins_awarded > 0 && (
              <p className="eb-ok">
                <Trophy size={14} /> +{info.result.coins_awarded} coins
              </p>
            )}
            {(info.result.xp_awarded ?? 0) > 0 && (
              <p className="text-xs font-mono" style={{ color: "var(--eb-cyan)" }}>
                +{info.result.xp_awarded} XP{info.result.level_up ? ` · LEVEL UP! LV.${info.result.new_level}` : ""}
              </p>
            )}
            <button className="eb-btn" onClick={reset} data-testid="ogolf-again">
              <RotateCcw size={14} /> PLAY AGAIN
            </button>
          </div>
        )}
      </div>

      <div className="eb-controls flex-wrap mt-2">
        <label className="inline-flex items-center gap-1.5 text-xs font-mono px-2 py-1 rounded border border-white/10">
          <span className="text-[10px] opacity-75">MY BALL</span>
          <select
            className="bg-transparent text-xs font-bold outline-none"
            value={activeBall?.id || ""}
            onChange={(e) => setSelectedBallId(e.target.value)}
            data-testid="ogolf-ball-select"
          >
            {ownedBalls.map((b: any) => (
              <option key={b.id} value={b.id} style={{ color: "#111827" }}>
                {b.name}
              </option>
            ))}
          </select>
        </label>

        <span className="eb-muted text-xs">
          Fewest strokes across 9 holes wins · tie goes to fastest time!
        </span>

        <button className="eb-btn" onClick={reset} data-testid="ogolf-leave">
          <RotateCcw size={14} /> BACK TO LOBBY
        </button>
      </div>
    </div>
  );
}
