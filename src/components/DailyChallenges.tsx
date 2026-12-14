import { useEffect, useState } from "react";
import {
  Award,
  CalendarDays,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Coins,
  Gamepad2,
  Gem,
  Palette,
  Play,
  Sparkles,
  Target,
} from "lucide-react";
import { toast } from "@/components/ui/sonner";
import { api, getChallenges, claimChallenge } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import SkinPreview from "@/components/SkinPreview";
import { useThemeMode } from "@/lib/themes";

interface Challenge {
  id: string;
  title: string;
  desc: string;
  category: "arcade" | "versus" | "community";
  scope?: "daily" | "weekly";
  target: number;
  reward_coins: number;
  reward_diamonds: number;
}

interface GameChallenge {
  id: string;
  game: string;
  title: string;
  desc: string;
  metric: "runs" | "score" | "wins";
  target: number;
  reward_coins: number;
  reward_diamonds: number;
  reward_xp: number;
  reward_item_id?: string;
  reward_item?: any;
}

interface GameChallengeGroup {
  game: string;
  label: string;
  tag: string;
  challenges: GameChallenge[];
}

interface ChallengesResponse {
  challenges: Challenge[];
  weekly_challenges?: Challenge[];
  game_challenges?: GameChallengeGroup[];
  completed: string[];
  progress: Record<string, number>;
  diamonds: number;
}

export default function DailyChallenges({
  onTab,
  onLogin,
  showWeekly = false,
}: {
  onTab?: (id: string) => void;
  onLogin?: () => void;
  showWeekly?: boolean;
}) {
  const { user, setUser } = useAuth();
  const mode = useThemeMode();
  const [data, setData] = useState<ChallengesResponse | null>(null);
  const [claiming, setClaiming] = useState<string | null>(null);
  const [equippingId, setEquippingId] = useState<string | null>(null);
  const [view, setView] = useState<"all" | "daily" | "weekly" | "games">("all");
  const [selectedGame, setSelectedGame] = useState<string | null>(null);

  const load = () => {
    getChallenges()
      .then((d) => setData(d))
      .catch(() => {});
  };

  useEffect(() => {
    load();
  }, [user]);

  const handleClaim = async (ch: { id: string; reward_coins: number; reward_diamonds: number }) => {
    if (!user) {
      onLogin?.();
      return;
    }

    setClaiming(ch.id);
    try {
      const res = await claimChallenge(ch.id);
      const itemText = res?.unlocked_item ? ` & unlocked "${res.unlocked_item.name}"!` : "!";
      toast.success(`Claimed +${ch.reward_coins} Coins & +${ch.reward_diamonds} Diamonds${itemText}`);
      if (res.user) setUser(res.user);
      load();
    } catch (e: any) {
      toast.error(e.message || "Failed to claim reward");
    } finally {
      setClaiming(null);
    }
  };

  const handleEquip = async (item: any) => {
    if (!user) {
      onLogin?.();
      return;
    }
    setEquippingId(item.id);
    try {
      const u = await api("/shop/equip", { method: "POST", body: { item_id: item.id } });
      setUser(u);
      toast.success(`Equipped ${item.name}!`);
    } catch (e: any) {
      toast.error(e.message || "Could not equip cosmetic");
    } finally {
      setEquippingId(null);
    }
  };

  if (!data || !data.challenges || data.challenges.length === 0) return null;

  const weekly = data.weekly_challenges || [];
  const gameGroups = data.game_challenges || [];
  const activeGroup = selectedGame ? gameGroups.find((g) => g.game === selectedGame) || null : null;

  const renderGrid = (list: Challenge[]) => (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
      {list.map((ch) => {
        const isDone = data.completed?.includes(ch.id);
        const currentProg = Math.min(ch.target, data.progress?.[ch.id] || 0);
        const percent = Math.min(100, Math.round((currentProg / ch.target) * 100));
        const canClaim = !isDone && currentProg >= ch.target;

        return (
          <div
            key={ch.id}
            className="eb-panel flex flex-col justify-between gap-4"
            style={{
              padding: 18,
              borderColor: isDone
                ? "var(--eb-lime)"
                : canClaim
                ? "var(--eb-cyan)"
                : ch.scope === "weekly"
                ? "rgba(250, 204, 21, 0.55)"
                : "var(--eb-border)",
              opacity: isDone ? 0.85 : 1,
              boxShadow: canClaim ? "var(--eb-shadow-sm)" : undefined,
            }}
          >
            <div>
              <div className="flex items-center justify-between gap-2 mb-3">
                <div className="flex items-center gap-1.5">
                  <span className="eb-tag">{ch.category}</span>
                  {ch.scope === "weekly" && (
                    <span
                      className="eb-tag"
                      style={{ color: "#facc15", borderColor: "rgba(250,204,21,0.7)" }}
                    >
                      weekly
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-3 text-xs font-bold">
                  <span className="inline-flex items-center gap-1" style={{ color: "var(--eb-lime)" }}>
                    <Coins size={13} /> +{ch.reward_coins}
                  </span>
                  <span className="inline-flex items-center gap-1" style={{ color: "var(--eb-cyan)" }}>
                    <Gem size={13} /> +{ch.reward_diamonds}
                  </span>
                </div>
              </div>

              <h3
                className="text-base font-bold mb-1"
                style={{
                  color: "var(--eb-white)",
                  fontFamily: "var(--eb-font-display)",
                  fontSize: 24,
                  lineHeight: 1.05,
                }}
              >
                {ch.title}
              </h3>
              <p className="text-xs mb-2" style={{ color: "var(--eb-dim)", margin: 0 }}>
                {ch.desc}
              </p>
            </div>

            <div className="flex flex-col gap-3">
              <div>
                <div
                  className="flex justify-between text-[11px] mb-1.5"
                  style={{ color: "var(--eb-faint)" }}
                >
                  <span>PROGRESS</span>
                  <span className="font-bold" style={{ color: "var(--eb-white)" }}>
                    {currentProg} / {ch.target}
                  </span>
                </div>
                <div className="eb-bar">
                  <i
                    style={{
                      width: `${percent}%`,
                      background: isDone ? "var(--eb-lime)" : canClaim ? "var(--eb-cyan)" : undefined,
                    }}
                  />
                </div>
              </div>

              {isDone ? (
                <div
                  className="eb-ok justify-center py-2 text-xs font-bold"
                  style={{
                    border: "var(--eb-bw2) solid var(--eb-lime)",
                    background: "var(--eb-surface-2)",
                    borderRadius: "var(--eb-radius-btn)",
                  }}
                >
                  <CheckCircle2 size={14} /> COMPLETED
                </div>
              ) : canClaim ? (
                <button
                  onClick={() => handleClaim(ch)}
                  disabled={claiming === ch.id}
                  className="eb-btn w-full justify-center"
                >
                  <Award size={14} /> {claiming === ch.id ? "CLAIMING..." : "CLAIM REWARDS"}
                </button>
              ) : (
                <button
                  type="button"
                  className="eb-toggle w-full justify-center"
                  onClick={() =>
                    onTab?.(
                      ch.category === "versus"
                        ? "versus"
                        : ch.category === "community"
                        ? ch.desc.toLowerCase().includes("crate")
                          ? "crates"
                          : "lottery"
                        : "games"
                    )
                  }
                >
                  IN PROGRESS ({percent}%)
                </button>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );

  return (
    <section className="eb-section" data-testid="section-challenges">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 mb-4">
        <div>
          <h2 className="eb-h2 flex items-center gap-2">
            {showWeekly ? (
              <>
                <Target size={22} style={{ color: "var(--eb-cyan)" }} /> CHALLENGES
              </>
            ) : (
              <>
                <Sparkles size={22} style={{ color: "var(--eb-cyan)" }} /> DAILY MISSIONS &amp; DIAMONDS
              </>
            )}
          </h2>
          <p className="eb-section-sub">
            {showWeekly
              ? "complete daily, weekly, and per-game challenges to earn coins, diamonds, and exclusive game cosmetics."
              : "complete daily tasks to earn coins and diamonds, or open the Challenges tab for all 22 game cosmetic ladders."}
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {showWeekly ? (
            <div className="flex items-center gap-1 border border-[var(--eb-line)] p-0.5 rounded">
              {(["all", "daily", "weekly", "games"] as const).map((k) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => setView(k)}
                  className={`px-2.5 py-1 text-[11px] font-bold uppercase cursor-pointer rounded-sm transition-colors ${
                    view === k
                      ? "bg-[var(--eb-cyan)] text-[#0a0c10]"
                      : "text-white/75 hover:text-white"
                  }`}
                  data-testid={`challenges-filter-${k}`}
                >
                  {k === "games" ? "BY GAME" : k}
                </button>
              ))}
            </div>
          ) : (
            <button
              type="button"
              onClick={() => onTab?.("challenges")}
              className="eb-btn eb-btn-sm"
              data-testid="home-open-game-challenges"
            >
              <Palette size={13} /> GAME COSMETIC CHALLENGES
            </button>
          )}
          <div
            className="eb-shop-bar"
            style={{ padding: "8px 14px", borderColor: "var(--eb-cyan)", marginBottom: 0 }}
          >
            <span className="eb-acc-coins" style={{ color: "var(--eb-cyan)", fontSize: 13 }}>
              <Gem size={15} />
              <b>{(user?.diamonds ?? 10).toLocaleString()}</b> diamonds
            </span>
          </div>
        </div>
      </div>

      {(!showWeekly || view === "all" || view === "daily") && (
        <div className={showWeekly ? "mb-8" : ""}>
          {showWeekly && (
            <h3 className="text-sm font-bold tracking-wider uppercase mb-3 flex items-center gap-2" style={{ color: "var(--eb-cyan)" }}>
              <Sparkles size={15} /> DAILY CHALLENGES
            </h3>
          )}
          {renderGrid(data.challenges)}
        </div>
      )}

      {showWeekly && (view === "all" || view === "weekly") && weekly.length > 0 && (
        <div className="mb-8">
          <h3 className="text-sm font-bold tracking-wider uppercase mb-3 flex items-center gap-2" style={{ color: "#facc15" }}>
            <CalendarDays size={15} /> WEEKLY CHALLENGES
          </h3>
          {renderGrid(weekly)}
        </div>
      )}

      {showWeekly && (view === "all" || view === "games") && gameGroups.length > 0 && (
        <div className="mt-2" data-testid="game-challenges-section">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <div>
              <h3 className="text-sm font-bold tracking-wider uppercase flex items-center gap-2" style={{ color: "var(--eb-lime)" }}>
                <Gamepad2 size={16} /> GAME CHALLENGES &amp; CUSTOM COSMETICS
              </h3>
              <p className="text-xs font-mono text-[var(--eb-dim)] m-0 mt-0.5">
                pick a game button below to expand its 3 challenges and exclusive custom cosmetic rewards.
              </p>
            </div>
            {selectedGame && (
              <button
                type="button"
                onClick={() => setSelectedGame(null)}
                className="eb-toggle text-[11px]"
                data-testid="game-challenges-collapse"
              >
                <ChevronUp size={13} /> CLOSE PANEL
              </button>
            )}
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2" data-testid="game-challenge-buttons">
            {gameGroups.map((grp) => {
              const isOpen = selectedGame === grp.game;
              const doneCount = grp.challenges.filter((c) => data.completed?.includes(c.id)).length;
              const hasReady = grp.challenges.some(
                (c) => !data.completed?.includes(c.id) && (data.progress?.[c.id] || 0) >= c.target
              );
              const allDone = doneCount === grp.challenges.length;

              return (
                <button
                  key={grp.game}
                  type="button"
                  onClick={() => setSelectedGame((cur) => (cur === grp.game ? null : grp.game))}
                  className={`p-2.5 border text-left transition-all cursor-pointer flex flex-col justify-between gap-1.5 ${
                    isOpen
                      ? "border-[var(--eb-lime)] bg-[var(--eb-lime)] text-[#0a0c10]"
                      : hasReady
                      ? "border-[var(--eb-cyan)] bg-[var(--eb-surface)] text-white"
                      : allDone
                      ? "border-[var(--eb-lime)]/60 bg-[var(--eb-surface)] text-white"
                      : "border-[var(--eb-line)] bg-[var(--eb-surface)] text-[var(--eb-dim)] hover:border-[var(--eb-cyan)] hover:text-white"
                  }`}
                  style={{ borderRadius: "var(--eb-radius-btn)" }}
                  data-testid={`game-challenge-btn-${grp.game}`}
                >
                  <div className="flex items-center justify-between gap-1 w-full">
                    <span className="text-[11px] font-bold uppercase tracking-wide truncate">
                      {grp.label}
                    </span>
                    {isOpen ? (
                      <ChevronUp size={13} className="shrink-0" />
                    ) : (
                      <ChevronDown size={13} className="shrink-0 opacity-70" />
                    )}
                  </div>
                  <div className="flex items-center justify-between gap-1 text-[10px] font-mono w-full">
                    <span style={{ opacity: isOpen ? 0.9 : 0.75 }}>
                      {doneCount}/{grp.challenges.length} DONE
                    </span>
                    {hasReady ? (
                      <span
                        className="px-1.5 py-0.2 font-bold uppercase"
                        style={{
                          background: isOpen ? "#0a0c10" : "var(--eb-cyan)",
                          color: isOpen ? "var(--eb-cyan)" : "#0a0c10",
                          fontSize: 9,
                        }}
                      >
                        CLAIM!
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-0.5 opacity-80">
                        <Palette size={10} /> 2
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>

          {activeGroup && (
            <div
              className="mt-4 eb-panel p-4 border-2 space-y-4"
              style={{
                borderColor: "var(--eb-cyan)",
                backgroundColor: "var(--eb-surface, #121216)",
              }}
              data-testid={`game-challenge-panel-${activeGroup.game}`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[var(--eb-line)]">
                <div className="flex items-center gap-2.5 flex-wrap">
                  <span
                    className="text-xl font-bold uppercase"
                    style={{ fontFamily: "var(--eb-font-display)", color: "var(--eb-lime)" }}
                  >
                    {activeGroup.label} CHALLENGES
                  </span>
                  <span className="eb-tag">{activeGroup.tag}</span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onTab?.(`games:${activeGroup.game}`)}
                    className="eb-btn eb-btn-sm"
                    data-testid={`game-challenge-play-${activeGroup.game}`}
                  >
                    <Play size={12} /> PLAY {activeGroup.label.toUpperCase()}
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedGame(null)}
                    className="eb-toggle text-[11px]"
                  >
                    CLOSE
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {activeGroup.challenges.map((ch) => {
                  const isDone = data.completed?.includes(ch.id);
                  const currentProg = Math.min(ch.target, data.progress?.[ch.id] || 0);
                  const percent = Math.min(100, Math.round((currentProg / ch.target) * 100));
                  const canClaim = !isDone && currentProg >= ch.target;
                  const rewardItem = ch.reward_item;
                  const ownsReward = Boolean(
                    rewardItem && (user?.inventory || []).includes(rewardItem.id)
                  );
                  const isEquipped = Boolean(
                    rewardItem && user?.equipped?.[rewardItem.slot] === rewardItem.id
                  );

                  return (
                    <div
                      key={ch.id}
                      className="border p-3.5 flex flex-col justify-between gap-3"
                      style={{
                        borderColor: isDone
                          ? "var(--eb-lime)"
                          : canClaim
                          ? "var(--eb-cyan)"
                          : "var(--eb-line)",
                        backgroundColor: "var(--eb-surface-2, #090a0d)",
                      }}
                      data-testid={`game-challenge-card-${ch.id}`}
                    >
                      <div className="space-y-2">
                        <div className="flex items-center justify-between gap-2 text-[11px] font-bold">
                          <span className="eb-tag">{ch.metric.toUpperCase()}</span>
                          <div className="flex items-center gap-2.5">
                            <span className="inline-flex items-center gap-1 text-[var(--eb-lime)]">
                              <Coins size={12} /> +{ch.reward_coins}
                            </span>
                            <span className="inline-flex items-center gap-1 text-[var(--eb-cyan)]">
                              <Gem size={12} /> +{ch.reward_diamonds}
                            </span>
                          </div>
                        </div>

                        <div
                          className="font-bold text-white"
                          style={{ fontFamily: "var(--eb-font-display)", fontSize: 22, lineHeight: 1.05 }}
                        >
                          {ch.title}
                        </div>
                        <p className="text-xs text-[var(--eb-dim)] m-0">{ch.desc}</p>

                        {rewardItem && (
                          <div className="p-2 border border-[var(--eb-line)] bg-[var(--eb-surface)] space-y-1.5">
                            <div className="text-[10px] font-mono font-bold text-[#7dd3fc] flex items-center justify-between gap-1">
                              <span className="flex items-center gap-1">
                                <Palette size={11} /> CUSTOM COSMETIC REWARD
                              </span>
                            </div>
                            <div className="flex items-center gap-2.5">
                              <div className="w-24 shrink-0">
                                <SkinPreview item={rewardItem} mode={mode} />
                              </div>
                              <div className="min-w-0">
                                <div className="text-xs font-bold text-white truncate">
                                  {rewardItem.name}
                                </div>
                                <div className="text-[10px] font-mono text-[var(--eb-dim)]">
                                  +{ch.reward_xp} XP
                                </div>
                              </div>
                            </div>
                          </div>
                        )}
                      </div>

                      <div className="space-y-2.5">
                        <div>
                          <div className="flex justify-between text-[11px] mb-1 text-[var(--eb-faint)]">
                            <span>PROGRESS</span>
                            <span className="font-bold text-white">
                              {currentProg} / {ch.target}
                            </span>
                          </div>
                          <div className="eb-bar">
                            <i
                              style={{
                                width: `${percent}%`,
                                background: isDone
                                  ? "var(--eb-lime)"
                                  : canClaim
                                  ? "var(--eb-cyan)"
                                  : undefined,
                              }}
                            />
                          </div>
                        </div>

                        {isDone ? (
                          rewardItem && ownsReward ? (
                            isEquipped ? (
                              <div className="eb-ok justify-center py-1.5 text-xs font-bold border border-[var(--eb-lime)]">
                                <Check size={13} /> UNLOCKED &amp; EQUIPPED
                              </div>
                            ) : (
                              <button
                                type="button"
                                onClick={() => handleEquip(rewardItem)}
                                disabled={equippingId === rewardItem.id}
                                className="eb-btn eb-btn-sm w-full justify-center"
                                data-testid={`equip-reward-${rewardItem.id}`}
                              >
                                <Palette size={12} />{" "}
                                {equippingId === rewardItem.id ? "EQUIPPING..." : "EQUIP COSMETIC"}
                              </button>
                            )
                          ) : (
                            <div className="eb-ok justify-center py-1.5 text-xs font-bold border border-[var(--eb-lime)]">
                              <CheckCircle2 size={13} /> COMPLETED
                            </div>
                          )
                        ) : canClaim ? (
                          <button
                            type="button"
                            onClick={() => handleClaim(ch)}
                            disabled={claiming === ch.id}
                            className="eb-btn w-full justify-center"
                            data-testid={`claim-game-challenge-${ch.id}`}
                          >
                            <Award size={14} />{" "}
                            {claiming === ch.id ? "CLAIMING..." : "CLAIM REWARD"}
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => onTab?.(`games:${activeGroup.game}`)}
                            className="eb-toggle w-full justify-center text-xs"
                          >
                            <Play size={12} /> PLAY TO UNLOCK ({percent}%)
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
