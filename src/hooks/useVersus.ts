import { useCallback, useEffect, useRef, useState } from "react";
import { getToken, wsUrl } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { useGameActivity } from "@/lib/activeGame";
import { publishPublicRoom, removePublicRoom } from "@/lib/lobbyInvites";

function getWsBase() {
  return wsUrl("/api/ws/versus");
}

export interface VersusInfo {
  secondsLeft?: number;
  online?: Record<string, number>;
  roomCode?: string;
  me?: { id: string; username: string; cpu: boolean };
  opponent?: { id: string; username: string; cpu: boolean } | null;
  wager?: number;
  pot?: number;
  note?: string;
  error?: string;
  isHost?: boolean;
  visibility?: "public" | "private";
  readyToStart?: boolean;
  onStartMatch?: () => void;
  onSetVisibility?: (v: "public" | "private") => void;
  result?: {
    winner_id: string | null;
    winner: string;
    you_won: boolean;
    draw?: boolean;
    reason: string;
    coins_awarded: number;
    xp_awarded?: number;
    level_up?: boolean;
    new_level?: number;
    wager: number;
    bounty_bonus: number;
  };
}

export function useVersus(game: string, onMessage?: (msg: Record<string, unknown>) => void) {
  const { user } = useAuth();
  const wsRef = useRef<WebSocket | null>(null);
  const cbRef = useRef(onMessage);
  const isHostRef = useRef(false);
  const visibilityRef = useRef<"public" | "private">("private");
  const roomCodeRef = useRef("");
  const holdForLeaderRef = useRef(false);
  const pendingStartMsgsRef = useRef<Record<string, unknown>[]>([]);
  const usernameRef = useRef(user?.username || "Host");

  const [phase, setPhase] = useState<"idle" | "queue" | "room" | "matched" | "playing" | "over">("idle");
  const [info, setInfo] = useState<VersusInfo>({});

  useEffect(() => {
    usernameRef.current = user?.username || "Host";
  }, [user?.username]);

  useGameActivity(`versus-hook-${game}`, phase === "matched" || phase === "playing");

  useEffect(() => {
    cbRef.current = onMessage;
  }, [onMessage]);

  const clearListedRoom = useCallback(() => {
    if (roomCodeRef.current) {
      removePublicRoom(game, roomCodeRef.current);
    }
  }, [game]);

  const flushPendingStart = useCallback(() => {
    holdForLeaderRef.current = false;
    clearListedRoom();
    const queued = [...pendingStartMsgsRef.current];
    pendingStartMsgsRef.current = [];

    setInfo((i) => ({ ...i, readyToStart: false }));
    for (const m of queued) {
      if (m.type === "placing") {
        setPhase("matched");
      } else if (m.type === "start") {
        setPhase("playing");
      }
      cbRef.current?.(m);
    }
  }, [clearListedRoom]);

  const startMatch = useCallback(() => {
    const ws = wsRef.current;
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify({ type: "leader_start_game" }));
    }
    flushPendingStart();
  }, [flushPendingStart]);

  const setVisibility = useCallback(
    (v: "public" | "private") => {
      visibilityRef.current = v;
      const code = roomCodeRef.current;
      if (code) {
        if (v === "public") {
          publishPublicRoom({
            id: `${game}:${code}`,
            game,
            code,
            hostUsername: usernameRef.current,
            label: "PUBLIC LOBBY",
            players: 1,
            maxPlayers: 2,
          });
        } else {
          removePublicRoom(game, code);
        }
      }
      setInfo((i) => ({ ...i, visibility: v }));
    },
    [game]
  );

  const close = useCallback(() => {
    clearListedRoom();
    roomCodeRef.current = "";
    holdForLeaderRef.current = false;
    pendingStartMsgsRef.current = [];
    const ws = wsRef.current;
    wsRef.current = null;
    if (ws && ws.readyState === WebSocket.OPEN) {
      try {
        ws.send(JSON.stringify({ type: "quit" }));
      } catch {
        // noop
      }
    }
    if (ws) ws.close();
  }, [clearListedRoom]);

  useEffect(() => () => close(), [close]);

  const send = useCallback((msg: unknown) => {
    const ws = wsRef.current;
    if (ws && ws.readyState === WebSocket.OPEN) ws.send(JSON.stringify(msg));
  }, []);

  const connect = useCallback(
    ({
      mode = "quick",
      room = "",
      wager = 0,
      diff = "medium",
      visibility = "private",
    }: {
      mode?: string;
      room?: string;
      wager?: number;
      diff?: string;
      visibility?: "public" | "private";
    } = {}) => {
      close();
      const isHostedRoom = mode === "private";
      const amHost = mode === "private" && !room;
      isHostRef.current = amHost;
      visibilityRef.current = visibility;
      holdForLeaderRef.current = isHostedRoom;
      pendingStartMsgsRef.current = [];
      roomCodeRef.current = room ? room.toUpperCase() : "";

      setInfo({
        isHost: amHost,
        visibility,
        readyToStart: false,
        roomCode: room ? room.toUpperCase() : undefined,
        onStartMatch: startMatch,
        onSetVisibility: setVisibility,
      });
      setPhase(isHostedRoom ? "room" : "queue");

      const q = new URLSearchParams({
        token: getToken() || "",
        game,
        mode,
        room,
        wager: String(wager),
        diff,
      });
      const ws = new WebSocket(`${getWsBase()}?${q.toString()}`);
      wsRef.current = ws;

      ws.onmessage = (ev) => {
        const msg = JSON.parse(ev.data);

        if (msg.type === "leader_start_game") {
          flushPendingStart();
          return;
        }

        if (holdForLeaderRef.current && (msg.type === "placing" || msg.type === "start")) {
          pendingStartMsgsRef.current.push(msg);
          return;
        }

        switch (msg.type) {
          case "queue":
            setInfo((i) => ({ ...i, secondsLeft: msg.seconds_left, online: msg.online }));
            break;
          case "room_code":
            roomCodeRef.current = msg.room;
            if (visibilityRef.current === "public" && isHostRef.current) {
              publishPublicRoom({
                id: `${game}:${msg.room}`,
                game,
                code: msg.room,
                hostUsername: usernameRef.current,
                label: "PUBLIC LOBBY",
                players: 1,
                maxPlayers: 2,
              });
            }
            setInfo((i) => ({
              ...i,
              roomCode: msg.room,
              isHost: isHostRef.current,
              visibility: visibilityRef.current,
              onStartMatch: startMatch,
              onSetVisibility: setVisibility,
            }));
            setPhase("room");
            break;
          case "matched":
            roomCodeRef.current = msg.room || roomCodeRef.current;
            if (msg.opponent?.cpu) {
              holdForLeaderRef.current = false;
              clearListedRoom();
              setInfo((i) => ({
                ...i,
                me: msg.you,
                opponent: msg.opponent,
                roomCode: msg.room,
                readyToStart: false,
              }));
              setPhase("matched");
            } else if (holdForLeaderRef.current) {
              clearListedRoom();
              setInfo((i) => ({
                ...i,
                me: msg.you,
                opponent: msg.opponent,
                roomCode: msg.room,
                readyToStart: true,
                isHost: isHostRef.current,
                onStartMatch: startMatch,
                onSetVisibility: setVisibility,
              }));
              setPhase("room");
            } else {
              setInfo((i) => ({ ...i, me: msg.you, opponent: msg.opponent, roomCode: msg.room }));
              setPhase("matched");
            }
            break;
          case "wager":
            setInfo((i) => ({ ...i, wager: msg.wager, pot: msg.pot }));
            break;
          case "info":
            setInfo((i) => ({ ...i, note: msg.message }));
            break;
          case "start":
            setPhase("playing");
            break;
          case "error":
          case "opponent_left":
            clearListedRoom();
            holdForLeaderRef.current = false;
            pendingStartMsgsRef.current = [];
            setInfo((i) => ({ ...i, error: msg.message, readyToStart: false }));
            setPhase("idle");
            break;
          case "result":
            clearListedRoom();
            setInfo((i) => ({ ...i, result: msg }));
            setPhase("over");
            break;
          default:
            break;
        }
        cbRef.current?.(msg);
      };

      const keepalive = setInterval(() => {
        if (ws.readyState === WebSocket.OPEN) ws.send(JSON.stringify({ type: "ping" }));
      }, 25000);

      ws.onclose = () => {
        clearInterval(keepalive);
        clearListedRoom();
        if (wsRef.current === ws) wsRef.current = null;
      };
    },
    [game, close, clearListedRoom, flushPendingStart, startMatch, setVisibility]
  );

  const reset = useCallback(() => {
    close();
    setPhase("idle");
    setInfo({});
  }, [close]);

  return { phase, info, connect, send, close, reset, setInfo };
}
