import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, RotateCcw, Sparkles, Trophy, Volume2, VolumeX } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { useVersus } from "@/hooks/useVersus";
import Lobby from "@/components/versus/Lobby";
import { useGameActivity } from "@/lib/activeGame";
import {
  ALL_PINS,
  computeBowlingFrames,
  createBowlingScene,
  playBowlSfx,
  scoreBowlingGame,
  type BowlingEngine,
} from "@/lib/bowling3d";

const BALL_COLORS = ["#38bdf8", "#ef4444", "#84cc16", "#a855f7", "#f59e0b"];

function isFrameComplete(frameRolls: number[], isTenth: boolean): boolean {
  if (!isTenth) {
    return frameRolls.length >= 2 || frameRolls[0] === 10;
  }
  if (frameRolls.length < 2) return false;
  const bonus = frameRolls[0] === 10 || frameRolls[0] + frameRolls[1] === 10;
  return bonus ? frameRolls.length >= 3 : frameRolls.length >= 2;
}

export default function OnlineBowling({ onLogin }: { onLogin: () => void }) {
  const { user, items, refreshUser } = useAuth();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<BowlingEngine | null>(null);
  const rafRef = useRef(0);
  const cpuTimerRef = useRef<number | null>(null);
  const nextTimerRef = useRef<number | null>(null);

  const meIdRef = useRef<string | null>(null);
  const oppIdRef = useRef<string | null>(null);
  const isCpuRef = useRef(false);
  const soundRef = useRef(true);

  const [myRolls, setMyRolls] = useState<number[]>([]);
  const [oppRolls, setOppRolls] = useState<number[]>([]);
  const [myFrame, setMyFrame] = useState(1);
  const [oppFrame, setOppFrame] = useState(1);
  const [standing, setStanding] = useState<number[]>([...ALL_PINS]);
  const [turnId, setTurnId] = useState("");
  const [localStep, setLocalStep] = useState<"wait" | "aim" | "power" | "roll">("wait");
  const [laneX, setLaneX] = useState(0);
  const [spin, setSpin] = useState(0);
  const [selectedBallId, setSelectedBallId] = useState(() => user?.equipped?.bowling_ball || "bowling_ball_default");
  const [aimUi, setAimUi] = useState(0);
  const [powerUi, setPowerUi] = useState(30);
  const [callout, setCallout] = useState("");
  const [statusMsg, setStatusMsg] = useState("waiting for match...");
  const [soundEnabled, setSoundEnabled] = useState(true);

  const ownedBalls = useMemo(() => {
    const ownedSet = new Set(user?.inventory || []);
    const catalogBalls = (items || []).filter(
      (i: any) => i.slot === "bowling_ball" && (i.price === 0 || ownedSet.has(i.id))
    );
    if (catalogBalls.length > 0) return catalogBalls;
    return BALL_COLORS.map((hex, i) => ({
      id: `house_${i}`,
      name: `House Ball ${i + 1}`,
      value: hex,
      pattern: "solid",
      alt: "#ffffff",
    }));
  }, [items, user]);

  useEffect(() => {
    if (user?.equipped?.bowling_ball) setSelectedBallId(user.equipped.bowling_ball);
  }, [user?.equipped?.bowling_ball]);

  const activeBall = useMemo(
    () => ownedBalls.find((b: any) => b.id === selectedBallId) || ownedBalls[0],
    [ownedBalls, selectedBallId]
  );

  const stateRef = useRef({
    playing: false,
    myRolls: [] as number[],
    oppRolls: [] as number[],
    myFrame: 1,
    oppFrame: 1,
    curFrameRolls: [] as number[],
    standing: [...ALL_PINS],
    turnId: "",
    aimAngle: 0,
    aimDir: 1,
    power: 0.3,
    powDir: 1,
    laneX: 0,
    spin: 0,
    ballColor: BALL_COLORS[0],
    ballPattern: "solid",
    ballAlt: "#ffffff",
  });

  useEffect(() => { soundRef.current = soundEnabled; }, [soundEnabled]);
  useEffect(() => { stateRef.current.laneX = laneX; }, [laneX]);
  useEffect(() => { stateRef.current.spin = spin; }, [spin]);
  useEffect(() => {
    if (activeBall) {
      stateRef.current.ballColor = activeBall.value;
      stateRef.current.ballPattern = activeBall.pattern || "solid";
      stateRef.current.ballAlt = activeBall.alt || "#ffffff";
      engineRef.current?.setBallStyle({
        color: activeBall.value,
        pattern: activeBall.pattern,
        alt: activeBall.alt,
      });
    }
  }, [activeBall]);

  const sendRef = useRef<(msg: unknown) => void>(() => {});
  const runThrowRef = useRef<
    (params: {
      shooterId: string;
      laneX: number;
      aimAngle: number;
      power: number;
      spin: number;
      seed: number;
      ballColor: string;
      ballPattern?: string;
      ballAlt?: string;
    }) => void
  >(() => {});

  const onMessage = useCallback(
    (msg: Record<string, unknown>) => {
      if (msg.type === "matched") {
        const you = msg.you as { id?: string } | undefined;
        const opp = msg.opponent as { id?: string; cpu?: boolean } | undefined;
        meIdRef.current = you?.id || null;
        oppIdRef.current = opp?.id || null;
        isCpuRef.current = Boolean(opp?.cpu);

        stateRef.current.myRolls = [];
        stateRef.current.oppRolls = [];
        stateRef.current.myFrame = 1;
        stateRef.current.oppFrame = 1;
        stateRef.current.curFrameRolls = [];
        stateRef.current.standing = [...ALL_PINS];
        setMyRolls([]);
        setOppRolls([]);
        setMyFrame(1);
        setOppFrame(1);
        setStanding([...ALL_PINS]);
        setCallout("");
      }

      if (msg.type === "start") {
        const firstTurn = String(msg.turn || msg.host || "");
        stateRef.current.playing = true;
        stateRef.current.turnId = firstTurn;
        setTurnId(firstTurn);
        engineRef.current?.resetRack(ALL_PINS, true);

        const isMine = firstTurn === meIdRef.current;
        setLocalStep(isMine ? "aim" : "wait");
        setStatusMsg(isMine ? "Your turn! Press SPACE to set ball direction, then SPACE to throw" : "opponent is bowling frame 1...");
      }

      if (msg.type === "bowl_throw") {
        const shooterId = String(msg.sender || oppIdRef.current || "");
        runThrowRef.current({
          shooterId,
          laneX: Number(msg.laneX) || 0,
          aimAngle: Number(msg.aimAngle) || 0,
          power: Number(msg.power) || 0.7,
          spin: Number(msg.spin) || 0,
          seed: Number(msg.seed) || 12345,
          ballColor: String(msg.ballColor || "#ff2fb9"),
          ballPattern: String(msg.ballPattern || "solid"),
          ballAlt: String(msg.ballAlt || "#ffffff"),
        });
      }

      if (msg.type === "result") {
        stateRef.current.playing = false;
        setLocalStep("wait");
        refreshUser().catch(() => {});
      }
    },
    [refreshUser]
  );

  const { phase, info, connect, reset, send } = useVersus("bowling", onMessage);
  useEffect(() => { sendRef.current = send; }, [send]);

  useGameActivity("versus-bowling", phase === "matched" || phase === "playing");

  // Mount Three.js scene once in playing/matched/over stage
  const stageActive = phase === "matched" || phase === "playing" || phase === "over";
  useEffect(() => {
    if (!stageActive) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const engine = createBowlingScene(canvas);
    engineRef.current = engine;
    engine.resetRack(stateRef.current.standing, false);

    const ro = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const w = Math.max(300, Math.round(entry.contentRect.width));
        const h = Math.max(250, Math.round(entry.contentRect.height));
        engine.resize(w, h);
      }
    });
    ro.observe(canvas);

    return () => {
      ro.disconnect();
      cancelAnimationFrame(rafRef.current);
      if (cpuTimerRef.current !== null) window.clearTimeout(cpuTimerRef.current);
      if (nextTimerRef.current !== null) window.clearTimeout(nextTimerRef.current);
      engine.dispose();
      engineRef.current = null;
    };
  }, [stageActive]);

  // Live aim/power sweep when it is my turn
  useEffect(() => {
    if (phase !== "playing" || (localStep !== "aim" && localStep !== "power")) {
      cancelAnimationFrame(rafRef.current);
      return;
    }

    const tick = () => {
      const s = stateRef.current;
      if (localStep === "aim") {
        s.aimAngle += s.aimDir * 0.0058;
        if (s.aimAngle > 0.22) { s.aimAngle = 0.22; s.aimDir = -1; }
        if (s.aimAngle < -0.22) { s.aimAngle = -0.22; s.aimDir = 1; }
        setAimUi(Math.round((s.aimAngle / 0.22) * 100));
        engineRef.current?.setBallStyle({
          color: s.ballColor,
          pattern: s.ballPattern,
          alt: s.ballAlt,
        });
        engineRef.current?.setAimGuide(s.laneX, s.aimAngle, s.spin, true);
      } else if (localStep === "power") {
        s.power += s.powDir * 0.022;
        if (s.power >= 1) { s.power = 1; s.powDir = -1; }
        if (s.power <= 0.2) { s.power = 0.2; s.powDir = 1; }
        setPowerUi(Math.round(s.power * 100));
      }
      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafRef.current);
  }, [phase, localStep]);

  const scheduleCpuThrow = useCallback(() => {
    if (cpuTimerRef.current !== null) window.clearTimeout(cpuTimerRef.current);
    cpuTimerRef.current = window.setTimeout(() => {
      const s = stateRef.current;
      if (!s.playing || !isCpuRef.current || s.turnId !== oppIdRef.current) return;
      const aimOffset = (Math.random() - 0.5) * 0.09;
      const laneOffset = (Math.random() - 0.5) * 0.22;
      runThrowRef.current({
        shooterId: oppIdRef.current!,
        laneX: laneOffset,
        aimAngle: aimOffset,
        power: 0.68 + Math.random() * 0.28,
        spin: (Math.random() - 0.5) * 0.5,
        seed: Math.floor(Math.random() * 1e9),
        ballColor: "#ff2fb9",
        ballPattern: "chrome",
        ballAlt: "#ffffff",
      });
    }, 900);
  }, []);

  runThrowRef.current = async (params) => {
    const engine = engineRef.current;
    const s = stateRef.current;
    if (!engine || !s.playing) return;
    setLocalStep("roll");
    engine.setAimGuide(params.laneX, params.aimAngle, params.spin, false);
    playBowlSfx("roll", soundRef.current);

    const out = await engine.roll({
      laneX: params.laneX,
      aimAngle: params.aimAngle,
      power: params.power,
      spin: params.spin,
      seed: params.seed,
      ballColor: params.ballColor,
      ballPattern: params.ballPattern,
      ballAlt: params.ballAlt,
    });

    if (out.gutter) playBowlSfx("gutter", soundRef.current);
    else if (out.knocked > 0) playBowlSfx("hit", soundRef.current);

    const shooterIsMe = params.shooterId === meIdRef.current;
    s.curFrameRolls = [...s.curFrameRolls, out.knocked];
    s.standing = out.standingAfter;
    setStanding(out.standingAfter);

    if (shooterIsMe) {
      s.myRolls = [...s.myRolls, out.knocked];
      setMyRolls([...s.myRolls]);
    } else {
      s.oppRolls = [...s.oppRolls, out.knocked];
      setOppRolls([...s.oppRolls]);
    }

    if (out.gutter) setCallout("GUTTER!");
    else if (out.knocked === 10 && s.curFrameRolls.length === 1) {
      playBowlSfx("strike", soundRef.current);
      setCallout("STRIKE!");
    } else if (out.standingAfter.length === 0) {
      playBowlSfx("spare", soundRef.current);
      setCallout("SPARE!");
    } else {
      setCallout(`${out.knocked} DOWN`);
    }

    const activeFrame = shooterIsMe ? s.myFrame : s.oppFrame;
    const frameDone = isFrameComplete(s.curFrameRolls, activeFrame === 10);

    if (nextTimerRef.current !== null) window.clearTimeout(nextTimerRef.current);
    nextTimerRef.current = window.setTimeout(() => {
      if (!s.playing) return;
      setCallout("");

      if (!frameDone) {
        const cleared = out.standingAfter.length === 0;
        const nextKeep = cleared ? [...ALL_PINS] : out.standingAfter;
        s.standing = nextKeep;
        setStanding(nextKeep);
        engine.resetRack(nextKeep, cleared);

        if (shooterIsMe) {
          s.aimAngle = 0;
          s.power = 0.3;
          setLocalStep("aim");
          setStatusMsg(`frame ${s.myFrame} · roll ${s.curFrameRolls.length + 1}`);
        } else if (isCpuRef.current) {
          setLocalStep("wait");
          scheduleCpuThrow();
        } else {
          setLocalStep("wait");
        }
        return;
      }

      // Frame completed by active player
      s.curFrameRolls = [];
      if (shooterIsMe) {
        s.myFrame += 1;
        setMyFrame(s.myFrame);
      } else {
        s.oppFrame += 1;
        setOppFrame(s.oppFrame);
      }

      // Match end check after both players complete Frame 10
      const bothDone10 = s.myFrame > 10 && s.oppFrame > 10;
      if (bothDone10) {
        const myScore = scoreBowlingGame(s.myRolls);
        const oppScore = scoreBowlingGame(s.oppRolls);
        if (myScore !== oppScore) {
          s.playing = false;
          setLocalStep("wait");
          if (myScore > oppScore) {
            sendRef.current({ type: "game_win", reason: `Won ${myScore} to ${oppScore} on the lanes!` });
          } else if (isCpuRef.current) {
            sendRef.current({ type: "forfeit" });
          }
          return;
        }
        // Tied at Frame 10 -> extra tiebreak frame (roll again until someone wins)
        setStatusMsg(`TIED ${myScore}-${oppScore}! Sudden Death Frame!`);
      }

      // Pass turn to the other player with fresh 10-pin rack
      const nextTurn = shooterIsMe ? (oppIdRef.current || "") : (meIdRef.current || "");
      s.turnId = nextTurn;
      setTurnId(nextTurn);
      s.standing = [...ALL_PINS];
      setStanding([...ALL_PINS]);
      engine.resetRack(ALL_PINS, true);

      if (nextTurn === meIdRef.current) {
        s.aimAngle = 0;
        s.power = 0.3;
        setLocalStep("aim");
        setStatusMsg(`your turn! frame ${Math.min(s.myFrame, 10)}`);
      } else {
        setLocalStep("wait");
        setStatusMsg(`${info.opponent?.username || "opponent"}'s frame ${Math.min(s.oppFrame, 10)}...`);
        if (isCpuRef.current) scheduleCpuThrow();
      }
    }, 950);
  };

  const handleTap = useCallback(() => {
    const s = stateRef.current;
    if (!s.playing || s.turnId !== meIdRef.current) return;
    if (localStep === "aim") {
      s.power = 0.25;
      s.powDir = 1;
      setPowerUi(25);
      setLocalStep("power");
    } else if (localStep === "power") {
      const seed = Math.floor(Math.random() * 1e9);
      const payload = {
        type: "bowl_throw",
        laneX: s.laneX,
        aimAngle: s.aimAngle,
        power: s.power,
        spin: s.spin,
        seed,
        ballColor: s.ballColor,
        ballPattern: s.ballPattern,
        ballAlt: s.ballAlt,
      };
      if (!isCpuRef.current) sendRef.current(payload);
      runThrowRef.current({
        shooterId: meIdRef.current!,
        laneX: s.laneX,
        aimAngle: s.aimAngle,
        power: s.power,
        spin: s.spin,
        seed,
        ballColor: s.ballColor,
        ballPattern: s.ballPattern,
        ballAlt: s.ballAlt,
      });
    }
  }, [localStep]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = document.activeElement?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA") return;
      if (e.code === "Space" && (localStep === "aim" || localStep === "power")) {
        e.preventDefault();
        handleTap();
      } else if (localStep === "aim") {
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
  }, [handleTap, localStep]);

  const myScore = useMemo(() => scoreBowlingGame(myRolls), [myRolls]);
  const oppScore = useMemo(() => scoreBowlingGame(oppRolls), [oppRolls]);
  const myCells = useMemo(() => computeBowlingFrames(myRolls), [myRolls]);
  const oppCells = useMemo(() => computeBowlingFrames(oppRolls), [oppRolls]);

  if (!user) {
    return (
      <div className="eb-vs-lobby" data-testid="obowl-need-login">
        <h3 className="eb-shop-head">3D BOWLING ONLINE</h3>
        <p className="eb-muted">log in to challenge friends or CPU in 10-frame 3D bowling for coins &amp; XP.</p>
        <button className="eb-btn" onClick={onLogin} data-testid="obowl-login">
          LOG IN
        </button>
      </div>
    );
  }

  if (phase === "idle" || phase === "queue" || phase === "room") {
    return (
      <div className="eb-game-single" data-testid="game-online-bowling">
        <Lobby
          game="bowling"
          phase={phase}
          info={info}
          onConnect={connect}
          onPlayCpu={() => send({ type: "play_cpu" })}
          onCancel={reset}
        />
      </div>
    );
  }

  const isMyTurn = turnId === meIdRef.current;

  return (
    <div className="eb-game-single" data-testid="game-online-bowling">
      <div className="eb-hud">
        <span className={`eb-hud-item ${isMyTurn ? "hot" : ""}`}>
          TURN <b>{isMyTurn ? "YOU" : info.opponent?.username || "OPPONENT"}</b>
        </span>
        <span className="eb-hud-item">
          YOU <b>{myScore}</b> (F{Math.min(myFrame, 10)}/10)
        </span>
        <span className="eb-hud-item">
          {info.opponent?.username || "OPP"} <b>{oppScore}</b> (F{Math.min(oppFrame, 10)}/10)
        </span>
        <span className="eb-hud-item" style={{ color: "var(--eb-cyan)" }}>
          <Sparkles size={12} /> 3D LIVE
        </span>
        {(info.wager ?? 0) > 0 && (
          <span className="eb-hud-item hot">
            POT <b>{info.pot ?? 0}</b>
          </span>
        )}
      </div>

      {/* Compact Dual 10-Frame Scoreboard */}
      <div
        className="grid gap-1 mb-2 p-1.5 rounded border text-[10px] font-mono"
        style={{ borderColor: "var(--eb-line)", background: "rgba(9,13,26,0.9)" }}
      >
        {[
          { label: user.username, cells: myCells, score: myScore, active: isMyTurn },
          { label: info.opponent?.username || "OPP", cells: oppCells, score: oppScore, active: !isMyTurn },
        ].map((row) => (
          <div key={row.label} className="grid grid-cols-12 gap-1 items-center">
            <span
              className="col-span-2 truncate font-bold px-1"
              style={{ color: row.active ? "var(--eb-lime)" : "var(--eb-muted)" }}
            >
              {row.label}
            </span>
            {row.cells.map((fc, i) => (
              <div
                key={i}
                className="text-center rounded py-0.5 border border-white/10"
                style={{ background: "rgba(255,255,255,0.02)" }}
              >
                {fc.cum !== null ? fc.cum : fc.isStrike ? "X" : fc.isSpare ? "/" : fc.r1 ?? "·"}
              </div>
            ))}
          </div>
        ))}
      </div>

      <div className="eb-canvas-wrap" style={{ width: "100%", maxWidth: 740, position: "relative" }}>
        <canvas
          ref={canvasRef}
          onClick={() => (localStep === "aim" || localStep === "power") && handleTap()}
          className="eb-canvas"
          style={{
            width: "100%",
            height: 360,
            display: "block",
            cursor: localStep === "aim" || localStep === "power" ? "pointer" : "default",
          }}
          data-testid="obowl-canvas"
        />

        {(localStep === "aim" || localStep === "power") && (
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
            <div className="text-[11px] font-mono font-bold" style={{ color: localStep === "aim" ? "var(--eb-lime)" : "var(--eb-magenta)" }}>
              {localStep === "aim"
                ? "PRESS [SPACE] TO SET BALL DIRECTION · A/D OR ◀▶ TO MOVE BALL"
                : "PRESS [SPACE] TO SET POWER & THROW!"}
            </div>
            <div className="flex items-center justify-between gap-3">
              <div className="flex-1">
                <div className="flex justify-between text-[10px] font-mono mb-1">
                  <span style={{ color: localStep === "aim" ? "var(--eb-lime)" : "var(--eb-muted)" }}>
                    DIRECTION {aimUi > 0 ? `+${aimUi}` : aimUi}°
                  </span>
                  <span>PINS LEFT: {standing.length}</span>
                </div>
                <div className="h-2 rounded-full bg-slate-800 relative overflow-hidden">
                  <div
                    className="absolute top-0 bottom-0 w-2 rounded-full"
                    style={{ left: `calc(${50 + aimUi * 0.46}% - 4px)`, background: "var(--eb-lime)" }}
                  />
                </div>
              </div>
              <div className="w-32">
                <div className="flex justify-between text-[10px] font-mono mb-1">
                  <span>POWER</span>
                  <b>{powerUi}%</b>
                </div>
                <div className="h-2 rounded-full bg-slate-800 overflow-hidden">
                  <div
                    className="h-full"
                    style={{ width: `${powerUi}%`, background: "linear-gradient(90deg, #38bdf8, #b6ff00, #ff2fb9)" }}
                  />
                </div>
              </div>
            </div>
          </div>
        )}

        {callout && localStep === "roll" && (
          <div className="pointer-events-none flex items-center justify-center" style={{ position: "absolute", inset: 0 }}>
            <div
              className="px-5 py-2 rounded-lg text-2xl font-black tracking-widest uppercase"
              style={{ background: "rgba(9,13,26,0.88)", border: "2px solid var(--eb-lime)", color: "var(--eb-lime)" }}
            >
              {callout}
            </div>
          </div>
        )}

        {phase === "over" && info.result && (
          <div
            className="eb-canvas-overlay"
            style={{ backdropFilter: "none", background: "rgba(6, 9, 18, 0.9)" }}
            data-testid="obowl-result"
          >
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
            <button className="eb-btn" onClick={reset} data-testid="obowl-again">
              <RotateCcw size={14} /> PLAY AGAIN
            </button>
          </div>
        )}
      </div>

      <div className="eb-controls flex-wrap mt-2">
        {(localStep === "aim" || localStep === "power" || localStep === "roll") && isMyTurn && (
          <button
            className="eb-btn"
            onClick={handleTap}
            disabled={localStep === "roll"}
            data-testid="obowl-throw"
          >
            {localStep === "aim" ? "SET DIRECTION [SPACE]" : localStep === "power" ? "THROW BALL [SPACE]" : "ROLLING…"}
          </button>
        )}

        {localStep === "aim" && isMyTurn && (
          <div className="inline-flex items-center gap-1">
            <button
              type="button"
              className="eb-toggle"
              onClick={() => setLaneX((x) => Math.max(-0.52, Number((x - 0.08).toFixed(2))))}
            >
              <ChevronLeft size={14} />
            </button>
            <button
              type="button"
              className="eb-toggle"
              onClick={() => setLaneX((x) => Math.min(0.52, Number((x + 0.08).toFixed(2))))}
            >
              <ChevronRight size={14} />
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
            disabled={!isMyTurn || localStep === "roll"}
            onChange={(e) => setSpin(Number(e.target.value))}
            style={{ width: 72 }}
          />
        </label>

        <label className="inline-flex items-center gap-1.5 text-xs font-mono px-2 py-1 rounded border border-white/10">
          <span className="text-[10px] opacity-75">BALL</span>
          <select
            className="bg-transparent text-xs font-bold outline-none"
            value={activeBall?.id || ""}
            disabled={localStep === "roll"}
            onChange={(e) => setSelectedBallId(e.target.value)}
            data-testid="obowl-ball-select"
          >
            {ownedBalls.map((b: any) => (
              <option key={b.id} value={b.id} style={{ color: "#111827" }}>
                {b.name}
              </option>
            ))}
          </select>
        </label>

        <button className={`eb-toggle ${soundEnabled ? "on" : ""}`} onClick={() => setSoundEnabled((s) => !s)}>
          {soundEnabled ? <Volume2 size={13} /> : <VolumeX size={13} />}
        </button>

        <span className="eb-muted" style={{ fontSize: 11 }}>{statusMsg}</span>

        <button className="eb-btn" onClick={reset} data-testid="obowl-leave">
          <RotateCcw size={14} /> BACK TO LOBBY
        </button>
      </div>
      <div className="text-[11px] font-mono opacity-80 mt-1">
        Controls: A/D or ◀▶ positions the ball · press <b>SPACE</b> to set which direction the bowling ball goes from, then <b>SPACE</b> again to throw!
      </div>
    </div>
  );
}
