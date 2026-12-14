import { useEffect, useRef, useState } from "react";
import { RotateCcw, X, Circle } from "lucide-react";
import Leaderboard from "@/components/games/Leaderboard";
import ScoreSubmit from "@/components/games/ScoreSubmit";
import { useAuth } from "@/context/AuthContext";
import { swatchCss } from "@/lib/skins";
import { useGameActivity } from "@/lib/activeGame";

const LINES = [
  [0, 1, 2], [3, 4, 5], [6, 7, 8],
  [0, 3, 6], [1, 4, 7], [2, 5, 8],
  [0, 4, 8], [2, 4, 6],
];

const checkWinner = (b) => {
  for (const line of LINES) {
    const [a, c, d] = line;
    if (b[a] && b[a] === b[c] && b[a] === b[d]) return { winner: b[a], line };
  }
  return b.every(Boolean) ? { winner: "draw", line: [] } : null;
};

function minimax(b, me, cur) {
  const res = checkWinner(b);
  if (res?.winner === me) return { score: 10 };
  if (res?.winner && res.winner !== "draw") return { score: -10 };
  if (res?.winner === "draw") return { score: 0 };
  const moves = [];
  b.forEach((v, i) => {
    if (!v) {
      const nb = b.slice();
      nb[i] = cur;
      const r = minimax(nb, me, cur === "O" ? "X" : "O");
      moves.push({ i, score: r.score });
    }
  });
  return cur === me
    ? moves.reduce((a, m) => (m.score > a.score ? m : a))
    : moves.reduce((a, m) => (m.score < a.score ? m : a));
}

const cpuMove = (b, diff) => {
  const empty = b.map((v, i) => (v ? null : i)).filter((i) => i !== null);
  if (!empty.length) return null;
  if (diff === "easy") return empty[Math.floor(Math.random() * empty.length)];
  if (diff === "medium") {
    for (const p of ["O", "X"]) {
      for (const [a, c, d] of LINES) {
        const line = [b[a], b[c], b[d]];
        if (line.filter((v) => v === p).length === 2 && line.includes("")) {
          const idx = [a, c, d][line.indexOf("")];
          if (!b[idx]) return idx;
        }
      }
    }
    return empty[Math.floor(Math.random() * empty.length)];
  }
  return minimax(b, "O", "O").i;
};

export default function TicTacToe() {
  const { skinItem } = useAuth();
  const tttSkin = skinItem("ttt_skin", "ttt_skin_default");
  const hasCustomSkin = Boolean(tttSkin && tttSkin.id !== "ttt_skin_default");

  const [board, setBoard] = useState(Array(9).fill(""));
  const [diff, setDiff] = useState("medium");
  const [streak, setStreak] = useState(0);
  const [best, setBest] = useState(0);
  const [winLine, setWinLine] = useState([]);
  const [lastWinner, setLastWinner] = useState(null);
  const [roundSeq, setRoundSeq] = useState(0);
  const [msg, setMsg] = useState("Your move (X)");
  const [locked, setLocked] = useState(false);
  const [over, setOver] = useState(false);
  useGameActivity("ttt", !over && board.some(Boolean));
  const [refreshKey, setRefreshKey] = useState(0);
  const t = useRef(null);
  useEffect(() => () => clearTimeout(t.current), []);

  const finish = (res) => {
    setOver(true);
    setLocked(true);
    setWinLine(res.line || []);
    setLastWinner(res.winner);
    setRoundSeq((r) => r + 1);
    if (res.winner === "X") {
      const s = streak + 1;
      setStreak(s);
      setBest((b) => Math.max(b, s));
      setMsg("You win! ★ Streak extended");
    } else if (res.winner === "O") {
      setStreak(0);
      setMsg("CPU wins — streak reset");
    } else {
      setMsg("Draw! Play next round");
    }
  };

  const play = (i) => {
    if (locked || board[i] || over) return;
    const nb = board.slice();
    nb[i] = "X";
    setBoard(nb);
    let res = checkWinner(nb);
    if (res) return finish(res);
    setLocked(true);
    setMsg("CPU thinking...");
    t.current = setTimeout(() => {
      const move = cpuMove(nb, diff);
      if (move != null) nb[move] = "O";
      setBoard(nb.slice());
      res = checkWinner(nb);
      if (res) finish(res);
      else {
        setLocked(false);
        setMsg("Your move (X)");
      }
    }, 320);
  };

  const reset = () => {
    clearTimeout(t.current);
    setBoard(Array(9).fill(""));
    setWinLine([]);
    setLastWinner(null);
    setLocked(false);
    setOver(false);
    setMsg("Your move (X)");
  };

  return (
    <div className="eb-game" data-testid="game-ttt">
      <div className="eb-game-main">
        <div className="eb-hud">
          <span className="eb-hud-item">STREAK <b data-testid="ttt-streak">{streak}</b></span>
          <span className="eb-hud-item hot">BEST <b data-testid="ttt-best">{best}</b></span>
        </div>
        <div className="eb-diff" data-testid="ttt-diff">
          <span>CPU:</span>
          {["easy", "medium", "hard"].map((d) => (
            <button
              key={d}
              className={diff === d ? "on" : ""}
              onClick={() => {
                setDiff(d);
                reset();
              }}
              data-testid={`ttt-diff-${d}`}
            >
              {d.toUpperCase()}
            </button>
          ))}
        </div>
        <div className="eb-canvas-wrap">
          <div
            className="eb-ttt-board"
            style={
              hasCustomSkin
                ? {
                    ...swatchCss(tttSkin),
                    padding: 8,
                    borderRadius: 6,
                    border: `2px solid ${tttSkin.value || "var(--eb-cyan)"}`,
                  }
                : undefined
            }
          >
            {board.map((v, i) => {
              const isWin = winLine.includes(i);
              return (
                <button
                  key={i}
                  onClick={() => play(i)}
                  disabled={locked || Boolean(v) || over}
                  data-testid={`ttt-cell-${i}`}
                  className={`eb-ttt-cell ${isWin ? "win" : ""}`}
                >
                  {v === "X" && (
                    <X
                      size={44}
                      style={{ color: hasCustomSkin ? tttSkin.value || "var(--eb-cyan)" : "var(--eb-cyan)" }}
                      strokeWidth={3}
                    />
                  )}
                  {v === "O" && (
                    <Circle
                      size={36}
                      style={{ color: hasCustomSkin ? tttSkin.alt || "var(--eb-magenta)" : "var(--eb-magenta)" }}
                      strokeWidth={3}
                    />
                  )}
                </button>
              );
            })}
          </div>
          <div className="eb-ttt-msg" data-testid="ttt-msg">{msg}</div>
        </div>
        <div className="eb-controls">
          <button className="eb-btn" onClick={reset} data-testid="ttt-reset">
            <RotateCcw size={14} /> {over ? "PLAY AGAIN" : "RESET"}
          </button>
          {over ? (
            <ScoreSubmit
              key="over"
              game="ttt"
              score={best}
              allowSave={best > 0}
              won={lastWinner === "X"}
              roundKey={roundSeq}
              onSaved={() => setRefreshKey((k) => k + 1)}
            />
          ) : (
            best > 0 && <ScoreSubmit key="live" game="ttt" score={best} skipPlayXp onSaved={() => setRefreshKey((k) => k + 1)} />
          )}
        </div>
      </div>
      <Leaderboard game="ttt" refreshKey={refreshKey} />
    </div>
  );
}
