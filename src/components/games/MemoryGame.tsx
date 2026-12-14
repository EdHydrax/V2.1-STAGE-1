import React, { useCallback, useEffect, useRef, useState } from "react";
import { Brain, Play, RefreshCw } from "lucide-react";
import { useGameActivity } from "@/lib/activeGame";
import ScoreSubmit from "./ScoreSubmit";
import Leaderboard from "./Leaderboard";

const CLASSIC_PADS = [
  { id: 0, label: "GREEN", color: "#22c55e", glow: "#86efac", freq: 329.63 },
  { id: 1, label: "RED", color: "#ef4444", glow: "#fca5a5", freq: 261.63 },
  { id: 2, label: "YELLOW", color: "#eab308", glow: "#fde047", freq: 392.0 },
  { id: 3, label: "BLUE", color: "#3b82f6", glow: "#93c5fd", freq: 440.0 },
];

export default function MemoryGame({ onLogin: _onLogin }: { onLogin?: () => void }) {
  const [phase, setPhase] = useState<"ready" | "showing" | "input" | "over">("ready");
  const [seq, setSeq] = useState<number[]>([]);
  const [stepIdx, setStepIdx] = useState(0);
  const [litPad, setLitPad] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const [best, setBest] = useState(() => Number(localStorage.getItem("eb_memory_best") || 0));
  const [lbRefresh, setLbRefresh] = useState(0);

  const audioCtxRef = useRef<AudioContext | null>(null);
  const timersRef = useRef<number[]>([]);

  useGameActivity("memory", phase === "showing" || phase === "input");

  const clearTimers = () => {
    for (const id of timersRef.current) window.clearTimeout(id);
    timersRef.current = [];
  };

  useEffect(() => () => clearTimers(), []);

  const playTone = useCallback((freq: number, durMs = 260) => {
    try {
      const AC =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!audioCtxRef.current && AC) audioCtxRef.current = new AC();
      const ac = audioCtxRef.current;
      if (!ac) return;
      if (ac.state === "suspended") ac.resume().catch(() => {});
      const osc = ac.createOscillator();
      const gain = ac.createGain();
      osc.type = "triangle";
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.14, ac.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + durMs / 1000);
      osc.connect(gain);
      gain.connect(ac.destination);
      osc.start();
      osc.stop(ac.currentTime + durMs / 1000);
    } catch {
      // ignore audio context errors
    }
  }, []);

  const playSequence = useCallback(
    (nextSeq: number[]) => {
      clearTimers();
      setPhase("showing");
      setStepIdx(0);
      const speedMs = Math.max(250, 520 - nextSeq.length * 16);
      nextSeq.forEach((padId, idx) => {
        const t1 = window.setTimeout(() => {
          setLitPad(padId);
          playTone(CLASSIC_PADS[padId].freq, speedMs * 0.72);
        }, idx * speedMs + 220);
        const t2 = window.setTimeout(() => {
          setLitPad((cur) => (cur === padId ? null : cur));
        }, idx * speedMs + 220 + speedMs * 0.65);
        timersRef.current.push(t1, t2);
      });
      const done = window.setTimeout(() => {
        setPhase("input");
      }, nextSeq.length * speedMs + 300);
      timersRef.current.push(done);
    },
    [playTone]
  );

  const startGame = useCallback(() => {
    const first = [Math.floor(Math.random() * 4)];
    setSeq(first);
    setScore(0);
    playSequence(first);
  }, [playSequence]);

  const handlePadPress = (id: number) => {
    if (phase !== "input") return;
    setLitPad(id);
    playTone(CLASSIC_PADS[id].freq, 200);
    const t = window.setTimeout(() => setLitPad((cur) => (cur === id ? null : cur)), 180);
    timersRef.current.push(t);

    if (seq[stepIdx] !== id) {
      playTone(110, 420);
      setPhase("over");
      setBest((b) => {
        const nb = Math.max(b, score);
        localStorage.setItem("eb_memory_best", String(nb));
        return nb;
      });
      return;
    }

    const nextStep = stepIdx + 1;
    if (nextStep >= seq.length) {
      const gained = seq.length * 25;
      const nextScore = score + gained;
      setScore(nextScore);
      const nextSeq = [...seq, Math.floor(Math.random() * 4)];
      setSeq(nextSeq);
      const tNext = window.setTimeout(() => playSequence(nextSeq), 420);
      timersRef.current.push(tNext);
    } else {
      setStepIdx(nextStep);
    }
  };

  return (
    <div className="eb-game-layout" data-testid="memory-game">
      <div className="eb-game-main space-y-3">
        <div className="eb-panel p-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="eb-shop-head mb-0 flex items-center gap-2">
              <Brain size={18} /> MEMORY GAME
            </h3>
            <p className="eb-muted text-xs m-0">
              Watch the 4-pad pattern and repeat every tone in order!
            </p>
          </div>
          <div className="eb-hud m-0 items-center gap-3">
            <span>
              ROUND <b>{seq.length || 0}</b>
            </span>
            <span>
              SCORE <b className="eb-score">{score}</b>
            </span>
            <span>
              BEST <b>{best}</b>
            </span>
          </div>
        </div>

        <div className="eb-panel p-5 flex flex-col items-center space-y-4">
          <div className="text-xs font-mono text-[var(--eb-cyan)]">
            {phase === "showing"
              ? "WATCH SEQUENCE..."
              : phase === "input"
              ? `YOUR TURN (${stepIdx + 1}/${seq.length})`
              : phase === "over"
              ? "WRONG PAD!"
              : "4-PAD CLASSIC"}
          </div>

          <div className="grid grid-cols-2 gap-3 w-full max-w-md">
            {CLASSIC_PADS.map((p) => {
              const lit = litPad === p.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => handlePadPress(p.id)}
                  disabled={phase !== "input"}
                  data-testid={`memory-pad-${p.id}`}
                  className="h-28 rounded-lg border-2 font-mono font-bold text-xs tracking-wider transition-all cursor-pointer select-none"
                  style={{
                    backgroundColor: lit ? p.glow : `${p.color}33`,
                    borderColor: lit ? "#ffffff" : p.color,
                    color: lit ? "#090a0f" : "#ffffff",
                    transform: lit ? "scale(1.04)" : "scale(1)",
                    boxShadow: lit ? `0 0 26px ${p.glow}` : "none",
                  }}
                >
                  {p.label}
                </button>
              );
            })}
          </div>

          {phase === "ready" && (
            <button className="eb-btn" onClick={startGame} data-testid="memory-start">
              <Play size={14} /> START MEMORY GAME
            </button>
          )}

          {phase === "over" && (
            <div className="text-center space-y-3 pt-2">
              <div className="text-sm font-mono text-white">
                Reached Round <b>{seq.length}</b> · Final Score:{" "}
                <b className="text-[var(--eb-lime)]">{score}</b>
              </div>
              <ScoreSubmit
                game="memory"
                score={score}
                onSaved={() => setLbRefresh((r) => r + 1)}
              />
              <button className="eb-btn" onClick={startGame} data-testid="memory-retry">
                <RefreshCw size={14} /> TRY AGAIN
              </button>
            </div>
          )}
        </div>
      </div>

      <Leaderboard game="memory" refreshKey={lbRefresh} />
    </div>
  );
}
