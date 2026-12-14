import React, { useState } from "react";
import { Gift, X } from "lucide-react";
import { api } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";

export default function AdminItems({
  u,
  onDone,
  flash,
}: {
  u: any;
  onDone: () => void;
  flash: (msg: string) => void;
}) {
  const { items, user: me, refreshUser } = useAuth();
  const [pick, setPick] = useState("");
  const [q, setQ] = useState("");

  const byId = Object.fromEntries(items.map((i: any) => [i.id, i]));
  const matches = items
    .filter(
      (i: any) =>
        !u.inventory.includes(i.id) &&
        i.name.toLowerCase().includes(q.toLowerCase())
    )
    .slice(0, 60);

  const act = async (field: "give_item" | "take_item", id: string) => {
    try {
      await api(`/admin/user/${u.id}`, { method: "POST", body: { [field]: id } });
      flash(
        `${field === "give_item" ? "gave" : "took"} ${byId[id]?.name || id} ${
          field === "give_item" ? "to" : "from"
        } ${u.username}`
      );
      setPick("");
      if (u.id === me?.id) refreshUser();
      onDone();
    } catch (e: any) {
      flash(e.message);
    }
  };

  return (
    <div className="eb-admin-items" data-testid={`admin-items-${u.username}`}>
      <div className="eb-admin-give">
        <input
          className="eb-field eb-field-sm"
          placeholder="find item..."
          value={q}
          onChange={(e) => setQ(e.target.value)}
          data-testid="admin-item-search"
        />
        <select
          className="eb-field eb-field-sm"
          value={pick}
          onChange={(e) => setPick(e.target.value)}
          data-testid="admin-item-select"
        >
          <option value="">— pick an item —</option>
          {matches.map((i: any) => (
            <option key={i.id} value={i.id}>
              {i.name} · {i.crate_only ? i.rarity : "shop"} · {i.slot}
            </option>
          ))}
        </select>
        <button
          className="eb-btn eb-btn-sm"
          disabled={!pick}
          onClick={() => act("give_item", pick)}
          data-testid="admin-give-btn"
        >
          <Gift size={12} /> GIVE
        </button>
      </div>
      <div className="eb-admin-inv" data-testid="admin-inventory">
        {!u.inventory.length && <span className="eb-muted">owns nothing yet.</span>}
        {u.inventory.map((id: string) => (
          <span key={id} className="eb-admin-inv-item">
            {byId[id]?.name || id}
            <button
              onClick={() => act("take_item", id)}
              title="take this item"
              aria-label={`take ${id}`}
              data-testid={`admin-take-${id}`}
            >
              <X size={11} />
            </button>
          </span>
        ))}
      </div>
    </div>
  );
}
