import { useEffect, useState } from "react";
import { Crosshair, Coins, Skull } from "lucide-react";
import { getBounties, getVersusMatches } from "@/lib/api";
import PlayerProfileModal from "@/components/PlayerProfileModal";

const REL = (iso) => {
  const ms = new Date(iso).getTime() - Date.now();
  if (ms <= 0) return "expired";
  const h = Math.floor(ms / 3600000);
  return h >= 24 ? `${Math.floor(h / 24)}d ${h % 24}h left` : `${h}h left`;
};

export default function BountyBoard() {
  const [data, setData] = useState({ bounties: [], min_streak: 3, per_streak: 100 });
  const [matches, setMatches] = useState([]);
  const [profileTarget, setProfileTarget] = useState(null);

  useEffect(() => {
    getBounties().then(setData).catch(() => {});
    getVersusMatches().then((d) => setMatches(d.matches || [])).catch(() => {});
  }, []);

  return (
    <div data-testid="bounty-board">
      <div className="eb-shop-group">
        <h3 className="eb-shop-head"><Crosshair size={20} /> BOUNTY BOARD</h3>
        <p className="eb-muted">
          win {data.min_streak}+ online matches in a row and a bounty lands on your head. beat a bountied
          player and you pocket their streak × {data.per_streak} coins. bounties die on defeat or after 3 days.
        </p>
        {!data.bounties.length && (
          <div className="eb-muted" data-testid="bounty-empty">no bounties right now — go start a streak.</div>
        )}
        <div className="eb-bounty-grid">
          {data.bounties.map((b) => (
            <div key={b.user_id} className="eb-bounty-card" data-testid={`bounty-${b.username}`}>
              <button
                type="button"
                onClick={() => setProfileTarget({ username: b.username })}
                className="eb-bounty-head bg-transparent border-0 p-0 cursor-pointer hover:text-[var(--eb-cyan)] transition-colors"
                title={`View ${b.username}'s profile`}
              >
                <Skull size={16} /> {b.username}
              </button>
              <div className="eb-bounty-streak">{b.streak} WIN STREAK</div>
              <div className="eb-bounty-reward"><Coins size={13} /> {b.reward} bonus</div>
              <div className="eb-muted">{b.game} · {REL(b.expires_at)}</div>
            </div>
          ))}
        </div>
      </div>

      <div className="eb-shop-group">
        <h3 className="eb-shop-head">RECENT RESULTS</h3>
        {!matches.length && <div className="eb-muted" data-testid="matches-empty">no matches played yet.</div>}
        <ol className="eb-drops" data-testid="match-feed">
          {matches.map((m) => (
            <li key={m.id}>
              <button
                type="button"
                onClick={() => setProfileTarget({ username: m.winner })}
                className="font-bold bg-transparent border-0 p-0 text-inherit cursor-pointer hover:text-[var(--eb-cyan)]"
              >
                {m.winner}
              </button>{" "}
              beat{" "}
              {m.loser ? (
                <button
                  type="button"
                  onClick={() => setProfileTarget({ username: m.loser })}
                  className="bg-transparent border-0 p-0 text-inherit cursor-pointer hover:text-[var(--eb-cyan)]"
                >
                  {m.loser}
                </button>
              ) : (
                "CPU"
              )}{" "}
              at {m.game}
              {m.wager > 0 && <span className="eb-muted"> · pot {m.wager * 2}</span>}
              {m.bounty_bonus > 0 && <span className="eb-ok"> · BOUNTY +{m.bounty_bonus}</span>}
              <span className="eb-muted"> · {m.mode}</span>
            </li>
          ))}
        </ol>
      </div>
      <PlayerProfileModal target={profileTarget} onClose={() => setProfileTarget(null)} />
    </div>
  );
}
