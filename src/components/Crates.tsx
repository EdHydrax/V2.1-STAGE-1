import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Box, Coins, LogIn, Sparkles } from "lucide-react";
import { toast } from "@/components/ui/sonner";
import { getCrates, getDrops, openCrate } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { useThemeMode } from "@/lib/themes";
import SkinPreview from "@/components/SkinPreview";
import EditionCard, { RARITY_COLORS, RarityTag } from "@/components/crates/EditionCard";
import Collection from "@/components/crates/Collection";
import TradeMarket from "@/components/crates/TradeMarket";
import LuckyBlockOpener from "@/components/crates/LuckyBlockOpener";

const TABS = [
  ["open", "OPEN CRATES"],
  ["mine", "MY COLLECTION"],
  ["market", "TRADE MARKET"],
];

const inPool = (crate: any, i: any) =>
  crate.pool === "themes"
    ? i.slot === "site"
    : crate.pool === "motorsport"
    ? i.theme?.style === "motorsport"
    : crate.pool === "diamond"
    ? Boolean(i.diamond_exclusive)
    : true;

function CrateCard({
  c,
  rarities,
  user,
  busy,
  onOpen,
}: {
  c: any;
  rarities: string[];
  user: any;
  busy: boolean;
  onOpen: (c: any) => void;
}) {
  const isDiamonds = c.currency === "diamonds";
  const balance = isDiamonds ? user?.diamonds ?? 0 : user?.coins ?? 0;
  const freeCount = user?.free_crates?.[c.id] || 0;
  const canOpen = Boolean(user) && !busy && (freeCount > 0 || balance >= c.price);

  return (
    <div
      className={`eb-crate-card crate-${c.id}`}
      style={
        freeCount > 0
          ? { borderColor: "var(--eb-lime)", boxShadow: "0 0 18px rgba(182,255,0,0.28)" }
          : isDiamonds
          ? { borderColor: "var(--eb-cyan)", boxShadow: "var(--eb-shadow)" }
          : undefined
      }
      data-testid={`crate-${c.id}`}
    >
      {freeCount > 0 && (
        <span
          className="eb-totw-badge"
          style={{ background: "var(--eb-lime)", color: "#000" }}
          data-testid={`free-crate-badge-${c.id}`}
        >
          FREE ×{freeCount}
        </span>
      )}
      <div className={`eb-cube crate-${c.id} ${isDiamonds ? "diamond" : ""}`}>
        <span>{isDiamonds ? "💎" : "?"}</span>
      </div>
      <div className="eb-crate-name">{c.name}</div>
      <p className="eb-muted">{c.blurb}</p>
      <div className="eb-odds-bar" aria-hidden={true}>
        {rarities.map((r) => (
          <i
            key={r}
            style={{
              width: `${(c.odds[r] || 0) * 100}%`,
              background: (RARITY_COLORS as Record<string, string>)[r],
            }}
          />
        ))}
      </div>
      <ul className="eb-odds">
        {rarities.map((r) => (
          <li
            key={r}
            style={{
              color: (RARITY_COLORS as Record<string, string>)[r],
              opacity: c.odds[r] ? 1 : 0.35,
            }}
          >
            {r} {((c.odds[r] || 0) * 100).toFixed(1)}%
          </li>
        ))}
      </ul>
      <div className="eb-crate-price" style={freeCount > 0 ? { color: "var(--eb-lime)" } : isDiamonds ? { color: "var(--eb-cyan)" } : undefined}>
        {freeCount > 0 ? (
          <>
            <s>{c.price.toLocaleString()}</s> FREE ({freeCount} LEFT)
          </>
        ) : isDiamonds ? (
          <>💎 {c.price.toLocaleString()} DIAMONDS</>
        ) : (
          <>
            <Coins size={14} /> {c.price.toLocaleString()}
          </>
        )}
      </div>
      <button
        className="eb-btn"
        disabled={!canOpen}
        onClick={() => onOpen(c)}
        data-testid={`open-${c.id}`}
      >
        <Sparkles size={14} /> {freeCount > 0 ? `OPEN FREE (${freeCount})` : "OPEN"}
      </button>
    </div>
  );
}

export default function Crates({ onLogin, sfx }: { onLogin: () => void; sfx: any }) {
  const { user, setUser } = useAuth();
  const mode = useThemeMode();
  const [tab, setTab] = useState("open");
  const [pool, setPool] = useState<{ crates: any[]; items: any[]; rarities: string[] }>({
    crates: [],
    items: [],
    rarities: [],
  });
  const [drops, setDrops] = useState<any[]>([]);
  const [opening, setOpening] = useState<{ crate: any; n: number } | null>(null);
  const [rarityFilter, setRarityFilter] = useState("all");
  const [refreshKey, setRefreshKey] = useState(0);

  const load = useCallback(() => {
    getCrates().then(setPool).catch(() => {});
    getDrops().then(setDrops).catch(() => {});
  }, []);

  useEffect(() => {
    load();
    window.addEventListener("eb:server-awake", load);
    return () => window.removeEventListener("eb:server-awake", load);
  }, [load]);

  const run = useCallback(async () => {
    const d = await openCrate(opening!.crate.id);
    setUser(d.user);
    return d;
  }, [opening, setUser]);

  const close = () => {
    setOpening(null);
    load();
    setRefreshKey((k) => k + 1);
  };

  const equip = async (ed: any) => {
    try {
      const { api } = await import("@/lib/api");
      const u = await api("/shop/equip", { method: "POST", body: { item_id: ed.item_id } });
      setUser(u);
      toast.success(`${ed.name} equipped`);
      close();
    } catch (e: any) {
      toast.error(e.message);
    }
  };

  const shownPool = useMemo(
    () => pool.items.filter((i) => rarityFilter === "all" || i.rarity === rarityFilter),
    [pool.items, rarityFilter]
  );

  return (
    <section className="eb-section" data-testid="section-crates">
      <h2 className="eb-h2">
        <Box size={22} /> LUCKY BLOCKS
      </h2>
      <p className="eb-section-sub">
        crates drop numbered skins, 3D ball orbs, chess boards, and whole-site themes. unlock
        special Diamond Vault crates using 💎 earned from Daily Missions!
      </p>

      <div className="eb-crate-tabs" data-testid="crate-tabs">
        {TABS.map(([id, label]) => (
          <button
            key={id}
            className={`eb-toggle ${tab === id ? "on" : ""}`}
            onClick={() => setTab(id)}
            data-testid={`crate-tab-${id}`}
          >
            {label}
          </button>
        ))}
        {user ? (
          <div className="flex items-center gap-3">
            <span className="eb-acc-coins">
              <Coins size={16} /> <b data-testid="crate-coins">{user.coins.toLocaleString()}</b>
            </span>
            <span className="eb-acc-coins" style={{ color: "var(--eb-cyan)", borderColor: "var(--eb-cyan)" }}>
              💎 <b data-testid="crate-diamonds">{(user.diamonds ?? 10).toLocaleString()}</b>
            </span>
          </div>
        ) : (
          <button className="eb-btn" onClick={onLogin} data-testid="crate-login">
            <LogIn size={14} /> LOG IN
          </button>
        )}
      </div>

      {tab === "open" && (
        <>
          <div className="eb-crate-grid">
            {pool.crates.map((c) => (
              <CrateCard
                key={c.id}
                c={c}
                rarities={pool.rarities || []}
                user={user}
                busy={!!opening}
                onOpen={(crate) => setOpening({ crate, n: Date.now() })}
              />
            ))}
          </div>

          <div className="eb-shop-group">
            <h3 className="eb-shop-head">LATEST DROPS</h3>
            {!drops.length && (
              <div className="eb-muted" data-testid="drops-empty">
                no one has opened a crate yet. be the first.
              </div>
            )}
            <ol className="eb-drops" data-testid="drops-feed">
              {drops.map((d) => (
                <li key={d.id}>
                  <div style={{ width: 40, flex: "none" }}>
                    <SkinPreview item={d} mode={mode} mini />
                  </div>
                  <b>{d.owner}</b> pulled {d.name} <RarityTag rarity={d.rarity} />{" "}
                  <span className="eb-muted">#{d.serial}</span>
                </li>
              ))}
            </ol>
          </div>

          <div className="eb-shop-group">
            <h3 className="eb-shop-head">THE FULL POOL · {pool.items.length} ITEMS</h3>
            <div className="eb-chips" data-testid="pool-rarity-filter">
              {["all", ...(pool.rarities || [])].map((r) => (
                <button
                  key={r}
                  className={`eb-chip-btn ${rarityFilter === r ? "on" : ""}`}
                  style={
                    r !== "all"
                      ? { color: (RARITY_COLORS as Record<string, string>)[r] }
                      : undefined
                  }
                  onClick={() => setRarityFilter(r)}
                  data-testid={`pool-filter-${r}`}
                >
                  {r.toUpperCase()}
                </button>
              ))}
            </div>
            <div className="eb-ed-grid">
              {shownPool.map((i) => (
                <EditionCard
                  key={i.id}
                  edition={{ ...i, serial: null, supply: null }}
                  testid={`pool-${i.id}`}
                  footer={
                    <div className="eb-muted">
                      {i.diamond_exclusive ? "💎 Diamond Vault · " : ""}
                      unlimited · {i.minted} pulled
                    </div>
                  }
                />
              ))}
            </div>
          </div>
        </>
      )}

      {tab === "mine" &&
        (user ? (
          <Collection onChanged={() => setRefreshKey((k) => k + 1)} />
        ) : (
          <div className="eb-muted" data-testid="crate-need-login">
            log in to see your collection.
          </div>
        ))}

      {tab === "market" &&
        (user ? (
          <TradeMarket refreshKey={refreshKey} />
        ) : (
          <div className="eb-muted" data-testid="market-need-login">
            log in to trade with other players.
          </div>
        ))}

      {opening && (
        <LuckyBlockOpener
          key={opening.n}
          crate={opening.crate}
          pool={pool.items.filter((i) => inPool(opening.crate, i))}
          run={run}
          sfx={sfx}
          onClose={close}
          onEquip={equip}
          canAgain={
            opening.crate.currency === "diamonds"
              ? (user?.diamonds ?? 0) >= opening.crate.price
              : (user?.coins ?? 0) >= opening.crate.price
          }
          onAgain={() => {
            load();
            setOpening({ crate: opening.crate, n: Date.now() });
          }}
        />
      )}
    </section>
  );
}
