import React, { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Coins, Eye, Sparkles, Star, X } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { useFeatured } from "@/hooks/useFeatured";
import { previewTheme, STYLE_LABELS, themeDef, useThemeMode } from "@/lib/themes";
import ThemePreview from "@/components/ThemePreview";

const KEY = "eb_totw_seen";
const WISH_KEY = "eb_wish_seen";

export default function WeeklyThemeAlert({ onTab }: { onTab: (id: string) => void }) {
  const f = useFeatured();
  const { items, user } = useAuth();
  const wished = !!f && (user?.wishlist || []).includes(f.item.id);
  const mode = useThemeMode();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!f) return;
    const due =
      localStorage.getItem(KEY) !== f.week ||
      (wished && localStorage.getItem(WISH_KEY) !== f.week);
    if (!due) return;
    const id = setTimeout(() => {
      if (!document.body.classList.contains("eb-zen")) setOpen(true);
    }, 1500);
    return () => clearTimeout(id);
  }, [f, wished]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  if (!open || !f) return null;

  const close = () => {
    localStorage.setItem(KEY, f.week);
    if (wished) localStorage.setItem(WISH_KEY, f.week);
    setOpen(false);
  };

  const def = themeDef(f.item.id, items.length ? items : [f.item]);
  const view = () => {
    close();
    onTab("home");
    setTimeout(() => {
      document
        .querySelector('[data-testid="theme-of-week"]')
        ?.scrollIntoView({ behavior: "smooth", block: "center" });
    }, 350);
  };

  return createPortal(
    <div className="eb-wta-backdrop" onClick={close} data-testid="weekly-theme-alert">
      <div
        className={`eb-wta ${wished ? "wished" : ""}`}
        role="dialog"
        aria-label="New Theme of the Day"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          className="eb-icon-btn eb-wta-x"
          onClick={close}
          aria-label="Dismiss"
          data-testid="weekly-alert-close"
        >
          <X size={14} />
        </button>
        {wished ? (
          <div className="eb-wta-kicker wish" data-testid="weekly-alert-wish">
            <Star size={14} fill="currentColor" /> FROM YOUR WISHLIST — IT'S ON SALE TODAY!
          </div>
        ) : (
          <div className="eb-wta-kicker">
            <Sparkles size={14} /> TODAY'S FEATURED THEME
          </div>
        )}
        <div className="eb-wta-art">
          <ThemePreview def={def} mode={mode} big={true} />
        </div>
        <div className="eb-wta-name" data-testid="weekly-alert-name">
          {f.item.name}
        </div>
        <div className="eb-muted">{STYLE_LABELS[def.style]} style · 24 hours only</div>
        <div className="eb-wta-price" data-testid="weekly-alert-price">
          <span className="eb-totw-off">-{Math.round(f.discount * 100)}%</span>
          <s>{f.base_price.toLocaleString()}</s>{" "}
          <b>
            <Coins size={15} /> {f.price.toLocaleString()}
          </b>
        </div>
        <div className="eb-wta-actions">
          <button className="eb-btn" onClick={view} data-testid="weekly-alert-view">
            CHECK IT OUT
          </button>
          <button
            className="eb-toggle"
            onClick={() => {
              close();
              previewTheme(f.item.id);
            }}
            data-testid="weekly-alert-preview"
          >
            <Eye size={14} /> PREVIEW
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}
