import React, { useMemo, useState } from "react";
import { Check, Coins, Eye, Gem, Gift, LogIn, Package, Search, Sparkles } from "lucide-react";
import { toast } from "@/components/ui/sonner";
import { previewTheme, STYLE_LABELS, themeDef, useThemeMode } from "@/lib/themes";
import SkinPreview from "@/components/SkinPreview";
import { useFeatured } from "@/hooks/useFeatured";
import WishStar from "@/components/WishStar";
import { api } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import {
  CLIENT_ITEMS_BY_ID,
  DIAMOND_BUNDLES,
  PROPHUNT_SEEKER_SKINS,
  SPACE_INVADERS_ITEMS,
  WHEELIE_BIKE_COLORS,
  buyClientCoinItem,
  buyDiamondBundle,
  clearClientSlotOverride,
  equipClientItem,
  equipDiamondBundle,
  getClientEquipped,
  getEffectiveCoins,
  getEffectiveDiamonds,
  isClientBundleOwned,
  isClientItemOwned,
  useClientCosmetics,
} from "@/lib/clientCosmetics";

const SLOT_LABELS: Record<string, string> = {
  site: "WHOLE-SITE THEMES",
  bg: "SITE BACKGROUNDS",
  seeker_skin: "PROP HUNT SEEKER SKINS",
  wheelie_bike: "DIRT BIKE COLORS",
  space_ship: "SPACE INVADERS SHIPS",
  space_enemy: "SPACE INVADERS ENEMIES",
  space_bg: "SPACE INVADERS BACKGROUNDS",
  stumbl_skin: "STUMBL RUSH BEAN SKINS",
  weapon_wrap: "PAINTBALL WRAPS",
  bowling_ball: "3D BOWLING BALLS",
  bowling_pins: "3D BOWLING PINS",
  golf_ball: "GOLF BALLS (SHARED)",
  golf_club: "3D GOLF CLUB SETS",
  golf_trail: "3D GOLF BALL TRAILS",
  golf_theme: "MINI GOLF COURSE THEMES",
  bird: "FLAPPY BIRD SKINS",
  snake: "SNAKE SKINS",
  paddle: "PONG PADDLES",
  pool_cue: "POOL CUES",
  pool_table: "POOL TABLES",
  slope_ball: "3D SLOPE BALLS",
  chess_board: "CHESS BOARDS",
  table: "ROULETTE TABLES",
  pinball_table: "PINBALL CABINETS",
  drag_livery: "DRAG RACE LIVERIES",
  tetris_skin: "TETRIS MATRIX SKINS",
  ttt_skin: "NOUGHTS & CROSSES SETS",
  reaction_skin: "REACTION PADS",
  whack_skin: "WHACK-A-MOLE TURFS",
  minesweeper_skin: "MINESWEEPER GRIDS",
  clicker_skin: "CLICKER PADS",
  battleships_skin: "BATTLESHIPS RADARS",
  paint_frame: "MS PAINT STUDIO FRAMES",
};

const SLOT_BADGE: Record<string, string> = {
  site: "WHOLE-SITE THEME",
  bg: "SITE BACKGROUND",
  seeker_skin: "FOR: 3D PROP HUNT SEEKER",
  wheelie_bike: "FOR: WHEELIE BIKE",
  space_ship: "FOR: SPACE INVADERS SHIP",
  space_enemy: "FOR: SPACE INVADERS ENEMIES",
  space_bg: "FOR: SPACE INVADERS BACKDROP",
  stumbl_skin: "FOR: STUMBL RUSH (3D OBSTACLE ROYALE)",
  weapon_wrap: "FOR: PAINTBALL BATTLEFIELD (ALL MARKERS)",
  bowling_ball: "FOR: BOWLING (SOLO & 2P)",
  bowling_pins: "FOR: BOWLING (SOLO)",
  golf_ball: "FOR: MINI GOLF & 3D GOLF",
  golf_club: "FOR: 3D PRO GOLF (ALL CLUBS)",
  golf_trail: "FOR: 3D PRO GOLF BALL TRACER",
  golf_theme: "FOR: MINI GOLF (SOLO)",
  bird: "FOR: FLAPPY BIRD",
  snake: "FOR: SNAKE",
  paddle: "FOR: PONG",
  pool_cue: "FOR: 8-BALL POOL",
  pool_table: "FOR: 8-BALL POOL",
  slope_ball: "FOR: 3D SLOPE",
  chess_board: "FOR: CHESS",
  table: "FOR: ROULETTE",
  pinball_table: "FOR: SPACE PINBALL",
  drag_livery: "FOR: PIXEL DRAG RACE",
  tetris_skin: "FOR: TETRIS",
  ttt_skin: "FOR: NOUGHTS & CROSSES",
  reaction_skin: "FOR: REACTION TEST",
  whack_skin: "FOR: WHACK-A-MOLE",
  minesweeper_skin: "FOR: MINESWEEPER",
  clicker_skin: "FOR: CLICKER",
  battleships_skin: "FOR: BATTLESHIPS",
  paint_frame: "FOR: MS PAINT",
};

const SLOT_ORDER = [
  "site",
  "bg",
  "seeker_skin",
  "wheelie_bike",
  "space_ship",
  "space_enemy",
  "space_bg",
  "stumbl_skin",
  "weapon_wrap",
  "bowling_ball",
  "bowling_pins",
  "golf_ball",
  "golf_club",
  "golf_trail",
  "golf_theme",
  "pool_cue",
  "pool_table",
  "bird",
  "snake",
  "paddle",
  "slope_ball",
  "chess_board",
  "table",
  "pinball_table",
  "drag_livery",
  "tetris_skin",
  "ttt_skin",
  "reaction_skin",
  "whack_skin",
  "minesweeper_skin",
  "clicker_skin",
  "battleships_skin",
  "paint_frame",
];

export default function Shop({ onLogin }: { onLogin: () => void }) {
  const { user, setUser, items, adminSale, claimDaily } = useAuth();
  const cosmetics = useClientCosmetics();
  const mode = useThemeMode();

  const [slotF, setSlotF] = useState("all");
  const [styleF, setStyleF] = useState("all");
  const [statusF, setStatusF] = useState("all");
  const [sortBy, setSortBy] = useState("default");
  const [searchQ, setSearchQ] = useState("");
  const featured = useFeatured();
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");

  const displayCoins = getEffectiveCoins(user?.coins);
  const displayDiamonds = getEffectiveDiamonds(user?.diamonds);

  const shopItems = useMemo(() => {
    const serverShop = items.filter(
      (i: any) => !i.crate_only && !i.level_exclusive && !i.challenge_exclusive
    );
    return [...serverShop, ...PROPHUNT_SEEKER_SKINS, ...WHEELIE_BIKE_COLORS, ...SPACE_INVADERS_ITEMS];
  }, [items]);

  const slots = useMemo(
    () =>
      ([...new Set(shopItems.map((i: any) => i.slot))] as string[]).sort(
        (a, b) =>
          (SLOT_ORDER.indexOf(a) === -1 ? 999 : SLOT_ORDER.indexOf(a)) -
          (SLOT_ORDER.indexOf(b) === -1 ? 999 : SLOT_ORDER.indexOf(b))
      ),
    [shopItems]
  );

  const owned = (item: any) => {
    if (item.client_only) return isClientItemOwned(item.id);
    return item.price === 0 || (user?.inventory || []).includes(item.id);
  };

  const equipped = (item: any) => {
    const clientEq = getClientEquipped(item.slot);
    if (clientEq) return clientEq === item.id;
    return user?.equipped?.[item.slot] === item.id;
  };

  const filteredBundles = useMemo(() => {
    const q = searchQ.trim().toLowerCase();
    return DIAMOND_BUNDLES.filter((b) => {
      const bundleOwned = isClientBundleOwned(b.id);
      if (statusF === "owned" && !bundleOwned) return false;
      if (statusF === "unowned" && bundleOwned) return false;
      if (!q) return true;
      return (
        b.name.toLowerCase().includes(q) ||
        b.tagline.toLowerCase().includes(q) ||
        b.itemIds.some((id) => (CLIENT_ITEMS_BY_ID[id]?.name || "").toLowerCase().includes(q))
      );
    });
  }, [searchQ, statusF, cosmetics.ownedBundles]);

  const showBundles = (slotF === "all" || slotF === "all_items" || slotF === "bundles") && filteredBundles.length > 0;
  const visibleSlots = useMemo(() => {
    if (slotF === "bundles") return [];
    if (slotF === "all" || slotF === "all_items") return slots;
    return slots.filter((s) => s === slotF);
  }, [slots, slotF]);

  const act = async (path: string, item: any, okMsg: string) => {
    setErr("");
    setMsg("");
    if (item.client_only) {
      if (path === "/shop/equip") {
        equipClientItem(item.slot, item.id);
        setMsg(okMsg);
        toast.success(okMsg);
        previewTheme(null);
      } else {
        const res = buyClientCoinItem(item.id, user?.coins);
        if (!res.ok) {
          setErr(res.error || "Could not buy item.");
          toast.error(res.error || "Could not buy item.");
          return;
        }
        setMsg(okMsg);
        toast.success(okMsg);
      }
      return;
    }

    try {
      if (path === "/shop/equip") clearClientSlotOverride(item.slot);
      const u = await api(path, { method: "POST", body: { item_id: item.id } });
      setUser(u);
      setMsg(okMsg);
      toast.success(okMsg);
      if (path === "/shop/equip") previewTheme(null);
    } catch (e: any) {
      setErr(e.message);
    }
  };

  const handleBuyBundle = (bundleId: string) => {
    setErr("");
    setMsg("");
    const res = buyDiamondBundle(bundleId, user?.diamonds);
    if (!res.ok) {
      setErr(res.error || "Need more diamonds.");
      toast.error(res.error || "Need more diamonds.");
      return;
    }
    const okText = `Unlocked & equipped ${res.bundle?.name} Bundle (${res.bundle?.itemIds.length} items)!`;
    setMsg(okText);
    toast.success(okText);
  };

  const handleEquipBundle = (bundleId: string, name: string) => {
    equipDiamondBundle(bundleId);
    previewTheme(null);
    toast.success(`Equipped entire ${name} Bundle!`);
  };

  const daily = async () => {
    setErr("");
    setMsg("");
    try {
      const a = await claimDaily();
      setMsg(`+${a} coins`);
    } catch (e: any) {
      setErr(e.message);
    }
  };

  const effectivePrice = (item: any) =>
    featured && featured.item.id === item.id ? featured.price : Number(item.price || 0);

  const filterAndSort = (list: any[], slot: string) => {
    const q = searchQ.trim().toLowerCase();
    const filtered = list.filter((i) => {
      if (i.slot !== slot) return false;
      if (slot === "site" && styleF !== "all" && themeDef(i.id, items).style !== styleF) return false;
      if (q && !i.name.toLowerCase().includes(q) && !(SLOT_BADGE[slot] || "").toLowerCase().includes(q)) {
        return false;
      }
      if (statusF === "owned" && !owned(i)) return false;
      if (statusF === "unowned" && owned(i)) return false;
      if (statusF === "equipped" && !equipped(i)) return false;
      return true;
    });

    if (sortBy === "price_asc") {
      return [...filtered].sort((a, b) => effectivePrice(a) - effectivePrice(b));
    }
    if (sortBy === "price_desc") {
      return [...filtered].sort((a, b) => effectivePrice(b) - effectivePrice(a));
    }
    if (sortBy === "name") {
      return [...filtered].sort((a, b) => a.name.localeCompare(b.name));
    }
    return filtered;
  };

  return (
    <div className="eb-shop space-y-4" data-testid="game-shop">
      <div className="eb-shop-bar">
        {user ? (
          <>
            <span className="eb-acc-coins">
              <Coins size={18} /> <b data-testid="shop-coins">{displayCoins.toLocaleString()}</b> coins
            </span>
            <span className="eb-acc-coins" style={{ color: "var(--eb-cyan)" }}>
              <Gem size={17} /> <b data-testid="shop-diamonds">{displayDiamonds.toLocaleString()}</b> diamonds
            </span>
            <button className="eb-btn" onClick={daily} data-testid="shop-daily">
              <Gift size={14} /> DAILY 200
            </button>
          </>
        ) : (
          <>
            <span className="eb-acc-coins">
              <Coins size={16} /> <b>{displayCoins.toLocaleString()}</b> arcade coins
            </span>
            <span className="eb-muted">
              log in to save coin skins &amp; bundles to your account.
            </span>
            <button className="eb-btn" onClick={onLogin} data-testid="shop-login">
              <LogIn size={14} /> LOG IN
            </button>
          </>
        )}
        {msg && (
          <span className="eb-ok" data-testid="shop-msg">
            {msg}
          </span>
        )}
        {err && (
          <span className="eb-err" data-testid="shop-err">
            {err}
          </span>
        )}
      </div>

      {adminSale && adminSale.pct > 0 && (
        <div
          className="eb-panel p-3 border-2 flex flex-wrap items-center justify-between gap-2"
          style={{
            borderColor: "#ff2fb9",
            background: "linear-gradient(90deg, rgba(255,47,185,0.16), rgba(0,229,255,0.12))",
          }}
          data-testid="shop-admin-sale-banner"
        >
          <div className="text-xs font-mono font-bold text-white flex items-center gap-2">
            <span className="px-2 py-0.5 bg-[#ff2fb9] text-black">-{adminSale.pct}% OFF</span>
            <span>{adminSale.label || "ADMIN FLASH SALE ACTIVE"}</span>
          </div>
          {adminSale.expires_at && (
            <span className="text-[11px] font-mono text-[var(--eb-cyan)]">
              Ends {new Date(adminSale.expires_at).toLocaleTimeString()}
            </span>
          )}
        </div>
      )}

      {/* Vertical Sidebar Filters + Search Bar on Left, Shop Catalog on Right */}
      <div className="grid grid-cols-1 md:grid-cols-[248px_1fr] gap-5 items-start">
        <aside
          className="eb-panel p-3.5 space-y-4 md:sticky md:top-4"
          data-testid="shop-sidebar"
        >
          <div>
            <div className="text-[10px] font-mono eb-muted mb-1">SEARCH SHOP</div>
            <div className="relative flex items-center">
              <Search size={13} className="absolute left-2.5 opacity-60 pointer-events-none" />
              <input
                className="eb-field w-full"
                style={{ paddingLeft: 28 }}
                value={searchQ}
                onChange={(e) => setSearchQ(e.target.value)}
                placeholder="search themes, bundles, bikes..."
                data-testid="shop-search"
              />
            </div>
          </div>

          <div className="space-y-1">
            <div className="text-[10px] font-mono eb-muted mb-1">STATUS &amp; SORT</div>
            <select
              className="eb-field eb-field-sm w-full"
              value={statusF}
              onChange={(e) => setStatusF(e.target.value)}
              data-testid="shop-status-select"
            >
              <option value="all">ALL ITEMS</option>
              <option value="unowned">NOT OWNED</option>
              <option value="owned">OWNED</option>
              <option value="equipped">EQUIPPED</option>
            </select>
            <select
              className="eb-field eb-field-sm w-full"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              data-testid="shop-sort-select"
            >
              <option value="default">FEATURED / DEFAULT</option>
              <option value="price_asc">PRICE: LOW TO HIGH</option>
              <option value="price_desc">PRICE: HIGH TO LOW</option>
              <option value="name">NAME: A TO Z</option>
            </select>
            {(slotF === "all" || slotF === "all_items" || slotF === "site") && (
              <select
                className="eb-field eb-field-sm w-full"
                value={styleF}
                onChange={(e) => setStyleF(e.target.value)}
                data-testid="shop-style-select"
              >
                <option value="all">ALL THEME STYLES</option>
                {Object.keys(STYLE_LABELS).map((s) => (
                  <option key={s} value={s}>
                    {STYLE_LABELS[s]}
                  </option>
                ))}
              </select>
            )}
          </div>

          <div>
            <div className="text-[10px] font-mono eb-muted mb-1.5">CATEGORIES</div>
            <div className="flex flex-col gap-1 max-h-[380px] overflow-y-auto pr-1" data-testid="shop-category-list">
              <button
                type="button"
                onClick={() => setSlotF("all")}
                className={`text-left px-2.5 py-1.5 text-xs font-mono border cursor-pointer flex justify-between ${
                  slotF === "all"
                    ? "border-[var(--eb-lime)] bg-[var(--eb-surface-2)] text-[var(--eb-lime)] font-bold"
                    : "border-transparent hover:border-[var(--eb-line)]"
                }`}
              >
                <span>CATEGORY GRID</span>
                <span className="opacity-70">{slots.length + 1}</span>
              </button>
              <button
                type="button"
                onClick={() => setSlotF("all_items")}
                data-testid="shop-cat-all-items"
                className={`text-left px-2.5 py-1.5 text-xs font-mono border cursor-pointer flex justify-between ${
                  slotF === "all_items"
                    ? "border-[var(--eb-lime)] bg-[var(--eb-surface-2)] text-[var(--eb-lime)] font-bold"
                    : "border-transparent hover:border-[var(--eb-line)]"
                }`}
              >
                <span>ALL THEMES &amp; SKINS</span>
                <span className="opacity-70">{shopItems.length + DIAMOND_BUNDLES.length}</span>
              </button>
              <button
                type="button"
                onClick={() => setSlotF("bundles")}
                data-testid="shop-cat-bundles"
                className={`text-left px-2.5 py-1.5 text-xs font-mono border cursor-pointer flex justify-between ${
                  slotF === "bundles"
                    ? "border-[var(--eb-cyan)] bg-[var(--eb-surface-2)] text-[var(--eb-cyan)] font-bold"
                    : "border-transparent hover:border-[var(--eb-line)] text-[var(--eb-cyan)]"
                }`}
              >
                <span>💎 DIAMOND BUNDLES</span>
                <span>{DIAMOND_BUNDLES.length}</span>
              </button>
              {slots.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setSlotF(s)}
                  className={`text-left px-2.5 py-1.5 text-[11px] font-mono border cursor-pointer flex justify-between gap-2 ${
                    slotF === s
                      ? "border-[var(--eb-lime)] bg-[var(--eb-surface-2)] text-[var(--eb-lime)] font-bold"
                      : "border-transparent hover:border-[var(--eb-line)]"
                  }`}
                >
                  <span className="truncate">{SLOT_LABELS[s] || s.toUpperCase()}</span>
                  <span className="opacity-65 shrink-0">{shopItems.filter((i: any) => i.slot === s).length}</span>
                </button>
              ))}
            </div>
          </div>
        </aside>

        <div className="space-y-6 min-w-0">
          {slotF === "all" && searchQ.trim() === "" && statusF === "all" && styleF === "all" ? (
            <div className="space-y-3" data-testid="shop-category-grid">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="eb-shop-head mb-0">BROWSE SHOP CATEGORIES</h3>
                  <span className="text-xs font-mono eb-muted">
                    Click any category button below or use the sidebar filters to search &amp; jump directly.
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setSlotF("all_items")}
                  className="eb-toggle"
                  data-testid="shop-view-all-btn"
                >
                  VIEW ALL ({shopItems.length + DIAMOND_BUNDLES.length})
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {/* Diamond Bundles Category Button */}
                <button
                  type="button"
                  onClick={() => setSlotF("bundles")}
                  data-testid="shop-cat-btn-bundles"
                  className="eb-panel p-3.5 text-left border-2 cursor-pointer transition-transform hover:-translate-y-0.5 flex flex-col justify-between gap-2.5"
                  style={{
                    borderColor: "var(--eb-cyan)",
                    background: "linear-gradient(155deg, rgba(0,229,255,0.14), rgba(10,12,18,0.92))",
                  }}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="text-sm font-bold text-white flex items-center gap-1.5">
                        <Gem size={15} style={{ color: "var(--eb-cyan)" }} />
                        <span>DIAMOND THEME BUNDLES</span>
                      </div>
                      <div className="text-[11px] font-mono text-slate-300 mt-0.5">
                        Full 9-cosmetic themed sets
                      </div>
                    </div>
                    <span className="eb-tag" style={{ borderColor: "var(--eb-cyan)", color: "var(--eb-cyan)" }}>
                      {DIAMOND_BUNDLES.length} BUNDLES
                    </span>
                  </div>
                  <div className="grid grid-cols-4 gap-1.5">
                    {DIAMOND_BUNDLES.slice(0, 4).map((b) => (
                      <div
                        key={b.id}
                        className="h-7 rounded-sm border border-white/25"
                        style={{ background: `linear-gradient(135deg, ${b.accent}, ${b.secondary})` }}
                      />
                    ))}
                  </div>
                </button>

                {/* Individual Slot Category Buttons */}
                {slots.map((slot) => {
                  const slotItems = shopItems.filter((i: any) => i.slot === slot);
                  const previewItem = slotItems[0];
                  return (
                    <button
                      key={slot}
                      type="button"
                      onClick={() => setSlotF(slot)}
                      data-testid={`shop-cat-btn-${slot}`}
                      className="eb-panel p-3 text-left border border-[var(--eb-line)] hover:border-[var(--eb-lime)] cursor-pointer transition-all hover:-translate-y-0.5 flex flex-col justify-between gap-2"
                    >
                      <div className="w-full overflow-hidden rounded border border-white/10">
                        {previewItem ? <SkinPreview item={previewItem} mode={mode} mini /> : null}
                      </div>
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-white truncate">
                            {SLOT_LABELS[slot] || slot.toUpperCase()}
                          </div>
                          <div className="text-[10px] font-mono eb-muted truncate">
                            {SLOT_BADGE[slot] || slot.toUpperCase()}
                          </div>
                        </div>
                        <span className="eb-tag shrink-0">{slotItems.length}</span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          ) : (
            <>
              {slotF !== "all" && (
                <div className="eb-panel p-2.5 flex flex-wrap items-center justify-between gap-2">
                  <button
                    type="button"
                    className="eb-toggle"
                    onClick={() => setSlotF("all")}
                    data-testid="shop-back-categories"
                  >
                    ← ALL CATEGORIES
                  </button>
                  <span className="text-xs font-mono text-[var(--eb-cyan)] font-bold">
                    {slotF === "bundles"
                      ? "DIAMOND THEME BUNDLES"
                      : slotF === "all_items"
                      ? "ALL THEMES & COSMETICS"
                      : SLOT_LABELS[slotF] || slotF.toUpperCase()}
                  </span>
                </div>
              )}

              {/* 9 Diamond Bundles Showcase */}
              {showBundles && (
                <div className="eb-shop-group" data-testid="shop-diamond-bundles">
                  <h3 className="eb-shop-head flex items-center gap-2">
                    <Package size={18} style={{ color: "var(--eb-cyan)" }} /> DIAMOND THEME BUNDLES (9 COSMETICS EACH)
                  </h3>
                  <p className="eb-muted text-xs mb-3">
                    Each bundle unlocks a full matching set of 9 cosmetics — Whole-Site Theme, Backdrop, Flappy Bird,
                    Pong Paddle, Snake, Slope Orb, Paintball Wrap, Dirt Bike &amp; Starfighter!
                  </p>
                  <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
                    {filteredBundles.map((bundle) => {
                      const bundleOwned = isClientBundleOwned(bundle.id);
                      const bundleItems = bundle.itemIds.map((id) => CLIENT_ITEMS_BY_ID[id]).filter(Boolean);
                      const siteItem = bundleItems.find((i) => i.slot === "site");
                      return (
                        <div
                          key={bundle.id}
                          className="eb-panel p-3.5 border-2 flex flex-col justify-between gap-3"
                          style={{
                            borderColor: bundleOwned ? "var(--eb-lime)" : bundle.accent,
                            background: `linear-gradient(155deg, ${bundle.bg}, rgba(10,12,18,0.92))`,
                          }}
                          data-testid={`shop-bundle-${bundle.id}`}
                        >
                          <div className="space-y-2">
                            <div className="flex items-start justify-between gap-2">
                              <div>
                                <div className="text-sm font-bold text-white flex items-center gap-1.5">
                                  <Sparkles size={14} style={{ color: bundle.accent }} />
                                  <span>{bundle.name} Bundle</span>
                                </div>
                                <div className="text-[11px] font-mono text-slate-300 mt-0.5">
                                  {bundle.tagline}
                                </div>
                              </div>
                              {siteItem && (
                                <button
                                  type="button"
                                  className="eb-icon-btn shrink-0"
                                  title={`Preview ${bundle.name} Site Theme`}
                                  onClick={() => previewTheme(siteItem.id)}
                                >
                                  <Eye size={13} />
                                </button>
                              )}
                            </div>

                            <div className="grid grid-cols-3 gap-1.5">
                              {bundleItems.slice(0, 6).map((bi) => (
                                <div key={bi.id} className="border border-white/15 rounded overflow-hidden">
                                  <SkinPreview item={bi} mode={mode} mini />
                                </div>
                              ))}
                            </div>

                            <div className="flex flex-wrap gap-1">
                              {bundleItems.map((bi) => (
                                <span
                                  key={bi.id}
                                  className="px-1.5 py-0.5 text-[9px] font-mono border border-white/20 text-slate-200"
                                >
                                  {bi.slot === "site"
                                    ? "Site Theme"
                                    : bi.slot === "bg"
                                    ? "Backdrop"
                                    : bi.slot === "bird"
                                    ? "Flappy"
                                    : bi.slot === "paddle"
                                    ? "Paddle"
                                    : bi.slot === "snake"
                                    ? "Snake"
                                    : bi.slot === "slope_ball"
                                    ? "Slope"
                                    : bi.slot === "weapon_wrap"
                                    ? "Paintball"
                                    : bi.slot === "wheelie_bike"
                                    ? "Dirt Bike"
                                    : "Spaceship"}
                                </span>
                              ))}
                            </div>
                          </div>

                          <div className="flex items-center justify-between gap-2 pt-2 border-t border-white/15">
                            <span
                              className="text-xs font-mono font-bold flex items-center gap-1"
                              style={{ color: "var(--eb-cyan)" }}
                            >
                              <Gem size={13} /> {bundle.price_diamonds} DIAMONDS
                            </span>
                            {bundleOwned ? (
                              <button
                                type="button"
                                className="eb-toggle on"
                                onClick={() => handleEquipBundle(bundle.id, bundle.name)}
                                data-testid={`equip-bundle-${bundle.id}`}
                              >
                                <Check size={13} /> EQUIP ALL
                              </button>
                            ) : (
                              <button
                                type="button"
                                className="eb-btn eb-btn-sm"
                                onClick={() => handleBuyBundle(bundle.id)}
                                data-testid={`buy-bundle-${bundle.id}`}
                              >
                                <Gem size={12} /> UNLOCK ({bundle.price_diamonds}💎)
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {visibleSlots.map((slot) => {
                const list = filterAndSort(shopItems, slot);
                if (list.length === 0) return null;
                return (
                  <div className="eb-shop-group" key={slot}>
                    <h3 className="eb-shop-head">{SLOT_LABELS[slot] || slot.toUpperCase()}</h3>
                    <div className="eb-shop-grid">
                  {list.map((item: any) => {
                    const isFeatured = Boolean(featured && featured.item.id === item.id);
                    return (
                      <div
                        key={item.id}
                        className={`eb-shop-card ${equipped(item) ? "on" : ""} ${
                          isFeatured ? "featured" : ""
                        }`}
                        data-testid={`shop-item-${item.id}`}
                      >
                        {item.admin_sale ? (
                          <span
                            className="eb-totw-badge"
                            style={{ background: "#ff2fb9", color: "#000" }}
                            data-testid={`shop-sale-badge-${item.id}`}
                          >
                            {item.admin_sale.label || "ADMIN SALE"} · -{item.admin_sale.pct}%
                          </span>
                        ) : featured && featured.item.id === item.id ? (
                          <span className="eb-totw-badge" data-testid="shop-featured-badge">
                            THEME OF THE DAY · -{Math.round(featured.discount * 100)}%
                          </span>
                        ) : null}
                        <SkinPreview
                          item={item}
                          mode={mode}
                          testid={`shop-preview-${item.id}`}
                        />
                        <div className="eb-shop-name">{item.name}</div>
                        <div className="eb-shop-tags">
                          <span className="eb-tag" style={{ color: "var(--eb-cyan)", borderColor: "var(--eb-cyan)" }}>
                            {SLOT_BADGE[slot] || slot.toUpperCase()}
                          </span>
                        </div>
                        {slot === "site" && (
                          <div className="eb-shop-style">
                            {STYLE_LABELS[themeDef(item.id, items).style]}
                            <span className="eb-shop-style-btns">
                              {!owned(item) && !item.client_only && <WishStar item={item} />}
                              <button
                                className="eb-icon-btn"
                                title="Preview on the whole site"
                                onClick={() => previewTheme(item.id)}
                                data-testid={`shop-try-${item.id}`}
                              >
                                <Eye size={13} />
                              </button>
                            </span>
                          </div>
                        )}
                        <div className="eb-shop-price">
                          {item.price === 0 ? (
                            item.original_price && item.original_price > 0 ? (
                              <>
                                <s>{item.original_price.toLocaleString()}</s> FREE!
                              </>
                            ) : (
                              "free"
                            )
                          ) : item.admin_sale && item.original_price ? (
                            <>
                              <s>{item.original_price.toLocaleString()}</s>{" "}
                              {item.price.toLocaleString()} coins
                            </>
                          ) : featured && featured.item.id === item.id ? (
                            <>
                              <s>{featured.base_price.toLocaleString()}</s>{" "}
                              {featured.price.toLocaleString()} coins
                            </>
                          ) : (
                            `${Number(item.price || 0).toLocaleString()} coins`
                          )}
                        </div>
                        {!user && !item.client_only ? (
                          <span className="eb-muted">log in</span>
                        ) : equipped(item) ? (
                          <span className="eb-ok">
                            <Check size={13} /> equipped
                          </span>
                        ) : owned(item) ? (
                          <button
                            className="eb-toggle"
                            onClick={() => act("/shop/equip", item, `${item.name} equipped`)}
                            data-testid={`equip-${item.id}`}
                          >
                            EQUIP
                          </button>
                        ) : (
                          <button
                            className="eb-btn"
                            onClick={() => act("/shop/buy", item, `bought ${item.name}`)}
                            data-testid={`buy-${item.id}`}
                          >
                            BUY
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}

          {!showBundles &&
            visibleSlots.every((slot) => filterAndSort(shopItems, slot).length === 0) && (
              <div className="eb-panel eb-empty-state" data-testid="shop-empty">
                <p>no items match those filters.</p>
                <button
                  className="eb-btn"
                  onClick={() => {
                    setSlotF("all");
                    setStyleF("all");
                    setStatusF("all");
                    setSearchQ("");
                  }}
                >
                  RESET FILTERS
                </button>
              </div>
            )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
