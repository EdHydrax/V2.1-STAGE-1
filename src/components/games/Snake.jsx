import { useCallback, useEffect, useRef, useState } from "react";
import { Play, Pause, RotateCcw } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { paintRect } from "@/lib/skins";
import Leaderboard from "@/components/games/Leaderboard";
import ScoreSubmit from "@/components/games/ScoreSubmit";
import { useGameActivity } from "@/lib/activeGame";

const COLS = 15;
const ROWS = 15;
const CELL = 24;
const PAD = 2;
const BASE_SPEED = 145;
const MIN_SPEED = 75;

const rndCell = () => ({
  x: Math.floor(Math.random() * COLS),
  y: Math.floor(Math.random() * ROWS),
});

function newFood(snake) {
  let f = rndCell();
  while (snake.some((s) => s.x === f.x && s.y === f.y)) f = rndCell();
  return f;
}

function initial() {
  const snake = [
    { x: 7, y: 7 },
    { x: 6, y: 7 },
    { x: 5, y: 7 },
  ];
  return {
    snake,
    dir: { x: 1, y: 0 },
    nextDir: { x: 1, y: 0 },
    food: newFood(snake),
    speed: BASE_SPEED,
    score: 0,
    alive: true,
  };
}

export default function Snake() {
  const { skinItem } = useAuth();
  const skin = skinItem("snake", "snake_default");
  const canvasRef = useRef(null);
  const g = useRef(initial());
  const timer = useRef(null);
  const touchStart = useRef(null);
  const skinRef = useRef(skin);

  const [phase, setPhase] = useState("idle");
  useGameActivity("snake", phase === "playing");
  const [score, setScore] = useState(0);
  const [wrap, setWrap] = useState(true);
  const wrapRef = useRef(true);
  const [best, setBest] = useState(() => Number(localStorage.getItem("eb_snake_best") || 0));
  const [roundSeq, setRoundSeq] = useState(1);
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    wrapRef.current = wrap;
  }, [wrap]);

  useEffect(() => {
    skinRef.current = skin;
  }, [skin]);

  const draw = useCallback(() => {
    const c = canvasRef.current;
    if (!c) return;
    const ctx = c.getContext("2d");
    const { snake, food, dir } = g.current;

    // Simple flat dark board
    ctx.fillStyle = "#0e1116";
    ctx.fillRect(0, 0, c.width, c.height);

    // Subtle crisp gridlines
    ctx.strokeStyle = "rgba(255,255,255,0.06)";
    ctx.lineWidth = 1;
    for (let x = 1; x < COLS; x++) {
      ctx.beginPath();
      ctx.moveTo(x * CELL, 0);
      ctx.lineTo(x * CELL, ROWS * CELL);
      ctx.stroke();
    }
    for (let y = 1; y < ROWS; y++) {
      ctx.beginPath();
      ctx.moveTo(0, y * CELL);
      ctx.lineTo(COLS * CELL, y * CELL);
      ctx.stroke();
    }

    // Simple blocky food
    const fx = food.x * CELL + PAD + 1;
    const fy = food.y * CELL + PAD + 1;
    const fsize = CELL - (PAD + 1) * 2;
    ctx.fillStyle = "#ff2f6d";
    ctx.fillRect(fx, fy, fsize, fsize);
    ctx.fillStyle = "#b6ff00";
    ctx.fillRect(food.x * CELL + CELL / 2 - 2, food.y * CELL + 1, 4, 3);

    // Blocky snake body
    const skinObj = skinRef.current;
    for (let i = snake.length - 1; i >= 1; i--) {
      const seg = snake[i];
      const bx = seg.x * CELL + PAD;
      const by = seg.y * CELL + PAD;
      const bsize = CELL - PAD * 2;
      paintRect(ctx, skinObj, bx, by, bsize, bsize, i);
      ctx.strokeStyle = "rgba(0,0,0,0.35)";
      ctx.lineWidth = 1;
      ctx.strokeRect(bx + 0.5, by + 0.5, bsize - 1, bsize - 1);
    }

    // Blocky snake head with a simple directional face
    if (snake.length > 0) {
      const head = snake[0];
      const hx = head.x * CELL + PAD;
      const hy = head.y * CELL + PAD;
      const hsize = CELL - PAD * 2;

      if (skinObj && skinObj.id !== "snake_default") {
        paintRect(ctx, skinObj, hx, hy, hsize, hsize, 0);
      } else {
        ctx.fillStyle = "#00e5ff";
        ctx.fillRect(hx, hy, hsize, hsize);
      }
      ctx.strokeStyle = "rgba(0,0,0,0.5)";
      ctx.lineWidth = 1;
      ctx.strokeRect(hx + 0.5, hy + 0.5, hsize - 1, hsize - 1);

      // Face oriented by direction (default facing right)
      const cx = head.x * CELL + CELL / 2;
      const cy = head.y * CELL + CELL / 2;
      const angle = Math.atan2(dir.y, dir.x);

      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(angle);

      // Little blocky tongue sticking out the front
      ctx.fillStyle = "#ff2f6d";
      ctx.fillRect(hsize / 2, -1, 4, 2);

      // Two square eyes (white sclera + dark pupil looking forward)
      [-4.5, 4.5].forEach((ey) => {
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(1, ey - 2.5, 5, 5);
        ctx.fillStyle = "#0a0c10";
        ctx.fillRect(3.2, ey - 1.3, 2.5, 2.5);
      });

      // Simple blocky mouth line
      ctx.fillStyle = "#0a0c10";
      ctx.fillRect(hsize / 2 - 2.5, -2.5, 1.5, 5);

      ctx.restore();
    }
  }, []);

  const die = useCallback(() => {
    const s = g.current.score;
    g.current.alive = false;
    clearTimeout(timer.current);
    setRoundSeq((r) => r + 1);
    setPhase("over");
    if (s > Number(localStorage.getItem("eb_snake_best") || 0)) {
      localStorage.setItem("eb_snake_best", String(s));
      setBest(s);
    }
  }, []);

  const step = useCallback(() => {
    const s = g.current;
    s.dir = s.nextDir;
    const head = { x: s.snake[0].x + s.dir.x, y: s.snake[0].y + s.dir.y };

    if (wrapRef.current) {
      head.x = (head.x + COLS) % COLS;
      head.y = (head.y + ROWS) % ROWS;
    } else if (head.x < 0 || head.y < 0 || head.x >= COLS || head.y >= ROWS) {
      die();
      return;
    }

    const ate = head.x === s.food.x && head.y === s.food.y;
    const body = ate ? s.snake : s.snake.slice(0, -1);
    if (body.some((b) => b.x === head.x && b.y === head.y)) {
      die();
      return;
    }
    s.snake = [head, ...body];

    if (ate) {
      s.score += 10;
      s.speed = Math.max(MIN_SPEED, BASE_SPEED - s.snake.length * 1.5);
      s.food = newFood(s.snake);
      setScore(s.score);
    }
    draw();
  }, [die, draw]);

  useEffect(() => {
    if (phase !== "playing") return;
    let cancelled = false;
    const tick = () => {
      if (cancelled) return;
      step();
      if (!g.current.alive || cancelled) return;
      timer.current = setTimeout(tick, g.current.speed);
    };
    timer.current = setTimeout(tick, g.current.speed);
    return () => {
      cancelled = true;
      clearTimeout(timer.current);
    };
  }, [phase, step]);

  const start = useCallback(() => {
    g.current = initial();
    setScore(0);
    draw();
    setPhase("playing");
  }, [draw]);

  const turn = useCallback((x, y) => {
    const { dir } = g.current;
    if ((dir.x === -x && dir.y === -y) || (dir.x === x && dir.y === y)) return;
    g.current.nextDir = { x, y };
  }, []);

  useEffect(() => {
    draw();
  }, [draw, skin]);

  useEffect(() => {
    const onKey = (e) => {
      const tag = document.activeElement?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA") return;
      const k = e.key.toLowerCase();
      const map = {
        arrowup: [0, -1],
        w: [0, -1],
        arrowdown: [0, 1],
        s: [0, 1],
        arrowleft: [-1, 0],
        a: [-1, 0],
        arrowright: [1, 0],
        d: [1, 0],
      };
      if (map[k]) {
        e.preventDefault();
        if (phase === "idle") start();
        turn(map[k][0], map[k][1]);
        return;
      }
      if (k === " ") {
        e.preventDefault();
        if (phase === "playing") setPhase("paused");
        else if (phase === "paused") setPhase("playing");
        else if (phase === "idle") start();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [phase, start, turn]);

  const onTouchStart = (e) => {
    const t = e.touches[0];
    touchStart.current = { x: t.clientX, y: t.clientY };
  };
  const onTouchEnd = (e) => {
    if (!touchStart.current) return;
    const t = e.changedTouches[0];
    const dx = t.clientX - touchStart.current.x;
    const dy = t.clientY - touchStart.current.y;
    touchStart.current = null;
    if (Math.abs(dx) < 18 && Math.abs(dy) < 18) return;
    if (phase === "idle") start();
    if (Math.abs(dx) > Math.abs(dy)) turn(dx > 0 ? 1 : -1, 0);
    else turn(0, dy > 0 ? 1 : -1);
  };

  return (
    <div className="eb-game" data-testid="game-snake">
      <div className="eb-game-main">
        <div className="eb-hud">
          <span className="eb-hud-item">
            SCORE <b data-testid="snake-score">{score}</b>
          </span>
          <span className="eb-hud-item">
            BEST <b data-testid="snake-best">{best}</b>
          </span>
        </div>

        <div className="eb-canvas-wrap" onTouchStart={onTouchStart} onTouchEnd={onTouchEnd}>
          <canvas
            ref={canvasRef}
            width={COLS * CELL}
            height={ROWS * CELL}
            className="eb-canvas"
            data-testid="snake-canvas"
          />
          {phase !== "playing" && (
            <div className="eb-canvas-overlay" data-testid="snake-overlay">
              {phase === "idle" && (
                <>
                  <div className="eb-ov-title">SNAKE</div>
                  <p>arrows / WASD to move · space to pause</p>
                  <button className="eb-btn" onClick={start} data-testid="snake-start">
                    <Play size={14} /> START
                  </button>
                </>
              )}
              {phase === "paused" && (
                <>
                  <div className="eb-ov-title">PAUSED</div>
                  <button className="eb-btn" onClick={() => setPhase("playing")} data-testid="snake-resume">
                    <Play size={14} /> RESUME
                  </button>
                </>
              )}
              {phase === "over" && (
                <>
                  <div className="eb-ov-title">GAME OVER</div>
                  <p>
                    you scored <b>{score}</b>
                  </p>
                  <ScoreSubmit game="snake" score={score} roundKey={roundSeq} onSaved={() => setRefreshKey((k) => k + 1)} />
                  <button className="eb-btn" onClick={start} data-testid="snake-restart">
                    <RotateCcw size={14} /> PLAY AGAIN
                  </button>
                </>
              )}
            </div>
          )}
        </div>

        <div className="eb-controls">
          <button
            className={`eb-toggle ${wrap ? "on" : ""}`}
            onClick={() => setWrap((w) => !w)}
            data-testid="snake-wrap-toggle"
          >
            WRAP: {wrap ? "ON" : "OFF"}
          </button>
          {phase === "playing" && (
            <button className="eb-btn" onClick={() => setPhase("paused")} data-testid="snake-pause">
              <Pause size={14} /> PAUSE
            </button>
          )}
          <button className="eb-btn" onClick={start} data-testid="snake-reset">
            <RotateCcw size={14} /> RESET
          </button>
        </div>

        <div className="eb-dpad" data-testid="snake-dpad">
          <button onClick={() => turn(0, -1)} data-testid="dpad-up">
            ▲
          </button>
          <div>
            <button onClick={() => turn(-1, 0)} data-testid="dpad-left">
              ◀
            </button>
            <button onClick={() => turn(0, 1)} data-testid="dpad-down">
              ▼
            </button>
            <button onClick={() => turn(1, 0)} data-testid="dpad-right">
              ▶
            </button>
          </div>
        </div>
      </div>

      <Leaderboard game="snake" refreshKey={refreshKey} />
    </div>
  );
}
