import React from "react";
import {
  Backpack,
  BookOpen,
  Box,
  Flame,
  Gamepad2,
  GraduationCap,
  Mail,
  Palette,
  Sparkles,
  Timer,
  Trophy,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { DEFAULT_THEME, STYLE_LABELS, themeDef, usePreview, useThemeMode } from "@/lib/themes";
import { focusStats, loadFocus } from "@/lib/focusStore";
import ThemePreview from "@/components/ThemePreview";

function DeckTile({
  icon: Icon,
  title,
  value,
  sub,
  onClick,
  testid,
  delay,
}: {
  icon: React.ComponentType<{ size?: number }>;
  title: string;
  value: string;
  sub: string;
  onClick: () => void;
  testid: string;
  delay: number;
}) {
  return (
    <button
      className="eb-deck-tile"
      onClick={onClick}
      data-testid={testid}
      style={{ animationDelay: `${delay}ms` }}
    >
      <span className="eb-deck-ico">
        <Icon size={18} />
      </span>
      <span className="eb-deck-title">{title}</span>
      <b className="eb-deck-val">{value}</b>
      <small>{sub}</small>
    </button>
  );
}

function ControlDeck({ onTab }: { onTab: (id: string) => void }) {
  const { user, items } = useAuth();
  const mode = useThemeMode();
  const preview = usePreview();
  const themeId = preview || user?.equipped?.site || DEFAULT_THEME;
  const def = themeDef(themeId, items);
  const themeName = items.find((i: any) => i.id === themeId)?.name || "Default Y2K";
  const owned = user
    ? items.filter((i: any) => (i.price === 0 && !i.crate_only) || user.inventory.includes(i.id)).length
    : 0;
  const stats = focusStats(loadFocus().history);
  const themeCount = items.filter((i: any) => i.slot === "site").length;

  return (
    <div className="eb-cdeck" data-testid="control-deck">
      <div className="eb-deck-theme" style={{ animationDelay: "60ms" }}>
        <div className="eb-deck-theme-head">
          <Palette size={14} /> {preview ? "PREVIEWING" : "NOW WEARING"}
        </div>
        <ThemePreview def={def} mode={mode} big={true} testid="deck-theme-preview" />
        <div className="eb-deck-theme-name" data-testid="deck-theme-name">
          {themeName}
        </div>
        <small>
          {STYLE_LABELS[def.style]} · {themeCount} themes to collect
        </small>
      </div>
      <DeckTile
        icon={Box}
        title="LUCKY BLOCKS"
        value="7 crates"
        sub="coins & diamond vaults"
        onClick={() => onTab("crates")}
        testid="deck-crates"
        delay={120}
      />
      <DeckTile
        icon={Backpack}
        title="LOCKER"
        value={user ? `${owned} items` : "log in"}
        sub="everything you own"
        onClick={() => onTab("locker")}
        testid="deck-locker"
        delay={180}
      />
      <DeckTile
        icon={Flame}
        title="FOCUS STREAK"
        value={`${stats.streak} day${stats.streak === 1 ? "" : "s"}`}
        sub={`${stats.today} min today`}
        onClick={() => onTab("focus")}
        testid="deck-focus"
        delay={240}
      />
      <DeckTile
        icon={Gamepad2}
        title="ARCADE"
        value="18 games"
        sub="real leaderboards"
        onClick={() => onTab("games")}
        testid="deck-games"
        delay={300}
      />
    </div>
  );
}

export const Hero = ({ onTab }: { onTab: (id: string) => void }) => (
  <section className="eb-hero eb-hero2" data-testid="section-hero">
    <div className="eb-hero-inner">
      <div className="eb-chip">
        <Sparkles size={14} /> VERSION 2.0 — THE GLOW-UP
      </div>
      <h1 className="eb-h1">
        EDWARD
        <br />
        <span className="eb-h1-accent">LONG</span>
        <br />
        IS COOL
      </h1>
      <p className="eb-sub">
        a personal playground of jokes, games and cool stuff. play the games, earn coins, crack open
        lucky blocks and make the whole site yours with 70+ new themes.
      </p>
      <div className="eb-hero-cta">
        <button className="eb-btn" onClick={() => onTab("games")} data-testid="hero-play">
          <Gamepad2 size={14} /> PLAY GAMES
        </button>
        <button
          className="eb-btn eb-btn-alt"
          onClick={() => onTab("crates")}
          data-testid="hero-crates"
        >
          <Box size={14} /> OPEN A LUCKY BLOCK
        </button>
        <button className="eb-toggle" onClick={() => onTab("focus")} data-testid="hero-focus">
          <Timer size={14} /> FOCUS
        </button>
      </div>
      <div className="eb-hint">
        → psst: hit <b>/</b> or <b>`</b> to open the secret command bar
      </div>
    </div>
    <ControlDeck onTab={onTab} />
  </section>
);

export const About = ({ onTab }: { onTab: (id: string) => void }) => (
  <section className="eb-section" data-testid="section-about">
    <h2 className="eb-h2">
      <Sparkles size={22} /> ABOUT
    </h2>
    <div className="eb-about-grid">
      <div className="eb-panel">
        <p>
          yo. this is edward's corner of the internet. it's loud, it's a bit chaotic, and it runs on
          chiptunes and pure confidence.
        </p>
        <p>
          expect: cool stuff, dumb jokes, actual playable games, a wall of certified cool people, and
          a guestbook you can leave your mark on.
        </p>
        <ul className="eb-list">
          <li>
            <Gamepad2 size={14} /> games with real leaderboards
          </li>
          <li>
            <Trophy size={14} /> the wall of fame — get your name on it
          </li>
          <li>
            <BookOpen size={14} /> sign the guestbook before you leave
          </li>
        </ul>
      </div>
      <div className="eb-links-grid eb-links-stack">
        <button className="eb-linkcard" onClick={() => onTab("games")} data-testid="link-games">
          <Gamepad2 size={18} /> games
        </button>
        <button className="eb-linkcard" onClick={() => onTab("wall")} data-testid="link-wall">
          <Trophy size={18} /> wall of fame
        </button>
        <button className="eb-linkcard" onClick={() => onTab("useful")} data-testid="link-useful">
          <GraduationCap size={18} /> useful stuff
        </button>
        <a className="eb-linkcard" href="mailto:hi@edwardlongiscool.com" data-testid="link-mail">
          <Mail size={18} /> say hi
        </a>
      </div>
    </div>
  </section>
);
