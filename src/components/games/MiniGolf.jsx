import { useEffect, useMemo, useRef, useState } from "react";
import { Flag, Play, RotateCcw, Timer } from "lucide-react";
import Leaderboard from "@/components/games/Leaderboard";
import ScoreSubmit from "@/components/games/ScoreSubmit";
import { useAuth } from "@/context/AuthContext";
import { useGameActivity } from "@/lib/activeGame";
import {
  buildHole,
  drawGolfCourseScene25D,
  getGolfCourseTheme,
  GOLF_H,
  GOLF_HOLE_R,
  GOLF_HOLES,
  GOLF_MAX_SPEED,
  GOLF_R,
  GOLF_W,
  GOLF_WALL_PAD,
  pointToSegmentDist,
  resolveRectCollision,
} from "@/lib/golfCourse";

const W = GOLF_W;
const H = GOLF_H;
const R = GOLF_R;
const HOLE_R = GOLF_HOLE_R;
const HOLES = GOLF_HOLES;
const MAX_SPEED = GOLF_MAX_SPEED;
const WALL_PAD = GOLF_WALL_PAD;

export default function MiniGolf() {
  const { user, items } = useAuth();
  const canvasRef = useRef(null);
  const rafRef = useRef(null);
  const nextTimerRef = useRef(null);
  const stateRef = useRef(null);
  const strokesRef = useRef(0);
  const holeNoRef = useRef(1);
  const startClockRef = useRef(0);
  const phaseRef = useRef("idle");

  const [phase, setPhase] = useState("idle");
  const [holeNo, setHoleNo] = useState(1);
  const [holeName, setHoleName] = useState("Welcome Green");
  const [holePar, setHolePar] = useState(2);
  const [strokes, setStrokes] = useState(0);
  const [totalStrokes, setTotalStrokes] = useState(0);
  const [points, setPoints] = useState(0);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [callout, setCallout] = useState("");
  const [roundId, setRoundId] = useState(1);
  const [refreshKey, setRefreshKey] = useState(0);

  const [selectedBallId, setSelectedBallId] = useState(() => user?.equipped?.golf_ball || "golf_ball_default");
  const [selectedThemeId, setSelectedThemeId] = useState(() => user?.equipped?.golf_theme || "golf_theme_default");

  const ownedBalls = useMemo(() => {
    const ownedSet = new Set(user?.inventory || []);
    const list = (items || []).filter(
      (i) => i.slot === "golf_ball" && (i.price === 0 || ownedSet.has(i.id))
    );
    if (list.length > 0) return list;
    return [{ id: "golf_ball_default", name: "Tour Dimple White", value: "#f8fafc", pattern: "solid", alt: "#0f172a" }];
  }, [items, user]);

  const ownedThemes = useMemo(() => {
    const ownedSet = new Set(user?.inventory || []);
    const list = (items || []).filter(
      (i) => i.slot === "golf_theme" && (i.price === 0 || ownedSet.has(i.id))
    );
    if (list.length > 0) return list;
    return [{ id: "golf_theme_default", name: "Seaside Pier Links" }];
  }, [items, user]);

  useEffect(() => {
    if (user?.equipped?.golf_ball) setSelectedBallId(user.equipped.golf_ball);
    if (user?.equipped?.golf_theme) setSelectedThemeId(user.equipped.golf_theme);
  }, [user?.equipped?.golf_ball, user?.equipped?.golf_theme]);

  const activeBall = useMemo(
    () => ownedBalls.find((b) => b.id === selectedBallId) || ownedBalls[0],
    [ownedBalls, selectedBallId]
  );
  const activeCourseTheme = useMemo(
    () => getGolfCourseTheme(selectedThemeId),
    [selectedThemeId]
  );

  const cosmeticsRef = useRef({ activeBall, activeCourseTheme });
  cosmeticsRef.current = { activeBall, activeCourseTheme };

  phaseRef.current = phase;
  useGameActivity("golf", phase === "playing");

  const loadHole = (i) => {
    const course = buildHole(i);
    stateRef.current = {
      course,
      bx: course.tee.x,
      by: course.tee.y,
      lastX: course.tee.x,
      lastY: course.tee.y,
      vx: 0,
      vy: 0,
      drag: null,
      aimAngle: Math.atan2(course.hole.y - course.tee.y, course.hole.x - course.tee.x),
      charging: false,
      power: 0,
      powerDir: 1,
      sunk: false,
      splashT: 0,
      particles: [],
      t: 0,
    };
    holeNoRef.current = i + 1;
    strokesRef.current = 0;
    setHoleNo(i + 1);
    setHoleName(course.name);
    setHolePar(course.par);
    setStrokes(0);
    setCallout("");
  };

  useEffect(() => {
    loadHole(0);
  }, []);

  // Stopwatch loop while round is active
  useEffect(() => {
    if (phase !== "playing") return;
    startClockRef.current = performance.now() - elapsedSeconds * 1000;
    const iv = setInterval(() => {
      setElapsedSeconds(Math.floor((performance.now() - startClockRef.current) / 1000));
    }, 250);
    return () => clearInterval(iv);
  }, [phase]); // eslint-disable-line react-hooks/exhaustive-deps

  const drawScene = (ctx, s) => {
    const { activeBall: ballSkin, activeCourseTheme: theme } = cosmeticsRef.current;
    const isStopped = Math.hypot(s.vx, s.vy) <= 0.1;
    drawGolfCourseScene25D(ctx, {
      course: s.course,
      theme,
      t: s.t,
      bx: s.bx,
      by: s.by,
      vx: s.vx,
      vy: s.vy,
      sunk: s.sunk,
      splashT: s.splashT,
      ballSkin,
      aim:
        phaseRef.current === "playing" && !s.sunk && isStopped
          ? { angle: s.aimAngle, power: s.power, charging: s.charging }
          : null,
      particles: s.particles,
    });
  };

  // Continuous 60fps animation & physics loop
  useEffect(() => {
    let lastTs = performance.now();
    const tick = (now) => {
      const dt = Math.min(0.035, (now - lastTs) / 1000);
      lastTs = now;
      const s = stateRef.current;
      const ctx = canvasRef.current?.getContext("2d");

      if (s && ctx) {
        if (phaseRef.current === "playing" && !s.sunk) {
          s.t += dt;
          if (s.charging) {
            s.power += s.powerDir * dt * 1.15;
            if (s.power >= 1) {
              s.power = 1;
              s.powerDir = -1;
            } else if (s.power <= 0.05) {
              s.power = 0.05;
              s.powerDir = 1;
            }
          }
          const c = s.course;

          c.sliders.forEach((sl) => {
            const span = (sl.axis === "y" ? sl.max - sl.min : sl.max - sl.min) || 1;
            const norm = 0.5 + 0.5 * Math.sin(s.t * sl.speed + (sl.phase || 0));
            if (sl.axis === "y") sl.y = sl.min + norm * span;
            else sl.x = sl.min + norm * span;
          });

          c.bumpers.forEach((bm) => {
            if (bm.axis === "y") {
              bm.y += bm.vy * dt * 60;
              if (bm.y > bm.max) { bm.y = bm.max; bm.vy = -Math.abs(bm.vy); }
              if (bm.y < bm.min) { bm.y = bm.min; bm.vy = Math.abs(bm.vy); }
            } else if (bm.axis === "x") {
              bm.x += bm.vx * dt * 60;
              if (bm.x > bm.max) { bm.x = bm.max; bm.vx = -Math.abs(bm.vx); }
              if (bm.x < bm.min) { bm.x = bm.min; bm.vx = Math.abs(bm.vx); }
            }
          });

          const sub = 2;
          for (let stepIdx = 0; stepIdx < sub; stepIdx++) {
            const speed = Math.hypot(s.vx, s.vy);
            if (speed > 0.04) {
              s.bx += s.vx * (dt * 60 / sub);
              s.by += s.vy * (dt * 60 / sub);

              if (s.bx < R + WALL_PAD) { s.bx = R + WALL_PAD; s.vx = Math.abs(s.vx) * 0.84; }
              if (s.bx > W - R - WALL_PAD) { s.bx = W - R - WALL_PAD; s.vx = -Math.abs(s.vx) * 0.84; }
              if (s.by < R + WALL_PAD) { s.by = R + WALL_PAD; s.vy = Math.abs(s.vy) * 0.84; }
              if (s.by > H - R - WALL_PAD) { s.by = H - R - WALL_PAD; s.vy = -Math.abs(s.vy) * 0.84; }

              for (const r of [...c.walls, ...c.sliders]) {
                const hit = resolveRectCollision(s.bx, s.by, s.vx, s.vy, r);
                if (hit) {
                  s.bx = hit.bx;
                  s.by = hit.by;
                  s.vx = hit.vx;
                  s.vy = hit.vy;
                }
              }
            }

            for (const bm of c.bumpers) {
              const dx = s.bx - bm.x;
              const dy = s.by - bm.y;
              const minD = R + bm.r;
              const d = Math.hypot(dx, dy);
              if (d < minD && d > 0.001) {
                const nx = dx / d;
                const ny = dy / d;
                s.bx = bm.x + nx * (minD + 0.5);
                s.by = bm.y + ny * (minD + 0.5);
                const bounceSpd = Math.max(4.8, Math.hypot(s.vx, s.vy) * 1.15);
                s.vx = nx * Math.min(MAX_SPEED, bounceSpd);
                s.vy = ny * Math.min(MAX_SPEED, bounceSpd);
              }
            }

            for (const sp of c.spinners) {
              const baseAngle = s.t * sp.speed + (sp.phase || 0);
              for (let b = 0; b < sp.blades; b++) {
                const a = baseAngle + (b * Math.PI * 2) / sp.blades;
                const x2 = sp.x + Math.cos(a) * sp.len;
                const y2 = sp.y + Math.sin(a) * sp.len;
                const seg = pointToSegmentDist(s.bx, s.by, sp.x, sp.y, x2, y2);
                const minBladeD = R + 4;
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
                  s.vx = Math.max(-MAX_SPEED, Math.min(MAX_SPEED, s.vx + tx));
                  s.vy = Math.max(-MAX_SPEED, Math.min(MAX_SPEED, s.vy + ty));
                }
              }
            }
          }

          let friction = 0.978;
          for (const snd of c.sand) {
            if (s.bx > snd.x && s.bx < snd.x + snd.w && s.by > snd.y && s.by < snd.y + snd.h) {
              friction = 0.905;
            }
          }
          for (const bs of c.boosts) {
            if (s.bx > bs.x && s.bx < bs.x + bs.w && s.by > bs.y && s.by < bs.y + bs.h) {
              s.vx = Math.max(-MAX_SPEED, Math.min(MAX_SPEED, s.vx + bs.dx));
              s.vy = Math.max(-MAX_SPEED, Math.min(MAX_SPEED, s.vy + bs.dy));
            }
          }

          let wet = false;
          for (const wt of c.water) {
            if (s.bx > wt.x + 2 && s.bx < wt.x + wt.w - 2 && s.by > wt.y + 2 && s.by < wt.y + wt.h - 2) {
              wet = true;
              break;
            }
          }
          if (wet) {
            for (let k = 0; k < 14; k++) {
              const a = (k / 14) * Math.PI * 2;
              s.particles.push({ x: s.bx, y: s.by, vx: Math.cos(a) * 2.2, vy: Math.sin(a) * 2.2, r: 2.5, life: 1, color: "#38bdf8" });
            }
            s.bx = s.lastX;
            s.by = s.lastY;
            s.vx = 0;
            s.vy = 0;
            strokesRef.current += 1;
            setStrokes(strokesRef.current);
            setCallout("SPLASH! +1 STROKE");
          }

          s.vx *= friction;
          s.vy *= friction;
          const spd = Math.hypot(s.vx, s.vy);
          if (spd < 0.09) {
            s.vx = 0;
            s.vy = 0;
          }

          const hl = c.hole;
          const distCup = Math.hypot(s.bx - hl.x, s.by - hl.y);
          if (distCup < HOLE_R + 3 && spd < 5.8) {
            if (distCup < HOLE_R * 0.86 || spd < 2.2) {
              s.sunk = true;
              s.bx = hl.x;
              s.by = hl.y;
              s.vx = 0;
              s.vy = 0;
              const used = Math.max(1, strokesRef.current);
              const diffPar = used - c.par;
              const holePts = Math.max(1, 8 - Math.max(0, used - 1));
              setPoints((p) => Math.min(150, p + holePts));
              setTotalStrokes((t) => t + used);

              const label =
                used === 1
                  ? "HOLE IN ONE!"
                  : diffPar <= -2
                  ? "EAGLE!"
                  : diffPar === -1
                  ? "BIRDIE!"
                  : diffPar === 0
                  ? "PAR"
                  : diffPar === 1
                  ? "BOGEY"
                  : `+${diffPar} OVER PAR`;
              setCallout(`${label} (+${holePts} PTS)`);

              for (let k = 0; k < 22; k++) {
                const a = Math.random() * Math.PI * 2;
                const sp = 1.2 + Math.random() * 2.8;
                s.particles.push({
                  x: hl.x,
                  y: hl.y,
                  vx: Math.cos(a) * sp,
                  vy: Math.sin(a) * sp,
                  r: 2 + Math.random() * 2,
                  life: 1,
                  color: k % 3 === 0 ? "#b6ff00" : k % 3 === 1 ? "#ff2fb9" : "#00e5ff",
                });
              }

              clearTimeout(nextTimerRef.current);
              nextTimerRef.current = setTimeout(() => {
                if (holeNoRef.current >= HOLES) {
                  setElapsedSeconds(Math.floor((performance.now() - startClockRef.current) / 1000));
                  setPhase("over");
                } else {
                  loadHole(holeNoRef.current);
                }
              }, 850);
            } else {
              s.vx += ((hl.x - s.bx) / distCup) * 0.25;
              s.vy += ((hl.y - s.by) / distCup) * 0.25;
            }
          }
        } else if (s) {
          s.t += dt;
        }

        s.particles = s.particles.filter((p) => {
          p.x += p.vx;
          p.y += p.vy;
          p.life -= 0.03;
          return p.life > 0;
        });

        drawScene(ctx, s);
      }
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafRef.current);
  }, []);

  const pos = (e) => {
    const rect = canvasRef.current.getBoundingClientRect();
    const p = e.touches ? e.touches[0] : e;
    return {
      x: ((p.clientX - rect.left) / rect.width) * W,
      y: ((p.clientY - rect.top) / rect.height) * H,
    };
  };

  const moving = () => {
    const s = stateRef.current;
    return s && Math.hypot(s.vx, s.vy) > 0.1;
  };

  const fireShot = () => {
    const s = stateRef.current;
    if (phaseRef.current !== "playing" || !s || s.sunk || !s.charging) return;
    s.charging = false;
    const p = Math.max(0.08, Math.min(1, s.power));
    const pw = Math.max(1.2, MAX_SPEED * p);
    s.lastX = s.bx;
    s.lastY = s.by;
    s.vx = Math.cos(s.aimAngle) * pw;
    s.vy = Math.sin(s.aimAngle) * pw;
    s.power = 0;
    s.powerDir = 1;
    strokesRef.current += 1;
    setStrokes(strokesRef.current);
  };

  const beginCharge = () => {
    const s = stateRef.current;
    if (phaseRef.current !== "playing" || !s || s.sunk || moving() || s.charging) return;
    s.charging = true;
    s.power = 0.05;
    s.powerDir = 1;
    setCallout("");
  };

  useEffect(() => {
    const onKeyDown = (e) => {
      if (phaseRef.current !== "playing") return;
      const tag = e.target?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      const s = stateRef.current;
      if (!s || s.sunk) return;

      if (e.code === "Space") {
        e.preventDefault();
        if (!e.repeat) beginCharge();
      } else if (e.code === "ArrowLeft" && !moving()) {
        e.preventDefault();
        s.aimAngle -= 0.06;
      } else if (e.code === "ArrowRight" && !moving()) {
        e.preventDefault();
        s.aimAngle += 0.06;
      }
    };
    const onKeyUp = (e) => {
      if (e.code === "Space") {
        e.preventDefault();
        fireShot();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const aimAt = (e) => {
    const s = stateRef.current;
    if (phase !== "playing" || !s || s.sunk || moving()) return;
    const pt = pos(e);
    const dx = pt.x - s.bx;
    const dy = pt.y - s.by;
    if (Math.hypot(dx, dy) > 4) {
      s.aimAngle = Math.atan2(dy, dx);
    }
  };

  const onDown = (e) => {
    if (phase !== "playing" || moving() || stateRef.current?.sunk) return;
    aimAt(e);
    beginCharge();
  };

  const onMove = (e) => {
    if (phase !== "playing" || !stateRef.current || stateRef.current.charging) return;
    aimAt(e);
  };

  const onUp = () => {
    fireShot();
  };

  const start = () => {
    clearTimeout(nextTimerRef.current);
    setPoints(0);
    setTotalStrokes(0);
    setElapsedSeconds(0);
    startClockRef.current = performance.now();
    setRoundId((r) => r + 1);
    setPhase("playing");
    loadHole(0);
  };

  useEffect(() => () => clearTimeout(nextTimerRef.current), []);

  const fmtTime = (sec) => `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, "0")}`;

  return (
    <div className="eb-game wide" data-testid="game-golf">
      <div className="eb-game-main">
        <div className="eb-hud">
          <span className="eb-hud-item">
            HOLE <b data-testid="golf-hole">{holeNo}/18</b>
          </span>
          <span className="eb-hud-item">
            {holeName.toUpperCase()} · PAR <b>{holePar}</b>
          </span>
          <span className="eb-hud-item">
            STROKES <b data-testid="golf-strokes">{strokes}</b>
          </span>
          <span className="eb-hud-item">
            <Timer size={12} /> <b data-testid="golf-time">{fmtTime(elapsedSeconds)}</b>
          </span>
          <span className="eb-hud-item hot">
            POINTS <b data-testid="golf-points">{points}</b>
          </span>
        </div>

        <div className="eb-canvas-wrap">
          <canvas
            ref={canvasRef}
            width={W}
            height={H}
            className="eb-canvas"
            data-testid="golf-canvas"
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
          {phase === "idle" && (
            <div className="eb-canvas-overlay">
              <div className="eb-ov-title">MINI GOLF PRO</div>
              <p>
                Aim with mouse (or ←/→ keys), then hold &amp; release <b>SPACE</b> for shot power! 18 seaside holes · tied scores rank by fastest time.
              </p>
              <button className="eb-btn" onClick={start} data-testid="golf-start">
                <Play size={14} /> START COURSE
              </button>
            </div>
          )}
          {phase === "over" && (
            <div className="eb-canvas-overlay" data-testid="golf-overlay">
              <div className="eb-ov-title">{points} PTS</div>
              <p>
                <Flag size={13} /> 18 holes in {totalStrokes} strokes · time {fmtTime(elapsedSeconds)} ({elapsedSeconds}s)
              </p>
              <ScoreSubmit
                game="golf"
                score={points}
                timeSeconds={elapsedSeconds}
                won={totalStrokes <= 54}
                roundKey={roundId}
                onSaved={() => setRefreshKey((k) => k + 1)}
              />
              <button className="eb-btn" onClick={start} data-testid="golf-again">
                <RotateCcw size={14} /> PLAY AGAIN
              </button>
            </div>
          )}
        </div>
        <div className="eb-controls flex-wrap">
          <button className="eb-btn" onClick={start} data-testid="golf-reset">
            <RotateCcw size={14} /> RESET
          </button>

          <label className="inline-flex items-center gap-1.5 text-xs font-mono px-2 py-1 rounded border border-white/10">
            <span className="text-[10px] opacity-75">BALL</span>
            <select
              className="bg-transparent text-xs font-bold outline-none"
              value={activeBall?.id || ""}
              onChange={(e) => setSelectedBallId(e.target.value)}
              data-testid="golf-ball-select"
            >
              {ownedBalls.map((b) => (
                <option key={b.id} value={b.id} style={{ color: "#111827" }}>
                  {b.name}
                </option>
              ))}
            </select>
          </label>

          <label className="inline-flex items-center gap-1.5 text-xs font-mono px-2 py-1 rounded border border-white/10">
            <span className="text-[10px] opacity-75">COURSE</span>
            <select
              className="bg-transparent text-xs font-bold outline-none"
              value={selectedThemeId}
              onChange={(e) => setSelectedThemeId(e.target.value)}
              data-testid="golf-theme-select"
            >
              {ownedThemes.map((t) => (
                <option key={t.id} value={t.id} style={{ color: "#111827" }}>
                  {t.name}
                </option>
              ))}
            </select>
          </label>
        </div>
        <div className="text-[11px] font-mono opacity-75 mt-1">
          Aim with mouse (or ←/→) · hold &amp; release <b>SPACE</b> (or click &amp; hold) to shoot
        </div>
      </div>
      <Leaderboard game="golf" refreshKey={refreshKey} />
    </div>
  );
}
