import type { Server } from "http";
import { WebSocket, WebSocketServer } from "ws";
import { ALL_ITEMS_BY_ID, FREE_ITEMS } from "./catalog.ts";
import { db, grantXp, recordGameChallengeProgress, userFromToken, uuid } from "./store.ts";

export type StumblCourseId =
  | "neon_gauntlet"
  | "frostbite_slopes"
  | "hex_drop"
  | "skyline_spinners"
  | "lava_citadel";

export const STUMBL_COURSES: StumblCourseId[] = [
  "neon_gauntlet",
  "frostbite_slopes",
  "hex_drop",
  "skyline_spinners",
  "lava_citadel",
];

const COURSE_FINISH_Z: Record<StumblCourseId, number> = {
  neon_gauntlet: -146,
  frostbite_slopes: -154,
  hex_drop: -136,
  skyline_spinners: -156,
  lava_citadel: -162,
};

const BOT_NAMES = [
  "BeanKing",
  "WobbleBot",
  "CrownChaser",
  "GlitchBean",
  "YeetMaster",
  "FrostyBoi",
  "TurboJelly",
  "PuddingPop",
  "BumperPro",
  "ApexBean",
];

const BOT_COLORS = [
  "#ff2fb9",
  "#00e5ff",
  "#b6ff00",
  "#facc15",
  "#fb923c",
  "#a78bfa",
  "#34d399",
  "#f43f5e",
];

const BOT_HATS = ["none", "crown", "tophat", "propeller", "halo", "horns", "headphones", "santa"];

interface StumblSkinPayload {
  id?: string;
  name?: string;
  bodyColor: string;
  bellyColor: string;
  visorColor: string;
  pattern: string;
  hat: string;
  accessory: string;
  face: string;
}

const HEX_RE = /^#[0-9a-fA-F]{6}$/;
function sanitizeSkin(raw: unknown): StumblSkinPayload {
  const obj = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  return {
    id: typeof obj.id === "string" ? obj.id.slice(0, 32) : "custom",
    name: typeof obj.name === "string" ? obj.name.slice(0, 28) : "Bean Runner",
    bodyColor: typeof obj.bodyColor === "string" && HEX_RE.test(obj.bodyColor) ? obj.bodyColor : "#ff2fb9",
    bellyColor: typeof obj.bellyColor === "string" && HEX_RE.test(obj.bellyColor) ? obj.bellyColor : "#ffffff",
    visorColor: typeof obj.visorColor === "string" && HEX_RE.test(obj.visorColor) ? obj.visorColor : "#0f172a",
    pattern: typeof obj.pattern === "string" ? obj.pattern.slice(0, 20) : "solid",
    hat: typeof obj.hat === "string" ? obj.hat.slice(0, 20) : "none",
    accessory: typeof obj.accessory === "string" ? obj.accessory.slice(0, 20) : "none",
    face: typeof obj.face === "string" ? obj.face.slice(0, 20) : "happy",
  };
}

interface Runner {
  id: string;
  uid: string | null;
  ws: WebSocket | null;
  name: string;
  isBot: boolean;
  skin: StumblSkinPayload;
  x: number;
  y: number;
  z: number;
  yaw: number;
  anim: "idle" | "run" | "jump" | "dive" | "bonk";
  checkpoint: number;
  finished: boolean;
  finishPlace: number | null;
  finishTimeMs: number | null;
  // bot tuning
  botSpeed: number;
  botLaneOffset: number;
  botPhase: number;
  botStumbleUntil: number;
}

interface StumblRoom {
  id: string;
  code: string;
  isPrivate: boolean;
  hostId: string;
  requestedCourse: "random" | StumblCourseId;
  courseId: StumblCourseId;
  round: number;
  phase: "waiting" | "playing" | "over";
  countdown: number;
  countdownTimer: ReturnType<typeof setInterval> | null;
  tickTimer: ReturnType<typeof setInterval> | null;
  startedAt: number;
  runners: Runner[];
  finishOrder: string[];
  settled: boolean;
}

function getServerRoundMult(round: number) {
  const r = Math.max(1, round);
  if (r === 1) return { botSpeedMult: 0.84, stumbleChance: 0.018, rewardMult: 1.0 };
  if (r === 2) return { botSpeedMult: 0.98, stumbleChance: 0.012, rewardMult: 1.25 };
  if (r === 3) return { botSpeedMult: 1.1, stumbleChance: 0.008, rewardMult: 1.5 };
  if (r === 4) return { botSpeedMult: 1.22, stumbleChance: 0.005, rewardMult: 1.8 };
  return {
    botSpeedMult: Math.min(1.42, 1.22 + (r - 4) * 0.06),
    stumbleChance: 0.003,
    rewardMult: Math.round((2.0 + (r - 5) * 0.3) * 100) / 100,
  };
}

const ROOMS = new Map<string, StumblRoom>();

function genCode(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let out = "";
  for (let i = 0; i < 5; i++) out += chars[Math.floor(Math.random() * chars.length)];
  return out;
}

function sendJson(ws: WebSocket | null, data: unknown) {
  if (!ws || ws.readyState !== WebSocket.OPEN) return;
  try {
    ws.send(JSON.stringify(data));
  } catch {
    // ignore
  }
}

function broadcast(room: StumblRoom, data: unknown) {
  const payload = JSON.stringify(data);
  for (const r of room.runners) {
    if (!r.isBot && r.ws && r.ws.readyState === WebSocket.OPEN) {
      try {
        r.ws.send(payload);
      } catch {
        // ignore
      }
    }
  }
}

export function stumblOnlineCount(): number {
  let n = 0;
  for (const room of ROOMS.values()) {
    for (const r of room.runners) {
      if (!r.isBot && r.ws && r.ws.readyState === WebSocket.OPEN) n += 1;
    }
  }
  return n;
}

function broadcastLobby(room: StumblRoom) {
  broadcast(room, {
    type: "lobby_state",
    code: room.code,
    isPrivate: room.isPrivate,
    hostId: room.hostId,
    requestedCourse: room.requestedCourse,
    round: room.round,
    countdown: room.countdown,
    players: room.runners
      .filter((r) => !r.isBot)
      .map((r) => ({
        id: r.id,
        name: r.name,
        skin: r.skin,
      })),
  });
}

function startMatch(room: StumblRoom) {
  if (room.phase !== "waiting") return;
  if (room.countdownTimer) {
    clearInterval(room.countdownTimer);
    room.countdownTimer = null;
  }

  room.courseId =
    room.requestedCourse === "random"
      ? STUMBL_COURSES[Math.floor(Math.random() * STUMBL_COURSES.length)]
      : room.requestedCourse;
  room.phase = "playing";
  room.startedAt = Date.now();
  room.finishOrder = [];
  room.settled = false;

  const roundCfg = getServerRoundMult(room.round);

  // Fill remaining slots up to 8 runners with AI Stumbl Bots
  const targetTotal = 8;
  const usedNames = new Set(room.runners.map((r) => r.name));
  let botIdx = 0;
  while (room.runners.length < targetTotal) {
    const baseName = BOT_NAMES[botIdx % BOT_NAMES.length];
    const name = usedNames.has(baseName) ? `${baseName}${botIdx + 1}` : baseName;
    usedNames.add(name);
    const bodyColor = BOT_COLORS[botIdx % BOT_COLORS.length];
    const bellyColor = BOT_COLORS[(botIdx + 3) % BOT_COLORS.length];
    room.runners.push({
      id: `bot_${botIdx}_${uuid().slice(0, 6)}`,
      uid: null,
      ws: null,
      name,
      isBot: true,
      skin: {
        id: `bot_skin_${botIdx}`,
        name,
        bodyColor,
        bellyColor,
        visorColor: "#111827",
        pattern: botIdx % 2 === 0 ? "stripes" : "polka",
        hat: BOT_HATS[botIdx % BOT_HATS.length],
        accessory: botIdx % 3 === 0 ? "cape" : "none",
        face: botIdx % 2 === 0 ? "happy" : "shades",
      },
      x: 0,
      y: 1.5,
      z: 0,
      yaw: 0,
      anim: "run",
      checkpoint: 0,
      finished: false,
      finishPlace: null,
      finishTimeMs: null,
      botSpeed: (7.3 + (botIdx % 4) * 0.52 + Math.random() * 0.65) * roundCfg.botSpeedMult,
      botLaneOffset: ((botIdx % 5) - 2) * 2.1,
      botPhase: Math.random() * Math.PI * 2,
      botStumbleUntil: 0,
    });
    botIdx += 1;
  }

  // Assign staggered starting grid positions
  const cols = 4;
  room.runners.forEach((r, idx) => {
    const row = Math.floor(idx / cols);
    const col = idx % cols;
    r.x = (col - 1.5) * 2.5;
    r.y = 1.6;
    r.z = 4 + row * 2.6;
    r.yaw = Math.PI; // facing -Z
    r.checkpoint = 0;
    r.finished = false;
    r.finishPlace = null;
    r.finishTimeMs = null;
  });

  // Notify each human player of match start
  for (const r of room.runners) {
    if (!r.isBot) {
      sendJson(r.ws, {
        type: "match_start",
        myId: r.id,
        courseId: room.courseId,
        round: room.round,
        spawn: { x: r.x, y: r.y, z: r.z },
        runners: room.runners.map((p) => ({
          id: p.id,
          name: p.name,
          isBot: p.isBot,
          skin: p.skin,
          x: p.x,
          y: p.y,
          z: p.z,
          yaw: p.yaw,
        })),
      });
    }
  }

  const finishZ = COURSE_FINISH_Z[room.courseId];
  const maxRaceMs = 95_000; // 95s race cap

  room.tickTimer = setInterval(() => {
    if (room.phase !== "playing") return;
    const now = Date.now();
    const elapsedMs = now - room.startedAt;
    const dt = 0.05;

    // 3s countdown before bots start running
    const racing = elapsedMs > 3000;

    if (racing) {
      for (const r of room.runners) {
        if (!r.isBot || r.finished) continue;

        // Occasional playful stumble on obstacles
        if (now < r.botStumbleUntil) {
          r.anim = "bonk";
          r.z += 2.2 * dt;
          continue;
        }
        if (Math.random() < roundCfg.stumbleChance && r.z < -12 && r.z > finishZ + 12) {
          r.botStumbleUntil = now + 700 + Math.random() * 600;
          r.anim = "bonk";
          continue;
        }

        // Advance toward finishZ with sinusoidal weaving
        const t = elapsedMs * 0.001 + r.botPhase;
        const targetX = r.botLaneOffset + Math.sin(t * 1.4) * 2.2;
        const dx = targetX - r.x;
        r.x += Math.max(-4.5 * dt, Math.min(4.5 * dt, dx));
        r.z -= r.botSpeed * dt;
        r.yaw = Math.PI + Math.atan2(dx, r.botSpeed) * 0.25;
        const jumpWave = Math.sin(t * 2.8);
        r.y = jumpWave > 0.72 ? 1.6 + (jumpWave - 0.72) * 5.0 : 1.6;
        r.anim = r.y > 1.7 ? "jump" : "run";

        if (r.z <= finishZ) {
          r.z = finishZ;
          r.finished = true;
          r.finishTimeMs = elapsedMs;
          room.finishOrder.push(r.id);
          r.finishPlace = room.finishOrder.length;
        }
      }
    }

    // Check if all humans finished or time expired
    const humans = room.runners.filter((r) => !r.isBot);
    const allHumansFinished = humans.length > 0 && humans.every((h) => h.finished);
    const anyHumanConnected = humans.some((h) => h.ws && h.ws.readyState === WebSocket.OPEN);

    if (!anyHumanConnected) {
      cleanupRoom(room);
      return;
    }

    broadcast(room, {
      type: "race_snapshot",
      elapsedMs,
      finishedCount: room.finishOrder.length,
      runners: room.runners.map((r) => ({
        id: r.id,
        name: r.name,
        isBot: r.isBot,
        x: Math.round(r.x * 100) / 100,
        y: Math.round(r.y * 100) / 100,
        z: Math.round(r.z * 100) / 100,
        yaw: Math.round(r.yaw * 100) / 100,
        anim: r.anim,
        finished: r.finished,
        finishPlace: r.finishPlace,
        finishTimeMs: r.finishTimeMs,
      })),
    });

    if (allHumansFinished || elapsedMs >= maxRaceMs || room.finishOrder.length >= room.runners.length) {
      settleRace(room);
    }
  }, 50);
}

function settleRace(room: StumblRoom) {
  if (room.settled) return;
  room.settled = true;
  room.phase = "over";
  if (room.tickTimer) {
    clearInterval(room.tickTimer);
    room.tickTimer = null;
  }

  // Rank remaining unfinished runners by furthest -Z progress
  const unfinished = room.runners
    .filter((r) => !r.finished)
    .sort((a, b) => a.z - b.z);
  for (const r of unfinished) {
    room.finishOrder.push(r.id);
    r.finishPlace = room.finishOrder.length;
  }

  const podium = room.runners
    .slice()
    .sort((a, b) => (a.finishPlace ?? 99) - (b.finishPlace ?? 99))
    .map((r) => ({
      id: r.id,
      name: r.name,
      isBot: r.isBot,
      place: r.finishPlace ?? 99,
      finishTimeMs: r.finishTimeMs,
      skin: r.skin,
    }));

  const roundCfg = getServerRoundMult(room.round);
  for (const r of room.runners) {
    if (r.isBot || !r.uid) continue;
    const place = r.finishPlace ?? 8;
    const won = place === 1;
    const baseCoins =
      place === 1 ? 150 : place === 2 ? 95 : place === 3 ? 65 : place <= 5 ? 35 : 20;
    const baseXp = place === 1 ? 120 : place <= 3 ? 80 : 45;
    const coins = Math.round(baseCoins * roundCfg.rewardMult);
    const xp = Math.round(baseXp * roundCfg.rewardMult);
    const u = db.users.get(r.uid);
    if (u) {
      u.coins += coins;
      if (won) {
        u.online_wins = (u.online_wins || 0) + 1;
        u.online_streak = (u.online_streak || 0) + 1;
      }
      grantXp(u, xp);

      // Record high score on stumbl leaderboard (higher = faster/better)
      const timeSec = r.finishTimeMs ? Math.max(1, Math.round(r.finishTimeMs / 100) / 10) : 95;
      const raceScore = Math.max(100, Math.round(((100 - Math.min(95, timeSec)) * 25 + (9 - place) * 150) * roundCfg.rewardMult));
      db.scores.push({
        id: uuid(),
        game: "stumbl",
        handle: u.username,
        user_id: u.id,
        score: raceScore,
        time_seconds: timeSec,
        timestamp: new Date().toISOString(),
      });
      recordGameChallengeProgress(u, "stumbl", { score: raceScore, won });
    }

    sendJson(r.ws, {
      type: "race_over",
      courseId: room.courseId,
      round: room.round,
      yourPlace: place,
      won,
      coins_awarded: coins,
      xp_awarded: xp,
      podium,
    });
  }
}

function cleanupRoom(room: StumblRoom) {
  if (room.countdownTimer) clearInterval(room.countdownTimer);
  if (room.tickTimer) clearInterval(room.tickTimer);
  room.countdownTimer = null;
  room.tickTimer = null;
  ROOMS.delete(room.id);
}

export function attachStumblWs(server: Server) {
  const wss = new WebSocketServer({ noServer: true });

  server.on("upgrade", (req, socket, head) => {
    const url = new URL(req.url || "/", "http://localhost");
    if (url.pathname !== "/api/ws/stumbl") return;
    wss.handleUpgrade(req, socket, head, (ws) => {
      wss.emit("connection", ws, req);
    });
  });

  wss.on("connection", (ws, req) => {
    const url = new URL(req.url || "/", "http://localhost");
    const token = url.searchParams.get("token") || "";
    const action = url.searchParams.get("action") || "quick";
    const reqCode = (url.searchParams.get("room") || "").trim().toUpperCase();
    const reqCourseParam = url.searchParams.get("course") || "random";
    const requestedCourse = (
      STUMBL_COURSES.includes(reqCourseParam as StumblCourseId) ? reqCourseParam : "random"
    ) as "random" | StumblCourseId;

    const user = userFromToken(token);
    if (!user) {
      sendJson(ws, { type: "error", message: "log in to play Stumbl Rush online" });
      ws.close();
      return;
    }

    const reqRound = Math.max(1, Math.min(20, Math.floor(Number(url.searchParams.get("round") || 1) || 1)));

    let skin: StumblSkinPayload;
    try {
      skin = sanitizeSkin(JSON.parse(url.searchParams.get("skin") || "{}"));
    } catch {
      skin = sanitizeSkin(null);
    }
    const requestedSkinId = skin.id || "bean_bubblegum";
    const catalogSkin = ALL_ITEMS_BY_ID[requestedSkinId];
    const ownsSkin =
      requestedSkinId === "bean_bubblegum" ||
      FREE_ITEMS.includes(requestedSkinId) ||
      user.inventory.includes(requestedSkinId) ||
      (catalogSkin && catalogSkin.price === 0);
    if (!ownsSkin) {
      skin = sanitizeSkin({
        id: "bean_bubblegum",
        name: "Bubblegum Bean",
        bodyColor: "#ff2fb9",
        bellyColor: "#fbcfe8",
        visorColor: "#111827",
        pattern: "solid",
        hat: "none",
        accessory: "none",
        face: "happy",
      });
    }

    let room: StumblRoom | undefined;
    if (action === "join") {
      if (!reqCode) {
        sendJson(ws, { type: "error", message: "enter a room code" });
        ws.close();
        return;
      }
      room = [...ROOMS.values()].find((r) => r.code === reqCode && r.phase === "waiting");
      if (!room) {
        sendJson(ws, { type: "error", message: "room not found or race already started" });
        ws.close();
        return;
      }
    } else if (action === "create") {
      room = {
        id: uuid(),
        code: genCode(),
        isPrivate: true,
        hostId: user.id,
        requestedCourse,
        courseId: requestedCourse === "random" ? "neon_gauntlet" : requestedCourse,
        round: reqRound,
        phase: "waiting",
        countdown: 12,
        countdownTimer: null,
        tickTimer: null,
        startedAt: 0,
        runners: [],
        finishOrder: [],
        settled: false,
      };
      ROOMS.set(room.id, room);
    } else {
      // Quick match: join open public waiting room
      room = [...ROOMS.values()].find(
        (r) => !r.isPrivate && r.phase === "waiting" && r.runners.length < 8
      );
      if (!room) {
        room = {
          id: uuid(),
          code: genCode(),
          isPrivate: false,
          hostId: user.id,
          requestedCourse,
          courseId: requestedCourse === "random" ? "neon_gauntlet" : requestedCourse,
          round: reqRound,
          phase: "waiting",
          countdown: 8,
          countdownTimer: null,
          tickTimer: null,
          startedAt: 0,
          runners: [],
          finishOrder: [],
          settled: false,
        };
        ROOMS.set(room.id, room);
        room.countdownTimer = setInterval(() => {
          if (!room || room.phase !== "waiting") return;
          room.countdown -= 1;
          if (room.countdown <= 0) {
            startMatch(room);
          } else {
            broadcastLobby(room);
          }
        }, 1000);
      }
    }

    // Avoid duplicate entry for same user
    const existingIdx = room.runners.findIndex((r) => r.uid === user.id);
    if (existingIdx !== -1) room.runners.splice(existingIdx, 1);

    const runner: Runner = {
      id: user.id,
      uid: user.id,
      ws,
      name: user.username,
      isBot: false,
      skin,
      x: 0,
      y: 1.6,
      z: 4,
      yaw: Math.PI,
      anim: "idle",
      checkpoint: 0,
      finished: false,
      finishPlace: null,
      finishTimeMs: null,
      botSpeed: 0,
      botLaneOffset: 0,
      botPhase: 0,
      botStumbleUntil: 0,
    };
    room.runners.push(runner);
    broadcastLobby(room);

    ws.on("message", (raw) => {
      let msg: Record<string, unknown>;
      try {
        msg = JSON.parse(String(raw));
      } catch {
        return;
      }

      if (msg.type === "start_now" && room!.phase === "waiting" && room!.hostId === runner.id) {
        startMatch(room!);
        return;
      }

      if (msg.type === "set_course" && room!.phase === "waiting" && room!.hostId === runner.id) {
        const c = String(msg.course || "random");
        room!.requestedCourse = (
          STUMBL_COURSES.includes(c as StumblCourseId) ? c : "random"
        ) as "random" | StumblCourseId;
        broadcastLobby(room!);
        return;
      }

      if (msg.type === "pose" && room!.phase === "playing") {
        if (typeof msg.x === "number" && Number.isFinite(msg.x)) runner.x = msg.x;
        if (typeof msg.y === "number" && Number.isFinite(msg.y)) runner.y = msg.y;
        if (typeof msg.z === "number" && Number.isFinite(msg.z)) runner.z = msg.z;
        if (typeof msg.yaw === "number" && Number.isFinite(msg.yaw)) runner.yaw = msg.yaw;
        if (typeof msg.anim === "string") {
          const a = msg.anim;
          if (a === "idle" || a === "run" || a === "jump" || a === "dive" || a === "bonk") {
            runner.anim = a;
          }
        }
        if (typeof msg.checkpoint === "number") runner.checkpoint = msg.checkpoint;

        if (!runner.finished && msg.finished === true) {
          runner.finished = true;
          runner.finishTimeMs = Date.now() - room!.startedAt;
          room!.finishOrder.push(runner.id);
          runner.finishPlace = room!.finishOrder.length;
        }
      }
    });

    ws.on("close", () => {
      if (!room) return;
      const idx = room.runners.findIndex((r) => r.id === runner.id);
      if (idx !== -1 && room.phase === "waiting") {
        room.runners.splice(idx, 1);
      } else if (idx !== -1) {
        room.runners[idx].ws = null;
      }
      const humansLeft = room.runners.filter((r) => !r.isBot && r.ws && r.ws.readyState === WebSocket.OPEN);
      if (humansLeft.length === 0) {
        cleanupRoom(room);
      } else if (room.phase === "waiting") {
        if (room.hostId === runner.id) room.hostId = humansLeft[0].id;
        broadcastLobby(room);
      }
    });
  });
}
