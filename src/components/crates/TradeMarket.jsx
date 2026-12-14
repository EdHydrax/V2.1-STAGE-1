import { useCallback, useEffect, useState } from "react";
import { Coins, X } from "lucide-react";
import { acceptTrade, cancelTrade, getTrades } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import EditionCard from "@/components/crates/EditionCard";

const SECTIONS = [
  ["market", "OPEN MARKET", "listings anyone can buy"],
  ["incoming", "OFFERS TO YOU", "private offers waiting on you"],
  ["outgoing", "YOUR LISTINGS", "what you've put up"],
];

export default function TradeMarket({ refreshKey = 0 }) {
  const { setUser } = useAuth();
  const [data, setData] = useState({ market: [], incoming: [], outgoing: [] });
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");

  const load = useCallback(() => {
    getTrades().then(setData).catch(() => {});
  }, []);
  useEffect(() => { load(); }, [load, refreshKey]);

  const act = async (fn, id, okMsg) => {
    setErr(""); setMsg("");
    try {
      const d = await fn(id);
      if (d.user) setUser(d.user);
      setMsg(okMsg);
      load();
    } catch (e) { setErr(e.message); }
  };

  return (
    <div data-testid="trade-market">
      {msg && <div className="eb-ok" data-testid="market-msg">{msg}</div>}
      {err && <div className="eb-err" data-testid="market-err">{err}</div>}

      {SECTIONS.map(([key, label, tag]) => (
        <div key={key} className="eb-shop-group">
          <h3 className="eb-shop-head">{label}</h3>
          <p className="eb-muted">{tag}</p>
          {!data[key]?.length && <div className="eb-muted" data-testid={`market-${key}-empty`}>nothing here right now.</div>}
          <div className="eb-ed-grid">
            {(data[key] || []).map((t) => (
              <EditionCard
                key={t.id}
                edition={t}
                testid={`trade-${t.id}`}
                footer={
                  <div className="eb-ed-actions">
                    <span className="eb-ed-price"><Coins size={13} /> {t.ask_coins}</span>
                    <span className="eb-muted">
                      {key === "outgoing" ? `to ${t.to_username || "market"}` : `from ${t.from_username}`}
                    </span>
                    {key === "outgoing" ? (
                      t.status === "open" ? (
                        <button className="eb-toggle" onClick={() => act(cancelTrade, t.id, "listing pulled")} data-testid={`cancel-${t.id}`}>
                          <X size={12} /> CANCEL
                        </button>
                      ) : <span className="eb-muted">{t.status}</span>
                    ) : (
                      <>
                        <button className="eb-btn" onClick={() => act(acceptTrade, t.id, `bought ${t.name} #${t.serial}`)} data-testid={`accept-${t.id}`}>BUY</button>
                        {key === "incoming" && (
                          <button className="eb-toggle" onClick={() => act(cancelTrade, t.id, "offer declined")} data-testid={`decline-${t.id}`}>DECLINE</button>
                        )}
                      </>
                    )}
                  </div>
                }
              />
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
