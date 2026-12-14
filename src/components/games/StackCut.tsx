import React, { useCallback, useEffect, useRef, useState } from "react";
import { Layers, Play, RefreshCw } from "lucide-react";
import { useGameActivity } from "@/lib/activeGame";
import { useSound } from "@/hooks/useSound";
import ScoreSubmit from "./ScoreSubmit";
import Leaderboard from "./Leaderboard";

interface PlacedLayer {
  x: number;
  z: number;
  w: number;
  d: number;
  colorIdx: number;
}

interface FallingScrap {
  x: number;
  y: number;
  z: number;
  w: number;
  d: number;
  vx: number;
  vy: number;
  vz: number;
  colorIdx: number;
}

function parseCssColorToRgb(raw: string): [number, number, number] | null {
  const s = raw.trim();
  if (!s) return null;
  if (s.startsWith("#")) {
    let hex = s.slice(1);
    if (hex.length === 3) {
      hex = hex
        .split("")
        .map((c) => c + c)
        .join("");
    }
    if (hex.length >= 6) {
      const r = parseInt(hex.slice(0, 2), 16);
      const g = parseInt(hex.slice(2, 4), 16);
      const b = parseInt(hex.slice(4, 6), 16);
      if (!Number.isNaN(r) && !Number.isNaN(g) && !Number.isNaN(b)) return [r, g, b];
    }
  }
  const rgbMatch = s.match(/rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)/i);
  if (rgbMatch) {
    return [Number(rgbMatch[1]), Number(rgbMatch[2]), Number(rgbMatch[3])];
  }
  return null;
}

function shadeRgb([r, g, b]: [number, number, number], factor: number): string {
  const clamp = (v: number) => Math.max(0, Math.min(255, Math.round(v)));
  return `rgb(${clamp(r * factor)}, ${clamp(g * factor)}, ${clamp(b * factor)})`;
}

function mixRgb(a: [number, number, number], b: [number, number, number], t: number): [number, number, number] {
  return [
    Math.round(a[0] + (b[0] - a[0]) * t),
    Math.round(a[1] + (b[1] - a[1]) * t),
    Math.round(a[2] + (b[2] - a[2]) * t),
  ];
}

function readThemePalette() {
  const styles = getComputedStyle(document.documentElement);
  const bg = parseCssColorToRgb(styles.getPropertyValue("--eb-bg")) || [12, 14, 22];
  const surface = parseCssColorToRgb(styles.getPropertyValue("--eb-surface")) || [22, 26, 38];
  const surface2 = parseCssColorToRgb(styles.getPropertyValue("--eb-surface-2")) || [36, 42, 58];
  const fg = parseCssColorToRgb(styles.getPropertyValue("--eb-fg")) || [240, 244, 255];
  const accent = parseCssColorToRgb(styles.getPropertyValue("--eb-accent")) || [56, 189, 248];
  const lime = parseCssColorToRgb(styles.getPropertyValue("--eb-lime")) || [74, 222, 128];
  const cyan = parseCssColorToRgb(styles.getPropertyValue("--eb-cyan")) || [34, 211, 238];
  const magenta = parseCssColorToRgb(styles.getPropertyValue("--eb-magenta")) || [244, 114, 182];

  // Build an 8-stop smooth gradient loop strictly derived from the user's active theme
  const anchors: [number, number, number][] = [accent, cyan, lime, magenta];
  const swatches: [number, number, number][] = [];
  for (let i = 0; i < anchors.length; i++) {
    const a = anchors[i];
    const b = anchors[(i + 1) % anchors.length];
    swatches.push(a);
    swatches.push(mixRgb(a, b, 0.35));
    swatches.push(mixRgb(a, b, 0.7));
  }
  return { bg, surface, surface2, fg, accent, swatches };
}

export default function StackCut({ onLogin: _onLogin }: { onLogin?: () => void }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const sfxRef = useRef(true);
  const sfx = useSound(sfxRef);

  const [phase, setPhase] = useState<"ready" | "playing" | "over">("ready");
  const [score, setScore] = useState(0);
  const [layersCount, setLayersCount] = useState(0);
  const [streak, setStreak] = useState(0);
  const [best, setBest] = useState(() => Number(localStorage.getItem("eb_stackcut_best") || 0));
  const [lbRefresh, setLbRefresh] = useState(0);

  useGameActivity("stackcut", phase === "playing");

  const simRef = useRef<{
    stack: PlacedLayer[];
    active: { x: number; z: number; w: number; d: number; axis: "x" | "z"; dir: 1 | -1; speed: number; colorIdx: number };
    scraps: FallingScrap[];
    camY: number;
    score: number;
    streak: number;
    flashTimer: number;
    status: "ready" | "playing" | "over";
  }>({
    stack: [{ x: 0, z: 0, w: 120, d: 120, colorIdx: 0 }],
    active: { x: -165, z: 0, w: 120, d: 120, axis: "x", dir: 1, speed: 165, colorIdx: 1 },
    scraps: [],
    camY: 0,
    score: 0,
    streak: 0,
    flashTimer: 0,
    status: "ready",
  });

  const resetAndStart = useCallback(() => {
    simRef.current = {
      stack: [{ x: 0, z: 0, w: 120, d: 120, colorIdx: 0 }],
      active: { x: -165, z: 0, w: 120, d: 120, axis: "x", dir: 1, speed: 170, colorIdx: 1 },
      scraps: [],
      camY: 0,
      score: 0,
      streak: 0,
      flashTimer: 0,
      status: "playing",
    };
    setScore(0);
    setLayersCount(0);
    setStreak(0);
    setPhase("playing");
    sfx.click();
  }, [sfx]);

  const dropBlock = useCallback(() => {
    const s = simRef.current;
    if (s.status === "ready") {
      resetAndStart();
      return;
    }
    if (s.status !== "playing") return;

    const top = s.stack[s.stack.length - 1];
    const act = s.active;
    const isX = act.axis === "x";
    const delta = isX ? act.x - top.x : act.z - top.z;
    const absDelta = Math.abs(delta);
    const tol = 5.5;

    let nextX = act.x;
    let nextZ = act.z;
    let nextW = act.w;
    let nextD = act.d;
    let nextStreak = 0;

    if (absDelta <= tol) {
      nextX = top.x;
      nextZ = top.z;
      nextStreak = s.streak + 1;
      s.flashTimer = 0.35;
      if (nextStreak >= 5) {
        if (isX) nextW = Math.min(126, nextW + 4);
        else nextD = Math.min(126, nextD + 4);
      }
      sfx.good();
    } else {
      const overlap = (isX ? top.w : top.d) - absDelta;
      if (overlap <= 2) {
        s.scraps.push({
          x: act.x,
          y: s.stack.length * 18,
          z: act.z,
          w: act.w,
          d: act.d,
          vx: isX ? Math.sign(delta) * 45 : 0,
          vy: 15,
          vz: !isX ? Math.sign(delta) * 45 : 0,
          colorIdx: act.colorIdx,
        });
        s.status = "over";
        setPhase("over");
        setBest((b) => {
          const nb = Math.max(b, s.score);
          localStorage.setItem("eb_stackcut_best", String(nb));
          return nb;
        });
        return;
      }

      const cutSize = (isX ? act.w : act.d) - overlap;
      if (isX) {
        nextW = overlap;
        nextX = top.x + delta / 2;
        const scrapX = delta > 0 ? nextX + overlap / 2 + cutSize / 2 : nextX - overlap / 2 - cutSize / 2;
        s.scraps.push({
          x: scrapX,
          y: s.stack.length * 18,
          z: nextZ,
          w: cutSize,
          d: nextD,
          vx: Math.sign(delta) * 65,
          vy: 30,
          vz: 0,
          colorIdx: act.colorIdx,
        });
      } else {
        nextD = overlap;
        nextZ = top.z + delta / 2;
        const scrapZ = delta > 0 ? nextZ + overlap / 2 + cutSize / 2 : nextZ - overlap / 2 - cutSize / 2;
        s.scraps.push({
          x: nextX,
          y: s.stack.length * 18,
          z: scrapZ,
          w: nextW,
          d: cutSize,
          vx: 0,
          vy: 30,
          vz: Math.sign(delta) * 65,
          colorIdx: act.colorIdx,
        });
      }
      sfx.click();
    }

    s.stack.push({ x: nextX, z: nextZ, w: nextW, d: nextD, colorIdx: act.colorIdx });
    s.streak = nextStreak;
    const gained = 10 + nextStreak * 5;
    s.score += gained;
    setScore(s.score);
    setLayersCount(s.stack.length - 1);
    setStreak(nextStreak);

    const nextAxis: "x" | "z" = isX ? "z" : "x";
    const spd = Math.min(350, 170 + s.stack.length * 4.4);
    s.active = {
      x: nextAxis === "x" ? -165 : nextX,
      z: nextAxis === "z" ? -165 : nextZ,
      w: nextW,
      d: nextD,
      axis: nextAxis,
      dir: 1,
      speed: spd,
      colorIdx: act.colorIdx + 1,
    };
  }, [resetAndStart, sfx]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === "Space" || e.key === "Enter") {
        if (simRef.current.status === "playing") {
          e.preventDefault();
          dropBlock();
        }
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [dropBlock]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const W = 540;
    const H = 430;
    const BLOCK_H = 18;

    let palette = readThemePalette();
    let paletteSyncAt = 0;

    const iso = (x: number, y: number, z: number, camY: number): [number, number] => {
      const sx = W / 2 + (x - z) * 0.86;
      const sy = H * 0.72 + (x + z) * 0.43 - (y - camY);
      return [sx, sy];
    };

    const drawPrism = (
      x: number,
      y: number,
      z: number,
      w: number,
      d: number,
      h: number,
      rgb: [number, number, number],
      camY: number,
      glow = false
    ) => {
      const hw = w / 2;
      const hd = d / 2;
      const p00t = iso(x - hw, y + h, z - hd, camY);
      const p10t = iso(x + hw, y + h, z - hd, camY);
      const p11t = iso(x + hw, y + h, z + hd, camY);
      const p01t = iso(x - hw, y + h, z + hd, camY);

      const p10b = iso(x + hw, y, z - hd, camY);
      const p11b = iso(x + hw, y, z + hd, camY);
      const p01b = iso(x - hw, y, z + hd, camY);

      ctx.fillStyle = glow ? "#ffffff" : shadeRgb(rgb, 1.05);
      ctx.beginPath();
      ctx.moveTo(...p00t);
      ctx.lineTo(...p10t);
      ctx.lineTo(...p11t);
      ctx.lineTo(...p01t);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = shadeRgb(rgb, 0.62);
      ctx.beginPath();
      ctx.moveTo(...p10t);
      ctx.lineTo(...p11t);
      ctx.lineTo(...p11b);
      ctx.lineTo(...p10b);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = shadeRgb(rgb, 0.78);
      ctx.beginPath();
      ctx.moveTo(...p01t);
      ctx.lineTo(...p11t);
      ctx.lineTo(...p11b);
      ctx.lineTo(...p01b);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = "rgba(255,255,255,0.14)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(...p00t);
      ctx.lineTo(...p10t);
      ctx.lineTo(...p11t);
      ctx.lineTo(...p01t);
      ctx.closePath();
      ctx.stroke();
    };

    let last = performance.now();
    let raf = 0;

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (now - paletteSyncAt > 400) {
        palette = readThemePalette();
        paletteSyncAt = now;
      }

      const s = simRef.current;

      if (s.status === "playing") {
        const a = s.active;
        if (a.axis === "x") {
          a.x += a.dir * a.speed * dt;
          if (a.x > 165) {
            a.x = 165;
            a.dir = -1;
          } else if (a.x < -165) {
            a.x = -165;
            a.dir = 1;
          }
        } else {
          a.z += a.dir * a.speed * dt;
          if (a.z > 165) {
            a.z = 165;
            a.dir = -1;
          } else if (a.z < -165) {
            a.z = -165;
            a.dir = 1;
          }
        }
      }

      if (s.flashTimer > 0) s.flashTimer = Math.max(0, s.flashTimer - dt);

      for (let i = s.scraps.length - 1; i >= 0; i--) {
        const sc = s.scraps[i];
        sc.x += sc.vx * dt;
        sc.z += sc.vz * dt;
        sc.y += sc.vy * dt;
        sc.vy -= 420 * dt;
        if (sc.y < s.camY - 320) s.scraps.splice(i, 1);
      }

      const targetCamY = Math.max(0, (s.stack.length - 4) * BLOCK_H);
      s.camY += (targetCamY - s.camY) * Math.min(1, dt * 6);

      // Background matches active site theme (--eb-bg -> --eb-surface)
      const grad = ctx.createLinearGradient(0, 0, 0, H);
      grad.addColorStop(0, shadeRgb(palette.bg, 1.0));
      grad.addColorStop(1, shadeRgb(mixRgb(palette.surface, palette.accent, 0.16), 1.0));
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, W, H);

      const getColor = (idx: number) => palette.swatches[idx % palette.swatches.length];

      // Theme-matched pedestal
      drawPrism(0, -80, 0, 120, 120, 80, mixRgb(palette.surface2, palette.accent, 0.25), s.camY);

      const startIdx = Math.max(0, s.stack.length - 22);
      for (let i = startIdx; i < s.stack.length; i++) {
        const layer = s.stack[i];
        const glow = i === s.stack.length - 1 && s.flashTimer > 0;
        drawPrism(layer.x, i * BLOCK_H, layer.z, layer.w, layer.d, BLOCK_H, getColor(layer.colorIdx), s.camY, glow);
      }

      if (s.status === "playing") {
        const a = s.active;
        drawPrism(a.x, s.stack.length * BLOCK_H, a.z, a.w, a.d, BLOCK_H, getColor(a.colorIdx), s.camY);
      }

      for (const sc of s.scraps) {
        drawPrism(sc.x, sc.y, sc.z, sc.w, sc.d, BLOCK_H, getColor(sc.colorIdx), s.camY);
      }

      raf = requestAnimationFrame(tick);
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  return (
    <div className="eb-game-layout" data-testid="stackcut-game">
      <div className="eb-game-main space-y-3">
        <div className="eb-panel p-3 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="eb-shop-head mb-0 flex items-center gap-2">
              <Layers size={18} /> STACK CUT
            </h3>
            <p className="eb-muted text-xs m-0">
              Click or press Space to drop! Overhangs get sliced off permanently.
            </p>
          </div>
          <div className="eb-hud m-0 items-center gap-3">
            <span>
              SCORE <b className="eb-score">{score}</b>
            </span>
            <span>
              STACK <b>{layersCount}</b>
            </span>
            {streak > 1 && (
              <span style={{ color: "var(--eb-lime)" }}>
                PERFECT <b>x{streak}</b>
              </span>
            )}
            <span>
              BEST <b>{best}</b>
            </span>
          </div>
        </div>

        <div className="relative rounded border border-[var(--eb-line)] overflow-hidden bg-[var(--eb-bg)] flex justify-center">
          <canvas
            ref={canvasRef}
            width={540}
            height={430}
            onClick={dropBlock}
            className="cursor-pointer max-w-full h-auto block"
            data-testid="stackcut-canvas"
          />
          {phase === "ready" && (
            <div className="absolute inset-0 bg-black/55 flex flex-col items-center justify-center p-4 text-center space-y-3">
              <h4 className="text-xl font-bold text-white">STACK CUT</h4>
              <p className="text-xs font-mono text-slate-200 max-w-xs">
                Time each drop! Any overhang slices off and shrinks your platform permanently.
              </p>
              <button className="eb-btn" onClick={resetAndStart} data-testid="stackcut-start">
                <Play size={14} /> START STACKING
              </button>
            </div>
          )}
          {phase === "over" && (
            <div className="absolute inset-0 bg-black/75 flex flex-col items-center justify-center p-4 text-center space-y-3">
              <h4 className="text-xl font-bold text-white">TOWER COMPLETE!</h4>
              <p className="text-xs font-mono text-slate-200">
                Height: <b>{layersCount}</b> · Score: <b className="text-[var(--eb-lime)]">{score}</b>
              </p>
              <ScoreSubmit
                game="stackcut"
                score={score}
                onSaved={() => setLbRefresh((r) => r + 1)}
              />
              <button className="eb-btn" onClick={resetAndStart} data-testid="stackcut-retry">
                <RefreshCw size={14} /> PLAY AGAIN
              </button>
            </div>
          )}
        </div>
      </div>

      <Leaderboard game="stackcut" refreshKey={lbRefresh} />
    </div>
  );
}
