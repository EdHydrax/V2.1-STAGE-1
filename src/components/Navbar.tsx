import React from "react";
import { Coins, Contrast, Gem, LogIn, Moon, Snowflake, Sun, Volume2, VolumeX } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { AvatarIcon } from "@/lib/avatars";
import { api } from "@/lib/api";
import { previewTheme, setMode, usePreview, useThemeMode } from "@/lib/themes";
import {
  clearClientSlotOverride,
  getEffectiveCoins,
  getEffectiveDiamonds,
  useClientCosmetics,
} from "@/lib/clientCosmetics";
import A11yMenu from "@/components/A11yMenu";
import LevelBadge from "@/components/LevelBadge";

const MODES: [string, React.ComponentType<{ size?: number }>, string][] = [
  ["auto", Contrast, "Theme default"],
  ["dark", Moon, "Dark mode"],
  ["light", Sun, "Light mode"],
];

export function ModeToggle() {
  const mode = useThemeMode();
  return (
    <div className="eb-mode" role="group" aria-label="Light or dark mode" data-testid="mode-toggle">
      {MODES.map(([id, Icon, label]) => (
        <button
          key={id}
          className={mode === id ? "on" : ""}
          onClick={() => setMode(id)}
          title={label}
          aria-label={label}
          aria-pressed={mode === id}
          data-testid={`mode-${id}`}
        >
          <Icon size={14} />
        </button>
      ))}
    </div>
  );
}

export default function Navbar({
  tabs,
  tab,
  onTab,
  soundOn,
  onToggleSound,
  sfx,
  onAccount,
}: {
  tabs: [string, string, React.ComponentType<{ size?: number }>][];
  tab: string;
  onTab: (id: string) => void;
  soundOn: boolean;
  onToggleSound: () => void;
  sfx: { click: () => void; hover: () => void };
  onAccount: () => void;
}) {
  const { user, setUser } = useAuth();
  const cosmetics = useClientCosmetics();
  const preview = usePreview();
  const christmasActive = (preview || cosmetics.equipped.site || user?.equipped?.site) === "site_christmas";

  const toggleChristmas = async () => {
    sfx.click();
    if (user) {
      const nextId = user.equipped?.site === "site_christmas" ? "site_default" : "site_christmas";
      if (preview) previewTheme(null);
      clearClientSlotOverride("site");
      try {
        const updated = await api("/shop/equip", {
          method: "POST",
          body: { item_id: nextId },
        });
        setUser(updated);
      } catch {
        previewTheme(christmasActive ? null : "site_christmas");
      }
    } else {
      previewTheme(preview === "site_christmas" ? null : "site_christmas");
    }
  };

  const displayCoins = getEffectiveCoins(user?.coins);
  const displayDiamonds = getEffectiveDiamonds(user?.diamonds);

  return (
    <nav className="eb-nav eb-nav2" data-testid="navbar">
      <div className="eb-nav-top">
        <button
          className="eb-nav-logo"
          onClick={() => {
            sfx.click();
            onTab("home");
          }}
          onMouseEnter={sfx.hover}
          data-testid="nav-logo"
        >
          edwardlongiscool<span className="eb-blink">_</span>
        </button>

        <div className="eb-nav-tools">
          <ModeToggle />
          <button
            data-testid="christmas-toggle"
            className={`eb-sound ${christmasActive ? "on" : ""}`}
            onClick={toggleChristmas}
            title={christmasActive ? "Disable Christmas theme" : "Enable Christmas Wonderland theme"}
            aria-label="Toggle Christmas theme"
            aria-pressed={christmasActive}
          >
            <Snowflake size={15} />
          </button>
          <button
            data-testid="sound-toggle"
            className={`eb-sound ${soundOn ? "on" : ""}`}
            onClick={onToggleSound}
            title="Toggle sound"
            aria-label="Toggle sound"
          >
            {soundOn ? <Volume2 size={15} /> : <VolumeX size={15} />}
          </button>
          <A11yMenu />
          {user ? (
            <button className="eb-account" onClick={onAccount} data-testid="account-chip">
              <span className="eb-nav-avatar">
                <AvatarIcon name={user.avatar} size={14} />
              </span>
              <span className="eb-account-name">{user.username}</span>
              <LevelBadge level={user.level} xp={user.xp} size="sm" testid="nav-level" />
              <span className="eb-coin-pill" data-testid="nav-coins">
                <Coins size={12} /> {displayCoins.toLocaleString()}
              </span>
              <span
                className="eb-coin-pill"
                style={{ color: "var(--eb-cyan)", borderColor: "var(--eb-cyan)" }}
                data-testid="nav-diamonds"
                title="Diamonds (Used for Bundles, The Diamond Vault crate & rare avatars)"
              >
                <Gem size={12} /> {displayDiamonds.toLocaleString()}
              </span>
            </button>
          ) : (
            <button className="eb-account" onClick={onAccount} data-testid="login-btn">
              <LogIn size={13} /> LOG IN
            </button>
          )}
        </div>
      </div>

      <div className="eb-nav-links" data-testid="tabs">
        {tabs.map(([id, label, Icon]) => (
          <button
            key={id}
            data-testid={`tab-${id}`}
            className={`eb-nav-link ${tab === id ? "active" : ""}`}
            onClick={() => {
              sfx.click();
              onTab(id);
            }}
            onMouseEnter={sfx.hover}
          >
            <Icon size={14} /> <span>{label}</span>
          </button>
        ))}
      </div>
    </nav>
  );
}
