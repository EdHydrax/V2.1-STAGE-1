import React, { useEffect, useState } from "react";
import { Calendar, Check, Flame, Shield, Swords, Trophy, UserCheck, UserPlus, X } from "lucide-react";
import { getUserProfile, sendFriendRequest } from "@/lib/api";
import { AVATAR_DEFINITIONS, AvatarIcon, RARITY_BORDER_COLORS } from "@/lib/avatars";
import LevelBadge from "@/components/LevelBadge";
import { useAuth } from "@/context/AuthContext";
import { toast } from "@/components/ui/sonner";

export interface PlayerProfileTarget {
  username: string;
  avatar?: string | null;
  level?: number | null;
  xp?: number | null;
}

interface ProfileData {
  id: string | null;
  username: string;
  registered: boolean;
  avatar: string;
  level: number;
  xp: number;
  online_wins: number;
  online_losses: number;
  online_streak: number;
  is_admin: boolean;
  created_at: string | null;
  relationship: "self" | "friend" | "incoming" | "outgoing" | "none" | null;
  best_scores: Array<{ game: string; score: number; time_seconds?: number }>;
}

export default function PlayerProfileModal({
  target,
  onClose,
}: {
  target: PlayerProfileTarget | null;
  onClose: () => void;
}) {
  const { user } = useAuth();
  const [profile, setProfile] = useState<ProfileData | null>(null);
  const [loading, setLoading] = useState(false);
  const [adding, setAdding] = useState(false);

  useEffect(() => {
    if (!target) {
      setProfile(null);
      return;
    }
    let alive = true;
    setLoading(true);
    setProfile({
      id: null,
      username: target.username,
      registered: true,
      avatar: target.avatar || "cat",
      level: target.level || 1,
      xp: target.xp || 0,
      online_wins: 0,
      online_losses: 0,
      online_streak: 0,
      is_admin: false,
      created_at: null,
      relationship: null,
      best_scores: [],
    });

    getUserProfile(target.username)
      .then((data) => {
        if (alive && data) setProfile(data);
      })
      .catch(() => {})
      .finally(() => {
        if (alive) setLoading(false);
      });

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      alive = false;
      window.removeEventListener("keydown", onKey);
    };
  }, [target, onClose]);

  if (!target || !profile) return null;

  const avatarDef =
    AVATAR_DEFINITIONS.find((a) => a.id === profile.avatar) || AVATAR_DEFINITIONS[0];
  const rarityClass = RARITY_BORDER_COLORS[avatarDef.rarity] || RARITY_BORDER_COLORS.common;

  const handleAddFriend = async () => {
    if (!profile.registered || adding) return;
    setAdding(true);
    try {
      await sendFriendRequest({ username: profile.username });
      toast.success(`Friend request sent to ${profile.username}!`);
      setProfile((p) => (p ? { ...p, relationship: "outgoing" } : p));
    } catch (err: any) {
      toast.error(err?.message || "Could not send request.");
    }
    setAdding(false);
  };

  return (
    <div
      className="fixed inset-0 bg-black/80 flex items-center justify-center p-4"
      style={{ zIndex: 130 }}
      onClick={onClose}
      data-testid="player-profile-modal"
    >
      <div
        className="w-full max-w-md border-2 border-[var(--eb-cyan)] bg-[var(--eb-surface)] p-5 space-y-4 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Bar */}
        <div className="flex items-center justify-between border-b border-[var(--eb-line)] pb-2.5">
          <div className="text-xs font-mono font-bold text-[var(--eb-cyan)] tracking-widest">
            PLAYER PROFILE
          </div>
          <button
            type="button"
            onClick={onClose}
            className="eb-icon"
            aria-label="Close profile"
            data-testid="player-profile-close"
          >
            <X size={16} />
          </button>
        </div>

        {/* Avatar + Name + Level */}
        <div className="flex items-start gap-4">
          <div className="flex flex-col items-center gap-1 shrink-0">
            <div
              className={`w-18 h-18 rounded border-2 flex items-center justify-center ${rarityClass}`}
              style={{ width: 72, height: 72 }}
              data-testid="player-profile-avatar"
            >
              <AvatarIcon name={profile.avatar} size={36} />
            </div>
            <span className="text-[10px] font-mono uppercase text-[var(--eb-muted)]">
              {avatarDef.name}
            </span>
            <span className="text-[9px] font-mono uppercase opacity-75">
              {avatarDef.rarity}
            </span>
          </div>

          <div className="flex-1 min-w-0 space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <h3
                className="text-xl font-bold text-white truncate"
                data-testid="player-profile-username"
              >
                {profile.username}
              </h3>
              {profile.is_admin && (
                <span className="inline-flex items-center gap-1 px-1.5 py-0.5 text-[10px] font-mono font-bold border border-[#ff2fb9] text-[#ff2fb9]">
                  <Shield size={10} /> ADMIN
                </span>
              )}
              {!profile.registered && (
                <span className="px-1.5 py-0.5 text-[10px] font-mono border border-[var(--eb-line)] text-[var(--eb-muted)]">
                  ARCADE GUEST
                </span>
              )}
            </div>

            <div data-testid="player-profile-level">
              <LevelBadge
                level={profile.level}
                xp={profile.xp}
                size="md"
                showTitle
                showProgress={profile.registered}
              />
            </div>

            {user && profile.registered && profile.relationship && profile.relationship !== "self" && (
              <div className="pt-1">
                {profile.relationship === "none" && (
                  <button
                    type="button"
                    onClick={handleAddFriend}
                    disabled={adding}
                    className="eb-btn eb-btn-sm"
                    data-testid="player-profile-add-friend"
                  >
                    <UserPlus size={12} /> {adding ? "SENDING..." : "ADD FRIEND"}
                  </button>
                )}
                {profile.relationship === "outgoing" && (
                  <span className="inline-flex items-center gap-1 text-[11px] font-mono text-[var(--eb-cyan)]">
                    <Check size={12} /> FRIEND REQUEST SENT
                  </span>
                )}
                {profile.relationship === "incoming" && (
                  <span className="inline-flex items-center gap-1 text-[11px] font-mono text-[var(--eb-lime)]">
                    <UserCheck size={12} /> SENT YOU A FRIEND REQUEST
                  </span>
                )}
                {profile.relationship === "friend" && (
                  <span className="inline-flex items-center gap-1 text-[11px] font-mono text-[var(--eb-lime)] font-bold">
                    <UserCheck size={12} /> FRIENDS
                  </span>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Stats */}
        {profile.registered && (
          <div className="grid grid-cols-3 gap-2 text-center font-mono">
            <div className="p-2 border border-[var(--eb-line)] bg-[var(--eb-bg)]">
              <div className="text-[10px] text-[var(--eb-muted)] flex items-center justify-center gap-1">
                <Swords size={11} /> WINS
              </div>
              <div className="text-sm font-bold text-[var(--eb-lime)]">{profile.online_wins}</div>
            </div>
            <div className="p-2 border border-[var(--eb-line)] bg-[var(--eb-bg)]">
              <div className="text-[10px] text-[var(--eb-muted)] flex items-center justify-center gap-1">
                <Flame size={11} /> STREAK
              </div>
              <div className="text-sm font-bold text-[#facc15]">{profile.online_streak}</div>
            </div>
            <div className="p-2 border border-[var(--eb-line)] bg-[var(--eb-bg)]">
              <div className="text-[10px] text-[var(--eb-muted)] flex items-center justify-center gap-1">
                <Calendar size={11} /> JOINED
              </div>
              <div className="text-xs font-bold text-slate-200 mt-0.5">
                {profile.created_at
                  ? new Date(profile.created_at).toLocaleDateString([], {
                      month: "short",
                      year: "numeric",
                    })
                  : "—"}
              </div>
            </div>
          </div>
        )}

        {/* Best Scores & Top 3 Best Games */}
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2 text-[11px] font-mono font-bold text-[var(--eb-cyan)]">
            <span className="flex items-center gap-1.5">
              <Trophy size={13} /> TOP 3 BEST GAMES
            </span>
            {profile.best_scores.length > 0 && (
              <span className="text-[var(--eb-lime)]">
                TOTAL:{" "}
                {profile.best_scores
                  .reduce((sum, s) => sum + (Number(s.score) || 0), 0)
                  .toLocaleString()}{" "}
                PTS
              </span>
            )}
          </div>
          {loading ? (
            <div className="text-xs font-mono text-[var(--eb-muted)]">loading profile...</div>
          ) : profile.best_scores.length === 0 ? (
            <div className="text-xs font-mono text-[var(--eb-muted)]">
              no recorded arcade scores yet.
            </div>
          ) : (
            <>
              <div className="grid grid-cols-3 gap-1.5">
                {[...profile.best_scores]
                  .sort((a, b) => b.score - a.score)
                  .slice(0, 3)
                  .map((s, idx) => (
                    <div
                      key={s.game}
                      className="p-2 border bg-[var(--eb-bg)] font-mono text-center space-y-0.5"
                      style={{
                        borderColor:
                          idx === 0 ? "#facc15" : idx === 1 ? "#94a3b8" : "#fb923c",
                      }}
                    >
                      <div className="text-[10px] font-bold uppercase text-slate-300 truncate">
                        #{idx + 1} {s.game}
                      </div>
                      <div className="text-xs font-black text-[var(--eb-lime)]">
                        {Number(s.score).toLocaleString()}
                      </div>
                    </div>
                  ))}
              </div>
              {profile.best_scores.length > 3 && (
                <div className="grid grid-cols-2 gap-1.5 pt-1">
                  {[...profile.best_scores]
                    .sort((a, b) => b.score - a.score)
                    .slice(3)
                    .map((s) => (
                      <div
                        key={s.game}
                        className="flex items-center justify-between px-2.5 py-1 border border-[var(--eb-line)] bg-[var(--eb-bg)] text-xs font-mono"
                      >
                        <span className="uppercase text-slate-300 truncate">{s.game}</span>
                        <span className="font-bold text-[var(--eb-lime)]">{s.score}</span>
                      </div>
                    ))}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
