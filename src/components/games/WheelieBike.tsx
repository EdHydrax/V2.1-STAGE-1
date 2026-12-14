import React, { useCallback, useEffect, useRef, useState } from "react";
import { Bike, Check, Coins, Flame, Paintbrush, Play, RefreshCw } from "lucide-react";
import { toast } from "@/components/ui/sonner";
import { useAuth } from "@/context/AuthContext";
import { useGameActivity } from "@/lib/activeGame";
import { useSound } from "@/hooks/useSound";
import {
  WHEELIE_BIKE_COLORS,
  CLIENT_ITEMS_BY_ID,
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

export default function WheelieBike({ onLogin: _onLogin }: { onLogin?: () => void }) {
  const { user } = useAuth();
  const cosmetics = useClientCosmetics();
  const sfxRef = useRef(true);
  const sfx = useSound(sfxRef);

  const [phase, setPhase] = useState<"ready" | "playing" | "over">("ready");
  const [wheelieSec, setWheelieSec] = useState(0);
  const [score, setScore] = useState(0);
  const [bestSec, setBestSec] = useState(() => Number(localStorage.getItem("eb_wheelie_best") || 0));
  const [endReason, setEndReason] = useState("");
  const [garageOpen, setGarageOpen] = useState(false);
  const [lbRefresh, setLbRefresh] = useState(0);

  useGameActivity("wheelie", phase === "playing");

  const equippedBikeId = getClientEquippedOrDefault("wheelie_bike") || "bike_lime";
  const equippedBike = CLIENT_ITEMS_BY_ID[equippedBikeId] || WHEELIE_BIKE_COLORS[0];
  const allBikeSkins = [
    ...WHEELIE_BIKE_COLORS,
    ...Object.values(CLIENT_ITEMS_BY_ID).filter(
      (i) => i.slot === "wheelie_bike" && !WHEELIE_BIKE_COLORS.some((w) => w.id === i.id)
    ),
  ];

  const coins = getEffectiveCoins(user?.coins);

  const throttleRef = useRef(false);
  const stateRef = useRef({
    angle: 34, // degrees: 44-64 = sweet spot, <=5 = touch down, >=84 = loop out
    angVel: 0,
    speed: 44, // km/h
    dist: 0,
    wheelSpin: 0,
    wheelieTime: 0,
    totalScore: 0,
    status: "ready" as "ready" | "playing" | "over",
    smoke: [] as Array<{ x: number; y: number; r: number; a: number; color?: string }>,
    roost: [] as Array<{ x: number; y: number; vx: number; vy: number; s: number; a: number }>,
  });

  const startRide = useCallback(() => {
    throttleRef.current = false;
    stateRef.current = {
      angle: 34,
      angVel: 4,
      speed: 48,
      dist: 0,
      wheelSpin: 0,
      wheelieTime: 0,
      totalScore: 0,
      status: "playing",
      smoke: [],
      roost: [],
    };
    setWheelieSec(0);
    setScore(0);
    setEndReason("");
    setPhase("playing");
    sfx.click();
  }, [sfx]);

  useEffect(() => {
    const onDown = (e: KeyboardEvent) => {
      if (e.code === "Space") {
        if (stateRef.current.status === "playing") e.preventDefault();
        throttleRef.current = true;
      }
    };
    const onUp = (e: KeyboardEvent) => {
      if (e.code === "Space") {
        throttleRef.current = false;
      }
    };
    const onBlur = () => {
      throttleRef.current = false;
    };
    window.addEventListener("keydown", onDown);
    window.addEventListener("keyup", onUp);
    window.addEventListener("blur", onBlur);
    return () => {
      window.removeEventListener("keydown", onDown);
      window.removeEventListener("keyup", onUp);
      window.removeEventListener("blur", onBlur);
    };
  }, []);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const W = 640;
    const H = 360;
    const GROUND_Y = 290;
    let last = performance.now();
    let raf = 0;
    let uiTimer = 0;

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const st = stateRef.current;

      if (st.status === "playing") {
        // Harder, punchier Spacebar-only dirt bike balance physics
        const diffRamp = 1 + Math.min(0.7, st.wheelieTime * 0.025);
        const gravityPull = (-Math.cos((st.angle * Math.PI) / 180) * 76 - 24) * diffRamp;
        const throttleTorque = throttleRef.current ? 114 : 0;
        const trackBumps =
          (Math.sin(st.dist * 0.032) * 14 + Math.cos(st.dist * 0.071) * 10) * diffRamp;

        st.angVel += (gravityPull + throttleTorque + trackBumps) * dt;
        st.angVel *= Math.pow(0.16, dt);
        st.angle += st.angVel * dt;

        // Faster dirt bike speed & wheelie pacing
        const targetSpd = throttleRef.current ? 112 : 62;
        st.speed += (targetSpd - st.speed) * Math.min(1, dt * 2.8);
        st.dist += st.speed * dt * 6.8;
        st.wheelSpin += st.speed * dt * 0.24;
        st.wheelieTime += dt;

        const inSweetSpot = st.angle >= 44 && st.angle <= 64;
        st.totalScore += dt * (inSweetSpot ? 36 : 16);

        if (throttleRef.current) {
          if (Math.random() < 0.72) {
            st.smoke.push({
              x: 158 - Math.cos((st.angle * Math.PI) / 180) * 28,
              y: GROUND_Y - 28,
              r: 4 + Math.random() * 5,
              a: 0.78,
            });
          }
          if (Math.random() < 0.85) {
            st.roost.push({
              x: 174,
              y: GROUND_Y - 4,
              vx: -140 - Math.random() * 140,
              vy: -55 - Math.random() * 95,
              s: 2.5 + Math.random() * 3.5,
              a: 0.95,
            });
          }
        }

        if (st.angle >= 84) {
          st.status = "over";
          throttleRef.current = false;
          setEndReason("LOOPED OUT! Eased off too late!");
          setPhase("over");
        } else if (st.angle <= 5) {
          st.status = "over";
          throttleRef.current = false;
          setEndReason("FRONT WHEEL TOUCHED DOWN!");
          setPhase("over");
        }

        if (st.status === "over") {
          const finalSec = Number(st.wheelieTime.toFixed(1));
          const finalScore = Math.round(st.totalScore);
          setWheelieSec(finalSec);
          setScore(finalScore);
          setBestSec((b) => {
            const nb = Math.max(b, finalSec);
            localStorage.setItem("eb_wheelie_best", String(nb));
            return nb;
          });
          addLocalArcadeCoins(Math.max(10, Math.floor(finalScore / 20)));
        } else {
          uiTimer += dt;
          if (uiTimer > 0.08) {
            uiTimer = 0;
            setWheelieSec(Number(st.wheelieTime.toFixed(1)));
            setScore(Math.round(st.totalScore));
          }
        }
      }

      for (let i = st.smoke.length - 1; i >= 0; i--) {
        const p = st.smoke[i];
        p.x -= (st.speed * 2.4 + 60) * dt;
        p.y -= 22 * dt;
        p.r += 12 * dt;
        p.a -= 1.05 * dt;
        if (p.a <= 0) st.smoke.splice(i, 1);
      }

      for (let i = st.roost.length - 1; i >= 0; i--) {
        const r = st.roost[i];
        r.x += r.vx * dt;
        r.y += r.vy * dt;
        r.vy += 380 * dt;
        r.a -= 1.6 * dt;
        if (r.a <= 0 || r.y > GROUND_Y + 8) st.roost.splice(i, 1);
      }

      // Motocross dusk sky gradient + sun glow
      const sky = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
      sky.addColorStop(0, "#090f24");
      sky.addColorStop(0.55, "#192447");
      sky.addColorStop(1, "#413757");
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, W, GROUND_Y);

      const sunGrad = ctx.createRadialGradient(510, 88, 6, 510, 88, 72);
      sunGrad.addColorStop(0, "rgba(253, 224, 71, 0.9)");
      sunGrad.addColorStop(0.45, "rgba(249, 115, 22, 0.35)");
      sunGrad.addColorStop(1, "rgba(249, 115, 22, 0)");
      ctx.fillStyle = sunGrad;
      ctx.beginPath();
      ctx.arc(510, 88, 72, 0, Math.PI * 2);
      ctx.fill();

      // Parallax mountain ridges
      ctx.fillStyle = "#131b33";
      ctx.beginPath();
      ctx.moveTo(0, GROUND_Y);
      for (let x = 0; x <= W + 40; x += 40) {
        const wx = x + st.dist * 0.08;
        const peak = Math.abs(Math.sin(wx * 0.008)) * 84 + Math.cos(wx * 0.021) * 22;
        ctx.lineTo(x, GROUND_Y - 22 - peak);
      }
      ctx.lineTo(W, GROUND_Y);
      ctx.closePath();
      ctx.fill();

      // Foreground dirt berms & trackside distance posts
      ctx.fillStyle = "#1d263b";
      for (let i = -1; i < 6; i++) {
        const hx = ((i * 170 - (st.dist * 0.24) % 170) + 170) % 900 - 140;
        ctx.beginPath();
        ctx.arc(hx, GROUND_Y, 85, Math.PI, 0);
        ctx.fill();
      }
      for (let i = 0; i < 5; i++) {
        const px = ((i * 190 - (st.dist * 0.72) % 190) + W + 190) % (W + 190) - 30;
        ctx.fillStyle = "#64748b";
        ctx.fillRect(px, GROUND_Y - 34, 4, 34);
        ctx.fillStyle = "#facc15";
        ctx.fillRect(px - 6, GROUND_Y - 34, 16, 10);
      }

      // Dirt trail surface
      const dirtGrad = ctx.createLinearGradient(0, GROUND_Y, 0, H);
      dirtGrad.addColorStop(0, "#7c4d27");
      dirtGrad.addColorStop(0.25, "#59361a");
      dirtGrad.addColorStop(1, "#321c0c");
      ctx.fillStyle = dirtGrad;
      ctx.fillRect(0, GROUND_Y, W, H - GROUND_Y);
      ctx.fillStyle = "#a16939";
      ctx.fillRect(0, GROUND_Y, W, 5);

      // Fast scrolling dirt ruts & pebbles
      ctx.fillStyle = "#3a2210";
      for (let i = 0; i < 20; i++) {
        const gx = ((i * 48 - (st.dist % 48)) + W) % W;
        ctx.fillRect(gx, GROUND_Y + 14 + (i % 4) * 13, 22, 4);
      }

      // Dirt roost clods
      for (const r of st.roost) {
        ctx.fillStyle = `rgba(124, 77, 39, ${r.a})`;
        ctx.fillRect(r.x, r.y, r.s, r.s);
      }

      // Exhaust smoke clouds
      for (const p of st.smoke) {
        ctx.fillStyle = `rgba(226, 232, 240, ${p.a})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
      }

      // Draw Detailed Dirt Bike anchored on Rear Wheel at (185, GROUND_Y - 23)
      const rearX = 185;
      const rearY = GROUND_Y - 23;
      const rad = (-st.angle * Math.PI) / 180;
      const bikeMain = equippedBike.pattern === "rainbow" ? `hsl(${(now * 0.14) % 360}, 90%, 60%)` : equippedBike.value;
      const bikeAlt = equippedBike.alt || "#0f172a";

      const drawWheel = (wx: number, wy: number) => {
        ctx.save();
        ctx.translate(wx, wy);
        ctx.rotate(st.wheelSpin);
        // Knobby lugs
        ctx.fillStyle = "#0b0f19";
        for (let k = 0; k < 12; k++) {
          const a = (k / 12) * Math.PI * 2;
          ctx.save();
          ctx.rotate(a);
          ctx.fillRect(20, -2.5, 4, 5);
          ctx.restore();
        }
        // Tire carcass
        ctx.fillStyle = "#111827";
        ctx.beginPath();
        ctx.arc(0, 0, 22, 0, Math.PI * 2);
        ctx.fill();
        // Spokes
        ctx.strokeStyle = "#94a3b8";
        ctx.lineWidth = 1.4;
        for (let sp = 0; sp < 6; sp++) {
          const a = (sp / 6) * Math.PI;
          ctx.beginPath();
          ctx.moveTo(Math.cos(a) * -14, Math.sin(a) * -14);
          ctx.lineTo(Math.cos(a) * 14, Math.sin(a) * 14);
          ctx.stroke();
        }
        // Colored anodized rim + hub
        ctx.strokeStyle = bikeMain;
        ctx.lineWidth = 3.2;
        ctx.beginPath();
        ctx.arc(0, 0, 14, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = "#cbd5e1";
        ctx.beginPath();
        ctx.arc(0, 0, 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      };

      ctx.save();
      ctx.translate(rearX, rearY);
      ctx.rotate(rad);

      // Swingarm & mono-shock
      ctx.strokeStyle = "#cbd5e1";
      ctx.lineWidth = 5.5;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(44, -18);
      ctx.stroke();
      ctx.strokeStyle = bikeMain;
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(22, -10);
      ctx.lineTo(30, -34);
      ctx.stroke();

      // Chromed exhaust header & silencer
      ctx.strokeStyle = "#94a3b8";
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(48, -16);
      ctx.quadraticCurveTo(32, -6, -15, -24);
      ctx.stroke();
      ctx.fillStyle = "#334155";
      ctx.fillRect(-20, -29, 18, 9);
      if (throttleRef.current && st.status === "playing") {
        ctx.fillStyle = "#fb923c";
        ctx.beginPath();
        ctx.moveTo(-20, -27);
        ctx.lineTo(-32 - Math.random() * 10, -24);
        ctx.lineTo(-20, -21);
        ctx.closePath();
        ctx.fill();
      }

      // Engine & skidplate
      ctx.fillStyle = "#475569";
      ctx.fillRect(28, -28, 28, 22);
      ctx.fillStyle = "#94a3b8";
      ctx.fillRect(32, -25, 20, 6);

      // Perimeter frame
      ctx.strokeStyle = "#e2e8f0";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(22, -36);
      ctx.lineTo(66, -48);
      ctx.lineTo(48, -18);
      ctx.closePath();
      ctx.stroke();

      // Rear & front knobby wheels
      drawWheel(0, 0);
      drawWheel(96, 0);

      // Inverted suspension front forks
      ctx.strokeStyle = "#facc15";
      ctx.lineWidth = 5.5;
      ctx.beginPath();
      ctx.moveTo(64, -50);
      ctx.lineTo(80, -25);
      ctx.stroke();
      ctx.strokeStyle = "#e2e8f0";
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(80, -25);
      ctx.lineTo(96, 0);
      ctx.stroke();

      // Dirt bike plastics (rear fender, shroud, tank, number plate)
      ctx.fillStyle = bikeMain;
      ctx.beginPath();
      ctx.moveTo(-22, -28);
      ctx.lineTo(14, -40);
      ctx.lineTo(54, -46);
      ctx.lineTo(74, -50);
      ctx.lineTo(66, -30);
      ctx.lineTo(24, -24);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = bikeAlt;
      ctx.lineWidth = 2;
      ctx.stroke();

      // White race number plate
      ctx.fillStyle = "#f8fafc";
      ctx.beginPath();
      ctx.ellipse(12, -33, 10, 5.5, -0.25, 0, Math.PI * 2);
      ctx.fill();

      // High motocross front fender
      ctx.fillStyle = bikeMain;
      ctx.beginPath();
      ctx.moveTo(74, -40);
      ctx.quadraticCurveTo(98, -46, 112, -30);
      ctx.lineTo(84, -30);
      ctx.closePath();
      ctx.fill();

      // Ribbed gripper seat
      ctx.fillStyle = "#0f172a";
      ctx.fillRect(10, -44, 34, 8);

      // Handlebars & handguards
      ctx.strokeStyle = "#f8fafc";
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(64, -50);
      ctx.lineTo(58, -64);
      ctx.stroke();

      // Articulated Motocross Rider (leans back on throttle)
      const leanOffset = throttleRef.current ? -6 : 2;
      // Legs & boots
      ctx.strokeStyle = "#1e293b";
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.moveTo(24, -40);
      ctx.lineTo(38, -24);
      ctx.lineTo(34, -10);
      ctx.stroke();
      // Torso jersey
      ctx.strokeStyle = bikeMain;
      ctx.lineWidth = 9;
      ctx.beginPath();
      ctx.moveTo(22, -42);
      ctx.lineTo(32 + leanOffset, -76);
      ctx.stroke();
      // Arms gripping bars
      ctx.strokeStyle = "#f8fafc";
      ctx.lineWidth = 4.5;
      ctx.beginPath();
      ctx.moveTo(32 + leanOffset, -72);
      ctx.lineTo(58, -63);
      ctx.stroke();
      // MX Helmet + visor peak + goggles
      const hx = 34 + leanOffset;
      const hy = -86;
      ctx.fillStyle = bikeMain;
      ctx.beginPath();
      ctx.arc(hx, hy, 11.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = bikeMain;
      ctx.beginPath();
      ctx.moveTo(hx + 4, hy - 9);
      ctx.lineTo(hx + 17, hy - 7);
      ctx.lineTo(hx + 6, hy - 3);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "#22d3ee";
      ctx.fillRect(hx + 3, hy - 5, 9, 5);

      ctx.restore();

      // Crisp balance HUD bar top-left inside canvas
      ctx.fillStyle = "rgba(9, 13, 24, 0.72)";
      ctx.fillRect(14, 14, 210, 56);
      ctx.strokeStyle = "rgba(255,255,255,0.18)";
      ctx.strokeRect(14, 14, 210, 56);
      ctx.fillStyle = "#ffffff";
      ctx.font = "bold 11px monospace";
      ctx.fillText(`ANGLE: ${Math.round(st.angle)}°   ${Math.round(st.speed)} KM/H`, 22, 32);
      ctx.fillStyle = "#1e293b";
      ctx.fillRect(22, 42, 194, 12);
      // Tighter sweet spot indicator (44° - 64°)
      ctx.fillStyle = "rgba(74, 222, 128, 0.42)";
      ctx.fillRect(22 + (44 / 90) * 194, 42, ((64 - 44) / 90) * 194, 12);
      ctx.fillStyle = st.angle > 74 || st.angle < 16 ? "#ef4444" : "#facc15";
      ctx.fillRect(22 + Math.max(0, Math.min(1, st.angle / 90)) * 190, 40, 4, 16);

      raf = requestAnimationFrame(tick);
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [equippedBike, sfx]);

  const handleSelectOrBuyBike = (item: (typeof allBikeSkins)[number]) => {
    const owned = isClientItemOwned(item.id);
    if (owned) {
      equipClientItem("wheelie_bike", item.id);
      sfx.click();
      toast.success(`Equipped ${item.name}!`);
      return;
    }
    const res = buyClientCoinItem(item.id, user?.coins);
    if (!res.ok) {
      toast.error(res.error || "Could not unlock bike color.");
      return;
    }
    sfx.good();
    toast.success(`Unlocked & equipped ${item.name}!`);
  };

  return (
    <div className="eb-game-layout" data-testid="wheelie-game" key={cosmetics.ownedItems.length}>
      <div className="eb-game-main space-y-3">
        <div className="eb-panel p-3 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="eb-shop-head mb-0 flex items-center gap-2">
              <Bike size={18} /> DIRT BIKE WHEELIE
            </h3>
            <p className="eb-muted text-xs m-0">
              Hold <b>SPACE</b> (or hold on track) for throttle — ride as long as you can without looping out!
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <div className="eb-hud m-0 items-center gap-3">
              <span>
                TIME <b style={{ color: "var(--eb-cyan)" }}>{wheelieSec.toFixed(1)}s</b>
              </span>
              <span>
                SCORE <b className="eb-score">{score}</b>
              </span>
              <span>
                BEST <b>{bestSec.toFixed(1)}s</b>
              </span>
            </div>
            <button
              className={`eb-toggle ${garageOpen ? "on" : ""}`}
              onClick={() => setGarageOpen((o) => !o)}
              data-testid="wheelie-garage-toggle"
            >
              <Paintbrush size={13} /> GARAGE ({coins.toLocaleString()}c)
            </button>
          </div>
        </div>

        {garageOpen && (
          <div className="eb-panel p-3 space-y-2" data-testid="wheelie-garage">
            <div className="flex items-center justify-between text-xs font-mono">
              <span className="font-bold text-[var(--eb-cyan)]">DIRT BIKE COLOR GARAGE</span>
              <span className="flex items-center gap-1 text-[var(--eb-lime)]">
                <Coins size={12} /> {coins.toLocaleString()} coins
              </span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {allBikeSkins.map((b) => {
                const owned = isClientItemOwned(b.id);
                const eq = equippedBike.id === b.id;
                return (
                  <button
                    key={b.id}
                    onClick={() => handleSelectOrBuyBike(b)}
                    className={`p-2 border text-left text-xs font-mono cursor-pointer transition-colors ${
                      eq
                        ? "border-[var(--eb-lime)] bg-[var(--eb-surface-2)]"
                        : "border-[var(--eb-line)] hover:border-[var(--eb-cyan)]"
                    }`}
                    data-testid={`bike-color-${b.id}`}
                  >
                    <div className="flex items-center gap-2 mb-1">
                      <span
                        className="w-4 h-4 rounded-sm border border-white/50 shrink-0"
                        style={{ background: b.value }}
                      />
                      <span className="font-bold truncate">{b.name}</span>
                    </div>
                    <div className="text-[10px] opacity-80 flex items-center justify-between">
                      {eq ? (
                        <span className="text-[var(--eb-lime)] flex items-center gap-1">
                          <Check size={10} /> EQUIPPED
                        </span>
                      ) : owned ? (
                        <span className="text-[var(--eb-cyan)]">EQUIP</span>
                      ) : b.bundle_name ? (
                        <span className="text-[#facc15]">{b.bundle_name} Bundle</span>
                      ) : (
                        <span>{b.price} coins</span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        <div className="relative rounded border border-[var(--eb-line)] overflow-hidden bg-black">
          <canvas
            ref={canvasRef}
            width={640}
            height={360}
            onMouseDown={() => {
              if (stateRef.current.status === "playing") throttleRef.current = true;
            }}
            onMouseUp={() => (throttleRef.current = false)}
            onMouseLeave={() => (throttleRef.current = false)}
            onTouchStart={() => {
              if (stateRef.current.status === "playing") throttleRef.current = true;
            }}
            onTouchEnd={() => (throttleRef.current = false)}
            className="w-full h-auto block cursor-pointer select-none"
          />
          {phase === "ready" && (
            <div className="absolute inset-0 bg-black/60 flex flex-col items-center justify-center p-4 text-center space-y-3">
              <Bike size={34} className="text-[var(--eb-lime)]" />
              <h4 className="text-xl font-bold text-white">DIRT BIKE WHEELIE</h4>
              <p className="text-xs font-mono text-slate-200 max-w-sm">
                Hold <b>SPACE</b> to rev the throttle and hold your wheelie as long as possible! Balance in the green sweet spot (44°–64°) for bonus score.
              </p>
              <button className="eb-btn" onClick={startRide} data-testid="wheelie-start">
                <Play size={14} /> POP A WHEELIE
              </button>
            </div>
          )}
          {phase === "over" && (
            <div className="absolute inset-0 bg-black/75 flex flex-col items-center justify-center p-4 text-center space-y-3">
              <Flame size={30} className="text-[#facc15]" />
              <h4 className="text-lg font-bold text-white">{endReason}</h4>
              <p className="text-xs font-mono text-slate-200">
                Wheelie Time: <b>{wheelieSec.toFixed(1)}s</b> · Score: <b className="text-[var(--eb-lime)]">{score}</b>
              </p>
              <ScoreSubmit
                game="wheelie"
                score={score}
                onSaved={() => setLbRefresh((r) => r + 1)}
              />
              <button className="eb-btn" onClick={startRide} data-testid="wheelie-retry">
                <RefreshCw size={14} /> RIDE AGAIN
              </button>
            </div>
          )}
        </div>

        {phase === "playing" && (
          <button
            className="eb-btn w-full py-3 font-bold"
            onMouseDown={() => (throttleRef.current = true)}
            onMouseUp={() => (throttleRef.current = false)}
            onMouseLeave={() => (throttleRef.current = false)}
            onTouchStart={() => (throttleRef.current = true)}
            onTouchEnd={() => (throttleRef.current = false)}
          >
            HOLD SPACE (OR PRESS HERE) FOR THROTTLE
          </button>
        )}
      </div>

      <Leaderboard game="wheelie" refreshKey={lbRefresh} />
    </div>
  );
}
