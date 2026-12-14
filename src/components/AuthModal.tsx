import React, { useEffect, useState } from "react";
import {
  Award,
  Check,
  Coins,
  Eye,
  Gem,
  Gift,
  Lock,
  LogIn,
  LogOut,
  Settings,
  Shield,
  Sparkles,
  UserPlus,
  X,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import {
  AVATAR_DEFINITIONS,
  AvatarIcon,
  RARITY_BORDER_COLORS,
  type AvatarItemDef,
} from "@/lib/avatars";
import { api, getLevels, unlockAvatar } from "@/lib/api";
import { LEVEL_TIERS, levelFromXp, xpForLevel } from "@/lib/levels";
import { previewTheme, useThemeMode } from "@/lib/themes";
import AdminPanel from "@/components/AdminPanel";
import LevelBadge from "@/components/LevelBadge";
import SkinPreview from "@/components/SkinPreview";
import { toast } from "@/components/ui/sonner";

function AuthForm({ onDone }: { onDone: () => void }) {
  const { login, register } = useAuth();
  const [mode, setMode] = useState<"login" | "register">("login");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    if (busy) return;
    setBusy(true);
    setErr("");
    try {
      if (mode === "login") await login(username.trim(), password);
      else await register(username.trim(), password);
      onDone();
    } catch (e: any) {
      setErr(e.message);
    }
    setBusy(false);
  };

  return (
    <div className="eb-auth-form">
      <div className="eb-auth-switch">
        <button
          className={mode === "login" ? "active" : ""}
          onClick={() => {
            setMode("login");
            setErr("");
          }}
          data-testid="auth-mode-login"
        >
          LOG IN
        </button>
        <button
          className={mode === "register" ? "active" : ""}
          onClick={() => {
            setMode("register");
            setErr("");
          }}
          data-testid="auth-mode-register"
        >
          SIGN UP
        </button>
      </div>
      <input
        className="eb-field"
        placeholder="username"
        maxLength={20}
        value={username}
        onChange={(e) => setUsername(e.target.value)}
        data-testid="auth-username"
      />
      <input
        className="eb-field"
        type="password"
        placeholder="password"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        onKeyDown={(e) => e.key === "Enter" && submit()}
        data-testid="auth-password"
      />
      {err && (
        <div className="eb-err" data-testid="auth-err">
          {err}
        </div>
      )}
      <button
        className="eb-btn"
        onClick={submit}
        disabled={busy}
        data-testid="auth-submit"
      >
        {mode === "login" ? (
          <>
            <LogIn size={14} /> LOG IN
          </>
        ) : (
          <>
            <UserPlus size={14} /> CREATE ACCOUNT
          </>
        )}
      </button>
      <p className="eb-auth-note">
        an account saves your coins, diamonds, level, skins and flashcards. 500 coins + 10 💎 free when
        you sign up.
      </p>
    </div>
  );
}

function AccountSettings({ onBack }: { onBack: () => void }) {
  const { user, changeUsername, changePassword } = useAuth();
  const [uname, setUname] = useState(user?.username || "");
  const [cur, setCur] = useState("");
  const [np, setNp] = useState("");
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");

  const saveName = async () => {
    setMsg("");
    setErr("");
    try {
      await changeUsername(uname.trim());
      setMsg("username updated ✦");
    } catch (e: any) {
      setErr(e.message);
    }
  };

  const savePass = async () => {
    setMsg("");
    setErr("");
    try {
      await changePassword(cur, np);
      setMsg("password updated ✦");
      setCur("");
      setNp("");
    } catch (e: any) {
      setErr(e.message);
    }
  };

  return (
    <div className="eb-auth-form" data-testid="account-settings">
      <div className="eb-settings-block">
        <label>USERNAME</label>
        <div className="eb-wall-form">
          <input
            className="eb-field"
            value={uname}
            maxLength={20}
            onChange={(e) => setUname(e.target.value)}
            data-testid="settings-username"
          />
          <button
            className="eb-btn"
            onClick={saveName}
            data-testid="settings-save-username"
          >
            <Check size={13} />
          </button>
        </div>
      </div>
      <div className="eb-settings-block">
        <label>CHANGE PASSWORD</label>
        <input
          className="eb-field"
          type="password"
          placeholder="current password"
          value={cur}
          onChange={(e) => setCur(e.target.value)}
          data-testid="settings-cur-pass"
        />
        <input
          className="eb-field"
          type="password"
          placeholder="new password (min 6)"
          value={np}
          onChange={(e) => setNp(e.target.value)}
          data-testid="settings-new-pass"
        />
        <button
          className="eb-btn"
          onClick={savePass}
          data-testid="settings-save-pass"
        >
          UPDATE PASSWORD
        </button>
      </div>
      {msg && <div className="eb-ok">{msg}</div>}
      {err && <div className="eb-err">{err}</div>}
      <button className="eb-toggle" onClick={onBack} data-testid="settings-back">
        BACK
      </button>
    </div>
  );
}

const RARITY_FILTERS = ["all", "free", "common", "rare", "epic", "legendary", "mythic"] as const;

interface LevelRewardRow {
  level: number;
  title: string;
  coins?: number;
  diamonds?: number;
  item_id?: string;
  item?: any;
}

function LevelsTab({ onDone }: { onDone: () => void }) {
  const { user, setUser, items } = useAuth();
  const mode = useThemeMode();
  const [rewards, setRewards] = useState<LevelRewardRow[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let alive = true;
    getLevels()
      .then((d) => {
        if (alive && Array.isArray(d?.rewards)) setRewards(d.rewards);
      })
      .catch(() => {})
      .finally(() => {
        if (alive) setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, []);

  if (!user) return null;

  const currentLevel = user.level ?? levelFromXp(user.xp || 0).level;

  const equipRewardItem = async (item: any) => {
    try {
      const updated = await api("/shop/equip", { method: "POST", body: { item_id: item.id } });
      setUser(updated);
      previewTheme(null);
      toast.success(`${item.name} equipped!`);
    } catch (e: any) {
      toast.error(e.message || "Could not equip reward");
    }
  };

  return (
    <div className="space-y-4" data-testid="profile-levels-tab">
      <div className="border border-[var(--eb-line)] bg-[var(--eb-black)] p-2.5 text-[11px] leading-relaxed" style={{ color: "var(--eb-dim)" }}>
        Earn XP automatically from arcade games, roulette, online versus matches, daily challenges, focus sessions, lucky blocks, and the pixel wall.
        Climb all the way to <b>Level 500</b> to unlock exclusive site themes, skins, diamonds, and legendary rank badges!
      </div>

      {/* Rank Badge Appearances */}
      <div className="space-y-2">
        <div className="text-[10px] font-bold tracking-wider uppercase flex items-center gap-1.5" style={{ color: "var(--eb-cyan)" }}>
          <Sparkles size={12} /> RANK APPEARANCE TIERS
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
          {LEVEL_TIERS.map((tier) => {
            const reached = currentLevel >= tier.minLevel;
            return (
              <div
                key={tier.id}
                className={`flex items-center justify-between gap-2 p-2 border ${
                  reached ? "border-[var(--eb-lime)]/60 bg-[var(--eb-surface)]" : "border-[var(--eb-line)] bg-[var(--eb-black)] opacity-75"
                }`}
              >
                <LevelBadge level={tier.minLevel} xp={xpForLevel(tier.minLevel)} size="sm" showTitle />
                <span className="text-[10px] text-right truncate" style={{ color: "var(--eb-dim)" }}>
                  {tier.desc}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Exclusive Level Milestone Rewards */}
      <div className="space-y-2">
        <div className="text-[10px] font-bold tracking-wider uppercase flex items-center gap-1.5" style={{ color: "var(--eb-cyan)" }}>
          <Award size={12} /> LEVEL REWARDS & EXCLUSIVE THEMES
        </div>

        {loading ? (
          <div className="text-xs eb-muted py-2">Loading rewards...</div>
        ) : (
          <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
            {rewards.map((rw) => {
              const unlocked = currentLevel >= rw.level;
              const rewardItem = rw.item || (rw.item_id ? items.find((i) => i.id === rw.item_id) : null);
              const isEquipped = rewardItem && user.equipped?.[rewardItem.slot] === rewardItem.id;
              const isTheme = rewardItem?.slot === "site";

              return (
                <div
                  key={rw.level}
                  className={`flex items-center justify-between gap-3 p-2.5 border ${
                    unlocked ? "border-[var(--eb-lime)] bg-[var(--eb-surface)]" : "border-[var(--eb-line)] bg-[var(--eb-black)] opacity-80"
                  }`}
                  data-testid={`level-reward-${rw.level}`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    {rewardItem && (
                      <div className="w-11 shrink-0">
                        <SkinPreview item={rewardItem} mode={mode} mini />
                      </div>
                    )}
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <LevelBadge level={rw.level} xp={xpForLevel(rw.level)} size="sm" />
                        <span className="text-xs font-bold truncate" style={{ color: "var(--eb-white)" }}>
                          {rw.title}
                        </span>
                      </div>
                      <div className="flex items-center gap-2.5 mt-1 text-[10px]" style={{ color: "var(--eb-dim)" }}>
                        {rw.coins && <span style={{ color: "var(--eb-lime)" }}>+{rw.coins.toLocaleString()} coins</span>}
                        {rw.diamonds && <span style={{ color: "var(--eb-cyan)" }}>+{rw.diamonds} 💎</span>}
                        {rewardItem && (
                          <span className="uppercase">
                            {isTheme ? "Exclusive Site Theme" : `Exclusive ${rewardItem.slot.replace("_", " ")}`}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    {isTheme && (
                      <button
                        type="button"
                        className="eb-icon-btn"
                        title="Preview exclusive theme"
                        onClick={() => {
                          previewTheme(rewardItem.id);
                          onDone();
                        }}
                      >
                        <Eye size={13} />
                      </button>
                    )}
                    {unlocked ? (
                      rewardItem ? (
                        isEquipped ? (
                          <span className="eb-ok text-[10px]">
                            <Check size={12} /> ON
                          </span>
                        ) : (
                          <button
                            type="button"
                            className="eb-btn eb-btn-sm"
                            onClick={() => equipRewardItem(rewardItem)}
                            data-testid={`level-equip-${rw.level}`}
                          >
                            EQUIP
                          </button>
                        )
                      ) : (
                        <span className="eb-ok text-[10px]">
                          <Check size={12} /> UNLOCKED
                        </span>
                      )
                    ) : (
                      <span className="text-[10px] inline-flex items-center gap-1" style={{ color: "var(--eb-faint)" }}>
                        <Lock size={11} /> LV.{rw.level}
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

function Account({
  onDone,
  onAdmin,
  onSettings,
}: {
  onDone: () => void;
  onAdmin: () => void;
  onSettings: () => void;
}) {
  const { user, setUser, logout, claimDaily, setAvatar } = useAuth();
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");
  const [rarityFilter, setRarityFilter] = useState<string>("all");
  const [busyAvatar, setBusyAvatar] = useState<string | null>(null);
  const [profileTab, setProfileTab] = useState<"overview" | "levels">("overview");

  if (!user) return null;

  const unlockedSet = new Set(user.unlocked_avatars || []);
  const userLevel = user.level ?? levelFromXp(user.xp || 0).level;

  const claim = async () => {
    setMsg("");
    setErr("");
    try {
      const a = await claimDaily();
      setMsg(`+${a} coins & +75 XP. see you tomorrow.`);
    } catch (e: any) {
      setErr(e.message);
    }
  };

  const handleAvatarClick = async (av: AvatarItemDef) => {
    setMsg("");
    setErr("");
    const isUnlocked = Boolean(av.free || unlockedSet.has(av.id));
    if (isUnlocked) {
      try {
        await setAvatar(av.id);
        setMsg(`Equipped ${av.name} avatar`);
      } catch (e: any) {
        setErr(e.message);
      }
      return;
    }

    setBusyAvatar(av.id);
    try {
      const res = await unlockAvatar(av.id);
      if (res.user) setUser(res.user);
      await setAvatar(av.id);
      setMsg(`Unlocked & equipped ${av.name} (${av.rarity.toUpperCase()})!`);
    } catch (e: any) {
      setErr(e.message);
    } finally {
      setBusyAvatar(null);
    }
  };

  const shownAvatars = AVATAR_DEFINITIONS.filter((av) => {
    if (rarityFilter === "all") return true;
    if (rarityFilter === "free") return Boolean(av.free);
    return av.rarity === rarityFilter;
  });

  return (
    <div className="eb-auth-form" data-testid="account-panel">
      <div className="eb-acc-head">
        <span className="eb-acc-avatar">
          <AvatarIcon name={user.avatar} size={30} />
        </span>
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div className="eb-acc-name flex items-center gap-1.5">
              ★ {user.username}
              {user.is_admin && <Shield size={16} />}
            </div>
          </div>
          <div className="mt-1.5">
            <LevelBadge
              level={userLevel}
              xp={user.xp || 0}
              size="lg"
              showTitle
              showProgress
              testid="profile-level-badge"
            />
          </div>
          <div className="flex items-center gap-3 flex-wrap mt-2">
            <div className="eb-acc-coins">
              <Coins size={15} /> <b data-testid="account-coins">{user.coins.toLocaleString()}</b> coins
            </div>
            <div className="eb-acc-coins" style={{ color: "var(--eb-cyan)" }}>
              <Gem size={14} /> <b data-testid="account-diamonds">{(user.diamonds ?? 10).toLocaleString()}</b> diamonds
            </div>
          </div>
        </div>
      </div>

      <div className="eb-auth-switch">
        <button
          type="button"
          className={profileTab === "overview" ? "active" : ""}
          onClick={() => setProfileTab("overview")}
          data-testid="profile-tab-overview"
        >
          AVATARS & DAILY
        </button>
        <button
          type="button"
          className={profileTab === "levels" ? "active" : ""}
          onClick={() => setProfileTab("levels")}
          data-testid="profile-tab-levels"
        >
          LEVELS & REWARDS
        </button>
      </div>

      {profileTab === "levels" ? (
        <LevelsTab onDone={onDone} />
      ) : (
        <>
          <div className="eb-avatar-picker" data-testid="avatar-picker">
            <div className="flex items-center justify-between gap-2 mb-1.5">
              <label className="m-0">PROFILE ICONS ({AVATAR_DEFINITIONS.length} TOTAL)</label>
              <span className="text-[10px]" style={{ color: "var(--eb-faint)" }}>
                unlock rarities with diamonds
              </span>
            </div>

            <div className="eb-chips mb-2">
              {RARITY_FILTERS.map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => setRarityFilter(r)}
                  className={`eb-chip-btn ${rarityFilter === r ? "on" : ""}`}
                >
                  {r}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-5 sm:grid-cols-6 gap-1.5 max-h-52 overflow-y-auto pr-1 py-0.5">
              {shownAvatars.map((av) => {
                const isUnlocked = Boolean(av.free || unlockedSet.has(av.id));
                const isEquipped = user.avatar === av.id || (user.avatar === "bot" && av.id === "robot");
                const borderCls = RARITY_BORDER_COLORS[av.rarity] || RARITY_BORDER_COLORS.common;
                return (
                  <button
                    key={av.id}
                    type="button"
                    disabled={busyAvatar === av.id}
                    onClick={() => handleAvatarClick(av)}
                    data-testid={`avatar-${av.id}`}
                    title={`${av.name} (${av.rarity.toUpperCase()})${isUnlocked ? "" : ` · Unlock for ${av.price_diamonds} diamonds`}`}
                    className={`relative flex flex-col items-center justify-center p-2 border transition hover:scale-105 ${borderCls} ${
                      !isUnlocked ? "opacity-75" : ""
                    }`}
                    style={{
                      borderRadius: "var(--eb-radius-btn)",
                      boxShadow: isEquipped ? "0 0 0 2px var(--eb-lime)" : undefined,
                    }}
                  >
                    <AvatarIcon name={av.id} size={18} />
                    <span className="text-[9px] truncate w-full text-center mt-1 opacity-85">
                      {av.name.split(" ")[0]}
                    </span>
                    {!isUnlocked ? (
                      <span
                        className="mt-0.5 inline-flex items-center gap-0.5 text-[9px] font-bold"
                        style={{ color: "var(--eb-cyan)" }}
                      >
                        <Lock size={8} /> {av.price_diamonds}
                      </span>
                    ) : (
                      <span className="mt-0.5 text-[8px] uppercase opacity-70">
                        {isEquipped ? "ON" : av.free ? "FREE" : av.rarity.slice(0, 4)}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          <button className="eb-btn" onClick={claim} data-testid="claim-daily">
            <Gift size={14} /> CLAIM DAILY 200
          </button>
          {msg && (
            <div className="eb-ok" data-testid="daily-msg">
              {msg}
            </div>
          )}
          {err && (
            <div className="eb-err" data-testid="daily-err">
              {err}
            </div>
          )}
        </>
      )}

      <button
        className="eb-toggle"
        onClick={onSettings}
        data-testid="open-settings"
      >
        <Settings size={13} /> ACCOUNT SETTINGS
      </button>
      {user.is_admin && (
        <button
          className="eb-btn eb-admin-open"
          onClick={onAdmin}
          data-testid="open-admin"
        >
          <Shield size={14} /> ADMIN PANEL
        </button>
      )}
      <button
        className="eb-toggle"
        onClick={() => {
          logout();
          onDone();
        }}
        data-testid="logout-btn"
      >
        <LogOut size={13} /> LOG OUT
      </button>
    </div>
  );
}

export default function AuthModal({ onClose }: { onClose: () => void }) {
  const { user } = useAuth();
  const [view, setView] = useState<"main" | "settings" | "admin">("main");

  if (view === "admin") return <AdminPanel onClose={() => setView("main")} />;

  return (
    <div className="eb-modal-back" onClick={onClose} data-testid="auth-modal">
      <div
        className={`eb-modal ${user && view === "main" ? "eb-account-modal" : ""}`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="eb-header">
          <div className="eb-title">
            {user ? (view === "settings" ? "SETTINGS" : "YOUR ACCOUNT") : "ACCOUNT"}
          </div>
          <button className="eb-icon" onClick={onClose} data-testid="auth-close">
            <X size={16} />
          </button>
        </div>
        <div className="eb-modal-body">
          {!user && <AuthForm onDone={onClose} />}
          {user && view === "main" && (
            <Account
              onDone={onClose}
              onAdmin={() => setView("admin")}
              onSettings={() => setView("settings")}
            />
          )}
          {user && view === "settings" && (
            <AccountSettings onBack={() => setView("main")} />
          )}
        </div>
      </div>
    </div>
  );
}
