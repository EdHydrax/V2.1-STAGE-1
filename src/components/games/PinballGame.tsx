import { useCallback, useEffect, useRef, useState } from "react";
import { Flame, Play, Rocket, RotateCcw, Shield, Sparkles, Volume2, VolumeX, Zap } from "lucide-react";
import Leaderboard from "@/components/games/Leaderboard";
import ScoreSubmit from "@/components/games/ScoreSubmit";
import { useAuth } from "@/context/AuthContext";
import { useGameActivity } from "@/lib/activeGame";
import { swatchCss } from "@/lib/skins";
import {
  PB_H,
  PB_W,
  SPACE_RANKS,
  createInitialPinballState,
  drawPinballScene25D,
  launchPinball,
  nudgeTable,
  playPinballSfx,
  rotateRollovers,
  stepPinball,
  type PinballState,
} from "@/lib/pinballEngine";

const LS_PINBALL_HI = "eb_pinball_hi_v1";

function loadLocalPinballHigh(): number {
  try {
    const raw = localStorage.getItem(LS_PINBALL_HI);
    const parsed = Number(raw);
    return Number.isFinite(parsed) && parsed > 0 ? Math.floor(parsed) : 0;
  } catch {
    return 0;
  }
}

function saveLocalPinballHigh(score: number) {
  try {
    localStorage.setItem(LS_PINBALL_HI, String(Math.floor(score)));
  } catch {
    // ignore storage errors
  }
}

export default function PinballGame() {
  const { skinItem } = useAuth();
  const tableSkin = skinItem("pinball_table", "pinball_table_default");
  const hasCustomTable = Boolean(tableSkin && tableSkin.id !== "pinball_table_default");
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stateRef = useRef<PinballState>(createInitialPinballState(loadLocalPinballHigh()));
  const soundRef = useRef(true);

  const [phase, setPhase] = useState<"idle" | "playing" | "gameover">("idle");
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [roundId, setRoundId] = useState(1);
  const [refreshKey, setRefreshKey] = useState(0);
  const [hud, setHud] = useState(() => ({
    score: 0,
    highScore: stateRef.current.highScore,
    ballNumber: 1,
    totalBalls: 3,
    multiplier: 1,
    rankIndex: 0,
    missionLabel: "TARGET PRACTICE",
    missionProgress: 0,
    missionGoal: 6,
    fuel: 100,
    ballSave: false,
    kickback: true,
    tilted: false,
    inShooterLane: true,
    plungerPull: 0,
    elapsedSeconds: 0,
  }));

  soundRef.current = soundEnabled;
  useGameActivity("pinball", phase === "playing");

  const syncHudFromState = useCallback((st: PinballState) => {
    setHud({
      score: st.score,
      highScore: st.highScore,
      ballNumber: st.ballNumber,
      totalBalls: st.totalBalls,
      multiplier: st.multiplier,
      rankIndex: st.rankIndex,
      missionLabel: st.missionLabel,
      missionProgress: st.missionProgress,
      missionGoal: st.missionGoal,
      fuel: Math.round(st.fuel),
      ballSave: st.ballSaveTimer > 0,
      kickback: st.kickbackLeft,
      tilted: st.tilted,
      inShooterLane: st.ball.inShooterLane && st.ball.y >= 670,
      plungerPull: st.plunger.pull,
      elapsedSeconds: Math.floor(st.elapsedSeconds),
    });
  }, []);

  const startNewGame = useCallback(() => {
    const hi = Math.max(loadLocalPinballHigh(), stateRef.current.highScore);
    const next = createInitialPinballState(hi);
    next.phase = "playing";
    stateRef.current = next;
    setRoundId((r) => r + 1);
    setPhase("playing");
    syncHudFromState(next);
  }, [syncHudFromState]);

  // Main 60fps animation & physics loop
  useEffect(() => {
    let raf = 0;
    let lastTime = performance.now();
    let hudAccum = 0;

    const tick = (now: number) => {
      const dt = (now - lastTime) / 1000;
      lastTime = now;

      const st = stateRef.current;
      const prevPhase = st.phase;
      stepPinball(st, dt, soundRef.current);

      if (st.phase === "gameover" && prevPhase !== "gameover") {
        saveLocalPinballHigh(st.highScore);
        setPhase("gameover");
        syncHudFromState(st);
      }

      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext("2d");
        if (ctx) drawPinballScene25D(ctx, st);
      }

      hudAccum += dt;
      if (hudAccum >= 0.08) {
        hudAccum = 0;
        syncHudFromState(st);
      }

      raf = requestAnimationFrame(tick);
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [syncHudFromState]);

  const setLeftFlipper = useCallback((down: boolean) => {
    const st = stateRef.current;
    if (st.phase !== "playing") return;
    const fl = st.flippers[0];
    if (down && !fl.pressed) {
      fl.pressed = true;
      rotateRollovers(st, -1);
      if (!st.tilted) playPinballSfx("flip", soundRef.current);
    } else if (!down) {
      fl.pressed = false;
    }
  }, []);

  const setRightFlipper = useCallback((down: boolean) => {
    const st = stateRef.current;
    if (st.phase !== "playing") return;
    const fl = st.flippers[1];
    if (down && !fl.pressed) {
      fl.pressed = true;
      rotateRollovers(st, 1);
      if (!st.tilted) playPinballSfx("flip", soundRef.current);
    } else if (!down) {
      fl.pressed = false;
    }
  }, []);

  const startPlungerCharge = useCallback(() => {
    const st = stateRef.current;
    if (st.phase !== "playing" || !st.ball.inShooterLane) return;
    st.plunger.charging = true;
  }, []);

  const releasePlunger = useCallback(() => {
    const st = stateRef.current;
    if (st.phase !== "playing") return;
    if (st.plunger.charging && st.ball.inShooterLane) {
      launchPinball(st, soundRef.current);
    } else {
      st.plunger.charging = false;
    }
  }, []);

  // Keyboard bindings (Windows XP Space Cadet classic + modern arrow support)
  useEffect(() => {
    const isTypingTarget = (target: EventTarget | null) => {
      if (!(target instanceof HTMLElement)) return false;
      const tag = target.tagName;
      return tag === "INPUT" || tag === "TEXTAREA" || target.isContentEditable;
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (isTypingTarget(e.target)) return;
      const st = stateRef.current;
      const k = e.key.toLowerCase();

      if (k === "m" && !e.repeat) {
        setSoundEnabled((s) => !s);
        return;
      }

      if (st.phase !== "playing") {
        if ((e.code === "Space" || e.key === "Enter") && !e.repeat && st.phase === "idle") {
          e.preventDefault();
          startNewGame();
        }
        return;
      }

      if (["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", " "].includes(e.key) || e.code === "Space") {
        e.preventDefault();
      }

      if (k === "z" || k === "a" || e.key === "ArrowLeft") {
        if (!e.repeat) setLeftFlipper(true);
      } else if (k === "/" || k === "d" || e.key === "ArrowRight") {
        if (!e.repeat) setRightFlipper(true);
      } else if (e.code === "Space" || e.key === "ArrowDown") {
        startPlungerCharge();
      } else if ((e.key === "ArrowUp" || k === "w") && !e.repeat) {
        nudgeTable(st, (Math.random() - 0.5) * 0.75, -1, soundRef.current);
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (k === "z" || k === "a" || e.key === "ArrowLeft") {
        setLeftFlipper(false);
      } else if (k === "/" || k === "d" || e.key === "ArrowRight") {
        setRightFlipper(false);
      } else if (e.code === "Space" || e.key === "ArrowDown") {
        releasePlunger();
      }
    };

    const onBlur = () => {
      setLeftFlipper(false);
      setRightFlipper(false);
      releasePlunger();
    };

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    window.addEventListener("blur", onBlur);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("blur", onBlur);
    };
  }, [releasePlunger, setLeftFlipper, setRightFlipper, startNewGame, startPlungerCharge]);

  const rankName = SPACE_RANKS[hud.rankIndex] || SPACE_RANKS[0];

  return (
    <div className="eb-game wide" data-testid="game-pinball">
      <div className="eb-game-main">
        <div className="eb-hud">
          <span className="eb-hud-item hot">
            SCORE <b data-testid="pinball-score">{hud.score.toLocaleString()}</b>
          </span>
          <span className="eb-hud-item">
            BALL <b data-testid="pinball-ball">{hud.ballNumber}/{hud.totalBalls}</b>
          </span>
          <span className="eb-hud-item">
            MULT <b style={{ color: "var(--eb-cyan)" }}>{hud.multiplier}X</b>
          </span>
          <span className="eb-hud-item">
            RANK <b style={{ color: "var(--eb-lime)" }}>{rankName}</b>
          </span>
          <span className="eb-hud-item">
            HIGH <b>{hud.highScore.toLocaleString()}</b>
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,410px)_250px] gap-4 items-start justify-center">
          {/* 2.5D Pinball Playfield Canvas */}
          <div
            className="eb-canvas-wrap w-full max-w-[410px] mx-auto"
            style={
              hasCustomTable
                ? {
                    ...swatchCss(tableSkin),
                    padding: 6,
                    borderColor: tableSkin?.value || "var(--eb-cyan)",
                  }
                : undefined
            }
          >
            <canvas
              ref={canvasRef}
              width={PB_W}
              height={PB_H}
              className="eb-canvas block w-full h-auto"
              data-testid="pinball-canvas"
            />

            {phase === "idle" && (
              <div className="eb-canvas-overlay" data-testid="pinball-idle-overlay">
                <div className="eb-ov-title">SPACE CADET PINBALL</div>
                <p className="text-center max-w-[300px]">
                  Classic Space Cadet arcade pinball. Flip with <b>Z / ←</b> and <b>/ / →</b>, hold &amp; release <b>SPACE</b> to launch, nudge with <b>↑</b>.
                </p>
                <button className="eb-btn" onClick={startNewGame} data-testid="pinball-start">
                  <Play size={14} /> LAUNCH MISSION
                </button>
              </div>
            )}

            {phase === "gameover" && (
              <div className="eb-canvas-overlay" data-testid="pinball-gameover-overlay">
                <div className="eb-ov-title">{hud.score.toLocaleString()} PTS</div>
                <p>
                  Rank: <b style={{ color: "var(--eb-lime)" }}>{rankName}</b> · {hud.elapsedSeconds}s flight
                </p>
                <ScoreSubmit
                  game="pinball"
                  score={hud.score}
                  timeSeconds={hud.elapsedSeconds}
                  won={hud.score >= 15000}
                  roundKey={roundId}
                  onSaved={() => setRefreshKey((k) => k + 1)}
                />
                <button className="eb-btn" onClick={startNewGame} data-testid="pinball-again">
                  <RotateCcw size={14} /> PLAY AGAIN
                </button>
              </div>
            )}
          </div>

          {/* Windows XP Space Cadet Side Telemetry & Control Deck */}
          <aside className="bg-[#091128] border-2 border-slate-500 p-3 font-mono text-slate-100 shadow-lg flex flex-col gap-3">
            <div className="border-b border-slate-700 pb-2 flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <Rocket size={15} className="text-sky-400" />
                <span className="text-xs font-extrabold tracking-wider text-sky-300">SPACE CADET HUD</span>
              </div>
              {hasCustomTable && (
                <span className="text-[10px] font-bold uppercase tracking-wider truncate" style={{ color: tableSkin?.value || "var(--eb-cyan)" }}>
                  {tableSkin?.name}
                </span>
              )}
            </div>

            {/* Retro CRT Score Readout */}
            <div className="bg-black border border-slate-700 p-2.5">
              <div className="text-[10px] text-slate-400 tracking-widest">CURRENT SCORE</div>
              <div className="text-2xl font-black text-lime-400 tracking-wider tabular-nums">
                {hud.score.toLocaleString()}
              </div>
              <div className="mt-1.5 flex items-center justify-between text-[11px] text-slate-300">
                <span>BALL {hud.ballNumber} OF {hud.totalBalls}</span>
                <span className="text-cyan-300 font-bold">{hud.multiplier}X BONUS</span>
              </div>
            </div>

            {/* Rank & Mission Block */}
            <div className="bg-slate-950/90 border border-slate-700 p-2.5 space-y-2">
              <div className="flex items-center justify-between text-[11px]">
                <span className="text-slate-400 flex items-center gap-1"><Sparkles size={12} className="text-amber-300" /> RANK</span>
                <span className="font-bold text-amber-300">{rankName}</span>
              </div>
              <div>
                <div className="flex items-center justify-between text-[10px] text-slate-400 mb-1">
                  <span>MISSION: {hud.missionLabel}</span>
                  <span>{hud.missionProgress}/{hud.missionGoal}</span>
                </div>
                <div className="h-2 bg-slate-800 border border-slate-700 overflow-hidden">
                  <div
                    className="h-full bg-lime-400 transition-all"
                    style={{ width: `${Math.min(100, (hud.missionProgress / hud.missionGoal) * 100)}%` }}
                  />
                </div>
              </div>
              <div>
                <div className="flex items-center justify-between text-[10px] text-slate-400 mb-1">
                  <span className="flex items-center gap-1"><Flame size={11} className="text-orange-400" /> THRUSTER FUEL</span>
                  <span>{hud.fuel}%</span>
                </div>
                <div className="h-2 bg-slate-800 border border-slate-700 overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-orange-500 to-amber-300 transition-all"
                    style={{ width: `${hud.fuel}%` }}
                  />
                </div>
              </div>
            </div>

            {/* Active Table Shields */}
            <div className="grid grid-cols-3 gap-1.5 text-[10px] font-bold text-center">
              <div className={`px-1.5 py-1.5 border ${hud.ballSave ? "border-emerald-400 bg-emerald-500/20 text-emerald-300" : "border-slate-700 bg-slate-900 text-slate-500"}`}>
                <Shield size={11} className="inline mr-1" />SAVE
              </div>
              <div className={`px-1.5 py-1.5 border ${hud.kickback ? "border-cyan-400 bg-cyan-500/20 text-cyan-300" : "border-slate-700 bg-slate-900 text-slate-500"}`}>
                <Zap size={11} className="inline mr-1" />KICK
              </div>
              <div className={`px-1.5 py-1.5 border ${hud.tilted ? "border-rose-500 bg-rose-500/25 text-rose-300 animate-pulse" : "border-slate-700 bg-slate-900 text-slate-500"}`}>
                {hud.tilted ? "TILT!" : "STABLE"}
              </div>
            </div>

            {/* Plunger & Touch/Click Controls */}
            <div className="space-y-2 border-t border-slate-700 pt-2">
              {hud.inShooterLane && phase === "playing" && (
                <div>
                  <div className="flex justify-between text-[10px] text-amber-300 mb-1">
                    <span>PLUNGER POWER</span>
                    <span>{Math.round(hud.plungerPull * 100)}%</span>
                  </div>
                  <div className="h-2 bg-slate-800 border border-slate-700 mb-2">
                    <div
                      className="h-full bg-amber-400"
                      style={{ width: `${Math.round(hud.plungerPull * 100)}%` }}
                    />
                  </div>
                </div>
              )}

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onPointerDown={() => setLeftFlipper(true)}
                  onPointerUp={() => setLeftFlipper(false)}
                  onPointerLeave={() => setLeftFlipper(false)}
                  className="py-2.5 px-2 bg-sky-900/60 hover:bg-sky-800 active:bg-sky-600 border border-sky-400 text-xs font-bold text-white select-none"
                  data-testid="pinball-left-flip"
                >
                  LEFT [Z / ←]
                </button>
                <button
                  type="button"
                  onPointerDown={() => setRightFlipper(true)}
                  onPointerUp={() => setRightFlipper(false)}
                  onPointerLeave={() => setRightFlipper(false)}
                  className="py-2.5 px-2 bg-sky-900/60 hover:bg-sky-800 active:bg-sky-600 border border-sky-400 text-xs font-bold text-white select-none"
                  data-testid="pinball-right-flip"
                >
                  RIGHT [/ / →]
                </button>
              </div>

              <button
                type="button"
                onPointerDown={startPlungerCharge}
                onPointerUp={releasePlunger}
                onPointerLeave={releasePlunger}
                disabled={phase !== "playing" || !hud.inShooterLane}
                className="w-full py-2.5 px-3 bg-lime-500/20 hover:bg-lime-500/30 disabled:opacity-40 border border-lime-400 text-lime-300 text-xs font-black tracking-wider select-none"
                data-testid="pinball-launch-btn"
              >
                HOLD &amp; LAUNCH [SPACE]
              </button>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => nudgeTable(stateRef.current, (Math.random() - 0.5) * 0.75, -1, soundRef.current)}
                  disabled={phase !== "playing"}
                  className="py-1.5 px-2 bg-slate-800 hover:bg-slate-700 disabled:opacity-40 border border-slate-600 text-[11px] font-bold"
                >
                  NUDGE [↑]
                </button>
                <button
                  type="button"
                  onClick={() => setSoundEnabled((s) => !s)}
                  className="py-1.5 px-2 bg-slate-800 hover:bg-slate-700 border border-slate-600 text-[11px] font-bold inline-flex items-center justify-center gap-1"
                >
                  {soundEnabled ? <Volume2 size={12} /> : <VolumeX size={12} />}
                  {soundEnabled ? "SFX ON" : "MUTED"}
                </button>
              </div>
            </div>

            <button
              type="button"
              onClick={startNewGame}
              className="eb-btn w-full justify-center"
              data-testid="pinball-reset"
            >
              <RotateCcw size={13} /> NEW GAME
            </button>
          </aside>
        </div>
      </div>

      <Leaderboard game="pinball" refreshKey={refreshKey} />
    </div>
  );
}
