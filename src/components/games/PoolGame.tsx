import { useCallback, useEffect, useRef, useState } from "react";
import { Play, RotateCcw, Volume2, VolumeX, Zap } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import ScoreSubmit from "@/components/games/ScoreSubmit";
import Leaderboard from "@/components/games/Leaderboard";
import { useGameActivity } from "@/lib/activeGame";
import {
  BALL_COLORS,
  BALL_R,
  POCKETS,
  VH,
  VW,
  createRack,
  drawPoolTable,
  findSafeCueSpot,
  stepPoolPhysics,
  tableStyleFromItem,
  type Ball,
} from "@/lib/poolEngine";

export default function PoolGame() {
  const { skinItem } = useAuth();
  const equippedCue = skinItem("pool_cue", "pool_cue_default");
  const equippedTable = skinItem("pool_table", "pool_table_default");

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [phase, setPhase] = useState<"idle" | "playing" | "over">("idle");
  useGameActivity("pool", phase === "playing");
  const [pottedBalls, setPottedBalls] = useState<number[]>([]);
  const [score, setScore] = useState(0);
  const [power, setPower] = useState(55);
  const [charging, setCharging] = useState(false);
  const [gameMode, setGameMode] = useState<"solo" | "cpu">("solo");
  const [turn, setTurn] = useState<"player" | "cpu">("player");
  const [ballsMoving, setBallsMoving] = useState(false);
  const [statusMsg, setStatusMsg] = useState("break the rack! hold mouse down to charge power");
  const [gameResult, setGameResult] = useState<"win" | "loss" | null>(null);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [refreshKey, setRefreshKey] = useState(0);

  const audioCtxRef = useRef<AudioContext | null>(null);
  const cpuTimerRef = useRef<number | null>(null);
  const ballsRef = useRef<Ball[]>(createRack());

  const stateRef = useRef({
    phase: "idle" as "idle" | "playing" | "over",
    gameMode: "solo" as "solo" | "cpu",
    turn: "player" as "player" | "cpu",
    soundEnabled: true,
    angle: 0,
    power: 55,
    charging: false,
    chargeStart: 0,
    ballsMoving: false,
    shotPottedAny: false,
    scratchOnShot: false,
    eightPottedOnShot: false,
    pottedCount: 0,
    equippedCue,
    activeTableItem: equippedTable,
  });

  useEffect(() => { stateRef.current.phase = phase; }, [phase]);
  useEffect(() => { stateRef.current.gameMode = gameMode; }, [gameMode]);
  useEffect(() => { stateRef.current.soundEnabled = soundEnabled; }, [soundEnabled]);
  useEffect(() => { stateRef.current.equippedCue = equippedCue; }, [equippedCue]);
  useEffect(() => { stateRef.current.activeTableItem = equippedTable; }, [equippedTable]);

  useEffect(() => () => {
    if (cpuTimerRef.current !== null) window.clearTimeout(cpuTimerRef.current);
  }, []);

  const playSound = useCallback((type: "hit" | "clack" | "cushion" | "pocket" | "scratch") => {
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
        osc.type = "sine";
        osc.frequency.setValueAtTime(320, now);
        osc.frequency.exponentialRampToValueAtTime(70, now + 0.08);
        gain.gain.setValueAtTime(0.28, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
        osc.start(now);
        osc.stop(now + 0.08);
      } else if (type === "clack") {
        osc.type = "triangle";
        osc.frequency.setValueAtTime(450, now);
        osc.frequency.exponentialRampToValueAtTime(120, now + 0.05);
        gain.gain.setValueAtTime(0.2, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
        osc.start(now);
        osc.stop(now + 0.05);
      } else if (type === "cushion") {
        osc.type = "sine";
        osc.frequency.setValueAtTime(140, now);
        osc.frequency.exponentialRampToValueAtTime(50, now + 0.07);
        gain.gain.setValueAtTime(0.16, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
        osc.start(now);
        osc.stop(now + 0.07);
      } else if (type === "pocket") {
        osc.type = "sine";
        osc.frequency.setValueAtTime(260, now);
        osc.frequency.exponentialRampToValueAtTime(90, now + 0.18);
        gain.gain.setValueAtTime(0.3, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
        osc.start(now);
        osc.stop(now + 0.18);
      } else {
        osc.type = "sawtooth";
        osc.frequency.setValueAtTime(180, now);
        osc.frequency.exponentialRampToValueAtTime(40, now + 0.25);
        gain.gain.setValueAtTime(0.18, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
        osc.start(now);
        osc.stop(now + 0.25);
      }
    } catch {
      // AudioContext unavailable
    }
  }, []);

  const shootWithAngleAndPower = useCallback((angle: number, shotPower: number) => {
    const s = stateRef.current;
    if (s.phase !== "playing" || s.ballsMoving) return;
    const cueBall = ballsRef.current.find((b) => b.id === 0);
    if (!cueBall || cueBall.potted) return;

    const clamped = Math.max(10, Math.min(100, shotPower));
    const shotSpeed = (clamped / 100) * 24 + 4;
    cueBall.vx = Math.cos(angle) * shotSpeed;
    cueBall.vy = Math.sin(angle) * shotSpeed;

    s.ballsMoving = true;
    s.charging = false;
    s.shotPottedAny = false;
    s.scratchOnShot = false;
    s.eightPottedOnShot = false;
    setCharging(false);
    setBallsMoving(true);
    playSound("hit");
  }, [playSound]);

  const shoot = useCallback(() => {
    if (stateRef.current.turn !== "player") return;
    shootWithAngleAndPower(stateRef.current.angle, stateRef.current.power);
  }, [shootWithAngleAndPower]);

  const triggerCpuShot = useCallback(() => {
    if (cpuTimerRef.current !== null) window.clearTimeout(cpuTimerRef.current);
    cpuTimerRef.current = window.setTimeout(() => {
      const s = stateRef.current;
      if (s.phase !== "playing" || s.turn !== "cpu" || s.ballsMoving) return;
      const cue = ballsRef.current.find((b) => b.id === 0);
      if (!cue || cue.potted) return;

      const objectBalls = ballsRef.current.filter((b) => b.id > 0 && b.id !== 8 && !b.potted);
      const targets = objectBalls.length > 0
        ? objectBalls
        : ballsRef.current.filter((b) => b.id === 8 && !b.potted);
      if (targets.length === 0) return;

      let bestAngle = 0;
      let bestScore = -Infinity;
      for (const b of targets) {
        for (const p of POCKETS) {
          const toPktX = p.x - b.x;
          const toPktY = p.y - b.y;
          const pktDist = Math.hypot(toPktX, toPktY);
          const ghostX = b.x - (toPktX / (pktDist || 1)) * (BALL_R * 2);
          const ghostY = b.y - (toPktY / (pktDist || 1)) * (BALL_R * 2);
          const toGhostX = ghostX - cue.x;
          const toGhostY = ghostY - cue.y;
          const cueDist = Math.hypot(toGhostX, toGhostY);
          const dot = ((toGhostX / (cueDist || 1)) * (toPktX / (pktDist || 1))) +
                      ((toGhostY / (cueDist || 1)) * (toPktY / (pktDist || 1)));
          const quality = dot * 100 - pktDist * 0.1 - cueDist * 0.05;
          if (quality > bestScore) {
            bestScore = quality;
            bestAngle = Math.atan2(ghostY - cue.y, ghostX - cue.x);
          }
        }
      }

      const jitter = (Math.random() - 0.5) * 0.06;
      s.angle = bestAngle + jitter;
      shootWithAngleAndPower(s.angle, 62 + Math.random() * 20);
    }, 650);
  }, [shootWithAngleAndPower]);

  const startNewRack = useCallback((beginPlaying = true) => {
    if (cpuTimerRef.current !== null) window.clearTimeout(cpuTimerRef.current);
    ballsRef.current = createRack();
    const s = stateRef.current;
    s.ballsMoving = false;
    s.charging = false;
    s.turn = "player";
    s.angle = 0;
    s.shotPottedAny = false;
    s.scratchOnShot = false;
    s.eightPottedOnShot = false;
    s.pottedCount = 0;
    s.phase = beginPlaying ? "playing" : "idle";
    setPhase(beginPlaying ? "playing" : "idle");
    setCharging(false);
    setPottedBalls([]);
    setScore(0);
    setTurn("player");
    setBallsMoving(false);
    setGameResult(null);
    setStatusMsg("hold mouse down to charge shot power!");
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = document.activeElement?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA") return;
      if (e.code === "Space") {
        e.preventDefault();
        if (stateRef.current.phase === "idle") startNewRack(true);
        else shoot();
      }
    };
    const onWinUp = () => {
      if (stateRef.current.charging) {
        shoot();
      }
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("pointerup", onWinUp);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("pointerup", onWinUp);
    };
  }, [shoot, startNewRack]);

  useEffect(() => {
    let animId = 0;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let lastShownPower = stateRef.current.power;

    const loop = () => {
      animId = requestAnimationFrame(loop);
      const s = stateRef.current;
      const balls = ballsRef.current;

      // Update hold-to-charge power smoothly while mouse/pointer is held down
      if (s.charging && s.phase === "playing" && !s.ballsMoving && s.turn === "player") {
        const heldSec = (performance.now() - s.chargeStart) / 1000;
        // Triangle wave between 10% and 100% (~1.25s from min to max)
        const cycle = (heldSec * 0.8) % 2;
        const frac = cycle <= 1 ? cycle : 2 - cycle;
        const newPower = Math.round(10 + frac * 90);
        s.power = newPower;
        if (newPower !== lastShownPower) {
          lastShownPower = newPower;
          setPower(newPower);
        }
      }

      const { anyMoving, newlyPotted } = stepPoolPhysics(balls, (ev) => {
        playSound(ev);
      });

      if (newlyPotted.length > 0) {
        for (const id of newlyPotted) {
          if (id === 0) {
            s.scratchOnShot = true;
          } else {
            s.shotPottedAny = true;
            s.pottedCount += 1;
            setPottedBalls((prev) => [...prev, id]);
            setScore(s.pottedCount);
            if (id === 8) s.eightPottedOnShot = true;
          }
        }
      }

      if (s.ballsMoving && !anyMoving) {
        s.ballsMoving = false;
        setBallsMoving(false);

        const remainingNonEight = balls.some((b) => b.id > 0 && b.id !== 8 && !b.potted);

        if (s.eightPottedOnShot) {
          const won = !s.scratchOnShot && !remainingNonEight && (s.gameMode === "solo" || s.turn === "player");
          s.phase = "over";
          setPhase("over");
          setGameResult(won ? "win" : "loss");
          setStatusMsg(
            s.scratchOnShot
              ? "scratched on the 8-ball!"
              : remainingNonEight
              ? "8-ball potted too early!"
              : s.turn === "cpu"
              ? "cpu sunk the 8-ball!"
              : "8-ball sunk! rack cleared!"
          );
        } else {
          const cue = balls.find((b) => b.id === 0);
          if (cue && cue.potted) {
            const spot = findSafeCueSpot(balls);
            cue.potted = false;
            cue.x = spot.x;
            cue.y = spot.y;
            cue.vx = 0;
            cue.vy = 0;
          }

          if (s.gameMode === "cpu") {
            const keepTurn = s.shotPottedAny && !s.scratchOnShot;
            const nextTurn = keepTurn ? s.turn : s.turn === "player" ? "cpu" : "player";
            s.turn = nextTurn;
            setTurn(nextTurn);
            setStatusMsg(
              s.scratchOnShot
                ? `scratch! ${nextTurn === "cpu" ? "cpu" : "your"} turn`
                : nextTurn === "cpu"
                ? "cpu is lining up a shot..."
                : "your shot! hold mouse to charge"
            );
            if (nextTurn === "cpu") triggerCpuShot();
          } else {
            setStatusMsg(
              s.scratchOnShot
                ? "scratch! cue ball spotted in kitchen"
                : remainingNonEight
                ? "hold mouse down to charge cue power · release to shoot"
                : "only the 8-ball left — sink it to win!"
            );
          }
        }
      }

      const theme = tableStyleFromItem(s.activeTableItem);
      drawPoolTable(ctx, theme, balls, {
        show: !s.ballsMoving && s.phase === "playing" && s.turn === "player",
        angle: s.angle,
        power: s.power,
        charging: s.charging,
        cueSkin: s.equippedCue,
      });
    };

    animId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(animId);
  }, [playSound, triggerCpuShot]);

  const updateAimFromPointer = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const s = stateRef.current;
    if (s.phase !== "playing" || s.ballsMoving || s.turn !== "player") return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const mouseX = ((e.clientX - rect.left) * VW) / rect.width;
    const mouseY = ((e.clientY - rect.top) * VH) / rect.height;
    const cue = ballsRef.current.find((b) => b.id === 0);
    if (!cue || cue.potted) return;
    s.angle = Math.atan2(mouseY - cue.y, mouseX - cue.x);
  };

  return (
    <div className="eb-game wide" data-testid="game-pool">
      <div className="eb-game-main">
        <div className="eb-hud">
          <span className="eb-hud-item">
            POTTED <b data-testid="pool-score">{score}/15</b>
          </span>
          <span className={`eb-hud-item ${turn === "cpu" ? "hot" : ""}`}>
            TURN <b>{gameMode === "cpu" ? (turn === "player" ? "YOU" : "CPU") : "SOLO"}</b>
          </span>
          <span className={`eb-hud-item ${charging ? "hot" : ""}`}>
            POWER <b data-testid="pool-power">{power}%</b>
          </span>
          <span className="eb-hud-item">
            CUE <b>{(equippedCue?.name || "Classic Maple Cue").toUpperCase()}</b>
          </span>
        </div>

        <div className="eb-game-subbar">
          <div className="eb-game-subbar-group">
            <span>MODE:</span>
            <button
              className={`eb-toggle ${gameMode === "solo" ? "on" : ""}`}
              onClick={() => {
                setGameMode("solo");
                stateRef.current.gameMode = "solo";
                startNewRack(phase !== "idle");
              }}
            >
              SOLO CLEAR
            </button>
            <button
              className={`eb-toggle ${gameMode === "cpu" ? "on" : ""}`}
              onClick={() => {
                setGameMode("cpu");
                stateRef.current.gameMode = "cpu";
                startNewRack(phase !== "idle");
              }}
            >
              VS CPU
            </button>
          </div>

          <div className="eb-game-subbar-group">
            <span>TABLE:</span>
            <b style={{ color: "var(--eb-lime)" }}>{(equippedTable?.name || "Tournament Blue Felt").toUpperCase()}</b>
          </div>
        </div>

        <div className="eb-canvas-wrap" style={{ width: "100%" }}>
          <canvas
            ref={canvasRef}
            width={VW}
            height={VH}
            onPointerDown={(e) => {
              const s = stateRef.current;
              if (s.phase !== "playing" || s.ballsMoving || s.turn !== "player") return;
              updateAimFromPointer(e);
              s.charging = true;
              s.chargeStart = performance.now();
              s.power = 10;
              setPower(10);
              setCharging(true);
            }}
            onPointerMove={(e) => {
              // Keep aim locked while holding mouse to charge so release stays accurate!
              if (!stateRef.current.charging) {
                updateAimFromPointer(e);
              }
            }}
            onPointerUp={() => {
              if (stateRef.current.charging) {
                shoot();
              }
            }}
            className="eb-canvas"
            style={{ width: "100%", height: "auto", cursor: charging ? "grabbing" : "crosshair", touchAction: "none" }}
            data-testid="pool-canvas"
          />

          {phase !== "playing" && (
            <div className="eb-canvas-overlay" data-testid="pool-overlay">
              {phase === "idle" && (
                <>
                  <div className="eb-ov-title">8-BALL POOL</div>
                  <p>aim with mouse · hold mouse button down to charge cue power · release to shoot</p>
                  <button className="eb-btn" onClick={() => startNewRack(true)} data-testid="pool-start">
                    <Play size={14} /> START
                  </button>
                </>
              )}

              {phase === "over" && (
                <>
                  <div className="eb-ov-title">{gameResult === "win" ? "8-BALL VICTORY" : "FOUL / LOSS"}</div>
                  <p>{statusMsg} · balls potted: <b>{score}</b></p>
                  <ScoreSubmit
                    game="pool"
                    score={score}
                    allowSave={gameResult === "win" && score > 0}
                    won={gameResult === "win"}
                    onSaved={() => setRefreshKey((k) => k + 1)}
                  />
                  <button className="eb-btn" onClick={() => startNewRack(true)} data-testid="pool-restart">
                    <RotateCcw size={14} /> PLAY AGAIN
                  </button>
                </>
              )}
            </div>
          )}
        </div>

        <div className="eb-controls">
          <span className="eb-muted" style={{ fontSize: 11 }}>
            {statusMsg}
          </span>

          <button
            className="eb-btn"
            onClick={shoot}
            disabled={phase !== "playing" || ballsMoving || turn !== "player"}
            data-testid="pool-strike"
          >
            <Zap size={14} /> QUICK STRIKE [SPACE]
          </button>

          <button
            className={`eb-toggle ${soundEnabled ? "on" : ""}`}
            onClick={() => setSoundEnabled((s) => !s)}
          >
            {soundEnabled ? <Volume2 size={13} /> : <VolumeX size={13} />} SOUND: {soundEnabled ? "ON" : "OFF"}
          </button>

          <button className="eb-btn" onClick={() => startNewRack(true)} data-testid="pool-reset">
            <RotateCcw size={14} /> RESET
          </button>
        </div>

        <div className="eb-game-subbar" style={{ marginTop: 12 }}>
          <div className="eb-game-subbar-group">
            <span>POCKET TRAY:</span>
            {pottedBalls.length === 0 ? (
              <span>none yet</span>
            ) : (
              pottedBalls.map((id, idx) => (
                <span
                  key={`${id}-${idx}`}
                  style={{
                    width: 20,
                    height: 20,
                    borderRadius: "50%",
                    display: "inline-flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontSize: 9,
                    fontWeight: 700,
                    background: BALL_COLORS[id] || "#fff",
                    color: [0, 1, 9].includes(id) ? "#000" : "#fff",
                    border: "1px solid var(--eb-white)",
                  }}
                >
                  {id}
                </span>
              ))
            )}
          </div>
        </div>
      </div>

      <Leaderboard game="pool" refreshKey={refreshKey} />
    </div>
  );
}
