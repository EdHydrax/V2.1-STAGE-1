import type { Server } from "http";
import crypto from "crypto";
import { WebSocketServer, WebSocket } from "ws";
import { db, grantXp, publicUser, recordGameChallengeProgress, userFromToken } from "./store.ts";
import { levelFromXp } from "./catalog.ts";
import {
  VALID_BETS,
  betKeyOf,
  isRouletteWin,
  rouletteColour,
  rouletteMultiplier,
} from "./rouletteLogic.ts";

interface BetChip {
  key: string;
  bet_type: string;
  number: number | null;
  amount: number;
  currency: "coins" | "diamonds";
}

interface Seat {
  uid: string;
  username: string;
  avatar: string;
  level: number;
  seatColor: string;
  ws: WebSocket;
  chipActions: BetChip[];
  ready: boolean;
  lastStake: number;
  lastReturn: number;
  lastNet: number;
  lastDiamondStake: number;
  lastDiamondReturn: number;
  lastDiamondNet: number;
  lastXp: number;
}

interface RouletteRoom {
  code: string;
  isPrivate: boolean;
  phase: "betting" | "spinning" | "result";
  round: number;
  countdownEndsAt: number | null;
  countdownTimer: ReturnType<typeof setTimeout> | null;
  settleTimer: ReturnType<typeof setTimeout> | null;
  nextRoundTimer: ReturnType<typeof setTimeout> | null;
  players: Map<string, Seat>;
  history: Array<{ n: number; c: "red" | "black" | "green" }>;
  lastResult: { result: number; colour: "red" | "black" | "green"; round: number } | null;
}

const SEAT_COLORS = [
  "#b6ff00",
  "#00e5ff",
  "#ff2fb9",
  "#facc15",
  "#fb923c",
  "#a78bfa",
  "#34d399",
  "#f87171",
];

const ROOMS = new Map<string, RouletteRoom>();
const MAX_PLAYERS_PER_TABLE = 8;
const MAX_TOTAL_BET_PER_ROUND = 2500;
const MAX_TOTAL_DIAMOND_BET_PER_ROUND = 50;
const BET_COUNTDOWN_MS = 12000;

function makeCode(): string {
  const chars = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
  for (let attempt = 0; attempt < 40; attempt++) {
    let out = "";
    for (let i = 0; i < 5; i++) out += chars[crypto.randomInt(0, chars.length)];
    if (!ROOMS.has(out)) return out;
  }
  return "R" + crypto.randomInt(1000, 9999);
}

function createRoom(code: string, isPrivate: boolean): RouletteRoom {
  return {
    code,
    isPrivate,
    phase: "betting",
    round: 1,
    countdownEndsAt: null,
    countdownTimer: null,
    settleTimer: null,
    nextRoundTimer: null,
    players: new Map(),
    history: [],
    lastResult: null,
  };
}

function aggregateBets(actions: BetChip[]) {
  const byKey = new Map<string, BetChip>();
  for (const a of actions) {
    const mapKey = `${a.currency}:${a.key}`;
    const existing = byKey.get(mapKey);
    if (existing) existing.amount += a.amount;
    else byKey.set(mapKey, { ...a });
  }
  return [...byKey.values()];
}

function seatStake(seat: Seat, currency: "coins" | "diamonds" = "coins"): number {
  return seat.chipActions
    .filter((a) => a.currency === currency)
    .reduce((s, a) => s + a.amount, 0);
}

function serializeRoom(room: RouletteRoom) {
  const allBets: Array<{
    uid: string;
    username: string;
    seatColor: string;
    key: string;
    bet_type: string;
    number: number | null;
    amount: number;
    currency: "coins" | "diamonds";
  }> = [];

  const players = [...room.players.values()].map((s) => {
    const agg = aggregateBets(s.chipActions);
    for (const b of agg) {
      allBets.push({
        uid: s.uid,
        username: s.username,
        seatColor: s.seatColor,
        key: b.key,
        bet_type: b.bet_type,
        number: b.number,
        amount: b.amount,
        currency: b.currency,
      });
    }
    return {
      uid: s.uid,
      username: s.username,
      avatar: s.avatar,
      level: s.level,
      seatColor: s.seatColor,
      ready: s.ready,
      totalBet: seatStake(s, "coins"),
      totalDiamondBet: seatStake(s, "diamonds"),
      bets: agg,
      lastNet: s.lastNet,
      lastReturn: s.lastReturn,
      lastDiamondNet: s.lastDiamondNet,
      lastDiamondReturn: s.lastDiamondReturn,
    };
  });

  return {
    code: room.code,
    isPrivate: room.isPrivate,
    phase: room.phase,
    round: room.round,
    countdownEndsAt: room.countdownEndsAt,
    players,
    allBets,
    history: room.history,
    lastResult: room.lastResult,
  };
}

function sendTo(ws: WebSocket, payload: unknown) {
  if (ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(payload));
  }
}

function broadcastState(room: RouletteRoom) {
  const state = serializeRoom(room);
  for (const s of room.players.values()) {
    sendTo(s.ws, { type: "table_state", table: state, you_uid: s.uid });
  }
}

function refundSeat(seat: Seat) {
  const coinRefund = seatStake(seat, "coins");
  const diamondRefund = seatStake(seat, "diamonds");
  const total = coinRefund + diamondRefund;
  if (total > 0) {
    const u = db.users.get(seat.uid);
    if (u) {
      if (coinRefund > 0) u.coins += coinRefund;
      if (diamondRefund > 0) u.diamonds = (u.diamonds || 0) + diamondRefund;
    }
    seat.chipActions = [];
    seat.ready = false;
  }
  return total;
}

function clearTimers(room: RouletteRoom) {
  if (room.countdownTimer) {
    clearTimeout(room.countdownTimer);
    room.countdownTimer = null;
  }
  if (room.settleTimer) {
    clearTimeout(room.settleTimer);
    room.settleTimer = null;
  }
  if (room.nextRoundTimer) {
    clearTimeout(room.nextRoundTimer);
    room.nextRoundTimer = null;
  }
}

function cleanupRoomIfEmpty(room: RouletteRoom) {
  if (room.players.size === 0) {
    clearTimers(room);
    room.phase = "betting";
    room.countdownEndsAt = null;
    if (room.code !== "PUBLIC-1") {
      ROOMS.delete(room.code);
    }
  }
}

function scheduleCountdown(room: RouletteRoom) {
  if (room.phase !== "betting") return;
  const hasAnyBet = [...room.players.values()].some((s) => s.chipActions.length > 0);
  if (!hasAnyBet) {
    if (room.countdownTimer) {
      clearTimeout(room.countdownTimer);
      room.countdownTimer = null;
    }
    room.countdownEndsAt = null;
    return;
  }
  if (!room.countdownTimer) {
    room.countdownEndsAt = Date.now() + BET_COUNTDOWN_MS;
    room.countdownTimer = setTimeout(() => {
      room.countdownTimer = null;
      triggerSpin(room);
    }, BET_COUNTDOWN_MS);
  }
}

function triggerSpin(room: RouletteRoom) {
  if (room.phase !== "betting") return;
  const hasAnyBet = [...room.players.values()].some((s) => s.chipActions.length > 0);
  if (!hasAnyBet) {
    room.countdownEndsAt = null;
    broadcastState(room);
    return;
  }

  if (room.countdownTimer) {
    clearTimeout(room.countdownTimer);
    room.countdownTimer = null;
  }
  room.countdownEndsAt = null;
  room.phase = "spinning";

  const result = crypto.randomInt(0, 37);
  const colour = rouletteColour(result);

  // Compute and commit payouts server-side immediately so disconnects mid-spin never lose balances
  const seatOutcomes = new Map<
    string,
    {
      totalStake: number;
      totalReturn: number;
      net: number;
      diamondStake: number;
      diamondReturn: number;
      diamondNet: number;
      xpAwarded: number;
      levelUp: boolean;
      newLevel: number;
    }
  >();

  for (const s of room.players.values()) {
    const agg = aggregateBets(s.chipActions);
    const totalStake = seatStake(s, "coins");
    const diamondStake = seatStake(s, "diamonds");
    let totalReturn = 0;
    let diamondReturn = 0;
    for (const b of agg) {
      if (isRouletteWin(b.bet_type, b.number, result)) {
        const ret = b.amount * (rouletteMultiplier(b.bet_type) + 1);
        if (b.currency === "diamonds") diamondReturn += ret;
        else totalReturn += ret;
      }
    }
    const net = totalReturn - totalStake;
    const diamondNet = diamondReturn - diamondStake;
    const u = db.users.get(s.uid);
    let xpAwarded = 0;
    let levelUp = false;
    let newLevel = s.level;
    if (u && (totalStake > 0 || diamondStake > 0)) {
      if (totalReturn > 0) u.coins += totalReturn;
      if (diamondReturn > 0) u.diamonds = (u.diamonds || 0) + diamondReturn;
      const xpRes = grantXp(u, net > 0 || diamondNet > 0 ? 32 : 16);
      xpAwarded = xpRes.xpGained;
      levelUp = xpRes.levelUp;
      newLevel = xpRes.newLevel;
      s.level = newLevel;
      recordGameChallengeProgress(u, "roulette", {
        score: Math.max(totalReturn, net > 0 ? net : 0),
        won: net > 0 || diamondNet > 0,
      });
    }
    s.lastStake = totalStake;
    s.lastReturn = totalReturn;
    s.lastNet = net;
    s.lastDiamondStake = diamondStake;
    s.lastDiamondReturn = diamondReturn;
    s.lastDiamondNet = diamondNet;
    s.lastXp = xpAwarded;
    seatOutcomes.set(s.uid, {
      totalStake,
      totalReturn,
      net,
      diamondStake,
      diamondReturn,
      diamondNet,
      xpAwarded,
      levelUp,
      newLevel,
    });
  }

  for (const s of room.players.values()) {
    sendTo(s.ws, {
      type: "spin_start",
      result,
      colour,
      round: room.round,
      table: serializeRoom(room),
    });
  }

  room.settleTimer = setTimeout(() => {
    room.settleTimer = null;
    room.phase = "result";
    room.lastResult = { result, colour, round: room.round };
    room.history = [{ n: result, c: colour }, ...room.history].slice(0, 14);

    const summary = [...room.players.values()]
      .filter((s) => s.lastStake > 0 || s.lastDiamondStake > 0)
      .map((s) => ({
        uid: s.uid,
        username: s.username,
        seatColor: s.seatColor,
        stake: s.lastStake,
        returned: s.lastReturn,
        net: s.lastNet,
        diamondStake: s.lastDiamondStake,
        diamondReturned: s.lastDiamondReturn,
        diamondNet: s.lastDiamondNet,
      }));

    for (const s of room.players.values()) {
      const u = db.users.get(s.uid);
      const outcome = seatOutcomes.get(s.uid);
      sendTo(s.ws, {
        type: "spin_settled",
        result,
        colour,
        round: room.round,
        summary,
        you: outcome
          ? {
              ...outcome,
              user: u ? publicUser(u) : null,
            }
          : null,
        table: serializeRoom(room),
      });
    }

    room.nextRoundTimer = setTimeout(() => {
      room.nextRoundTimer = null;
      room.phase = "betting";
      room.round += 1;
      room.countdownEndsAt = null;
      for (const s of room.players.values()) {
        s.chipActions = [];
        s.ready = false;
      }
      broadcastState(room);
    }, 2800);
  }, 3200);
}

function findOrCreatePublicRoom(): RouletteRoom {
  for (const r of ROOMS.values()) {
    if (!r.isPrivate && r.players.size < MAX_PLAYERS_PER_TABLE) return r;
  }
  const code = ROOMS.has("PUBLIC-1") ? `PUB-${ROOMS.size + 1}` : "PUBLIC-1";
  const room = createRoom(code, false);
  ROOMS.set(code, room);
  return room;
}

function pickSeatColor(room: RouletteRoom): string {
  const used = new Set([...room.players.values()].map((s) => s.seatColor));
  for (const c of SEAT_COLORS) {
    if (!used.has(c)) return c;
  }
  return SEAT_COLORS[room.players.size % SEAT_COLORS.length];
}

export function attachRouletteWs(server: Server) {
  const wss = new WebSocketServer({ noServer: true });
  if (!ROOMS.has("PUBLIC-1")) {
    ROOMS.set("PUBLIC-1", createRoom("PUBLIC-1", false));
  }

  server.on("upgrade", (req, socket, head) => {
    const url = new URL(req.url || "/", "http://localhost");
    if (url.pathname !== "/api/ws/roulette") return;
    wss.handleUpgrade(req, socket, head, (ws) => {
      wss.emit("connection", ws, req);
    });
  });

  wss.on("connection", (ws, req) => {
    const url = new URL(req.url || "/", "http://localhost");
    const token = url.searchParams.get("token") || "";
    const mode = url.searchParams.get("mode") || "public";
    const roomCode = (url.searchParams.get("room") || "").trim().toUpperCase();

    const user = userFromToken(token);
    if (!user || user.banned) {
      sendTo(ws, { type: "error", message: "log in to play multiplayer roulette" });
      ws.close();
      return;
    }

    // Disconnect previous socket for same user if already seated
    for (const r of ROOMS.values()) {
      const prev = r.players.get(user.id);
      if (prev) {
        if (r.phase === "betting") refundSeat(prev);
        if (prev.ws.readyState === WebSocket.OPEN) prev.ws.close();
        r.players.delete(user.id);
        broadcastState(r);
        cleanupRoomIfEmpty(r);
      }
    }

    let room: RouletteRoom | undefined;
    if (mode === "private" && roomCode) {
      room = ROOMS.get(roomCode);
      if (!room) {
        sendTo(ws, { type: "error", message: `table ${roomCode} not found` });
        ws.close();
        return;
      }
      if (room.players.size >= MAX_PLAYERS_PER_TABLE) {
        sendTo(ws, { type: "error", message: "that roulette table is full (max 8)" });
        ws.close();
        return;
      }
    } else if (mode === "private") {
      const code = makeCode();
      room = createRoom(code, true);
      ROOMS.set(code, room);
    } else {
      room = findOrCreatePublicRoom();
    }

    const seat: Seat = {
      uid: user.id,
      username: user.username,
      avatar: user.avatar || "cat",
      level: levelFromXp(user.xp || 0).level,
      seatColor: pickSeatColor(room),
      ws,
      chipActions: [],
      ready: false,
      lastStake: 0,
      lastReturn: 0,
      lastNet: 0,
      lastDiamondStake: 0,
      lastDiamondReturn: 0,
      lastDiamondNet: 0,
      lastXp: 0,
    };
    room.players.set(user.id, seat);

    sendTo(ws, {
      type: "joined",
      you_uid: user.id,
      user: publicUser(user),
      table: serializeRoom(room),
    });
    broadcastState(room);

    ws.on("message", (raw) => {
      if (!room) return;
      let msg: Record<string, unknown>;
      try {
        msg = JSON.parse(raw.toString());
      } catch {
        return;
      }
      const liveUser = db.users.get(user.id);
      if (!liveUser) return;

      if (msg.type === "ping") return;

      if (msg.type === "place_bet") {
        if (room.phase !== "betting") {
          sendTo(ws, { type: "error", message: "wait for the current spin to finish" });
          return;
        }
        const betType = String(msg.bet_type || "");
        const num = msg.number != null ? Number(msg.number) : null;
        const amount = Math.floor(Number(msg.amount));
        const currency: "coins" | "diamonds" =
          msg.currency === "diamonds" ? "diamonds" : "coins";
        if (!VALID_BETS.has(betType)) {
          sendTo(ws, { type: "error", message: "unknown bet spot" });
          return;
        }
        if (betType === "number" && (num === null || !Number.isInteger(num) || num < 0 || num > 36)) {
          sendTo(ws, { type: "error", message: "pick a valid number 0-36" });
          return;
        }
        if (currency === "diamonds") {
          if (!Number.isFinite(amount) || amount < 1 || amount > 25) {
            sendTo(ws, { type: "error", message: "diamond chip must be between 1 and 25 diamonds" });
            return;
          }
          if (seatStake(seat, "diamonds") + amount > MAX_TOTAL_DIAMOND_BET_PER_ROUND) {
            sendTo(ws, { type: "error", message: `max table wager is ${MAX_TOTAL_DIAMOND_BET_PER_ROUND} diamonds` });
            return;
          }
          if ((liveUser.diamonds || 0) < amount) {
            sendTo(ws, { type: "error", message: "not enough diamonds for that chip" });
            return;
          }
          liveUser.diamonds = (liveUser.diamonds || 0) - amount;
        } else {
          if (!Number.isFinite(amount) || amount < 10 || amount > 1000) {
            sendTo(ws, { type: "error", message: "chip must be between 10 and 1000 coins" });
            return;
          }
          if (seatStake(seat, "coins") + amount > MAX_TOTAL_BET_PER_ROUND) {
            sendTo(ws, { type: "error", message: `max table wager is ${MAX_TOTAL_BET_PER_ROUND} coins` });
            return;
          }
          if (liveUser.coins < amount) {
            sendTo(ws, { type: "error", message: "not enough coins for that chip" });
            return;
          }
          liveUser.coins -= amount;
        }

        seat.chipActions.push({
          key: betKeyOf(betType, betType === "number" ? num : null),
          bet_type: betType,
          number: betType === "number" ? num : null,
          amount,
          currency,
        });
        seat.ready = false;

        scheduleCountdown(room);
        sendTo(ws, { type: "user_sync", user: publicUser(liveUser) });
        broadcastState(room);
        return;
      }

      if (msg.type === "undo_bet") {
        if (room.phase !== "betting") return;
        const popped = seat.chipActions.pop();
        if (popped) {
          if (popped.currency === "diamonds") {
            liveUser.diamonds = (liveUser.diamonds || 0) + popped.amount;
          } else {
            liveUser.coins += popped.amount;
          }
          seat.ready = false;
          scheduleCountdown(room);
          sendTo(ws, { type: "user_sync", user: publicUser(liveUser) });
          broadcastState(room);
        }
        return;
      }

      if (msg.type === "clear_bets") {
        if (room.phase !== "betting") return;
        const refunded = refundSeat(seat);
        if (refunded > 0) {
          scheduleCountdown(room);
          sendTo(ws, { type: "user_sync", user: publicUser(liveUser) });
          broadcastState(room);
        }
        return;
      }

      if (msg.type === "spin_now") {
        if (room.phase !== "betting") return;
        const hasAnyBet = [...room.players.values()].some((s) => s.chipActions.length > 0);
        if (!hasAnyBet) {
          sendTo(ws, { type: "error", message: "place at least one chip on the felt first" });
          return;
        }
        seat.ready = true;
        const bettingPlayers = [...room.players.values()].filter((s) => s.chipActions.length > 0);
        const allReady = bettingPlayers.length > 0 && bettingPlayers.every((s) => s.ready);
        if (allReady && room.players.size <= 1) {
          triggerSpin(room);
        } else if (allReady && [...room.players.values()].every((s) => s.ready || s.chipActions.length === 0)) {
          triggerSpin(room);
        } else {
          broadcastState(room);
        }
      }
    });

    ws.on("close", () => {
      if (!room) return;
      const existing = room.players.get(user.id);
      if (existing && existing.ws === ws) {
        if (room.phase === "betting") {
          refundSeat(existing);
        }
        room.players.delete(user.id);
        if (room.phase === "betting") scheduleCountdown(room);
        broadcastState(room);
        cleanupRoomIfEmpty(room);
      }
    });
  });
}
