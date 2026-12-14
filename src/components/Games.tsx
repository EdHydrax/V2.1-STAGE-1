import React, { useEffect, useState } from "react";
import {
  Award,
  Bike,
  Bird,
  Bomb,
  Box,
  Brain,
  Car,
  CircleDot,
  Crosshair,
  Crown,
  Disc,
  Eye,
  Flag,
  Gamepad2,
  Grid3X3,
  Hammer,
  Layers,
  MousePointerClick,
  Paintbrush,
  Rocket,
  Ship,
  ShoppingBag,
  Zap,
} from "lucide-react";
import Snake from "@/components/games/Snake";
import Flappy from "@/components/games/Flappy";
import Pong from "@/components/games/Pong";
import WhackAMole from "@/components/games/WhackAMole";
import Minesweeper from "@/components/games/Minesweeper";
import Clicker from "@/components/games/Clicker";
import Paint from "@/components/games/Paint";
import Roulette from "@/components/games/Roulette";
import Reaction from "@/components/games/Reaction";
import TicTacToe from "@/components/games/TicTacToe";
import Slope from "@/components/games/Slope";
import MiniGolf from "@/components/games/MiniGolf";
import Bowling from "@/components/games/Bowling";
import ChessGame from "@/components/games/ChessGame";
import PoolGame from "@/components/games/PoolGame";
import PinballGame from "@/components/games/PinballGame";
import DragRaceGame from "@/components/games/DragRaceGame";
import TetrisGame from "@/components/games/TetrisGame";
import Royale3D from "@/components/games/Royale3D";
import Golf3D from "@/components/games/Golf3D";
import StumblRush from "@/components/games/StumblRush";
import PropHunt3D from "@/components/games/PropHunt3D";
import StackCut from "@/components/games/StackCut";
import WheelieBike from "@/components/games/WheelieBike";
import SpaceInvaders from "@/components/games/SpaceInvaders";
import MemoryGame from "@/components/games/MemoryGame";
import Shop from "@/components/Shop";
import Battleships from "@/components/versus/Battleships";
import FullscreenStage from "@/components/FullscreenStage";

interface GameEntry {
  id: string;
  name: string;
  tag: string;
  badge?: string;
  icon: React.ComponentType<{ size?: number; className?: string }>;
  hoverAnim: string;
}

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

function SnakeIcon({ size = 16, className = "" }: { size?: number; className?: string }) {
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
      <path d="M5 17c0-2.2 1.8-4 4-4h4c2.2 0 4-1.8 4-4s-1.8-4-4-4h-1.5" />
      <path d="M5 17c0 1.7 1.3 3 3 3h8.5" />
      <circle cx="9.5" cy="5" r="2.2" fill="currentColor" stroke="none" />
      <path d="M7.3 5H5l-1.2-1.2M5 5l-1.2 1.2" strokeWidth="1.5" />
      <circle cx="9.2" cy="4.3" r="0.6" fill="#000" stroke="none" />
    </svg>
  );
}

const GAMES: GameEntry[] = [
  { id: "prophunt", name: "3D PROP HUNT", tag: "Campsite, House & Office maps · 2–16 players · Online & Offline", badge: "3D", icon: Eye, hoverAnim: "group-hover:scale-125 group-hover:text-[var(--eb-cyan)]" },
  { id: "stumbl", name: "STUMBL RUSH", tag: "Fall Guys 3D obstacle royale, 5 courses & custom bean skins", badge: "3D", icon: Crown, hoverAnim: "group-hover:-translate-y-0.5 group-hover:scale-125 group-hover:text-[#facc15]" },
  { id: "chess", name: "CHESS", tag: "grandmaster FIDE board + CPU", icon: ChessPawnIcon, hoverAnim: "group-hover:-translate-y-0.5 group-hover:scale-125 group-hover:text-[var(--eb-lime)]" },
  { id: "royale3d", name: "PAINTBALL BATTLEFIELD", tag: "1st-person 3D paintball, 5 rarities, Hyper Bloc & Raptor Isle", badge: "3D", icon: Crosshair, hoverAnim: "group-hover:scale-125 group-hover:rotate-45 group-hover:text-[var(--eb-lime)]" },
  { id: "stackcut", name: "STACK CUT", tag: "chop overhangs cleanly — tower permanently shrinks to your cut", icon: Layers, hoverAnim: "group-hover:-translate-y-0.5 group-hover:scale-125 group-hover:text-[var(--eb-lime)]" },
  { id: "wheelie", name: "WHEELIE BIKE", tag: "balance your dirt bike wheelie + buy custom bike colors", icon: Bike, hoverAnim: "group-hover:-rotate-12 group-hover:scale-125 group-hover:text-[var(--eb-lime)]" },
  { id: "spaceinvaders", name: "SPACE INVADERS", tag: "retro arcade shooter with custom ships, enemies & backgrounds", icon: Rocket, hoverAnim: "group-hover:-translate-y-1 group-hover:scale-125 group-hover:text-[var(--eb-cyan)]" },
  { id: "memory", name: "MEMORY GAME", tag: "repeat the synth light & tone sequence", icon: Brain, hoverAnim: "group-hover:scale-125 group-hover:text-[var(--eb-magenta)]" },
  { id: "pool", name: "8-BALL POOL", tag: "pro physics billiards + felt themes", icon: CircleDot, hoverAnim: "group-hover:scale-125 group-hover:rotate-12 group-hover:text-[var(--eb-cyan)]" },
  { id: "pinball", name: "SPACE PINBALL", tag: "Space Cadet arcade cabinet & missions", icon: Disc, hoverAnim: "group-hover:scale-125 group-hover:rotate-180 group-hover:text-[var(--eb-lime)]" },
  { id: "dragrace", name: "PIXEL DRAG RACE", tag: "16-bit strip, burnouts & tuning", icon: Car, hoverAnim: "group-hover:translate-x-1 group-hover:scale-110 group-hover:text-[var(--eb-magenta)]" },
  { id: "slope", name: "SLOPE", tag: "endless 3D neon downhill run with drops & banked ramps", badge: "3D", icon: Box, hoverAnim: "group-hover:rotate-45 group-hover:scale-125 group-hover:text-[var(--eb-cyan)]" },
  { id: "tetris", name: "TETRIS", tag: "timed survival + score board", icon: Layers, hoverAnim: "group-hover:-rotate-12 group-hover:scale-125 group-hover:text-[var(--eb-magenta)]" },
  { id: "ttt", name: "NOUGHTS & CROSSES", tag: "beat the cpu, build a streak", icon: Grid3X3, hoverAnim: "group-hover:rotate-90 group-hover:scale-110 group-hover:text-[var(--eb-lime)]" },
  { id: "snake", name: "SNAKE", tag: "eat, grow, don't bite yourself", icon: SnakeIcon, hoverAnim: "group-hover:scale-125 group-hover:-rotate-6 group-hover:text-[var(--eb-lime)]" },
  { id: "flappy", name: "FLAPPY", tag: "tap to flap, mind the pipes", icon: Bird, hoverAnim: "group-hover:-translate-y-1 group-hover:scale-125 group-hover:text-[var(--eb-lime)]" },
  { id: "pong", name: "PONG", tag: "first to 7 against the cpu", icon: Disc, hoverAnim: "group-hover:scale-125 group-hover:rotate-180 group-hover:text-[var(--eb-cyan)]" },
  { id: "golf3d", name: "PRO 3D GOLF", tag: "5 courses, 12 holes each (toggle 3–12), 3rd-person", badge: "3D", icon: Flag, hoverAnim: "group-hover:-rotate-12 group-hover:scale-125 group-hover:text-[var(--eb-lime)]" },
  { id: "golf", name: "MINI GOLF", tag: "18 holes, drag to putt", icon: Flag, hoverAnim: "group-hover:-rotate-12 group-hover:scale-125 group-hover:text-[var(--eb-lime)]" },
  { id: "bowling", name: "BOWLING", tag: "pro 3D lanes, hook spin & 10 frames", badge: "3D", icon: Award, hoverAnim: "group-hover:rotate-12 group-hover:scale-125 group-hover:text-[var(--eb-lime)]" },
  { id: "reaction", name: "REACTION", tag: "how fast are your reflexes?", icon: Zap, hoverAnim: "group-hover:scale-125 group-hover:text-[var(--eb-cyan)]" },
  { id: "whack", name: "WHACK-A-MOLE", tag: "30 seconds of chaos", icon: Hammer, hoverAnim: "group-hover:-rotate-45 group-hover:scale-125 group-hover:text-[var(--eb-magenta)]" },
  { id: "minesweeper", name: "MINESWEEPER", tag: "10x10, 14 mines", icon: Bomb, hoverAnim: "group-hover:scale-125 group-hover:rotate-12 group-hover:text-[var(--eb-magenta)]" },
  { id: "clicker", name: "CLICKER", tag: "20 second click race", icon: MousePointerClick, hoverAnim: "group-hover:scale-125 group-hover:-translate-y-0.5 group-hover:text-[var(--eb-cyan)]" },
  { id: "battleships-solo", name: "BATTLESHIPS (SOLO)", tag: "sink the cpu fleet", icon: Ship, hoverAnim: "group-hover:translate-x-1 group-hover:scale-110 group-hover:text-[var(--eb-cyan)]" },
  { id: "paint", name: "PAINT", tag: "draw whatever, save it", icon: Paintbrush, hoverAnim: "group-hover:-rotate-12 group-hover:scale-125 group-hover:text-[var(--eb-magenta)]" },
  { id: "roulette", name: "ROULETTE", tag: "bet your coins", icon: Disc, hoverAnim: "group-hover:rotate-180 group-hover:scale-110 group-hover:text-[var(--eb-lime)]" },
  { id: "shop", name: "SHOP", tag: "skins & table themes", icon: ShoppingBag, hoverAnim: "group-hover:-translate-y-0.5 group-hover:scale-125 group-hover:text-[var(--eb-lime)]" },
];

export default function Games({
  onLogin,
  requestedGame,
}: {
  onLogin: () => void;
  requestedGame?: { id: string; seq: number } | null;
}) {
  const [pick, setPick] = useState("chess");

  useEffect(() => {
    if (!requestedGame?.id) return;
    const mapped = requestedGame.id === "battleships" ? "battleships-solo" : requestedGame.id;
    if (GAMES.some((g) => g.id === mapped)) {
      setPick(mapped);
    }
  }, [requestedGame]);

  return (
    <section className="eb-section" data-testid="section-games">
      <h2 className="eb-h2">
        <Gamepad2 size={22} /> GAMES
      </h2>
      <p className="eb-section-sub">
        real playable stuff. scores go on the board, and playing earns coins when you're logged in.
      </p>
      <div className="eb-game-picker" data-testid="game-picker">
        {GAMES.map(({ id, name, tag, badge, icon: Icon, hoverAnim }) => (
          <button
            key={id}
            className={`eb-pick group ${pick === id ? "on" : ""}`}
            onClick={() => setPick(id)}
            data-testid={`pick-${id}`}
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
      <FullscreenStage testid="games-stage">
        <div className="eb-game-stage">
          {pick === "prophunt" && <PropHunt3D onLogin={onLogin} initialNetMode="offline" />}
          {pick === "stumbl" && <StumblRush onLogin={onLogin} initialMode="solo" />}
          {pick === "chess" && <ChessGame onLogin={onLogin} />}
          {pick === "royale3d" && <Royale3D onLogin={onLogin} />}
          {pick === "stackcut" && <StackCut onLogin={onLogin} />}
          {pick === "wheelie" && <WheelieBike onLogin={onLogin} />}
          {pick === "spaceinvaders" && <SpaceInvaders onLogin={onLogin} />}
          {pick === "memory" && <MemoryGame onLogin={onLogin} />}
          {pick === "pool" && <PoolGame />}
          {pick === "pinball" && <PinballGame />}
          {pick === "dragrace" && <DragRaceGame />}
          {pick === "tetris" && <TetrisGame />}
          {pick === "snake" && <Snake />}
          {pick === "flappy" && <Flappy />}
          {pick === "pong" && <Pong />}
          {pick === "slope" && <Slope />}
          {pick === "golf3d" && <Golf3D onLogin={onLogin} />}
          {pick === "golf" && <MiniGolf />}
          {pick === "bowling" && <Bowling />}
          {pick === "ttt" && <TicTacToe />}
          {pick === "reaction" && <Reaction />}
          {pick === "whack" && <WhackAMole />}
          {pick === "minesweeper" && <Minesweeper />}
          {pick === "clicker" && <Clicker />}
          {pick === "battleships-solo" && <Battleships onLogin={onLogin} solo={true} />}
          {pick === "paint" && <Paint />}
          {pick === "roulette" && <Roulette onLogin={onLogin} />}
          {pick === "shop" && <Shop onLogin={onLogin} />}
        </div>
      </FullscreenStage>
    </section>
  );
}
