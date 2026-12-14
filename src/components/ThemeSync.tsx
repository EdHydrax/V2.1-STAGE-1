import React, { useEffect, useRef } from "react";
import { Eye, X } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import {
  CLIENT_COSMETIC_ITEMS,
  CLIENT_ITEMS_BY_ID,
  clearClientSlotOverride,
  getClientEquipped,
  useClientCosmetics,
} from "@/lib/clientCosmetics";
import {
  applyTheme,
  DEFAULT_BG,
  DEFAULT_THEME,
  previewTheme,
  themeDef,
  usePreview,
  useThemeMode,
} from "@/lib/themes";

function ChristmasSnow() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const motionOff =
      document.documentElement.dataset.a11yMotion === "off" ||
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (motionOff) return;

    let raf = 0;
    let w = (canvas.width = window.innerWidth);
    let h = (canvas.height = window.innerHeight);

    const flakes = Array.from({ length: 68 }, () => ({
      x: Math.random() * w,
      y: Math.random() * h,
      r: 1.2 + Math.random() * 2.6,
      vy: 0.45 + Math.random() * 1.15,
      vx: (Math.random() - 0.5) * 0.45,
      a: 0.35 + Math.random() * 0.55,
      phase: Math.random() * Math.PI * 2,
    }));

    const onResize = () => {
      if (!canvas) return;
      w = canvas.width = window.innerWidth;
      h = canvas.height = window.innerHeight;
    };
    window.addEventListener("resize", onResize);

    const tick = (now: number) => {
      ctx.clearRect(0, 0, w, h);
      for (const f of flakes) {
        f.y += f.vy;
        f.x += f.vx + Math.sin(now * 0.001 + f.phase) * 0.22;
        if (f.y > h + 6) {
          f.y = -6;
          f.x = Math.random() * w;
        }
        if (f.x < -6) f.x = w + 6;
        if (f.x > w + 6) f.x = -6;
        ctx.fillStyle = `rgba(255, 253, 247, ${f.a})`;
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        ctx.fill();
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", onResize);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      style={{
        position: "fixed",
        inset: 0,
        width: "100%",
        height: "100%",
        pointerEvents: "none",
        zIndex: 45,
      }}
    />
  );
}

export default function ThemeSync() {
  const { user, items } = useAuth();
  const cosmetics = useClientCosmetics();
  const mode = useThemeMode();
  const preview = usePreview();

  const theme = preview || getClientEquipped("site") || user?.equipped?.site || DEFAULT_THEME;
  const bg = getClientEquipped("bg") || user?.equipped?.bg || DEFAULT_BG;
  const mergedItems = [...items, ...CLIENT_COSMETIC_ITEMS];

  useEffect(() => {
    applyTheme(themeDef(theme, mergedItems), mode, theme, bg);
  }, [theme, bg, mode, items, cosmetics]);

  return (
    <>
      {theme === "site_christmas" && <ChristmasSnow />}
      {preview && (
        <div className="eb-preview-bar" data-testid="theme-preview-bar">
          <Eye size={14} /> previewing{" "}
          <b>
            {items.find((i: any) => i.id === preview)?.name ||
              CLIENT_ITEMS_BY_ID[preview]?.name ||
              preview}
          </b>
          <button
            className="eb-toggle"
            onClick={() => previewTheme(null)}
            data-testid="theme-preview-stop"
          >
            <X size={12} /> STOP
          </button>
        </div>
      )}
    </>
  );
}
