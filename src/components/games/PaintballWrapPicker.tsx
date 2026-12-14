import React, { useMemo, useState } from "react";
import { Check, Coins, Lock, Sparkles } from "lucide-react";
import { toast } from "@/components/ui/sonner";
import SkinPreview from "@/components/SkinPreview";
import { useAuth, type ShopItem } from "@/context/AuthContext";
import { useFeatured } from "@/hooks/useFeatured";
import { api } from "@/lib/api";

interface PaintballWrapPickerProps {
  onLogin?: () => void;
}

export default function PaintballWrapPicker({ onLogin }: PaintballWrapPickerProps) {
  const { user, setUser, items } = useAuth();
  const featured = useFeatured();
  const [expanded, setExpanded] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [err, setErr] = useState("");

  const wraps = useMemo(() => {
    const inv = new Set(user?.inventory || []);
    return items.filter((item) => {
      if (item.slot !== "weapon_wrap") return false;
      if (item.crate_only || item.level_exclusive) {
        return inv.has(item.id);
      }
      return true;
    });
  }, [items, user?.inventory]);

  const equippedId = user?.equipped?.weapon_wrap || "wrap_default";
  const activeWrap = wraps.find((w) => w.id === equippedId) || wraps[0] || null;
  const invSet = useMemo(() => new Set(user?.inventory || []), [user?.inventory]);

  const isOwned = (item: ShopItem) => Number(item.price || 0) === 0 || invSet.has(item.id);
  const getPrice = (item: ShopItem) =>
    featured && featured.item.id === item.id ? featured.price : Number(item.price || 0);

  const handleEquip = async (item: ShopItem) => {
    if (!user) {
      onLogin?.();
      return;
    }
    setErr("");
    setBusyId(item.id);
    try {
      const updated = await api("/shop/equip", { method: "POST", body: { item_id: item.id } });
      setUser(updated);
      toast.success(`Equipped ${item.name}`);
    } catch (e: unknown) {
      setErr(e instanceof Error ? e.message : "Could not equip wrap");
    } finally {
      setBusyId(null);
    }
  };

  const handleBuyAndEquip = async (item: ShopItem) => {
    if (!user) {
      onLogin?.();
      return;
    }
    setErr("");
    setBusyId(item.id);
    try {
      await api("/shop/buy", { method: "POST", body: { item_id: item.id } });
      const equippedUser = await api("/shop/equip", { method: "POST", body: { item_id: item.id } });
      setUser(equippedUser);
      toast.success(`Unlocked & equipped ${item.name}!`);
    } catch (e: unknown) {
      setErr(e instanceof Error ? e.message : "Purchase failed");
    } finally {
      setBusyId(null);
    }
  };

  const visibleWraps = expanded ? wraps : wraps.slice(0, 8);

  return (
    <div
      className="p-3 border border-[var(--eb-line)] bg-[var(--eb-surface)] space-y-2.5"
      data-testid="paintball-wrap-picker"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="text-xs font-bold text-[var(--eb-lime)] flex items-center gap-1.5">
          <Sparkles size={14} /> MARKER WRAPS (UNLOCK WITH COINS)
        </div>
        <div className="flex flex-wrap items-center gap-2 text-xs font-mono">
          {user ? (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 border border-[var(--eb-line)] bg-[var(--eb-surface-2)] text-[var(--eb-yellow)] font-bold">
              <Coins size={12} /> {user.coins.toLocaleString()}c
            </span>
          ) : (
            onLogin && (
              <button
                type="button"
                onClick={onLogin}
                className="eb-btn text-[11px] py-1 px-2 cursor-pointer"
                data-testid="wrap-login-btn"
              >
                SIGN IN TO UNLOCK WRAPS
              </button>
            )
          )}
          <span className="text-[11px] text-[var(--eb-dim)]">
            EQUIPPED: <strong className="text-[var(--eb-white)]">{activeWrap?.name || "Factory Polymer Wrap"}</strong>
          </span>
          {wraps.length > 8 && (
            <button
              type="button"
              onClick={() => setExpanded((e) => !e)}
              className="eb-btn text-[11px] py-1 px-2 cursor-pointer"
              data-testid="toggle-all-wraps-btn"
            >
              {expanded ? "SHOW FEWER" : `ALL ${wraps.length} WRAPS`}
            </button>
          )}
        </div>
      </div>

      {err && (
        <div className="p-2 border border-rose-500 bg-rose-950/50 text-rose-200 text-xs font-mono">
          {err}
        </div>
      )}

      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2">
        {visibleWraps.map((wrap) => {
          const owned = isOwned(wrap);
          const equipped = equippedId === wrap.id;
          const price = getPrice(wrap);
          const canAfford = !!user && user.coins >= price;
          const busy = busyId === wrap.id;

          return (
            <div
              key={wrap.id}
              className={`p-2 border flex flex-col gap-1.5 transition-colors ${
                equipped
                  ? "border-[var(--eb-lime)] bg-[var(--eb-surface-2)]"
                  : "border-[var(--eb-line)] bg-[var(--eb-surface-2)]"
              }`}
              data-testid={`pb-wrap-${wrap.id}`}
            >
              <SkinPreview item={wrap} mini />
              <div className="flex items-start justify-between gap-1">
                <div className="text-[11px] font-bold leading-tight text-[var(--eb-white)] truncate" title={wrap.name}>
                  {wrap.name}
                </div>
                {equipped && <Check size={12} className="text-[var(--eb-lime)] shrink-0" />}
              </div>

              <div className="mt-auto pt-1">
                {equipped ? (
                  <div className="w-full py-1 px-2 text-center text-[10px] font-mono font-bold border border-[var(--eb-lime)] text-[var(--eb-lime)]">
                    EQUIPPED
                  </div>
                ) : owned ? (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => handleEquip(wrap)}
                    className="w-full py-1 px-2 text-[10px] font-mono font-bold border border-[var(--eb-cyan)] text-[var(--eb-cyan)] hover:bg-[var(--eb-cyan)] hover:text-black transition-colors cursor-pointer disabled:opacity-50"
                    data-testid={`equip-wrap-${wrap.id}`}
                  >
                    {busy ? "EQUIPPING..." : "EQUIP"}
                  </button>
                ) : !user ? (
                  <button
                    type="button"
                    onClick={onLogin}
                    className="w-full py-1 px-2 text-[10px] font-mono font-bold border border-[var(--eb-line)] text-[var(--eb-dim)] hover:border-[var(--eb-cyan)] flex items-center justify-center gap-1 cursor-pointer"
                  >
                    <Lock size={10} /> {price}c
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={busy || !canAfford}
                    onClick={() => handleBuyAndEquip(wrap)}
                    className={`w-full py-1 px-2 text-[10px] font-mono font-bold border flex items-center justify-center gap-1 transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
                      canAfford
                        ? "border-[var(--eb-yellow)] text-[var(--eb-yellow)] hover:bg-[var(--eb-yellow)] hover:text-black"
                        : "border-[var(--eb-line)] text-[var(--eb-faint)]"
                    }`}
                    data-testid={`buy-wrap-${wrap.id}`}
                  >
                    <Coins size={10} /> {busy ? "BUYING..." : `UNLOCK ${price}c`}
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
