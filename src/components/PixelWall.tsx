import React, { useEffect, useRef, useState } from "react";
import { Clock, Grid, Palette } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { getCanvas, paintPixel } from "@/lib/api";

const CELL = 7;
const DAILY_XP_CAP = 50;
const XP_PER_PIXEL = 10;

const todayKey = () => new Date().toISOString().slice(0, 10);
const dailyXpStorageKey = (userId: string | number) => `eb_pixel_xp_v1_${userId}_${todayKey()}`;

export default function PixelWall({ onLogin }: { onLogin: () => void }) {
  const { user, setUser } = useAuth();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const coolUntilRef = useRef<number>(0);

  const [data, setData] = useState<any>(null);
  const [colour, setColour] = useState(2);
  const [cool, setCool] = useState(0);
  const [showGrid, setShowGrid] = useState(false);
  const [hoverCoord, setHoverCoord] = useState<{ x: number; y: number } | null>(null);
  const [err, setErr] = useState("");
  const [dailyXp, setDailyXp] = useState(0);

  useEffect(() => {
    if (!user?.id) {
      setDailyXp(0);
      return;
    }
    try {
      const saved = Number(localStorage.getItem(dailyXpStorageKey(user.id)) || "0");
      setDailyXp(Number.isFinite(saved) ? Math.max(0, Math.min(DAILY_XP_CAP, saved)) : 0);
    } catch {
      setDailyXp(0);
    }
  }, [user?.id]);

  const load = () => getCanvas().then(setData).catch(() => {});

  useEffect(() => {
    load();
    const t = setInterval(load, 15000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    if (cool <= 0) return;
    const t = setInterval(() => {
      const rem = (coolUntilRef.current - Date.now()) / 1000;
      if (rem <= 0) {
        setCool(0);
        clearInterval(t);
      } else {
        setCool(Number(rem.toFixed(2)));
      }
    }, 45);
    return () => clearInterval(t);
  }, [cool > 0]);

  useEffect(() => {
    if (!data || !canvasRef.current) return;
    const ctx = canvasRef.current.getContext("2d");
    if (!ctx) return;
    for (let y = 0; y < data.h; y++) {
      for (let x = 0; x < data.w; x++) {
        ctx.fillStyle = data.palette[data.grid[y * data.w + x]] || data.palette[0];
        ctx.fillRect(x * CELL, y * CELL, CELL, CELL);
      }
    }
    if (showGrid) {
      ctx.strokeStyle = "rgba(255,255,255,0.08)";
      ctx.lineWidth = 0.5;
      ctx.beginPath();
      for (let x = 0; x <= data.w; x++) {
        ctx.moveTo(x * CELL, 0);
        ctx.lineTo(x * CELL, data.h * CELL);
      }
      for (let y = 0; y <= data.h; y++) {
        ctx.moveTo(0, y * CELL);
        ctx.lineTo(data.w * CELL, y * CELL);
      }
      ctx.stroke();
    }
  }, [data, showGrid]);

  const coordsFromEvent = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!data) return null;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = Math.max(0, Math.min(data.w - 1, Math.floor(((e.clientX - rect.left) / rect.width) * data.w)));
    const y = Math.max(0, Math.min(data.h - 1, Math.floor(((e.clientY - rect.top) / rect.height) * data.h)));
    return { x, y };
  };

  const place = async (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!user) {
      onLogin?.();
      return;
    }
    if (!data || cool > 0) return;
    if (dailyXp >= DAILY_XP_CAP) {
      setErr(`Daily Pixel Wall limit reached (${DAILY_XP_CAP} XP max per day). Come back tomorrow!`);
      return;
    }
    const pt = coordsFromEvent(e);
    if (!pt) return;
    setErr("");
    try {
      const res = await paintPixel(pt.x, pt.y, colour);
      if (res?.user) setUser(res.user);
      const nextXp = Math.min(DAILY_XP_CAP, dailyXp + XP_PER_PIXEL);
      setDailyXp(nextXp);
      try {
        localStorage.setItem(dailyXpStorageKey(user.id), String(nextXp));
      } catch {
        // ignore storage quota errors
      }
      setData((d: any) => {
        const grid = d.grid.slice();
        grid[pt.y * d.w + pt.x] = colour;
        return {
          ...d,
          grid,
          recent: [{ user: user.username, x: pt.x, y: pt.y, colour }, ...(d.recent || [])].slice(0, 20),
        };
      });
      if (!user.is_admin) {
        const cd = Number(data.cooldown ?? 0.68);
        coolUntilRef.current = Date.now() + cd * 1000;
        setCool(cd);
      }
    } catch (ex: any) {
      setErr(ex.message);
      load();
    }
  };

  const w = data?.w || 96;
  const h = data?.h || 96;

  return (
    <section className="eb-section" data-testid="section-pixels">
      <h2 className="eb-h2">
        <Palette size={22} /> PIXEL WALL
      </h2>
      <p className="eb-section-sub">
        shared {w}×{h} canvas ({(w * h).toLocaleString()} pixels) for everyone. pick a colour, place a pixel, wait{" "}
        {data?.cooldown ?? 0.68}s, place another — earns +10 XP per pixel (max {DAILY_XP_CAP} XP daily per user)!
      </p>
      {err && (
        <div className="eb-err" data-testid="pixels-err">
          {err}
        </div>
      )}
      <div className="eb-pixel-wrap">
        <canvas
          ref={canvasRef}
          width={w * CELL}
          height={h * CELL}
          className="eb-pixel-canvas"
          style={{ imageRendering: "pixelated", cursor: cool > 0 ? "wait" : dailyXp >= DAILY_XP_CAP ? "not-allowed" : "crosshair" }}
          onMouseMove={(e) => setHoverCoord(coordsFromEvent(e))}
          onMouseLeave={() => setHoverCoord(null)}
          onClick={place}
          data-testid="pixel-canvas"
        />
        <div className="eb-pixel-side">
          <div className="eb-palette" data-testid="pixel-palette">
            {(data?.palette || []).map((hex: string, i: number) => (
              <button
                key={hex + i}
                className={`eb-swatch ${colour === i ? "on" : ""}`}
                style={{ background: hex }}
                onClick={() => setColour(i)}
                data-testid={`pixel-colour-${i}`}
                aria-label={`colour ${i + 1}`}
              />
            ))}
          </div>
          <div className="flex flex-wrap gap-2 items-center">
            <div className="eb-hud-item" data-testid="pixel-cooldown">
              <Clock size={13} />{" "}
              {user ? (dailyXp >= DAILY_XP_CAP ? "DAILY XP MAXED" : cool > 0 ? `${cool.toFixed(2)}s` : "READY") : "LOG IN TO PAINT"}
            </div>
            {user && (
              <div className="eb-hud-item" data-testid="pixel-daily-xp">
                XP <b>{dailyXp}/{DAILY_XP_CAP}</b>
              </div>
            )}
            <button
              type="button"
              className={`eb-toggle ${showGrid ? "on" : ""}`}
              onClick={() => setShowGrid((g) => !g)}
              data-testid="pixel-grid-toggle"
            >
              <Grid size={12} /> GRID
            </button>
            {hoverCoord && (
              <span className="text-[11px] font-mono opacity-80">
                X:{hoverCoord.x} Y:{hoverCoord.y}
              </span>
            )}
          </div>
          {!user && (
            <button className="eb-btn" onClick={onLogin} data-testid="pixel-login">
              LOG IN
            </button>
          )}
          <h4 className="eb-shop-head">LATEST PIXELS</h4>
          <ol className="eb-drops" data-testid="pixel-feed">
            {(data?.recent || []).map((r: any, i: number) => (
              <li key={i}>
                <span
                  className="eb-drop-swatch"
                  style={{ background: data.palette[r.colour] }}
                />
                <b>{r.user}</b> @ {r.x},{r.y}
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}
