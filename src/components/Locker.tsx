import React, { useEffect, useMemo, useState } from "react";
import { Backpack, Check, Eye, Lock, LogIn, Package, Search, Sparkles } from "lucide-react";
import { toast } from "@/components/ui/sonner";
import { api, getCollection } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { previewTheme, STYLE_LABELS, themeDef, useThemeMode } from "@/lib/themes";
import SkinPreview from "@/components/SkinPreview";
import StyleSets from "@/components/StyleSets";
import WishStar from "@/components/WishStar";
import { RARITY_COLORS, RarityTag } from "@/components/crates/EditionCard";
import {
  CLIENT_COSMETIC_ITEMS,
  DIAMOND_BUNDLES,
  clearClientSlotOverride,
  equipClientItem,
  equipDiamondBundle,
  getClientEquipped,
  isClientBundleOwned,
  isClientItemOwned,
  useClientCosmetics,
} from "@/lib/clientCosmetics";

const SLOTS = [
  ["all", "ALL"],
  ["site", "SITE THEMES"],
  ["bg", "BACKGROUNDS"],
  ["seeker_skin", "SEEKER SKINS"],
  ["wheelie_bike", "DIRT BIKES"],
  ["space_ship", "SPACESHIPS"],
  ["space_enemy", "SPACE ENEMIES"],
  ["space_bg", "SPACE BACKGROUNDS"],
  ["stumbl_skin", "STUMBL SKINS"],
  ["weapon_wrap", "PAINTBALL WRAPS"],
  ["bowling_ball", "BOWLING BALLS"],
  ["bowling_pins", "BOWLING PINS"],
  ["golf_ball", "GOLF BALLS"],
  ["golf_club", "GOLF CLUBS"],
  ["golf_trail", "GOLF TRAILS"],
  ["golf_theme", "GOLF COURSES"],
  ["bird", "FLAPPY BIRD"],
  ["snake", "SNAKE"],
  ["paddle", "PONG PADDLE"],
  ["pool_cue", "POOL CUE"],
  ["pool_table", "POOL TABLE"],
  ["table", "ROULETTE TABLE"],
  ["slope_ball", "3D SLOPE BALL"],
  ["chess_board", "CHESS BOARD"],
  ["pinball_table", "PINBALL"],
  ["drag_livery", "DRAG RACE"],
  ["tetris_skin", "TETRIS"],
  ["ttt_skin", "NOUGHTS & CROSSES"],
  ["reaction_skin", "REACTION"],
  ["whack_skin", "WHACK-A-MOLE"],
  ["minesweeper_skin", "MINESWEEPER"],
  ["clicker_skin", "CLICKER"],
  ["battleships_skin", "BATTLESHIPS"],
  ["paint_frame", "MS PAINT"],
];

const SLOT_BADGE_LABELS: Record<string, string> = {
  site: "WHOLE-SITE THEME",
  bg: "SITE BACKGROUND",
  seeker_skin: "PROP HUNT SEEKER",
  wheelie_bike: "DIRT BIKE COLOR",
  space_ship: "SPACE INVADERS SHIP",
  space_enemy: "SPACE INVADERS ENEMY",
  space_bg: "SPACE INVADERS BG",
  stumbl_skin: "STUMBL RUSH SKIN",
  weapon_wrap: "PAINTBALL WRAP",
  bowling_ball: "BOWLING BALL",
  bowling_pins: "BOWLING PINS",
  golf_ball: "SHARED GOLF BALL",
  golf_club: "3D GOLF CLUBS",
  golf_trail: "3D GOLF TRAIL",
  golf_theme: "GOLF COURSE DECOR",
  bird: "FLAPPY BIRD SKIN",
  snake: "SNAKE SKIN",
  paddle: "PONG PADDLE",
  pool_cue: "POOL CUE",
  pool_table: "POOL TABLE",
  table: "ROULETTE TABLE",
  slope_ball: "3D SLOPE BALL",
  chess_board: "CHESS BOARD",
  pinball_table: "PINBALL CABINET",
  drag_livery: "DRAG RACE LIVERY",
  tetris_skin: "TETRIS MATRIX",
  ttt_skin: "NOUGHTS & CROSSES",
  reaction_skin: "REACTION PAD",
  whack_skin: "WHACK-A-MOLE TURF",
  minesweeper_skin: "MINESWEEPER GRID",
  clicker_skin: "CLICKER PAD",
  battleships_skin: "BATTLESHIPS RADAR",
  paint_frame: "MS PAINT FRAME",
};

const DEFAULTS: Record<string, string> = {
  site: "site_default",
  bg: "bg_grid",
  seeker_skin: "seeker_cobalt",
  wheelie_bike: "bike_lime",
  space_ship: "ship_classic",
  space_enemy: "enemy_retro",
  space_bg: "spacebg_stars",
  stumbl_skin: "bean_bubblegum",
  weapon_wrap: "wrap_default",
  bowling_ball: "bowling_ball_default",
  bowling_pins: "bowling_pins_default",
  golf_ball: "golf_ball_default",
  golf_club: "golf_club_default",
  golf_trail: "golf_trail_default",
  golf_theme: "golf_theme_default",
  bird: "bird_default",
  table: "table_default",
  snake: "snake_default",
  paddle: "paddle_default",
  pool_cue: "pool_cue_default",
  pool_table: "pool_table_default",
  slope_ball: "slope_ball_default",
  chess_board: "chess_board_default",
  pinball_table: "pinball_table_default",
  drag_livery: "drag_livery_default",
  tetris_skin: "tetris_skin_default",
  ttt_skin: "ttt_skin_default",
  reaction_skin: "reaction_skin_default",
  whack_skin: "whack_skin_default",
  minesweeper_skin: "minesweeper_skin_default",
  clicker_skin: "clicker_skin_default",
  battleships_skin: "battleships_skin_default",
  paint_frame: "paint_frame_default",
};

const SOURCES = [
  ["all", "ANY SOURCE"],
  ["shop", "SHOP"],
  ["bundle", "BUNDLES"],
  ["crate", "LUCKY BLOCKS"],
  ["challenge", "CHALLENGES"],
  ["wish", "WISHLIST"],
];

function LockerCard({
  item,
  owned,
  equipped,
  serials,
  onEquip,
  mode,
}: {
  item: any;
  owned: boolean;
  equipped: boolean;
  serials: number[];
  onEquip: (item: any) => void;
  mode: string;
}) {
  const isTheme = item.slot === "site";
  const slotBadge = SLOT_BADGE_LABELS[item.slot] || String(item.slot || "").toUpperCase();
  return (
    <div
      className={`eb-locker-card ${owned ? "" : "locked"} ${equipped ? "on" : ""}`}
      data-testid={`locker-item-${item.id}`}
      style={
        item.rarity
          ? ({ "--rc": (RARITY_COLORS as Record<string, string>)[item.rarity] } as React.CSSProperties)
          : undefined
      }
    >
      <div className="eb-locker-art">
        <SkinPreview item={item} mode={mode} />
        {!owned && (
          <span className="eb-locker-lock">
            <Lock size={18} />
          </span>
        )}
      </div>
      <div className="eb-locker-name">{item.name}</div>
      <div className="eb-locker-tags">
        <span className="eb-tag" style={{ borderColor: "var(--eb-cyan)", color: "var(--eb-cyan)" }}>
          {slotBadge}
        </span>
        {item.bundle_name ? (
          <span className="eb-tag" style={{ borderColor: "#facc15", color: "#facc15" }}>
            {item.bundle_name.toUpperCase()} BUNDLE
          </span>
        ) : item.crate_only ? (
          <RarityTag rarity={item.rarity} />
        ) : item.challenge_exclusive ? (
          <span className="eb-tag" style={{ borderColor: "#38bdf8", color: "#7dd3fc" }}>
            CHALLENGE REWARD
          </span>
        ) : item.level_exclusive ? (
          <span className="eb-tag" style={{ borderColor: "#c084fc", color: "#d8b4fe" }}>
            LVL {item.unlock_level} EXCLUSIVE
          </span>
        ) : (
          <span className="eb-tag">SHOP</span>
        )}
        {isTheme && <span className="eb-tag">{STYLE_LABELS[themeDef(item.id, [item]).style]}</span>}
      </div>
      {serials.length > 0 && (
        <div className="eb-locker-serials" data-testid={`locker-serials-${item.id}`}>
          {serials.map((s) => `#${s}`).join(" · ")}
        </div>
      )}
      <div className="eb-locker-actions">
        {!owned ? (
          <span className="eb-muted">
            {item.bundle_name
              ? `unlock via ${item.bundle_name} Diamond Bundle`
              : item.challenge_exclusive
              ? `complete ${String(item.challenge_game || "game").toUpperCase()} challenge`
              : item.level_exclusive
              ? `unlocks at Level ${item.unlock_level}`
              : item.diamond_exclusive
              ? "drops from The Diamond Vault (💎)"
              : item.crate_only
              ? "drops from lucky blocks"
              : `${item.price} coins in the shop`}
          </span>
        ) : equipped ? (
          <span className="eb-ok" data-testid={`locker-equipped-${item.id}`}>
            <Check size={13} /> EQUIPPED
          </span>
        ) : (
          <button
            className="eb-btn eb-btn-sm"
            onClick={() => onEquip(item)}
            data-testid={`locker-equip-${item.id}`}
          >
            EQUIP
          </button>
        )}
        {isTheme && !owned && !item.client_only && <WishStar item={item} />}
        {isTheme && (
          <button
            className="eb-icon-btn"
            title="Preview this theme"
            onClick={() => previewTheme(item.id)}
            data-testid={`locker-preview-${item.id}`}
          >
            <Eye size={14} />
          </button>
        )}
      </div>
    </div>
  );
}

export default function Locker({
  onLogin,
  onTab,
}: {
  onLogin: () => void;
  onTab: (id: string) => void;
}) {
  const { user, setUser, items } = useAuth();
  const cosmetics = useClientCosmetics();
  const mode = useThemeMode();
  const [slot, setSlot] = useState("all");
  const [source, setSource] = useState("all");
  const [q, setQ] = useState("");
  const [showLocked, setShowLocked] = useState(false);
  const [editions, setEditions] = useState<any[]>([]);

  useEffect(() => {
    if (user) getCollection().then(setEditions).catch(() => {});
  }, [user]);

  const allItems = useMemo(() => [...items, ...CLIENT_COSMETIC_ITEMS], [items]);

  const isOwned = (i: any) => {
    if (i.client_only) return isClientItemOwned(i.id);
    return (
      (i.price === 0 && !i.crate_only && !i.level_exclusive && !i.challenge_exclusive) ||
      (user?.inventory || []).includes(i.id)
    );
  };

  const isEquipped = (i: any) => {
    const clientEq = getClientEquipped(i.slot);
    if (clientEq) return clientEq === i.id;
    return (user?.equipped?.[i.slot] || DEFAULTS[i.slot]) === i.id;
  };

  const ownedBundles = useMemo(
    () => DIAMOND_BUNDLES.filter((b) => isClientBundleOwned(b.id)),
    [cosmetics.ownedBundles]
  );

  const list = useMemo(
    () =>
      allItems
        .filter(
          (i: any) =>
            (slot === "all" || i.slot === slot) &&
            (source === "all" ||
              source === "wish" ||
              (source === "bundle"
                ? Boolean(i.bundle_id)
                : source === "crate"
                ? i.crate_only
                : source === "challenge"
                ? i.challenge_exclusive
                : !i.crate_only && !i.level_exclusive && !i.challenge_exclusive && !i.bundle_id)) &&
            (!q ||
              i.name.toLowerCase().includes(q.toLowerCase()) ||
              (i.bundle_name || "").toLowerCase().includes(q.toLowerCase()) ||
              (SLOT_BADGE_LABELS[i.slot] || "").toLowerCase().includes(q.toLowerCase())) &&
            (showLocked || isOwned(i) || source === "wish") &&
            (source !== "wish" || (user?.wishlist || []).includes(i.id))
        )
        .sort((a: any, b: any) => Number(isOwned(b)) - Number(isOwned(a))),
    [allItems, slot, source, q, showLocked, user, cosmetics]
  );

  if (!user) {
    return (
      <section className="eb-section" data-testid="locker-container">
        <h2 className="eb-h2">
          <Backpack size={22} /> LOCKER
        </h2>
        <div className="eb-panel eb-empty-state">
          <p>your locker keeps every skin, background and theme you own in one place.</p>
          <button className="eb-btn" onClick={onLogin} data-testid="locker-login">
            <LogIn size={14} /> LOG IN TO OPEN IT
          </button>
        </div>
      </section>
    );
  }

  const ownedCount = allItems.filter(isOwned).length;
  const equip = async (item: any) => {
    if (item.client_only) {
      equipClientItem(item.slot, item.id);
      previewTheme(null);
      toast.success(`${item.name} equipped (${SLOT_BADGE_LABELS[item.slot] || item.slot})`);
      return;
    }
    try {
      clearClientSlotOverride(item.slot);
      const u = await api("/shop/equip", { method: "POST", body: { item_id: item.id } });
      setUser(u);
      previewTheme(null);
      toast.success(`${item.name} equipped (${SLOT_BADGE_LABELS[item.slot] || item.slot})`);
    } catch (e: any) {
      toast.error(e.message);
    }
  };

  return (
    <section className="eb-section" data-testid="locker-container">
      <h2 className="eb-h2">
        <Backpack size={22} /> LOCKER
      </h2>
      <p className="eb-section-sub">
        every item you own, clearly tagged by game or site slot. filter using the sidebar or search bar.
      </p>

      <div className="eb-locker-head">
        <div className="eb-locker-progress" data-testid="locker-progress">
          <span>
            <b>{ownedCount}</b> / {allItems.length} collected
          </span>
          <div className="eb-bar">
            <i style={{ width: `${(ownedCount / Math.max(1, allItems.length)) * 100}%` }} />
          </div>
          <small>
            {editions.length} numbered editions · {ownedBundles.length} diamond bundles ·{" "}
            {(user.inventory || []).filter((id: string) =>
              items.find((i: any) => i.id === id && i.slot === "site")
            ).length}{" "}
            themes
          </small>
        </div>
      </div>

      {ownedBundles.length > 0 && (
        <div className="eb-panel p-3 mb-4 space-y-2">
          <div className="text-xs font-mono font-bold text-[var(--eb-cyan)] flex items-center gap-1.5">
            <Package size={14} /> YOUR OWNED BUNDLES — 1-CLICK FULL EQUIP
          </div>
          <div className="flex flex-wrap gap-2">
            {ownedBundles.map((b) => (
              <button
                key={b.id}
                className="eb-toggle"
                style={{ borderColor: b.accent }}
                onClick={() => {
                  equipDiamondBundle(b.id);
                  previewTheme(null);
                  toast.success(`Equipped ${b.name} Bundle across all slots!`);
                }}
              >
                <Sparkles size={12} style={{ color: b.accent }} /> EQUIP {b.name.toUpperCase()} BUNDLE
              </button>
            ))}
          </div>
        </div>
      )}

      <StyleSets />

      {/* Vertical Sidebar Filter + Search Bar on Left, Locker Grid on Right */}
      <div className="grid grid-cols-1 md:grid-cols-[248px_1fr] gap-5 items-start mt-4">
        <aside className="eb-panel p-3.5 space-y-4 md:sticky md:top-4" data-testid="locker-sidebar">
          <div>
            <div className="text-[10px] font-mono eb-muted mb-1">SEARCH LOCKER</div>
            <div className="relative flex items-center">
              <Search size={13} className="absolute left-2.5 opacity-60 pointer-events-none" />
              <input
                className="eb-field w-full"
                style={{ paddingLeft: 28 }}
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="search items, bundles, games..."
                data-testid="locker-search"
              />
            </div>
          </div>

          <div>
            <div className="text-[10px] font-mono eb-muted mb-1.5">SOURCE</div>
            <div className="flex flex-col gap-1" data-testid="locker-source-filter">
              {SOURCES.map(([id, label]) => (
                <button
                  key={id}
                  className={`text-left px-2.5 py-1.5 text-xs font-mono border cursor-pointer ${
                    source === id
                      ? "border-[var(--eb-cyan)] bg-[var(--eb-surface-2)] text-[var(--eb-cyan)] font-bold"
                      : "border-transparent hover:border-[var(--eb-line)]"
                  }`}
                  onClick={() => setSource(id)}
                  data-testid={`locker-source-${id}`}
                >
                  {label}
                </button>
              ))}
              <button
                className={`text-left px-2.5 py-1.5 text-xs font-mono border cursor-pointer flex items-center gap-1.5 ${
                  showLocked
                    ? "border-[var(--eb-lime)] bg-[var(--eb-surface-2)] text-[var(--eb-lime)] font-bold"
                    : "border-transparent hover:border-[var(--eb-line)]"
                }`}
                onClick={() => setShowLocked((s) => !s)}
                data-testid="locker-show-locked"
              >
                <Lock size={11} /> SHOW LOCKED
              </button>
            </div>
          </div>

          <div>
            <div className="text-[10px] font-mono eb-muted mb-1.5">CATEGORIES</div>
            <div className="flex flex-col gap-1 max-h-[360px] overflow-y-auto pr-1" data-testid="locker-slot-filter">
              {SLOTS.map(([id, label]) => (
                <button
                  key={id}
                  className={`text-left px-2.5 py-1.5 text-[11px] font-mono border cursor-pointer ${
                    slot === id
                      ? "border-[var(--eb-lime)] bg-[var(--eb-surface-2)] text-[var(--eb-lime)] font-bold"
                      : "border-transparent hover:border-[var(--eb-line)]"
                  }`}
                  onClick={() => setSlot(id)}
                  data-testid={`locker-slot-${id}`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
        </aside>

        <div className="min-w-0">
          {!list.length && (
            <div className="eb-panel eb-empty-state" data-testid="locker-empty">
              <p>nothing here yet.</p>
              <div className="flex gap-2 justify-center flex-wrap">
                <button
                  className="eb-btn"
                  onClick={() => onTab("crates")}
                  data-testid="locker-go-crates"
                >
                  <Sparkles size={14} /> OPEN A LUCKY BLOCK
                </button>
                <button className="eb-toggle" onClick={() => onTab("shop")}>
                  VISIT SHOP
                </button>
              </div>
            </div>
          )}

          <div className="eb-locker-grid" data-testid="locker-item-grid">
            {list.map((i: any) => (
              <LockerCard
                key={i.id}
                item={i}
                mode={mode}
                owned={isOwned(i)}
                equipped={isEquipped(i)}
                serials={editions.filter((e) => e.item_id === i.id).map((e) => e.serial)}
                onEquip={equip}
              />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
