import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Play, RotateCcw, Sparkles, Volume2, VolumeX } from "lucide-react";
import Leaderboard from "@/components/games/Leaderboard";
import ScoreSubmit from "@/components/games/ScoreSubmit";
import { useAuth } from "@/context/AuthContext";
import { useGameActivity } from "@/lib/activeGame";
import {
  ALL_PINS,
  computeBowlingFrames,
  createBowlingScene,
  playBowlSfx,
  scoreBowlingGame,
} from "@/lib/bowling3d";

const BALL_COLORS = [
  { id: "house_cobalt", name: "Cobalt", hex: "#38bdf8", pattern: "solid", alt: "#0284c7" },
  { id: "house_crimson", name: "Crimson", hex: "#ef4444", pattern: "solid", alt: "#7f1d1d" },
  { id: "house_lime", name: "Lime", hex: "#84cc16", pattern: "solid", alt: "#14532d" },
];

export default function Bowling() {
  const { user, items } = useAuth();
  const canvasRef = useRef(null);
  const engineRef = useRef(null);
  const rafRef = useRef(0);
  const nextTimerRef = useRef(null);

  const rifRef = useRef(0);
  const rollsRef = useRef([]);
  const frameRef = useRef(1);
  const strikeStreakRef = useRef(0);
  const standingRef = useRef([...ALL_PINS]);
  const soundRef = useRef(true);

  const aimAngleRef = useRef(0);
  const aimDirRef = useRef(1);
  const powerRef = useRef(0.6);
  const powDirRef = useRef(1);
  const phaseRef = useRef("idle");

  const [phase, setPhase] = useState("idle"); // idle | aim | power | roll | over
  const [rolls, setRolls] = useState([]);
  const [frame, setFrame] = useState(1);
  const [standing, setStanding] = useState([...ALL_PINS]);
  const [laneX, setLaneX] = useState(0);
  const [spin, setSpin] = useState(0);
  const [selectedBallId, setSelectedBallId] = useState(() => user?.equipped?.bowling_ball || "bowling_ball_default");
  const [selectedPinsId, setSelectedPinsId] = useState(() => user?.equipped?.bowling_pins || "bowling_pins_default");
  const [aimUi, setAimUi] = useState(0);
  const [powerUi, setPowerUi] = useState(60);
  const [callout, setCallout] = useState("");
  const [msg, setMsg] = useState("");
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [refreshKey, setRefreshKey] = useState(0);
  const [roundId, setRoundId] = useState(1);

  const ownedBalls = useMemo(() => {
    const ownedSet = new Set(user?.inventory || []);
    const catalogBalls = (items || []).filter(
      (i) => i.slot === "bowling_ball" && (i.price === 0 || ownedSet.has(i.id))
    );
    if (catalogBalls.length > 0) return catalogBalls;
    return BALL_COLORS.map((b) => ({ id: b.id, name: b.name, value: b.hex, pattern: b.pattern, alt: b.alt }));
  }, [items, user]);

  const ownedPins = useMemo(() => {
    const ownedSet = new Set(user?.inventory || []);
    const catalogPins = (items || []).filter(
      (i) => i.slot === "bowling_pins" && (i.price === 0 || ownedSet.has(i.id))
    );
    if (catalogPins.length > 0) return catalogPins;
    return [{ id: "bowling_pins_default", name: "Classic Maple", value: "#fafaf7", alt: "#dc2626", pattern: "stripes" }];
  }, [items, user]);

  useEffect(() => {
    if (user?.equipped?.bowling_ball) setSelectedBallId(user.equipped.bowling_ball);
    if (user?.equipped?.bowling_pins) setSelectedPinsId(user.equipped.bowling_pins);
  }, [user?.equipped?.bowling_ball, user?.equipped?.bowling_pins]);

  const activeBall = useMemo(
    () => ownedBalls.find((b) => b.id === selectedBallId) || ownedBalls[0],
    [ownedBalls, selectedBallId]
  );
  const activePins = useMemo(
    () => ownedPins.find((p) => p.id === selectedPinsId) || ownedPins[0],
    [ownedPins, selectedPinsId]
  );

  useGameActivity("bowling", ["aim", "power", "roll"].includes(phase));

  useEffect(() => {
    phaseRef.current = phase;
  }, [phase]);

  useEffect(() => {
    soundRef.current = soundEnabled;
  }, [soundEnabled]);

  const total = useMemo(() => scoreBowlingGame(rolls), [rolls]);
  const frameCells = useMemo(() => computeBowlingFrames(rolls), [rolls]);

  // Mount Three.js 3D pro alley engine
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const engine = createBowlingScene(canvas);
    engineRef.current = engine;
    engine.resetRack(ALL_PINS, false);
    if (activeBall) {
      engine.setBallStyle({ color: activeBall.value, pattern: activeBall.pattern, alt: activeBall.alt });
    }
    if (activePins) {
      engine.setPinStyle({ color: activePins.value, stripeColor: activePins.alt || "#dc2626", pattern: activePins.pattern });
    }

    const ro = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const w = Math.max(300, Math.round(entry.contentRect.width));
        const h = Math.max(260, Math.round(entry.contentRect.height));
        engine.resize(w, h);
      }
    });
    ro.observe(canvas);

    return () => {
      ro.disconnect();
      cancelAnimationFrame(rafRef.current);
      clearTimeout(nextTimerRef.current);
      engine.dispose();
      engineRef.current = null;
    };
  }, []);

  // Update guide, ball style & pin style whenever player switches equipment or stance
  useEffect(() => {
    const engine = engineRef.current;
    if (!engine) return;
    if (activeBall) {
      engine.setBallStyle({ color: activeBall.value, pattern: activeBall.pattern, alt: activeBall.alt });
    }
    if (activePins) {
      engine.setPinStyle({ color: activePins.value, stripeColor: activePins.alt || "#dc2626", pattern: activePins.pattern });
    }
    if (phase === "aim" || phase === "power" || phase === "idle") {
      engine.setAimGuide(laneX, aimAngleRef.current, spin, phase === "aim" || phase === "power");
    }
  }, [laneX, spin, activeBall, activePins, phase]);

  const tickMeter = useCallback(() => {
    const p = phaseRef.current;
    const engine = engineRef.current;
    if (p === "aim") {
      aimAngleRef.current += aimDirRef.current * 0.0058;
      if (aimAngleRef.current > 0.22) {
        aimAngleRef.current = 0.22;
        aimDirRef.current = -1;
      } else if (aimAngleRef.current < -0.22) {
        aimAngleRef.current = -0.22;
        aimDirRef.current = 1;
      }
      setAimUi(Math.round((aimAngleRef.current / 0.22) * 100));
      engine?.setAimGuide(laneX, aimAngleRef.current, spin, true);
      rafRef.current = requestAnimationFrame(tickMeter);
    } else if (p === "power") {
      powerRef.current += powDirRef.current * 0.022;
      if (powerRef.current >= 1) {
        powerRef.current = 1;
        powDirRef.current = -1;
      } else if (powerRef.current <= 0.2) {
        powerRef.current = 0.2;
        powDirRef.current = 1;
      }
      setPowerUi(Math.round(powerRef.current * 100));
      rafRef.current = requestAnimationFrame(tickMeter);
    }
  }, [laneX, spin]);

  const beginRollPhase = useCallback((keepStanding, sweep = false) => {
    standingRef.current = keepStanding;
    setStanding(keepStanding);
    aimAngleRef.current = 0;
    aimDirRef.current = 1;
    powerRef.current = 0.25;
    powDirRef.current = 1;
    setAimUi(0);
    setPowerUi(25);
    setCallout("");
    setMsg("");
    engineRef.current?.resetRack(keepStanding, sweep);
    engineRef.current?.setAimGuide(laneX, 0, spin, true);
    phaseRef.current = "aim";
    setPhase("aim");
    cancelAnimationFrame(rafRef.current);
    rafRef.current = requestAnimationFrame(tickMeter);
  }, [laneX, spin, tickMeter]);

  // Keep aim guide synced with laneX/spin during live aim sweep
  const laneSpinRef = useRef({ laneX, spin });
  useEffect(() => {
    laneSpinRef.current = { laneX, spin };
  }, [laneX, spin]);

  const launchRoll = useCallback(async () => {
    const engine = engineRef.current;
    if (!engine) return;
    cancelAnimationFrame(rafRef.current);
    phaseRef.current = "roll";
    setPhase("roll");
    engine.setAimGuide(laneSpinRef.current.laneX, aimAngleRef.current, laneSpinRef.current.spin, false);
    playBowlSfx("roll", soundRef.current);

    const outcome = await engine.roll({
      laneX: laneSpinRef.current.laneX,
      aimAngle: aimAngleRef.current,
      power: powerRef.current,
      spin: laneSpinRef.current.spin,
      seed: Math.floor(Math.random() * 1e9),
      ballColor: activeBall?.value || "#38bdf8",
      ballPattern: activeBall?.pattern || "solid",
      ballAlt: activeBall?.alt || "#ffffff",
    });

    if (outcome.gutter) {
      playBowlSfx("gutter", soundRef.current);
    } else if (outcome.knocked > 0) {
      playBowlSfx("hit", soundRef.current);
    }

    const nextRolls = [...rollsRef.current, outcome.knocked];
    rollsRef.current = nextRolls;
    setRolls(nextRolls);
    standingRef.current = outcome.standingAfter;
    setStanding(outcome.standingAfter);

    rifRef.current += 1;
    const n = rifRef.current;

    if (outcome.gutter) {
      strikeStreakRef.current = 0;
      setCallout("GUTTER!");
      setMsg("Gutter ball!");
    } else if (outcome.knocked === 10 && n === 1) {
      strikeStreakRef.current += 1;
      playBowlSfx("strike", soundRef.current);
      const label =
        strikeStreakRef.current >= 3
          ? "TURKEY!!"
          : strikeStreakRef.current === 2
          ? "DOUBLE!"
          : "STRIKE!";
      setCallout(label);
      setMsg(label);
    } else if (outcome.standingAfter.length === 0) {
      strikeStreakRef.current = 0;
      playBowlSfx("spare", soundRef.current);
      setCallout("SPARE!");
      setMsg("SPARE!");
    } else {
      strikeStreakRef.current = 0;
      setCallout(`${outcome.knocked} PINS`);
      setMsg(`${outcome.knocked} pin${outcome.knocked === 1 ? "" : "s"} down`);
    }

    clearTimeout(nextTimerRef.current);
    nextTimerRef.current = setTimeout(() => {
      if (frameRef.current < 10) {
        if (outcome.knocked === 10 || n === 2) {
          rifRef.current = 0;
          frameRef.current += 1;
          setFrame(frameRef.current);
          beginRollPhase([...ALL_PINS], true);
        } else {
          beginRollPhase(outcome.standingAfter, false);
        }
        return;
      }
      // 10th frame bonus roll logic
      const tenth = nextRolls.slice(nextRolls.length - n);
      const bonus = tenth[0] === 10 || (n >= 2 && tenth[0] + tenth[1] === 10);
      if (n === 1 || (n === 2 && bonus)) {
        const cleared = outcome.standingAfter.length === 0;
        beginRollPhase(cleared ? [...ALL_PINS] : outcome.standingAfter, cleared);
      } else {
        phaseRef.current = "over";
        setPhase("over");
      }
    }, 1050);
  }, [activeBall, beginRollPhase]);

  const tap = useCallback(() => {
    if (phaseRef.current === "aim") {
      phaseRef.current = "power";
      setPhase("power");
      powerRef.current = 0.25;
      powDirRef.current = 1;
      setPowerUi(25);
      cancelAnimationFrame(rafRef.current);
      rafRef.current = requestAnimationFrame(tickMeter);
    } else if (phaseRef.current === "power") {
      launchRoll();
    }
  }, [launchRoll, tickMeter]);

  const start = useCallback(() => {
    clearTimeout(nextTimerRef.current);
    cancelAnimationFrame(rafRef.current);
    rollsRef.current = [];
    frameRef.current = 1;
    rifRef.current = 0;
    strikeStreakRef.current = 0;
    setRolls([]);
    setFrame(1);
    setStanding([...ALL_PINS]);
    setLaneX(0);
    setSpin(0);
    setCallout("");
    setMsg("");
    setRoundId((r) => r + 1);
    beginRollPhase([...ALL_PINS], true);
  }, [beginRollPhase]);

  useEffect(() => {
    const onKey = (e) => {
      const tag = document.activeElement?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA") return;
      if (e.code === "Space" && ["aim", "power"].includes(phaseRef.current)) {
        e.preventDefault();
        tap();
      } else if (phaseRef.current === "aim") {
        if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") {
          e.preventDefault();
          setLaneX((x) => Math.max(-0.52, Number((x - 0.06).toFixed(2))));
        } else if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") {
          e.preventDefault();
          setLaneX((x) => Math.min(0.52, Number((x + 0.06).toFixed(2))));
        }
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [tap]);

  return (
    <div className="eb-game" data-testid="game-bowling">
      <div className="eb-game-main">
        <div className="eb-hud">
          <span className="eb-hud-item">
            FRAME <b data-testid="bowling-frame">{Math.min(frame, 10)}/10</b>
          </span>
          <span className="eb-hud-item">
            SCORE <b data-testid="bowling-score">{total}</b>
          </span>
          <span className="eb-hud-item hot">
            PINS <b data-testid="bowling-pins">{standing.length}</b>
          </span>
          <span className="eb-hud-item" style={{ color: "var(--eb-cyan)" }}>
            <Sparkles size={12} /> 3D PRO ALLEY
          </span>
        </div>

        {/* Pro 10-Frame Scoreboard */}
        <div
          className="grid grid-cols-10 gap-1 mb-2 p-1.5 rounded border"
          style={{ borderColor: "var(--eb-line)", background: "rgba(9,13,26,0.9)" }}
          data-testid="bowling-scoreboard"
        >
          {frameCells.map((fc, idx) => {
            const isCur = idx + 1 === Math.min(frame, 10) && phase !== "over" && phase !== "idle";
            const fmtRoll = (v, prev = null, isSecond = false) => {
              if (v === null) return "";
              if (v === 10 && !isSecond) return "X";
              if (isSecond && prev !== null && prev < 10 && prev + v === 10) return "/";
              if (isSecond && v === 10) return "X";
              if (v === 0) return "-";
              return String(v);
            };
            return (
              <div
                key={idx}
                className="flex flex-col rounded overflow-hidden text-center font-mono"
                style={{
                  border: isCur ? "1px solid var(--eb-lime)" : "1px solid rgba(255,255,255,0.12)",
                  background: isCur ? "rgba(182,255,0,0.08)" : "rgba(255,255,255,0.02)",
                }}
              >
                <div className="text-[9px] opacity-60 py-0.5 border-b border-white/10">{idx + 1}</div>
                <div className={`grid ${idx === 9 ? "grid-cols-3" : "grid-cols-2"} text-[10px] leading-tight py-0.5`}>
                  <span>{fc.isStrike && idx < 9 ? "" : fmtRoll(fc.r1)}</span>
                  <span style={{ color: fc.isStrike || fc.isSpare ? "var(--eb-lime)" : undefined }}>
                    {fc.isStrike && idx < 9 ? "X" : fmtRoll(fc.r2, fc.r1, true)}
                  </span>
                  {idx === 9 && <span>{fmtRoll(fc.r3, fc.r2, fc.r2 !== 10)}</span>}
                </div>
                <div className="text-[11px] font-bold py-0.5 text-white min-h-[18px]">
                  {fc.cum !== null ? fc.cum : ""}
                </div>
              </div>
            );
          })}
        </div>

        <div
          className="eb-canvas-wrap"
          style={{ width: "100%", maxWidth: 740, position: "relative" }}
        >
          <canvas
            ref={canvasRef}
            onClick={() => ["aim", "power"].includes(phase) && tap()}
            className="eb-canvas"
            style={{ width: "100%", height: 390, display: "block", cursor: ["aim", "power"].includes(phase) ? "pointer" : "default" }}
            data-testid="bowling-canvas"
          />

          {/* Live Aim / Power HUD bars inside stage */}
          {["aim", "power"].includes(phase) && (
            <div
              className="pointer-events-none flex flex-col gap-1.5 px-3 py-2"
              style={{
                position: "absolute",
                left: 10,
                right: 10,
                bottom: 10,
                background: "rgba(6, 10, 20, 0.88)",
                border: "1px solid rgba(56, 189, 248, 0.45)",
                borderRadius: 8,
              }}
            >
              <div className="flex items-center justify-between text-[11px] font-mono font-bold">
                <span style={{ color: phase === "aim" ? "var(--eb-lime)" : "var(--eb-magenta)" }}>
                  {phase === "aim"
                    ? "PRESS [SPACE] TO SET BALL DIRECTION · A/D OR ◀▶ TO MOVE BALL"
                    : "PRESS [SPACE] TO SET POWER & THROW!"}
                </span>
              </div>
              <div className="flex items-center justify-between gap-3">
                <div className="flex-1">
                  <div className="flex justify-between text-[10px] font-mono mb-1">
                    <span style={{ color: phase === "aim" ? "var(--eb-lime)" : "var(--eb-muted)" }}>
                      DIRECTION {aimUi > 0 ? `+${aimUi}` : aimUi}°
                    </span>
                    <span>SPIN {spin > 0 ? `+${Math.round(spin * 100)}% R` : spin < 0 ? `${Math.round(spin * 100)}% L` : "STRAIGHT"}</span>
                  </div>
                  <div className="h-2 rounded-full bg-slate-800 relative overflow-hidden">
                    <div
                      className="absolute top-0 bottom-0 w-2 rounded-full"
                      style={{
                        left: `calc(${50 + aimUi * 0.46}% - 4px)`,
                        background: "var(--eb-lime)",
                        boxShadow: "0 0 8px var(--eb-lime)",
                      }}
                    />
                  </div>
                </div>
                <div className="w-36">
                  <div className="flex justify-between text-[10px] font-mono mb-1">
                    <span style={{ color: phase === "power" ? "var(--eb-magenta)" : "var(--eb-muted)" }}>POWER</span>
                    <b>{powerUi}%</b>
                  </div>
                  <div className="h-2 rounded-full bg-slate-800 overflow-hidden">
                    <div
                      className="h-full transition-none"
                      style={{
                        width: `${powerUi}%`,
                        background: "linear-gradient(90deg, #38bdf8, #b6ff00, #ff2fb9)",
                      }}
                    />
                  </div>
                </div>
              </div>
            </div>
          )}

          {callout && phase === "roll" && (
            <div
              className="pointer-events-none flex items-center justify-center"
              style={{ position: "absolute", inset: 0 }}
            >
              <div
                className="px-6 py-2.5 rounded-lg text-2xl font-black tracking-widest uppercase"
                style={{
                  background: "rgba(9,13,26,0.88)",
                  border: "2px solid var(--eb-lime)",
                  color: "var(--eb-lime)",
                  textShadow: "0 0 18px rgba(182,255,0,0.6)",
                }}
              >
                {callout}
              </div>
            </div>
          )}

          {phase === "idle" && (
            <div className="eb-canvas-overlay" style={{ backdropFilter: "none", background: "rgba(6, 9, 18, 0.86)" }}>
              <div className="eb-ov-title">3D PRO BOWLING</div>
              <p>use A/D or ◀▶ to position · press SPACE to set ball direction, then SPACE again to throw</p>
              <button className="eb-btn" onClick={start} data-testid="bowling-start">
                <Play size={14} /> START MATCH
              </button>
            </div>
          )}

          {phase === "over" && (
            <div
              className="eb-canvas-overlay"
              style={{ backdropFilter: "none", background: "rgba(6, 9, 18, 0.9)" }}
              data-testid="bowling-overlay"
            >
              <div className="eb-ov-title">{total} PTS</div>
              <p className="text-xs opacity-80">
                {total >= 200 ? "Pro Legend Series!" : total >= 140 ? "Great game on the lanes!" : "Keep dialing in that pocket hook!"}
              </p>
              <ScoreSubmit
                game="bowling"
                score={total}
                won={total >= 140}
                roundKey={roundId}
                onSaved={() => setRefreshKey((k) => k + 1)}
              />
              <button className="eb-btn" onClick={start} data-testid="bowling-again">
                <RotateCcw size={14} /> PLAY AGAIN
              </button>
            </div>
          )}
        </div>

        {/* Stance, Hook Spin, Ball Style, Pins & Action Controls */}
        <div className="eb-controls flex-wrap mt-2">
          {["aim", "power", "roll"].includes(phase) && (
            <button className="eb-btn" onClick={tap} disabled={phase === "roll"} data-testid="bowling-lock">
              {phase === "aim" ? "SET DIRECTION [SPACE]" : phase === "power" ? "THROW BALL [SPACE]" : "ROLLING…"}
            </button>
          )}

          {phase === "aim" && (
            <div className="inline-flex items-center gap-1">
              <button
                type="button"
                className="eb-toggle"
                onClick={() => setLaneX((x) => Math.max(-0.52, Number((x - 0.08).toFixed(2))))}
                aria-label="Move stance left"
              >
                <ChevronLeft size={14} /> LEFT
              </button>
              <button
                type="button"
                className="eb-toggle"
                onClick={() => setLaneX((x) => Math.min(0.52, Number((x + 0.08).toFixed(2))))}
                aria-label="Move stance right"
              >
                RIGHT <ChevronRight size={14} />
              </button>
            </div>
          )}

          <label className="inline-flex items-center gap-2 text-xs font-mono px-2 py-1 rounded border border-white/10">
            <span>HOOK</span>
            <input
              type="range"
              min="-1"
              max="1"
              step="0.05"
              value={spin}
              disabled={phase === "roll"}
              onChange={(e) => setSpin(Number(e.target.value))}
              style={{ width: 78 }}
            />
          </label>

          <label className="inline-flex items-center gap-1.5 text-xs font-mono px-2 py-1 rounded border border-white/10">
            <span className="text-[10px] opacity-75">BALL</span>
            <select
              className="bg-transparent text-xs font-bold outline-none"
              value={activeBall?.id || ""}
              disabled={phase === "roll"}
              onChange={(e) => setSelectedBallId(e.target.value)}
              data-testid="bowling-ball-select"
            >
              {ownedBalls.map((b) => (
                <option key={b.id} value={b.id} style={{ color: "#111827" }}>
                  {b.name}
                </option>
              ))}
            </select>
          </label>

          <label className="inline-flex items-center gap-1.5 text-xs font-mono px-2 py-1 rounded border border-white/10">
            <span className="text-[10px] opacity-75">PINS</span>
            <select
              className="bg-transparent text-xs font-bold outline-none"
              value={activePins?.id || ""}
              disabled={phase === "roll"}
              onChange={(e) => setSelectedPinsId(e.target.value)}
              data-testid="bowling-pins-select"
            >
              {ownedPins.map((p) => (
                <option key={p.id} value={p.id} style={{ color: "#111827" }}>
                  {p.name}
                </option>
              ))}
            </select>
          </label>

          <button
            type="button"
            className={`eb-toggle ${soundEnabled ? "on" : ""}`}
            onClick={() => setSoundEnabled((s) => !s)}
          >
            {soundEnabled ? <Volume2 size={13} /> : <VolumeX size={13} />}
          </button>

          <button className="eb-btn" onClick={start} data-testid="bowling-reset">
            <RotateCcw size={14} /> RESET
          </button>

          {msg && (
            <span className="eb-bowl-msg" data-testid="bowling-msg">
              {msg}
            </span>
          )}
        </div>
        <div className="text-[11px] font-mono opacity-80 mt-1">
          Controls: A/D or ◀▶ positions the ball · press <b>SPACE</b> to set which direction the bowling ball goes from, then <b>SPACE</b> again to throw!
        </div>
      </div>
      <Leaderboard game="bowling" refreshKey={refreshKey} />
    </div>
  );
}
