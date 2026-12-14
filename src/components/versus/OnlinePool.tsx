import { useCallback, useEffect, useRef, useState } from "react";
import { RotateCcw, Trophy, Volume2, VolumeX } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { useVersus } from "@/hooks/useVersus";
import Lobby from "@/components/versus/Lobby";
import type { SkinItemLike } from "@/lib/skins";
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

type BallGroup = "solids" | "stripes" | null;

export default function OnlinePool({ onLogin }: { onLogin: () => void }) {
  const { user, refreshUser, skinItem } = useAuth();
  const equippedCue = skinItem("pool_cue", "pool_cue_default");
  const equippedTable = skinItem("pool_table", "pool_table_default");

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [pottedBalls, setPottedBalls] = useState<number[]>([]);
  const [power, setPower] = useState(55);
  const [charging, setCharging] = useState(false);
  const [myTurn, setMyTurn] = useState(false);
  const [myGroup, setMyGroup] = useState<BallGroup>(null);
  const [oppGroup, setOppGroup] = useState<BallGroup>(null);
  const [statusMsg, setStatusMsg] = useState("waiting for rack...");
  const [soundEnabled, setSoundEnabled] = useState(true);

  const audioCtxRef = useRef<AudioContext | null>(null);
  const soundRef = useRef(soundEnabled);
  const meIdRef = useRef<string | null>(null);
  const oppIdRef = useRef<string | null>(null);
  const isCpuRef = useRef(false);
  const cpuTimerRef = useRef<number | null>(null);
  const ballsRef = useRef<Ball[]>(createRack());

  const myCueRef = useRef<SkinItemLike | null>(equippedCue);
  const oppCueRef = useRef<SkinItemLike | null>({ value: "#ff2fb9", alt: "#111111", pattern: "solid" });

  useEffect(() => { soundRef.current = soundEnabled; }, [soundEnabled]);
  useEffect(() => { myCueRef.current = equippedCue; }, [equippedCue]);

  const stateRef = useRef({
    playing: false,
    isHost: false,
    turnId: "",
    activeShooterId: "",
    ballsMoving: false,
    angle: 0,
    power: 55,
    charging: false,
    chargeStart: 0,
    oppAngle: 0,
    oppPower: 40,
    shotPottedIds: [] as number[],
    scratchOnShot: false,
    eightPottedOnShot: false,
    myGroup: null as BallGroup,
    oppGroup: null as BallGroup,
    pottedBalls: [] as number[],
  });

  useEffect(() => () => {
    if (cpuTimerRef.current !== null) window.clearTimeout(cpuTimerRef.current);
  }, []);

  const playSound = useCallback((type: "hit" | "clack" | "cushion" | "pocket" | "scratch") => {
    if (!soundRef.current) return;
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
        gain.gain.setValueAtTime(0.25, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
        osc.start(now);
        osc.stop(now + 0.08);
      } else if (type === "clack") {
        osc.type = "triangle";
        osc.frequency.setValueAtTime(450, now);
        osc.frequency.exponentialRampToValueAtTime(120, now + 0.05);
        gain.gain.setValueAtTime(0.18, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
        osc.start(now);
        osc.stop(now + 0.05);
      } else if (type === "cushion") {
        osc.type = "sine";
        osc.frequency.setValueAtTime(140, now);
        osc.frequency.exponentialRampToValueAtTime(50, now + 0.07);
        gain.gain.setValueAtTime(0.15, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
        osc.start(now);
        osc.stop(now + 0.07);
      } else if (type === "pocket") {
        osc.type = "sine";
        osc.frequency.setValueAtTime(260, now);
        osc.frequency.exponentialRampToValueAtTime(90, now + 0.18);
        gain.gain.setValueAtTime(0.28, now);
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
      // ignore
    }
  }, []);

  const scheduleCpuShotRef = useRef<() => void>(() => {});

  const onMessage = useCallback(
    (msg: Record<string, unknown>) => {
      if (msg.type === "matched") {
        const you = msg.you as { id?: string } | undefined;
        const opp = msg.opponent as { id?: string; cpu?: boolean } | undefined;
        meIdRef.current = you?.id || null;
        oppIdRef.current = opp?.id || null;
        isCpuRef.current = Boolean(opp?.cpu);
        oppCueRef.current = { value: "#ff2fb9", alt: "#111111", pattern: "solid" };
        ballsRef.current = createRack();
        stateRef.current.myGroup = null;
        stateRef.current.oppGroup = null;
        stateRef.current.pottedBalls = [];
        stateRef.current.ballsMoving = false;
        setPottedBalls([]);
        setMyGroup(null);
        setOppGroup(null);
      }
      if (msg.type === "start") {
        const hostId = String(msg.host || "");
        const isHost = Boolean(meIdRef.current && hostId === meIdRef.current);
        stateRef.current.isHost = isHost;
        stateRef.current.playing = true;
        stateRef.current.turnId = hostId;
        const mine = meIdRef.current === hostId;
        setMyTurn(mine);
        setStatusMsg(mine ? "your break! hold mouse to charge power" : "opponent is breaking...");
        if (isHost) {
          const fresh = createRack();
          ballsRef.current = fresh;
          if (!isCpuRef.current) {
            sendRef.current({ type: "rack_sync", balls: fresh, turn: hostId });
          }
        }
      }
      if (msg.type === "skin_sync" && msg.cue_skin) {
        oppCueRef.current = msg.cue_skin as SkinItemLike;
      }
      if (msg.type === "rack_sync" && Array.isArray(msg.balls)) {
        ballsRef.current = msg.balls as Ball[];
        const t = String(msg.turn || "");
        stateRef.current.turnId = t;
        const mine = t === meIdRef.current;
        setMyTurn(mine);
        setStatusMsg(mine ? "your break! hold mouse to charge power" : "opponent is breaking...");
      }
      if (msg.type === "aim_sync") {
        stateRef.current.oppAngle = Number(msg.angle) || 0;
        stateRef.current.oppPower = Number(msg.power) || 40;
      }
      if (msg.type === "shot") {
        const cue = ballsRef.current.find((b) => b.id === 0);
        if (cue) {
          cue.potted = false;
          cue.vx = Number(msg.vx) || 0;
          cue.vy = Number(msg.vy) || 0;
        }
        stateRef.current.activeShooterId = String(msg.shooter || oppIdRef.current || "");
        stateRef.current.ballsMoving = true;
        stateRef.current.shotPottedIds = [];
        stateRef.current.scratchOnShot = false;
        stateRef.current.eightPottedOnShot = false;
        playSound("hit");
      }
      if (msg.type === "turn_sync") {
        if (Array.isArray(msg.balls)) ballsRef.current = msg.balls as Ball[];
        const nextTurn = String(msg.nextTurn || "");
        stateRef.current.turnId = nextTurn;
        stateRef.current.ballsMoving = false;
        const mine = nextTurn === meIdRef.current;
        setMyTurn(mine);
        if (Array.isArray(msg.pottedBalls)) {
          stateRef.current.pottedBalls = msg.pottedBalls as number[];
          setPottedBalls(msg.pottedBalls as number[]);
        }
        const groups = msg.groups as Record<string, BallGroup> | undefined;
        if (groups && meIdRef.current && oppIdRef.current) {
          const mg = groups[meIdRef.current] ?? null;
          const og = groups[oppIdRef.current] ?? null;
          stateRef.current.myGroup = mg;
          stateRef.current.oppGroup = og;
          setMyGroup(mg);
          setOppGroup(og);
        }
        if (typeof msg.statusMsg === "string") setStatusMsg(msg.statusMsg);
      }
      if (msg.type === "result") {
        stateRef.current.playing = false;
        stateRef.current.ballsMoving = false;
        refreshUser().catch(() => {});
      }
    },
    [playSound, refreshUser]
  );

  const { phase, info, connect, reset, send } = useVersus("pool", onMessage);
  const sendRef = useRef(send);
  useEffect(() => { sendRef.current = send; }, [send]);

  useEffect(() => {
    if (phase === "playing" && !isCpuRef.current) {
      send({ type: "skin_sync", cue_skin: myCueRef.current });
    }
  }, [phase, send]);

  const fireShot = useCallback(
    (angle: number, shotPower: number, shooterId: string) => {
      const s = stateRef.current;
      if (!s.playing || s.ballsMoving) return;
      const cue = ballsRef.current.find((b) => b.id === 0);
      if (!cue || cue.potted) return;

      const clamped = Math.max(10, Math.min(100, shotPower));
      const shotSpeed = (clamped / 100) * 24 + 4;
      const vx = Math.cos(angle) * shotSpeed;
      const vy = Math.sin(angle) * shotSpeed;
      cue.vx = vx;
      cue.vy = vy;

      s.activeShooterId = shooterId;
      s.ballsMoving = true;
      s.charging = false;
      s.shotPottedIds = [];
      s.scratchOnShot = false;
      s.eightPottedOnShot = false;
      setCharging(false);
      playSound("hit");

      if (!isCpuRef.current && shooterId === meIdRef.current) {
        sendRef.current({ type: "shot", vx, vy, shooter: shooterId });
      }
    },
    [playSound]
  );

  const shootMine = useCallback(() => {
    const s = stateRef.current;
    if (!meIdRef.current || s.turnId !== meIdRef.current || s.ballsMoving) return;
    fireShot(s.angle, s.power, meIdRef.current);
  }, [fireShot]);

  scheduleCpuShotRef.current = () => {
    if (cpuTimerRef.current !== null) window.clearTimeout(cpuTimerRef.current);
    cpuTimerRef.current = window.setTimeout(() => {
      const s = stateRef.current;
      if (!s.playing || !isCpuRef.current || s.turnId !== oppIdRef.current || s.ballsMoving) return;
      const cue = ballsRef.current.find((b) => b.id === 0);
      if (!cue || cue.potted) return;

      const group = s.oppGroup;
      const myBalls = ballsRef.current.filter((b) => {
        if (b.potted || b.id === 0 || b.id === 8) return false;
        if (group === "solids") return b.id >= 1 && b.id <= 7;
        if (group === "stripes") return b.id >= 9 && b.id <= 15;
        return true;
      });
      const targets = myBalls.length > 0 ? myBalls : ballsRef.current.filter((b) => b.id === 8 && !b.potted);
      if (!targets.length) return;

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
          const q = dot * 100 - pktDist * 0.1 - cueDist * 0.05;
          if (q > bestScore) {
            bestScore = q;
            bestAngle = Math.atan2(ghostY - cue.y, ghostX - cue.x);
          }
        }
      }
      const jitter = (Math.random() - 0.5) * 0.08;
      fireShot(bestAngle + jitter, 60 + Math.random() * 25, oppIdRef.current!);
    }, 750);
  };

  useEffect(() => {
    const onWinUp = () => {
      if (stateRef.current.charging) shootMine();
    };
    window.addEventListener("pointerup", onWinUp);
    return () => window.removeEventListener("pointerup", onWinUp);
  }, [shootMine]);

  useEffect(() => {
    let animId = 0;
    let aimTick = 0;
    let lastShownPower = stateRef.current.power;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const loop = () => {
      animId = requestAnimationFrame(loop);
      const s = stateRef.current;
      const balls = ballsRef.current;

      if (s.charging && s.playing && !s.ballsMoving && s.turnId === meIdRef.current) {
        const heldSec = (performance.now() - s.chargeStart) / 1000;
        const cycle = (heldSec * 0.8) % 2;
        const frac = cycle <= 1 ? cycle : 2 - cycle;
        const np = Math.round(10 + frac * 90);
        s.power = np;
        if (np !== lastShownPower) {
          lastShownPower = np;
          setPower(np);
        }
        aimTick++;
        if (aimTick % 5 === 0 && !isCpuRef.current) {
          sendRef.current({ type: "aim_sync", angle: s.angle, power: s.power });
        }
      }

      const { anyMoving, newlyPotted } = stepPoolPhysics(balls, (ev) => playSound(ev));
      if (newlyPotted.length > 0) {
        for (const id of newlyPotted) {
          if (id === 0) s.scratchOnShot = true;
          else {
            s.shotPottedIds.push(id);
            if (!s.pottedBalls.includes(id)) {
              s.pottedBalls = [...s.pottedBalls, id];
              setPottedBalls(s.pottedBalls);
            }
            if (id === 8) s.eightPottedOnShot = true;
          }
        }
      }

      // Authoritative shot resolution belongs to the shooter (or host when CPU shoots)
      if (s.ballsMoving && !anyMoving) {
        s.ballsMoving = false;
        const shooterIsMe = s.activeShooterId === meIdRef.current;
        const shooterIsCpu = isCpuRef.current && s.activeShooterId === oppIdRef.current;

        if (shooterIsMe || shooterIsCpu) {
          const cue = balls.find((b) => b.id === 0);
          if (cue && cue.potted) {
            const spot = findSafeCueSpot(balls);
            cue.potted = false;
            cue.x = spot.x;
            cue.y = spot.y;
            cue.vx = 0;
            cue.vy = 0;
          }

          let myG = s.myGroup;
          let oppG = s.oppGroup;
          const shooterGroup = shooterIsMe ? myG : oppG;

          // Assign groups on first legal object ball potted if open table
          const nonEightPotted = s.shotPottedIds.filter((id) => id !== 8);
          if (!myG && !oppG && !s.scratchOnShot && nonEightPotted.length > 0) {
            const firstId = nonEightPotted[0];
            const firstGroup: BallGroup = firstId <= 7 ? "solids" : "stripes";
            const otherGroup: BallGroup = firstGroup === "solids" ? "stripes" : "solids";
            if (shooterIsMe) {
              myG = firstGroup;
              oppG = otherGroup;
            } else {
              oppG = firstGroup;
              myG = otherGroup;
            }
            s.myGroup = myG;
            s.oppGroup = oppG;
            setMyGroup(myG);
            setOppGroup(oppG);
          }

          const checkRemaining = (grp: BallGroup) =>
            balls.some((b) => {
              if (b.potted || b.id === 0 || b.id === 8) return false;
              if (grp === "solids") return b.id >= 1 && b.id <= 7;
              if (grp === "stripes") return b.id >= 9 && b.id <= 15;
              return true;
            });

          // Check 8-ball outcome
          if (s.eightPottedOnShot) {
            const clearedOwnGroup = shooterGroup ? !checkRemaining(shooterGroup) : false;
            const legalWin = clearedOwnGroup && !s.scratchOnShot;
            s.playing = false;
            if (shooterIsMe) {
              if (legalWin) sendRef.current({ type: "game_win", reason: "Sunk the 8-ball!" });
              else sendRef.current({ type: "forfeit" });
            } else if (shooterIsCpu) {
              if (legalWin) sendRef.current({ type: "forfeit" });
              else sendRef.current({ type: "game_win", reason: "CPU fouled on the 8-ball!" });
            }
            return;
          }

          const pottedOwnBall = nonEightPotted.some((id) => {
            if (!shooterGroup) return true;
            return shooterGroup === "solids" ? id <= 7 : id >= 9;
          });
          const keepTurn = pottedOwnBall && !s.scratchOnShot;
          const nextTurn = keepTurn
            ? s.activeShooterId
            : shooterIsMe
            ? oppIdRef.current || ""
            : meIdRef.current || "";

          s.turnId = nextTurn;
          const mineNext = nextTurn === meIdRef.current;
          setMyTurn(mineNext);
          const msgText = s.scratchOnShot
            ? `scratch! ${mineNext ? "your turn" : "opponent's turn"}`
            : mineNext
            ? "your shot! hold mouse to charge"
            : `${info.opponent?.username || "opponent"}'s shot...`;
          setStatusMsg(msgText);

          if (!isCpuRef.current && meIdRef.current && oppIdRef.current) {
            sendRef.current({
              type: "turn_sync",
              balls,
              nextTurn,
              pottedBalls: s.pottedBalls,
              groups: { [meIdRef.current]: myG, [oppIdRef.current]: oppG },
              statusMsg: msgText,
            });
          } else if (isCpuRef.current && !mineNext) {
            scheduleCpuShotRef.current();
          }
        }
      }

      const theme = tableStyleFromItem(equippedTable);
      const isMine = s.turnId === meIdRef.current;
      drawPoolTable(ctx, theme, balls, {
        show: s.playing && !s.ballsMoving,
        angle: isMine ? s.angle : s.oppAngle,
        power: isMine ? s.power : s.oppPower,
        charging: isMine ? s.charging : false,
        cueSkin: isMine ? myCueRef.current : oppCueRef.current,
      });
    };

    animId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(animId);
  }, [equippedTable, info.opponent?.username, playSound]);

  const updateAim = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const s = stateRef.current;
    if (!s.playing || s.ballsMoving || s.turnId !== meIdRef.current) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const mouseX = ((e.clientX - rect.left) * VW) / rect.width;
    const mouseY = ((e.clientY - rect.top) * VH) / rect.height;
    const cue = ballsRef.current.find((b) => b.id === 0);
    if (!cue || cue.potted) return;
    s.angle = Math.atan2(mouseY - cue.y, mouseX - cue.x);
  };

  if (!user) {
    return (
      <div className="eb-vs-lobby" data-testid="pool-need-login">
        <h3 className="eb-shop-head">8-BALL POOL ONLINE VERSUS</h3>
        <p className="eb-muted">log in to play real opponents (or CPU) for coins and wagers with your equipped cue and board.</p>
        <button className="eb-btn" onClick={onLogin} data-testid="opool-login">
          LOG IN
        </button>
      </div>
    );
  }

  if (phase === "idle" || phase === "queue" || phase === "room") {
    return (
      <div className="eb-game-single" data-testid="game-online-pool">
        <Lobby
          game="pool"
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
    <div className="eb-game-single" data-testid="game-online-pool">
      <div className="eb-hud">
        <span className={`eb-hud-item ${myTurn ? "hot" : ""}`}>
          TURN <b>{myTurn ? "YOUR SHOT" : info.opponent?.username || "OPPONENT"}</b>
        </span>
        <span className="eb-hud-item">
          YOU ({myGroup ? myGroup.toUpperCase() : "OPEN"}) · OPP ({oppGroup ? oppGroup.toUpperCase() : "OPEN"})
        </span>
        <span className={`eb-hud-item ${charging ? "hot" : ""}`}>
          POWER <b>{power}%</b>
        </span>
        {(info.wager ?? 0) > 0 && (
          <span className="eb-hud-item hot">
            POT <b>{info.pot ?? 0}</b>
          </span>
        )}
      </div>

      <div className="eb-canvas-wrap" style={{ width: "100%" }}>
        <canvas
          ref={canvasRef}
          width={VW}
          height={VH}
          className="eb-canvas"
          style={{ width: "100%", height: "auto", cursor: myTurn ? (charging ? "grabbing" : "crosshair") : "wait", touchAction: "none" }}
          onPointerDown={(e) => {
            const s = stateRef.current;
            if (!s.playing || s.ballsMoving || s.turnId !== meIdRef.current) return;
            updateAim(e);
            s.charging = true;
            s.chargeStart = performance.now();
            s.power = 10;
            setPower(10);
            setCharging(true);
          }}
          onPointerMove={(e) => {
            if (!stateRef.current.charging) {
              updateAim(e);
              if (stateRef.current.turnId === meIdRef.current && !isCpuRef.current && !stateRef.current.ballsMoving) {
                sendRef.current({ type: "aim_sync", angle: stateRef.current.angle, power: stateRef.current.power });
              }
            }
          }}
          onPointerUp={() => {
            if (stateRef.current.charging) shootMine();
          }}
          data-testid="opool-canvas"
        />

        {phase === "over" && info.result && (
          <div className="eb-canvas-overlay" data-testid="opool-result">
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
            <button className="eb-btn" onClick={reset} data-testid="opool-again">
              <RotateCcw size={14} /> PLAY AGAIN
            </button>
          </div>
        )}
      </div>

      <div className="eb-controls">
        <span className="eb-muted" style={{ fontSize: 11 }}>{statusMsg}</span>
        <button
          className={`eb-toggle ${soundEnabled ? "on" : ""}`}
          onClick={() => setSoundEnabled((s) => !s)}
        >
          {soundEnabled ? <Volume2 size={13} /> : <VolumeX size={13} />} SOUND: {soundEnabled ? "ON" : "OFF"}
        </button>
        <button className="eb-btn" onClick={reset} data-testid="opool-leave">
          <RotateCcw size={14} /> BACK TO LOBBY
        </button>
      </div>

      <div className="eb-game-subbar" style={{ marginTop: 10 }}>
        <div className="eb-game-subbar-group">
          <span>POTTED:</span>
          {pottedBalls.length === 0 ? (
            <span>none yet</span>
          ) : (
            pottedBalls.map((id, idx) => (
              <span
                key={`${id}-${idx}`}
                style={{
                  width: 18,
                  height: 18,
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
  );
}
