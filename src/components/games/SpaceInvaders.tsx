import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  Check,
  Coins,
  Crosshair,
  Flame,
  Heart,
  Paintbrush,
  Play,
  RefreshCw,
  Rocket,
  ShieldPlus,
  Zap,
} from "lucide-react";
import { toast } from "@/components/ui/sonner";
import { useAuth } from "@/context/AuthContext";
import { useGameActivity } from "@/lib/activeGame";
import { useSound } from "@/hooks/useSound";
import {
  CLIENT_ITEMS_BY_ID,
  SPACE_INVADERS_ITEMS,
  addLocalArcadeCoins,
  buyClientCoinItem,
  equipClientItem,
  getClientEquippedOrDefault,
  getEffectiveCoins,
  isClientItemOwned,
  useClientCosmetics,
} from "@/lib/clientCosmetics";
import ScoreSubmit from "./ScoreSubmit";
import Leaderboard from "./Leaderboard";

interface Invader {
  x: number;
  y: number;
  row: number;
  hp: number;
  maxHp: number;
  alive: boolean;
}

interface Bullet {
  x: number;
  y: number;
  vx: number;
  vy: number;
  dmg: number;
  fromPlayer: boolean;
}

interface Bunker {
  x: number;
  y: number;
  hp: number;
  maxHp: number;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: string;
  life: number;
  size: number;
}

type UpgradeId = "health" | "multishot" | "damage";

interface UpgradeCard {
  id: UpgradeId;
  title: string;
  desc: string;
  badge: string;
  accent: string;
}

export default function SpaceInvaders({ onLogin: _onLogin }: { onLogin?: () => void }) {
  const { user } = useAuth();
  const cosmetics = useClientCosmetics();
  const sfxRef = useRef(true);
  const sfx = useSound(sfxRef);

  const [phase, setPhase] = useState<"ready" | "playing" | "upgrade" | "over">("ready");
  const [score, setScore] = useState(0);
  const [wave, setWave] = useState(1);
  const [hp, setHp] = useState(100);
  const [maxHp, setMaxHp] = useState(100);
  const [shotCount, setShotCount] = useState(1);
  const [bulletDmg, setBulletDmg] = useState(1);
  const [customizerOpen, setCustomizerOpen] = useState(false);
  const [custTab, setCustTab] = useState<"space_ship" | "space_enemy" | "space_bg">("space_ship");
  const [lbRefresh, setLbRefresh] = useState(0);

  useGameActivity("spaceinvaders", phase === "playing" || phase === "upgrade");

  const shipId = getClientEquippedOrDefault("space_ship") || "ship_classic";
  const enemyId = getClientEquippedOrDefault("space_enemy") || "enemy_retro";
  const bgId = getClientEquippedOrDefault("space_bg") || "spacebg_stars";

  const shipItem = CLIENT_ITEMS_BY_ID[shipId] || SPACE_INVADERS_ITEMS[0];
  const enemyItem = CLIENT_ITEMS_BY_ID[enemyId] || SPACE_INVADERS_ITEMS[9];
  const bgItem = CLIENT_ITEMS_BY_ID[bgId] || SPACE_INVADERS_ITEMS[17];

  const allShips = Object.values(CLIENT_ITEMS_BY_ID).filter((i) => i.slot === "space_ship");
  const allEnemies = Object.values(CLIENT_ITEMS_BY_ID).filter((i) => i.slot === "space_enemy");
  const allBgs = Object.values(CLIENT_ITEMS_BY_ID).filter((i) => i.slot === "space_bg");
  const coins = getEffectiveCoins(user?.coins);

  const W = 560;
  const H = 440;

  const keysRef = useRef<Record<string, boolean>>({});
  const simRef = useRef({
    px: W / 2,
    dir: 1,
    invaders: [] as Invader[],
    bullets: [] as Bullet[],
    bunkers: [] as Bunker[],
    particles: [] as Particle[],
    ufo: { active: false, x: -40, dir: 1, cd: 10 },
    fireCd: 0,
    enemyFireCd: 0.9,
    wave: 1,
    score: 0,
    hp: 100,
    maxHp: 100,
    shotCount: 1,
    bulletDmg: 1,
    fireRateMult: 1,
    hurtFlash: 0,
    status: "ready" as "ready" | "playing" | "upgrade" | "over",
  });

  const buildWave = (wNum: number) => {
    const rows = Math.min(5, 4 + Math.floor((wNum - 1) / 3));
    const cols = Math.min(10, 9 + (wNum >= 5 ? 1 : 0));
    const spacingX = cols === 10 ? 44 : 46;
    const startX = (W - (cols - 1) * spacingX) / 2;
    const invs: Invader[] = [];

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        // Endless difficulty scaling: top rows and higher waves gain armor HP!
        const baseHp = 1 + Math.floor((wNum - 1) / 2) + (r === 0 && wNum >= 2 ? 1 : 0);
        invs.push({
          x: startX + c * spacingX,
          y: 52 + r * 32,
          row: r,
          hp: baseHp,
          maxHp: baseHp,
          alive: true,
        });
      }
    }

    // Regenerate / reinforce bunkers slightly each wave
    const bMax = 7 + Math.min(6, Math.floor(wNum / 2));
    const bunkers: Bunker[] = [90, 210, 350, 470].map((x) => ({ x, y: H - 90, hp: bMax, maxHp: bMax }));
    simRef.current.invaders = invs;
    simRef.current.bunkers = bunkers;
    simRef.current.bullets = [];
    simRef.current.dir = 1;
    simRef.current.wave = wNum;
    simRef.current.enemyFireCd = Math.max(0.32, 0.95 - wNum * 0.06);
  };

  const startGame = useCallback(() => {
    simRef.current = {
      px: W / 2,
      dir: 1,
      invaders: [],
      bullets: [],
      bunkers: [],
      particles: [],
      ufo: { active: false, x: -40, dir: 1, cd: 8 },
      fireCd: 0,
      enemyFireCd: 0.9,
      wave: 1,
      score: 0,
      hp: 100,
      maxHp: 100,
      shotCount: 1,
      bulletDmg: 1,
      fireRateMult: 1,
      hurtFlash: 0,
      status: "playing",
    };
    buildWave(1);
    setScore(0);
    setWave(1);
    setHp(100);
    setMaxHp(100);
    setShotCount(1);
    setBulletDmg(1);
    setPhase("playing");
    sfx.click();
  }, [sfx]);

  const applyUpgradeAndContinue = (choice: UpgradeId) => {
    const st = simRef.current;
    if (choice === "health") {
      st.maxHp += 30;
      st.hp = Math.min(st.maxHp, st.hp + 55);
      setMaxHp(st.maxHp);
      setHp(st.hp);
    } else if (choice === "multishot") {
      if (st.shotCount < 9) {
        st.shotCount = Math.min(9, st.shotCount + 1);
        setShotCount(st.shotCount);
      } else {
        st.fireRateMult = Math.min(2.2, st.fireRateMult + 0.16);
        st.bulletDmg += 1;
        setBulletDmg(st.bulletDmg);
      }
    } else if (choice === "damage") {
      st.bulletDmg += 1;
      setBulletDmg(st.bulletDmg);
    }

    const nextW = st.wave + 1;
    setWave(nextW);
    buildWave(nextW);
    st.status = "playing";
    setPhase("playing");
    sfx.good();
  };

  useEffect(() => {
    const onDown = (e: KeyboardEvent) => {
      keysRef.current[e.key.toLowerCase()] = true;
      if (e.code === "Space" && simRef.current.status === "playing") e.preventDefault();
    };
    const onUp = (e: KeyboardEvent) => {
      keysRef.current[e.key.toLowerCase()] = false;
    };
    window.addEventListener("keydown", onDown);
    window.addEventListener("keyup", onUp);
    return () => {
      window.removeEventListener("keydown", onDown);
      window.removeEventListener("keyup", onUp);
    };
  }, []);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const stars = Array.from({ length: 75 }, (_, idx) => ({
      x: (idx * 97) % W,
      y: (idx * 53) % H,
      s: 1 + (idx % 2.4),
      sp: 12 + (idx % 5) * 9,
    }));

    let last = performance.now();
    let raf = 0;

    const spawnBurst = (x: number, y: number, color: string, count = 8) => {
      for (let i = 0; i < count; i++) {
        const a = Math.random() * Math.PI * 2;
        const sp = 45 + Math.random() * 110;
        simRef.current.particles.push({
          x,
          y,
          vx: Math.cos(a) * sp,
          vy: Math.sin(a) * sp,
          color,
          life: 0.35 + Math.random() * 0.25,
          size: 2 + Math.random() * 2.5,
        });
      }
    };

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const st = simRef.current;

      if (st.hurtFlash > 0) st.hurtFlash = Math.max(0, st.hurtFlash - dt);

      // Particles update
      for (let i = st.particles.length - 1; i >= 0; i--) {
        const p = st.particles[i];
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.life -= dt;
        if (p.life <= 0) st.particles.splice(i, 1);
      }

      if (st.status === "playing") {
        // Player movement
        if (keysRef.current["arrowleft"] || keysRef.current["a"]) st.px -= 275 * dt;
        if (keysRef.current["arrowright"] || keysRef.current["d"]) st.px += 275 * dt;
        st.px = Math.max(26, Math.min(W - 26, st.px));

        // Multi-shot spread firing (1 up to 9 bullets!)
        st.fireCd = Math.max(0, st.fireCd - dt);
        if ((keysRef.current[" "] || keysRef.current["arrowup"] || keysRef.current["w"]) && st.fireCd <= 0) {
          st.fireCd = 0.24 / st.fireRateMult;
          const n = Math.max(1, Math.min(9, st.shotCount));
          for (let s = 0; s < n; s++) {
            const norm = n === 1 ? 0 : (s / (n - 1)) * 2 - 1; // [-1, 1]
            const spreadAngle = norm * (n <= 3 ? 0.14 : 0.28);
            const speed = 470;
            st.bullets.push({
              x: st.px + norm * Math.min(16, n * 2),
              y: H - 46,
              vx: Math.sin(spreadAngle) * speed,
              vy: -Math.cos(spreadAngle) * speed,
              dmg: st.bulletDmg,
              fromPlayer: true,
            });
          }
          sfx.click();
        }

        // UFO bonus saucer
        if (!st.ufo.active) {
          st.ufo.cd -= dt;
          if (st.ufo.cd <= 0) {
            st.ufo.active = true;
            st.ufo.dir = Math.random() > 0.5 ? 1 : -1;
            st.ufo.x = st.ufo.dir === 1 ? -30 : W + 30;
          }
        } else {
          st.ufo.x += st.ufo.dir * 125 * dt;
          if (st.ufo.x < -50 || st.ufo.x > W + 50) {
            st.ufo.active = false;
            st.ufo.cd = 12 + Math.random() * 8;
          }
        }

        // Invader swarm movement (escalates endlessly with wave & remaining count)
        const alive = st.invaders.filter((i) => i.alive);
        const totalInWave = Math.max(1, st.invaders.length);
        const speedMult = 1 + (totalInWave - alive.length) * 0.042 + (st.wave - 1) * 0.25;
        const stepX = st.dir * 38 * speedMult * dt;
        let hitEdge = false;
        for (const inv of alive) {
          inv.x += stepX;
          if ((st.dir === 1 && inv.x > W - 24) || (st.dir === -1 && inv.x < 24)) hitEdge = true;
        }
        if (hitEdge) {
          st.dir *= -1;
          for (const inv of alive) inv.y += 15 + Math.min(8, Math.floor(st.wave / 3));
        }

        // Enemy firing (wave 3+ can unleash aimed / double bolts)
        st.enemyFireCd -= dt;
        if (st.enemyFireCd <= 0 && alive.length > 0) {
          st.enemyFireCd = Math.max(0.24, 0.96 - st.wave * 0.065);
          const shotsThisVolley = st.wave >= 4 ? (Math.random() < 0.45 ? 2 : 1) : 1;
          for (let v = 0; v < shotsThisVolley; v++) {
            const shooter = alive[Math.floor(Math.random() * alive.length)];
            const aimLead = st.wave >= 3 && Math.random() < 0.35 ? Math.max(-75, Math.min(75, (st.px - shooter.x) * 0.35)) : 0;
            st.bullets.push({
              x: shooter.x,
              y: shooter.y + 12,
              vx: aimLead,
              vy: 215 + st.wave * 20,
              dmg: 18 + Math.min(24, (st.wave - 1) * 3),
              fromPlayer: false,
            });
          }
        }

        // Bullets update & collisions
        for (let i = st.bullets.length - 1; i >= 0; i--) {
          const b = st.bullets[i];
          b.x += b.vx * dt;
          b.y += b.vy * dt;
          if (b.y < -15 || b.y > H + 15 || b.x < -15 || b.x > W + 15) {
            st.bullets.splice(i, 1);
            continue;
          }

          let used = false;
          for (const bk of st.bunkers) {
            if (bk.hp > 0 && Math.abs(b.x - bk.x) < 24 && Math.abs(b.y - bk.y) < 12) {
              bk.hp -= 1;
              used = true;
              break;
            }
          }
          if (used) {
            st.bullets.splice(i, 1);
            continue;
          }

          if (b.fromPlayer) {
            if (st.ufo.active && Math.abs(b.x - st.ufo.x) < 22 && Math.abs(b.y - 26) < 12) {
              st.ufo.active = false;
              st.ufo.cd = 14;
              st.score += 180;
              setScore(st.score);
              spawnBurst(st.ufo.x, 26, "#ff2fb9", 14);
              sfx.good();
              st.bullets.splice(i, 1);
              continue;
            }
            for (const inv of alive) {
              if (Math.abs(b.x - inv.x) < 16 && Math.abs(b.y - inv.y) < 13) {
                inv.hp -= b.dmg;
                if (inv.hp <= 0) {
                  inv.alive = false;
                  st.score += (5 - inv.row) * 15 + st.wave * 10;
                  setScore(st.score);
                  spawnBurst(inv.x, inv.y, enemyItem.value || "#4ade80", 10);
                } else {
                  spawnBurst(inv.x, inv.y, "#ffffff", 4);
                }
                sfx.good();
                used = true;
                break;
              }
            }
            if (used) st.bullets.splice(i, 1);
          } else if (Math.abs(b.x - st.px) < 19 && Math.abs(b.y - (H - 34)) < 14) {
            st.bullets.splice(i, 1);
            st.hp = Math.max(0, st.hp - b.dmg);
            st.hurtFlash = 0.25;
            setHp(st.hp);
            spawnBurst(st.px, H - 34, "#ef4444", 10);
            if (st.hp <= 0) {
              st.status = "over";
              setPhase("over");
              addLocalArcadeCoins(Math.max(12, Math.floor(st.score / 25)));
            }
          }
        }

        // Next wave -> Upgrade Draft modal OR invasion breach!
        const rem = st.invaders.filter((i) => i.alive);
        if (rem.length === 0) {
          st.status = "upgrade";
          setPhase("upgrade");
          sfx.good();
        } else if (rem.some((i) => i.y >= H - 58)) {
          st.hp = 0;
          setHp(0);
          st.status = "over";
          setPhase("over");
          addLocalArcadeCoins(Math.max(12, Math.floor(st.score / 25)));
        }
      }

      // Render Customizable Background
      ctx.fillStyle = bgItem.value || "#04060d";
      ctx.fillRect(0, 0, W, H);
      if (bgItem.meta?.bg === "nebula" || bgItem.meta?.bg === "aurora" || bgItem.meta?.bg === "solar" || bgItem.meta?.bg === "pulsar") {
        const g = ctx.createRadialGradient(W * 0.5, H * 0.35, 10, W * 0.5, H * 0.45, 310);
        g.addColorStop(0, `${bgItem.alt || "#e879f9"}44`);
        g.addColorStop(1, "transparent");
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, W, H);
      } else if (bgItem.meta?.bg === "synth") {
        ctx.strokeStyle = `${bgItem.alt || "#ff2fb9"}44`;
        ctx.lineWidth = 1;
        for (let y = H * 0.55; y < H; y += 22) {
          ctx.beginPath();
          ctx.moveTo(0, y);
          ctx.lineTo(W, y);
          ctx.stroke();
        }
      }
      ctx.fillStyle = bgItem.alt || "#ffffff";
      for (const s of stars) {
        const sy = (s.y + (now * 0.02 * s.sp) / 12) % H;
        ctx.fillRect(s.x, sy, s.s, s.s);
      }

      // Bunkers with shield grid shading
      for (const bk of st.bunkers) {
        if (bk.hp <= 0) continue;
        const pct = Math.max(0.25, bk.hp / bk.maxHp);
        ctx.fillStyle = `rgba(34, 197, 94, ${0.25 + pct * 0.55})`;
        ctx.fillRect(bk.x - 22, bk.y - 8, 44, 16);
        ctx.strokeStyle = "rgba(187, 247, 208, 0.7)";
        ctx.strokeRect(bk.x - 22, bk.y - 8, 44, 16);
      }

      // UFO
      if (st.ufo.active) {
        ctx.fillStyle = "#ff2fb9";
        ctx.beginPath();
        ctx.ellipse(st.ufo.x, 26, 22, 8, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#fde047";
        ctx.beginPath();
        ctx.arc(st.ufo.x, 22, 8, Math.PI, 0);
        ctx.fill();
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(st.ufo.x - 14, 25, 4, 2);
        ctx.fillRect(st.ufo.x - 2, 25, 4, 2);
        ctx.fillRect(st.ufo.x + 10, 25, 4, 2);
      }

      // Detailed 2-Frame Animated Invaders + Mini HP Bar for armored aliens
      const eMain = enemyItem.value || "#4ade80";
      const eAlt = enemyItem.alt || "#f43f5e";
      const eTheme = enemyItem.meta?.theme || "retro";
      const animFrame = Math.floor(now / 420) % 2;

      for (const inv of st.invaders) {
        if (!inv.alive) continue;
        const c = inv.row % 2 === 0 ? eMain : eAlt;
        ctx.fillStyle = c;
        const ix = inv.x;
        const iy = inv.y;

        if (eTheme === "cyber" || eTheme === "frost" || eTheme === "void") {
          // Detailed armored diamond drone + wing pylons
          ctx.beginPath();
          ctx.moveTo(ix, iy - 12);
          ctx.lineTo(ix + 14, iy);
          ctx.lineTo(ix + 8, iy + 11);
          ctx.lineTo(ix - 8, iy + 11);
          ctx.lineTo(ix - 14, iy);
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = "#ffffffaa";
          ctx.lineWidth = 1.2;
          ctx.stroke();
          // Animated side thrusters
          const off = animFrame ? 3 : 0;
          ctx.fillStyle = inv.row % 2 === 0 ? eAlt : eMain;
          ctx.fillRect(ix - 16, iy - 4 + off, 4, 7);
          ctx.fillRect(ix + 12, iy - 4 + off, 4, 7);
        } else if (eTheme === "bio" || eTheme === "hive") {
          // Segmented bio-beetle alien with pulsing mandibles
          ctx.beginPath();
          ctx.ellipse(ix, iy, 12, 9, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = inv.row % 2 === 0 ? eAlt : eMain;
          ctx.fillRect(ix - 13, animFrame ? iy - 6 : iy - 3, 4, 8);
          ctx.fillRect(ix + 9, animFrame ? iy - 6 : iy - 3, 4, 8);
          ctx.fillRect(ix - 7, iy + 7, 3, animFrame ? 5 : 3);
          ctx.fillRect(ix + 4, iy + 7, 3, animFrame ? 5 : 3);
        } else {
          // Detailed classic arcade crab/squid sprite with animated legs & horns
          ctx.fillRect(ix - 9, iy - 11, 3, 4);
          ctx.fillRect(ix + 6, iy - 11, 3, 4);
          ctx.fillRect(ix - 11, iy - 7, 22, 12);
          ctx.fillRect(ix - 15, iy - 2, 30, 6);
          if (animFrame === 0) {
            ctx.fillRect(ix - 14, iy + 5, 4, 5);
            ctx.fillRect(ix - 6, iy + 5, 4, 4);
            ctx.fillRect(ix + 2, iy + 5, 4, 4);
            ctx.fillRect(ix + 10, iy + 5, 4, 5);
          } else {
            ctx.fillRect(ix - 11, iy + 5, 4, 5);
            ctx.fillRect(ix - 3, iy + 5, 6, 4);
            ctx.fillRect(ix + 7, iy + 5, 4, 5);
          }
        }

        // Glowing invader visor/eyes
        ctx.fillStyle = "#04060d";
        ctx.fillRect(ix - 6, iy - 3, 4, 4);
        ctx.fillRect(ix + 2, iy - 3, 4, 4);
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(ix - 5, iy - 2, 2, 2);
        ctx.fillRect(ix + 3, iy - 2, 2, 2);

        // Armor mini-bar when damaged or multi-HP
        if (inv.maxHp > 1 && inv.hp < inv.maxHp) {
          ctx.fillStyle = "rgba(0,0,0,0.7)";
          ctx.fillRect(ix - 11, iy - 16, 22, 3);
          ctx.fillStyle = "#facc15";
          ctx.fillRect(ix - 11, iy - 16, 22 * Math.max(0, inv.hp / inv.maxHp), 3);
        }
      }

      // Detailed Player Starfighter with wing cannons, cockpit & glowing dual thrusters
      const hullColor = shipItem.pattern === "rainbow" ? `hsl(${(now * 0.14) % 360}, 92%, 62%)` : shipItem.value;
      const hullAlt = shipItem.alt || "#ffffff";
      const hullType = shipItem.meta?.hull || "classic";
      const px = st.px;
      const py = H - 34;

      // Thruster exhaust flame
      const flameH = 7 + Math.sin(now * 0.04) * 3;
      ctx.fillStyle = "#facc15";
      ctx.fillRect(px - 8, py + 10, 4, flameH);
      ctx.fillRect(px + 4, py + 10, 4, flameH);
      ctx.fillStyle = "#38bdf8";
      ctx.fillRect(px - 7, py + 10, 2, flameH * 0.6);
      ctx.fillRect(px + 5, py + 10, 2, flameH * 0.6);

      // Wingtip laser pods
      ctx.fillStyle = hullAlt;
      ctx.fillRect(px - 20, py - 2, 3, 10);
      ctx.fillRect(px + 17, py - 2, 3, 10);
      ctx.fillStyle = "#00e5ff";
      ctx.fillRect(px - 20, py - 5, 3, 3);
      ctx.fillRect(px + 17, py - 5, 3, 3);

      // Main sculpted hull
      ctx.fillStyle = hullColor;
      ctx.beginPath();
      if (hullType === "viper" || hullType === "stealth" || hullType === "phantom") {
        ctx.moveTo(px, py - 21);
        ctx.lineTo(px + 8, py - 6);
        ctx.lineTo(px + 22, py + 10);
        ctx.lineTo(px + 9, py + 12);
        ctx.lineTo(px, py + 5);
        ctx.lineTo(px - 9, py + 12);
        ctx.lineTo(px - 22, py + 10);
        ctx.lineTo(px - 8, py - 6);
      } else if (hullType === "titan") {
        ctx.moveTo(px, py - 19);
        ctx.lineTo(px + 11, py - 10);
        ctx.lineTo(px + 23, py + 6);
        ctx.lineTo(px + 16, py + 12);
        ctx.lineTo(px - 16, py + 12);
        ctx.lineTo(px - 23, py + 6);
        ctx.lineTo(px - 11, py - 10);
      } else if (hullType === "raptor" || hullType === "nova" || hullType === "falcon" || hullType === "spear") {
        ctx.moveTo(px, py - 21);
        ctx.lineTo(px + 7, py - 5);
        ctx.lineTo(px + 23, py + 6);
        ctx.lineTo(px + 8, py + 11);
        ctx.lineTo(px - 8, py + 11);
        ctx.lineTo(px - 23, py + 6);
        ctx.lineTo(px - 7, py - 5);
      } else {
        ctx.moveTo(px, py - 19);
        ctx.lineTo(px + 7, py - 6);
        ctx.lineTo(px + 20, py + 9);
        ctx.lineTo(px + 10, py + 11);
        ctx.lineTo(px - 10, py + 11);
        ctx.lineTo(px - 20, py + 9);
        ctx.lineTo(px - 7, py - 6);
      }
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = "rgba(255,255,255,0.45)";
      ctx.lineWidth = 1.2;
      ctx.stroke();

      // Hull trim & glass cockpit canopy
      ctx.fillStyle = hullAlt;
      ctx.fillRect(px - 12, py + 3, 24, 3);
      ctx.fillStyle = "#38bdf8";
      ctx.beginPath();
      ctx.moveTo(px, py - 12);
      ctx.lineTo(px + 4.5, py);
      ctx.lineTo(px, py + 4);
      ctx.lineTo(px - 4.5, py);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(px - 1, py - 7, 2, 4);

      // Explosion particles
      for (const p of st.particles) {
        ctx.fillStyle = p.color;
        ctx.globalAlpha = Math.max(0, p.life * 2);
        ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
      }
      ctx.globalAlpha = 1;

      // Bullets
      for (const b of st.bullets) {
        ctx.fillStyle = b.fromPlayer ? "#00e5ff" : "#facc15";
        ctx.fillRect(b.x - 2, b.y - 6, 4, 12);
      }

      // Red hurt flash overlay
      if (st.hurtFlash > 0) {
        ctx.fillStyle = `rgba(239, 68, 68, ${st.hurtFlash * 0.9})`;
        ctx.fillRect(0, 0, W, H);
      }

      // In-canvas Health Bar at bottom-left
      const hpPct = Math.max(0, Math.min(1, st.hp / Math.max(1, st.maxHp)));
      ctx.fillStyle = "rgba(5, 8, 16, 0.78)";
      ctx.fillRect(10, H - 22, 168, 14);
      ctx.fillStyle = hpPct > 0.5 ? "#22c55e" : hpPct > 0.25 ? "#facc15" : "#ef4444";
      ctx.fillRect(12, H - 20, 164 * hpPct, 10);
      ctx.fillStyle = "#ffffff";
      ctx.font = "bold 9px monospace";
      ctx.fillText(`HP ${st.hp}/${st.maxHp}`, 16, H - 12);

      raf = requestAnimationFrame(tick);
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [bgItem, enemyItem, sfx, shipItem]);

  const activeList = custTab === "space_ship" ? allShips : custTab === "space_enemy" ? allEnemies : allBgs;
  const activeEquippedId = custTab === "space_ship" ? shipItem.id : custTab === "space_enemy" ? enemyItem.id : bgItem.id;

  const handleCosmeticClick = (item: (typeof activeList)[number]) => {
    if (isClientItemOwned(item.id)) {
      equipClientItem(item.slot, item.id);
      sfx.click();
      toast.success(`Equipped ${item.name}!`);
      return;
    }
    const res = buyClientCoinItem(item.id, user?.coins);
    if (!res.ok) {
      toast.error(res.error || "Not enough coins.");
      return;
    }
    sfx.good();
    toast.success(`Unlocked & equipped ${item.name}!`);
  };

  const hpPct = Math.max(0, Math.min(100, Math.round((hp / Math.max(1, maxHp)) * 100)));

  const upgradeOptions: UpgradeCard[] = [
    {
      id: "health",
      title: "HULL ARMOR + REPAIR",
      badge: "+30 MAX HP & HEAL +55",
      desc: "Expand your ship's health bar capacity and repair hull damage immediately.",
      accent: "#22c55e",
    },
    {
      id: "multishot",
      title: shotCount < 9 ? "MULTI-SHOT CANNONS" : "HYPER FIRE-RATE",
      badge: shotCount < 9 ? `${shotCount} → ${shotCount + 1} BULLETS (MAX 9)` : "+16% FIRE RATE & +1 DMG",
      desc:
        shotCount < 9
          ? "Add an extra spread cannon barrel per shot (scales up to 9 simultaneous bullets!)."
          : "All 9 barrels maxed — overclock cyclic fire rate and add +1 bullet damage!",
      accent: "#00e5ff",
    },
    {
      id: "damage",
      title: "PLASMA CORE BOOST",
      badge: `+1 BULLET DAMAGE (NOW ${bulletDmg + 1})`,
      desc: "Tear through heavily armored higher-wave invaders in fewer hits.",
      accent: "#facc15",
    },
  ];

  return (
    <div className="eb-game-layout" data-testid="spaceinvaders-game" key={cosmetics.ownedItems.length}>
      <div className="eb-game-main space-y-3">
        <div className="eb-panel p-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="eb-shop-head mb-0 flex items-center gap-2">
              <Rocket size={18} /> SPACE INVADERS
            </h3>
            <p className="eb-muted text-xs m-0">
              A/D or Left/Right to steer · Space to shoot · Pick upgrades after every wave!
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 text-xs font-mono">
            <div className="flex items-center gap-1.5">
              <Heart size={13} className="text-red-400" />
              <div className="w-24 h-3 bg-slate-900 border border-[var(--eb-line)] rounded-sm overflow-hidden">
                <div
                  className="h-full transition-all"
                  style={{
                    width: `${hpPct}%`,
                    backgroundColor: hpPct > 50 ? "#22c55e" : hpPct > 25 ? "#facc15" : "#ef4444",
                  }}
                />
              </div>
              <span>
                {hp}/{maxHp}
              </span>
            </div>
            <span className="eb-tag" style={{ borderColor: "var(--eb-lime)", color: "var(--eb-lime)" }}>
              SCORE {score}
            </span>
            <span className="eb-tag" style={{ borderColor: "var(--eb-cyan)", color: "var(--eb-cyan)" }}>
              WAVE {wave}
            </span>
            <span className="eb-tag">
              {shotCount}x SHOTS · {bulletDmg} DMG
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 eb-panel p-2.5">
          <div className="text-xs font-mono eb-muted truncate">
            Ship: <b className="text-white">{shipItem.name}</b> · Enemies: <b className="text-white">{enemyItem.name}</b>
          </div>
          <button
            className={`eb-toggle ${customizerOpen ? "on" : ""}`}
            onClick={() => setCustomizerOpen((o) => !o)}
            data-testid="space-customizer-toggle"
          >
            <Paintbrush size={13} /> CUSTOMIZE SHIP / ENEMIES / BG
          </button>
        </div>

        {customizerOpen && (
          <div className="eb-panel p-3 space-y-2.5" data-testid="space-customizer">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex gap-1.5">
                <button
                  className={`eb-chip-btn ${custTab === "space_ship" ? "on" : ""}`}
                  onClick={() => setCustTab("space_ship")}
                >
                  SPACESHIPS ({allShips.length})
                </button>
                <button
                  className={`eb-chip-btn ${custTab === "space_enemy" ? "on" : ""}`}
                  onClick={() => setCustTab("space_enemy")}
                >
                  ENEMIES ({allEnemies.length})
                </button>
                <button
                  className={`eb-chip-btn ${custTab === "space_bg" ? "on" : ""}`}
                  onClick={() => setCustTab("space_bg")}
                >
                  BACKGROUNDS ({allBgs.length})
                </button>
              </div>
              <span className="text-xs font-mono text-[var(--eb-lime)] flex items-center gap-1">
                <Coins size={12} /> {coins.toLocaleString()} coins
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {activeList.map((it) => {
                const owned = isClientItemOwned(it.id);
                const eq = activeEquippedId === it.id;
                return (
                  <button
                    key={it.id}
                    onClick={() => handleCosmeticClick(it)}
                    className={`p-2 border text-left text-xs font-mono cursor-pointer ${
                      eq ? "border-[var(--eb-lime)] bg-[var(--eb-surface-2)]" : "border-[var(--eb-line)]"
                    }`}
                  >
                    <div className="flex items-center gap-2 mb-1">
                      <span
                        className="w-4 h-4 rounded-sm border border-white/50 shrink-0"
                        style={{ background: it.value }}
                      />
                      <span className="font-bold truncate">{it.name}</span>
                    </div>
                    <div className="text-[10px] opacity-80">
                      {eq ? (
                        <span className="text-[var(--eb-lime)] flex items-center gap-1">
                          <Check size={10} /> EQUIPPED
                        </span>
                      ) : owned ? (
                        <span className="text-[var(--eb-cyan)]">EQUIP</span>
                      ) : it.bundle_name ? (
                        <span className="text-[#facc15]">{it.bundle_name} Bundle</span>
                      ) : (
                        <span>{it.price} coins</span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        <div className="relative rounded border border-[var(--eb-line)] overflow-hidden bg-black flex justify-center">
          <canvas ref={canvasRef} width={W} height={H} className="max-w-full h-auto block" />
          {phase === "ready" && (
            <div className="absolute inset-0 bg-black/65 flex flex-col items-center justify-center p-4 text-center space-y-3">
              <Rocket size={34} className="text-[var(--eb-cyan)]" />
              <h4 className="text-xl font-bold text-white">SPACE INVADERS</h4>
              <p className="text-xs font-mono text-slate-200 max-w-sm">
                Endless escalating waves! Clear each wave to draft Ship Health, Multi-Shot (up to 9), or Damage upgrades.
              </p>
              <button className="eb-btn" onClick={startGame} data-testid="space-start">
                <Play size={14} /> LAUNCH FLEET
              </button>
            </div>
          )}

          {phase === "upgrade" && (
            <div
              className="absolute inset-0 bg-black/82 flex flex-col items-center justify-center p-4 text-center space-y-3"
              data-testid="space-upgrade-modal"
            >
              <div className="text-xs font-mono text-[var(--eb-lime)] tracking-widest">
                WAVE {wave} CLEARED!
              </div>
              <h4 className="text-lg font-bold text-white">CHOOSE 1 UPGRADE FOR WAVE {wave + 1}</h4>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 w-full max-w-lg">
                {upgradeOptions.map((u) => (
                  <button
                    key={u.id}
                    type="button"
                    onClick={() => applyUpgradeAndContinue(u.id)}
                    data-testid={`space-upg-${u.id}`}
                    className="eb-panel p-3 text-left border-2 hover:scale-[1.02] transition-transform cursor-pointer flex flex-col justify-between gap-2"
                    style={{ borderColor: u.accent }}
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-1.5 text-xs font-bold text-white">
                        {u.id === "health" ? (
                          <ShieldPlus size={15} style={{ color: u.accent }} />
                        ) : u.id === "multishot" ? (
                          <Crosshair size={15} style={{ color: u.accent }} />
                        ) : (
                          <Flame size={15} style={{ color: u.accent }} />
                        )}
                        <span>{u.title}</span>
                      </div>
                      <div className="text-[10px] font-mono font-bold" style={{ color: u.accent }}>
                        {u.badge}
                      </div>
                      <p className="text-[11px] text-slate-300 m-0 leading-snug">{u.desc}</p>
                    </div>
                    <span className="eb-btn eb-btn-sm w-full justify-center mt-1">
                      <Zap size={12} /> INSTALL
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {phase === "over" && (
            <div className="absolute inset-0 bg-black/75 flex flex-col items-center justify-center p-4 text-center space-y-3">
              <h4 className="text-xl font-bold text-white">MISSION OVER</h4>
              <p className="text-xs font-mono text-slate-200">
                Reached Wave <b>{wave}</b> · Score: <b className="text-[var(--eb-lime)]">{score}</b>
              </p>
              <ScoreSubmit
                game="spaceinvaders"
                score={score}
                onSaved={() => setLbRefresh((r) => r + 1)}
              />
              <button className="eb-btn" onClick={startGame} data-testid="space-retry">
                <RefreshCw size={14} /> PLAY AGAIN
              </button>
            </div>
          )}
        </div>
      </div>

      <Leaderboard game="spaceinvaders" refreshKey={lbRefresh} />
    </div>
  );
}
