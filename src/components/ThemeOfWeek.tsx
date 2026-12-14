import React, { useEffect, useState } from "react";
import { CalendarClock, Check, Coins, Eye, LogIn, Star } from "lucide-react";
import { toast } from "@/components/ui/sonner";
import { api } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { useFeatured } from "@/hooks/useFeatured";
import { previewTheme, STYLE_LABELS, themeDef, useThemeMode } from "@/lib/themes";
import ThemePreview from "@/components/ThemePreview";

const left = (iso: string) => {
  const ms = Math.max(0, new Date(iso).getTime() - Date.now());
  const h = Math.floor(ms / 36e5);
  const m = Math.floor((ms % 36e5) / 6e4);
  const s = Math.floor((ms % 6e4) / 1000);
  return `${h}h ${m}m ${s}s`;
};

export default function ThemeOfWeek({ onLogin }: { onLogin: () => void }) {
  const { user, setUser, items } = useAuth();
  const mode = useThemeMode();
  const f = useFeatured();
  const [, tick] = useState(0);

  useEffect(() => {
    const id = setInterval(() => tick((n) => n + 1), 1000);
    return () => clearInterval(id);
  }, []);

  if (!f) return null;
  const item = f.item;
  const def = themeDef(item.id, items.length ? items : [item]);
  const owned = (user?.inventory || []).includes(item.id);
  const worn = user?.equipped?.site === item.id;

  const call = async (path: string, msg: string) => {
    try {
      setUser(await api(path, { method: "POST", body: { item_id: item.id } }));
      previewTheme(null);
      toast.success(msg);
    } catch (e: any) {
      toast.error(e.message);
    }
  };

  return (
    <section className="eb-section eb-totw" data-testid="theme-of-week">
      <div className="eb-totw-art">
        <ThemePreview def={def} mode={mode} big={true} testid="totw-preview" />
      </div>
      <div className="eb-totw-body">
        <div className="eb-totw-kicker">
          <Star size={14} /> THEME OF THE DAY{" "}
          <span className="eb-totw-off" data-testid="totw-discount">
            -{Math.round(f.discount * 100)}%
          </span>
        </div>
        <h2 className="eb-h2" data-testid="totw-name">
          {item.name}
        </h2>
        <p className="eb-section-sub">
          {STYLE_LABELS[def.style]} style · rotates daily at midnight UTC.
        </p>
        <div className="eb-totw-price" data-testid="totw-price">
          <s>{f.base_price.toLocaleString()}</s>{" "}
          <b>
            <Coins size={16} /> {f.price.toLocaleString()}
          </b>
        </div>
        <div className="eb-totw-timer" data-testid="totw-countdown">
          <CalendarClock size={13} /> ends in {left(f.ends_at)}
        </div>
        <div className="eb-hero-cta">
          {!user ? (
            <button className="eb-btn" onClick={onLogin} data-testid="totw-login">
              <LogIn size={14} /> LOG IN TO BUY
            </button>
          ) : worn ? (
            <span className="eb-ok" data-testid="totw-equipped">
              <Check size={14} /> YOU'RE WEARING IT
            </span>
          ) : owned ? (
            <button
              className="eb-btn"
              onClick={() => call("/shop/equip", `${item.name} equipped`)}
              data-testid="totw-equip"
            >
              EQUIP
            </button>
          ) : (
            <button
              className="eb-btn"
              disabled={user.coins < f.price}
              onClick={() => call("/shop/buy", `bought ${item.name} for ${f.price}`)}
              data-testid="totw-buy"
            >
              <Coins size={14} /> BUY FOR {f.price.toLocaleString()}
            </button>
          )}
          <button
            className="eb-toggle"
            onClick={() => previewTheme(item.id)}
            data-testid="totw-preview-btn"
          >
            <Eye size={14} /> PREVIEW
          </button>
        </div>
      </div>
    </section>
  );
}
