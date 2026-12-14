import React, { useEffect, useState } from "react";
import { Award, Check, Coins } from "lucide-react";
import { toast } from "@/components/ui/sonner";
import { claimStyleSet, getStyleSets } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { STYLE_LABELS } from "@/lib/themes";

export default function StyleSets() {
  const { user, setUser } = useAuth();
  const [sets, setSets] = useState<any[]>([]);
  const inv = (user?.inventory || []).join(",");

  useEffect(() => {
    getStyleSets().then(setSets).catch(() => {});
  }, [inv]);

  const claim = async (style: string) => {
    try {
      const r = await claimStyleSet(style);
      setUser(r.user);
      setSets(r.sets);
      toast.success(
        `${STYLE_LABELS[style]} set complete — +${r.reward.toLocaleString()} coins`
      );
    } catch (e: any) {
      toast.error(e.message);
    }
  };

  if (!sets.length) return null;

  return (
    <div className="eb-sets" data-testid="style-sets">
      <div className="eb-focus-card-head">
        <Award size={14} /> STYLE SETS · collect every theme of a style for bonus coins
      </div>
      <div className="eb-sets-grid">
        {sets.map((s) => {
          const done = s.owned >= s.total;
          return (
            <div
              key={s.style}
              className={`eb-set ${done ? "done" : ""} ${s.claimed ? "claimed" : ""}`}
              data-testid={`style-set-${s.style}`}
            >
              <div className="eb-set-top">
                <b>{STYLE_LABELS[s.style]}</b>
                <span data-testid={`style-set-count-${s.style}`}>
                  {s.owned}/{s.total}
                </span>
              </div>
              <div className="eb-bar">
                <i style={{ width: `${(s.owned / s.total) * 100}%` }} />
              </div>
              {s.claimed ? (
                <span className="eb-ok">
                  <Check size={12} /> CLAIMED
                </span>
              ) : done ? (
                <button
                  className="eb-btn eb-btn-sm"
                  onClick={() => claim(s.style)}
                  data-testid={`style-set-claim-${s.style}`}
                >
                  <Coins size={12} /> CLAIM {s.reward.toLocaleString()}
                </button>
              ) : (
                <small className="eb-muted">
                  <Coins size={11} /> {s.reward.toLocaleString()} reward
                </small>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
