import React, { useEffect, useState } from "react";
import {
  Ban,
  Box,
  Car,
  Coins,
  Crown,
  Flame,
  Gem,
  Gift,
  Megaphone,
  Package,
  Percent,
  Plus,
  RefreshCw,
  Save,
  Search,
  Shield,
  Sliders,
  Snowflake,
  Sparkles,
  Tag,
  Ticket,
  Trash2,
  Trophy,
  Users,
  Wand2,
  Wrench,
  X,
  Zap,
} from "lucide-react";
import AdminItems from "@/components/AdminItems";
import { api } from "@/lib/api";
import { AvatarIcon } from "@/lib/avatars";
import { MAX_LEVEL } from "@/lib/levels";
import { useAuth } from "@/context/AuthContext";

const ALL_GAMES = [
  "snake",
  "flappy",
  "pong",
  "clicker",
  "whack",
  "minesweeper",
  "roulette",
  "reaction",
  "bowling",
  "ttt",
  "slope",
  "golf",
  "golf3d",
  "tetris",
  "chess",
  "pool",
  "dragrace",
  "royale3d",
  "stumbl",
  "prophunt",
  "stackcut",
  "wheelie",
  "spaceinvaders",
  "memory",
];

const ABUSE_EFFECTS = [
  { id: "snowflakes", label: "SNOWFLAKES", hint: "blizzard drift" },
  { id: "confetti_rain", label: "CONFETTI STORM", hint: "party shower" },
  { id: "matrix_rain", label: "MATRIX RAIN", hint: "neon code" },
  { id: "disco_fever", label: "DISCO PARTY", hint: "hue strobe" },
  { id: "meteor_shower", label: "METEOR SHOWER", hint: "comets" },
  { id: "glitch_storm", label: "GLITCH STORM", hint: "crt shake" },
  { id: "gravity_flip", label: "ZERO-G FLOAT", hint: "floating cards" },
  { id: "fireworks", label: "FIREWORKS", hint: "sky bursts" },
  { id: "golden_hour", label: "GOLD COIN RAIN", hint: "falling coins" },
];

const CRATE_OPTIONS = [
  { id: "lucky_block", name: "Lucky Block (350c)" },
  { id: "neon_crate", name: "Neon Crate (600c)" },
  { id: "mega_crate", name: "Mega Crate (1,200c)" },
  { id: "theme_vault", name: "Theme Vault (1,500c)" },
  { id: "pit_crate", name: "Pit Crate (2,000c)" },
  { id: "champion_vault", name: "Champion Vault (4,000c)" },
  { id: "diamond_vault", name: "Diamond Vault (50 💎)" },
  { id: "random", name: "🎲 RANDOM LUCKY BLOCK" },
];

interface UserEditDraft {
  coins?: string;
  diamonds?: string;
  level?: string;
  online_wins?: string;
  online_streak?: string;
}

export default function AdminPanel({ onClose }: { onClose: () => void }) {
  const { user: me, items, refreshUser, reloadShop } = useAuth();
  const [tab, setTab] = useState<"users" | "scores" | "world" | "abuse">("abuse");
  const [users, setUsers] = useState<any[]>([]);
  const [q, setQ] = useState("");
  const [marquee, setMarquee] = useState("");
  const [msg, setMsg] = useState("");
  const [edits, setEdits] = useState<Record<string, UserEditDraft>>({});
  const [openItems, setOpenItems] = useState<string | null>(null);

  // Leaderboard management state
  const [scores, setScores] = useState<any[]>([]);
  const [scoreFilterGame, setScoreFilterGame] = useState("");
  const [newScoreGame, setNewScoreGame] = useState("snake");
  const [newScoreHandle, setNewScoreHandle] = useState("Edward");
  const [newScoreVal, setNewScoreVal] = useState("100");
  const [newScoreTime, setNewScoreTime] = useState("");

  // Global / World controls state
  const [grantTitle, setGrantTitle] = useState("Admin Gift Box");
  const [grantMessage, setGrantMessage] = useState("Thanks for playing! Enjoy this reward.");
  const [grantCoins, setGrantCoins] = useState("500");
  const [grantDiamonds, setGrantDiamonds] = useState("10");
  const [grantXp, setGrantXp] = useState("250");
  const [grantExpiryMin, setGrantExpiryMin] = useState("60");
  const [grantPopup, setGrantPopup] = useState(true);
  const [activeGifts, setActiveGifts] = useState<any[]>([]);
  const [lotteryBase, setLotteryBase] = useState("1200");
  const [lotteryBonus, setLotteryBonus] = useState("0");
  const [priceItemId, setPriceItemId] = useState("");
  const [priceValue, setPriceValue] = useState("");
  const [counts, setCounts] = useState<{ wall?: number; guestbook?: number; scores?: number; trades?: number }>({});

  // Admin Abuse state
  const [abuseState, setAbuseState] = useState<any>({ effects: [], popups: [], global_discount_pct: 0, item_discounts: {} });
  const [effectDurSec, setEffectDurSec] = useState("45");
  const [popupTitle, setPopupTitle] = useState("ADMIN ABUSE ALERT!");
  const [popupMsg, setPopupMsg] = useState("Snowflakes incoming! Check the Shop & Lucky Blocks!");
  const [popupStyle, setPopupStyle] = useState<"chaos" | "snow" | "party" | "alert" | "gold">("chaos");
  const [popupCtaTab, setPopupCtaTab] = useState("crates");
  const [salePct, setSalePct] = useState("50");
  const [saleLabel, setSaleLabel] = useState("ADMIN FLASH SALE");
  const [saleDurMin, setSaleDurMin] = useState("15");
  const [saleItemId, setSaleItemId] = useState("");
  const [freeCrateId, setFreeCrateId] = useState("lucky_block");
  const [freeCrateCount, setFreeCrateCount] = useState("2");
  const [freeCrateUserId, setFreeCrateUserId] = useState("");
  const [freeCrateAnnounce, setFreeCrateAnnounce] = useState(true);

  // Individual Player Gift state
  const [giftUserId, setGiftUserId] = useState("");
  const [indGiftCoins, setIndGiftCoins] = useState("500");
  const [indGiftDiamonds, setIndGiftDiamonds] = useState("10");
  const [indGiftXp, setIndGiftXp] = useState("250");
  const [indGiftCrate, setIndGiftCrate] = useState("lucky_block");
  const [indGiftCrateCount, setIndGiftCrateCount] = useState("1");
  const [indGiftItemId, setIndGiftItemId] = useState("");

  const flash = (m: string) => {
    setMsg(m);
    setTimeout(() => setMsg(""), 3000);
  };

  const loadScores = (gameFilter = scoreFilterGame) => {
    const qs = gameFilter ? `?game=${encodeURIComponent(gameFilter)}` : "";
    api(`/admin/scores${qs}`)
      .then(setScores)
      .catch((e: any) => flash(e.message));
  };

  const loadAbuse = () => {
    api("/abuse/state")
      .then((s) => s && setAbuseState(s))
      .catch(() => {});
  };

  const load = () => {
    api("/admin/users")
      .then(setUsers)
      .catch((e: any) => setMsg(e.message));
    api("/admin/state")
      .then((s) => {
        if (s?.marquee != null) setMarquee(s.marquee);
        if (s?.lottery) {
          setLotteryBase(String(s.lottery.base_pool ?? 1200));
          setLotteryBonus(String(s.lottery.bonus_pool ?? 0));
        }
        if (s?.counts) setCounts(s.counts);
      })
      .catch(() => {});
    api("/admin/gifts")
      .then((list) => Array.isArray(list) && setActiveGifts(list))
      .catch(() => {});
    loadAbuse();
    loadScores(scoreFilterGame);
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    loadScores(scoreFilterGame);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scoreFilterGame]);

  const syncIfSelf = (userId: string) => {
    if (userId === me?.id) refreshUser();
  };

  const saveUser = async (u: any) => {
    const e = edits[u.id] || {};
    try {
      await api(`/admin/user/${u.id}`, {
        method: "POST",
        body: {
          coins: e.coins != null ? Number(e.coins) : undefined,
          diamonds: e.diamonds != null ? Number(e.diamonds) : undefined,
          level: e.level != null ? Math.min(MAX_LEVEL, Math.max(1, Number(e.level))) : undefined,
          online_wins: e.online_wins != null ? Number(e.online_wins) : undefined,
          online_streak: e.online_streak != null ? Number(e.online_streak) : undefined,
        },
      });
      flash(`saved ${u.username}`);
      setEdits((p) => ({ ...p, [u.id]: {} }));
      syncIfSelf(u.id);
      load();
    } catch (err: any) {
      flash(err.message);
    }
  };

  const runUserAction = async (u: any, body: Record<string, unknown>, label: string) => {
    try {
      await api(`/admin/user/${u.id}`, { method: "POST", body });
      flash(`${u.username}: ${label}`);
      syncIfSelf(u.id);
      load();
    } catch (err: any) {
      flash(err.message);
    }
  };

  const toggle = async (u: any, field: "banned" | "is_admin") => {
    await runUserAction(u, { [field]: !u[field] }, `${field} ${!u[field] ? "on" : "off"}`);
  };

  const handleAddScore = async () => {
    try {
      await api("/admin/scores", {
        method: "POST",
        body: {
          game: newScoreGame,
          handle: newScoreHandle,
          score: Number(newScoreVal) || 0,
          time_seconds: newScoreTime !== "" ? Number(newScoreTime) : undefined,
        },
      });
      flash(`added ${newScoreHandle} (${newScoreVal}) to ${newScoreGame}`);
      load();
    } catch (err: any) {
      flash(err.message);
    }
  };

  const handleDeleteScore = async (scoreId: string) => {
    try {
      await api(`/admin/scores/${scoreId}`, { method: "DELETE" });
      flash("score deleted");
      load();
    } catch (err: any) {
      flash(err.message);
    }
  };

  const saveMarquee = async () => {
    try {
      await api("/admin/marquee", { method: "POST", body: { text: marquee } });
      flash("top-bar message updated");
    } catch (err: any) {
      flash(err.message);
    }
  };

  const handleGrantAll = async () => {
    try {
      const exp = Number(grantExpiryMin);
      const res = await api("/admin/grant-all", {
        method: "POST",
        body: {
          title: grantTitle,
          message: grantMessage,
          coins: Number(grantCoins) || 0,
          diamonds: Number(grantDiamonds) || 0,
          xp: Number(grantXp) || 0,
          popup: grantPopup,
          expires_in_minutes: Number.isFinite(exp) && exp > 0 ? exp : 0,
        },
      });
      flash(
        res.mode === "popup"
          ? `pop-up gift sent to all ${res.users_updated} players!`
          : `credited ${res.users_updated} users immediately!`
      );
      refreshUser();
      load();
    } catch (err: any) {
      flash(err.message);
    }
  };

  const handleDeleteGift = async (giftId: string) => {
    try {
      await api(`/admin/gifts/${giftId}`, { method: "DELETE" });
      flash("gift expired & removed");
      load();
    } catch (err: any) {
      flash(err.message);
    }
  };

  const handleLottery = async (drawNow = false) => {
    try {
      await api("/admin/lottery", {
        method: "POST",
        body: {
          base_pool: Number(lotteryBase) || 0,
          bonus_pool: Number(lotteryBonus) || 0,
          draw_now: drawNow,
        },
      });
      flash(drawNow ? "lottery drawn!" : "lottery pool updated");
      refreshUser();
      load();
    } catch (err: any) {
      flash(err.message);
    }
  };

  const handleSaveItemPrice = async () => {
    if (!priceItemId) return;
    try {
      await api("/admin/item-price", {
        method: "POST",
        body: { item_id: priceItemId, price: Number(priceValue) || 0 },
      });
      flash(`updated price for ${priceItemId}`);
      refreshUser();
    } catch (err: any) {
      flash(err.message);
    }
  };

  const handleClear = async (target: "wall" | "guestbook" | "canvas" | "scores", game?: string) => {
    try {
      await api("/admin/clear", { method: "POST", body: { target, game } });
      flash(`cleared ${game ? `${game} scores` : target}`);
      load();
    } catch (err: any) {
      flash(err.message);
    }
  };

  // Admin Abuse handlers
  const handleSpawnEffect = async (type: string) => {
    try {
      const res = await api("/admin/abuse/effect", {
        method: "POST",
        body: { type, duration_sec: Number(effectDurSec) || 45 },
      });
      if (res?.state) setAbuseState(res.state);
      flash(
        type === "clear"
          ? "cleared all screen effects!"
          : `spawned ${(res?.effect?.type || type).replace(/_/g, " ").toUpperCase()}!`
      );
    } catch (err: any) {
      flash(err.message);
    }
  };

  const handleSendAbusePopup = async () => {
    try {
      const res = await api("/admin/abuse/popup", {
        method: "POST",
        body: {
          title: popupTitle,
          message: popupMsg,
          style: popupStyle,
          cta_tab: popupCtaTab || undefined,
          cta_label:
            popupCtaTab === "shop"
              ? "OPEN SHOP"
              : popupCtaTab === "crates"
              ? "OPEN LUCKY BLOCKS"
              : popupCtaTab === "versus"
              ? "PLAY STUMBL RUSH"
              : undefined,
          duration_sec: 120,
        },
      });
      if (res?.state) setAbuseState(res.state);
      flash("live popup broadcast to everyone!");
    } catch (err: any) {
      flash(err.message);
    }
  };

  const handleRemoveAbusePopup = async (id: string) => {
    try {
      const res = await api(`/admin/abuse/popup/${id}`, { method: "DELETE" });
      if (res?.state) setAbuseState(res.state);
      flash("popup removed");
    } catch (err: any) {
      flash(err.message);
    }
  };

  const handleAbuseDiscount = async (mode: "global" | "item" | "random_items" | "clear") => {
    try {
      const res = await api("/admin/abuse/discount", {
        method: "POST",
        body: {
          mode,
          pct: Number(salePct) || 50,
          label: saleLabel,
          duration_min: Number(saleDurMin) || 15,
          item_id: saleItemId,
          count: 5,
        },
      });
      if (res?.state) setAbuseState(res.state);
      await reloadShop();
      flash(
        mode === "clear"
          ? "all shop discounts cleared!"
          : mode === "global"
          ? `${salePct}% OFF entire shop active!`
          : mode === "random_items"
          ? `discounted 5 random items by ${salePct}%!`
          : `discounted item by ${salePct}%!`
      );
    } catch (err: any) {
      flash(err.message);
    }
  };

  const handleGiveFreeLuckyBlocks = async () => {
    try {
      const res = await api("/admin/abuse/lucky-blocks", {
        method: "POST",
        body: {
          crate_id: freeCrateId,
          count: Number(freeCrateCount) || 1,
          user_id: freeCrateUserId || undefined,
          announce: freeCrateAnnounce,
        },
      });
      if (res?.state) setAbuseState(res.state);
      await refreshUser();
      flash(`gave ${res.count}x FREE ${res.crate_name} to ${res.users_updated} player(s)!`);
    } catch (err: any) {
      flash(err.message);
    }
  };

  const handleChaosCombo = async () => {
    try {
      const res = await api("/admin/abuse/chaos", { method: "POST" });
      if (res?.state) setAbuseState(res.state);
      await Promise.all([reloadShop(), refreshUser()]);
      flash("ADMIN ABUSE HOUR UNLEASHED!");
    } catch (err: any) {
      flash(err.message);
    }
  };

  const handleGiftIndividual = async () => {
    const target = users.find((u) => u.id === giftUserId);
    if (!target) {
      flash("Pick a player to gift first.");
      return;
    }
    try {
      const addCoins = Math.max(0, Number(indGiftCoins) || 0);
      const addDia = Math.max(0, Number(indGiftDiamonds) || 0);
      const addXp = Math.max(0, Number(indGiftXp) || 0);
      const body: Record<string, unknown> = {};
      if (addCoins > 0) body.coins = (target.coins || 0) + addCoins;
      if (addDia > 0) body.diamonds = (target.diamonds || 0) + addDia;
      if (addXp > 0) body.xp = (target.xp || 0) + addXp;
      if (indGiftItemId) body.give_item = indGiftItemId;

      if (Object.keys(body).length > 0) {
        await api(`/admin/user/${target.id}`, { method: "POST", body });
      }
      const crateQty = Math.max(0, Number(indGiftCrateCount) || 0);
      if (indGiftCrate && crateQty > 0) {
        await api("/admin/abuse/lucky-blocks", {
          method: "POST",
          body: {
            crate_id: indGiftCrate,
            count: crateQty,
            user_id: target.id,
            announce: false,
          },
        });
      }
      syncIfSelf(target.id);
      setIndGiftItemId("");
      flash(`Sent gift bundle to ${target.username}!`);
      load();
    } catch (err: any) {
      flash(err.message);
    }
  };

  const shown = users.filter((u) =>
    u.username.toLowerCase().includes(q.toLowerCase())
  );
  const pricedItems = items.filter((i: any) => !i.crate_only);

  return (
    <div className="eb-modal-back" onClick={onClose} data-testid="admin-modal">
      <div
        className="eb-modal eb-admin"
        style={{ backgroundColor: "var(--eb-surface, #121216)" }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="eb-header">
          <div className="eb-title">
            <Shield size={16} /> ADMIN CONTROL CENTER — {me?.username}
          </div>
          <button className="eb-icon" onClick={onClose} data-testid="admin-close">
            <X size={16} />
          </button>
        </div>

        <div className="eb-modal-body eb-admin-body">
          <div className="flex flex-wrap gap-2 mb-3">
            <button
              className={`eb-toggle ${tab === "abuse" ? "on" : ""}`}
              style={tab === "abuse" ? { borderColor: "#ff2fb9", color: "#000", background: "#ff2fb9" } : { borderColor: "#ff2fb9", color: "#ff2fb9" }}
              onClick={() => setTab("abuse")}
              data-testid="admin-tab-abuse"
            >
              <Zap size={13} /> ADMIN ABUSE
            </button>
            <button
              className={`eb-toggle ${tab === "users" ? "on" : ""}`}
              onClick={() => setTab("users")}
              data-testid="admin-tab-users"
            >
              <Users size={13} /> PLAYERS ({users.length})
            </button>
            <button
              className={`eb-toggle ${tab === "scores" ? "on" : ""}`}
              onClick={() => setTab("scores")}
              data-testid="admin-tab-scores"
            >
              <Trophy size={13} /> LEADERBOARDS ({counts.scores ?? scores.length})
            </button>
            <button
              className={`eb-toggle ${tab === "world" ? "on" : ""}`}
              onClick={() => setTab("world")}
              data-testid="admin-tab-world"
            >
              <Sliders size={13} /> GAME & WORLD CONTROLS
            </button>
          </div>

          {msg && (
            <div className="eb-ok mb-2" data-testid="admin-msg">
              {msg}
            </div>
          )}

          {tab === "abuse" ? (
            <div className="space-y-4" data-testid="admin-abuse-panel">
              {/* Chaos Combo Banner */}
              <div
                className="border-2 p-3 flex flex-wrap items-center justify-between gap-3"
                style={{
                  borderColor: "#ff2fb9",
                  background: "linear-gradient(135deg, rgba(255,47,185,0.22), rgba(0,229,255,0.14)), #121216",
                }}
              >
                <div>
                  <div className="text-xs font-bold text-white flex items-center gap-1.5">
                    <Flame size={14} style={{ color: "#ff2fb9" }} /> ONE-CLICK ADMIN ABUSE HOUR
                  </div>
                  <div className="text-[11px] font-mono text-slate-300">
                    Spawns Snowflakes + Confetti + 50% Shop Flash Sale + 2 Free Lucky Blocks + Live Popup!
                  </div>
                </div>
                <button
                  className="eb-btn eb-btn-sm"
                  onClick={handleChaosCombo}
                  data-testid="admin-abuse-chaos-btn"
                >
                  <Zap size={13} /> UNLEASH CHAOS
                </button>
              </div>

              {/* Spawn Effects (Snowflakes + Random Effects) */}
              <div
                className="border border-[var(--eb-line)] p-3 space-y-2.5"
                style={{ backgroundColor: "var(--eb-surface-2, #0b0c10)" }}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-xs font-bold flex items-center gap-1.5" style={{ color: "var(--eb-cyan)" }}>
                    <Snowflake size={14} /> SPAWN LIVE SCREEN EFFECTS &amp; SNOWFLAKES
                  </div>
                  <div className="flex items-center gap-2 text-[11px] font-mono">
                    <span>DURATION</span>
                    <select
                      className="eb-field eb-field-sm"
                      value={effectDurSec}
                      onChange={(e) => setEffectDurSec(e.target.value)}
                      data-testid="abuse-effect-duration"
                    >
                      <option value="15">15s</option>
                      <option value="45">45s</option>
                      <option value="90">90s</option>
                      <option value="300">5 min</option>
                      <option value="0">Until cleared</option>
                    </select>
                    <button
                      className="eb-btn eb-btn-sm"
                      onClick={() => handleSpawnEffect("random")}
                      data-testid="abuse-effect-random"
                    >
                      <Wand2 size={12} /> SPAWN RANDOM EFFECT
                    </button>
                    <button
                      className="eb-mini-btn on-red"
                      onClick={() => handleSpawnEffect("clear")}
                      title="Clear all effects"
                      data-testid="abuse-effect-clear"
                    >
                      <Trash2 size={12} />
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                  {ABUSE_EFFECTS.map((ef) => {
                    const active = (abuseState.effects || []).some((x: any) => x.type === ef.id);
                    return (
                      <button
                        key={ef.id}
                        className={`p-2 border text-left font-mono transition-colors cursor-pointer ${
                          active
                            ? "border-[var(--eb-lime)] text-white"
                            : "border-[var(--eb-line)] text-slate-300 hover:border-[var(--eb-cyan)]"
                        }`}
                        style={{
                          backgroundColor: active ? "#18240c" : "#11131a",
                        }}
                        onClick={() => handleSpawnEffect(ef.id)}
                        data-testid={`abuse-effect-${ef.id}`}
                      >
                        <div className="text-[11px] font-bold flex items-center justify-between">
                          <span>{ef.label}</span>
                          {active && <span className="text-[9px] text-[var(--eb-lime)]">LIVE</span>}
                        </div>
                        <div className="text-[10px] opacity-65">{ef.hint}</div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Create Live Popups */}
              <div
                className="border border-[var(--eb-line)] p-3 space-y-2.5"
                style={{ backgroundColor: "var(--eb-surface-2, #0b0c10)" }}
              >
                <div className="text-xs font-bold flex items-center gap-1.5" style={{ color: "#facc15" }}>
                  <Megaphone size={13} /> CREATE LIVE POPUP FOR EVERYONE
                </div>
                <div className="grid sm:grid-cols-3 gap-2 text-xs font-mono">
                  <input
                    className="eb-field eb-field-sm"
                    placeholder="Popup Title"
                    maxLength={80}
                    value={popupTitle}
                    onChange={(e) => setPopupTitle(e.target.value)}
                    data-testid="abuse-popup-title"
                  />
                  <select
                    className="eb-field eb-field-sm"
                    value={popupStyle}
                    onChange={(e) => setPopupStyle(e.target.value as any)}
                    data-testid="abuse-popup-style"
                  >
                    <option value="chaos">Style: Chaos Neon</option>
                    <option value="snow">Style: Frost Blizzard</option>
                    <option value="party">Style: Lime Party</option>
                    <option value="gold">Style: Golden Drop</option>
                    <option value="alert">Style: Red Alert</option>
                  </select>
                  <select
                    className="eb-field eb-field-sm"
                    value={popupCtaTab}
                    onChange={(e) => setPopupCtaTab(e.target.value)}
                  >
                    <option value="">No Button</option>
                    <option value="crates">Button → Lucky Blocks</option>
                    <option value="shop">Button → Item Shop</option>
                    <option value="versus">Button → Stumbl Rush / Versus</option>
                  </select>
                </div>
                <div className="flex flex-wrap gap-2 items-center">
                  <input
                    className="eb-field eb-field-sm flex-1"
                    placeholder="Message shown on everyone's screen..."
                    maxLength={360}
                    value={popupMsg}
                    onChange={(e) => setPopupMsg(e.target.value)}
                    data-testid="abuse-popup-message"
                  />
                  <button
                    className="eb-btn eb-btn-sm"
                    onClick={handleSendAbusePopup}
                    data-testid="abuse-popup-send"
                  >
                    <Megaphone size={12} /> BROADCAST POPUP
                  </button>
                </div>
                {(abuseState.popups || []).length > 0 && (
                  <div className="space-y-1 pt-2 border-t border-[var(--eb-line)]">
                    <div className="flex items-center justify-between text-[10px] font-mono opacity-75">
                      <span>ACTIVE POPUPS ({abuseState.popups.length})</span>
                      <button
                        className="text-red-400 hover:underline cursor-pointer"
                        onClick={() => handleRemoveAbusePopup("all")}
                      >
                        CLEAR ALL
                      </button>
                    </div>
                    {abuseState.popups.map((p: any) => (
                      <div
                        key={p.id}
                        className="flex items-center justify-between gap-2 text-[11px] font-mono px-2 py-1 border border-[var(--eb-line)] bg-[var(--eb-black)]"
                      >
                        <span className="truncate">
                          <b className="text-white">{p.title}</b> — {p.message}
                        </span>
                        <button
                          className="eb-mini-btn on-red shrink-0"
                          onClick={() => handleRemoveAbusePopup(p.id)}
                        >
                          <Trash2 size={11} />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Shop Item Discounts */}
              <div
                className="border border-[var(--eb-line)] p-3 space-y-2.5"
                style={{ backgroundColor: "var(--eb-surface-2, #0b0c10)" }}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-xs font-bold flex items-center gap-1.5" style={{ color: "var(--eb-magenta)" }}>
                    <Percent size={13} /> DISCOUNT ITEM SHOP ITEMS
                  </div>
                  {(abuseState.global_discount_pct > 0 ||
                    Object.keys(abuseState.item_discounts || {}).length > 0) && (
                    <button
                      className="eb-mini-btn on-red text-[10px]"
                      onClick={() => handleAbuseDiscount("clear")}
                      data-testid="abuse-discount-clear"
                    >
                      END ALL SALES
                    </button>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2 text-xs font-mono">
                  <label className="flex items-center gap-1">
                    OFF %
                    <select
                      className="eb-field eb-field-sm"
                      value={salePct}
                      onChange={(e) => setSalePct(e.target.value)}
                      data-testid="abuse-discount-pct"
                    >
                      <option value="25">25% OFF</option>
                      <option value="50">50% OFF</option>
                      <option value="75">75% OFF</option>
                      <option value="90">90% OFF</option>
                      <option value="100">100% FREE!</option>
                    </select>
                  </label>
                  <input
                    className="eb-field eb-field-sm"
                    style={{ width: 150 }}
                    placeholder="Sale Label"
                    maxLength={32}
                    value={saleLabel}
                    onChange={(e) => setSaleLabel(e.target.value)}
                  />
                  <label className="flex items-center gap-1">
                    MIN
                    <input
                      className="eb-mini-field"
                      style={{ width: 52 }}
                      type="number"
                      min={1}
                      value={saleDurMin}
                      onChange={(e) => setSaleDurMin(e.target.value)}
                    />
                  </label>
                  <button
                    className="eb-btn eb-btn-sm"
                    onClick={() => handleAbuseDiscount("global")}
                    data-testid="abuse-discount-global"
                  >
                    <Percent size={12} /> DISCOUNT ENTIRE SHOP
                  </button>
                  <button
                    className="eb-btn eb-btn-sm"
                    onClick={() => handleAbuseDiscount("random_items")}
                    data-testid="abuse-discount-random"
                  >
                    <Sparkles size={12} /> 5 RANDOM ITEMS
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-2 text-xs font-mono">
                  <select
                    className="eb-field eb-field-sm flex-1"
                    value={saleItemId}
                    onChange={(e) => setSaleItemId(e.target.value)}
                    data-testid="abuse-discount-item-select"
                  >
                    <option value="">— pick specific shop item to discount —</option>
                    {pricedItems
                      .filter((i: any) => (i.price ?? 0) > 0 || (i.original_price ?? 0) > 0)
                      .map((i: any) => (
                        <option key={i.id} value={i.id}>
                          {i.name} ({i.slot}) — {i.original_price ?? i.price}c
                        </option>
                      ))}
                  </select>
                  <button
                    className="eb-btn eb-btn-sm"
                    disabled={!saleItemId}
                    onClick={() => handleAbuseDiscount("item")}
                    data-testid="abuse-discount-item-btn"
                  >
                    <Tag size={12} /> DISCOUNT ITEM
                  </button>
                </div>
              </div>

              {/* Free Lucky Blocks Dropper */}
              <div
                className="border border-[var(--eb-line)] p-3 space-y-2.5"
                style={{ backgroundColor: "var(--eb-surface-2, #0b0c10)" }}
              >
                <div className="text-xs font-bold flex items-center gap-1.5" style={{ color: "var(--eb-lime)" }}>
                  <Box size={13} /> GIVE FREE LUCKY BLOCKS
                </div>
                <div className="flex flex-wrap items-center gap-2 text-xs font-mono">
                  <select
                    className="eb-field eb-field-sm"
                    value={freeCrateId}
                    onChange={(e) => setFreeCrateId(e.target.value)}
                    data-testid="abuse-crate-select"
                  >
                    {CRATE_OPTIONS.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                  <label className="flex items-center gap-1">
                    QTY
                    <input
                      className="eb-mini-field"
                      style={{ width: 52 }}
                      type="number"
                      min={1}
                      max={25}
                      value={freeCrateCount}
                      onChange={(e) => setFreeCrateCount(e.target.value)}
                      data-testid="abuse-crate-qty"
                    />
                  </label>
                  <select
                    className="eb-field eb-field-sm"
                    value={freeCrateUserId}
                    onChange={(e) => setFreeCrateUserId(e.target.value)}
                    data-testid="abuse-crate-target"
                  >
                    <option value="">ALL PLAYERS ({users.length})</option>
                    {users.map((u) => (
                      <option key={u.id} value={u.id}>
                        Only: {u.username}
                      </option>
                    ))}
                  </select>
                  <label className="inline-flex items-center gap-1.5 cursor-pointer px-2 py-1 border border-[var(--eb-line)]">
                    <input
                      type="checkbox"
                      checked={freeCrateAnnounce}
                      onChange={(e) => setFreeCrateAnnounce(e.target.checked)}
                    />
                    <span>POPUP ALERT</span>
                  </label>
                  <button
                    className="eb-btn eb-btn-sm"
                    onClick={handleGiveFreeLuckyBlocks}
                    data-testid="abuse-crate-give"
                  >
                    <Gift size={12} /> GIVE FREE LUCKY BLOCKS
                  </button>
                </div>
              </div>
            </div>
          ) : tab === "users" ? (
            <>
              <div className="border border-[var(--eb-lime)]/60 bg-[var(--eb-surface-2,#0b0c10)] p-3 mb-3 space-y-2.5" data-testid="admin-individual-gift">
                <div className="text-xs font-bold flex items-center gap-1.5 text-[var(--eb-lime)]">
                  <Gift size={13} /> GIFT INDIVIDUAL PLAYER
                </div>
                <div className="grid sm:grid-cols-2 gap-2 text-xs font-mono">
                  <select
                    className="eb-field eb-field-sm"
                    value={giftUserId}
                    onChange={(e) => setGiftUserId(e.target.value)}
                    data-testid="admin-gift-user-select"
                  >
                    <option value="">— choose player to gift —</option>
                    {users.map((u) => (
                      <option key={u.id} value={u.id}>
                        {u.username} (LV {u.level || 1} · {u.coins}c · {u.diamonds ?? 0}💎)
                      </option>
                    ))}
                  </select>
                  <select
                    className="eb-field eb-field-sm"
                    value={indGiftItemId}
                    onChange={(e) => setIndGiftItemId(e.target.value)}
                    data-testid="admin-gift-item-select"
                  >
                    <option value="">— optional shop/crate item gift —</option>
                    {items.map((i: any) => (
                      <option key={i.id} value={i.id}>
                        {i.name} ({i.slot})
                      </option>
                    ))}
                  </select>
                </div>
                <div className="flex flex-wrap items-center gap-2 text-xs font-mono">
                  <label className="flex items-center gap-1">
                    +COINS
                    <input
                      className="eb-mini-field"
                      style={{ width: 64 }}
                      type="number"
                      min={0}
                      value={indGiftCoins}
                      onChange={(e) => setIndGiftCoins(e.target.value)}
                    />
                  </label>
                  <label className="flex items-center gap-1">
                    +💎
                    <input
                      className="eb-mini-field"
                      style={{ width: 52 }}
                      type="number"
                      min={0}
                      value={indGiftDiamonds}
                      onChange={(e) => setIndGiftDiamonds(e.target.value)}
                    />
                  </label>
                  <label className="flex items-center gap-1">
                    +XP
                    <input
                      className="eb-mini-field"
                      style={{ width: 58 }}
                      type="number"
                      min={0}
                      value={indGiftXp}
                      onChange={(e) => setIndGiftXp(e.target.value)}
                    />
                  </label>
                  <select
                    className="eb-field eb-field-sm"
                    value={indGiftCrate}
                    onChange={(e) => setIndGiftCrate(e.target.value)}
                  >
                    <option value="">No Lucky Block</option>
                    {CRATE_OPTIONS.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                  <input
                    className="eb-mini-field"
                    style={{ width: 42 }}
                    type="number"
                    min={0}
                    max={25}
                    title="Block qty"
                    value={indGiftCrateCount}
                    onChange={(e) => setIndGiftCrateCount(e.target.value)}
                  />
                  <button
                    type="button"
                    className="eb-btn eb-btn-sm"
                    disabled={!giftUserId}
                    onClick={handleGiftIndividual}
                    data-testid="admin-gift-individual-btn"
                  >
                    <Gift size={12} /> SEND PLAYER GIFT
                  </button>
                </div>
              </div>

              <div className="eb-admin-search">
                <Search size={14} />
                <input
                  className="eb-field eb-field-sm"
                  placeholder="search users..."
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                  data-testid="admin-search"
                />
              </div>

              <div className="eb-admin-users" data-testid="admin-users">
                {shown.map((u) => (
                  <div
                    key={u.id}
                    className={`eb-admin-user ${u.banned ? "banned" : ""}`}
                    data-testid="admin-user-row"
                  >
                    <span className="eb-admin-av">
                      <AvatarIcon name={u.avatar} size={18} />
                    </span>
                    <span className="eb-admin-name">
                      {u.username}
                      {u.is_admin && <Crown size={11} />}
                    </span>
                    <span className="eb-admin-coins flex-wrap gap-1">
                      <Coins size={12} aria-label="Coins" />
                      <input
                        key={`${u.id}-coins-${u.coins}`}
                        className="eb-mini-field"
                        type="number"
                        title="Coins"
                        defaultValue={u.coins}
                        data-testid={`admin-coins-${u.username}`}
                        onChange={(e) =>
                          setEdits((p) => ({
                            ...p,
                            [u.id]: { ...(p[u.id] || {}), coins: e.target.value },
                          }))
                        }
                      />
                      <Gem size={12} className="text-cyan-400 ml-1" aria-label="Diamonds" />
                      <input
                        key={`${u.id}-dia-${u.diamonds ?? 0}`}
                        className="eb-mini-field"
                        style={{ width: 62 }}
                        type="number"
                        min={0}
                        title="Diamonds"
                        defaultValue={u.diamonds ?? 0}
                        data-testid={`admin-diamonds-${u.username}`}
                        onChange={(e) =>
                          setEdits((p) => ({
                            ...p,
                            [u.id]: { ...(p[u.id] || {}), diamonds: e.target.value },
                          }))
                        }
                      />
                      <span style={{ fontSize: 10, color: "var(--eb-cyan)", marginLeft: 4 }}>LV</span>
                      <input
                        key={`${u.id}-lv-${u.level || 1}`}
                        className="eb-mini-field"
                        style={{ width: 52 }}
                        type="number"
                        min={1}
                        max={MAX_LEVEL}
                        title={`Level (1-${MAX_LEVEL})`}
                        defaultValue={u.level || 1}
                        data-testid={`admin-level-${u.username}`}
                        onChange={(e) =>
                          setEdits((p) => ({
                            ...p,
                            [u.id]: { ...(p[u.id] || {}), level: e.target.value },
                          }))
                        }
                      />
                      <span style={{ fontSize: 10, color: "var(--eb-dim)", marginLeft: 4 }}>W</span>
                      <input
                        key={`${u.id}-wins-${u.online_wins || 0}`}
                        className="eb-mini-field"
                        style={{ width: 46 }}
                        type="number"
                        min={0}
                        title="Online Wins"
                        defaultValue={u.online_wins || 0}
                        onChange={(e) =>
                          setEdits((p) => ({
                            ...p,
                            [u.id]: { ...(p[u.id] || {}), online_wins: e.target.value },
                          }))
                        }
                      />
                    </span>
                    <button
                      className="eb-mini-btn"
                      onClick={() => saveUser(u)}
                      title="save coins, diamonds, level & wins"
                      data-testid={`admin-save-${u.username}`}
                    >
                      <Save size={12} />
                    </button>
                    <button
                      className={`eb-mini-btn ${u.banned ? "on-red" : ""}`}
                      onClick={() => toggle(u, "banned")}
                      title="ban/unban"
                    >
                      <Ban size={12} />
                    </button>
                    <button
                      className={`eb-mini-btn ${u.is_admin ? "on" : ""}`}
                      onClick={() => toggle(u, "is_admin")}
                      title="toggle admin"
                    >
                      <Crown size={12} />
                    </button>
                    <button
                      className={`eb-mini-btn ${openItems === u.id ? "on" : ""}`}
                      onClick={() => setOpenItems(openItems === u.id ? null : u.id)}
                      title="items, cars, avatars & unlocks"
                      data-testid={`admin-items-toggle-${u.username}`}
                    >
                      <Package size={12} />
                    </button>
                    {openItems === u.id && (
                      <div className="w-full basis-full mt-2 space-y-2">
                        <div className="flex flex-wrap gap-1.5">
                          <button
                            className="eb-btn eb-btn-sm"
                            onClick={() => runUserAction(u, { unlock_all_items: true }, "unlocked all items")}
                          >
                            <Sparkles size={11} /> UNLOCK ALL ITEMS
                          </button>
                          <button
                            className="eb-btn eb-btn-sm"
                            onClick={() => runUserAction(u, { unlock_all_avatars: true }, "unlocked all avatars")}
                          >
                            <Crown size={11} /> UNLOCK ALL ICONS
                          </button>
                          <button
                            className="eb-btn eb-btn-sm"
                            onClick={() =>
                              runUserAction(u, { unlock_all_cars: true, max_garage: true }, "all cars & max garage")
                            }
                          >
                            <Car size={11} /> ALL CARS & MAX GARAGE
                          </button>
                          <button
                            className="eb-btn eb-btn-sm"
                            onClick={() => runUserAction(u, { reset_daily: true }, "reset daily cooldown")}
                          >
                            <RefreshCw size={11} /> RESET DAILY
                          </button>
                        </div>
                        <AdminItems u={u} onDone={load} flash={flash} />
                      </div>
                    )}
                  </div>
                ))}
                {shown.length === 0 && <div className="eb-muted">no users match.</div>}
              </div>
            </>
          ) : tab === "scores" ? (
            <div className="space-y-4" data-testid="admin-scores-panel">
              <div className="border border-[var(--eb-line)] p-3 bg-[var(--eb-surface-2)] space-y-2">
                <div className="text-xs font-bold flex items-center gap-1.5" style={{ color: "var(--eb-lime)" }}>
                  <Plus size={13} /> ADD LEADERBOARD SCORE
                </div>
                <div className="flex flex-wrap items-center gap-2 text-xs font-mono">
                  <select
                    className="eb-field eb-field-sm"
                    value={newScoreGame}
                    onChange={(e) => setNewScoreGame(e.target.value)}
                    data-testid="admin-score-game"
                  >
                    {ALL_GAMES.map((g) => (
                      <option key={g} value={g}>{g.toUpperCase()}</option>
                    ))}
                  </select>
                  <input
                    className="eb-field eb-field-sm"
                    style={{ width: 120 }}
                    placeholder="handle"
                    maxLength={20}
                    value={newScoreHandle}
                    onChange={(e) => setNewScoreHandle(e.target.value)}
                    data-testid="admin-score-handle"
                  />
                  <input
                    className="eb-mini-field"
                    style={{ width: 82 }}
                    type="number"
                    min={0}
                    placeholder="score"
                    value={newScoreVal}
                    onChange={(e) => setNewScoreVal(e.target.value)}
                    data-testid="admin-score-value"
                  />
                  <input
                    className="eb-mini-field"
                    style={{ width: 70 }}
                    type="number"
                    min={0}
                    placeholder="sec (opt)"
                    value={newScoreTime}
                    onChange={(e) => setNewScoreTime(e.target.value)}
                  />
                  <button
                    className="eb-btn eb-btn-sm"
                    onClick={handleAddScore}
                    data-testid="admin-score-add"
                  >
                    <Plus size={12} /> ADD SCORE
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs font-mono">
                  <span>FILTER GAME:</span>
                  <select
                    className="eb-field eb-field-sm"
                    value={scoreFilterGame}
                    onChange={(e) => setScoreFilterGame(e.target.value)}
                    data-testid="admin-score-filter"
                  >
                    <option value="">ALL GAMES</option>
                    {ALL_GAMES.map((g) => (
                      <option key={g} value={g}>{g.toUpperCase()}</option>
                    ))}
                  </select>
                </div>
                {scoreFilterGame && (
                  <button
                    className="eb-btn eb-btn-sm"
                    onClick={() => handleClear("scores", scoreFilterGame)}
                  >
                    <Trash2 size={12} /> CLEAR {scoreFilterGame.toUpperCase()}
                  </button>
                )}
              </div>

              <div className="space-y-1.5 max-h-72 overflow-y-auto pr-1" data-testid="admin-scores-list">
                {scores.length === 0 ? (
                  <div className="eb-muted text-xs py-2">no leaderboard scores yet.</div>
                ) : (
                  scores.map((s) => (
                    <div
                      key={s.id}
                      className="flex items-center justify-between gap-2 px-2.5 py-1.5 border border-[var(--eb-line)] bg-[var(--eb-black)] text-xs font-mono"
                      data-testid="admin-score-row"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="px-1.5 py-0.5 text-[10px] border border-[var(--eb-cyan)] text-[var(--eb-cyan)] uppercase">
                          {s.game}
                        </span>
                        <b className="truncate text-white">{s.handle}</b>
                        <span style={{ color: "var(--eb-lime)" }}>{Number(s.score).toLocaleString()}</span>
                        {s.time_seconds != null && (
                          <span style={{ color: "var(--eb-dim)" }}>{s.time_seconds}s</span>
                        )}
                      </div>
                      <button
                        className="eb-mini-btn on-red shrink-0"
                        onClick={() => handleDeleteScore(s.id)}
                        title="delete score"
                        data-testid={`admin-score-del-${s.id}`}
                      >
                        <Trash2 size={12} />
                      </button>
                    </div>
                  ))
                )}
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="eb-admin-marquee">
                <label>
                  <Megaphone size={13} /> TOP-BAR MARQUEE MESSAGE
                </label>
                <div className="eb-wall-form">
                  <input
                    className="eb-field"
                    value={marquee}
                    maxLength={280}
                    onChange={(e) => setMarquee(e.target.value)}
                    data-testid="admin-marquee-input"
                  />
                  <button
                    className="eb-btn"
                    onClick={saveMarquee}
                    data-testid="admin-marquee-save"
                  >
                    <Save size={13} /> SET
                  </button>
                </div>
              </div>

              <div className="border border-[var(--eb-line)] p-3 bg-[var(--eb-surface-2)] space-y-2.5">
                <div className="text-xs font-bold flex items-center gap-1.5" style={{ color: "var(--eb-lime)" }}>
                  <Gift size={13} /> GLOBAL GIFT TO ALL PLAYERS
                </div>
                <div className="grid sm:grid-cols-2 gap-2 text-xs font-mono">
                  <input
                    className="eb-field eb-field-sm"
                    placeholder="Gift Title"
                    maxLength={80}
                    value={grantTitle}
                    onChange={(e) => setGrantTitle(e.target.value)}
                    data-testid="admin-gift-title"
                  />
                  <div className="flex items-center gap-2">
                    <span>EXPIRES</span>
                    <select
                      className="eb-field eb-field-sm flex-1"
                      value={["0", "5", "15", "60", "360", "1440", "4320"].includes(grantExpiryMin) ? grantExpiryMin : "custom"}
                      onChange={(e) => {
                        if (e.target.value !== "custom") setGrantExpiryMin(e.target.value);
                      }}
                      data-testid="admin-gift-expiry-preset"
                    >
                      <option value="0">Never expires</option>
                      <option value="5">5 minutes</option>
                      <option value="15">15 minutes</option>
                      <option value="60">1 hour</option>
                      <option value="360">6 hours</option>
                      <option value="1440">24 hours</option>
                      <option value="4320">3 days</option>
                      <option value="custom">Custom min</option>
                    </select>
                    <input
                      className="eb-mini-field"
                      style={{ width: 58 }}
                      type="number"
                      min={0}
                      title="Custom minutes (0 = no expiry)"
                      value={grantExpiryMin}
                      onChange={(e) => setGrantExpiryMin(e.target.value)}
                      data-testid="admin-gift-expiry-min"
                    />
                  </div>
                </div>
                <textarea
                  className="eb-field w-full text-xs"
                  rows={2}
                  maxLength={320}
                  placeholder="Custom pop-up message shown to players..."
                  value={grantMessage}
                  onChange={(e) => setGrantMessage(e.target.value)}
                  data-testid="admin-gift-message"
                />
                <div className="flex flex-wrap items-center gap-2 text-xs font-mono">
                  <label className="flex items-center gap-1">
                    COINS
                    <input
                      className="eb-mini-field"
                      type="number"
                      value={grantCoins}
                      onChange={(e) => setGrantCoins(e.target.value)}
                    />
                  </label>
                  <label className="flex items-center gap-1">
                    DIAMONDS
                    <input
                      className="eb-mini-field"
                      type="number"
                      value={grantDiamonds}
                      onChange={(e) => setGrantDiamonds(e.target.value)}
                    />
                  </label>
                  <label className="flex items-center gap-1">
                    XP
                    <input
                      className="eb-mini-field"
                      type="number"
                      value={grantXp}
                      onChange={(e) => setGrantXp(e.target.value)}
                    />
                  </label>
                  <label className="inline-flex items-center gap-1.5 cursor-pointer px-2 py-1 border border-[var(--eb-line)]">
                    <input
                      type="checkbox"
                      checked={grantPopup}
                      onChange={(e) => setGrantPopup(e.target.checked)}
                    />
                    <span>POP-UP MODAL</span>
                  </label>
                  <button className="eb-btn eb-btn-sm" onClick={handleGrantAll} data-testid="admin-gift-send">
                    <Gift size={12} /> SEND GIFT TO ALL
                  </button>
                </div>

                {activeGifts.length > 0 && (
                  <div className="space-y-1 pt-2 border-t border-[var(--eb-line)]">
                    <div className="text-[10px] font-mono opacity-75">ACTIVE GIFTS ({activeGifts.length})</div>
                    {activeGifts.map((g) => (
                      <div
                        key={g.id}
                        className="flex items-center justify-between gap-2 text-[11px] font-mono px-2 py-1 border border-[var(--eb-line)] bg-[var(--eb-black)]"
                      >
                        <div className="truncate">
                          <b className="text-white">{g.title}</b> · {g.coins}c / {g.diamonds}💎 / {g.xp}XP ·{" "}
                          <span style={{ color: "var(--eb-cyan)" }}>{g.claimed_count ?? 0} opened</span> ·{" "}
                          <span className="opacity-70">
                            {g.expires_at ? `ends ${new Date(g.expires_at).toLocaleTimeString()}` : "no expiry"}
                          </span>
                        </div>
                        <button
                          className="eb-mini-btn on-red shrink-0"
                          onClick={() => handleDeleteGift(g.id)}
                          title="Expire & remove gift"
                        >
                          <Trash2 size={11} />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="border border-[var(--eb-line)] p-3 bg-[var(--eb-surface-2)] space-y-2">
                <div className="text-xs font-bold flex items-center gap-1.5" style={{ color: "var(--eb-cyan)" }}>
                  <Tag size={13} /> SHOP ITEM PRICE OVERRIDE
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <select
                    className="eb-field eb-field-sm"
                    value={priceItemId}
                    onChange={(e) => {
                      const id = e.target.value;
                      setPriceItemId(id);
                      const found = pricedItems.find((i: any) => i.id === id);
                      if (found) setPriceValue(String(found.price ?? 0));
                    }}
                  >
                    <option value="">— pick shop item —</option>
                    {pricedItems.map((i: any) => (
                      <option key={i.id} value={i.id}>
                        {i.name} ({i.slot}) — {i.price ?? 0}c
                      </option>
                    ))}
                  </select>
                  <input
                    className="eb-mini-field"
                    style={{ width: 80 }}
                    type="number"
                    min={0}
                    placeholder="price"
                    value={priceValue}
                    onChange={(e) => setPriceValue(e.target.value)}
                  />
                  <button className="eb-btn eb-btn-sm" disabled={!priceItemId} onClick={handleSaveItemPrice}>
                    <Save size={12} /> SET PRICE
                  </button>
                </div>
              </div>

              <div className="border border-[var(--eb-line)] p-3 bg-[var(--eb-surface-2)] space-y-2">
                <div className="text-xs font-bold flex items-center gap-1.5" style={{ color: "#facc15" }}>
                  <Ticket size={13} /> LOTTERY POOL CONTROL
                </div>
                <div className="flex flex-wrap items-center gap-2 text-xs font-mono">
                  <label className="flex items-center gap-1">
                    BASE POOL
                    <input
                      className="eb-mini-field"
                      type="number"
                      value={lotteryBase}
                      onChange={(e) => setLotteryBase(e.target.value)}
                    />
                  </label>
                  <label className="flex items-center gap-1">
                    BONUS POOL
                    <input
                      className="eb-mini-field"
                      type="number"
                      value={lotteryBonus}
                      onChange={(e) => setLotteryBonus(e.target.value)}
                    />
                  </label>
                  <button className="eb-btn eb-btn-sm" onClick={() => handleLottery(false)}>
                    <Save size={12} /> SAVE POOL
                  </button>
                  <button className="eb-btn eb-btn-sm" onClick={() => handleLottery(true)}>
                    <Wrench size={12} /> DRAW NOW
                  </button>
                </div>
              </div>

              <div className="border border-[var(--eb-line)] p-3 bg-[var(--eb-surface-2)] space-y-2">
                <div className="text-xs font-bold flex items-center gap-1.5 text-red-400">
                  <Trash2 size={13} /> MODERATION & RESET TOOLS
                </div>
                <div className="flex flex-wrap gap-2">
                  <button className="eb-btn eb-btn-sm" onClick={() => handleClear("wall")}>
                    CLEAR WALL ({counts.wall ?? 0})
                  </button>
                  <button className="eb-btn eb-btn-sm" onClick={() => handleClear("guestbook")}>
                    CLEAR GUESTBOOK ({counts.guestbook ?? 0})
                  </button>
                  <button className="eb-btn eb-btn-sm" onClick={() => handleClear("canvas")}>
                    WIPE PIXEL CANVAS
                  </button>
                  <button className="eb-btn eb-btn-sm" onClick={() => handleClear("scores")}>
                    RESET ALL LEADERBOARDS ({counts.scores ?? 0})
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
