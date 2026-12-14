import { useCallback, useEffect, useState } from "react";
import { Clock, Coins, Gem, Gift, Sparkles, X } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { claimGift, getMyGifts } from "@/lib/api";
import { isAnyGameActive, subscribeActiveGame } from "@/lib/activeGame";
import { toast } from "@/components/ui/sonner";

export interface PendingGift {
  id: string;
  title: string;
  message: string;
  coins: number;
  diamonds: number;
  xp: number;
  from_username: string;
  created_at: string;
  expires_at: string | null;
}

function formatCountdown(expiresAt: string | null, nowMs: number): string | null {
  if (!expiresAt) return null;
  const ms = Math.max(0, Date.parse(expiresAt) - nowMs);
  const totalSec = Math.ceil(ms / 1000);
  if (totalSec <= 0) return "EXPIRING...";
  const d = Math.floor(totalSec / 86400);
  const h = Math.floor((totalSec % 86400) / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  if (d > 0) return `${d}d ${h}h`;
  if (h > 0) return `${h}h ${m}m`;
  if (m > 0) return `${m}m ${s}s`;
  return `${s}s`;
}

export default function GiftPopup() {
  const { user, setUser } = useAuth();
  const [gifts, setGifts] = useState<PendingGift[]>([]);
  const [dismissedIds, setDismissedIds] = useState<string[]>([]);
  const [gameActive, setGameActive] = useState(() => isAnyGameActive());
  const [zenActive, setZenActive] = useState(false);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [claiming, setClaiming] = useState(false);
  const [err, setErr] = useState("");

  const fetchGifts = useCallback(() => {
    if (!user) {
      setGifts([]);
      return;
    }
    getMyGifts()
      .then((res) => {
        const list = Array.isArray(res?.gifts) ? (res.gifts as PendingGift[]) : [];
        const now = Date.now();
        setGifts(list.filter((g) => !g.expires_at || Date.parse(g.expires_at) > now));
      })
      .catch(() => {});
  }, [user]);

  useEffect(() => {
    fetchGifts();
    if (!user) return;
    const poll = window.setInterval(fetchGifts, 20000);
    const onFocus = () => fetchGifts();
    window.addEventListener("focus", onFocus);
    return () => {
      window.clearInterval(poll);
      window.removeEventListener("focus", onFocus);
    };
  }, [fetchGifts, user]);

  // Listen to active game transitions so gift popups NEVER appear mid-game
  useEffect(() => {
    setGameActive(isAnyGameActive());
    return subscribeActiveGame(() => {
      setGameActive(isAnyGameActive());
    });
  }, []);

  // Also respect Focus Zen mode
  useEffect(() => {
    const syncZen = () => setZenActive(document.body.classList.contains("eb-zen"));
    syncZen();
    const obs = new MutationObserver(syncZen);
    obs.observe(document.body, { attributes: true, attributeFilter: ["class"] });
    return () => obs.disconnect();
  }, []);

  // Tick every second to prune expired gifts in real time & update countdown
  useEffect(() => {
    if (gifts.length === 0) return;
    const iv = window.setInterval(() => {
      const t = Date.now();
      setNowMs(t);
      setGifts((prev) => prev.filter((g) => !g.expires_at || Date.parse(g.expires_at) > t));
    }, 1000);
    return () => window.clearInterval(iv);
  }, [gifts.length]);

  if (!user || gameActive || zenActive) return null;

  const visibleGift = gifts.find(
    (g) => !dismissedIds.includes(g.id) && (!g.expires_at || Date.parse(g.expires_at) > nowMs)
  );
  if (!visibleGift) return null;

  const countdown = formatCountdown(visibleGift.expires_at, nowMs);

  const handleOpen = async () => {
    if (claiming) return;
    setClaiming(true);
    setErr("");
    try {
      const res = await claimGift(visibleGift.id);
      if (res?.user) setUser(res.user);
      setGifts((prev) => prev.filter((g) => g.id !== visibleGift.id));
      const parts: string[] = [];
      if (visibleGift.coins > 0) parts.push(`+${visibleGift.coins.toLocaleString()} coins`);
      if (visibleGift.diamonds > 0) parts.push(`+${visibleGift.diamonds.toLocaleString()} 💎`);
      if (visibleGift.xp > 0) parts.push(`+${visibleGift.xp.toLocaleString()} XP`);
      if (res?.level_up && res?.new_level) parts.push(`LEVEL UP! LV.${res.new_level}`);
      toast.success(`Opened "${visibleGift.title}"${parts.length ? ` — ${parts.join(" · ")}` : "!"}`);
    } catch (e: any) {
      setErr(e.message || "Gift unavailable or expired.");
      setGifts((prev) => prev.filter((g) => g.id !== visibleGift.id));
    } finally {
      setClaiming(false);
    }
  };

  return (
    <div className="eb-wta-backdrop" data-testid="gift-popup-backdrop">
      <div
        className="eb-wta"
        style={{
          borderColor: "var(--eb-lime)",
          boxShadow: "0 0 0 4px rgba(182,255,0,0.2), 0 0 60px rgba(0,229,255,0.28)",
          maxWidth: 440,
        }}
        data-testid="gift-popup"
      >
        <button
          className="eb-icon eb-wta-x"
          onClick={() => setDismissedIds((ids) => [...ids, visibleGift.id])}
          aria-label="Hide gift for now"
          title="Remind me later"
          data-testid="gift-popup-close"
        >
          <X size={15} />
        </button>

        <div className="eb-wta-kicker">
          <Gift size={16} /> GIFT FROM {visibleGift.from_username.toUpperCase()}
        </div>

        <div
          className="w-16 h-16 rounded-2xl flex items-center justify-center my-1"
          style={{
            background: "linear-gradient(135deg, rgba(182,255,0,0.2), rgba(0,229,255,0.22))",
            border: "2px solid var(--eb-lime)",
            color: "var(--eb-lime)",
          }}
        >
          <Gift size={32} />
        </div>

        <div className="eb-wta-name" data-testid="gift-popup-title">
          {visibleGift.title}
        </div>

        <p className="text-sm leading-relaxed opacity-90 px-2" data-testid="gift-popup-message">
          {visibleGift.message}
        </p>

        <div className="flex flex-wrap gap-2 justify-center my-2">
          {visibleGift.coins > 0 && (
            <span
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded text-xs font-mono font-bold border"
              style={{ borderColor: "#facc15", color: "#fde047", background: "rgba(250,204,21,0.1)" }}
            >
              <Coins size={13} /> +{visibleGift.coins.toLocaleString()} COINS
            </span>
          )}
          {visibleGift.diamonds > 0 && (
            <span
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded text-xs font-mono font-bold border"
              style={{ borderColor: "#38bdf8", color: "#7dd3fc", background: "rgba(56,189,248,0.1)" }}
            >
              <Gem size={13} /> +{visibleGift.diamonds.toLocaleString()} DIAMONDS
            </span>
          )}
          {visibleGift.xp > 0 && (
            <span
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded text-xs font-mono font-bold border"
              style={{ borderColor: "#c084fc", color: "#e9d5ff", background: "rgba(192,132,252,0.12)" }}
            >
              <Sparkles size={13} /> +{visibleGift.xp.toLocaleString()} XP
            </span>
          )}
        </div>

        {countdown && (
          <div
            className="inline-flex items-center gap-1.5 text-[11px] font-mono px-2.5 py-0.5 rounded border"
            style={{ borderColor: "var(--eb-magenta)", color: "var(--eb-magenta)" }}
            data-testid="gift-popup-expiry"
          >
            <Clock size={12} /> EXPIRES IN {countdown}
          </div>
        )}

        {err && <div className="eb-err text-xs">{err}</div>}

        <div className="eb-wta-actions mt-2">
          <button
            className="eb-btn"
            onClick={handleOpen}
            disabled={claiming}
            data-testid="gift-popup-claim"
          >
            <Gift size={14} /> {claiming ? "OPENING..." : "OPEN GIFT"}
          </button>
        </div>
      </div>
    </div>
  );
}
