import { WebSocketServer, WebSocket } from "ws";
import type { Server } from "http";
import { db, grantXp, recordGameChallengeProgress, userFromToken, uuid } from "./store.ts";
import { ALL_ITEMS_BY_ID } from "./catalog.ts";

const VERSUS_GAMES = ["battleships", "tetris", "ttt", "reaction", "pong", "bowling", "golf", "golf3d", "chess", "dragrace", "pool"];
const SHIP_SIZES = [5, 4, 3, 3, 2];
const GRID = 10;
const WIN_COINS = 100;
const CPU_WIN_COINS = 10;
const MAX_WAGER = 1000;
const BOUNTY_STREAK = 3;
const BOUNTY_PER_STREAK = 100;
const QUEUE_SECONDS = 15;

interface Ship {
  size: number;
  cells: string[];
}

interface Player {
  ws: WebSocket | null;
  uid: string;
  username: string;
  wager: number;
  cpu: boolean;
  ready: boolean;
  ships: Ship[];
  hitCells: Set<string>;
  shots: Set<string>;
  cpuTargets: string[];
  paddle_skin: unknown;
  send: (msg: unknown) => void;
  out: () => { id: string; username: string; cpu: boolean; paddle_skin: unknown };
}

interface Room {
  id: string;
  code: string;
  game: string;
  private: boolean;
  players: Player[];
  phase: "waiting" | "placing" | "playing" | "over";
  turn: string | null;
  wager: number;
  timers: ReturnType<typeof setTimeout>[];
  intervals: ReturnType<typeof setInterval>[];
  other: (p: Player) => Player | undefined;
  byId: (uid: string) => Player | undefined;
  broadcast: (msg: unknown) => void;
  clearTimers: () => void;
}

const ROOMS = new Map<string, Room>();
const QUEUE = new Map<string, string[]>();
for (const g of VERSUS_GAMES) QUEUE.set(g, []);

function genCode(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let out = "";
  for (let i = 0; i < 5; i++) out += chars[Math.floor(Math.random() * chars.length)];
  return out;
}

function makePlayer(ws: WebSocket | null, uid: string, username: string, wager = 0, cpu = false, paddleSkin: unknown = null): Player {
  return {
    ws,
    uid,
    username,
    wager: Math.max(0, Math.min(Math.floor(wager || 0), MAX_WAGER)),
    cpu,
    ready: false,
    ships: [],
    hitCells: new Set(),
    shots: new Set(),
    cpuTargets: [],
    paddle_skin: paddleSkin,
    send(msg: unknown) {
      if (cpu || !ws || ws.readyState !== WebSocket.OPEN) return;
      ws.send(JSON.stringify(msg));
    },
    out() {
      return { id: uid, username, cpu, paddle_skin: paddleSkin };
    },
  };
}

function makeRoom(game: string, isPrivate: boolean): Room {
  const room: Room = {
    id: uuid(),
    code: genCode(),
    game,
    private: isPrivate,
    players: [],
    phase: "waiting",
    turn: null,
    wager: 0,
    timers: [],
    intervals: [],
    other(p: Player) {
      return this.players.find((q) => q !== p);
    },
    byId(uid: string) {
      return this.players.find((p) => p.uid === uid);
    },
    broadcast(msg: unknown) {
      for (const p of this.players) p.send(msg);
    },
    clearTimers() {
      for (const t of this.timers) clearTimeout(t);
      for (const iv of this.intervals) clearInterval(iv);
      this.timers = [];
      this.intervals = [];
    },
  };
  return room;
}

export function onlineCounts(): Record<string, number> {
  const counts: Record<string, number> = Object.fromEntries(VERSUS_GAMES.map((g) => [g, 0]));
  for (const r of ROOMS.values()) {
    counts[r.game] = (counts[r.game] || 0) + r.players.filter((p) => !p.cpu).length;
  }
  return counts;
}

function closeRoom(room: Room) {
  room.clearTimers();
  ROOMS.delete(room.code);
  const q = QUEUE.get(room.game);
  if (q) {
    const idx = q.indexOf(room.code);
    if (idx !== -1) q.splice(idx, 1);
  }
}

function randomShips(): Ship[] {
  while (true) {
    const used = new Set<string>();
    const ships: Ship[] = [];
    let ok = true;
    for (const size of SHIP_SIZES) {
      let placed = false;
      for (let attempt = 0; attempt < 200; attempt++) {
        const horiz = Math.random() < 0.5;
        const x = Math.floor(Math.random() * (GRID - (horiz ? size - 1 : 0)));
        const y = Math.floor(Math.random() * (GRID - (horiz ? 0 : size - 1)));
        const cells = Array.from({ length: size }, (_, i) => (horiz ? `${x + i},${y}` : `${x},${y + i}`));
        if (cells.some((c) => used.has(c))) continue;
        cells.forEach((c) => used.add(c));
        ships.push({ size, cells });
        placed = true;
        break;
      }
      if (!placed) {
        ok = false;
        break;
      }
    }
    if (ok) return ships;
  }
}

function validateShips(raw: unknown): Ship[] | null {
  if (!Array.isArray(raw) || raw.length !== SHIP_SIZES.length) return null;
  const ships: Ship[] = [];
  const used = new Set<string>();
  for (const s of raw) {
    const cells = (s as { cells?: unknown })?.cells;
    if (!Array.isArray(cells) || !cells.length) return null;
    const norm: string[] = [];
    for (const c of cells) {
      if (!Array.isArray(c) || c.length !== 2) return null;
      const x = Number(c[0]);
      const y = Number(c[1]);
      if (!Number.isInteger(x) || !Number.isInteger(y) || x < 0 || x >= GRID || y < 0 || y >= GRID) return null;
      const key = `${x},${y}`;
      if (used.has(key)) return null;
      used.add(key);
      norm.push(key);
    }
    const xs = norm.map((k) => Number(k.split(",")[0]));
    const ys = norm.map((k) => Number(k.split(",")[1]));
    const ux = new Set(xs).size;
    const uy = new Set(ys).size;
    const straight = (ux === 1 && uy === norm.length) || (uy === 1 && ux === norm.length);
    const span = ux === 1 ? Math.max(...ys) - Math.min(...ys) + 1 : Math.max(...xs) - Math.min(...xs) + 1;
    if (!straight || span !== norm.length) return null;
    ships.push({ size: norm.length, cells: norm });
  }
  const got = ships.map((s) => s.size).sort((a, b) => a - b);
  const exp = [...SHIP_SIZES].sort((a, b) => a - b);
  if (got.some((v, i) => v !== exp[i])) return null;
  return ships;
}

function takeWagers(room: Room) {
  const humans = room.players.filter((p) => !p.cpu);
  if (humans.length < 2) {
    room.wager = 0;
    return;
  }
  let want = Math.min(...humans.map((p) => p.wager));
  if (want <= 0) {
    room.wager = 0;
    return;
  }
  for (const p of humans) {
    const u = db.users.get(p.uid);
    if (!u || u.coins < want) {
      want = 0;
      break;
    }
  }
  if (want <= 0) {
    room.wager = 0;
    room.broadcast({ type: "info", message: "wager skipped — not enough coins" });
    return;
  }
  room.wager = want;
  for (const p of humans) {
    const u = db.users.get(p.uid);
    if (u) u.coins -= want;
  }
  room.broadcast({ type: "wager", wager: want, pot: want * 2 });
}

function settle(room: Room, winner: Player, reason: string) {
  if (room.phase === "over") return;
  room.phase = "over";
  room.clearTimers();
  const loser = room.other(winner);
  const vsCpu = room.players.some((p) => p.cpu);
  const pot = room.wager * 2;
  const base = vsCpu ? CPU_WIN_COINS : WIN_COINS;
  let bonus = 0;

  let winnerXp = 0;
  let winnerLevelUp = false;
  let winnerNewLevel: number | undefined;
  let loserXp = 0;
  let loserLevelUp = false;
  let loserNewLevel: number | undefined;

  if (!winner.cpu) {
    const wu = db.users.get(winner.uid);
    if (wu) {
      if (!vsCpu) {
        if (loser && !loser.cpu) {
          const lb = db.bounties.get(loser.uid);
          if (lb && lb.active && lb.expires_at > new Date().toISOString()) {
            bonus = lb.streak * BOUNTY_PER_STREAK;
            lb.active = false;
          }
        }
        wu.online_wins += 1;
        wu.online_streak += 1;
        if (wu.online_streak >= BOUNTY_STREAK) {
          db.bounties.set(wu.id, {
            user_id: wu.id,
            username: wu.username,
            streak: wu.online_streak,
            game: room.game,
            active: true,
            created_at: new Date().toISOString(),
            expires_at: new Date(Date.now() + 3 * 86400000).toISOString(),
          });
        }
      }
      wu.coins += base + bonus + pot;
      const xRes = grantXp(wu, vsCpu ? 45 : 130);
      winnerXp = xRes.xpGained;
      winnerLevelUp = xRes.levelUp;
      winnerNewLevel = xRes.newLevel;
      recordGameChallengeProgress(wu, room.game, { score: base + bonus + pot, won: true });
    }
  }

  if (loser && !loser.cpu) {
    const lu = db.users.get(loser.uid);
    if (lu) {
      if (!vsCpu) {
        lu.online_losses += 1;
        lu.online_streak = 0;
      }
      const lxRes = grantXp(lu, vsCpu ? 20 : 50);
      loserXp = lxRes.xpGained;
      loserLevelUp = lxRes.levelUp;
      loserNewLevel = lxRes.newLevel;
      recordGameChallengeProgress(lu, room.game, { score: 0, won: false });
    }
    if (!vsCpu) {
      const lb = db.bounties.get(loser.uid);
      if (lb) lb.active = false;
    }
  }

  db.matches.unshift({
    id: room.id,
    game: room.game,
    mode: vsCpu ? "cpu" : room.private ? "private" : "quick",
    players: room.players.map((p) => p.out()),
    winner_id: winner.uid,
    winner: winner.username,
    loser: loser?.username || null,
    wager: room.wager,
    reason,
    coins: base + bonus + pot,
    bounty_bonus: bonus,
    created_at: new Date().toISOString(),
  });
  if (db.matches.length > 50) db.matches.length = 50;

  for (const p of room.players) {
    const won = p === winner;
    const payout = won ? base + bonus + pot : 0;
    p.send({
      type: "result",
      winner_id: winner.uid,
      winner: winner.username,
      you_won: won,
      reason,
      coins_awarded: payout,
      xp_awarded: p.cpu ? 0 : won ? winnerXp : loserXp,
      level_up: p.cpu ? false : won ? winnerLevelUp : loserLevelUp,
      new_level: p.cpu ? undefined : won ? winnerNewLevel : loserNewLevel,
      wager: room.wager,
      bounty_bonus: won ? bonus : 0,
      your_coins: p.cpu ? 0 : db.users.get(p.uid)?.coins || 0,
    });
  }
  closeRoom(room);
}

function bsFire(target: Player, key: string) {
  let hit = false;
  let sunk = 0;
  for (const ship of target.ships) {
    if (ship.cells.includes(key)) {
      hit = true;
      target.hitCells.add(key);
      if (ship.cells.every((c) => target.hitCells.has(c))) sunk = ship.size;
      break;
    }
  }
  const dead = target.ships.every((s) => s.cells.every((c) => target.hitCells.has(c)));
  return { hit, sunk, dead };
}

function cpuTurn(room: Room) {
  const t = setTimeout(() => {
    if (room.phase !== "playing") return;
    const cpu = room.players.find((p) => p.cpu);
    const human = cpu ? room.other(cpu) : undefined;
    if (!cpu || !human || room.turn !== cpu.uid) return;

    let key: string | undefined;
    while (cpu.cpuTargets.length) {
      const cand = cpu.cpuTargets.shift()!;
      if (!cpu.shots.has(cand)) {
        key = cand;
        break;
      }
    }
    if (!key) {
      const free: string[] = [];
      for (let x = 0; x < GRID; x++) {
        for (let y = 0; y < GRID; y++) {
          const k = `${x},${y}`;
          if (!cpu.shots.has(k)) free.push(k);
        }
      }
      if (!free.length) return;
      key = free[Math.floor(Math.random() * free.length)];
    }

    cpu.shots.add(key);
    const res = bsFire(human, key);
    if (res.hit) {
      const [x, y] = key.split(",").map(Number);
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = x + dx;
        const ny = y + dy;
        if (nx >= 0 && nx < GRID && ny >= 0 && ny < GRID) {
          cpu.cpuTargets.push(`${nx},${ny}`);
        }
      }
    }

    room.turn = human.uid;
    room.broadcast({
      type: "fire_result",
      shooter: cpu.uid,
      cell: key,
      hit: res.hit,
      sunk: res.sunk,
      turn: room.turn,
    });
    if (res.dead) settle(room, cpu, "all ships sunk");
  }, 450);
  room.timers.push(t);
}

function bsStart(room: Room) {
  room.phase = "playing";
  takeWagers(room);
  room.turn = room.players[Math.floor(Math.random() * room.players.length)].uid;
  room.broadcast({ type: "start", turn: room.turn, grid: GRID, ships: SHIP_SIZES });
  if (room.byId(room.turn)?.cpu) cpuTurn(room);
}

function bsHandle(room: Room, me: Player, msg: { type?: string; ships?: unknown; x?: number; y?: number }) {
  if (msg.type === "place" && room.phase === "placing") {
    const ships = validateShips(msg.ships);
    if (!ships) {
      me.send({ type: "error", message: "invalid fleet layout" });
      return;
    }
    me.ships = ships;
    me.ready = true;
    me.send({ type: "placed" });
    const opp = room.other(me);
    if (opp) {
      opp.send({ type: "opponent_ready" });
      if (opp.ready) bsStart(room);
    }
    return;
  }

  if (msg.type === "fire" && room.phase === "playing") {
    if (room.turn !== me.uid) return;
    const x = Number(msg.x);
    const y = Number(msg.y);
    if (!Number.isInteger(x) || !Number.isInteger(y) || x < 0 || x >= GRID || y < 0 || y >= GRID) return;
    const key = `${x},${y}`;
    if (me.shots.has(key)) return;
    me.shots.add(key);
    const target = room.other(me);
    if (!target) return;
    const res = bsFire(target, key);
    room.turn = target.uid;
    room.broadcast({
      type: "fire_result",
      shooter: me.uid,
      cell: key,
      hit: res.hit,
      sunk: res.sunk,
      turn: room.turn,
    });
    if (res.dead) settle(room, me, "all ships sunk");
    else if (target.cpu) cpuTurn(room);
  }
}

function matched(room: Room) {
  for (const p of room.players) {
    const opp = room.other(p);
    p.send({
      type: "matched",
      room: room.code,
      game: room.game,
      you: p.out(),
      opponent: opp ? opp.out() : null,
    });
  }
  if (room.game === "battleships") {
    room.phase = "placing";
    room.broadcast({ type: "placing", grid: GRID, ships: SHIP_SIZES });
  } else {
    room.phase = "playing";
    takeWagers(room);
    room.turn = room.players[0].uid;
    room.broadcast({
      type: "start",
      game: room.game,
      turn: room.turn,
      host: room.players[0].uid,
    });
  }
}

function addCpu(room: Room) {
  if (room.players.length > 1 || room.phase !== "waiting") return;
  const q = QUEUE.get(room.game);
  if (q) {
    const idx = q.indexOf(room.code);
    if (idx !== -1) q.splice(idx, 1);
  }
  const cpuSkin = { value: "#ff2fb9", pattern: "solid" };
  const cpu = makePlayer(null, `cpu_${room.code}`, "CPU", 0, true, cpuSkin);
  cpu.ships = randomShips();
  cpu.ready = true;
  room.players.push(cpu);
  matched(room);
}

export function attachVersusWs(server: Server) {
  const wss = new WebSocketServer({ noServer: true });

  server.on("upgrade", (req, socket, head) => {
    const url = new URL(req.url || "/", "http://localhost");
    if (url.pathname !== "/api/ws/versus") return;
    wss.handleUpgrade(req, socket, head, (ws) => {
      wss.emit("connection", ws, req);
    });
  });

  wss.on("connection", (ws, req) => {
    const url = new URL(req.url || "/", "http://localhost");
    const token = url.searchParams.get("token") || "";
    const game = url.searchParams.get("game") || "battleships";
    const mode = url.searchParams.get("mode") || "quick";
    const code = (url.searchParams.get("room") || "").trim().toUpperCase();
    const wager = Number(url.searchParams.get("wager") || 0);

    if (!VERSUS_GAMES.includes(game)) {
      ws.send(JSON.stringify({ type: "error", message: "unknown game" }));
      ws.close();
      return;
    }

    const user = userFromToken(token);
    if (!user) {
      ws.send(JSON.stringify({ type: "error", message: "log in to play online" }));
      ws.close();
      return;
    }

    const paddleId = user.equipped?.paddle || "paddle_default";
    const paddleSkin = ALL_ITEMS_BY_ID[paddleId] || ALL_ITEMS_BY_ID.paddle_default || { value: "#b6ff00", pattern: "solid" };
    const me = makePlayer(ws, user.id, user.username, wager, false, paddleSkin);
    let room: Room | undefined;

    for (const r of [...ROOMS.values()]) {
      const dup = r.byId(me.uid);
      if (dup) {
        if (dup.ws && dup.ws.readyState === WebSocket.OPEN) dup.ws.close();
        const opp = r.other(dup);
        if (r.phase === "playing" && opp) settle(r, opp, "opponent disconnected");
        else {
          opp?.send({ type: "opponent_left", message: "opponent disconnected" });
          closeRoom(r);
        }
      }
    }

    if (mode === "solo") {
      room = makeRoom(game, true);
      ROOMS.set(room.code, room);
      room.players.push(me);
      addCpu(room);
    } else if (mode === "private" && code) {
      room = ROOMS.get(code);
      if (!room || room.game !== game || room.players.length >= 2 || room.phase !== "waiting") {
        me.send({ type: "error", message: "that room code isn't available" });
        ws.close();
        return;
      }
      room.players.push(me);
      matched(room);
    } else if (mode === "private") {
      room = makeRoom(game, true);
      ROOMS.set(room.code, room);
      room.players.push(me);
      me.send({ type: "room_code", room: room.code, game });
    } else {
      const q = QUEUE.get(game) || [];
      const waitingCode = q.find((c) => {
        const r = ROOMS.get(c);
        return r && r.players.length === 1 && r.phase === "waiting" && r.players[0].uid !== me.uid;
      });
      if (waitingCode) {
        const idx = q.indexOf(waitingCode);
        if (idx !== -1) q.splice(idx, 1);
        room = ROOMS.get(waitingCode)!;
        room.players.push(me);
        matched(room);
      } else {
        room = makeRoom(game, false);
        ROOMS.set(room.code, room);
        room.players.push(me);
        q.push(room.code);
        let left = QUEUE_SECONDS;
        room.broadcast({ type: "queue", seconds_left: left, online: onlineCounts() });
        const iv = setInterval(() => {
          left -= 1;
          if (!room || room.phase !== "waiting" || room.players.length > 1) {
            clearInterval(iv);
            return;
          }
          if (left <= 0) {
            clearInterval(iv);
            addCpu(room);
          } else {
            room.broadcast({ type: "queue", seconds_left: left, online: onlineCounts() });
          }
        }, 1000);
        room.intervals.push(iv);
      }
    }

    ws.on("message", (raw) => {
      if (!room) return;
      try {
        const msg = JSON.parse(String(raw));
        if (msg.type === "ping") {
          me.send({ type: "pong" });
          return;
        }
        if (msg.type === "play_cpu") {
          addCpu(room);
          return;
        }
        if (msg.type === "quit") {
          const opp = room.other(me);
          if (room.phase === "playing" && opp) settle(room, opp, "opponent forfeited");
          else {
            closeRoom(room);
            opp?.send({ type: "opponent_left", message: "opponent left" });
          }
          ws.close();
          return;
        }
        if (room.game === "battleships") {
          bsHandle(room, me, msg);
        } else {
          if (msg.type === "game_win") {
            settle(room, me, msg.reason || "victory");
          } else if (msg.type === "game_loss") {
            const opp = room.other(me);
            if (opp) settle(room, opp, msg.reason || "defeat");
          } else if (msg.type === "game_draw") {
            if (room.phase !== "over") {
              room.phase = "over";
              room.clearTimers();
              const vsCpu = room.players.some((p) => p.cpu);
              const reason = msg.reason || "draw";
              for (const p of room.players) {
                if (p.cpu) continue;
                const u = db.users.get(p.uid);
                let xp = 0;
                let lvlUp = false;
                let newLvl: number | undefined;
                if (u) {
                  if (room.wager > 0) u.coins += room.wager;
                  const xRes = grantXp(u, vsCpu ? 25 : 65);
                  xp = xRes.xpGained;
                  lvlUp = xRes.levelUp;
                  newLvl = xRes.newLevel;
                }
                p.send({
                  type: "result",
                  winner_id: null,
                  winner: "DRAW",
                  you_won: false,
                  draw: true,
                  reason,
                  coins_awarded: room.wager,
                  xp_awarded: xp,
                  level_up: lvlUp,
                  new_level: newLvl,
                  wager: room.wager,
                  bounty_bonus: 0,
                  your_coins: u?.coins || 0,
                });
              }
              closeRoom(room);
            }
          } else if (msg.type === "forfeit") {
            const opp = room.other(me);
            if (opp) settle(room, opp, "opponent surrendered");
          } else {
            const opp = room.other(me);
            if (opp) {
              opp.send({ ...msg, sender: me.uid });
            }
          }
        }
      } catch {
        // ignore malformed frames
      }
    });

    ws.on("close", () => {
      if (room && ROOMS.has(room.code)) {
        const opp = room.other(me);
        if (room.phase === "playing" && opp) settle(room, opp, "opponent disconnected");
        else {
          opp?.send({ type: "opponent_left", message: "opponent left" });
          closeRoom(room);
        }
      }
    });
  });
}
