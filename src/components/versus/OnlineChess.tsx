import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Chess, type Square } from "chess.js";
import { ArrowLeftRight, Bot, Coins, Crown, Flag, Handshake, Trophy, Volume2, VolumeX, Zap } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { useVersus } from "@/hooks/useVersus";
import Lobby from "@/components/versus/Lobby";
import {
  DEFAULT_BOARD_THEME,
  PIECE_SVGS,
  getCapturedPieces,
  pickCpuMove,
  playChessSound,
} from "@/lib/chessShared";

const CHESS_CLOCK_SECONDS = 600; // 10 min per player

function formatClock(secs: number) {
  const s = Math.max(0, Math.floor(secs));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${m}:${String(rem).padStart(2, "0")}`;
}

export default function OnlineChess({ onLogin }: { onLogin: () => void }) {
  const { user, refreshUser, skinItem } = useAuth();
  const equippedBoard = skinItem("chess_board", "chess_board_default");

  const [game, setGame] = useState(() => new Chess());
  const [myColor, setMyColor] = useState<"w" | "b">("w");
  const [boardFlipped, setBoardFlipped] = useState(false);
  const [selectedSquare, setSelectedSquare] = useState<Square | null>(null);
  const [validMoves, setValidMoves] = useState<string[]>([]);
  const [lastMove, setLastMove] = useState<{ from: string; to: string } | null>(null);
  const [pendingPromo, setPendingPromo] = useState<{ from: Square; to: Square } | null>(null);
  const [moveHistory, setMoveHistory] = useState<string[]>([]);
  const [statusText, setStatusText] = useState("waiting for match...");
  const [cpuLevel, setCpuLevel] = useState<"easy" | "medium" | "hard">("medium");
  const [isCpuThinking, setIsCpuThinking] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [drawOfferedByOpp, setDrawOfferedByOpp] = useState(false);
  const [drawOfferedByMe, setDrawOfferedByMe] = useState(false);
  const [clocks, setClocks] = useState<{ w: number; b: number }>({ w: CHESS_CLOCK_SECONDS, b: CHESS_CLOCK_SECONDS });

  const meIdRef = useRef<string | null>(null);
  const isCpuRef = useRef(false);
  const myColorRef = useRef<"w" | "b">("w");
  const cpuLevelRef = useRef(cpuLevel);
  const soundRef = useRef(soundEnabled);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const cpuTimerRef = useRef<number | null>(null);
  const sendRef = useRef<(msg: unknown) => void>(() => {});
  const phaseRef = useRef<string>("idle");

  useEffect(() => { cpuLevelRef.current = cpuLevel; }, [cpuLevel]);
  useEffect(() => { soundRef.current = soundEnabled; }, [soundEnabled]);

  const clearCpuTimer = useCallback(() => {
    if (cpuTimerRef.current !== null) {
      window.clearTimeout(cpuTimerRef.current);
      cpuTimerRef.current = null;
    }
  }, []);

  useEffect(() => () => clearCpuTimer(), [clearCpuTimer]);

  const computeStatus = useCallback((chess: Chess) => {
    if (chess.isCheckmate()) {
      const winner = chess.turn() === "w" ? "black" : "white";
      return `checkmate — ${winner} wins!`;
    }
    if (chess.isDraw()) {
      if (chess.isStalemate()) return "draw by stalemate";
      if (chess.isThreefoldRepetition()) return "draw by repetition";
      return "draw (insufficient / 50-move)";
    }
    if (chess.inCheck()) {
      return `${chess.turn() === "w" ? "white" : "black"} is in check!`;
    }
    return `${chess.turn() === "w" ? "white" : "black"} to move`;
  }, []);

  const scheduleCpuMove = useCallback((fen: string) => {
    clearCpuTimer();
    const probe = new Chess(fen);
    if (probe.isGameOver()) return;

    setIsCpuThinking(true);
    cpuTimerRef.current = window.setTimeout(() => {
      const next = new Chess(fen);
      const legal = next.moves({ verbose: true });
      if (!legal.length) {
        setIsCpuThinking(false);
        return;
      }
      const chosen = pickCpuMove(next, cpuLevelRef.current);
      const res = next.move({
        from: chosen.from,
        to: chosen.to,
        promotion: chosen.promotion || "q",
      });
      setIsCpuThinking(false);
      if (!res) return;

      setGame(next);
      setLastMove({ from: res.from, to: res.to });
      setMoveHistory(next.history());
      setStatusText(computeStatus(next));

      if (next.isCheckmate()) {
        playChessSound(audioCtxRef, soundRef.current, "gameover");
        sendRef.current({ type: "game_loss", reason: "checkmate by CPU" });
      } else if (next.isDraw()) {
        playChessSound(audioCtxRef, soundRef.current, "gameover");
        const reason = next.isStalemate()
          ? "stalemate"
          : next.isThreefoldRepetition()
          ? "threefold repetition"
          : "draw";
        sendRef.current({ type: "game_draw", reason });
      } else if (next.inCheck()) {
        playChessSound(audioCtxRef, soundRef.current, "check");
      } else {
        playChessSound(audioCtxRef, soundRef.current, res.captured ? "capture" : "move");
      }
    }, 420);
  }, [clearCpuTimer, computeStatus]);

  const onMessage = useCallback(
    (msg: Record<string, unknown>) => {
      if (msg.type === "matched") {
        clearCpuTimer();
        const you = msg.you as { id?: string } | undefined;
        const opp = msg.opponent as { id?: string; cpu?: boolean } | undefined;
        meIdRef.current = you?.id || null;
        isCpuRef.current = Boolean(opp?.cpu);
        const fresh = new Chess();
        setGame(fresh);
        setSelectedSquare(null);
        setValidMoves([]);
        setLastMove(null);
        setPendingPromo(null);
        setMoveHistory([]);
        setIsCpuThinking(false);
        setDrawOfferedByOpp(false);
        setDrawOfferedByMe(false);
        setClocks({ w: CHESS_CLOCK_SECONDS, b: CHESS_CLOCK_SECONDS });
        setStatusText("white to move");
      }

      if (msg.type === "start") {
        const hostId = String(msg.host || "");
        const color: "w" | "b" = meIdRef.current && hostId === meIdRef.current ? "w" : "b";
        myColorRef.current = color;
        setMyColor(color);
        setBoardFlipped(color === "b");
        setStatusText("white to move");
      }

      if (msg.type === "chess_move") {
        const from = String(msg.from || "") as Square;
        const to = String(msg.to || "") as Square;
        const promotion = (msg.promotion ? String(msg.promotion) : "q") as "q" | "r" | "b" | "n";
        setGame((prev) => {
          const next = new Chess(prev.fen());
          try {
            const res = next.move({ from, to, promotion });
            if (!res) return prev;
            setLastMove({ from: res.from, to: res.to });
            setMoveHistory(next.history());
            setSelectedSquare(null);
            setValidMoves([]);
            setDrawOfferedByOpp(false);
            setDrawOfferedByMe(false);
            setStatusText(computeStatus(next));

            if (next.isCheckmate() || next.isDraw()) {
              playChessSound(audioCtxRef, soundRef.current, "gameover");
            } else if (next.inCheck()) {
              playChessSound(audioCtxRef, soundRef.current, "check");
            } else {
              playChessSound(audioCtxRef, soundRef.current, res.captured ? "capture" : "move");
            }
            return next;
          } catch {
            return prev;
          }
        });
      }

      if (msg.type === "chess_draw_offer") {
        setDrawOfferedByOpp(true);
      }

      if (msg.type === "chess_draw_decline") {
        setDrawOfferedByMe(false);
      }

      if (msg.type === "result") {
        clearCpuTimer();
        setIsCpuThinking(false);
        setDrawOfferedByOpp(false);
        setDrawOfferedByMe(false);
        refreshUser().catch(() => {});
      }
    },
    [clearCpuTimer, computeStatus, refreshUser]
  );

  const { phase, info, connect, send, reset } = useVersus("chess", onMessage);
  useEffect(() => { sendRef.current = send; }, [send]);
  useEffect(() => { phaseRef.current = phase; }, [phase]);

  // Active side chess clock tick
  useEffect(() => {
    if (phase !== "playing") return;
    const iv = window.setInterval(() => {
      if (phaseRef.current !== "playing" || game.isGameOver()) return;
      const activeTurn = game.turn();
      setClocks((prev) => {
        const nextVal = Math.max(0, prev[activeTurn] - 1);
        if (nextVal === 0 && activeTurn === myColorRef.current) {
          sendRef.current({ type: "game_loss", reason: "time expired" });
        }
        return { ...prev, [activeTurn]: nextVal };
      });
    }, 1000);
    return () => window.clearInterval(iv);
  }, [phase, game]);

  const executeMove = useCallback(
    (from: Square, to: Square, promotion: "q" | "r" | "b" | "n" = "q") => {
      if (phase !== "playing" || game.turn() !== myColorRef.current) return;
      const next = new Chess(game.fen());
      const res = next.move({ from, to, promotion });
      if (!res) return;

      setGame(next);
      setLastMove({ from, to });
      setMoveHistory(next.history());
      setSelectedSquare(null);
      setValidMoves([]);
      setPendingPromo(null);
      setDrawOfferedByOpp(false);
      setDrawOfferedByMe(false);
      setStatusText(computeStatus(next));

      send({ type: "chess_move", from, to, promotion: res.promotion || undefined, san: res.san });

      if (next.isCheckmate()) {
        playChessSound(audioCtxRef, soundRef.current, "gameover");
        send({ type: "game_win", reason: "checkmate" });
        return;
      }
      if (next.isDraw()) {
        playChessSound(audioCtxRef, soundRef.current, "gameover");
        const reason = next.isStalemate()
          ? "stalemate"
          : next.isThreefoldRepetition()
          ? "threefold repetition"
          : "draw";
        send({ type: "game_draw", reason });
        return;
      }

      if (next.inCheck()) {
        playChessSound(audioCtxRef, soundRef.current, "check");
      } else {
        playChessSound(audioCtxRef, soundRef.current, res.captured ? "capture" : "move");
      }

      if (isCpuRef.current && next.turn() !== myColorRef.current) {
        scheduleCpuMove(next.fen());
      }
    },
    [computeStatus, game, phase, scheduleCpuMove, send]
  );

  const handleSquareClick = (square: Square) => {
    if (phase !== "playing" || isCpuThinking || pendingPromo) return;
    if (game.turn() !== myColor) return;

    const piece = game.get(square);

    if (selectedSquare && validMoves.includes(square)) {
      const legal = game.moves({ square: selectedSquare, verbose: true }).filter((m) => m.to === square);
      if (legal.some((m) => Boolean(m.promotion))) {
        setPendingPromo({ from: selectedSquare, to: square });
        return;
      }
      executeMove(selectedSquare, square, "q");
      return;
    }

    if (piece && piece.color === myColor) {
      setSelectedSquare(square);
      const moves = game.moves({ square, verbose: true });
      setValidMoves(moves.map((m) => m.to));
    } else {
      setSelectedSquare(null);
      setValidMoves([]);
    }
  };

  const captured = useMemo(() => getCapturedPieces(game), [game]);

  if (!user) {
    return (
      <div className="eb-vs-lobby" data-testid="chess-need-login">
        <h3 className="eb-shop-head">ONLINE CHESS</h3>
        <p className="eb-muted">log in to play 1v1 FIDE chess online (or vs CPU) for coins &amp; XP.</p>
        <button className="eb-btn" onClick={onLogin} data-testid="chess-online-login">LOG IN</button>
      </div>
    );
  }

  if (phase === "idle" || phase === "queue" || phase === "room") {
    return (
      <div className="eb-game-single" data-testid="game-chess-online">
        <Lobby
          game="chess"
          phase={phase}
          info={info}
          onConnect={connect}
          onPlayCpu={() => send({ type: "play_cpu" })}
          onCancel={reset}
          extra={
            <div className="eb-controls" style={{ marginTop: 10 }}>
              <span className="eb-muted" style={{ fontSize: 11 }}>CPU STRENGTH (IF NO OPPONENT JOINS):</span>
              {(["easy", "medium", "hard"] as const).map((lvl) => (
                <button
                  key={lvl}
                  type="button"
                  className={`eb-toggle ${cpuLevel === lvl ? "on" : ""}`}
                  onClick={() => setCpuLevel(lvl)}
                >
                  {lvl.toUpperCase()}
                </button>
              ))}
            </div>
          }
        />
      </div>
    );
  }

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
  const displayFiles = boardFlipped ? [...files].reverse() : files;
  const displayRanks = boardFlipped ? [...ranks].reverse() : ranks;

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

  const myTurn = phase === "playing" && game.turn() === myColor;
  const oppColor: "w" | "b" = myColor === "w" ? "b" : "w";
  const result = info.result;

  const renderCapturedRow = (colorPlaying: "w" | "b") => {
    const list = colorPlaying === "w" ? captured.capturedByWhite : captured.capturedByBlack;
    const adv = colorPlaying === "w" ? captured.whiteAdvantage : -captured.whiteAdvantage;
    return (
      <div className="flex items-center gap-0.5 min-h-[20px]">
        {list.map((p, idx) => (
          <span key={idx} className="w-4 h-4 inline-block">
            {PIECE_SVGS[p](colorPlaying === "w" ? "b" : "w")}
          </span>
        ))}
        {adv > 0 && <span className="text-[11px] font-mono ml-1 text-[var(--eb-lime)]">+{adv}</span>}
      </div>
    );
  };

  return (
    <div className="eb-game-single" data-testid="game-chess-online">
      <div className="eb-hud">
        <span className="eb-hud-item">
          {info.opponent?.cpu ? <Bot size={13} /> : <Crown size={13} />} VS <b data-testid="chess-opponent">{info.opponent?.username || "?"}</b>
        </span>
        <span className="eb-hud-item">
          YOU: <b>{myColor === "w" ? "WHITE" : "BLACK"}</b>
        </span>
        {Boolean(info.wager && info.wager > 0) && (
          <span className="eb-hud-item hot">
            <Coins size={13} /> POT <b>{info.pot}</b>
          </span>
        )}
        <span className={`eb-hud-item ${myTurn ? "hot" : ""}`} data-testid="chess-online-status">
          {isCpuThinking ? (
            <>
              <Zap size={12} /> CPU THINKING
            </>
          ) : phase === "over" ? (
            "MATCH OVER"
          ) : myTurn ? (
            `YOUR TURN (${statusText.toUpperCase()})`
          ) : (
            `OPPONENT TURN (${statusText.toUpperCase()})`
          )}
        </span>
      </div>

      {/* Top player bar (opponent unless manually flipped) */}
      <div className="flex items-center justify-between gap-3 max-w-[520px] mb-1.5 px-2 py-1.5 border border-[var(--eb-line)] bg-[#0c0d12]">
        <div className="flex items-center gap-2">
          <span className="text-xs font-mono font-bold text-[var(--eb-cyan)]">
            {boardFlipped ? `${user.username} (YOU)` : info.opponent?.username || "OPPONENT"} · {(boardFlipped ? myColor : oppColor) === "w" ? "WHITE" : "BLACK"}
          </span>
          {renderCapturedRow(boardFlipped ? myColor : oppColor)}
        </div>
        <span className={`font-mono text-sm font-bold px-2 py-0.5 border ${game.turn() === (boardFlipped ? myColor : oppColor) && phase === "playing" ? "border-[var(--eb-lime)] text-[var(--eb-lime)]" : "border-[var(--eb-line)] text-white/70"}`}>
          {formatClock(clocks[boardFlipped ? myColor : oppColor])}
        </span>
      </div>

      <div className="eb-canvas-wrap" style={{ width: "100%", maxWidth: 520 }}>
        <div className="eb-game-panel p-2" style={{ width: "100%" }}>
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
                    data-testid={`chess-sq-${square}`}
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
                  onClick={() => executeMove(pendingPromo.from, pendingPromo.to, p)}
                >
                  <span className="w-6 h-6 inline-block">{PIECE_SVGS[p](myColor)}</span>
                  {p.toUpperCase()}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Bottom player bar */}
      <div className="flex items-center justify-between gap-3 max-w-[520px] mt-1.5 px-2 py-1.5 border border-[var(--eb-line)] bg-[#0c0d12]">
        <div className="flex items-center gap-2">
          <span className="text-xs font-mono font-bold text-[var(--eb-lime)]">
            {boardFlipped ? info.opponent?.username || "OPPONENT" : `${user.username} (YOU)`} · {(boardFlipped ? oppColor : myColor) === "w" ? "WHITE" : "BLACK"}
          </span>
          {renderCapturedRow(boardFlipped ? oppColor : myColor)}
        </div>
        <span className={`font-mono text-sm font-bold px-2 py-0.5 border ${game.turn() === (boardFlipped ? oppColor : myColor) && phase === "playing" ? "border-[var(--eb-lime)] text-[var(--eb-lime)]" : "border-[var(--eb-line)] text-white/70"}`}>
          {formatClock(clocks[boardFlipped ? oppColor : myColor])}
        </span>
      </div>

      {drawOfferedByOpp && phase === "playing" && (
        <div className="eb-controls" style={{ marginTop: 10 }}>
          <span className="text-xs font-mono text-[var(--eb-cyan)]">OPPONENT OFFERS A DRAW:</span>
          <button
            className="eb-btn"
            onClick={() => send({ type: "game_draw", reason: "agreed draw" })}
            data-testid="chess-accept-draw"
          >
            ACCEPT DRAW
          </button>
          <button
            className="eb-toggle"
            onClick={() => {
              setDrawOfferedByOpp(false);
              send({ type: "chess_draw_decline" });
            }}
            data-testid="chess-decline-draw"
          >
            DECLINE
          </button>
        </div>
      )}

      <div className="eb-controls" style={{ marginTop: 10 }}>
        <button className="eb-toggle" onClick={() => setBoardFlipped((f) => !f)} data-testid="chess-online-flip">
          <ArrowLeftRight size={13} /> FLIP BOARD
        </button>
        <button className={`eb-toggle ${soundEnabled ? "on" : ""}`} onClick={() => setSoundEnabled((s) => !s)}>
          {soundEnabled ? <Volume2 size={13} /> : <VolumeX size={13} />} SOUND: {soundEnabled ? "ON" : "OFF"}
        </button>
        {phase === "playing" && !info.opponent?.cpu && (
          <button
            className="eb-toggle"
            disabled={drawOfferedByMe}
            onClick={() => {
              setDrawOfferedByMe(true);
              send({ type: "chess_draw_offer" });
            }}
            data-testid="chess-offer-draw"
          >
            <Handshake size={13} /> {drawOfferedByMe ? "DRAW OFFERED" : "OFFER DRAW"}
          </button>
        )}
        {phase === "playing" && (
          <button className="eb-toggle" onClick={() => send({ type: "forfeit" })} data-testid="chess-resign">
            <Flag size={13} /> RESIGN
          </button>
        )}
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

      {result && (
        <div className="eb-vs-result" data-testid="chess-online-result">
          <div className="eb-ov-title">{result.draw ? "DRAW" : result.you_won ? "VICTORY" : "DEFEAT"}</div>
          <p>{result.draw ? `Match drawn — ${result.reason}` : `${result.winner} wins — ${result.reason}`}</p>
          {result.you_won && (
            <p className="eb-ok" data-testid="chess-online-reward">
              <Trophy size={14} /> +{result.coins_awarded} coins
              {result.bounty_bonus > 0 && ` (incl. ${result.bounty_bonus} bounty)`}
            </p>
          )}
          {result.draw && result.coins_awarded > 0 && (
            <p className="eb-ok">
              <Coins size={14} /> {result.coins_awarded} wager refunded
            </p>
          )}
          {result.xp_awarded && result.xp_awarded > 0 ? (
            <p className="text-xs font-mono" style={{ color: "var(--eb-cyan)" }}>
              +{result.xp_awarded} XP{result.level_up ? ` · LEVEL UP! LV.${result.new_level}` : ""}
            </p>
          ) : null}
          <button className="eb-btn" onClick={reset} data-testid="chess-online-again">PLAY AGAIN</button>
        </div>
      )}
    </div>
  );
}
