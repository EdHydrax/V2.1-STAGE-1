import { useSyncExternalStore } from "react";

export interface LobbyInvitePayload {
  id: string;
  game: string;
  gameLabel: string;
  code: string;
  fromUsername: string;
  modeLabel?: string;
  visibility?: "public" | "private";
  createdAt: number;
}

export interface PublicRoomListing {
  id: string;
  game: string;
  code: string;
  hostUsername: string;
  label: string;
  players: number;
  maxPlayers: number;
  updatedAt: number;
}

const INVITE_PREFIX = "[[EB_LOBBY_INVITE:";
const INVITE_SUFFIX = "]]";
const ROOM_DIR_KEY = "eb_public_rooms_v1";
const SEEN_INVITES_KEY = "eb_seen_lobby_invites_v1";

export function encodeLobbyInvite(payload: Omit<LobbyInvitePayload, "id" | "createdAt">): string {
  const full: LobbyInvitePayload = {
    ...payload,
    id: `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`,
    createdAt: Date.now(),
  };
  return `${INVITE_PREFIX}${JSON.stringify(full)}${INVITE_SUFFIX}`;
}

export function parseLobbyInvite(body: string): LobbyInvitePayload | null {
  if (!body || !body.startsWith(INVITE_PREFIX) || !body.endsWith(INVITE_SUFFIX)) return null;
  try {
    const raw = body.slice(INVITE_PREFIX.length, -INVITE_SUFFIX.length);
    const parsed = JSON.parse(raw);
    if (!parsed?.game || !parsed?.code) return null;
    return parsed as LobbyInvitePayload;
  } catch {
    return null;
  }
}

export function formatLobbyInviteSummary(invite: LobbyInvitePayload): string {
  return `🎮 Lobby Invite: ${invite.gameLabel} (Code ${invite.code})`;
}

// Pending join navigation store
let pendingJoin: { game: string; code: string; seq: number } | null = null;
const joinSubs = new Set<() => void>();

export function triggerLobbyJoin(game: string, code: string) {
  pendingJoin = { game, code, seq: (pendingJoin?.seq || 0) + 1 };
  joinSubs.forEach((fn) => fn());
  window.dispatchEvent(new CustomEvent("eb:lobby-join", { detail: pendingJoin }));
}

export function clearPendingLobbyJoin(game?: string) {
  if (!pendingJoin) return;
  if (game && pendingJoin.game !== game) return;
  pendingJoin = null;
  joinSubs.forEach((fn) => fn());
}

export function usePendingLobbyJoin() {
  return useSyncExternalStore(
    (fn) => {
      joinSubs.add(fn);
      return () => joinSubs.delete(fn);
    },
    () => pendingJoin
  );
}

// Public Room Directory (localStorage + BroadcastChannel sync)
const roomSubs = new Set<() => void>();
let roomChannel: BroadcastChannel | null = null;

function ensureRoomChannel() {
  if (roomChannel || typeof BroadcastChannel === "undefined") return roomChannel;
  try {
    roomChannel = new BroadcastChannel("eb_public_rooms_chan_v1");
    roomChannel.onmessage = () => {
      roomSubs.forEach((fn) => fn());
    };
  } catch {
    roomChannel = null;
  }
  return roomChannel;
}

function readPublicRooms(): PublicRoomListing[] {
  try {
    const raw = localStorage.getItem(ROOM_DIR_KEY);
    if (!raw) return [];
    const list = JSON.parse(raw);
    if (!Array.isArray(list)) return [];
    const cutoff = Date.now() - 10 * 60 * 1000;
    return list.filter((r: PublicRoomListing) => r && r.updatedAt > cutoff);
  } catch {
    return [];
  }
}

function writePublicRooms(rooms: PublicRoomListing[]) {
  try {
    localStorage.setItem(ROOM_DIR_KEY, JSON.stringify(rooms));
  } catch {
    // ignore
  }
  ensureRoomChannel()?.postMessage({ type: "sync" });
  roomSubs.forEach((fn) => fn());
}

export function publishPublicRoom(room: Omit<PublicRoomListing, "updatedAt">) {
  const existing = readPublicRooms().filter((r) => !(r.game === room.game && r.code === room.code));
  writePublicRooms([{ ...room, updatedAt: Date.now() }, ...existing].slice(0, 24));
}

export function removePublicRoom(game: string, code: string) {
  if (!code) return;
  const next = readPublicRooms().filter((r) => !(r.game === game && r.code === code));
  writePublicRooms(next);
}

export function listPublicRooms(game?: string): PublicRoomListing[] {
  const all = readPublicRooms();
  return game ? all.filter((r) => r.game === game) : all;
}

export function subscribePublicRooms(cb: () => void) {
  ensureRoomChannel();
  roomSubs.add(cb);
  const onStorage = (e: StorageEvent) => {
    if (e.key === ROOM_DIR_KEY) cb();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    roomSubs.delete(cb);
    window.removeEventListener("storage", onStorage);
  };
}

// Local seen invites tracking so dismissed invites don't re-popup
export function markInviteSeen(inviteId: string) {
  try {
    const raw = localStorage.getItem(SEEN_INVITES_KEY);
    const arr: string[] = raw ? JSON.parse(raw) : [];
    if (!arr.includes(inviteId)) {
      localStorage.setItem(SEEN_INVITES_KEY, JSON.stringify([inviteId, ...arr].slice(0, 80)));
    }
  } catch {
    // ignore
  }
}

export function isInviteSeen(inviteId: string): boolean {
  try {
    const raw = localStorage.getItem(SEEN_INVITES_KEY);
    const arr: string[] = raw ? JSON.parse(raw) : [];
    return arr.includes(inviteId);
  } catch {
    return false;
  }
}
