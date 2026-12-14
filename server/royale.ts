import type { Server } from "http";
import { WebSocket, WebSocketServer } from "ws";
import { ALL_ITEMS_BY_ID } from "./catalog.ts";
import { db, grantXp, recordGameChallengeProgress, userFromToken, uuid } from "./store.ts";
import {
  MAPS,
  MapId,
  RARITIES,
  RarityId,
  RoyaleMode,
  WEAPONS,
  WEAPON_LIST,
  WeaponId,
  computeWeaponStats,
  pickRandomMap,
  rollRarity,
} from "../src/lib/royaleData.ts";
import {
  LootSpawn,
  MapLayout,
  generateMapLayout,
  hasLineOfSight,
  resolveCircleCollision,
} from "../src/lib/royaleLayout.ts";
import {
  DEFAULT_PAINTBALL_SKIN,
  PAINTBALL_SKINS,
  PaintballSkinDef,
  sanitizePaintballSkin,
} from "../src/lib/royaleSkins.ts";

const HUMAN_WIN_COINS = 100;
const BOT_WIN_COINS = 25;
const KILL_BONUS_COINS = 10;

interface WrapInfo {
  id: string;
  name: string;
  value: string;
  alt: string;
  pattern: string;
}

interface RoyaleActor {
  id: string;
  uid: string | null;
  ws: WebSocket | null;
  name: string;
  isBot: boolean;
  teamId: number;
  x: number;
  y: number;
  z: number;
  yaw: number;
  pitch: number;
  hp: number;
  shield: number;
  alive: boolean;
  kills: number;
  damage: number;
  weaponId: WeaponId;
  rarity: RarityId;
  wrap: WrapInfo;
  skin: PaintballSkinDef;
  // Bot AI fields
  nextFireAt: number;
  strafeDir: number;
  strafeFlipAt: number;
  roamX: number;
  roamZ: number;
  roamFlipAt: number;
}

interface KillFeedMsg {
  id: string;
  killer: string;
  victim: string;
  weaponName: string;
  rarity: RarityId;
  headshot?: boolean;
  ts: number;
}

interface RoyaleRoom {
  code: string;
  isPrivate: boolean;
  hostId: string;
  mode: RoyaleMode;
  requestedMap: "random" | MapId;
  mapId: MapId;
  mapSeed: number;
  layout: MapLayout | null;
  phase: "waiting" | "playing" | "over";
  actors: RoyaleActor[];
  openedChests: Set<string>;
  loot: LootSpawn[];
  killFeed: KillFeedMsg[];
  stormRadius: number;
  startedAt: number;
  lastStormTickAt: number;
  eliminationOrder: number[]; // teamIds eliminated first -> last
  countdownLeft: number;
  countdownInterval: ReturnType<typeof setInterval> | null;
  simInterval: ReturnType<typeof setInterval> | null;
}

const ROOMS = new Map<string, RoyaleRoom>();

function genCode(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let out = "";
  for (let i = 0; i < 5; i++) out += chars[Math.floor(Math.random() * chars.length)];
  return out;
}

function getWrapForUser(uid: string): WrapInfo {
  const u = db.users.get(uid);
  const eqId = u?.equipped?.weapon_wrap || "wrap_default";
  const item = ALL_ITEMS_BY_ID[eqId] || ALL_ITEMS_BY_ID["wrap_default"];
  return {
    id: item?.id || "wrap_default",
    name: item?.name || "Factory Matte",
    value: item?.value || "#475569",
    alt: item?.alt || "#1e293b",
    pattern: item?.pattern || "solid",
  };
}

function sendJson(ws: WebSocket | null, payload: unknown) {
  if (!ws || ws.readyState !== WebSocket.OPEN) return;
  ws.send(JSON.stringify(payload));
}

function broadcastRoom(room: RoyaleRoom, payload: unknown) {
  for (const a of room.actors) {
    if (!a.isBot) sendJson(a.ws, payload);
  }
}

function cleanupRoom(room: RoyaleRoom) {
  if (room.countdownInterval) {
    clearInterval(room.countdownInterval);
    room.countdownInterval = null;
  }
  if (room.simInterval) {
    clearInterval(room.simInterval);
    room.simInterval = null;
  }
  ROOMS.delete(room.code);
}

export function royaleOnlineCount(): number {
  let count = 0;
  for (const r of ROOMS.values()) {
    count += r.actors.filter((a) => !a.isBot).length;
  }
  return count;
}

function broadcastLobbyState(room: RoyaleRoom) {
  broadcastRoom(room, {
    type: "lobby_state",
    code: room.code,
    isPrivate: room.isPrivate,
    hostId: room.hostId,
    mode: room.mode,
    requestedMap: room.requestedMap,
    countdown: room.countdownLeft,
    players: room.actors.map((a) => ({
      id: a.id,
      name: a.name,
      teamId: a.teamId,
      wrap: a.wrap,
      skin: a.skin,
    })),
  });
}

function startMatch(room: RoyaleRoom) {
  if (room.phase !== "waiting") return;
  if (room.countdownInterval) {
    clearInterval(room.countdownInterval);
    room.countdownInterval = null;
  }

  const resolvedMap = room.requestedMap === "random" ? pickRandomMap() : room.requestedMap;
  room.mapId = resolvedMap;
  room.mapSeed = Math.floor(Math.random() * 999999) + 1;
  const mapDef = MAPS[resolvedMap];
  const layout = generateMapLayout(resolvedMap, room.mapSeed);
  room.layout = layout;
  room.phase = "playing";
  room.stormRadius = mapDef.stormStartRadius;
  room.startedAt = Date.now();
  room.lastStormTickAt = Date.now();
  room.loot = [...layout.initialLoot];
  room.openedChests.clear();
  room.killFeed = [];
  room.eliminationOrder = [];

  // Target total players for this map
  const humans = room.actors.filter((a) => !a.isBot);
  let targetTotal = Math.max(humans.length, mapDef.defaultPlayers);
  if (targetTotal > mapDef.maxPlayers) targetTotal = mapDef.maxPlayers;
  if (room.mode === "duo" && targetTotal % 2 !== 0) {
    targetTotal = Math.min(mapDef.maxPlayers, targetTotal + 1);
  }
  if (targetTotal < 2) targetTotal = 2;

  const BOT_NAMES = ["Vortex", "Nova", "Ghost", "Apex", "Blaze", "Kestrel", "Riptide", "Cinder", "Maverick", "Talon"];
  const botNeed = Math.max(0, targetTotal - humans.length);
  for (let i = 0; i < botNeed; i++) {
    const w = WEAPON_LIST[Math.floor(Math.random() * WEAPON_LIST.length)].id;
    const r = rollRarity();
    room.actors.push({
      id: `bot_${uuid().slice(0, 6)}`,
      uid: null,
      ws: null,
      name: `${BOT_NAMES[i % BOT_NAMES.length]} [CPU]`,
      isBot: true,
      teamId: 0,
      x: 0,
      y: 0,
      z: 0,
      yaw: 0,
      pitch: 0,
      hp: 100,
      shield: 40,
      alive: true,
      kills: 0,
      damage: 0,
      weaponId: w,
      rarity: r,
      wrap: { id: "wrap_default", name: "Factory Polymer Wrap", value: "#475569", alt: "#1e293b", pattern: "solid" },
      skin: PAINTBALL_SKINS[i % 13],
      nextFireAt: Date.now() + 2500 + Math.random() * 1200,
      strafeDir: Math.random() > 0.5 ? 1 : -1,
      strafeFlipAt: Date.now() + 1800,
      roamX: (Math.random() - 0.5) * mapDef.arenaRadius * 0.65,
      roamZ: (Math.random() - 0.5) * mapDef.arenaRadius * 0.65,
      roamFlipAt: Date.now() + 2500,
    });
  }

  // Assign Team IDs & Spawn Points cleanly
  room.actors.forEach((act, idx) => {
    act.teamId = room.mode === "duo" ? Math.floor(idx / 2) + 1 : idx + 1;
    const sp = layout.spawnPoints[idx % layout.spawnPoints.length];
    const jitter = room.mode === "duo" && idx % 2 === 1 ? 1.6 : 0;
    act.x = sp.x + jitter;
    act.z = sp.z;
    act.y = layout.groundHeightAt(act.x, act.z);
    act.yaw = sp.yaw;
    act.hp = 100;
    act.shield = act.isBot ? 40 : 50;
    act.alive = true;
    act.kills = 0;
    act.damage = 0;
  });

  // Notify each human player with their personalized spawn & teamId
  for (const act of room.actors) {
    if (act.isBot) continue;
    sendJson(act.ws, {
      type: "match_start",
      myId: act.id,
      myTeamId: act.teamId,
      mapId: room.mapId,
      mapSeed: room.mapSeed,
      mode: room.mode,
      spawn: { x: act.x, z: act.z, y: act.y, yaw: act.yaw },
    });
  }

  // Server-authoritative 15Hz simulation + state broadcast
  room.simInterval = setInterval(() => tickRoom(room), 66);
}

function dealDamage(
  room: RoyaleRoom,
  target: RoyaleActor,
  dmg: number,
  killerName: string,
  killerActor: RoyaleActor | null,
  weaponName: string,
  rarity: RarityId,
  headshot = false,
) {
  if (!target.alive) return;
  if (killerActor) killerActor.damage += dmg;

  let rem = dmg;
  if (target.shield > 0) {
    const abs = Math.min(target.shield, rem);
    target.shield -= abs;
    rem -= abs;
  }
  if (rem > 0) target.hp = Math.max(0, target.hp - rem);

  if (target.hp <= 0) {
    target.alive = false;
    if (killerActor && killerActor.id !== target.id) {
      killerActor.kills += 1;
      if (killerActor.alive) {
        let siphon = 50;
        if (killerActor.hp < 100) {
          const hpGain = Math.min(100 - killerActor.hp, siphon);
          killerActor.hp += hpGain;
          siphon -= hpGain;
        }
        if (siphon > 0 && killerActor.shield < 100) {
          killerActor.shield = Math.min(100, killerActor.shield + siphon);
        }
      }
    }
    room.killFeed.unshift({
      id: `${Date.now()}_${Math.random()}`,
      killer: killerName,
      victim: target.name,
      weaponName,
      rarity,
      headshot,
      ts: Date.now(),
    });
    if (room.killFeed.length > 5) room.killFeed.length = 5;

    if (room.layout) {
      room.loot.push({
        id: `drop_${target.id}_${Date.now()}`,
        kind: "weapon",
        weaponId: target.weaponId,
        rarity: target.rarity,
        x: Number(target.x.toFixed(2)),
        z: Number(target.z.toFixed(2)),
        y: Number(room.layout.groundHeightAt(target.x, target.z).toFixed(2)),
      });
      const healKind = Math.random() < 0.45 ? "shield" : Math.random() < 0.72 ? "bandage" : "medkit";
      room.loot.push({
        id: `drop_h_${target.id}_${Date.now()}`,
        kind: healKind,
        x: Number((target.x + 0.65).toFixed(2)),
        z: Number((target.z + 0.45).toFixed(2)),
        y: Number(room.layout.groundHeightAt(target.x + 0.65, target.z + 0.45).toFixed(2)),
      });
    }

    // Track team elimination
    const teamStillAlive = room.actors.some((a) => a.teamId === target.teamId && a.alive);
    if (!teamStillAlive && !room.eliminationOrder.includes(target.teamId)) {
      room.eliminationOrder.push(target.teamId);
    }
  }
}

function settleMatch(room: RoyaleRoom, winningTeamId: number | null) {
  if (room.phase === "over") return;
  room.phase = "over";
  if (room.simInterval) {
    clearInterval(room.simInterval);
    room.simInterval = null;
  }

  const humanCount = room.actors.filter((a) => !a.isBot).length;
  const multiHuman = humanCount > 1;
  const totalTeams = new Set(room.actors.map((a) => a.teamId)).size;

  for (const act of room.actors) {
    if (act.isBot || !act.uid) continue;
    const won = winningTeamId !== null && act.teamId === winningTeamId;
    let placement = 1;
    if (!won) {
      const elimIdx = room.eliminationOrder.indexOf(act.teamId);
      placement = elimIdx >= 0 ? Math.max(2, totalTeams - elimIdx) : Math.max(2, totalTeams);
    }
    const baseWin = won ? (multiHuman ? HUMAN_WIN_COINS : BOT_WIN_COINS) : 5;
    const coinsAwarded = baseWin + act.kills * KILL_BONUS_COINS;

    const u = db.users.get(act.uid);
    let xpAwarded = 0;
    let levelUp = false;
    if (u) {
      u.coins += coinsAwarded;
      if (won) {
        u.online_wins += 1;
        u.online_streak += 1;
      } else {
        u.online_losses += 1;
        u.online_streak = 0;
      }
      const xpRes = grantXp(u, won ? 110 : 35 + act.kills * 15);
      xpAwarded = xpRes.xpGained;
      levelUp = xpRes.levelUp;
      recordGameChallengeProgress(u, "royale3d", {
        score: Math.max(10, act.kills * 100 + (won ? 350 : 0)),
        won,
      });
    }

    sendJson(act.ws, {
      type: "match_result",
      won,
      placement,
      totalPlayers: room.actors.length,
      kills: act.kills,
      damage: Math.round(act.damage),
      coins_awarded: coinsAwarded,
      xp_awarded: xpAwarded,
      level_up: levelUp,
      your_coins: u?.coins ?? 0,
    });
  }

  setTimeout(() => cleanupRoom(room), 3000);
}

function tickRoom(room: RoyaleRoom) {
  if (room.phase !== "playing" || !room.layout) return;
  const now = Date.now();
  const dt = 0.066;
  const layout = room.layout;
  const mapDef = MAPS[room.mapId];
  const elapsedSec = (now - room.startedAt) / 1000;

  // Shrink Storm
  const frac = Math.min(1, elapsedSec / mapDef.stormDurationSec);
  room.stormRadius = mapDef.stormStartRadius + (6 - mapDef.stormStartRadius) * frac;

  if (now - room.lastStormTickAt >= 1000) {
    room.lastStormTickAt = now;
    for (const a of room.actors) {
      if (!a.alive) continue;
      if (Math.hypot(a.x, a.z) > room.stormRadius) {
        dealDamage(room, a, 5, "Storm", null, "Storm Surge", "common");
      }
    }
  }

  // Simulate Server Bots
  for (const b of room.actors) {
    if (!b.isBot || !b.alive) continue;

    let bestTarget: { actor: RoyaleActor; dist: number } | null = null;
    for (const other of room.actors) {
      if (!other.alive || other.teamId === b.teamId) continue;
      const d = Math.hypot(other.x - b.x, other.z - b.z);
      if (
        d < (bestTarget ? bestTarget.dist : 56) &&
        hasLineOfSight(layout, b.x, b.y + 1.5, b.z, other.x, other.y + 1.4, other.z)
      ) {
        bestTarget = { actor: other, dist: d };
      }
    }

    let moveX = 0;
    let moveZ = 0;

    if (bestTarget) {
      const t = bestTarget.actor;
      const dx = t.x - b.x;
      const dz = t.z - b.z;
      b.yaw = Math.atan2(-dx, -dz);

      if (now > b.strafeFlipAt) {
        b.strafeDir = -b.strafeDir;
        b.strafeFlipAt = now + 1300 + Math.random() * 1200;
      }
      const rightX = Math.cos(b.yaw) * b.strafeDir;
      const rightZ = -Math.sin(b.yaw) * b.strafeDir;
      const desired = WEAPONS[b.weaponId].category === "shotgun" ? 8 : 17;
      const approach = bestTarget.dist > desired ? 0.6 : bestTarget.dist < desired * 0.6 ? -0.4 : 0;
      moveX = (-Math.sin(b.yaw) * approach + rightX * 0.72) * 4.6;
      moveZ = (-Math.cos(b.yaw) * approach + rightZ * 0.72) * 4.6;

      if (now >= b.nextFireAt) {
        const wDef = WEAPONS[b.weaponId];
        const stats = computeWeaponStats(b.weaponId, b.rarity);
        b.nextFireAt = now + Math.max(360, 1000 / wDef.fireRate) * (1.65 + Math.random() * 0.95);
        if (bestTarget.dist <= stats.range) {
          const hitProb = Math.max(0.11, 0.4 - bestTarget.dist / (stats.range * 1.25));
          if (Math.random() < hitProb) {
            const hitDmg = Math.max(
              3,
              Math.min(28, Math.round(stats.damagePerPellet * (wDef.pellets > 1 ? 2.1 : 0.48))),
            );
            dealDamage(room, t, hitDmg, b.name, b, wDef.name, b.rarity, false);
          }
        }
      }
    } else {
      if (now > b.roamFlipAt || Math.hypot(b.roamX - b.x, b.roamZ - b.z) < 3) {
        const safeR = Math.max(4, room.stormRadius * 0.65);
        const ang = Math.random() * Math.PI * 2;
        b.roamX = Math.cos(ang) * Math.random() * safeR;
        b.roamZ = Math.sin(ang) * Math.random() * safeR;
        b.roamFlipAt = now + 2600 + Math.random() * 2200;
      }
      const dx = b.roamX - b.x;
      const dz = b.roamZ - b.z;
      const dist = Math.hypot(dx, dz) || 1;
      b.yaw = Math.atan2(-dx, -dz);
      moveX = (dx / dist) * 4.9;
      moveZ = (dz / dist) * 4.9;
    }

    const res = resolveCircleCollision(layout, b.x + moveX * dt, b.z + moveZ * dt, b.y, 0.45);
    b.x = res.x;
    b.z = res.z;
    b.y = layout.groundHeightAt(b.x, b.z);
  }

  // Check alive teams & victory condition
  const aliveTeams = new Set<number>();
  let aliveCount = 0;
  let humansAlive = 0;
  for (const a of room.actors) {
    if (a.alive) {
      aliveCount += 1;
      aliveTeams.add(a.teamId);
      if (!a.isBot) humansAlive += 1;
    }
  }

  // Broadcast snapshot
  const publicActors = room.actors.map((a) => ({
    id: a.id,
    name: a.name,
    teamId: a.teamId,
    isBot: a.isBot,
    x: Number(a.x.toFixed(2)),
    y: Number(a.y.toFixed(2)),
    z: Number(a.z.toFixed(2)),
    yaw: Number(a.yaw.toFixed(3)),
    hp: a.hp,
    shield: a.shield,
    alive: a.alive,
    weaponId: a.weaponId,
    rarity: a.rarity,
    wrap: a.wrap,
    skin: a.skin,
  }));

  const openChestList = Array.from(room.openedChests);
  const totalTeams = new Set(room.actors.map((a) => a.teamId)).size;
  for (const act of room.actors) {
    if (act.isBot) continue;
    let yourPlacement = 0;
    if (!act.alive) {
      const elimIdx = room.eliminationOrder.indexOf(act.teamId);
      yourPlacement = elimIdx >= 0 ? Math.max(2, totalTeams - elimIdx) : Math.max(2, aliveTeams.size + 1);
    }
    sendJson(act.ws, {
      type: "state_snapshot",
      actors: publicActors,
      openedChests: openChestList,
      loot: room.loot,
      stormRadius: Number(room.stormRadius.toFixed(1)),
      stormTargetRadius: 6,
      aliveCount,
      teamsAlive: aliveTeams.size,
      totalPlayers: room.actors.length,
      yourPlacement,
      yourHp: act.hp,
      yourShield: act.shield,
      yourAlive: act.alive,
      yourKills: act.kills,
      yourDamage: Math.round(act.damage),
      killFeed: room.killFeed,
    });
  }

  if (aliveTeams.size <= 1) {
    const winTeam = aliveTeams.size === 1 ? Array.from(aliveTeams)[0] : null;
    settleMatch(room, winTeam);
  } else if (humansAlive === 0 && room.actors.some((a) => !a.isBot)) {
    // All human players eliminated
    settleMatch(room, null);
  }
}

export function attachRoyaleWs(server: Server) {
  const wss = new WebSocketServer({ noServer: true });

  server.on("upgrade", (req, socket, head) => {
    const url = new URL(req.url || "/", "http://localhost");
    if (url.pathname !== "/api/ws/royale") return;
    wss.handleUpgrade(req, socket, head, (ws) => {
      wss.emit("connection", ws, req);
    });
  });

  wss.on("connection", (ws, req) => {
    const url = new URL(req.url || "/", "http://localhost");
    const token = url.searchParams.get("token") || "";
    const action = url.searchParams.get("action") || "quick";
    const reqCode = (url.searchParams.get("room") || "").trim().toUpperCase();
    const reqMode = (url.searchParams.get("mode") === "duo" ? "duo" : "solo") as RoyaleMode;
    const reqMapParam = url.searchParams.get("map") || "random";
    const reqMap = (["bloc", "pacific_island", "sunset_isle", "snowy_village"].includes(reqMapParam)
      ? reqMapParam
      : "random") as "random" | MapId;

    const user = userFromToken(token);
    if (!user) {
      sendJson(ws, { type: "error", message: "log in to play Paintball Battlefield online" });
      ws.close();
      return;
    }

    const reqSkinRaw = url.searchParams.get("skin");
    let playerSkin: PaintballSkinDef = DEFAULT_PAINTBALL_SKIN;
    if (reqSkinRaw) {
      try {
        playerSkin = sanitizePaintballSkin(JSON.parse(reqSkinRaw));
      } catch {
        playerSkin = DEFAULT_PAINTBALL_SKIN;
      }
    }

    const actorId = `p_${user.id}_${uuid().slice(0, 4)}`;
    const myActor: RoyaleActor = {
      id: actorId,
      uid: user.id,
      ws,
      name: user.username,
      isBot: false,
      teamId: 1,
      x: 0,
      y: 0,
      z: 0,
      yaw: 0,
      pitch: 0,
      hp: 100,
      shield: 50,
      alive: true,
      kills: 0,
      damage: 0,
      weaponId: "cougar",
      rarity: "common",
      wrap: getWrapForUser(user.id),
      skin: playerSkin,
      nextFireAt: 0,
      strafeDir: 1,
      strafeFlipAt: 0,
      roamX: 0,
      roamZ: 0,
      roamFlipAt: 0,
    };

    let room: RoyaleRoom | undefined;

    if (action === "join") {
      room = ROOMS.get(reqCode);
      if (!room || room.phase !== "waiting") {
        sendJson(ws, { type: "error", message: "room not found or match already launched" });
        ws.close();
        return;
      }
      const cap = room.requestedMap === "random" ? 10 : MAPS[room.requestedMap].maxPlayers;
      if (room.actors.length >= cap) {
        sendJson(ws, { type: "error", message: "room is full" });
        ws.close();
        return;
      }
      room.actors.push(myActor);
      myActor.teamId = room.mode === "duo" ? Math.floor((room.actors.length - 1) / 2) + 1 : room.actors.length;
      broadcastLobbyState(room);
    } else if (action === "create") {
      let code = genCode();
      while (ROOMS.has(code)) code = genCode();
      room = {
        code,
        isPrivate: true,
        hostId: actorId,
        mode: reqMode,
        requestedMap: reqMap,
        mapId: "bloc",
        mapSeed: 1,
        layout: null,
        phase: "waiting",
        actors: [myActor],
        openedChests: new Set(),
        loot: [],
        killFeed: [],
        stormRadius: 50,
        startedAt: 0,
        lastStormTickAt: 0,
        eliminationOrder: [],
        countdownLeft: 0,
        countdownInterval: null,
        simInterval: null,
      };
      ROOMS.set(code, room);
      broadcastLobbyState(room);
    } else {
      // Quick match: join open public waiting room with matching mode/map or create one
      for (const r of ROOMS.values()) {
        if (!r.isPrivate && r.phase === "waiting" && r.mode === reqMode) {
          const cap = r.requestedMap === "random" ? 10 : MAPS[r.requestedMap].maxPlayers;
          if (r.actors.length < cap) {
            room = r;
            break;
          }
        }
      }
      if (room) {
        room.actors.push(myActor);
        myActor.teamId = room.mode === "duo" ? Math.floor((room.actors.length - 1) / 2) + 1 : room.actors.length;
        broadcastLobbyState(room);
      } else {
        let code = genCode();
        while (ROOMS.has(code)) code = genCode();
        room = {
          code,
          isPrivate: false,
          hostId: actorId,
          mode: reqMode,
          requestedMap: reqMap,
          mapId: "bloc",
          mapSeed: 1,
          layout: null,
          phase: "waiting",
          actors: [myActor],
          openedChests: new Set(),
          loot: [],
          killFeed: [],
          stormRadius: 50,
          startedAt: 0,
          lastStormTickAt: 0,
          eliminationOrder: [],
          countdownLeft: 12,
          countdownInterval: null,
          simInterval: null,
        };
        ROOMS.set(code, room);
        broadcastLobbyState(room);
        room.countdownInterval = setInterval(() => {
          if (!room || room.phase !== "waiting") return;
          room.countdownLeft -= 1;
          if (room.countdownLeft <= 0) {
            startMatch(room);
          } else {
            broadcastLobbyState(room);
          }
        }, 1000);
      }
    }

    ws.on("message", (raw) => {
      if (!room) return;
      try {
        const msg = JSON.parse(raw.toString());

        if (msg.type === "start_now") {
          if (room.phase === "waiting" && (room.hostId === actorId || !room.isPrivate)) {
            startMatch(room);
          }
          return;
        }

        if (room.phase !== "playing" || !room.layout) return;

        if (msg.type === "pose" && myActor.alive) {
          const nx = Number(msg.x);
          const nz = Number(msg.z);
          if (Number.isFinite(nx) && Number.isFinite(nz)) {
            const clamped = resolveCircleCollision(room.layout, nx, nz, room.layout.groundHeightAt(nx, nz), 0.4);
            myActor.x = clamped.x;
            myActor.z = clamped.z;
            myActor.y = Number.isFinite(Number(msg.y))
              ? Math.max(room.layout.groundHeightAt(clamped.x, clamped.z) - 0.3, Number(msg.y))
              : room.layout.groundHeightAt(clamped.x, clamped.z);
            myActor.yaw = Number(msg.yaw) || 0;
            myActor.pitch = Number(msg.pitch) || 0;
            if (WEAPONS[msg.weaponId as WeaponId]) myActor.weaponId = msg.weaponId;
            if (RARITIES[msg.rarity as RarityId]) myActor.rarity = msg.rarity;
          }
        } else if (msg.type === "open_chest" && myActor.alive) {
          const chestId = String(msg.chestId || "");
          if (room.openedChests.has(chestId)) return;
          const ch = room.layout.chests.find((c) => c.id === chestId);
          if (!ch) return;
          if (Math.hypot(ch.x - myActor.x, ch.z - myActor.z) > 4.8) return;
          room.openedChests.add(chestId);
          const w = WEAPON_LIST[Math.floor(Math.random() * WEAPON_LIST.length)];
          room.loot.push({
            id: `chest_w_${chestId}`,
            kind: "weapon",
            weaponId: w.id,
            rarity: ch.rarity,
            x: Number((ch.x + 0.9).toFixed(2)),
            z: Number((ch.z + 0.5).toFixed(2)),
            y: room.layout.groundHeightAt(ch.x + 0.9, ch.z + 0.5),
          });
          const hRoll = Math.random();
          room.loot.push({
            id: `chest_c_${chestId}`,
            kind: hRoll < 0.42 ? "shield" : hRoll < 0.74 ? "bandage" : "medkit",
            x: Number((ch.x - 0.9).toFixed(2)),
            z: Number((ch.z - 0.5).toFixed(2)),
            y: room.layout.groundHeightAt(ch.x - 0.9, ch.z - 0.5),
          });
        } else if (msg.type === "pickup_loot" && myActor.alive) {
          const lootId = String(msg.lootId || "");
          const idx = room.loot.findIndex((l) => l.id === lootId);
          if (idx >= 0) {
            const picked = room.loot[idx];
            if (Math.hypot(picked.x - myActor.x, picked.z - myActor.z) <= 4.5) {
              room.loot.splice(idx, 1);
              if (picked.kind === "weapon" && picked.weaponId) {
                myActor.weaponId = picked.weaponId;
                myActor.rarity = picked.rarity || "common";
              }
            }
          }
        } else if (msg.type === "heal" && myActor.alive) {
          if (msg.kind === "shield") myActor.shield = Math.min(100, myActor.shield + 50);
          else if (msg.kind === "medkit") myActor.hp = Math.min(100, myActor.hp + 75);
          else if (msg.kind === "bandage") myActor.hp = Math.min(100, myActor.hp + 25);
        } else if (msg.type === "shoot" && myActor.alive) {
          const targetId = String(msg.targetId || "");
          if (!targetId) return;
          const target = room.actors.find((a) => a.id === targetId);
          if (!target || !target.alive || target.teamId === myActor.teamId) return;

          const wid = WEAPONS[msg.weaponId as WeaponId] ? (msg.weaponId as WeaponId) : myActor.weaponId;
          const rid = RARITIES[msg.rarity as RarityId] ? (msg.rarity as RarityId) : myActor.rarity;
          const stats = computeWeaponStats(wid, rid);
          const dist = Math.hypot(target.x - myActor.x, target.z - myActor.z);
          if (dist > stats.range + 6) return;

          const isHead = Boolean(msg.headshot);
          const maxLegal = isHead ? stats.headDamagePerPellet : stats.damagePerPellet;
          const dmg = Math.max(1, Math.min(maxLegal, Math.round(Number(msg.damage) || stats.damagePerPellet)));
          dealDamage(room, target, dmg, myActor.name, myActor, WEAPONS[wid].name, rid, isHead);
        }
      } catch {
        // ignore malformed packets
      }
    });

    ws.on("close", () => {
      if (!room) return;
      if (room.phase === "waiting") {
        room.actors = room.actors.filter((a) => a.id !== actorId);
        if (room.actors.filter((a) => !a.isBot).length === 0) {
          cleanupRoom(room);
        } else {
          if (room.hostId === actorId) {
            const nextHuman = room.actors.find((a) => !a.isBot);
            if (nextHuman) room.hostId = nextHuman.id;
          }
          broadcastLobbyState(room);
        }
      } else if (room.phase === "playing") {
        if (myActor.alive) {
          myActor.alive = false;
          myActor.hp = 0;
          const teamStillAlive = room.actors.some((a) => a.teamId === myActor.teamId && a.alive);
          if (!teamStillAlive && !room.eliminationOrder.includes(myActor.teamId)) {
            room.eliminationOrder.push(myActor.teamId);
          }
        }
        myActor.ws = null;
        if (room.actors.filter((a) => !a.isBot && a.ws && a.ws.readyState === WebSocket.OPEN).length === 0) {
          cleanupRoom(room);
        }
      }
    });
  });
}
