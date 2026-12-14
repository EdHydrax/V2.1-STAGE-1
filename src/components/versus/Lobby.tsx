import { useEffect, useState, type ReactNode } from "react";
import { Bot, Coins, Copy, Globe, Lock, Play, Swords, Users, X } from "lucide-react";
import { getVersusStats } from "@/lib/api";
import type { VersusInfo } from "@/hooks/useVersus";
import FriendInviteButton from "@/components/versus/FriendInviteButton";
import {
  clearPendingLobbyJoin,
  listPublicRooms,
  subscribePublicRooms,
  usePendingLobbyJoin,
  type PublicRoomListing,
} from "@/lib/lobbyInvites";

interface LobbyStats {
  online?: Record<string, number>;
  win_coins?: number;
  cpu_win_coins?: number;
  me?: {
    wins: number;
    losses: number;
    streak: number;
    bountied?: boolean;
    bounty_reward?: number;
  } | null;
}

export default function Lobby({
  game,
  phase,
  info,
  onConnect,
  onPlayCpu,
  onCancel,
  extra,
}: {
  game: string;
  phase: string;
  info: VersusInfo;
  onConnect: (opts: { mode: string; room?: string; wager?: number; visibility?: "public" | "private" }) => void;
  onPlayCpu: () => void;
  onCancel: () => void;
  extra?: ReactNode;
}) {
  const [wager, setWager] = useState(0);
  const [code, setCode] = useState("");
  const [copied, setCopied] = useState(false);
  const [visibility, setVisibility] = useState<"public" | "private">("private");
  const [publicRooms, setPublicRooms] = useState<PublicRoomListing[]>(() => listPublicRooms(game));
  const [stats, setStats] = useState<LobbyStats | null>(null);
  const pendingJoin = usePendingLobbyJoin();

  useEffect(() => {
    getVersusStats().then(setStats).catch(() => {});
  }, []);

  useEffect(() => {
    setPublicRooms(listPublicRooms(game));
    return subscribePublicRooms(() => setPublicRooms(listPublicRooms(game)));
  }, [game]);

  useEffect(() => {
    if (!pendingJoin || pendingJoin.game !== game || phase !== "idle") return;
    const roomCode = pendingJoin.code;
    clearPendingLobbyJoin(game);
    onConnect({ mode: "private", room: roomCode, wager: 0 });
  }, [pendingJoin, game, phase, onConnect]);

  const online = info.online?.[game] ?? stats?.online?.[game] ?? 0;

  if (phase === "queue" || phase === "room") {
    const activeVisibility = info.visibility || "private";
    return (
      <div className="eb-vs-lobby space-y-3" data-testid="vs-waiting">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="eb-shop-head flex items-center gap-2">
            {phase === "room" ? (
              <>
                {activeVisibility === "public" ? <Globe size={16} /> : <Lock size={16} />}
                {activeVisibility === "public" ? "PUBLIC LOBBY OPEN" : "PRIVATE ROOM OPEN"}
              </>
            ) : (
              "LOOKING FOR AN OPPONENT"
            )}
          </h3>
          {phase === "room" && info.isHost && info.onSetVisibility && !info.readyToStart && (
            <div className="flex items-center gap-1">
              <button
                type="button"
                className={`eb-toggle text-[11px] py-1 px-2 ${activeVisibility === "public" ? "on" : ""}`}
                onClick={() => info.onSetVisibility?.("public")}
                data-testid="vs-vis-public"
              >
                <Globe size={12} /> PUBLIC
              </button>
              <button
                type="button"
                className={`eb-toggle text-[11px] py-1 px-2 ${activeVisibility === "private" ? "on" : ""}`}
                onClick={() => info.onSetVisibility?.("private")}
                data-testid="vs-vis-private"
              >
                <Lock size={12} /> PRIVATE
              </button>
            </div>
          )}
        </div>

        {info.roomCode && (
          <div className="flex flex-wrap items-center gap-2">
            <p className="eb-vs-code m-0" data-testid="vs-room-code">
              <Copy size={15} /> CODE: <b>{info.roomCode}</b>
            </p>
            <button
              type="button"
              className="eb-toggle text-xs py-1 px-2"
              onClick={() => {
                navigator.clipboard?.writeText(info.roomCode || "");
                setCopied(true);
                setTimeout(() => setCopied(false), 1400);
              }}
            >
              {copied ? "COPIED" : "COPY"}
            </button>
            <FriendInviteButton
              game={game}
              gameLabel={game.toUpperCase()}
              code={info.roomCode}
              modeLabel={info.wager ? `Wager ${info.wager}c` : "1v1 Match"}
              visibility={activeVisibility}
            />
          </div>
        )}

        {phase === "queue" && (
          <p className="eb-muted" data-testid="vs-countdown">
            searching...{" "}
            <span>{info.secondsLeft != null ? `${info.secondsLeft}s until a CPU steps in` : ""}</span>
          </p>
        )}

        {phase === "room" && info.readyToStart && info.opponent ? (
          <div className="p-3 border-2 border-[var(--eb-lime)] bg-[var(--eb-lime)]/10 space-y-2.5">
            <div className="text-xs font-mono font-bold text-[var(--eb-lime)]">
              PLAYER JOINED: {info.opponent.username.toUpperCase()} READY!
            </div>
            {info.isHost ? (
              <button
                type="button"
                className="eb-btn eb-btn-primary font-bold"
                onClick={() => info.onStartMatch?.()}
                data-testid="vs-leader-start"
              >
                <Play size={14} /> LEADER: START GAME
              </button>
            ) : (
              <div className="text-xs font-mono text-slate-300">
                Waiting for the lobby leader to press <b>START GAME</b>...
              </div>
            )}
          </div>
        ) : null}

        <div className="eb-controls">
          {!info.readyToStart && (
            <button className="eb-btn" onClick={onPlayCpu} data-testid="vs-play-cpu">
              <Bot size={14} /> PLAY CPU NOW
            </button>
          )}
          <button className="eb-toggle" onClick={onCancel} data-testid="vs-cancel">
            <X size={14} /> CANCEL
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="eb-vs-lobby" data-testid="vs-lobby">
      <div className="eb-vs-meta">
        <span>
          <Users size={13} /> <b>{online}</b> online in {game}
        </span>
        <span>
          <Coins size={13} /> +{stats?.win_coins ?? 100} win · +{stats?.cpu_win_coins ?? 10} vs CPU
        </span>
        {stats?.me && (
          <span>
            record: <b>{stats.me.wins}W-{stats.me.losses}L</b> · streak{" "}
            <b data-testid="vs-my-streak">{stats.me.streak}</b>
          </span>
        )}
      </div>
      {info.error && (
        <div className="eb-err" data-testid="vs-error">
          {info.error}
        </div>
      )}
      {extra}
      <div className="eb-vs-wager">
        <span>
          <Coins size={14} /> SIDE BET
        </span>
        <input
          className="eb-field eb-field-sm"
          value={wager}
          onChange={(e) => setWager(Math.max(0, Math.min(1000, Number(e.target.value.replace(/\D/g, "")) || 0)))}
          data-testid="vs-wager"
        />
        <input
          type="range"
          min="0"
          max="1000"
          step="50"
          value={wager}
          onChange={(e) => setWager(Number(e.target.value))}
          data-testid="vs-wager-slider"
        />
        <small className="eb-muted">both players stake the lower amount — winner takes the pot (max 1000)</small>
      </div>

      {/* Room Visibility Toggle */}
      <div className="flex flex-wrap items-center gap-2 text-xs font-mono py-1">
        <span className="text-[var(--eb-muted)]">ROOM VISIBILITY:</span>
        <button
          type="button"
          className={`eb-toggle text-xs py-1 px-2.5 ${visibility === "public" ? "on" : ""}`}
          onClick={() => setVisibility("public")}
          data-testid="vs-create-vis-public"
        >
          <Globe size={12} /> PUBLIC
        </button>
        <button
          type="button"
          className={`eb-toggle text-xs py-1 px-2.5 ${visibility === "private" ? "on" : ""}`}
          onClick={() => setVisibility("private")}
          data-testid="vs-create-vis-private"
        >
          <Lock size={12} /> PRIVATE
        </button>
        <span className="text-[11px] text-[var(--eb-muted)]">
          Leader manually starts hosted lobbies
        </span>
      </div>

      <div className="eb-controls">
        <button className="eb-btn" onClick={() => onConnect({ mode: "quick", wager })} data-testid="vs-quick">
          <Swords size={14} /> QUICK MATCH
        </button>
        <button
          className="eb-toggle"
          onClick={() => onConnect({ mode: "private", wager, visibility })}
          data-testid="vs-create-room"
        >
          {visibility === "public" ? <Globe size={14} /> : <Lock size={14} />}{" "}
          {visibility === "public" ? "CREATE PUBLIC ROOM" : "CREATE PRIVATE ROOM"}
        </button>
      </div>

      <div className="eb-vs-join">
        <input
          className="eb-field eb-field-sm"
          placeholder="room code"
          value={code}
          onChange={(e) => setCode(e.target.value.toUpperCase().slice(0, 5))}
          data-testid="vs-join-code"
        />
        <button
          className="eb-toggle"
          onClick={() => code.length === 5 && onConnect({ mode: "private", room: code, wager })}
          data-testid="vs-join-room"
        >
          JOIN ROOM
        </button>
      </div>

      {publicRooms.length > 0 && (
        <div className="mt-3 p-2.5 border border-[var(--eb-line)] bg-[var(--eb-bg)] space-y-1.5">
          <div className="text-[11px] font-mono font-bold text-[var(--eb-cyan)] flex items-center gap-1.5">
            <Globe size={12} /> OPEN PUBLIC {game.toUpperCase()} ROOMS ({publicRooms.length})
          </div>
          <div className="space-y-1">
            {publicRooms.map((r) => (
              <div
                key={r.id}
                className="flex items-center justify-between gap-2 px-2 py-1 border border-[var(--eb-line)] text-xs font-mono"
              >
                <span>
                  <b>{r.hostUsername}</b> · CODE {r.code} ({r.players}/{r.maxPlayers})
                </span>
                <button
                  type="button"
                  className="eb-btn eb-btn-sm !py-0.5 !px-2 text-[11px]"
                  onClick={() => onConnect({ mode: "private", room: r.code, wager })}
                >
                  JOIN
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
