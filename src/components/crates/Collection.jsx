import { useEffect, useState } from "react";
import { Check, Tag } from "lucide-react";
import { api, createTrade, getCollection } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import EditionCard from "@/components/crates/EditionCard";

export default function Collection({ onChanged }) {
  const { user, setUser } = useAuth();
  const [rows, setRows] = useState([]);
  const [listing, setListing] = useState(null);
  const [ask, setAsk] = useState("500");
  const [to, setTo] = useState("");
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");

  const load = () => getCollection().then(setRows).catch(() => setRows([]));
  useEffect(() => { load(); }, []);

  const equip = async (ed) => {
    setErr(""); setMsg("");
    try {
      const u = await api("/shop/equip", { method: "POST", body: { item_id: ed.item_id } });
      setUser(u); setMsg(`${ed.name} equipped`);
    } catch (e) { setErr(e.message); }
  };

  const list = async (ed) => {
    setErr(""); setMsg("");
    try {
      await createTrade({ edition_id: ed.id, ask_coins: Math.max(0, parseInt(ask, 10) || 0), to_username: to.trim() || null });
      setListing(null); setTo(""); setMsg(`${ed.name} #${ed.serial} listed`);
      onChanged?.();
    } catch (e) { setErr(e.message); }
  };

  if (!rows.length) return <div className="eb-muted" data-testid="collection-empty">nothing yet — open a crate and your numbered editions land here.</div>;

  return (
    <div data-testid="collection">
      {msg && <div className="eb-ok" data-testid="collection-msg">{msg}</div>}
      {err && <div className="eb-err" data-testid="collection-err">{err}</div>}
      <div className="eb-ed-grid">
        {rows.map((ed) => (
          <EditionCard
            key={ed.id}
            edition={ed}
            testid={`edition-${ed.id}`}
            footer={
              <div className="eb-ed-actions">
                {user?.equipped?.[ed.slot] === ed.item_id ? (
                  <span className="eb-ok"><Check size={13} /> equipped</span>
                ) : (
                  <button className="eb-toggle" onClick={() => equip(ed)} data-testid={`equip-ed-${ed.id}`}>EQUIP</button>
                )}
                {listing === ed.id ? (
                  <div className="eb-trade-form">
                    <input className="eb-field eb-field-sm" value={ask} onChange={(e) => setAsk(e.target.value)} placeholder="coins" data-testid="trade-ask" />
                    <input className="eb-field eb-field-sm" value={to} onChange={(e) => setTo(e.target.value)} placeholder="to player (blank = open market)" data-testid="trade-to" />
                    <button className="eb-btn" onClick={() => list(ed)} data-testid={`trade-confirm-${ed.id}`}>LIST IT</button>
                  </div>
                ) : (
                  <button className="eb-toggle" onClick={() => { setListing(ed.id); setMsg(""); }} data-testid={`trade-open-${ed.id}`}>
                    <Tag size={12} /> TRADE
                  </button>
                )}
              </div>
            }
          />
        ))}
      </div>
    </div>
  );
}
