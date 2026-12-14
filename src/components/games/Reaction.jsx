import { useEffect, useRef, useState } from "react";
import { Play, RotateCcw, Zap } from "lucide-react";
import Leaderboard from "@/components/games/Leaderboard";
import ScoreSubmit from "@/components/games/ScoreSubmit";
import { useAuth } from "@/context/AuthContext";
import { swatchCss } from "@/lib/skins";
import { useGameActivity } from "@/lib/activeGame";

const ROUNDS = 5;

export default function Reaction() {
  const { skinItem } = useAuth();
  const reactSkin = skinItem("reaction_skin", "reaction_skin_default");
  const hasCustomSkin = Boolean(reactSkin && reactSkin.id !== "reaction_skin_default");

  const [phase, setPhase] = useState("idle"); // idle waiting ready tooSoon done
  useGameActivity("reaction", phase === "waiting" || phase === "ready" || phase === "tooSoon");
  const [times, setTimes] = useState([]);
  const [last, setLast] = useState(null);
  const [round, setRound] = useState(0);
  const [roundSeq, setRoundSeq] = useState(0);
  const [refreshKey, setRefreshKey] = useState(0);
  const startRef = useRef(0);
  const timer = useRef(null);
  const phaseRef = useRef(phase);
  const tapRef = useRef(() => {});

  phaseRef.current = phase;
  useEffect(() => () => clearTimeout(timer.current), []);

  const arm = () => {
    setPhase("waiting");
    const delay = 900 + Math.random() * 2600;
    timer.current = setTimeout(() => {
      startRef.current = performance.now();
      setPhase("ready");
    }, delay);
  };

  const begin = () => { setTimes([]); setRound(0); setLast(null); arm(); };

  const tap = () => {
    if (phase === "idle" || phase === "done") return;
    if (phase === "waiting") {
      clearTimeout(timer.current);
      setTimes([]);
      setRound(0);
      setLast(null);
      setPhase("tooSoon");
      return;
    }
    if (phase === "tooSoon") { begin(); return; }
    if (phase === "ready") {
      const ms = Math.round(performance.now() - startRef.current);
      setLast(ms);
      const next = [...times, ms];
      setTimes(next);
      const r = round + 1;
      setRound(r);
      if (r >= ROUNDS) {
        setRoundSeq((s) => s + 1);
        setPhase("done");
      } else arm();
    }
  };

  tapRef.current = tap;

  const avg = times.length ? Math.round(times.reduce((a, b) => a + b, 0) / times.length) : 0;
  const score = avg ? Math.max(1, Math.min(834, Math.round(100000 / avg))) : 0; // faster -> higher

  const label = {
    idle: "PRESS START", waiting: "wait for GREEN...", ready: "TAP NOW!",
    tooSoon: "too soon! run restarted — tap to go", done: `avg ${avg}ms`,
  }[phase];

  useEffect(() => {
    const onKey = (e) => {
      if (e.repeat) return;
      const tag = document.activeElement?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA") return;
      const curPhase = phaseRef.current;
      if (e.code === "Space" && (curPhase === "waiting" || curPhase === "ready" || curPhase === "tooSoon")) {
        e.preventDefault();
        tapRef.current();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <div className="eb-game" data-testid="game-reaction">
      <div className="eb-game-main">
        <div className="eb-hud">
          <span className="eb-hud-item">ROUND <b data-testid="reaction-round">{Math.min(round + (phase==="done"?0:1), ROUNDS)}/{ROUNDS}</b></span>
          <span className="eb-hud-item">LAST <b data-testid="reaction-last">{last != null ? last + "ms" : "--"}</b></span>
          <span className="eb-hud-item hot">AVG <b>{avg || "--"}</b></span>
        </div>
        <div className="eb-canvas-wrap eb-react-wrap" style={{ display: "block", width: "100%" }}>
          <button
            className={`eb-react-pad ${phase}`}
            style={
              hasCustomSkin
                ? {
                    border: `2px solid ${reactSkin.value || "var(--eb-cyan)"}`,
                    ...(phase === "idle" || phase === "done" ? swatchCss(reactSkin) : {}),
                  }
                : undefined
            }
            onClick={phase === "idle" ? begin : tap}
            data-testid="reaction-pad"
          >
            <Zap size={34} />
            <span>{label}</span>
          </button>
          {phase === "idle" && (
            <div className="eb-canvas-overlay" data-testid="reaction-idle-overlay">
              <div className="eb-ov-title">REACTION</div>
              <p>5 rounds · click or press space when green · faster = higher score</p>
              <button className="eb-btn" onClick={begin} data-testid="reaction-start"><Play size={14} /> START</button>
            </div>
          )}
          {phase === "done" && (
            <div className="eb-canvas-overlay" data-testid="reaction-overlay">
              <div className="eb-ov-title">{avg}ms</div>
              <p>score {score} · faster = higher</p>
              <ScoreSubmit game="reaction" score={score} roundKey={roundSeq} onSaved={() => setRefreshKey((k) => k + 1)} />
              <button className="eb-btn" onClick={begin} data-testid="reaction-again"><RotateCcw size={14} /> PLAY AGAIN</button>
            </div>
          )}
        </div>
        <div className="eb-controls">
          <button className="eb-btn" onClick={begin} data-testid="reaction-reset"><RotateCcw size={14} /> RESET</button>
        </div>
      </div>
      <Leaderboard game="reaction" refreshKey={refreshKey} />
    </div>
  );
}
