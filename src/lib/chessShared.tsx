import type { MutableRefObject, ReactNode } from "react";
import { Chess, type Move, type PieceSymbol } from "chess.js";

export const PIECE_SVGS: Record<string, (color: "w" | "b") => ReactNode> = {
  p: (c) => (
    <svg viewBox="0 0 45 45" className="w-full h-full drop-shadow-md">
      <path
        d="M22.5 9c-2.21 0-4 1.79-4 4 0 .89.29 1.71.78 2.38C17.33 16.5 16 18.59 16 21c0 2.03.94 3.84 2.41 5.03-3 1.06-7.41 5.55-7.41 13.47h23c0-7.92-4.41-12.41-7.41-13.47 1.47-1.19 2.41-3 2.41-5.03 0-2.41-1.33-4.5-3.28-5.62.49-.67.78-1.49.78-2.38 0-2.21-1.79-4-4-4z"
        fill={c === "w" ? "#ffffff" : "#222222"}
        stroke={c === "w" ? "#222222" : "#ffffff"}
        strokeWidth="1.6"
        strokeLinecap="round"
      />
    </svg>
  ),
  r: (c) => (
    <svg viewBox="0 0 45 45" className="w-full h-full drop-shadow-md">
      <g
        fill={c === "w" ? "#ffffff" : "#222222"}
        stroke={c === "w" ? "#222222" : "#ffffff"}
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M9 39h27v-3H9v3zM12 36v-4h21v4H12zM11 14V9h4v2h5V9h5v2h5V9h4v5" />
        <path d="M34 14l-3 3H14l-3-3" />
        <path d="M31 17v12.5H14V17" />
        <path d="M31 29.5l1.5 2.5h-20l1.5-2.5" />
        <path d="M11 39h23" />
      </g>
    </svg>
  ),
  n: (c) => (
    <svg viewBox="0 0 45 45" className="w-full h-full drop-shadow-md">
      <g
        fill={c === "w" ? "#ffffff" : "#222222"}
        stroke={c === "w" ? "#222222" : "#ffffff"}
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M22 10c10.5 1 16.5 8 16 29H15c0-9 10-6.5 8-21" />
        <path d="M24 18c.38 2.91-5.55 7.37-8 9-3 2-2.82 4.34-5 4-1.042-.94 1.41-3.04 0-3-1 0 .19 1.23-1 2-1 0-4.003 1-4-4 0-2 6-12 6-12s1.89-1.9 2-3.5c-.73-.994-.5-2-.5-3 1-1 3 2.5 3 2.5h2s.78-1.992 2.5-3c1 0 1 3 1 3" />
        <circle cx="9.5" cy="25.5" r="1" fill={c === "w" ? "#222222" : "#ffffff"} />
      </g>
    </svg>
  ),
  b: (c) => (
    <svg viewBox="0 0 45 45" className="w-full h-full drop-shadow-md">
      <g
        fill={c === "w" ? "#ffffff" : "#222222"}
        stroke={c === "w" ? "#222222" : "#ffffff"}
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M9 36c3.39-.97 10.11.43 13.5-2 3.39 2.43 10.11 1.03 13.5 2 0 0 1.65.54 3 2-.68.97-1.65.99-3 .5-3.39-.97-10.11.46-13.5-1-3.39 1.46-10.11.03-13.5 1-1.354.49-2.323.47-3-.5 1.354-1.94 3-2 3-2zM15 32c2.5 2.5 12.5 2.5 15 0 .5-1.5 0-2 0-2 0-2.5-2.5-4-2.5-4 5.5-1.5 6-11.5-5-15.5-11 4-10.5 14-5 15.5 0 0-2.5 1.5-2.5 4 0 0-.5.5 0 2zM25 8a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0z" />
        <path d="M17.5 26h10M22.5 21v10" stroke={c === "w" ? "#222222" : "#ffffff"} strokeWidth="1.4" />
      </g>
    </svg>
  ),
  q: (c) => (
    <svg viewBox="0 0 45 45" className="w-full h-full drop-shadow-md">
      <g
        fill={c === "w" ? "#ffffff" : "#222222"}
        stroke={c === "w" ? "#222222" : "#ffffff"}
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M8 12a2 2 0 1 1-4 0 2 2 0 1 1 4 0zM24.5 7.5a2 2 0 1 1-4 0 2 2 0 1 1 4 0zM41 12a2 2 0 1 1-4 0 2 2 0 1 1 4 0zM16 8.5a2 2 0 1 1-4 0 2 2 0 1 1 4 0zM33 8.5a2 2 0 1 1-4 0 2 2 0 1 1 4 0z" />
        <path d="M9 26c8.5-1.5 21-1.5 27 0l2-12-7 11V11l-5.5 13.5-3-15-3 15-5.5-14V25L7 14l2 12z" />
        <path d="M9 26c0 2 1.5 2 2.5 4 1 1.5 1 1 .5 3.5-1.5 1-1.5 2.5-1.5 2.5-1.5 1.5.5 2.5.5 2.5 6.5 1 16.5 1 23 0 0 0 2-1 .5-2.5 0 0 0-1.5-1.5-2.5-.5-2.5-.5-2 .5-3.5 1-2 2.5-2 2.5-4-8.5-1.5-18.5-1.5-27 0z" />
        <path d="M11 38.5c6.5 1 16.5 1 23 0" />
      </g>
    </svg>
  ),
  k: (c) => (
    <svg viewBox="0 0 45 45" className="w-full h-full drop-shadow-md">
      <g
        fill={c === "w" ? "#ffffff" : "#222222"}
        stroke={c === "w" ? "#222222" : "#ffffff"}
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M22.5 11.63V6M20 8h5" stroke={c === "w" ? "#222222" : "#ffffff"} strokeWidth="1.8" />
        <path d="M22.5 25s4.5-7.5 3-10.5c0 0-1-2.5-3-2.5s-3 2.5-3 2.5c-1.5 3 3 10.5 3 10.5" />
        <path d="M11.5 37c5.5 3.5 15.5 3.5 21 0v-7s9-4.5 6-10.5c-4-6.5-13.5-3.5-16 4V23v.5C20 16 10.5 13 6.5 19.5c-3 6 5 10.5 5 10.5v7z" />
        <path d="M11.5 30c5.5-3 15.5-3 21 0m-21 3.5c5.5-3 15.5-3 21 0m-21 3.5c5.5-3 15.5-3 21 0" />
      </g>
    </svg>
  ),
};

export const DEFAULT_BOARD_THEME = {
  id: "chess_board_default",
  name: "TOURNAMENT GREEN",
  light: "#eeeed2",
  dark: "#769656",
};

export const PIECE_VALUES: Record<string, number> = { p: 100, n: 320, b: 330, r: 500, q: 900, k: 20000 };
const CENTER_SQ = new Set(["d4", "d5", "e4", "e5"]);
const EXT_CENTER = new Set(["c3", "c4", "c5", "c6", "d3", "d6", "e3", "e6", "f3", "f4", "f5", "f6"]);

function evaluateBoard(chess: Chess, aiColor: "w" | "b"): number {
  if (chess.isCheckmate()) {
    return chess.turn() === aiColor ? -100000 : 100000;
  }
  if (chess.isDraw()) return 0;

  let total = 0;
  const board = chess.board();
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const cell = board[r][c];
      if (!cell) continue;
      let val = PIECE_VALUES[cell.type] || 0;
      const sq = `${"abcdefgh"[c]}${8 - r}`;
      if (CENTER_SQ.has(sq)) val += 28;
      else if (EXT_CENTER.has(sq)) val += 12;
      if (cell.type === "p") {
        const advance = cell.color === "w" ? 6 - r : r - 1;
        val += advance * 8;
      }
      total += cell.color === aiColor ? val : -val;
    }
  }
  if (chess.inCheck()) {
    total += chess.turn() === aiColor ? -35 : 35;
  }
  return total;
}

export function pickCpuMove(chess: Chess, level: "easy" | "medium" | "hard"): Move {
  const moves = chess.moves({ verbose: true });
  if (level === "easy") {
    return moves[Math.floor(Math.random() * moves.length)];
  }
  const aiColor = chess.turn();
  if (level === "medium") {
    let best = moves[0];
    let bestScore = -Infinity;
    for (const m of moves) {
      let score = Math.random() * 14;
      if (m.captured) score += (PIECE_VALUES[m.captured] || 100) - (PIECE_VALUES[m.piece] || 100) * 0.15;
      if (CENTER_SQ.has(m.to)) score += 30;
      if (m.san.includes("+")) score += 45;
      if (m.san.includes("#")) score += 50000;
      if (m.promotion) score += 800;
      if (score > bestScore) {
        bestScore = score;
        best = m;
      }
    }
    return best;
  }

  const ordered = [...moves].sort((a, b) => {
    const sa = (a.captured ? PIECE_VALUES[a.captured] : 0) + (a.san.includes("+") ? 150 : 0) + (a.promotion ? 700 : 0);
    const sb = (b.captured ? PIECE_VALUES[b.captured] : 0) + (b.san.includes("+") ? 150 : 0) + (b.promotion ? 700 : 0);
    return sb - sa;
  });

  let bestMove = ordered[0];
  let bestVal = -Infinity;

  for (const m of ordered) {
    chess.move(m);
    let score: number;
    if (chess.isCheckmate()) {
      chess.undo();
      return m;
    }
    if (chess.isDraw()) {
      score = 0;
    } else {
      const oppMoves = chess.moves({ verbose: true });
      let minReply = Infinity;
      for (const om of oppMoves) {
        chess.move(om);
        const ev = evaluateBoard(chess, aiColor);
        chess.undo();
        if (ev < minReply) minReply = ev;
        if (minReply <= bestVal) break;
      }
      score = minReply + (Math.random() * 6 - 3);
    }
    chess.undo();

    if (score > bestVal) {
      bestVal = score;
      bestMove = m;
    }
  }
  return bestMove;
}

const START_COUNTS: Record<"p" | "n" | "b" | "r" | "q", number> = { p: 8, n: 2, b: 2, r: 2, q: 1 };
const PIECE_ORDER: Array<"q" | "r" | "b" | "n" | "p"> = ["q", "r", "b", "n", "p"];
const SIMPLE_VAL: Record<"p" | "n" | "b" | "r" | "q", number> = { p: 1, n: 3, b: 3, r: 5, q: 9 };

export function getCapturedPieces(chess: Chess): {
  capturedByWhite: PieceSymbol[];
  capturedByBlack: PieceSymbol[];
  whiteAdvantage: number;
} {
  const onBoardW: Record<string, number> = { p: 0, n: 0, b: 0, r: 0, q: 0 };
  const onBoardB: Record<string, number> = { p: 0, n: 0, b: 0, r: 0, q: 0 };
  for (const row of chess.board()) {
    for (const cell of row) {
      if (!cell || cell.type === "k") continue;
      if (cell.color === "w") onBoardW[cell.type] += 1;
      else onBoardB[cell.type] += 1;
    }
  }
  const capturedByWhite: PieceSymbol[] = [];
  const capturedByBlack: PieceSymbol[] = [];
  let whitePts = 0;
  let blackPts = 0;
  for (const t of PIECE_ORDER) {
    const missingB = Math.max(0, START_COUNTS[t] - onBoardB[t]);
    const missingW = Math.max(0, START_COUNTS[t] - onBoardW[t]);
    for (let i = 0; i < missingB; i++) {
      capturedByWhite.push(t);
      whitePts += SIMPLE_VAL[t];
    }
    for (let i = 0; i < missingW; i++) {
      capturedByBlack.push(t);
      blackPts += SIMPLE_VAL[t];
    }
  }
  return {
    capturedByWhite,
    capturedByBlack,
    whiteAdvantage: whitePts - blackPts,
  };
}

export function playChessSound(
  audioCtxRef: MutableRefObject<AudioContext | null>,
  enabled: boolean,
  type: "move" | "capture" | "check" | "gameover"
) {
  if (!enabled) return;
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

    if (type === "move") {
      osc.type = "sine";
      osc.frequency.setValueAtTime(380, now);
      osc.frequency.exponentialRampToValueAtTime(140, now + 0.08);
      gain.gain.setValueAtTime(0.12, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
      osc.start(now);
      osc.stop(now + 0.08);
    } else if (type === "capture") {
      osc.type = "triangle";
      osc.frequency.setValueAtTime(480, now);
      osc.frequency.exponentialRampToValueAtTime(90, now + 0.12);
      gain.gain.setValueAtTime(0.18, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
      osc.start(now);
      osc.stop(now + 0.12);
    } else if (type === "check") {
      osc.type = "sine";
      osc.frequency.setValueAtTime(650, now);
      osc.frequency.exponentialRampToValueAtTime(880, now + 0.18);
      gain.gain.setValueAtTime(0.15, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
      osc.start(now);
      osc.stop(now + 0.18);
    } else {
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(260, now);
      osc.frequency.exponentialRampToValueAtTime(520, now + 0.3);
      gain.gain.setValueAtTime(0.2, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
      osc.start(now);
      osc.stop(now + 0.3);
    }
  } catch {
    // AudioContext unavailable
  }
}
