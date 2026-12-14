import { useEffect, useState } from "react";
import { AlertCircle, Clock, Coins, Sparkles, Ticket, Trophy } from "lucide-react";
import { toast } from "@/components/ui/sonner";
import { getLottery, buyLotteryTickets } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";

interface LotteryData {
  round: number;
  draw_time: string;
  base_pool: number;
  bonus_pool: number;
  total_pool: number;
  ticket_price: number;
  tickets_count: number;
  my_tickets: number;
  history: Array<{
    round: number;
    winner_name: string;
    prize: number;
    drawn_at: string;
  }>;
}

export default function LotterySection({ onLogin }: { onLogin: () => void }) {
  const { user, setUser } = useAuth();
  const [data, setData] = useState<LotteryData | null>(null);
  const [loading, setLoading] = useState(false);
  const [ticketCount, setTicketCount] = useState(1);
  const [timeLeft, setTimeLeft] = useState("");

  const load = () => {
    getLottery()
      .then((d) => setData(d))
      .catch(() => {});
  };

  useEffect(() => {
    load();
    const interval = setInterval(load, 25000);
    return () => clearInterval(interval);
  }, [user]);

  useEffect(() => {
    if (!data?.draw_time) return;

    const updateTimer = () => {
      const diff = Math.max(0, new Date(data.draw_time).getTime() - Date.now());
      const hours = Math.floor(diff / (1000 * 60 * 60));
      const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
      const seconds = Math.floor((diff % (1000 * 60)) / 1000);
      setTimeLeft(`${hours}h ${String(minutes).padStart(2, "0")}m ${String(seconds).padStart(2, "0")}s`);
    };

    updateTimer();
    const timer = setInterval(updateTimer, 1000);
    return () => clearInterval(timer);
  }, [data?.draw_time]);

  const handleBuy = async () => {
    if (!user) {
      onLogin();
      return;
    }
    const cost = ticketCount * (data?.ticket_price || 50);
    if (user.coins < cost) {
      toast.error(`Not enough coins! Need ${cost} coins.`);
      return;
    }

    setLoading(true);
    try {
      const res = await buyLotteryTickets(ticketCount);
      toast.success(`Entered ${ticketCount} ticket(s) into Round #${data?.round || 1}!`);
      if (res.user) setUser(res.user);
      load();
    } catch (e: any) {
      toast.error(e.message || "Failed to purchase tickets");
    } finally {
      setLoading(false);
    }
  };

  if (!data) return null;

  const totalPool = data.total_pool || 1200;
  const ticketPrice = data.ticket_price || 50;
  const myChance =
    data.tickets_count > 0 && data.my_tickets > 0
      ? ((data.my_tickets / data.tickets_count) * 100).toFixed(1)
      : "0";

  return (
    <section className="eb-section" data-testid="section-lottery">
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-3 mb-4">
        <div>
          <h2 className="eb-h2 flex items-center gap-2">
            <Ticket size={24} style={{ color: "var(--eb-lime)" }} /> EDWARD'S BI-DAILY LOTTERY
          </h2>
          <p className="eb-section-sub">
            base jackpot guaranteed at {data.base_pool?.toLocaleString() || "1,200"} coins. drawn every 2 days.{" "}
            {ticketPrice} coins per ticket.
          </p>
        </div>

        <div
          className="eb-shop-bar"
          style={{ padding: "8px 14px", borderColor: "var(--eb-lime)", marginBottom: 0 }}
        >
          <span className="inline-flex items-center gap-2 text-xs font-bold" style={{ color: "var(--eb-lime)" }}>
            <Clock size={14} /> NEXT DRAW IN: {timeLeft || "CALCULATING..."}
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        <div
          className="lg:col-span-7 eb-panel flex flex-col justify-between gap-5"
          style={{ borderColor: "var(--eb-lime)", boxShadow: "var(--eb-shadow-sm)" }}
        >
          <div>
            <div className="flex justify-between items-center mb-3 gap-2 flex-wrap">
              <span
                className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider"
                style={{ color: "var(--eb-cyan)" }}
              >
                <Sparkles size={13} /> ROUND #{data.round} PRIZE POOL
              </span>
              <span className="eb-tag">{data.tickets_count} tickets sold</span>
            </div>

            <div className="flex items-baseline gap-3 mb-5">
              <span
                style={{
                  fontFamily: "var(--eb-font-display)",
                  fontSize: "clamp(48px, 6vw, 72px)",
                  lineHeight: 0.95,
                  color: "var(--eb-lime)",
                }}
              >
                {totalPool.toLocaleString()}
              </span>
              <span
                className="inline-flex items-center gap-1.5 text-base font-bold"
                style={{ color: "var(--eb-magenta)" }}
              >
                <Coins size={16} /> COINS
              </span>
            </div>

            <div
              className="grid grid-cols-3 gap-3 p-3"
              style={{
                background: "var(--eb-surface-2)",
                border: "var(--eb-bw2) solid var(--eb-line)",
                borderRadius: "var(--eb-radius)",
              }}
            >
              <div>
                <span className="block text-[10px] uppercase" style={{ color: "var(--eb-faint)" }}>
                  YOUR TICKETS
                </span>
                <b className="text-base" style={{ color: "var(--eb-white)" }}>
                  {data.my_tickets}
                </b>
              </div>
              <div>
                <span className="block text-[10px] uppercase" style={{ color: "var(--eb-faint)" }}>
                  WIN ODDS
                </span>
                <b className="text-base" style={{ color: "var(--eb-cyan)" }}>
                  {myChance}%
                </b>
              </div>
              <div>
                <span className="block text-[10px] uppercase" style={{ color: "var(--eb-faint)" }}>
                  TICKET PRICE
                </span>
                <b className="text-base" style={{ color: "var(--eb-lime)" }}>
                  {ticketPrice} coins
                </b>
              </div>
            </div>
          </div>

          <div className="flex flex-col gap-3">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-xs" style={{ color: "var(--eb-dim)" }}>
                QUANTITY:
              </span>
              {[1, 5, 10, 20].map((qty) => (
                <button
                  key={qty}
                  type="button"
                  onClick={() => setTicketCount(qty)}
                  className={`eb-chip-btn ${ticketCount === qty ? "on" : ""}`}
                >
                  {qty}x
                </button>
              ))}
            </div>

            <button
              onClick={handleBuy}
              disabled={loading}
              className="eb-btn w-full justify-center"
            >
              <Ticket size={15} />
              {loading
                ? "BUYING..."
                : `BUY ${ticketCount} TICKET${ticketCount > 1 ? "S" : ""} (${ticketCount * ticketPrice} COINS)`}
            </button>
          </div>
        </div>

        <div className="lg:col-span-5 eb-panel flex flex-col justify-between gap-4">
          <div>
            <div
              className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider pb-2 mb-3"
              style={{ color: "var(--eb-cyan)", borderBottom: "1px solid var(--eb-line)" }}
            >
              <Trophy size={15} /> PREVIOUS LOTTERY WINNERS
            </div>

            <div className="flex flex-col gap-2 max-h-[260px] overflow-y-auto pr-1">
              {!data.history || data.history.length === 0 ? (
                <div className="text-xs italic py-8 text-center" style={{ color: "var(--eb-faint)" }}>
                  round #1 drawing soon — be the first jackpot winner.
                </div>
              ) : (
                data.history.map((h, idx) => (
                  <div
                    key={idx}
                    className="p-2.5 flex items-center justify-between text-xs"
                    style={{
                      background: "var(--eb-surface-2)",
                      border: "1px solid var(--eb-line)",
                      borderRadius: "var(--eb-radius)",
                    }}
                  >
                    <div>
                      <div className="font-bold flex items-center gap-1.5" style={{ color: "var(--eb-white)" }}>
                        <span
                          className="inline-block w-1.5 h-1.5"
                          style={{ background: "var(--eb-lime)" }}
                        />
                        {h.winner_name}
                      </div>
                      <div className="text-[10px]" style={{ color: "var(--eb-faint)" }}>
                        Round #{h.round} · {new Date(h.drawn_at).toLocaleDateString()}
                      </div>
                    </div>
                    <div className="font-bold inline-flex items-center gap-1" style={{ color: "var(--eb-lime)" }}>
                      +{h.prize.toLocaleString()} <Coins size={12} />
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          <div
            className="pt-3 text-[11px] flex items-center gap-1.5"
            style={{ borderTop: "1px solid var(--eb-line)", color: "var(--eb-faint)" }}
          >
            <AlertCircle size={13} className="shrink-0" style={{ color: "var(--eb-cyan)" }} />
            <span>draws use cryptographic random seeds.</span>
          </div>
        </div>
      </div>
    </section>
  );
}
