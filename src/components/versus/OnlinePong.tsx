import { useCallback, useEffect, useRef, useState } from "react";
import { RotateCcw, Trophy, Volume2, VolumeX } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { useVersus } from "@/hooks/useVersus";
import { paintRect, type SkinItemLike } from "@/lib/skins";
import Lobby from "@/components/versus/Lobby";

const W = 520;
const H = 340;
const PAD_H = 70;
const PAD_W = 12;
const BALL = 10;

export default function OnlinePong({ onLogin }: { onLogin: () => void }) {
  const { user, refreshUser, skinItem } = useAuth();
  const equippedSkin = skinItem("paddle", "paddle_default");
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const [scores, setScores] = useState({ you: 0, opp: 0 });
  const [rally, setRally] = useState(0);
  const [soundEnabled, setSoundEnabled] = useState(true);

  const audioCtxRef = useRef<AudioContext | null>(null);
  const soundRef = useRef(soundEnabled);
  const keysRef = useRef<{ up: boolean; down: boolean }>({ up: false, down: false });
  const meIdRef = useRef<string | null>(null);
  const isCpuRef = useRef(false);

  const mySkinRef = useRef<SkinItemLike>(equippedSkin);
  const oppSkinRef = useRef<SkinItemLike>({ value: "#ff2fb9", pattern: "solid" });

  useEffect(() => {
    soundRef.current = soundEnabled;
  }, [soundEnabled]);

  useEffect(() => {
    mySkinRef.current = equippedSkin;
  }, [equippedSkin]);

  const stateRef = useRef({
    py: H / 2 - PAD_H / 2,
    oy: H / 2 - PAD_H / 2,
    bx: W / 2,
    by: H / 2,
    vx: -4.2,
    vy: 2.4,
    scores: { you: 0, opp: 0 },
    isHost: false,
    playing: false,
  });

  const playSfx = useCallback((type: "hit" | "score" | "win") => {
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
        osc.frequency.setValueAtTime(380, now);
        osc.frequency.exponentialRampToValueAtTime(180, now + 0.05);
        gain.gain.setValueAtTime(0.14, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
        osc.start(now);
        osc.stop(now + 0.05);
      } else if (type === "score") {
        osc.type = "triangle";
        osc.frequency.setValueAtTime(240, now);
        osc.frequency.exponentialRampToValueAtTime(60, now + 0.2);
        gain.gain.setValueAtTime(0.18, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
        osc.start(now);
        osc.stop(now + 0.2);
      } else {
        osc.type = "sine";
        osc.frequency.setValueAtTime(440, now);
        osc.frequency.exponentialRampToValueAtTime(880, now + 0.35);
        gain.gain.setValueAtTime(0.22, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
        osc.start(now);
        osc.stop(now + 0.35);
      }
    } catch {
      // AudioContext unavailable
    }
  }, []);

  const onMessage = useCallback(
    (msg: Record<string, unknown>) => {
      if (msg.type === "matched") {
        const you = msg.you as { id?: string; paddle_skin?: SkinItemLike } | undefined;
        const opp = msg.opponent as { cpu?: boolean; paddle_skin?: SkinItemLike } | undefined;
        meIdRef.current = you?.id || null;
        isCpuRef.current = Boolean(opp?.cpu);
        if (you?.paddle_skin) mySkinRef.current = you.paddle_skin;
        if (opp?.paddle_skin) oppSkinRef.current = opp.paddle_skin;
        else oppSkinRef.current = { value: "#ff2fb9", pattern: "solid" };

        setScores({ you: 0, opp: 0 });
        setRally(0);
        stateRef.current.scores = { you: 0, opp: 0 };
        stateRef.current.bx = W / 2;
        stateRef.current.by = H / 2;
        stateRef.current.py = H / 2 - PAD_H / 2;
        stateRef.current.oy = H / 2 - PAD_H / 2;
      }
      if (msg.type === "start") {
        const host = Boolean(meIdRef.current && msg.host === meIdRef.current);
        stateRef.current.isHost = host;
        stateRef.current.playing = true;
      }
      if (msg.type === "skin_sync" && msg.paddle_skin) {
        oppSkinRef.current = msg.paddle_skin as SkinItemLike;
      }
      if (msg.type === "paddle_pos") {
        stateRef.current.oy = Number(msg.y) || 0;
      }
      if (msg.type === "ball_sync" && !stateRef.current.isHost) {
        stateRef.current.bx = Number(msg.bx) || W / 2;
        stateRef.current.by = Number(msg.by) || H / 2;
        stateRef.current.vx = Number(msg.vx) || 0;
        stateRef.current.vy = Number(msg.vy) || 0;
        if (typeof msg.rally === "number") setRally(msg.rally);
      }
      if (msg.type === "score_sync" && !stateRef.current.isHost) {
        const s = msg.scores as { you: number; opp: number } | undefined;
        if (s) {
          setScores({ you: s.opp, opp: s.you });
          stateRef.current.scores = { you: s.opp, opp: s.you };
          playSfx("score");
        }
      }
      if (msg.type === "result") {
        stateRef.current.playing = false;
        refreshUser().catch(() => {});
      }
    },
    [playSfx, refreshUser]
  );

  const { phase, info, connect, reset, send } = useVersus("pong", onMessage);

  useEffect(() => {
    if (phase === "playing" && !isCpuRef.current) {
      send({ type: "skin_sync", paddle_skin: mySkinRef.current });
    }
  }, [phase, send]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const tag = document.activeElement?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA") return;
      if (["ArrowUp", "KeyW"].includes(e.code)) {
        if (phase === "playing") e.preventDefault();
        keysRef.current.up = true;
      }
      if (["ArrowDown", "KeyS"].includes(e.code)) {
        if (phase === "playing") e.preventDefault();
        keysRef.current.down = true;
      }
    };
    const handleKeyUp = (e: KeyboardEvent) => {
      if (["ArrowUp", "KeyW"].includes(e.code)) keysRef.current.up = false;
      if (["ArrowDown", "KeyS"].includes(e.code)) keysRef.current.down = false;
    };
    const handleBlur = () => {
      keysRef.current.up = false;
      keysRef.current.down = false;
    };

    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("keyup", handleKeyUp);
    window.addEventListener("blur", handleBlur);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("keyup", handleKeyUp);
      window.removeEventListener("blur", handleBlur);
    };
  }, [phase]);

  useEffect(() => {
    let animId = 0;
    let syncTimer = 0;
    let localRally = 0;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const loop = () => {
      animId = requestAnimationFrame(loop);
      const s = stateRef.current;

      if (keysRef.current.up) s.py -= 6.5;
      if (keysRef.current.down) s.py += 6.5;
      s.py = Math.max(0, Math.min(H - PAD_H, s.py));

      syncTimer++;
      if (syncTimer % 2 === 0 && phase === "playing" && !isCpuRef.current) {
        send({ type: "paddle_pos", y: s.py });
      }

      if (s.isHost && s.playing && phase === "playing") {
        if (isCpuRef.current) {
          const targetY = s.by - PAD_H / 2;
          const cpuSpeed = 3.8 + Math.min(2.2, localRally * 0.08);
          s.oy += Math.max(-cpuSpeed, Math.min(cpuSpeed, targetY - s.oy));
          s.oy = Math.max(0, Math.min(H - PAD_H, s.oy));
        }

        s.bx += s.vx;
        s.by += s.vy;

        if (s.by - BALL / 2 < 0) {
          s.by = BALL / 2;
          s.vy = Math.abs(s.vy);
          playSfx("hit");
        } else if (s.by + BALL / 2 > H) {
          s.by = H - BALL / 2;
          s.vy = -Math.abs(s.vy);
          playSfx("hit");
        }

        if (s.bx - BALL / 2 < 16 + PAD_W && s.bx > 16 && s.by >= s.py - 4 && s.by <= s.py + PAD_H + 4 && s.vx < 0) {
          s.vx = Math.min(9.2, Math.abs(s.vx) * 1.05);
          s.vy += ((s.by - (s.py + PAD_H / 2)) / PAD_H) * 3.2;
          localRally += 1;
          setRally(localRally);
          playSfx("hit");
        }

        if (s.bx + BALL / 2 > W - 16 - PAD_W && s.bx < W - 16 && s.by >= s.oy - 4 && s.by <= s.oy + PAD_H + 4 && s.vx > 0) {
          s.vx = -Math.min(9.2, Math.abs(s.vx) * 1.05);
          s.vy += ((s.by - (s.oy + PAD_H / 2)) / PAD_H) * 3.2;
          localRally += 1;
          setRally(localRally);
          playSfx("hit");
        }

        if (s.bx < -20 || s.bx > W + 20) {
          const scoredLeft = s.bx < 0;
          if (scoredLeft) s.scores.opp += 1;
          else s.scores.you += 1;

          localRally = 0;
          setScores({ ...s.scores });
          setRally(0);
          if (!isCpuRef.current) {
            send({ type: "score_sync", scores: s.scores });
          }
          playSfx("score");

          if (s.scores.you >= 7) {
            s.playing = false;
            send({ type: "game_win", reason: "First to 7 points" });
            playSfx("win");
          } else if (s.scores.opp >= 7) {
            s.playing = false;
            send({ type: "forfeit" });
          }

          s.bx = W / 2;
          s.by = H / 2;
          s.vx = scoredLeft ? 4.2 : -4.2;
          s.vy = (Math.random() - 0.5) * 4.5;
        }

        if (!isCpuRef.current) {
          send({ type: "ball_sync", bx: s.bx, by: s.by, vx: s.vx, vy: s.vy, rally: localRally });
        }
      }

      // Match offline Pong.jsx visual court and render equipped + opponent transferred skins
      ctx.fillStyle = "#0d0d0f";
      ctx.fillRect(0, 0, W, H);
      ctx.strokeStyle = "rgba(244,244,240,0.18)";
      ctx.lineWidth = 2;
      ctx.setLineDash([8, 10]);
      ctx.beginPath();
      ctx.moveTo(W / 2, 0);
      ctx.lineTo(W / 2, H);
      ctx.stroke();
      ctx.setLineDash([]);

      const myX = s.isHost ? 16 : W - 16 - PAD_W;
      const oppX = s.isHost ? W - 16 - PAD_W : 16;

      paintRect(ctx, mySkinRef.current, myX, s.py, PAD_W, PAD_H, Math.floor(s.by / 8));
      paintRect(ctx, oppSkinRef.current, oppX, s.oy, PAD_W, PAD_H, Math.floor(s.by / 8) + 2);

      ctx.fillStyle = "#00e5ff";
      ctx.fillRect(s.bx - BALL / 2, s.by - BALL / 2, BALL, BALL);
    };

    animId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(animId);
  }, [phase, playSfx, send]);

  const movePaddle = (clientY: number) => {
    const canvas = canvasRef.current;
    if (!canvas || phase !== "playing") return;
    const rect = canvas.getBoundingClientRect();
    const y = ((clientY - rect.top) / rect.height) * H;
    stateRef.current.py = Math.max(0, Math.min(H - PAD_H, y - PAD_H / 2));
  };

  if (!user) {
    return (
      <div className="eb-vs-lobby" data-testid="pong-need-login">
        <h3 className="eb-shop-head">PONG ONLINE VERSUS</h3>
        <p className="eb-muted">log in to play real opponents (or CPU) for coins and wagers with your equipped paddle skins.</p>
        <button className="eb-btn" onClick={onLogin} data-testid="pong-login">
          LOG IN
        </button>
      </div>
    );
  }

  if (phase === "idle" || phase === "queue" || phase === "room") {
    return (
      <div className="eb-game-single" data-testid="game-online-pong">
        <Lobby
          game="pong"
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
    <div className="eb-game-single" data-testid="game-online-pong">
      <div className="eb-hud">
        <span className="eb-hud-item">
          {info.me?.username || "YOU"} <b data-testid="opong-you">{scores.you}</b>
        </span>
        <span className="eb-hud-item">
          {info.opponent?.username || "OPPONENT"} <b data-testid="opong-opp">{scores.opp}</b>
        </span>
        <span className="eb-hud-item">
          RALLY <b>{rally}</b>
        </span>
        {(info.wager ?? 0) > 0 && (
          <span className="eb-hud-item hot">
            POT <b>{info.pot ?? 0}</b>
          </span>
        )}
      </div>

      <div className="eb-canvas-wrap">
        <canvas
          ref={canvasRef}
          width={W}
          height={H}
          className="eb-canvas eb-pong-canvas"
          onPointerMove={(e) => movePaddle(e.clientY)}
          onTouchMove={(e) => movePaddle(e.touches[0].clientY)}
          data-testid="opong-canvas"
        />

        {phase === "over" && info.result && (
          <div className="eb-canvas-overlay" data-testid="opong-result">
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
            <button className="eb-btn" onClick={reset} data-testid="opong-again">
              <RotateCcw size={14} /> PLAY AGAIN
            </button>
          </div>
        )}
      </div>

      <div className="eb-controls">
        <button
          className={`eb-toggle ${soundEnabled ? "on" : ""}`}
          onClick={() => setSoundEnabled((s) => !s)}
        >
          {soundEnabled ? <Volume2 size={13} /> : <VolumeX size={13} />} SOUND: {soundEnabled ? "ON" : "OFF"}
        </button>
        <button className="eb-btn" onClick={reset} data-testid="opong-leave">
          <RotateCcw size={14} /> BACK TO LOBBY
        </button>
      </div>
    </div>
  );
}
