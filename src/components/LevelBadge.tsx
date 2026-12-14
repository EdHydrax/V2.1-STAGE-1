import React from "react";
import { Crown, Flame, Gem, Sparkle, Sparkles, Star, Swords, Trophy, Zap } from "lucide-react";
import { MAX_LEVEL, getLevelTier, levelFromXp } from "@/lib/levels";

function TierIcon({ tierId, size }: { tierId: string; size: number }) {
  if (tierId === "immortal") return <Trophy size={size} className="eb-lvl-immortal-icon" />;
  if (tierId === "celestial") return <Sparkles size={size} className="eb-lvl-celestial-icon" />;
  if (tierId === "inferno") return <Flame size={size} className="eb-lvl-flame-icon" />;
  if (tierId === "plasma") return <Gem size={size} />;
  if (tierId === "crimson") return <Swords size={size} />;
  if (tierId === "gold") return <Crown size={size} />;
  if (tierId === "emerald") return <Star size={size} />;
  if (tierId === "spark") return <Zap size={size} />;
  return <Sparkle size={size} />;
}

export default function LevelBadge({
  level,
  xp,
  size = "md",
  showTitle = false,
  showProgress = false,
  testid,
}: {
  level?: number;
  xp?: number;
  size?: "sm" | "md" | "lg";
  showTitle?: boolean;
  showProgress?: boolean;
  testid?: string;
}) {
  const info = levelFromXp(xp ?? 0);
  const resolvedLevel = Math.min(MAX_LEVEL, Math.max(1, level ?? info.level));
  const tier = getLevelTier(resolvedLevel);
  const iconSize = size === "sm" ? 11 : size === "lg" ? 16 : 13;

  return (
    <div
      className={`eb-lvl-wrap size-${size}`}
      data-testid={testid}
      title={`Level ${resolvedLevel} · ${tier.label} (${info.xp.toLocaleString()} XP)`}
    >
      <span className={`eb-lvl-badge tier-${tier.id} size-${size}`}>
        <span className="eb-lvl-icon">
          <TierIcon tierId={tier.id} size={iconSize} />
        </span>
        <span className="eb-lvl-num">LV.{resolvedLevel}</span>
        {showTitle && <span className="eb-lvl-tier">{tier.label}</span>}
      </span>

      {showProgress && (
        <div className="eb-lvl-prog-wrap">
          <div className="eb-lvl-prog-bar">
            <div
              className={`eb-lvl-prog-fill tier-${tier.id}`}
              style={{ width: `${Math.round(info.progress * 100)}%` }}
            />
          </div>
          <div className="eb-lvl-prog-meta">
            <span>{info.xp.toLocaleString()} XP</span>
            <span>
              {resolvedLevel >= MAX_LEVEL
                ? `MAX LEVEL (${MAX_LEVEL})`
                : `NEXT LV: ${info.nextLevelXp.toLocaleString()} XP`}
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
