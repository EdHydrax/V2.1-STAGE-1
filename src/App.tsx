import React, { useEffect, useRef, useState } from "react";
import "./styles/App.css";
import "./styles/extras.css";
import "./styles/themes.css";
import "./styles/archetypes.css";
import "./styles/variants.css";
import "./styles/v2.css";
import Navbar from "@/components/Navbar";
import { About, Hero } from "@/components/Sections";
import Games from "@/components/Games";
import Versus from "@/components/Versus";
import Crates from "@/components/Crates";
import Useful from "@/components/Useful";
import WallOfFame from "@/components/WallOfFame";
import Guestbook from "@/components/Guestbook";
import Social from "@/components/Social";
import PixelWall from "@/components/PixelWall";
import Footer from "@/components/Footer";
import Locker from "@/components/Locker";
import Shop from "@/components/Shop";
import ThemeOfWeek from "@/components/ThemeOfWeek";
import WeeklyThemeAlert from "@/components/WeeklyThemeAlert";
import GiftPopup from "@/components/GiftPopup";
import AdminAbuseOverlay from "@/components/AdminAbuseOverlay";
import LobbyInvitePopup from "@/components/LobbyInvitePopup";
import DailyChallenges from "@/components/DailyChallenges";
import LotterySection from "@/components/LotterySection";
import { Toaster } from "@/components/ui/sonner";
import {
  Backpack,
  BookOpen,
  Box,
  Gamepad2,
  GraduationCap,
  Grid3X3,
  House,
  ShoppingBag,
  Swords,
  Target,
  Ticket,
  Trophy,
  Users,
} from "lucide-react";
import CommandBar from "@/components/CommandBar";
import AuthModal from "@/components/AuthModal";
import ThemeSync from "@/components/ThemeSync";
import ServerWake from "@/components/ServerWake";
import { AuthProvider } from "@/context/AuthContext";
import { getMarquee } from "@/lib/api";
import { useSound } from "@/hooks/useSound";

const TABS: [string, string, React.ComponentType<{ size?: number }>][] = [
  ["home", "HOME", House],
  ["games", "GAMES", Gamepad2],
  ["versus", "VERSUS", Swords],
  ["challenges", "CHALLENGES", Target],
  ["lottery", "LOTTERY", Ticket],
  ["shop", "SHOP", ShoppingBag],
  ["crates", "LUCKY BLOCKS", Box],
  ["locker", "LOCKER", Backpack],
  ["useful", "USEFUL", GraduationCap],
  ["pixels", "PIXEL WALL", Grid3X3],
  ["wall", "WALL OF FAME", Trophy],
  ["social", "SOCIAL", Users],
  ["guestbook", "GUESTBOOK", BookOpen],
];

function Home() {
  const [soundOn, setSoundOn] = useState(false);
  const [authOpen, setAuthOpen] = useState(false);
  const [usefulReq, setUsefulReq] = useState<{ id: string; seq: number } | null>(() =>
    window.location.hash.replace("#", "") === "focus" ? { id: "focus", seq: 0 } : null
  );
  const [gameReq, setGameReq] = useState<{ id: string; seq: number } | null>(null);
  const [tab, setTab] = useState(() => {
    const h = window.location.hash.replace("#", "");
    if (h === "focus") return "useful";
    return TABS.some(([id]) => id === h) ? h : "home";
  });
  const [marquee, setMarquee] = useState(
    "★ welcome ★ cool stuff inside ★ play the games, earn coins ★ hit / for secrets ★ "
  );
  const soundRef = useRef(false);
  const sfx = useSound(soundRef);

  useEffect(() => {
    document.title = "edwardlongiscool.com";
  }, []);

  useEffect(() => {
    soundRef.current = soundOn;
  }, [soundOn]);

  useEffect(() => {
    getMarquee()
      .then((d) => d?.text && setMarquee(d.text + " "))
      .catch(() => {});
  }, []);

  const go = (id: string) => {
    if (id.startsWith("games:")) {
      const targetGame = id.slice(6).trim();
      setTab("games");
      if (targetGame) {
        setGameReq((r) => ({ id: targetGame, seq: (r?.seq || 0) + 1 }));
      }
      window.location.hash = "games";
      window.scrollTo({ top: 0 });
      return;
    }
    if (id === "focus") {
      setTab("useful");
      setUsefulReq((r) => ({ id: "focus", seq: (r?.seq || 0) + 1 }));
      window.location.hash = "useful";
      window.scrollTo({ top: 0 });
      return;
    }
    setTab(id);
    window.location.hash = id;
    window.scrollTo({ top: 0 });
  };

  useEffect(() => {
    const onHash = () => {
      const h = window.location.hash.replace("#", "");
      if (h === "focus") {
        setTab("useful");
        setUsefulReq((r) => ({ id: "focus", seq: (r?.seq || 0) + 1 }));
        return;
      }
      setTab(TABS.some(([id]) => id === h) ? h : "home");
    };
    const onLobbyJoin = () => {
      setTab("versus");
      window.location.hash = "versus";
      window.scrollTo({ top: 0 });
    };
    window.addEventListener("hashchange", onHash);
    window.addEventListener("eb:lobby-join", onLobbyJoin);
    return () => {
      window.removeEventListener("hashchange", onHash);
      window.removeEventListener("eb:lobby-join", onLobbyJoin);
    };
  }, []);

  return (
    <div className="eb-landing" data-testid="home">
      <ThemeSync />
      <div className="eb-grid-bg" />
      <ServerWake />
      <div className="eb-marquee-top">
        <span>{marquee}</span>
      </div>
      <Navbar
        tabs={TABS}
        tab={tab}
        onTab={go}
        soundOn={soundOn}
        onToggleSound={() => {
          setSoundOn((s) => !s);
          sfx.click();
        }}
        sfx={sfx}
        onAccount={() => setAuthOpen(true)}
      />
      {tab !== "useful" && (
        <main className="eb-main" data-testid={`tabpanel-${tab}`} key={tab}>
          {tab === "home" && (
            <>
              <Hero onTab={go} />
              <ThemeOfWeek onLogin={() => setAuthOpen(true)} />
              <DailyChallenges onTab={go} onLogin={() => setAuthOpen(true)} />
              <LotterySection onLogin={() => setAuthOpen(true)} />
              <About onTab={go} />
            </>
          )}
          {tab === "games" && <Games onLogin={() => setAuthOpen(true)} requestedGame={gameReq} />}
          {tab === "versus" && <Versus onLogin={() => setAuthOpen(true)} />}
          {tab === "challenges" && <DailyChallenges onTab={go} onLogin={() => setAuthOpen(true)} showWeekly />}
          {tab === "lottery" && (
            <>
              <LotterySection onLogin={() => setAuthOpen(true)} />
              <DailyChallenges onTab={go} onLogin={() => setAuthOpen(true)} />
            </>
          )}
          {tab === "crates" && <Crates onLogin={() => setAuthOpen(true)} sfx={sfx} />}
          {tab === "shop" && (
            <section className="eb-section" data-testid="section-shop">
              <h2 className="eb-h2">
                <ShoppingBag size={22} /> SHOP
              </h2>
              <p className="eb-section-sub">
                every coin-shop item in one place — classic themes, 20+ new looks, backgrounds & game skins. tap the
                eye to preview a theme on the whole site.
              </p>
              <Shop onLogin={() => setAuthOpen(true)} />
            </section>
          )}
          {tab === "locker" && <Locker onLogin={() => setAuthOpen(true)} onTab={go} />}
          {tab === "pixels" && <PixelWall onLogin={() => setAuthOpen(true)} />}
          {tab === "wall" && <WallOfFame sfx={sfx} />}
          {tab === "social" && <Social onLogin={() => setAuthOpen(true)} sfx={sfx} />}
          {tab === "guestbook" && <Guestbook sfx={sfx} />}
        </main>
      )}
      <div
        className="eb-main eb-useful-host"
        hidden={tab !== "useful"}
        data-testid={tab === "useful" ? "tabpanel-useful" : undefined}
      >
        <Useful
          onLogin={() => setAuthOpen(true)}
          sfx={sfx}
          active={tab === "useful"}
          requestedTool={usefulReq}
        />
      </div>
      <Footer />
      <CommandBar sfx={sfx} />
      {authOpen && <AuthModal onClose={() => setAuthOpen(false)} />}
      <WeeklyThemeAlert onTab={go} />
      <GiftPopup />
      <AdminAbuseOverlay onTab={go} />
      <LobbyInvitePopup onNavigateVersus={() => go("versus")} />
      <Toaster position="bottom-left" toastOptions={{ unstyled: true, className: "eb-toast" }} />
    </div>
  );
}

export default function App() {
  return (
    <div className="App">
      <AuthProvider>
        <Home />
      </AuthProvider>
    </div>
  );
}
