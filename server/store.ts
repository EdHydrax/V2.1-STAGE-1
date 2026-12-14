import crypto from "crypto";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import type { Request, Response, NextFunction } from "express";
import {
  ALL_ITEMS_BY_ID,
  CANVAS_H,
  CANVAS_W,
  FREE_ITEMS,
  GAME_CHALLENGE_GROUPS,
  LEVEL_REWARDS,
  WALL_OF_FAME_NAMES,
  levelFromXp,
  type LevelRewardDef,
} from "./catalog.ts";

export const START_COINS = 500;
export const DAILY_COINS = 200;
export const JWT_SECRET = process.env.JWT_SECRET || crypto.randomBytes(32).toString("hex");
export const USERNAME_RE = /^[A-Za-z0-9_.-]{3,20}$/;

export interface UserDoc {
  id: string;
  username: string;
  username_lower: string;
  password_hash: string;
  coins: number;
  diamonds: number;
  inventory: string[];
  equipped: Record<string, string>;
  last_daily: string | null;
  is_admin: boolean;
  banned?: boolean;
  avatar: string;
  unlocked_avatars: string[];
  wishlist: string[];
  redeemed: string[];
  claimed_sets: string[];
  completed_challenges: string[];
  challenge_progress: Record<string, number>;
  cars: string[];
  car: string;
  car_colors: Record<string, string>;
  owned_paints?: Record<string, string[]>;
  car_liveries?: Record<string, string>;
  owned_liveries?: Record<string, string[]>;
  car_cosmetics?: Record<string, Record<string, string>>;
  owned_cosmetics?: Record<string, string[]>;
  car_engine_swaps?: Record<string, string>;
  owned_engine_swaps?: Record<string, string[]>;
  car_tunes?: Record<string, { gear_ratio: number; nitro_tune: number; tire_psi: number }>;
  garage: Record<string, number>;
  online_wins: number;
  online_losses: number;
  online_streak: number;
  xp: number;
  claimed_level_rewards: number[];
  free_crates?: Record<string, number>;
  last_score_at?: number;
  last_play_xp_at?: number;
  last_drag_payout_at?: number;
  canvas_last?: string;
  created_at: string;
}

export interface GuestbookDoc {
  id: string;
  name: string;
  message: string;
  timestamp: string;
}

export interface WallDoc {
  id: string;
  name: string;
  note: string;
  og?: boolean;
  timestamp: string;
}

export interface ScoreDoc {
  id?: string;
  game: string;
  handle: string;
  user_id: string | null;
  score: number;
  time_seconds?: number;
  timestamp: string;
}

export interface EditionDoc {
  id: string;
  item_id: string;
  rarity: string;
  serial: number;
  supply: number | null;
  owner_id: string;
  owner_username: string;
  minted_at: string;
  crate_id: string;
}

export interface TradeDoc {
  id: string;
  edition_id: string;
  item_id: string;
  rarity: string;
  serial: number;
  supply: number | null;
  ask_coins: number;
  from_id: string;
  from_username: string;
  to_username: string | null;
  status: "open" | "accepted" | "cancelled" | "declined";
  created_at: string;
  closed_at?: string;
}

export interface DeckDoc {
  id: string;
  user_id: string;
  title: string;
  cards: Array<{ front: string; back: string }>;
  updated_at: string;
}

export interface FocusSessionDoc {
  id: string;
  user_id: string;
  minutes: number;
  label: string;
  started_at: string;
  status: "running" | "done";
  coins?: number;
  day?: string;
  completed_at?: string;
}

export interface BountyDoc {
  user_id: string;
  username: string;
  streak: number;
  game: string;
  active: boolean;
  created_at: string;
  expires_at: string;
}

export interface MatchDoc {
  id: string;
  game: string;
  mode: string;
  players: Array<{ id: string; username: string; cpu: boolean }>;
  winner_id: string;
  winner: string;
  loser: string | null;
  wager: number;
  reason: string;
  coins: number;
  bounty_bonus: number;
  created_at: string;
}

export interface CanvasLogDoc {
  user: string;
  x: number;
  y: number;
  colour: number;
  at: string;
}

export interface LotteryTicket {
  id: string;
  user_id: string;
  username: string;
  timestamp: string;
}

export interface LotteryWinner {
  round: number;
  winner_name: string;
  prize: number;
  drawn_at: string;
}

export interface LotteryState {
  round: number;
  draw_time: string;
  base_pool: number;
  bonus_pool: number;
  tickets: LotteryTicket[];
  history: LotteryWinner[];
}

export interface DailyChallenge {
  id: string;
  title: string;
  desc: string;
  category: "arcade" | "versus" | "community";
  scope?: "daily" | "weekly";
  target: number;
  reward_coins: number;
  reward_diamonds: number;
}

export interface AdminGiftDoc {
  id: string;
  title: string;
  message: string;
  coins: number;
  diamonds: number;
  xp: number;
  from_username: string;
  created_at: string;
  expires_at: string | null;
  claimed_by: string[];
}

export interface FriendshipDoc {
  users: [string, string];
  since: string;
}

export interface FriendRequestDoc {
  id: string;
  from_id: string;
  to_id: string;
  status: "pending" | "accepted" | "declined";
  created_at: string;
}

export interface DirectMessageDoc {
  id: string;
  from_id: string;
  to_id: string;
  body: string;
  read: boolean;
  created_at: string;
}

export interface AdminEffectDoc {
  id: string;
  type: string;
  intensity: number;
  started_at: string;
  expires_at: string | null;
  triggered_by: string;
}

export interface AdminPopupDoc {
  id: string;
  title: string;
  message: string;
  style: "chaos" | "snow" | "party" | "alert" | "gold";
  cta_tab?: string;
  cta_label?: string;
  from_username: string;
  created_at: string;
  expires_at: string | null;
}

export interface ItemDiscountEntry {
  pct: number;
  label: string;
  expires_at: string | null;
}

export interface AdminAbuseState {
  effects: AdminEffectDoc[];
  popups: AdminPopupDoc[];
  global_discount_pct: number;
  global_discount_label: string;
  global_discount_expires_at: string | null;
  item_discounts: Record<string, ItemDiscountEntry>;
}

const TWO_DAYS_MS = 2 * 86400 * 1000;

function nextLotteryDrawIso(fromMs = Date.now()): string {
  const bucket = Math.floor(fromMs / TWO_DAYS_MS) + 1;
  return new Date(bucket * TWO_DAYS_MS).toISOString();
}

// In-memory store (seeded on boot)
export const db = {
  users: new Map<string, UserDoc>(),
  guestbook: [] as GuestbookDoc[],
  wall: [] as WallDoc[],
  scores: [] as ScoreDoc[],
  editions: [] as EditionDoc[],
  trades: [] as TradeDoc[],
  decks: [] as DeckDoc[],
  focus_sessions: [] as FocusSessionDoc[],
  bounties: new Map<string, BountyDoc>(),
  matches: [] as MatchDoc[],
  status_checks: [] as Array<{ id: string; client_name: string; timestamp: string }>,
  item_overrides: new Map<string, number>(),
  visits_count: 1337,
  marquee: "★ welcome ★ cool stuff inside ★ play the games, earn coins ★ hit / for secrets ★",
  canvas: new Array<number>(CANVAS_W * CANVAS_H).fill(0),
  canvas_log: [] as CanvasLogDoc[],
  login_attempts: new Map<string, { fails: number; last: number }>(),
  rate_hits: new Map<string, number[]>(),
  lottery: {
    round: 1,
    draw_time: nextLotteryDrawIso(),
    base_pool: 1200,
    bonus_pool: 0,
    tickets: [] as LotteryTicket[],
    history: [] as LotteryWinner[],
  } as LotteryState,
  global_gifts: [] as AdminGiftDoc[],
  friendships: [] as FriendshipDoc[],
  friend_requests: [] as FriendRequestDoc[],
  direct_messages: [] as DirectMessageDoc[],
  admin_abuse: {
    effects: [],
    popups: [],
    global_discount_pct: 0,
    global_discount_label: "",
    global_discount_expires_at: null,
    item_discounts: {},
  } as AdminAbuseState,
};

export function pruneExpiredGifts() {
  const now = Date.now();
  db.global_gifts = db.global_gifts.filter((g) => !g.expires_at || Date.parse(g.expires_at) > now);
}

export function pruneExpiredAbuse() {
  const now = Date.now();
  db.admin_abuse.effects = db.admin_abuse.effects.filter(
    (e) => !e.expires_at || Date.parse(e.expires_at) > now
  );
  db.admin_abuse.popups = db.admin_abuse.popups.filter(
    (p) => !p.expires_at || Date.parse(p.expires_at) > now
  );
  if (
    db.admin_abuse.global_discount_expires_at &&
    Date.parse(db.admin_abuse.global_discount_expires_at) <= now
  ) {
    db.admin_abuse.global_discount_pct = 0;
    db.admin_abuse.global_discount_label = "";
    db.admin_abuse.global_discount_expires_at = null;
  }
  for (const [id, d] of Object.entries(db.admin_abuse.item_discounts)) {
    if (d.expires_at && Date.parse(d.expires_at) <= now) {
      delete db.admin_abuse.item_discounts[id];
    }
  }
}

export function getActiveItemSale(itemId: string): { pct: number; label: string; expires_at: string | null } | null {
  pruneExpiredAbuse();
  const specific = db.admin_abuse.item_discounts[itemId];
  const globalPct = db.admin_abuse.global_discount_pct || 0;
  if (specific && specific.pct >= globalPct && specific.pct > 0) {
    return { pct: specific.pct, label: specific.label || "ADMIN SALE", expires_at: specific.expires_at };
  }
  if (globalPct > 0) {
    return {
      pct: globalPct,
      label: db.admin_abuse.global_discount_label || "ADMIN FLASH SALE",
      expires_at: db.admin_abuse.global_discount_expires_at,
    };
  }
  return null;
}

export function applyAdminDiscount(itemId: string, price: number): number {
  const sale = getActiveItemSale(itemId);
  if (!sale || price <= 0) return price;
  const pct = Math.max(0, Math.min(100, sale.pct));
  return Math.max(0, Math.round(price * (1 - pct / 100)));
}

export function checkLotteryDraw() {
  const now = Date.now();
  const drawMs = new Date(db.lottery.draw_time).getTime();
  if (now < drawMs) return;

  const totalPrize = db.lottery.base_pool + db.lottery.bonus_pool;
  if (db.lottery.tickets.length > 0) {
    const idx = crypto.randomInt(0, db.lottery.tickets.length);
    const winningTicket = db.lottery.tickets[idx];
    const winnerUser = db.users.get(winningTicket.user_id);
    if (winnerUser) {
      winnerUser.coins += totalPrize;
    }
    db.lottery.history.unshift({
      round: db.lottery.round,
      winner_name: winningTicket.username,
      prize: totalPrize,
      drawn_at: new Date().toISOString(),
    });
    if (db.lottery.history.length > 25) db.lottery.history.length = 25;
  }

  db.lottery.round += 1;
  db.lottery.bonus_pool = 0;
  db.lottery.tickets = [];
  db.lottery.draw_time = nextLotteryDrawIso(now);
}

const ARCADE_CHALLENGE_POOL = [
  { key: "snake", title: "Serpent Run", desc: "Reach a score of 25 in Snake", target: 25, reward_coins: 120, reward_diamonds: 5 },
  { key: "flappy", title: "Sky Pilot", desc: "Clear 12 pipes in Flappy Bird", target: 12, reward_coins: 150, reward_diamonds: 6 },
  { key: "slope", title: "Neon Roller", desc: "Roll 250m in 3D Slope", target: 250, reward_coins: 180, reward_diamonds: 8 },
  { key: "tetris", title: "Block Stacker", desc: "Score 1,500 points in Tetris", target: 1500, reward_coins: 200, reward_diamonds: 10 },
  { key: "pool", title: "Shark on the Felt", desc: "Pot 5 balls in 8-Ball Pool", target: 5, reward_coins: 150, reward_diamonds: 7 },
];

const STRATEGY_CHALLENGE_POOL = [
  { key: "chess", title: "Grandmaster", desc: "Win a match of Chess", target: 1, reward_coins: 220, reward_diamonds: 10 },
  { key: "ttt", title: "Three in a Row", desc: "Win a round of Noughts & Crosses", target: 1, reward_coins: 100, reward_diamonds: 5 },
  { key: "pong", title: "Paddle Master", desc: "Score 5 points in Pong", target: 5, reward_coins: 120, reward_diamonds: 6 },
];

const COMMUNITY_CHALLENGE_POOL = [
  { key: "lottery", title: "Feeling Lucky", desc: "Buy 2 lottery tickets for the bi-daily draw", target: 2, reward_coins: 120, reward_diamonds: 8 },
  { key: "crate", title: "Block Breaker", desc: "Open 1 Lucky Block crate", target: 1, reward_coins: 150, reward_diamonds: 10 },
];

export function getTodayChallenges(): DailyChallenge[] {
  const today = new Date().toISOString().slice(0, 10);
  let hash = 0;
  for (let i = 0; i < today.length; i++) hash = (hash * 31 + today.charCodeAt(i)) >>> 0;

  const a = ARCADE_CHALLENGE_POOL[hash % ARCADE_CHALLENGE_POOL.length];
  const s = STRATEGY_CHALLENGE_POOL[(hash >> 3) % STRATEGY_CHALLENGE_POOL.length];
  const c = COMMUNITY_CHALLENGE_POOL[(hash >> 5) % COMMUNITY_CHALLENGE_POOL.length];

  return [
    {
      id: `${today}-${a.key}`,
      title: a.title,
      desc: a.desc,
      category: "arcade",
      scope: "daily",
      target: a.target,
      reward_coins: a.reward_coins,
      reward_diamonds: a.reward_diamonds,
    },
    {
      id: `${today}-${s.key}`,
      title: s.title,
      desc: s.desc,
      category: "versus",
      scope: "daily",
      target: s.target,
      reward_coins: s.reward_coins,
      reward_diamonds: s.reward_diamonds,
    },
    {
      id: `${today}-${c.key}`,
      title: c.title,
      desc: c.desc,
      category: "community",
      scope: "daily",
      target: c.target,
      reward_coins: c.reward_coins,
      reward_diamonds: c.reward_diamonds,
    },
  ];
}

function isoWeekKey(date = new Date()): string {
  const d = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
  const dayNum = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil(((d.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
  return `${d.getUTCFullYear()}-W${String(weekNo).padStart(2, "0")}`;
}

export function getWeeklyChallenges(): DailyChallenge[] {
  const wk = isoWeekKey();
  return [
    {
      id: `${wk}-arcade_marathon`,
      title: "Arcade Marathon",
      desc: "Finish 8 arcade game runs this week",
      category: "arcade",
      scope: "weekly",
      target: 8,
      reward_coins: 850,
      reward_diamonds: 30,
    },
    {
      id: `${wk}-crate_hunter`,
      title: "Vault Collector",
      desc: "Open 5 Lucky Block crates this week",
      category: "community",
      scope: "weekly",
      target: 5,
      reward_coins: 900,
      reward_diamonds: 35,
    },
    {
      id: `${wk}-lottery_regular`,
      title: "High Roller Tickets",
      desc: "Buy 10 lottery tickets this week",
      category: "community",
      scope: "weekly",
      target: 10,
      reward_coins: 750,
      reward_diamonds: 25,
    },
    {
      id: `${wk}-versus_champ`,
      title: "Social & Versus",
      desc: "Score in 3 Chess / Versus / Noughts sessions",
      category: "versus",
      scope: "weekly",
      target: 3,
      reward_coins: 1000,
      reward_diamonds: 40,
    },
  ];
}

export function recordGameChallengeProgress(
  user: UserDoc | null | undefined,
  rawGame: string,
  opts?: { score?: number; won?: boolean }
) {
  if (!user || !rawGame) return;
  if (!user.challenge_progress) user.challenge_progress = {};
  let game = rawGame.trim().toLowerCase();
  if (game === "battleships-solo") game = "battleships";
  if (game === "paintball") game = "royale3d";

  const score = Math.max(0, Math.floor(Number(opts?.score) || 0));
  const won = Boolean(opts?.won);

  const group = GAME_CHALLENGE_GROUPS.find((g) => g.game === game);
  if (group) {
    for (const ch of group.challenges) {
      const prev = user.challenge_progress[ch.id] || 0;
      if (ch.metric === "runs") {
        user.challenge_progress[ch.id] = prev + 1;
      } else if (ch.metric === "wins") {
        if (won) user.challenge_progress[ch.id] = prev + 1;
      } else if (ch.metric === "score") {
        if (score > prev) user.challenge_progress[ch.id] = score;
      }
    }
  }

  // Also advance today's daily/weekly challenges consistently
  const challenges = getTodayChallenges();
  for (const ch of challenges) {
    const lowerDesc = ch.desc.toLowerCase();
    if (
      (game === "snake" && lowerDesc.includes("snake")) ||
      (game === "flappy" && lowerDesc.includes("flappy")) ||
      (game === "slope" && lowerDesc.includes("slope")) ||
      (game === "pong" && lowerDesc.includes("pong")) ||
      (game === "tetris" && lowerDesc.includes("tetris")) ||
      (game === "pool" && lowerDesc.includes("pool")) ||
      (game === "golf" && lowerDesc.includes("golf")) ||
      (game === "bowling" && lowerDesc.includes("bowling")) ||
      (game === "chess" && lowerDesc.includes("chess")) ||
      (game === "ttt" && (lowerDesc.includes("crosses") || lowerDesc.includes("noughts")))
    ) {
      const val = game === "chess" || game === "ttt" ? (won ? 1 : 0) : score;
      if (val > 0) {
        user.challenge_progress[ch.id] = Math.max(user.challenge_progress[ch.id] || 0, val);
      }
    }
  }

  const weekly = getWeeklyChallenges();
  const arcadeWk = weekly.find((c) => c.id.endsWith("-arcade_marathon"));
  if (arcadeWk) {
    user.challenge_progress[arcadeWk.id] = (user.challenge_progress[arcadeWk.id] || 0) + 1;
  }
  if ((game === "chess" || game === "ttt" || game === "battleships") && won) {
    const vsWk = weekly.find((c) => c.id.endsWith("-versus_champ"));
    if (vsWk) {
      user.challenge_progress[vsWk.id] = (user.challenge_progress[vsWk.id] || 0) + 1;
    }
  }
}

export function uuid(): string {
  return crypto.randomUUID();
}

export function hashPassword(pw: string): string {
  return bcrypt.hashSync(pw, 10);
}

export function verifyPassword(plain: string, hashed: string): boolean {
  try {
    return bcrypt.compareSync(plain, hashed);
  } catch {
    return false;
  }
}

export function createAccessToken(userId: string, username: string): string {
  return jwt.sign({ sub: userId, username, type: "access" }, JWT_SECRET, { expiresIn: "14d" });
}

export function syncLevelRewards(doc: UserDoc): LevelRewardDef[] {
  if (doc.xp == null) doc.xp = 0;
  if (!Array.isArray(doc.claimed_level_rewards)) doc.claimed_level_rewards = [];
  const { level } = levelFromXp(doc.xp);
  const unlocked: LevelRewardDef[] = [];
  for (const rw of LEVEL_REWARDS) {
    if (level >= rw.level && !doc.claimed_level_rewards.includes(rw.level)) {
      doc.claimed_level_rewards.push(rw.level);
      if (rw.coins) doc.coins += rw.coins;
      if (rw.diamonds) doc.diamonds = (doc.diamonds ?? 0) + rw.diamonds;
      if (rw.item_id && !doc.inventory.includes(rw.item_id)) {
        doc.inventory.push(rw.item_id);
      }
      unlocked.push(rw);
    }
  }
  return unlocked;
}

export function grantXp(doc: UserDoc, amount: number) {
  const prevLevel = levelFromXp(doc.xp || 0).level;
  const gain = Math.max(0, Math.floor(amount || 0));
  doc.xp = Math.min(50_000_000, Math.max(0, (doc.xp || 0) + gain));
  const info = levelFromXp(doc.xp);
  const unlocked = syncLevelRewards(doc);
  return {
    xpGained: gain,
    oldLevel: prevLevel,
    newLevel: info.level,
    levelUp: info.level > prevLevel,
    unlocked,
  };
}

export function publicUser(doc: UserDoc) {
  syncLevelRewards(doc);
  const levelInfo = levelFromXp(doc.xp || 0);
  return {
    id: doc.id,
    username: doc.username,
    coins: doc.coins || 0,
    diamonds: doc.diamonds ?? 10,
    xp: doc.xp || 0,
    level: levelInfo.level,
    level_info: levelInfo,
    claimed_level_rewards: doc.claimed_level_rewards || [],
    inventory: doc.inventory || [],
    equipped: doc.equipped || {},
    last_daily: doc.last_daily ?? null,
    is_admin: Boolean(doc.is_admin),
    avatar: doc.avatar || "cat",
    unlocked_avatars: doc.unlocked_avatars || ["cat", "dog", "rabbit", "bird", "fish", "turtle", "squirrel", "rat", "robot", "ghost", "skull", "crown"],
    wishlist: doc.wishlist || [],
    completed_challenges: doc.completed_challenges || [],
    challenge_progress: doc.challenge_progress || {},
    car_colors: doc.car_colors || {},
    owned_paints: doc.owned_paints || {},
    car_liveries: doc.car_liveries || {},
    owned_liveries: doc.owned_liveries || {},
    car_cosmetics: doc.car_cosmetics || {},
    owned_cosmetics: doc.owned_cosmetics || {},
    car_engine_swaps: doc.car_engine_swaps || {},
    owned_engine_swaps: doc.owned_engine_swaps || {},
    car_tunes: doc.car_tunes || {},
    free_crates: doc.free_crates || {},
  };
}

export function findUserByUsername(username: string): UserDoc | undefined {
  const lower = username.trim().toLowerCase();
  for (const u of db.users.values()) {
    if (u.username_lower === lower) return u;
  }
  return undefined;
}

export function ownsItem(user: UserDoc, itemId: string): boolean {
  return FREE_ITEMS.includes(itemId) || user.inventory.includes(itemId);
}

export function userFromToken(token: string): UserDoc | null {
  try {
    const payload = jwt.verify(token, JWT_SECRET) as { sub?: string; type?: string };
    if (payload.type !== "access" || !payload.sub) return null;
    return db.users.get(payload.sub) || null;
  } catch {
    return null;
  }
}

function tokenFromRequest(req: Request): string | null {
  const auth = req.headers.authorization || "";
  if (auth.startsWith("Bearer ")) return auth.slice(7);
  const cookieHeader = req.headers.cookie || "";
  for (const part of cookieHeader.split(";")) {
    const [k, ...v] = part.trim().split("=");
    if (k === "access_token") return decodeURIComponent(v.join("="));
  }
  return null;
}

export interface AuthedRequest extends Request {
  user?: UserDoc;
}

export function requireAuth(req: AuthedRequest, res: Response, next: NextFunction) {
  const token = tokenFromRequest(req);
  if (!token) return res.status(401).json({ detail: "Not logged in." });
  const u = userFromToken(token);
  if (!u) return res.status(401).json({ detail: "Invalid or expired session." });
  if (u.banned) return res.status(403).json({ detail: "This account has been banned." });
  req.user = u;
  next();
}

export function optionalAuth(req: AuthedRequest, _res: Response, next: NextFunction) {
  const token = tokenFromRequest(req);
  if (token) {
    const u = userFromToken(token);
    if (u && !u.banned) req.user = u;
  }
  next();
}

export function requireAdmin(req: AuthedRequest, res: Response, next: NextFunction) {
  requireAuth(req, res, () => {
    if (!req.user?.is_admin) return res.status(403).json({ detail: "Admins only." });
    next();
  });
}

export function seedInitialData() {
  if (db.users.size === 0) {
    const adminUsername = (process.env.ADMIN_USERNAME || "Edward").trim().slice(0, 20) || "Edward";
    const adminPassword = process.env.ADMIN_PASSWORD || crypto.randomBytes(16).toString("hex");
    const edwardId = uuid();
    db.users.set(edwardId, {
      id: edwardId,
      username: adminUsername,
      username_lower: adminUsername.toLowerCase(),
      password_hash: hashPassword(adminPassword),
      coins: 1_000_000,
      diamonds: 500,
      inventory: [],
      equipped: {},
      last_daily: null,
      is_admin: true,
      avatar: "crown",
      unlocked_avatars: ["cat", "dog", "rabbit", "bird", "fish", "turtle", "squirrel", "rat", "robot", "ghost", "skull", "crown"],
      wishlist: [],
      redeemed: [],
      claimed_sets: [],
      completed_challenges: [],
      challenge_progress: {},
      cars: ["fiesta"],
      car: "fiesta",
      car_colors: {},
      owned_paints: {},
      car_liveries: {},
      owned_liveries: {},
      car_cosmetics: {},
      owned_cosmetics: {},
      car_engine_swaps: {},
      owned_engine_swaps: {},
      garage: {},
      online_wins: 0,
      online_losses: 0,
      online_streak: 0,
      xp: 3500,
      claimed_level_rewards: [],
      free_crates: {},
      created_at: new Date().toISOString(),
    });
  }

  if (db.wall.length === 0) {
    const baseTime = new Date("2020-01-01T00:00:00Z").getTime();
    WALL_OF_FAME_NAMES.forEach((name, idx) => {
      db.wall.push({
        id: uuid(),
        name,
        note: "certified cool ★",
        og: true,
        timestamp: new Date(baseTime + idx * 60000).toISOString(),
      });
    });
  }

  if (db.guestbook.length === 0) {
    db.guestbook.push({
      id: uuid(),
      name: "Edward",
      message: "welcome to edwardlongiscool.com — drop a note, beat a high score, or crack open a lucky block ★",
      timestamp: new Date().toISOString(),
    });
  }
}

export function nextSerial(itemId: string): number {
  let max = 0;
  for (const e of db.editions) {
    if (e.item_id === itemId && e.serial > max) max = e.serial;
  }
  return max + 1;
}

export function editionOut(doc: EditionDoc) {
  const item = ALL_ITEMS_BY_ID[doc.item_id];
  return {
    id: doc.id,
    item_id: doc.item_id,
    name: item?.name || doc.item_id,
    slot: item?.slot,
    rarity: doc.rarity,
    value: item?.value,
    pattern: item?.pattern,
    alt: item?.alt,
    theme: item?.theme,
    serial: doc.serial,
    supply: doc.supply,
    owner: doc.owner_username,
    minted_at: doc.minted_at,
  };
}

export function tradeOut(doc: TradeDoc) {
  const item = ALL_ITEMS_BY_ID[doc.item_id];
  return {
    id: doc.id,
    edition_id: doc.edition_id,
    item_id: doc.item_id,
    name: item?.name || doc.item_id,
    slot: item?.slot,
    value: item?.value,
    pattern: item?.pattern,
    alt: item?.alt,
    theme: item?.theme,
    rarity: doc.rarity,
    serial: doc.serial,
    supply: doc.supply,
    ask_coins: doc.ask_coins,
    from_username: doc.from_username,
    to_username: doc.to_username,
    status: doc.status,
    created_at: doc.created_at,
  };
}
