import React, { useEffect, useState } from "react";
import {
  Award,
  Car,
  CircleDot,
  Crosshair,
  Crown,
  Disc,
  Eye,
  Flag,
  Gamepad2,
  Ship,
  Swords,
} from "lucide-react";
import Battleships from "@/components/versus/Battleships";
import OnlinePong from "@/components/versus/OnlinePong";
import OnlinePool from "@/components/versus/OnlinePool";
import OnlineBowling from "@/components/versus/OnlineBowling";
import OnlineMiniGolf from "@/components/versus/OnlineMiniGolf";
import OnlineDragRace from "@/components/versus/OnlineDragRace";
import OnlineChess from "@/components/versus/OnlineChess";
import OnlineRoyale3D from "@/components/versus/OnlineRoyale3D";
import OnlineGolf3D from "@/components/versus/OnlineGolf3D";
import PropHunt3D from "@/components/games/PropHunt3D";
import StumblRush from "@/components/games/StumblRush";
import Roulette from "@/components/games/Roulette";
import BountyBoard from "@/components/versus/BountyBoard";
import FullscreenStage from "@/components/FullscreenStage";
import { usePendingLobbyJoin } from "@/lib/lobbyInvites";

function ChessPawnIcon({ size = 16, className = "" }: { size?: number; className?: string }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <circle cx="12" cy="6" r="3" />
      <path d="M9 10h6l-1 3 3 5H7l3-5-1-3Z" />
      <path d="M6 21h12" />
    </svg>
  );
}

interface ModeEntry {
  id: string;
  name: string;
  tag: string;
  badge?: string;
  icon: React.ComponentType<{ size?: number; className?: string }>;
  hoverAnim: string;
}

const MODES: ModeEntry[] = [
  { id: "prophunt", name: "3D PROP HUNT", tag: "Campsite, House & Office · 2–16 players · Public/Private lobbies", badge: "3D", icon: Eye, hoverAnim: "group-hover:scale-125 group-hover:text-[var(--eb-cyan)]" },
  { id: "stumbl", name: "STUMBL RUSH", tag: "Fall Guys 3D obstacle race, 5 courses & custom bean skins", badge: "3D", icon: Crown, hoverAnim: "group-hover:-translate-y-0.5 group-hover:scale-125 group-hover:text-[#facc15]" },
  { id: "chess", name: "CHESS ONLINE", tag: "real-time 1v1 FIDE chess + CPU", icon: ChessPawnIcon, hoverAnim: "group-hover:-translate-y-0.5 group-hover:scale-125 group-hover:text-[var(--eb-lime)]" },
  { id: "royale3d", name: "PAINTBALL BATTLEFIELD", tag: "multiplayer Solos/Duos paintball, Hyper Bloc & Raptor Isle", badge: "3D", icon: Crosshair, hoverAnim: "group-hover:scale-125 group-hover:rotate-45 group-hover:text-[var(--eb-lime)]" },
  { id: "battleships", name: "BATTLESHIPS", tag: "10x10 grids, draggable fleet", icon: Ship, hoverAnim: "group-hover:translate-x-1 group-hover:scale-110 group-hover:text-[var(--eb-cyan)]" },
  { id: "dragrace", name: "DRAG RACE LIVE", tag: "1v1 strip showdown with your garage cars", icon: Car, hoverAnim: "group-hover:translate-x-1 group-hover:scale-110 group-hover:text-[var(--eb-magenta)]" },
  { id: "bowling", name: "BOWLING 3D", tag: "3D pro online lanes + CPU", badge: "3D", icon: Award, hoverAnim: "group-hover:rotate-12 group-hover:scale-125 group-hover:text-[var(--eb-lime)]" },
  { id: "golf3d", name: "PRO 3D GOLF ONLINE", tag: "3–12 holes per course across Goodwood, Zandvoort, LA, Tokyo & Florida", badge: "3D", icon: Flag, hoverAnim: "group-hover:-rotate-12 group-hover:scale-125 group-hover:text-[var(--eb-lime)]" },
  { id: "golf", name: "MINI GOLF ONLINE", tag: "9-hole live multiplayer race + custom balls", icon: Flag, hoverAnim: "group-hover:-rotate-12 group-hover:scale-125 group-hover:text-[var(--eb-lime)]" },
  { id: "roulette", name: "ROULETTE LIVE", tag: "multiplayer European table & draggable chips", icon: Disc, hoverAnim: "group-hover:rotate-180 group-hover:scale-110 group-hover:text-[var(--eb-lime)]" },
  { id: "pong", name: "PONG ONLINE", tag: "real-time multiplayer paddle duel", icon: Gamepad2, hoverAnim: "group-hover:scale-125 group-hover:-rotate-6 group-hover:text-[var(--eb-cyan)]" },
  { id: "pool", name: "8-BALL POOL ONLINE", tag: "online 1v1 8-ball duels & wagers", icon: CircleDot, hoverAnim: "group-hover:scale-125 group-hover:rotate-12 group-hover:text-[var(--eb-cyan)]" },
  { id: "bounty", name: "BOUNTY BOARD", tag: "hunt the win streaks", icon: Crosshair, hoverAnim: "group-hover:scale-125 group-hover:rotate-45 group-hover:text-[var(--eb-magenta)]" },
];

export default function Versus({ onLogin }: { onLogin: () => void }) {
  const [pick, setPick] = useState("battleships");
  const pendingJoin = usePendingLobbyJoin();

  useEffect(() => {
    if (!pendingJoin?.game) return;
    if (MODES.some((m) => m.id === pendingJoin.game)) {
      setPick(pendingJoin.game);
    }
  }, [pendingJoin]);

  return (
    <section className="eb-section" data-testid="section-versus">
      <h2 className="eb-h2">
        <Swords size={22} /> VERSUS
      </h2>
      <p className="eb-section-sub">
        play real people online for coins — create public or private rooms, invite friends, wait for the leader to start,
        or take on a CPU stand-in when nobody's about.
      </p>
      <div className="eb-game-picker" data-testid="versus-picker">
        {MODES.map(({ id, name, tag, badge, icon: Icon, hoverAnim }) => (
          <button
            key={id}
            className={`eb-pick group ${pick === id ? "on" : ""}`}
            onClick={() => setPick(id)}
            data-testid={`vs-pick-${id}`}
          >
            <div className="flex items-center justify-between w-full gap-2">
              <span className="eb-pick-name flex items-center gap-2">
                <Icon
                  size={16}
                  className={`shrink-0 transition-transform duration-200 ${hoverAnim}`}
                />
                <span>{name}</span>
              </span>
              {badge && (
                <span
                  className="eb-tag font-bold"
                  style={{ color: "var(--eb-cyan)", borderColor: "var(--eb-cyan)" }}
                >
                  {badge}
                </span>
              )}
            </div>
            <small>{tag}</small>
          </button>
        ))}
      </div>
      <FullscreenStage testid="versus-stage">
        <div className="eb-game-stage">
          {pick === "prophunt" && <PropHunt3D onLogin={onLogin} initialNetMode="online" />}
          {pick === "stumbl" && <StumblRush onLogin={onLogin} />}
          {pick === "chess" && <OnlineChess onLogin={onLogin} />}
          {pick === "royale3d" && <OnlineRoyale3D onLogin={onLogin} />}
          {pick === "battleships" && <Battleships onLogin={onLogin} />}
          {pick === "dragrace" && <OnlineDragRace onLogin={onLogin} />}
          {pick === "bowling" && <OnlineBowling onLogin={onLogin} />}
          {pick === "golf3d" && <OnlineGolf3D onLogin={onLogin} />}
          {pick === "golf" && <OnlineMiniGolf onLogin={onLogin} />}
          {pick === "roulette" && <Roulette onLogin={onLogin} initialMultiplayer />}
          {pick === "pong" && <OnlinePong onLogin={onLogin} />}
          {pick === "pool" && <OnlinePool onLogin={onLogin} />}
          {pick === "bounty" && <BountyBoard />}
        </div>
      </FullscreenStage>
    </section>
  );
}
