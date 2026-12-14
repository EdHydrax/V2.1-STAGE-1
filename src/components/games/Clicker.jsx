import { useEffect, useRef, useState } from "react";
import { Play, RotateCcw, MousePointerClick } from "lucide-react";
import Leaderboard from "@/components/games/Leaderboard";
import ScoreSubmit from "@/components/games/ScoreSubmit";
import { useAuth } from "@/context/AuthContext";
import { swatchCss } from "@/lib/skins";
import { useGameActivity } from "@/lib/activeGame";

const ROUND = 20;

export default function Clicker() {
  const { skinItem } = useAuth();
  const clickerSkin = skinItem("clicker_skin", "clicker_skin_default");
  const hasCustomSkin = Boolean(clickerSkin && clickerSkin.id !== "clicker_skin_default");

  const [phase, setPhase] = useState("idle");
  useGameActivity("clicker", phase === "playing");
  const [clicks, setClicks] = useState(0);
  const [time, setTime] = useState(ROUND);
  const [roundSeq, setRoundSeq] = useState(0);
  const [refreshKey, setRefreshKey] = useState(0);
  const [pop, setPop] = useState(false);
  const clock = useRef(null);
  const popTimer = useRef(null);

  useEffect(() => () => {
    clearInterval(clock.current);
    clearTimeout(popTimer.current);
  }, []);

  const start = () => {
    clearInterval(clock.current);
    clearTimeout(popTimer.current);
    setPop(false);
    setClicks(0); setTime(ROUND); setPhase("playing");
    clock.current = setInterval(() => {
      setTime((t) => {
        if (t <= 1) {
          clearInterval(clock.current);
          setRoundSeq((r) => r + 1);
          setPhase("over");
          return 0;
        }
        return t - 1;
      });
    }, 1000);
  };

  const hit = () => {
    if (phase === "idle") { start(); setClicks(1); return; }
    if (phase !== "playing") return;
    setClicks((c) => c + 1);
    setPop(true);
    clearTimeout(popTimer.current);
    popTimer.current = setTimeout(() => setPop(false), 70);
  };

  const cps = time < ROUND ? (clicks / Math.max(1, ROUND - time)).toFixed(1) : "0.0";

  return (
    <div className="eb-game" data-testid="game-clicker">
      <div className="eb-game-main">
        <div className="eb-hud">
          <span className="eb-hud-item">CLICKS <b data-testid="clicker-score">{clicks}</b></span>
          <span className="eb-hud-item">TIME <b data-testid="clicker-time">{time}</b></span>
          <span className="eb-hud-item">CPS <b data-testid="clicker-cps">{cps}</b></span>
        </div>

        <div className="eb-canvas-wrap">
          <button
            className={`eb-click-pad ${pop ? "pop" : ""}`}
            style={
              hasCustomSkin
                ? {
                    ...swatchCss(clickerSkin),
                    border: `2px solid ${clickerSkin.value || "var(--eb-cyan)"}`,
                    color: "#ffffff",
                    textShadow: "0 2px 6px rgba(0,0,0,0.95)",
                  }
                : undefined
            }
            onClick={hit}
            data-testid="clicker-pad"
          >
            <MousePointerClick size={40} />
            <span>{phase === "playing" ? "CLICK!" : "TAP TO START"}</span>
          </button>
          {phase !== "playing" && (
            <div className="eb-canvas-overlay" data-testid="clicker-overlay">
              {phase === "idle" && (
                <>
                  <div className="eb-ov-title">CLICKER</div>
                  <p>20 seconds · click as fast as possible · highest CPS wins</p>
                  <button className="eb-btn" onClick={start} data-testid="clicker-start"><Play size={14} /> START</button>
                </>
              )}
              {phase === "over" && (
                <>
                  <div className="eb-ov-title">{clicks} CLICKS</div>
                  <p>{cps} clicks per second over {ROUND}s</p>
                  <ScoreSubmit game="clicker" score={clicks} roundKey={roundSeq} onSaved={() => setRefreshKey((k) => k + 1)} />
                  <button className="eb-btn" onClick={start} data-testid="clicker-restart"><RotateCcw size={14} /> PLAY AGAIN</button>
                </>
              )}
            </div>
          )}
        </div>

        <div className="eb-controls">
          <button className="eb-btn" onClick={start} data-testid="clicker-reset"><RotateCcw size={14} /> RESET</button>
        </div>
      </div>

      <Leaderboard game="clicker" refreshKey={refreshKey} />
    </div>
  );
}
