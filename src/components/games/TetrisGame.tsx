import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, Pause, Play, RotateCcw, Volume2, VolumeX } from "lucide-react";
import ScoreSubmit from "@/components/games/ScoreSubmit";
import Leaderboard from "@/components/games/Leaderboard";
import { useAuth } from "@/context/AuthContext";
import { useGameActivity } from "@/lib/activeGame";
import { swatchCss } from "@/lib/skins";

const COLS = 10;
const ROWS = 20;
const BLOCK_SIZE = 24;

type Matrix = number[][];

const SHAPES: Record<string, { matrix: Matrix; color: string; ghostColor: string }> = {
  I: {
    matrix: [
      [0, 0, 0, 0],
      [1, 1, 1, 1],
      [0, 0, 0, 0],
      [0, 0, 0, 0],
    ],
    color: "#00f0ff",
    ghostColor: "rgba(0, 240, 255, 0.25)",
  },
  J: {
    matrix: [
      [2, 0, 0],
      [2, 2, 2],
      [0, 0, 0],
    ],
    color: "#3b82f6",
    ghostColor: "rgba(59, 130, 246, 0.25)",
  },
  L: {
    matrix: [
      [0, 0, 3],
      [3, 3, 3],
      [0, 0, 0],
    ],
    color: "#f97316",
    ghostColor: "rgba(249, 115, 22, 0.25)",
  },
  O: {
    matrix: [
      [4, 4],
      [4, 4],
    ],
    color: "#facc15",
    ghostColor: "rgba(250, 204, 21, 0.25)",
  },
  S: {
    matrix: [
      [0, 5, 5],
      [5, 5, 0],
      [0, 0, 0],
    ],
    color: "#22c55e",
    ghostColor: "rgba(34, 197, 94, 0.25)",
  },
  T: {
    matrix: [
      [0, 6, 0],
      [6, 6, 6],
      [0, 0, 0],
    ],
    color: "#a855f7",
    ghostColor: "rgba(168, 85, 247, 0.25)",
  },
  Z: {
    matrix: [
      [7, 7, 0],
      [0, 7, 7],
      [0, 0, 0],
    ],
    color: "#ef4444",
    ghostColor: "rgba(239, 68, 68, 0.25)",
  },
};

const COLOR_MAP: Record<number, string> = {
  1: "#00f0ff",
  2: "#3b82f6",
  3: "#f97316",
  4: "#facc15",
  5: "#22c55e",
  6: "#a855f7",
  7: "#ef4444",
};

interface Piece {
  type: string;
  matrix: Matrix;
  x: number;
  y: number;
}

export default function TetrisGame() {
  const { skinItem } = useAuth();
  const tetrisSkin = skinItem("tetris_skin", "tetris_skin_default");
  const hasCustomSkin = Boolean(tetrisSkin && tetrisSkin.id !== "tetris_skin_default");
  const skinRef = useRef(tetrisSkin);
  skinRef.current = tetrisSkin;

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const nextCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const holdCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const [phase, setPhase] = useState<"idle" | "playing" | "paused" | "gameover">("idle");
  useGameActivity("tetris", phase === "playing" || phase === "paused");
  const [score, setScore] = useState(0);
  const [lines, setLines] = useState(0);
  const [level, setLevel] = useState(1);
  const [survivalTime, setSurvivalTime] = useState(0);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [roundSeq, setRoundSeq] = useState(1);
  const [refreshKey, setRefreshKey] = useState(0);

  const audioCtxRef = useRef<AudioContext | null>(null);
  const soundRef = useRef(soundEnabled);

  useEffect(() => {
    soundRef.current = soundEnabled;
  }, [soundEnabled]);

  useEffect(() => {
    return () => {
      audioCtxRef.current?.close().catch(() => {});
      audioCtxRef.current = null;
    };
  }, []);

  const stateRef = useRef({
    board: Array.from({ length: ROWS }, () => Array(COLS).fill(0)) as Matrix,
    currentPiece: null as Piece | null,
    nextQueue: [] as string[],
    holdPiece: null as string | null,
    canHold: true,
    score: 0,
    lines: 0,
    level: 1,
    dropCounter: 0,
    lastTime: 0,
    activeMs: 0,
    elapsedSeconds: 0,
    phase: "idle" as "idle" | "playing" | "paused" | "gameover",
  });

  useEffect(() => {
    stateRef.current.phase = phase;
  }, [phase]);

  const playSfx = useCallback((type: "move" | "rotate" | "drop" | "clear" | "tetris" | "gameover") => {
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

      if (type === "move") {
        osc.type = "sine";
        osc.frequency.setValueAtTime(300, now);
        osc.frequency.exponentialRampToValueAtTime(150, now + 0.04);
        gain.gain.setValueAtTime(0.08, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.04);
        osc.start(now);
        osc.stop(now + 0.04);
      } else if (type === "rotate") {
        osc.type = "sine";
        osc.frequency.setValueAtTime(450, now);
        osc.frequency.exponentialRampToValueAtTime(600, now + 0.06);
        gain.gain.setValueAtTime(0.1, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
        osc.start(now);
        osc.stop(now + 0.06);
      } else if (type === "drop") {
        osc.type = "triangle";
        osc.frequency.setValueAtTime(160, now);
        osc.frequency.exponentialRampToValueAtTime(40, now + 0.09);
        gain.gain.setValueAtTime(0.2, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
        osc.start(now);
        osc.stop(now + 0.09);
      } else if (type === "clear") {
        osc.type = "sine";
        osc.frequency.setValueAtTime(520, now);
        osc.frequency.exponentialRampToValueAtTime(880, now + 0.15);
        gain.gain.setValueAtTime(0.2, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
        osc.start(now);
        osc.stop(now + 0.15);
      } else if (type === "tetris") {
        osc.type = "sawtooth";
        osc.frequency.setValueAtTime(440, now);
        osc.frequency.exponentialRampToValueAtTime(880, now + 0.3);
        gain.gain.setValueAtTime(0.25, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
        osc.start(now);
        osc.stop(now + 0.3);
      } else {
        osc.type = "sawtooth";
        osc.frequency.setValueAtTime(260, now);
        osc.frequency.exponentialRampToValueAtTime(45, now + 0.45);
        gain.gain.setValueAtTime(0.22, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.45);
        osc.start(now);
        osc.stop(now + 0.45);
      }
    } catch {
      // AudioContext unavailable
    }
  }, []);

  const drawMiniBoard = useCallback((canvas: HTMLCanvasElement | null, type: string | null) => {
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    ctx.fillStyle = "#0d0d0f";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    if (!type || !SHAPES[type]) return;
    const m = SHAPES[type].matrix;
    const color = SHAPES[type].color;
    const size = 16;
    const offsetX = Math.floor((canvas.width - m[0].length * size) / 2);
    const offsetY = Math.floor((canvas.height - m.length * size) / 2);

    for (let y = 0; y < m.length; y++) {
      for (let x = 0; x < m[y].length; x++) {
        if (m[y][x] !== 0) {
          ctx.fillStyle = color;
          ctx.fillRect(offsetX + x * size + 1, offsetY + y * size + 1, size - 2, size - 2);
        }
      }
    }
  }, []);

  const createPiece = (type: string): Piece => {
    const shape = SHAPES[type];
    return {
      type,
      matrix: shape.matrix.map((row) => [...row]),
      x: Math.floor(COLS / 2) - Math.floor(shape.matrix[0].length / 2),
      y: 0,
    };
  };

  const refillQueue = (queue: string[]) => {
    const keys = Object.keys(SHAPES);
    while (queue.length < 5) {
      queue.push(keys[Math.floor(Math.random() * keys.length)]);
    }
  };

  const collide = (board: Matrix, piece: Piece, offset = { x: 0, y: 0 }): boolean => {
    const m = piece.matrix;
    for (let y = 0; y < m.length; ++y) {
      for (let x = 0; x < m[y].length; ++x) {
        if (m[y][x] !== 0) {
          const newX = piece.x + x + offset.x;
          const newY = piece.y + y + offset.y;
          if (newX < 0 || newX >= COLS || newY >= ROWS) return true;
          if (newY >= 0 && board[newY][newX] !== 0) return true;
        }
      }
    }
    return false;
  };

  const rotateMatrix = (matrix: Matrix): Matrix => {
    const N = matrix.length;
    const result: Matrix = Array.from({ length: N }, () => Array(N).fill(0));
    for (let y = 0; y < N; ++y) {
      for (let x = 0; x < N; ++x) {
        result[x][N - 1 - y] = matrix[y][x];
      }
    }
    return result;
  };

  const lockPiece = useCallback(() => {
    const s = stateRef.current;
    if (!s.currentPiece) return;

    const m = s.currentPiece.matrix;
    for (let y = 0; y < m.length; ++y) {
      for (let x = 0; x < m[y].length; ++x) {
        if (m[y][x] !== 0) {
          const by = s.currentPiece.y + y;
          const bx = s.currentPiece.x + x;
          if (by < 0) {
            s.phase = "gameover";
            setPhase("gameover");
            playSfx("gameover");
            return;
          }
          s.board[by][bx] = m[y][x];
        }
      }
    }

    let linesCleared = 0;
    for (let y = ROWS - 1; y >= 0; --y) {
      if (s.board[y].every((cell) => cell !== 0)) {
        s.board.splice(y, 1);
        s.board.unshift(Array(COLS).fill(0));
        linesCleared++;
        y++;
      }
    }

    if (linesCleared > 0) {
      const lineScores = [0, 100, 300, 500, 800];
      s.score += (lineScores[linesCleared] || 100) * s.level;
      s.lines += linesCleared;
      s.level = Math.floor(s.lines / 10) + 1;

      setScore(s.score);
      setLines(s.lines);
      setLevel(s.level);
      playSfx(linesCleared === 4 ? "tetris" : "clear");
    }

    s.currentPiece = createPiece(s.nextQueue.shift()!);
    refillQueue(s.nextQueue);
    s.canHold = true;
    drawMiniBoard(nextCanvasRef.current, s.nextQueue[0]);

    if (collide(s.board, s.currentPiece)) {
      s.phase = "gameover";
      setPhase("gameover");
      playSfx("gameover");
    }
  }, [drawMiniBoard, playSfx]);

  const rotatePiece = useCallback(() => {
    const s = stateRef.current;
    if (!s.currentPiece || s.phase !== "playing") return;
    const originalMatrix = s.currentPiece.matrix;
    const rotated = rotateMatrix(originalMatrix);
    const originalX = s.currentPiece.x;

    s.currentPiece.matrix = rotated;
    const kicks = [0, -1, 1, -2, 2];
    for (const k of kicks) {
      s.currentPiece.x = originalX + k;
      if (!collide(s.board, s.currentPiece)) {
        playSfx("rotate");
        return;
      }
    }
    s.currentPiece.matrix = originalMatrix;
    s.currentPiece.x = originalX;
  }, [playSfx]);

  const movePiece = useCallback((dir: number) => {
    const s = stateRef.current;
    if (!s.currentPiece || s.phase !== "playing") return;
    if (!collide(s.board, s.currentPiece, { x: dir, y: 0 })) {
      s.currentPiece.x += dir;
      playSfx("move");
    }
  }, [playSfx]);

  const dropPiece = useCallback(() => {
    const s = stateRef.current;
    if (!s.currentPiece || s.phase !== "playing") return;
    if (!collide(s.board, s.currentPiece, { x: 0, y: 1 })) {
      s.currentPiece.y += 1;
      s.dropCounter = 0;
    } else {
      lockPiece();
    }
  }, [lockPiece]);

  const hardDrop = useCallback(() => {
    const s = stateRef.current;
    if (!s.currentPiece || s.phase !== "playing") return;
    let dropDist = 0;
    while (!collide(s.board, s.currentPiece, { x: 0, y: 1 })) {
      s.currentPiece.y += 1;
      dropDist += 1;
    }
    s.score += dropDist * 2;
    setScore(s.score);
    playSfx("drop");
    lockPiece();
  }, [lockPiece, playSfx]);

  const holdCurrentPiece = useCallback(() => {
    const s = stateRef.current;
    if (!s.currentPiece || !s.canHold || s.phase !== "playing") return;

    const currentType = s.currentPiece.type;
    if (s.holdPiece) {
      s.currentPiece = createPiece(s.holdPiece);
      s.holdPiece = currentType;
    } else {
      s.holdPiece = currentType;
      s.currentPiece = createPiece(s.nextQueue.shift()!);
      refillQueue(s.nextQueue);
    }
    s.canHold = false;
    drawMiniBoard(holdCanvasRef.current, s.holdPiece);
    drawMiniBoard(nextCanvasRef.current, s.nextQueue[0]);
    playSfx("rotate");
  }, [drawMiniBoard, playSfx]);

  const startGame = useCallback(() => {
    const s = stateRef.current;
    s.board = Array.from({ length: ROWS }, () => Array(COLS).fill(0));
    s.nextQueue = [];
    refillQueue(s.nextQueue);
    s.currentPiece = createPiece(s.nextQueue.shift()!);
    s.holdPiece = null;
    s.canHold = true;
    s.score = 0;
    s.lines = 0;
    s.level = 1;
    s.dropCounter = 0;
    s.lastTime = performance.now();
    s.activeMs = 0;
    s.elapsedSeconds = 0;
    s.phase = "playing";

    setScore(0);
    setLines(0);
    setLevel(1);
    setSurvivalTime(0);
    setRoundSeq((r) => r + 1);
    setPhase("playing");

    drawMiniBoard(nextCanvasRef.current, s.nextQueue[0]);
    drawMiniBoard(holdCanvasRef.current, null);
  }, [drawMiniBoard]);

  useEffect(() => {
    drawMiniBoard(nextCanvasRef.current, null);
    drawMiniBoard(holdCanvasRef.current, null);
  }, [drawMiniBoard]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const tag = document.activeElement?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA") return;

      if (e.code === "KeyP") {
        e.preventDefault();
        if (stateRef.current.phase === "playing") {
          stateRef.current.phase = "paused";
          setPhase("paused");
        } else if (stateRef.current.phase === "paused") {
          stateRef.current.lastTime = performance.now();
          stateRef.current.phase = "playing";
          setPhase("playing");
        }
        return;
      }

      if (stateRef.current.phase === "idle" && e.code === "Space") {
        e.preventDefault();
        startGame();
        return;
      }

      if (stateRef.current.phase !== "playing") return;

      if (e.code === "ArrowLeft" || e.code === "KeyA") {
        e.preventDefault();
        movePiece(-1);
      } else if (e.code === "ArrowRight" || e.code === "KeyD") {
        e.preventDefault();
        movePiece(1);
      } else if (e.code === "ArrowDown" || e.code === "KeyS") {
        e.preventDefault();
        dropPiece();
      } else if (e.code === "ArrowUp" || e.code === "KeyW") {
        e.preventDefault();
        rotatePiece();
      } else if (e.code === "Space") {
        e.preventDefault();
        hardDrop();
      } else if (e.code === "ShiftLeft" || e.code === "ShiftRight" || e.code === "KeyC") {
        e.preventDefault();
        holdCurrentPiece();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [dropPiece, hardDrop, holdCurrentPiece, movePiece, rotatePiece, startGame]);

  useEffect(() => {
    let animId = 0;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const drawBlock = (x: number, y: number, color: string) => {
      const px = x * BLOCK_SIZE;
      const py = y * BLOCK_SIZE;
      ctx.fillStyle = color;
      ctx.fillRect(px + 1, py + 1, BLOCK_SIZE - 2, BLOCK_SIZE - 2);
      ctx.fillStyle = "rgba(255,255,255,0.35)";
      ctx.fillRect(px + 1, py + 1, BLOCK_SIZE - 2, 3);
      ctx.fillRect(px + 1, py + 1, 3, BLOCK_SIZE - 2);
      ctx.fillStyle = "rgba(0,0,0,0.35)";
      ctx.fillRect(px + 1, py + BLOCK_SIZE - 4, BLOCK_SIZE - 2, 3);
      ctx.fillRect(px + BLOCK_SIZE - 4, py + 1, 3, BLOCK_SIZE - 2);
    };

    const loop = (time: number) => {
      animId = requestAnimationFrame(loop);
      const s = stateRef.current;
      const dt = s.lastTime ? Math.min(100, Math.max(0, time - s.lastTime)) : 0;
      s.lastTime = time;

      if (s.phase === "playing") {
        s.activeMs += dt;
        const nextSec = Math.floor(s.activeMs / 1000);
        if (nextSec !== s.elapsedSeconds) {
          s.elapsedSeconds = nextSec;
          setSurvivalTime(nextSec);
        }

        const dropInterval = Math.max(100, 1000 - (s.level - 1) * 85);
        s.dropCounter += dt;
        if (s.dropCounter > dropInterval) {
          dropPiece();
        }
      }

      ctx.fillStyle = "#0d0d0f";
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      const eqSkin = skinRef.current;
      const customMatrix = eqSkin && eqSkin.id !== "tetris_skin_default";
      if (customMatrix && eqSkin?.value) {
        ctx.save();
        ctx.globalAlpha = 0.08;
        ctx.fillStyle = eqSkin.value;
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.restore();
      }
      ctx.strokeStyle = customMatrix && eqSkin?.value ? `${eqSkin.value}28` : "rgba(255,255,255,0.05)";
      ctx.lineWidth = 1;
      for (let x = 0; x <= COLS; x++) {
        ctx.beginPath();
        ctx.moveTo(x * BLOCK_SIZE, 0);
        ctx.lineTo(x * BLOCK_SIZE, ROWS * BLOCK_SIZE);
        ctx.stroke();
      }
      for (let y = 0; y <= ROWS; y++) {
        ctx.beginPath();
        ctx.moveTo(0, y * BLOCK_SIZE);
        ctx.lineTo(COLS * BLOCK_SIZE, y * BLOCK_SIZE);
        ctx.stroke();
      }

      for (let y = 0; y < ROWS; y++) {
        for (let x = 0; x < COLS; x++) {
          const val = s.board[y][x];
          if (val !== 0) drawBlock(x, y, COLOR_MAP[val] || "#ffffff");
        }
      }

      if (s.currentPiece && (s.phase === "playing" || s.phase === "paused")) {
        let ghostY = s.currentPiece.y;
        while (!collide(s.board, { ...s.currentPiece, y: ghostY + 1 })) {
          ghostY++;
        }

        const ghostColor = SHAPES[s.currentPiece.type]?.ghostColor || "rgba(255,255,255,0.2)";
        const m = s.currentPiece.matrix;
        for (let y = 0; y < m.length; y++) {
          for (let x = 0; x < m[y].length; x++) {
            if (m[y][x] !== 0) {
              ctx.strokeStyle = ghostColor;
              ctx.lineWidth = 2;
              ctx.strokeRect((s.currentPiece.x + x) * BLOCK_SIZE + 2, (ghostY + y) * BLOCK_SIZE + 2, BLOCK_SIZE - 4, BLOCK_SIZE - 4);
            }
          }
        }

        for (let y = 0; y < m.length; y++) {
          for (let x = 0; x < m[y].length; x++) {
            if (m[y][x] !== 0) {
              drawBlock(s.currentPiece.x + x, s.currentPiece.y + y, SHAPES[s.currentPiece.type].color);
            }
          }
        }
      }
    };

    animId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(animId);
  }, [dropPiece]);

  const formatTime = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${m}:${String(s).padStart(2, "0")}`;
  };

  return (
    <div className="eb-game wide" data-testid="game-tetris">
      <div className="eb-game-main">
        <div className="eb-hud">
          <span className="eb-hud-item">
            SCORE <b data-testid="tetris-score">{score}</b>
          </span>
          <span className="eb-hud-item">
            TIME <b>{formatTime(survivalTime)}</b>
          </span>
          <span className="eb-hud-item">
            LINES <b>{lines}</b>
          </span>
          <span className="eb-hud-item hot">
            LEVEL <b>{level}</b>
          </span>
        </div>

        <div className="eb-tetris-stage">
          <div className="eb-tetris-side">
            <div className="eb-tetris-box">
              <div className="eb-tetris-box-title">HOLD [C]</div>
              <canvas ref={holdCanvasRef} width={80} height={80} className="eb-canvas mx-auto" />
            </div>
            <div className="eb-tetris-box">
              <div className="eb-tetris-box-title">NEXT</div>
              <canvas ref={nextCanvasRef} width={80} height={80} className="eb-canvas mx-auto" />
            </div>
          </div>

          <div
            className="eb-canvas-wrap"
            style={
              hasCustomSkin
                ? {
                    ...swatchCss(tetrisSkin),
                    padding: 6,
                    borderColor: tetrisSkin?.value || "var(--eb-cyan)",
                  }
                : undefined
            }
          >
            <canvas
              ref={canvasRef}
              width={COLS * BLOCK_SIZE}
              height={ROWS * BLOCK_SIZE}
              className="eb-canvas"
              data-testid="tetris-canvas"
            />

            {phase !== "playing" && (
              <div className="eb-canvas-overlay" data-testid="tetris-overlay">
                {phase === "idle" && (
                  <>
                    <div className="eb-ov-title">TETRIS</div>
                    <p>arrows / WASD to move & rotate · space hard drop · C hold · P pause</p>
                    <button className="eb-btn" onClick={startGame} data-testid="tetris-start">
                      <Play size={14} /> START
                    </button>
                  </>
                )}

                {phase === "paused" && (
                  <>
                    <div className="eb-ov-title">PAUSED</div>
                    <button
                      className="eb-btn"
                      onClick={() => {
                        stateRef.current.lastTime = performance.now();
                        setPhase("playing");
                      }}
                      data-testid="tetris-resume"
                    >
                      <Play size={14} /> RESUME
                    </button>
                  </>
                )}

                {phase === "gameover" && (
                  <>
                    <div className="eb-ov-title">GAME OVER</div>
                    <p>
                      scored <b>{score}</b> · survived <b>{formatTime(survivalTime)}</b>
                    </p>
                    <ScoreSubmit
                      game="tetris"
                      score={score}
                      timeSeconds={survivalTime}
                      roundKey={roundSeq}
                      onSaved={() => setRefreshKey((k) => k + 1)}
                    />
                    <button className="eb-btn" onClick={startGame} data-testid="tetris-restart">
                      <RotateCcw size={14} /> PLAY AGAIN
                    </button>
                  </>
                )}
              </div>
            )}
          </div>
        </div>

        <div className="eb-controls">
          {phase === "playing" && (
            <button className="eb-btn" onClick={() => setPhase("paused")} data-testid="tetris-pause">
              <Pause size={14} /> PAUSE
            </button>
          )}
          <button
            className={`eb-toggle ${soundEnabled ? "on" : ""}`}
            onClick={() => setSoundEnabled((s) => !s)}
          >
            {soundEnabled ? <Volume2 size={13} /> : <VolumeX size={13} />} SOUND: {soundEnabled ? "ON" : "OFF"}
          </button>
          <button className="eb-btn" onClick={startGame} data-testid="tetris-reset">
            <RotateCcw size={14} /> RESET
          </button>
        </div>

        <div className="eb-controls md:hidden">
          <button className="eb-toggle" onClick={() => movePiece(-1)} aria-label="Move left">
            <ArrowLeft size={16} />
          </button>
          <button className="eb-btn" onClick={rotatePiece} aria-label="Rotate">
            <ArrowUp size={16} />
          </button>
          <button className="eb-toggle" onClick={() => movePiece(1)} aria-label="Move right">
            <ArrowRight size={16} />
          </button>
          <button className="eb-toggle" onClick={dropPiece} aria-label="Soft drop">
            <ArrowDown size={16} />
          </button>
          <button className="eb-btn" onClick={hardDrop}>
            DROP
          </button>
        </div>
      </div>

      <Leaderboard game="tetris" refreshKey={refreshKey} />
    </div>
  );
}
