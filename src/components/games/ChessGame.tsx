import { useCallback, useEffect, useRef, useState } from "react";
import { Chess, type Square } from "chess.js";
import { Play, RotateCcw, Undo2, ArrowLeftRight, Volume2, VolumeX, Zap, Globe } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import ScoreSubmit from "@/components/games/ScoreSubmit";
import Leaderboard from "@/components/games/Leaderboard";
import OnlineChess from "@/components/versus/OnlineChess";
import { useGameActivity } from "@/lib/activeGame";
import {
  DEFAULT_BOARD_THEME,
  PIECE_SVGS,
  pickCpuMove,
  playChessSound,
} from "@/lib/chessShared";

export default function ChessGame({ onLogin }: { onLogin?: () => void }) {
  const { skinItem } = useAuth();
  const equippedBoard = skinItem("chess_board", "chess_board_default");

  const [phase, setPhase] = useState<"idle" | "playing" | "over">("idle");
  const [game, setGame] = useState(() => new Chess());
  const [selectedSquare, setSelectedSquare] = useState<Square | null>(null);
  const [validMoves, setValidMoves] = useState<string[]>([]);
  const [lastMove, setLastMove] = useState<{ from: string; to: string } | null>(null);
  const [pendingPromo, setPendingPromo] = useState<{ from: Square; to: Square } | null>(null);
  const [playerColor, setPlayerColor] = useState<"w" | "b">("w");
  const [cpuLevel, setCpuLevel] = useState<"easy" | "medium" | "hard">("medium");
  const [gameMode, setGameMode] = useState<"cpu" | "pass" | "online">("cpu");
  useGameActivity("chess", phase === "playing" && gameMode !== "online");
  const [isThinking, setIsThinking] = useState(false);
  const [moveHistory, setMoveHistory] = useState<string[]>([]);
  const [statusText, setStatusText] = useState("white to move");
  const [winner, setWinner] = useState<"w" | "b" | "draw" | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);
  const [soundEnabled, setSoundEnabled] = useState(true);

  const audioCtxRef = useRef<AudioContext | null>(null);
  const cpuTimerRef = useRef<number | null>(null);
  const runIdRef = useRef(0);
  const soundRef = useRef(soundEnabled);
  const cpuLevelRef = useRef(cpuLevel);
  const gameModeRef = useRef<"cpu" | "pass" | "online">(gameMode);
  const playerColorRef = useRef(playerColor);

  useEffect(() => { soundRef.current = soundEnabled; }, [soundEnabled]);
  useEffect(() => { cpuLevelRef.current = cpuLevel; }, [cpuLevel]);
  useEffect(() => { gameModeRef.current = gameMode; }, [gameMode]);
  useEffect(() => { playerColorRef.current = playerColor; }, [playerColor]);

  const clearCpuTimer = useCallback(() => {
    if (cpuTimerRef.current !== null) {
      window.clearTimeout(cpuTimerRef.current);
      cpuTimerRef.current = null;
    }
  }, []);

  useEffect(() => () => clearCpuTimer(), [clearCpuTimer]);

  const playSound = useCallback((type: "move" | "capture" | "check" | "gameover") => {
    playChessSound(audioCtxRef, soundRef.current, type);
  }, []);

  const syncStatus = useCallback((current: Chess) => {
    if (current.isCheckmate()) {
      const winColor = current.turn() === "w" ? "b" : "w";
      setWinner(winColor);
      setPhase("over");
      setStatusText(`checkmate — ${winColor === "w" ? "white" : "black"} wins!`);
      playSound("gameover");
    } else if (current.isDraw()) {
      setWinner("draw");
      setPhase("over");
      setStatusText(
        current.isStalemate()
          ? "draw by stalemate"
          : current.isThreefoldRepetition()
          ? "draw by repetition"
          : "draw (insufficient / 50-move)"
      );
      playSound("gameover");
    } else if (current.inCheck()) {
      setStatusText(`${current.turn() === "w" ? "white" : "black"} is in check!`);
      playSound("check");
    } else {
      setStatusText(`${current.turn() === "w" ? "white" : "black"} to move`);
    }
  }, [playSound]);

  const scheduleCpuMove = useCallback((fen: string, activeRunId: number) => {
    clearCpuTimer();
    const probe = new Chess(fen);
    if (probe.isGameOver()) return;

    setIsThinking(true);
    cpuTimerRef.current = window.setTimeout(() => {
      if (runIdRef.current !== activeRunId) return;
      const next = new Chess(fen);
      const possibleMoves = next.moves({ verbose: true });
      if (possibleMoves.length === 0) {
        setIsThinking(false);
        return;
      }
      const chosen = pickCpuMove(next, cpuLevelRef.current);
      const res = next.move({
        from: chosen.from,
        to: chosen.to,
        promotion: chosen.promotion || "q",
      });

      if (res) {
        setLastMove({ from: res.from, to: res.to });
        setMoveHistory(next.history());
        playSound(res.captured ? "capture" : "move");
      }

      setGame(next);
      setIsThinking(false);
      syncStatus(next);
    }, 320);
  }, [clearCpuTimer, playSound, syncStatus]);

  const startNewGame = useCallback((nextColor = playerColorRef.current, nextMode: "cpu" | "pass" | "online" = gameModeRef.current, beginPlaying = true) => {
    clearCpuTimer();
    runIdRef.current += 1;
    const myRunId = runIdRef.current;
    const fresh = new Chess();

    setGame(fresh);
    setSelectedSquare(null);
    setValidMoves([]);
    setLastMove(null);
    setPendingPromo(null);
    setMoveHistory([]);
    setWinner(null);
    setIsThinking(false);
    setStatusText("white to move");
    setPhase(beginPlaying ? "playing" : "idle");

    if (beginPlaying && nextMode === "cpu" && nextColor === "b") {
      scheduleCpuMove(fresh.fen(), myRunId);
    }
  }, [clearCpuTimer, scheduleCpuMove]);

  const executePlayerMove = useCallback((from: Square, to: Square, promotion: "q" | "r" | "b" | "n" = "q") => {
    const next = new Chess(game.fen());
    const moveRes = next.move({ from, to, promotion });
    if (!moveRes) return;

    setGame(next);
    setLastMove({ from, to });
    setMoveHistory(next.history());
    setSelectedSquare(null);
    setValidMoves([]);
    setPendingPromo(null);
    playSound(moveRes.captured ? "capture" : "move");
    syncStatus(next);

    if (!next.isGameOver() && gameModeRef.current === "cpu" && next.turn() !== playerColorRef.current) {
      scheduleCpuMove(next.fen(), runIdRef.current);
    }
  }, [game, playSound, scheduleCpuMove, syncStatus]);

  const handleSquareClick = (square: Square) => {
    if (phase !== "playing" || winner || isThinking || pendingPromo) return;
    if (gameMode === "cpu" && game.turn() !== playerColor) return;

    const piece = game.get(square);

    if (selectedSquare && validMoves.includes(square)) {
      const legal = game.moves({ square: selectedSquare, verbose: true }).filter((m) => m.to === square);
      if (legal.some((m) => Boolean(m.promotion))) {
        setPendingPromo({ from: selectedSquare, to: square });
        return;
      }
      executePlayerMove(selectedSquare, square, "q");
      return;
    }

    if (piece && piece.color === game.turn()) {
      setSelectedSquare(square);
      const moves = game.moves({ square, verbose: true });
      setValidMoves(moves.map((m) => m.to));
    } else {
      setSelectedSquare(null);
      setValidMoves([]);
    }
  };

  const undoMove = () => {
    if (phase !== "playing" || isThinking || winner) return;
    const minPlies = gameMode === "cpu" ? (playerColor === "b" ? 3 : 2) : 1;
    if (moveHistory.length < minPlies) return;

    const next = new Chess();
    const keepCount = moveHistory.length - (gameMode === "cpu" ? 2 : 1);
    for (let i = 0; i < keepCount; i++) {
      next.move(moveHistory[i]);
    }
    const verboseHist = next.history({ verbose: true });
    const prevLast = verboseHist.length ? verboseHist[verboseHist.length - 1] : null;

    setGame(next);
    setSelectedSquare(null);
    setValidMoves([]);
    setPendingPromo(null);
    setLastMove(prevLast ? { from: prevLast.from, to: prevLast.to } : null);
    setMoveHistory(next.history());
    syncStatus(next);
  };

  const currentTheme =
    equippedBoard && equippedBoard.id !== "chess_board_default"
      ? {
          id: equippedBoard.id,
          name: equippedBoard.name.toUpperCase(),
          light: equippedBoard.alt || "#e0f2fe",
          dark: equippedBoard.value,
        }
      : DEFAULT_BOARD_THEME;

  const files = ["a", "b", "c", "d", "e", "f", "g", "h"];
  const ranks = ["8", "7", "6", "5", "4", "3", "2", "1"];
  const displayFiles = playerColor === "w" ? files : [...files].reverse();
  const displayRanks = playerColor === "w" ? ranks : [...ranks].reverse();

  let checkSquare: string | null = null;
  if (game.inCheck()) {
    const currentTurn = game.turn();
    for (let r = 0; r < 8; r++) {
      for (let f = 0; f < 8; f++) {
        const sq = `${files[f]}${ranks[r]}` as Square;
        const p = game.get(sq);
        if (p && p.type === "k" && p.color === currentTurn) {
          checkSquare = sq;
          break;
        }
      }
    }
  }

  const winScore =
    winner === "draw"
      ? 0
      : gameMode === "pass"
      ? 100
      : winner === playerColor
      ? cpuLevel === "hard"
        ? 300
        : cpuLevel === "medium"
        ? 200
        : 100
      : 0;

  const canUndo =
    phase === "playing" &&
    !isThinking &&
    !winner &&
    moveHistory.length >= (gameMode === "cpu" ? (playerColor === "b" ? 3 : 2) : 1);

  return (
    <div className="eb-game wide" data-testid="game-chess">
      <div className="eb-game-main">
        <div className="eb-hud">
          <span className="eb-hud-item">
            TURN <b>{game.turn() === "w" ? "WHITE" : "BLACK"}</b>
          </span>
          <span className="eb-hud-item">
            MOVES <b>{Math.ceil(moveHistory.length / 2)}</b>
          </span>
          <span className={`eb-hud-item ${game.inCheck() || isThinking ? "hot" : ""}`}>
            {isThinking ? (
              <>
                <Zap size={12} /> CPU THINKING
              </>
            ) : (
              <b>{statusText.toUpperCase()}</b>
            )}
          </span>
        </div>

        <div className="eb-game-subbar">
          <div className="eb-game-subbar-group">
            <span>MODE:</span>
            <button
              className={`eb-toggle ${gameMode === "cpu" ? "on" : ""}`}
              onClick={() => {
                setGameMode("cpu");
                gameModeRef.current = "cpu";
                startNewGame(playerColor, "cpu", phase !== "idle");
              }}
            >
              VS CPU
            </button>
            <button
              className={`eb-toggle ${gameMode === "pass" ? "on" : ""}`}
              onClick={() => {
                setGameMode("pass");
                gameModeRef.current = "pass";
                startNewGame(playerColor, "pass", phase !== "idle");
              }}
            >
              2 PLAYER
            </button>
            <button
              className={`eb-toggle ${gameMode === "online" ? "on" : ""}`}
              onClick={() => {
                clearCpuTimer();
                setGameMode("online");
                gameModeRef.current = "online";
              }}
              data-testid="chess-online-mode"
            >
              <Globe size={12} /> ONLINE 1V1
            </button>
          </div>

          {gameMode === "cpu" && (
            <div className="eb-game-subbar-group">
              <span>CPU:</span>
              {(["easy", "medium", "hard"] as const).map((lvl) => (
                <button
                  key={lvl}
                  className={`eb-toggle ${cpuLevel === lvl ? "on" : ""}`}
                  onClick={() => setCpuLevel(lvl)}
                >
                  {lvl.toUpperCase()}
                </button>
              ))}
            </div>
          )}

          <div className="eb-game-subbar-group">
            <span>BOARD:</span>
            <b style={{ color: "var(--eb-lime)" }}>{currentTheme.name}</b>
          </div>
        </div>

        {gameMode === "online" ? (
          <OnlineChess onLogin={onLogin || (() => {})} />
        ) : (
        <>

        <div className="eb-canvas-wrap" style={{ width: "100%", maxWidth: 520 }}>
          <div
            className="eb-game-panel p-2"
            style={{ width: "100%" }}
          >
            <div className="aspect-square w-full grid grid-cols-8 grid-rows-8 overflow-hidden border-2 border-[var(--eb-line)]">
              {displayRanks.map((rank, rIdx) =>
                displayFiles.map((file, fIdx) => {
                  const square = `${file}${rank}` as Square;
                  const piece = game.get(square);
                  const isLight = (rIdx + fIdx) % 2 === 0;
                  const isSelected = selectedSquare === square;
                  const isValidDest = validMoves.includes(square);
                  const isLastMove = lastMove && (lastMove.from === square || lastMove.to === square);
                  const isCheck = checkSquare === square;

                  return (
                    <button
                      key={square}
                      type="button"
                      onClick={() => handleSquareClick(square)}
                      className="relative aspect-square w-full h-full min-w-0 min-h-0 overflow-hidden flex items-center justify-center select-none focus:outline-hidden p-0.5 cursor-pointer"
                      style={{
                        backgroundColor: isCheck
                          ? "#ef4444"
                          : isSelected
                          ? "#facc15"
                          : isLastMove
                          ? isLight
                            ? "#f7ec74"
                            : "#d6c342"
                          : isLight
                          ? currentTheme.light
                          : currentTheme.dark,
                      }}
                    >
                      {fIdx === 0 && (
                        <span
                          className={`absolute top-0.5 left-1 text-[9px] font-mono font-bold pointer-events-none ${
                            isLight ? "text-neutral-700" : "text-white/80"
                          }`}
                        >
                          {rank}
                        </span>
                      )}
                      {rIdx === 7 && (
                        <span
                          className={`absolute bottom-0.5 right-1 text-[9px] font-mono font-bold pointer-events-none ${
                            isLight ? "text-neutral-700" : "text-white/80"
                          }`}
                        >
                          {file}
                        </span>
                      )}

                      {piece && (
                        <div className="w-[82%] h-[82%] flex items-center justify-center transition-transform hover:scale-105">
                          {PIECE_SVGS[piece.type]?.(piece.color)}
                        </div>
                      )}

                      {isValidDest && (
                        <div
                          className={`absolute rounded-full pointer-events-none ${
                            piece ? "inset-1 border-4 border-black/35" : "w-3 h-3 bg-black/30"
                          }`}
                        />
                      )}
                    </button>
                  );
                })
              )}
            </div>
          </div>

          {pendingPromo && (
            <div className="eb-canvas-overlay">
              <div className="eb-ov-title">PROMOTE PAWN</div>
              <p>choose a piece to promote to</p>
              <div className="flex gap-2">
                {(["q", "r", "b", "n"] as const).map((p) => (
                  <button
                    key={p}
                    className="eb-btn"
                    onClick={() => executePlayerMove(pendingPromo.from, pendingPromo.to, p)}
                  >
                    <span className="w-6 h-6 inline-block">{PIECE_SVGS[p](playerColor)}</span>
                    {p.toUpperCase()}
                  </button>
                ))}
              </div>
            </div>
          )}

          {phase === "idle" && (
            <div className="eb-canvas-overlay" data-testid="chess-overlay">
              <div className="eb-ov-title">CHESS</div>
              <p>full fide rules · click a piece to move · castling, en passant & promotion enabled</p>
              <button
                className="eb-btn"
                onClick={() => startNewGame(playerColor, gameMode, true)}
                data-testid="chess-start"
              >
                <Play size={14} /> START
              </button>
            </div>
          )}

          {phase === "over" && (
            <div className="eb-canvas-overlay" data-testid="chess-overlay">
              <div className="eb-ov-title">{winner === "draw" ? "DRAW" : "GAME OVER"}</div>
              <p>{statusText}</p>
              <ScoreSubmit
                game="chess"
                score={winScore}
                allowSave={winScore > 0}
                won={winScore > 0}
                onSaved={() => setRefreshKey((k) => k + 1)}
              />
              <button
                className="eb-btn"
                onClick={() => startNewGame(playerColor, gameMode, true)}
                data-testid="chess-restart"
              >
                <RotateCcw size={14} /> PLAY AGAIN
              </button>
            </div>
          )}
        </div>

        <div className="eb-controls">
          <button
            className="eb-btn"
            onClick={() => {
              const nextColor = playerColor === "w" ? "b" : "w";
              setPlayerColor(nextColor);
              playerColorRef.current = nextColor;
              startNewGame(nextColor, gameMode, phase !== "idle");
            }}
            data-testid="chess-flip"
          >
            <ArrowLeftRight size={14} /> PLAY AS {playerColor === "w" ? "BLACK" : "WHITE"}
          </button>
          <button
            className="eb-btn"
            onClick={undoMove}
            disabled={!canUndo}
            data-testid="chess-undo"
          >
            <Undo2 size={14} /> UNDO
          </button>
          <button
            className={`eb-toggle ${soundEnabled ? "on" : ""}`}
            onClick={() => setSoundEnabled((s) => !s)}
          >
            {soundEnabled ? <Volume2 size={13} /> : <VolumeX size={13} />} SOUND: {soundEnabled ? "ON" : "OFF"}
          </button>
          <button
            className="eb-btn"
            onClick={() => startNewGame(playerColor, gameMode, true)}
            data-testid="chess-reset"
          >
            <RotateCcw size={14} /> RESET
          </button>
        </div>

        {moveHistory.length > 0 && (
          <div className="eb-game-subbar" style={{ marginTop: 12, maxWidth: 520 }}>
            <div className="eb-game-subbar-group" style={{ width: "100%", maxHeight: 88, overflowY: "auto" }}>
              <span>MOVES:</span>
              {Array.from({ length: Math.ceil(moveHistory.length / 2) }).map((_, i) => (
                <span key={i} style={{ color: "var(--eb-white)" }}>
                  {i + 1}.{moveHistory[i * 2]} {moveHistory[i * 2 + 1] || ""}
                </span>
              ))}
            </div>
          </div>
        )}
        </>
        )}
      </div>

      <Leaderboard game="chess" refreshKey={refreshKey} />
    </div>
  );
}
