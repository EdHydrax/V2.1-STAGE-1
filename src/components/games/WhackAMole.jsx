import { useCallback, useEffect, useRef, useState } from "react";
import { Play, RotateCcw } from "lucide-react";
import Leaderboard from "@/components/games/Leaderboard";
import ScoreSubmit from "@/components/games/ScoreSubmit";
import { useAuth } from "@/context/AuthContext";
import { swatchCss } from "@/lib/skins";
import { useGameActivity } from "@/lib/activeGame";

const ROUND = 30;

function MoleSvg({ whacked }) {
  return (
    <svg
      viewBox="0 0 80 86"
      className="eb-mole-svg"
      aria-hidden="true"
    >
      {/* Simple rounded ears */}
      <circle cx="20" cy="24" r="7" fill="#5c3a21" stroke="#23150b" strokeWidth="3" />
      <circle cx="60" cy="24" r="7" fill="#5c3a21" stroke="#23150b" strokeWidth="3" />

      {/* Body & head */}
      <path
        d="M16 84 L16 44 C16 20 27 11 40 11 C53 11 64 20 64 44 L64 84 Z"
        fill="#7c4f2a"
        stroke="#23150b"
        strokeWidth="3"
      />

      {/* Eyes (dots vs dizzy X-eyes when whacked) */}
      {whacked ? (
        <g stroke="#1a0f08" strokeWidth="3.2" strokeLinecap="round">
          <line x1="26" y1="31" x2="32" y2="37" />
          <line x1="32" y1="31" x2="26" y2="37" />
          <line x1="48" y1="31" x2="54" y2="37" />
          <line x1="54" y1="31" x2="48" y2="37" />
        </g>
      ) : (
        <g fill="#160d07">
          <circle cx="29" cy="34" r="4" />
          <circle cx="51" cy="34" r="4" />
        </g>
      )}

      {/* Simple muzzle & pink nose */}
      <ellipse cx="40" cy="46" rx="14" ry="9.5" fill="#d9b28c" />
      <ellipse cx="40" cy="43" rx="6" ry="4.4" fill="#f472b6" />

      {/* Simple buck teeth */}
      <rect x="37" y="51" width="6" height="4.5" rx="1" fill="#ffffff" stroke="#23150b" strokeWidth="1.5" />

      {/* Simple rounded paws */}
      <ellipse cx="22" cy="66" rx="6.5" ry="4.5" fill="#e6a8a8" stroke="#23150b" strokeWidth="2.5" />
      <ellipse cx="58" cy="66" rx="6.5" ry="4.5" fill="#e6a8a8" stroke="#23150b" strokeWidth="2.5" />
    </svg>
  );
}

export default function WhackAMole() {
  const { skinItem } = useAuth();
  const whackSkin = skinItem("whack_skin", "whack_skin_default");
  const hasCustomSkin = Boolean(whackSkin && whackSkin.id !== "whack_skin_default");

  const [phase, setPhase] = useState("idle");
  useGameActivity("whack", phase === "playing");
  const [time, setTime] = useState(ROUND);
  const [score, setScore] = useState(0);
  const [active, setActive] = useState(-1);
  const [bonked, setBonked] = useState(-1);
  const [hits, setHits] = useState(0);
  const [misses, setMisses] = useState(0);
  const [roundSeq, setRoundSeq] = useState(0);
  const [refreshKey, setRefreshKey] = useState(0);
  const activeRef = useRef(-1);
  const moleTimer = useRef(null);
  const bonkTimer = useRef(null);
  const clock = useRef(null);

  const stop = useCallback(() => {
    clearTimeout(moleTimer.current);
    clearTimeout(bonkTimer.current);
    clearInterval(clock.current);
  }, []);

  useEffect(() => stop, [stop]);

  const popMole = useCallback(() => {
    const next = Math.floor(Math.random() * 9);
    activeRef.current = next;
    setActive(next);
    const delay = 700 + Math.random() * 500;
    moleTimer.current = setTimeout(() => {
      activeRef.current = -1;
      setActive(-1);
      moleTimer.current = setTimeout(popMole, 180 + Math.random() * 320);
    }, delay);
  }, []);

  const start = () => {
    stop();
    activeRef.current = -1;
    setScore(0); setHits(0); setMisses(0); setTime(ROUND); setActive(-1); setBonked(-1);
    setPhase("playing");
    popMole();
    clock.current = setInterval(() => {
      setTime((t) => {
        if (t <= 1) {
          stop();
          activeRef.current = -1;
          setActive(-1);
          setRoundSeq((r) => r + 1);
          setPhase("over");
          return 0;
        }
        return t - 1;
      });
    }, 1000);
  };

  const whack = (i) => {
    if (phase !== "playing") return;
    if (i === activeRef.current) {
      activeRef.current = -1;
      setActive(-1);
      setBonked(i);
      clearTimeout(bonkTimer.current);
      bonkTimer.current = setTimeout(() => setBonked(-1), 240);
      setHits((h) => h + 1);
      setScore((s) => s + 10);
    } else {
      setMisses((m) => m + 1);
      setScore((s) => Math.max(0, s - 5));
    }
  };

  return (
    <div className="eb-game" data-testid="game-whack">
      <div className="eb-game-main">
        <div className="eb-hud">
          <span className="eb-hud-item">SCORE <b data-testid="whack-score">{score}</b></span>
          <span className="eb-hud-item">TIME <b data-testid="whack-time">{time}</b></span>
          <span className="eb-hud-item">HITS <b data-testid="whack-hits">{hits}</b></span>
          <span className="eb-hud-item">MISS <b>{misses}</b></span>
        </div>

        <div className="eb-canvas-wrap">
          <div
            className="eb-mole-grid"
            data-testid="whack-grid"
            style={
              hasCustomSkin
                ? {
                    ...swatchCss(whackSkin),
                    padding: 12,
                    borderRadius: 8,
                    border: `2px solid ${whackSkin.alt || whackSkin.value || "var(--eb-lime)"}`,
                  }
                : undefined
            }
          >
            {Array.from({ length: 9 }).map((_, i) => {
              const isUp = active === i;
              const isBonked = bonked === i;
              return (
                <button
                  key={i}
                  className={`eb-hole ${isUp ? "up" : ""} ${isBonked ? "bonked" : ""}`}
                  onClick={() => whack(i)}
                  data-testid={`hole-${i}`}
                >
                  <span className="eb-mole">
                    <MoleSvg whacked={isBonked} />
                  </span>
                </button>
              );
            })}
          </div>
          {phase !== "playing" && (
            <div className="eb-canvas-overlay" data-testid="whack-overlay">
              {phase === "idle" && (
                <>
                  <div className="eb-ov-title">WHACK-A-MOLE</div>
                  <p>30 seconds · hit +10, miss -5 · go fast</p>
                  <button className="eb-btn" onClick={start} data-testid="whack-start"><Play size={14} /> START</button>
                </>
              )}
              {phase === "over" && (
                <>
                  <div className="eb-ov-title">TIME UP</div>
                  <p>{hits} hits · score <b>{score}</b></p>
                  <ScoreSubmit game="whack" score={score} roundKey={roundSeq} onSaved={() => setRefreshKey((k) => k + 1)} />
                  <button className="eb-btn" onClick={start} data-testid="whack-restart"><RotateCcw size={14} /> PLAY AGAIN</button>
                </>
              )}
            </div>
          )}
        </div>

        <div className="eb-controls">
          <button className="eb-btn" onClick={start} data-testid="whack-reset"><RotateCcw size={14} /> RESET</button>
        </div>
      </div>

      <Leaderboard game="whack" refreshKey={refreshKey} />
    </div>
  );
}
