import { useCallback, useEffect, useRef, useState } from "react";
import { Play, RotateCcw } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { paintRect } from "@/lib/skins";
import Leaderboard from "@/components/games/Leaderboard";
import ScoreSubmit from "@/components/games/ScoreSubmit";
import { useGameActivity } from "@/lib/activeGame";

const W = 440;
const H = 520;
const BIRD_X = 100;
const R = 13;
const GRAVITY = 0.42;
const FLAP = -7.2;
const PIPE_W = 62;
const GAP = 140;
const SPACING = 210;

function initial() {
  return {
    y: H / 2, vy: 0, score: 0, alive: true, speed: 2.3, frame: 0,
    pipes: [{ x: W + 80, gapY: 180 }, { x: W + 80 + SPACING, gapY: 260 }],
    puffs: [],
  };
}

export default function Flappy() {
  const { skinItem } = useAuth();
  const skin = skinItem("bird", "bird_default");
  const skinRef = useRef(skin);
  const canvasRef = useRef(null);
  const g = useRef(initial());
  const raf = useRef(null);

  const [phase, setPhase] = useState("idle");
  useGameActivity("flappy", phase === "playing");
  const [score, setScore] = useState(0);
  const [best, setBest] = useState(() => Number(localStorage.getItem("eb_flappy_best") || 0));
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => { skinRef.current = skin; }, [skin]);

  const draw = useCallback(() => {
    const c = canvasRef.current;
    if (!c) return;
    const ctx = c.getContext("2d");
    const s = g.current;

    // 1. Twilight gradient sky
    const sky = ctx.createLinearGradient(0, 0, 0, H - 18);
    sky.addColorStop(0, "#070b18");
    sky.addColorStop(0.55, "#111b36");
    sky.addColorStop(1, "#1e2e52");
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W, H);

    // 2. Moon + soft glow
    const mx = W - 78;
    const my = 74;
    const moonGlow = ctx.createRadialGradient(mx, my, 8, mx, my, 56);
    moonGlow.addColorStop(0, "rgba(0, 229, 255, 0.22)");
    moonGlow.addColorStop(1, "rgba(0, 229, 255, 0)");
    ctx.fillStyle = moonGlow;
    ctx.beginPath();
    ctx.arc(mx, my, 56, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#e8f8ff";
    ctx.beginPath();
    ctx.arc(mx, my, 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#111b36";
    ctx.beginPath();
    ctx.arc(mx + 6, my - 4, 15, 0, Math.PI * 2);
    ctx.fill();

    // 3. Twinkling stars
    for (let i = 0; i < 34; i++) {
      const sx = ((i * 97 - s.frame * 0.25) % W + W) % W;
      const sy = (i * 53) % (H - 130);
      const twinkle = 0.28 + 0.45 * Math.abs(Math.sin(s.frame * 0.04 + i));
      ctx.fillStyle = `rgba(210, 245, 255, ${twinkle.toFixed(2)})`;
      ctx.fillRect(sx, sy, i % 5 === 0 ? 2.5 : 1.5, i % 5 === 0 ? 2.5 : 1.5);
    }

    // 4. Drifting clouds
    for (let i = 0; i < 4; i++) {
      const cx = (((i * 150 + 40) - s.frame * 0.45) % (W + 120) + (W + 120)) % (W + 120) - 60;
      const cy = 95 + (i % 2) * 58;
      ctx.fillStyle = "rgba(180, 220, 255, 0.09)";
      ctx.beginPath();
      ctx.arc(cx, cy, 22, 0, Math.PI * 2);
      ctx.arc(cx + 18, cy - 6, 26, 0, Math.PI * 2);
      ctx.arc(cx + 38, cy + 2, 20, 0, Math.PI * 2);
      ctx.fill();
    }

    // 5. Distant neon skyline silhouette
    const cityShift = (s.frame * 0.65) % 80;
    ctx.fillStyle = "#0e172c";
    for (let x = -80; x < W + 80; x += 40) {
      const idx = Math.round((x + s.frame * 0.65) / 40);
      const bh = 48 + (Math.abs(idx * 37) % 68);
      ctx.fillRect(x - cityShift + (cityShift % 40) - (cityShift >= 40 ? 40 : 0), H - 18 - bh, 34, bh);
    }

    // 6. 3D Shaded glossy pipes + lipped caps
    s.pipes.forEach((p) => {
      const pipeGrad = ctx.createLinearGradient(p.x, 0, p.x + PIPE_W, 0);
      pipeGrad.addColorStop(0, "#5c940d");
      pipeGrad.addColorStop(0.22, "#b6ff00");
      pipeGrad.addColorStop(0.45, "#dcff70");
      pipeGrad.addColorStop(0.75, "#74b816");
      pipeGrad.addColorStop(1, "#375e06");

      const capH = 18;
      const capOver = 4;

      // Top pipe body & cap
      if (p.gapY > capH) {
        ctx.fillStyle = pipeGrad;
        ctx.fillRect(p.x, 0, PIPE_W, p.gapY - capH);
        ctx.strokeStyle = "#0a0d12";
        ctx.lineWidth = 2;
        ctx.strokeRect(p.x, -2, PIPE_W, p.gapY - capH + 2);
      }
      ctx.fillStyle = pipeGrad;
      ctx.fillRect(p.x - capOver, p.gapY - capH, PIPE_W + capOver * 2, capH);
      ctx.strokeStyle = "#0a0d12";
      ctx.lineWidth = 2;
      ctx.strokeRect(p.x - capOver, p.gapY - capH, PIPE_W + capOver * 2, capH);
      // Top cap specular & rivets
      ctx.fillStyle = "rgba(255,255,255,0.28)";
      ctx.fillRect(p.x + 8, 0, 7, Math.max(0, p.gapY - capH));
      ctx.fillRect(p.x - capOver + 10, p.gapY - capH + 3, 9, capH - 6);

      // Bottom pipe body & cap
      const botY = p.gapY + GAP;
      const botH = H - 18 - botY;
      ctx.fillStyle = pipeGrad;
      ctx.fillRect(p.x, botY + capH, PIPE_W, Math.max(0, botH - capH));
      ctx.strokeStyle = "#0a0d12";
      ctx.lineWidth = 2;
      ctx.strokeRect(p.x, botY + capH, PIPE_W, Math.max(0, botH - capH));

      ctx.fillStyle = pipeGrad;
      ctx.fillRect(p.x - capOver, botY, PIPE_W + capOver * 2, capH);
      ctx.strokeRect(p.x - capOver, botY, PIPE_W + capOver * 2, capH);
      ctx.fillStyle = "rgba(255,255,255,0.28)";
      ctx.fillRect(p.x + 8, botY + capH, 7, Math.max(0, botH - capH));
      ctx.fillRect(p.x - capOver + 10, botY + 3, 9, capH - 6);
    });

    // 7. Scrolling grass + soil ground
    ctx.fillStyle = "#1c1f26";
    ctx.fillRect(0, H - 18, W, 18);
    ctx.fillStyle = "#48a828";
    ctx.fillRect(0, H - 18, W, 6);
    const groundOff = (s.frame * s.speed) % 24;
    ctx.fillStyle = "#8ce02c";
    for (let x = -24; x < W + 24; x += 24) {
      ctx.beginPath();
      ctx.moveTo(x - groundOff, H - 12);
      ctx.lineTo(x - groundOff + 10, H - 18);
      ctx.lineTo(x - groundOff + 18, H - 18);
      ctx.lineTo(x - groundOff + 8, H - 12);
      ctx.closePath();
      ctx.fill();
    }
    ctx.strokeStyle = "#0a0d12";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, H - 18);
    ctx.lineTo(W, H - 18);
    ctx.stroke();

    // 8. Flap air puffs
    (s.puffs || []).forEach((pf) => {
      ctx.fillStyle = `rgba(255,255,255,${(pf.life / 18) * 0.65})`;
      ctx.beginPath();
      ctx.arc(pf.x, pf.y, pf.r, 0, Math.PI * 2);
      ctx.fill();
    });

    // 9. Expressive feathered bird sprite (clipped to equipped skin)
    ctx.save();
    ctx.translate(BIRD_X, s.y);
    ctx.rotate(Math.max(-0.48, Math.min(0.95, s.vy / 11)));

    // Tail feathers
    ctx.fillStyle = skinRef.current?.alt || "#00e5ff";
    ctx.strokeStyle = "#0a0a0b";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-R + 2, -2);
    ctx.lineTo(-R - 9, -6);
    ctx.lineTo(-R - 6, 0);
    ctx.lineTo(-R - 9, 5);
    ctx.lineTo(-R + 2, 3);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Plump oval body clipped with skin pattern
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(0, 0, R + 2, R, 0, 0, Math.PI * 2);
    ctx.clip();
    paintRect(ctx, skinRef.current, -R - 2, -R, (R + 2) * 2, R * 2, Math.floor(s.frame / 6));
    // Belly & crown shading
    const sheen = ctx.createRadialGradient(-4, -5, 2, 0, 0, R + 4);
    sheen.addColorStop(0, "rgba(255,255,255,0.34)");
    sheen.addColorStop(0.6, "rgba(255,255,255,0)");
    sheen.addColorStop(1, "rgba(0,0,0,0.28)");
    ctx.fillStyle = sheen;
    ctx.fillRect(-R - 2, -R, (R + 2) * 2, R * 2);
    ctx.restore();

    ctx.strokeStyle = "#0a0a0b";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(0, 0, R + 2, R, 0, 0, Math.PI * 2);
    ctx.stroke();

    // Animated flapping wing
    const wingBeat = s.vy < 0 ? Math.sin(s.frame * 0.55) * 0.55 - 0.35 : Math.sin(s.frame * 0.22) * 0.22 + 0.15;
    ctx.save();
    ctx.translate(-3, 2);
    ctx.rotate(wingBeat);
    ctx.fillStyle = skinRef.current?.alt && skinRef.current.alt !== "#0a0a0b" ? skinRef.current.alt : "#fff7cc";
    ctx.beginPath();
    ctx.ellipse(0, 2, 7.5, 5, -0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#0a0a0b";
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.restore();

    // Rosy cheek accent
    ctx.fillStyle = "rgba(255, 47, 185, 0.36)";
    ctx.beginPath();
    ctx.ellipse(3.5, 4.5, 3, 2, 0, 0, Math.PI * 2);
    ctx.fill();

    // Expressive big eye
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.arc(6.5, -4, 5.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#0a0a0b";
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.fillStyle = "#0a0a0b";
    ctx.beginPath();
    ctx.arc(8, -4, 2.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.arc(8.8, -5.2, 1, 0, Math.PI * 2);
    ctx.fill();

    // Two-part layered beak
    ctx.fillStyle = "#ff8c1a";
    ctx.strokeStyle = "#0a0a0b";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(R - 1, -2.5);
    ctx.lineTo(R + 10, 0.5);
    ctx.lineTo(R - 1, 2.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#ff4f79";
    ctx.beginPath();
    ctx.moveTo(R - 1, 2.5);
    ctx.lineTo(R + 8, 2.5);
    ctx.lineTo(R - 1, 5.8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.restore();
  }, []);

  const die = useCallback(() => {
    g.current.alive = false;
    cancelAnimationFrame(raf.current);
    setPhase("over");
    const s = g.current.score;
    if (s > Number(localStorage.getItem("eb_flappy_best") || 0)) {
      localStorage.setItem("eb_flappy_best", String(s));
      setBest(s);
    }
  }, []);

  const loop = useCallback(() => {
    const s = g.current;
    s.frame++;
    s.vy += GRAVITY;
    s.y += s.vy;

    if (s.puffs) {
      s.puffs.forEach((pf) => { pf.x -= s.speed * 0.9; pf.y += 0.35; pf.r += 0.15; pf.life -= 1; });
      s.puffs = s.puffs.filter((pf) => pf.life > 0);
    }

    s.pipes.forEach((p) => { p.x -= s.speed; });
    if (s.pipes[0].x + PIPE_W < 0) {
      s.pipes.shift();
      const last = s.pipes[s.pipes.length - 1];
      s.pipes.push({ x: last.x + SPACING, gapY: 60 + Math.random() * (H - GAP - 140) });
    }

    s.pipes.forEach((p) => {
      if (!p.passed && p.x + PIPE_W < BIRD_X - R) {
        p.passed = true;
        s.score += 1;
        s.speed = Math.min(4.6, s.speed + 0.06);
        setScore(s.score);
      }
    });

    if (s.y + R > H - 18 || s.y - R < 0) { draw(); die(); return; }
    const hit = s.pipes.some((p) =>
      BIRD_X + R > p.x && BIRD_X - R < p.x + PIPE_W &&
      (s.y - R < p.gapY || s.y + R > p.gapY + GAP)
    );
    if (hit) { draw(); die(); return; }

    draw();
    raf.current = requestAnimationFrame(loop);
  }, [die, draw]);

  useEffect(() => {
    if (phase !== "playing") return;
    raf.current = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf.current);
  }, [phase, loop]);

  const start = useCallback(() => {
    g.current = initial();
    setScore(0);
    draw();
    setPhase("playing");
  }, [draw]);

  const flap = useCallback(() => {
    const addPuffs = () => {
      if (!g.current.puffs) g.current.puffs = [];
      for (let i = 0; i < 3; i++) {
        g.current.puffs.push({ x: BIRD_X - 8 - i * 4, y: g.current.y + 4 + (Math.random() - 0.5) * 6, r: 2.5 + Math.random() * 2, life: 16 });
      }
    };
    if (phase === "idle") { start(); g.current.vy = FLAP; addPuffs(); return; }
    if (phase === "playing") { g.current.vy = FLAP; addPuffs(); }
  }, [phase, start]);

  useEffect(() => { draw(); }, [draw, skin]);

  useEffect(() => {
    const onKey = (e) => {
      const tag = document.activeElement?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA") return;
      if (e.key === " " || e.key === "ArrowUp") { e.preventDefault(); flap(); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [flap]);

  return (
    <div className="eb-game" data-testid="game-flappy">
      <div className="eb-game-main">
        <div className="eb-hud">
          <span className="eb-hud-item">PIPES <b data-testid="flappy-score">{score}</b></span>
          <span className="eb-hud-item">BEST <b data-testid="flappy-best">{best}</b></span>
        </div>

        <div className="eb-canvas-wrap">
          <canvas
            ref={canvasRef}
            width={W}
            height={H}
            className="eb-canvas"
            onMouseDown={flap}
            onTouchStart={() => flap()}
            data-testid="flappy-canvas"
          />
          {phase !== "playing" && (
            <div className="eb-canvas-overlay" data-testid="flappy-overlay">
              {phase === "idle" && (
                <>
                  <div className="eb-ov-title">FLAPPY</div>
                  <p>space / click / tap to flap. don't hit the pipes. buy bird skins in the shop.</p>
                  <button className="eb-btn" onClick={flap} data-testid="flappy-start"><Play size={14} /> START</button>
                </>
              )}
              {phase === "over" && (
                <>
                  <div className="eb-ov-title">SPLAT</div>
                  <p>you cleared <b>{score}</b> pipes</p>
                  <ScoreSubmit game="flappy" score={score} onSaved={() => setRefreshKey((k) => k + 1)} />
                  <button className="eb-btn" onClick={start} data-testid="flappy-restart"><RotateCcw size={14} /> PLAY AGAIN</button>
                </>
              )}
            </div>
          )}
        </div>

        <div className="eb-controls">
          <button className="eb-btn" onClick={flap} data-testid="flappy-flap">FLAP</button>
          <button className="eb-btn" onClick={start} data-testid="flappy-reset"><RotateCcw size={14} /> RESET</button>
        </div>
      </div>

      <Leaderboard game="flappy" refreshKey={refreshKey} />
    </div>
  );
}
