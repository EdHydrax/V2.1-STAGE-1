import { Router } from "express";
import {
  ALL_GAME_CHALLENGES_BY_ID,
  ALL_ITEMS_BY_ID,
  AVATARS,
  AVATAR_CATALOG,
  BASE_SHOP_ITEMS,
  BLOWER_ELIGIBLE_CAR_IDS,
  CANVAS_COOLDOWN_SECONDS,
  CANVAS_H,
  CANVAS_PALETTE,
  CANVAS_W,
  CARS,
  CAR_FACTORY_PAINTS,
  CAR_LIVERIES,
  CHALLENGE_EXCLUSIVE_ITEMS,
  CODES,
  COSMETIC_CATALOG,
  CRATES,
  CRATE_ITEMS,
  CRATE_ITEMS_BY_ID,
  CUSTOM_HEX_PAINT_PRICE,
  ENGINE_SWAPS,
  FACTORY_PAINT_PRICE,
  FEATURED_DISCOUNT,
  FREE_ITEMS,
  GAME_CHALLENGE_GROUPS,
  GAMES,
  GARAGE_MAX,
  GARAGE_PARTS,
  LEVEL_EXCLUSIVE_ITEMS,
  LEVEL_REWARDS,
  MAX_LEVEL,
  NON_FACTORY_PAINTS,
  RARITY_ORDER,
  SET_REWARD_PER_ITEM,
  STYLE_SETS,
  TUNE_SAVE_PRICE,
  featuredItem,
  featuredPrice,
  levelFromXp,
  xpForLevel,
  type CatalogItem,
} from "./catalog.ts";
import {
  DAILY_COINS,
  START_COINS,
  USERNAME_RE,
  applyAdminDiscount,
  checkLotteryDraw,
  createAccessToken,
  db,
  editionOut,
  findUserByUsername,
  getActiveItemSale,
  getTodayChallenges,
  getWeeklyChallenges,
  grantXp,
  hashPassword,
  nextSerial,
  optionalAuth,
  ownsItem,
  pruneExpiredAbuse,
  pruneExpiredGifts,
  publicUser,
  recordGameChallengeProgress,
  requireAdmin,
  requireAuth,
  syncLevelRewards,
  tradeOut,
  uuid,
  verifyPassword,
  type AuthedRequest,
  type UserDoc,
} from "./store.ts";
import { onlineCounts } from "./versus.ts";
import { royaleOnlineCount } from "./royale.ts";
import { stumblOnlineCount } from "./stumbl.ts";
import { broadcastAbuseEvent, buildAbuseSnapshot } from "./eventsWs.ts";
import {
  VALID_BETS,
  betKeyOf,
  isRouletteWin,
  rouletteColour,
  rouletteMultiplier,
} from "./rouletteLogic.ts";

export const apiRouter = Router();

const BLOCKED_WORDS = [
  "fuck", "shit", "bitch", "cunt", "dick", "cock", "pussy", "asshole",
  "bastard", "wanker", "twat", "slut", "whore", "nigger", "nigga",
  "faggot", "fag", "retard", "kike", "chink", "spic",
];

function cleanText(text: string): string {
  let out = text;
  for (const w of BLOCKED_WORDS) {
    let low = out.toLowerCase();
    let idx = low.indexOf(w);
    while (idx !== -1) {
      out = out.slice(0, idx) + "*".repeat(w.length) + out.slice(idx + w.length);
      low = out.toLowerCase();
      idx = low.indexOf(w);
    }
  }
  return out;
}

function clientIp(req: AuthedRequest): string {
  const fwd = req.headers["x-forwarded-for"];
  if (typeof fwd === "string" && fwd.length) return fwd.split(",")[0].trim();
  return req.ip || "unknown";
}

function checkPostLimit(ip: string): boolean {
  const now = Date.now() / 1000;
  const key = `post:${ip}`;
  const hits = (db.rate_hits.get(key) || []).filter((t) => now - t < 60);
  if (hits.length >= 20) {
    db.rate_hits.set(key, hits);
    return false;
  }
  hits.push(now);
  db.rate_hits.set(key, hits);
  return true;
}

// ---------------------------------------------------------------------------
// Health / status
// ---------------------------------------------------------------------------
apiRouter.get("/", (_req, res) => res.json({ message: "Edward's Playground API" }));
apiRouter.get("/health", (_req, res) => res.json({ status: "ok" }));
apiRouter.post("/status", (req, res) => {
  const entry = {
    id: uuid(),
    client_name: String(req.body?.client_name || "web"),
    timestamp: new Date().toISOString(),
  };
  db.status_checks.push(entry);
  res.json(entry);
});
apiRouter.get("/status", (_req, res) => res.json(db.status_checks.slice(-100)));

// ---------------------------------------------------------------------------
// Auth
// ---------------------------------------------------------------------------
apiRouter.post("/auth/register", (req, res) => {
  const username = String(req.body?.username || "").trim();
  const password = String(req.body?.password || "");
  if (!USERNAME_RE.test(username)) {
    return res.status(400).json({ detail: "Username: 3-20 chars, letters/numbers/._- only." });
  }
  if (password.length < 6) {
    return res.status(400).json({ detail: "Password must be at least 6 characters." });
  }
  if (findUserByUsername(username)) {
    return res.status(409).json({ detail: "That username is taken." });
  }
  const id = uuid();
  const doc: UserDoc = {
    id,
    username,
    username_lower: username.toLowerCase(),
    password_hash: hashPassword(password),
    coins: START_COINS,
    diamonds: 10,
    inventory: [],
    equipped: {},
    last_daily: null,
    is_admin: false,
    avatar: "cat",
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
    xp: 0,
    claimed_level_rewards: [],
    created_at: new Date().toISOString(),
  };
  db.users.set(id, doc);
  const token = createAccessToken(id, username);
  res.cookie("access_token", token, { httpOnly: true, sameSite: "lax", path: "/", maxAge: 14 * 86400 * 1000 });
  res.json({ token, user: publicUser(doc) });
});

apiRouter.post("/auth/login", (req, res) => {
  const username = String(req.body?.username || "").trim();
  const password = String(req.body?.password || "");
  const key = `${clientIp(req)}:${username.toLowerCase()}`;
  const attempt = db.login_attempts.get(key);
  if (attempt && attempt.fails >= 5 && Date.now() / 1000 - attempt.last < 900) {
    return res.status(429).json({ detail: "Too many failed logins. Try again in 15 minutes." });
  }
  const doc = findUserByUsername(username);
  if (!doc || !verifyPassword(password, doc.password_hash)) {
    db.login_attempts.set(key, { fails: (attempt?.fails || 0) + 1, last: Date.now() / 1000 });
    return res.status(401).json({ detail: "Wrong username or password." });
  }
  if (doc.banned) return res.status(403).json({ detail: "This account has been banned." });
  db.login_attempts.delete(key);
  const token = createAccessToken(doc.id, doc.username);
  res.cookie("access_token", token, { httpOnly: true, sameSite: "lax", path: "/", maxAge: 14 * 86400 * 1000 });
  res.json({ token, user: publicUser(doc) });
});

apiRouter.get("/auth/me", requireAuth, (req: AuthedRequest, res) => {
  res.json(publicUser(req.user!));
});

apiRouter.post("/auth/logout", (_req, res) => {
  res.clearCookie("access_token", { path: "/" });
  res.json({ ok: true });
});

apiRouter.post("/auth/change-username", requireAuth, (req: AuthedRequest, res) => {
  const username = String(req.body?.username || "").trim();
  if (!USERNAME_RE.test(username)) {
    return res.status(400).json({ detail: "Username: 3-20 chars, letters/numbers/._- only." });
  }
  const existing = findUserByUsername(username);
  if (existing && existing.id !== req.user!.id) {
    return res.status(409).json({ detail: "That username is taken." });
  }
  req.user!.username = username;
  req.user!.username_lower = username.toLowerCase();
  res.json(publicUser(req.user!));
});

apiRouter.post("/auth/change-password", requireAuth, (req: AuthedRequest, res) => {
  const current = String(req.body?.current || "");
  const next = String(req.body?.new_password || "");
  if (!verifyPassword(current, req.user!.password_hash)) {
    return res.status(401).json({ detail: "Current password is wrong." });
  }
  if (next.length < 6) {
    return res.status(400).json({ detail: "Password must be at least 6 characters." });
  }
  req.user!.password_hash = hashPassword(next);
  res.json({ ok: true });
});

apiRouter.get("/avatars", (_req, res) => {
  res.json(AVATAR_CATALOG);
});

apiRouter.post("/avatars/unlock", requireAuth, (req: AuthedRequest, res) => {
  const avatarId = String(req.body?.avatar_id || "").trim();
  const item = AVATAR_CATALOG.find((a) => a.id === avatarId);
  if (!item) return res.status(404).json({ detail: "Avatar not found." });

  if (!req.user!.unlocked_avatars) {
    req.user!.unlocked_avatars = ["cat", "dog", "rabbit", "bird", "fish", "turtle", "squirrel", "rat", "robot", "ghost", "skull", "crown"];
  }

  if (req.user!.unlocked_avatars.includes(avatarId) || item.free) {
    if (!req.user!.unlocked_avatars.includes(avatarId)) req.user!.unlocked_avatars.push(avatarId);
    return res.json({ ok: true, user: publicUser(req.user!) });
  }

  const cost = item.price_diamonds || 0;
  if ((req.user!.diamonds ?? 0) < cost) {
    return res.status(400).json({ detail: `Not enough diamonds. Need ${cost} 💎.` });
  }

  req.user!.diamonds = (req.user!.diamonds ?? 0) - cost;
  req.user!.unlocked_avatars.push(avatarId);
  res.json({ ok: true, user: publicUser(req.user!) });
});

apiRouter.post("/auth/avatar", requireAuth, (req: AuthedRequest, res) => {
  const avatar = String(req.body?.avatar || "").trim();
  const item = AVATAR_CATALOG.find((a) => a.id === avatar);
  if (!item) return res.status(400).json({ detail: "Unknown avatar." });
  const unlocked = req.user!.unlocked_avatars || ["cat", "dog", "rabbit", "bird", "fish", "turtle", "squirrel", "rat", "robot", "ghost", "skull", "crown"];
  if (!item.free && !unlocked.includes(avatar)) {
    return res.status(400).json({ detail: "Avatar locked. Unlock it with diamonds first." });
  }
  req.user!.avatar = avatar;
  res.json(publicUser(req.user!));
});

// ---------------------------------------------------------------------------
// Shop / Codes / Daily / Roulette / Decks
// ---------------------------------------------------------------------------
apiRouter.get("/shop", optionalAuth, (req: AuthedRequest, res) => {
  pruneExpiredAbuse();
  const inv = new Set(req.user?.inventory || []);
  const items: Array<CatalogItem & { original_price?: number | null; admin_sale?: { pct: number; label: string; expires_at: string | null } | null }> = [];
  for (const i of BASE_SHOP_ITEMS) {
    if (i.secret && !inv.has(i.id)) continue;
    const copy: CatalogItem & { original_price?: number | null; admin_sale?: { pct: number; label: string; expires_at: string | null } | null } = { ...i };
    if (db.item_overrides.has(copy.id)) copy.price = db.item_overrides.get(copy.id)!;
    const basePrice = copy.price ?? 0;
    const sale = basePrice > 0 ? getActiveItemSale(copy.id) : null;
    if (sale) {
      copy.original_price = basePrice;
      copy.price = applyAdminDiscount(copy.id, basePrice);
      copy.admin_sale = sale;
    }
    items.push(copy);
  }
  for (const c of CRATE_ITEMS) {
    items.push({ ...c, price: null, crate_only: true });
  }
  for (const lv of LEVEL_EXCLUSIVE_ITEMS) {
    items.push({ ...lv, price: null, level_exclusive: true });
  }
  for (const ce of CHALLENGE_EXCLUSIVE_ITEMS) {
    items.push({ ...ce, price: null, challenge_exclusive: true });
  }
  res.json({
    items,
    free: FREE_ITEMS,
    admin_sale: db.admin_abuse.global_discount_pct > 0
      ? {
          pct: db.admin_abuse.global_discount_pct,
          label: db.admin_abuse.global_discount_label,
          expires_at: db.admin_abuse.global_discount_expires_at,
        }
      : null,
  });
});

apiRouter.post("/codes/redeem", requireAuth, (req: AuthedRequest, res) => {
  const code = String(req.body?.code || "").trim().toLowerCase();
  const reward = CODES[code];
  if (!reward) return res.status(404).json({ detail: "that code does nothing." });
  if (req.user!.redeemed.includes(code)) {
    return res.status(400).json({ detail: "you already used that code." });
  }
  req.user!.redeemed.push(code);
  if (reward.item && !req.user!.inventory.includes(reward.item)) {
    req.user!.inventory.push(reward.item);
  }
  if (reward.coins) req.user!.coins += reward.coins;
  if (reward.diamonds) req.user!.diamonds = (req.user!.diamonds ?? 0) + reward.diamonds;
  res.json({ message: reward.message, user: publicUser(req.user!) });
});

apiRouter.post("/shop/buy", requireAuth, (req: AuthedRequest, res) => {
  const itemId = String(req.body?.item_id || "");
  const item = ALL_ITEMS_BY_ID[itemId];
  if (!item) return res.status(404).json({ detail: "No such item." });
  if (item.level_exclusive) return res.status(400).json({ detail: `Unlock this exclusive item at Level ${item.unlock_level}.` });
  if (item.challenge_exclusive) return res.status(400).json({ detail: "Earn this custom cosmetic by completing its game challenge." });
  if (item.rarity) return res.status(400).json({ detail: "Numbered editions only come from crates or trades." });
  if (ownsItem(req.user!, itemId)) return res.status(400).json({ detail: "You already own that." });
  const base = db.item_overrides.get(itemId) ?? (item.price ?? 0);
  const afterFeatured = featuredPrice(itemId, base);
  const price = applyAdminDiscount(itemId, afterFeatured);
  if (req.user!.coins < price) return res.status(400).json({ detail: "Not enough coins." });
  req.user!.coins -= price;
  req.user!.inventory.push(itemId);
  grantXp(req.user!, 25);
  res.json(publicUser(req.user!));
});

apiRouter.post("/shop/equip", requireAuth, (req: AuthedRequest, res) => {
  const itemId = String(req.body?.item_id || "");
  const item = ALL_ITEMS_BY_ID[itemId];
  if (!item) return res.status(404).json({ detail: "No such item." });
  if (!ownsItem(req.user!, itemId)) return res.status(400).json({ detail: "Buy it first." });
  req.user!.equipped[item.slot] = itemId;
  res.json(publicUser(req.user!));
});

apiRouter.post("/coins/daily", requireAuth, (req: AuthedRequest, res) => {
  const today = new Date().toISOString().slice(0, 10);
  if (req.user!.last_daily === today) {
    return res.status(400).json({ detail: "Already claimed today. Come back tomorrow." });
  }
  req.user!.coins += DAILY_COINS;
  req.user!.last_daily = today;
  const xpResult = grantXp(req.user!, 75);
  res.json({ awarded: DAILY_COINS, xp_gained: xpResult.xpGained, user: publicUser(req.user!) });
});

apiRouter.get("/levels", optionalAuth, (req: AuthedRequest, res) => {
  const rewards = LEVEL_REWARDS.map((r) => ({
    ...r,
    item: r.item_id ? ALL_ITEMS_BY_ID[r.item_id] || null : null,
  }));
  res.json({
    rewards,
    user_level: req.user ? levelFromXp(req.user.xp || 0) : null,
    claimed: req.user?.claimed_level_rewards || [],
  });
});

apiRouter.post("/levels/claim", requireAuth, (req: AuthedRequest, res) => {
  const unlocked = syncLevelRewards(req.user!);
  res.json({ unlocked, user: publicUser(req.user!) });
});

apiRouter.post("/roulette/spin", requireAuth, (req: AuthedRequest, res) => {
  const defaultCurrency: "coins" | "diamonds" =
    req.body?.currency === "diamonds" ? "diamonds" : "coins";
  const rawBets = Array.isArray(req.body?.bets)
    ? req.body.bets
    : [
        {
          bet_type: req.body?.bet_type,
          amount: req.body?.amount,
          number: req.body?.number,
          currency: defaultCurrency,
        },
      ];

  if (rawBets.length === 0 || rawBets.length > 60) {
    return res.status(400).json({ detail: "Place between 1 and 60 chip bets." });
  }

  const parsedBets: Array<{
    key: string;
    bet_type: string;
    number: number | null;
    amount: number;
    currency: "coins" | "diamonds";
  }> = [];
  let coinStake = 0;
  let diamondStake = 0;
  for (const rb of rawBets) {
    const betType = String(rb?.bet_type || "");
    const amount = Math.floor(Number(rb?.amount));
    const number = rb?.number != null ? Number(rb.number) : null;
    const currency: "coins" | "diamonds" =
      (rb?.currency || defaultCurrency) === "diamonds" ? "diamonds" : "coins";
    if (!VALID_BETS.has(betType)) return res.status(400).json({ detail: "Unknown bet." });
    if (betType === "number" && (number === null || !Number.isInteger(number) || number < 0 || number > 36)) {
      return res.status(400).json({ detail: "Pick a number between 0 and 36." });
    }
    if (currency === "diamonds") {
      if (!Number.isFinite(amount) || amount < 1 || amount > 25) {
        return res.status(400).json({ detail: "Each diamond chip spot must be between 1 and 25 diamonds." });
      }
      diamondStake += amount;
    } else {
      if (!Number.isFinite(amount) || amount < 10 || amount > 1000) {
        return res.status(400).json({ detail: "Each bet spot must be between 10 and 1000 coins." });
      }
      coinStake += amount;
    }
    parsedBets.push({
      key: betKeyOf(betType, betType === "number" ? number : null),
      bet_type: betType,
      number: betType === "number" ? number : null,
      amount,
      currency,
    });
  }

  if (coinStake > 2500) {
    return res.status(400).json({ detail: "Maximum total coin wager per spin is 2500 coins." });
  }
  if (diamondStake > 50) {
    return res.status(400).json({ detail: "Maximum total diamond wager per spin is 50 diamonds." });
  }
  if (req.user!.coins < coinStake) return res.status(400).json({ detail: "Not enough coins." });
  if ((req.user!.diamonds || 0) < diamondStake) {
    return res.status(400).json({ detail: "Not enough diamonds." });
  }

  const result = Math.floor(Math.random() * 37);
  let coinReturn = 0;
  let diamondReturn = 0;
  const winningKeys: string[] = [];
  for (const b of parsedBets) {
    if (isRouletteWin(b.bet_type, b.number, result)) {
      const ret = b.amount * (rouletteMultiplier(b.bet_type) + 1);
      if (b.currency === "diamonds") diamondReturn += ret;
      else coinReturn += ret;
      winningKeys.push(b.key);
    }
  }

  const coinDelta = coinReturn - coinStake;
  const diamondDelta = diamondReturn - diamondStake;
  req.user!.coins += coinDelta;
  req.user!.diamonds = (req.user!.diamonds || 0) + diamondDelta;
  const rouletteWon = coinDelta > 0 || diamondDelta > 0;
  recordGameChallengeProgress(req.user!, "roulette", {
    score: Math.max(coinReturn, coinDelta > 0 ? coinDelta : 0),
    won: rouletteWon,
  });
  const xpRes = grantXp(req.user!, rouletteWon ? 30 : 14);
  res.json({
    result,
    colour: rouletteColour(result),
    won: coinDelta > 0 || diamondDelta > 0,
    delta: coinDelta,
    coin_delta: coinDelta,
    diamond_delta: diamondDelta,
    total_stake: coinStake,
    total_return: coinReturn,
    diamond_stake: diamondStake,
    diamond_return: diamondReturn,
    winning_keys: winningKeys,
    xp_awarded: xpRes.xpGained,
    level_up: xpRes.levelUp,
    new_level: xpRes.newLevel,
    user: publicUser(req.user!),
  });
});

// ---------------------------------------------------------------------------
// Lottery
// ---------------------------------------------------------------------------
apiRouter.get("/lottery", optionalAuth, (req: AuthedRequest, res) => {
  checkLotteryDraw();
  const lot = db.lottery;
  const myTickets = req.user ? lot.tickets.filter((t) => t.user_id === req.user!.id).length : 0;
  res.json({
    round: lot.round,
    draw_time: lot.draw_time,
    base_pool: lot.base_pool,
    bonus_pool: lot.bonus_pool,
    total_pool: lot.base_pool + lot.bonus_pool,
    ticket_price: 50,
    tickets_count: lot.tickets.length,
    my_tickets: myTickets,
    history: lot.history.slice(0, 10),
  });
});

apiRouter.post("/lottery/buy", requireAuth, (req: AuthedRequest, res) => {
  checkLotteryDraw();
  const count = Math.max(1, Math.min(100, Math.floor(Number(req.body?.count) || 1)));
  const cost = count * 50;
  if (req.user!.coins < cost) {
    return res.status(400).json({ detail: `Not enough coins. Need ${cost} coins.` });
  }
  req.user!.coins -= cost;
  db.lottery.bonus_pool += count * 40;
  for (let i = 0; i < count; i++) {
    db.lottery.tickets.push({
      id: uuid(),
      user_id: req.user!.id,
      username: req.user!.username,
      timestamp: new Date().toISOString(),
    });
  }

  // Update daily & weekly challenge progress
  if (!req.user!.challenge_progress) req.user!.challenge_progress = {};
  const challenges = getTodayChallenges();
  const lotCh = challenges.find((c) => c.category === "community" && c.desc.toLowerCase().includes("lottery"));
  if (lotCh) {
    req.user!.challenge_progress[lotCh.id] = (req.user!.challenge_progress[lotCh.id] || 0) + count;
  }
  const weeklyLotCh = getWeeklyChallenges().find((c) => c.id.endsWith("-lottery_regular"));
  if (weeklyLotCh) {
    req.user!.challenge_progress[weeklyLotCh.id] = (req.user!.challenge_progress[weeklyLotCh.id] || 0) + count;
  }

  res.json({
    ok: true,
    bought: count,
    user: publicUser(req.user!),
    my_tickets: db.lottery.tickets.filter((t) => t.user_id === req.user!.id).length,
    total_pool: db.lottery.base_pool + db.lottery.bonus_pool,
  });
});

// ---------------------------------------------------------------------------
// Daily & Weekly Challenges
// ---------------------------------------------------------------------------
apiRouter.get("/challenges", optionalAuth, (req: AuthedRequest, res) => {
  const list = getTodayChallenges();
  const weekly = getWeeklyChallenges();
  const gameGroups = GAME_CHALLENGE_GROUPS.map((g) => ({
    ...g,
    challenges: g.challenges.map((c) => ({
      ...c,
      reward_item: c.reward_item_id ? ALL_ITEMS_BY_ID[c.reward_item_id] || null : null,
    })),
  }));
  res.json({
    challenges: list,
    weekly_challenges: weekly,
    game_challenges: gameGroups,
    completed: req.user?.completed_challenges || [],
    progress: req.user?.challenge_progress || {},
    diamonds: req.user?.diamonds ?? 10,
  });
});

apiRouter.post("/challenges/claim", requireAuth, (req: AuthedRequest, res) => {
  const challengeId = String(req.body?.challenge_id || "").trim();
  const dailyOrWeekly = [...getTodayChallenges(), ...getWeeklyChallenges()].find((c) => c.id === challengeId);
  const gameCh = ALL_GAME_CHALLENGES_BY_ID[challengeId];
  const challenge = dailyOrWeekly || gameCh;
  if (!challenge) return res.status(404).json({ detail: "Challenge not found or expired." });

  if (!req.user!.completed_challenges) req.user!.completed_challenges = [];
  if (!req.user!.challenge_progress) req.user!.challenge_progress = {};

  if (req.user!.completed_challenges.includes(challengeId)) {
    return res.status(400).json({ detail: "Challenge reward already claimed." });
  }

  const currentProg = req.user!.challenge_progress[challengeId] || 0;
  if (currentProg < challenge.target) {
    return res.status(400).json({ detail: `Challenge not complete yet (${currentProg}/${challenge.target}).` });
  }

  req.user!.completed_challenges.push(challengeId);
  req.user!.coins += challenge.reward_coins;
  req.user!.diamonds = (req.user!.diamonds ?? 0) + challenge.reward_diamonds;

  let unlockedItem: CatalogItem | null = null;
  if (gameCh?.reward_item_id) {
    const item = ALL_ITEMS_BY_ID[gameCh.reward_item_id] || null;
    if (item) {
      if (!req.user!.inventory.includes(item.id)) {
        req.user!.inventory.push(item.id);
      }
      unlockedItem = item;
    }
  }

  const xpAmount = gameCh ? gameCh.reward_xp : dailyOrWeekly?.scope === "weekly" ? 500 : 150;
  const xpResult = grantXp(req.user!, xpAmount);

  res.json({
    ok: true,
    reward_coins: challenge.reward_coins,
    reward_diamonds: challenge.reward_diamonds,
    unlocked_item: unlockedItem,
    xp_gained: xpResult.xpGained,
    user: publicUser(req.user!),
  });
});

apiRouter.get("/decks", requireAuth, (req: AuthedRequest, res) => {
  const list = db.decks
    .filter((d) => d.user_id === req.user!.id)
    .sort((a, b) => b.updated_at.localeCompare(a.updated_at))
    .map(({ id, title, cards, updated_at }) => ({ id, title, cards, updated_at }));
  res.json(list);
});

apiRouter.post("/decks", requireAuth, (req: AuthedRequest, res) => {
  const mine = db.decks.filter((d) => d.user_id === req.user!.id);
  if (mine.length >= 50) return res.status(400).json({ detail: "Deck limit reached (50)." });
  const title = String(req.body?.title || "").trim().slice(0, 80) || "untitled deck";
  const cards = Array.isArray(req.body?.cards)
    ? req.body.cards.map((c: { front?: string; back?: string }) => ({
        front: String(c?.front || "").slice(0, 300),
        back: String(c?.back || "").slice(0, 600),
      }))
    : [];
  const doc = { id: uuid(), user_id: req.user!.id, title, cards, updated_at: new Date().toISOString() };
  db.decks.push(doc);
  res.json({ id: doc.id, title: doc.title, cards: doc.cards, updated_at: doc.updated_at });
});

apiRouter.put("/decks/:deckId", requireAuth, (req: AuthedRequest, res) => {
  const doc = db.decks.find((d) => d.id === req.params.deckId && d.user_id === req.user!.id);
  if (!doc) return res.status(404).json({ detail: "Deck not found." });
  doc.title = String(req.body?.title || "").trim().slice(0, 80) || "untitled deck";
  doc.cards = Array.isArray(req.body?.cards)
    ? req.body.cards.map((c: { front?: string; back?: string }) => ({
        front: String(c?.front || "").slice(0, 300),
        back: String(c?.back || "").slice(0, 600),
      }))
    : [];
  doc.updated_at = new Date().toISOString();
  res.json({ id: doc.id, title: doc.title, cards: doc.cards, updated_at: doc.updated_at });
});

apiRouter.delete("/decks/:deckId", requireAuth, (req: AuthedRequest, res) => {
  const idx = db.decks.findIndex((d) => d.id === req.params.deckId && d.user_id === req.user!.id);
  if (idx === -1) return res.status(404).json({ detail: "Deck not found." });
  db.decks.splice(idx, 1);
  res.json({ ok: true });
});

// ---------------------------------------------------------------------------
// Crates & Trading
// ---------------------------------------------------------------------------
function mintedCounts(): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const e of db.editions) counts[e.item_id] = (counts[e.item_id] || 0) + 1;
  return counts;
}

function inPool(crate: (typeof CRATES)[number], item: CatalogItem): boolean {
  if (crate.pool === "themes") return item.slot === "site";
  if (crate.pool === "motorsport") return item.theme?.style === "motorsport";
  if (crate.pool === "diamond") return Boolean(item.diamond_exclusive);
  return true;
}

function availableForCrate(crate: (typeof CRATES)[number]) {
  const counts = mintedCounts();
  const out: Record<string, CatalogItem[]> = {};
  for (const r of RARITY_ORDER) {
    out[r] = CRATE_ITEMS.filter(
      (i) => i.rarity === r && (i.supply == null || (counts[i.id] || 0) < i.supply) && inPool(crate, i)
    );
  }
  return out;
}

function rollOne(crate: (typeof CRATES)[number], user: UserDoc) {
  const avail = availableForCrate(crate);
  const roll = Math.random();
  let acc = 0;
  let rarity: string = "common";
  for (const r of RARITY_ORDER) {
    acc += crate.odds[r] || 0;
    if (roll <= acc) {
      rarity = r;
      break;
    }
  }
  let pool = avail[rarity];
  if (!pool.length) {
    const idx = RARITY_ORDER.indexOf(rarity as (typeof RARITY_ORDER)[number]);
    const fallbackOrder = [
      ...RARITY_ORDER.slice(0, idx).reverse(),
      ...RARITY_ORDER.slice(idx + 1),
    ];
    for (const r of fallbackOrder) {
      if (avail[r].length) {
        rarity = r;
        pool = avail[r];
        break;
      }
    }
  }
  const item = pool[Math.floor(Math.random() * pool.length)];
  const ed = {
    id: uuid(),
    item_id: item.id,
    rarity: item.rarity!,
    serial: nextSerial(item.id),
    supply: item.supply ?? null,
    owner_id: user.id,
    owner_username: user.username,
    minted_at: new Date().toISOString(),
    crate_id: crate.id,
  };
  db.editions.push(ed);
  if (!user.inventory.includes(item.id)) user.inventory.push(item.id);
  const dupes = db.editions.filter((e) => e.item_id === item.id && e.owner_id === user.id).length;
  return { edition: editionOut(ed), rarity: item.rarity!, duplicate: dupes > 1 };
}

apiRouter.get("/crates", (_req, res) => {
  const counts = mintedCounts();
  const items = CRATE_ITEMS.map((i) => {
    const minted = counts[i.id] || 0;
    return {
      ...i,
      minted,
      remaining: i.supply == null ? null : Math.max(0, i.supply - minted),
    };
  });
  res.json({ crates: CRATES, items, rarities: RARITY_ORDER });
});

apiRouter.post("/crates/open", requireAuth, (req: AuthedRequest, res) => {
  const crate = CRATES.find((c) => c.id === req.body?.crate_id);
  if (!crate) return res.status(404).json({ detail: "No such crate." });
  const avail = availableForCrate(crate);
  if (!Object.values(avail).some((v) => v.length > 0)) {
    return res.status(400).json({ detail: "No matching items in this crate pool." });
  }
  if (!req.user!.free_crates) req.user!.free_crates = {};
  const freeAvail = req.user!.free_crates[crate.id] || 0;
  let usedFree = false;
  if (freeAvail > 0) {
    req.user!.free_crates[crate.id] = freeAvail - 1;
    if (req.user!.free_crates[crate.id] <= 0) delete req.user!.free_crates[crate.id];
    usedFree = true;
  } else {
    const isDiamonds = crate.currency === "diamonds";
    if (isDiamonds) {
      if ((req.user!.diamonds ?? 0) < crate.price) return res.status(400).json({ detail: "Not enough diamonds for that." });
      req.user!.diamonds = (req.user!.diamonds ?? 0) - crate.price;
    } else {
      if (req.user!.coins < crate.price) return res.status(400).json({ detail: "Not enough coins for that." });
      req.user!.coins -= crate.price;
    }
  }
  const result = rollOne(crate, req.user!);

  // Update daily & weekly challenge progress
  if (!req.user!.challenge_progress) req.user!.challenge_progress = {};
  const challenges = getTodayChallenges();
  const crateCh = challenges.find((c) => c.category === "community" && c.desc.toLowerCase().includes("crate"));
  if (crateCh) {
    req.user!.challenge_progress[crateCh.id] = (req.user!.challenge_progress[crateCh.id] || 0) + 1;
  }
  const weeklyCrateCh = getWeeklyChallenges().find((c) => c.id.endsWith("-crate_hunter"));
  if (weeklyCrateCh) {
    req.user!.challenge_progress[weeklyCrateCh.id] = (req.user!.challenge_progress[weeklyCrateCh.id] || 0) + 1;
  }
  grantXp(req.user!, 40);

  res.json({ ...result, used_free: usedFree, user: publicUser(req.user!) });
});

apiRouter.post("/crates/open-multi", requireAuth, (req: AuthedRequest, res) => {
  const crate = CRATES.find((c) => c.id === req.body?.crate_id);
  if (!crate) return res.status(404).json({ detail: "No such crate." });
  if (!req.user!.free_crates) req.user!.free_crates = {};
  const freeAvail = req.user!.free_crates[crate.id] || 0;
  if (freeAvail >= 5) {
    req.user!.free_crates[crate.id] = freeAvail - 5;
    if (req.user!.free_crates[crate.id] <= 0) delete req.user!.free_crates[crate.id];
  } else {
    const isDiamonds = crate.currency === "diamonds";
    const cost = crate.price * 5;
    if (isDiamonds) {
      if ((req.user!.diamonds ?? 0) < cost) return res.status(400).json({ detail: "Not enough diamonds for that." });
      req.user!.diamonds = (req.user!.diamonds ?? 0) - cost;
    } else {
      if (req.user!.coins < cost) return res.status(400).json({ detail: "Not enough coins for that." });
      req.user!.coins -= cost;
    }
  }
  const results = Array.from({ length: 5 }, () => rollOne(crate, req.user!));

  // Update daily & weekly challenge progress
  if (!req.user!.challenge_progress) req.user!.challenge_progress = {};
  const challenges = getTodayChallenges();
  const crateCh = challenges.find((c) => c.category === "community" && c.desc.toLowerCase().includes("crate"));
  if (crateCh) {
    req.user!.challenge_progress[crateCh.id] = (req.user!.challenge_progress[crateCh.id] || 0) + 5;
  }
  const weeklyCrateCh = getWeeklyChallenges().find((c) => c.id.endsWith("-crate_hunter"));
  if (weeklyCrateCh) {
    req.user!.challenge_progress[weeklyCrateCh.id] = (req.user!.challenge_progress[weeklyCrateCh.id] || 0) + 5;
  }
  grantXp(req.user!, 200);

  res.json({ results, user: publicUser(req.user!) });
});

apiRouter.get("/crates/drops", (req, res) => {
  const limit = Math.max(1, Math.min(Number(req.query.limit) || 20, 50));
  const sorted = [...db.editions].sort((a, b) => b.minted_at.localeCompare(a.minted_at)).slice(0, limit);
  res.json(sorted.map(editionOut));
});

apiRouter.get("/collection", requireAuth, (req: AuthedRequest, res) => {
  const mine = db.editions
    .filter((e) => e.owner_id === req.user!.id)
    .sort((a, b) => b.minted_at.localeCompare(a.minted_at));
  res.json(mine.map(editionOut));
});

apiRouter.post("/trades", requireAuth, (req: AuthedRequest, res) => {
  const editionId = String(req.body?.edition_id || "");
  const askCoins = Math.max(0, Math.min(10_000_000, Math.floor(Number(req.body?.ask_coins) || 0)));
  const toRaw = req.body?.to_username ? String(req.body.to_username).trim() : "";
  const ed = db.editions.find((e) => e.id === editionId && e.owner_id === req.user!.id);
  if (!ed) return res.status(404).json({ detail: "You don't own that edition." });
  if (db.trades.some((t) => t.edition_id === ed.id && t.status === "open")) {
    return res.status(400).json({ detail: "That edition is already listed." });
  }
  let toUsername: string | null = null;
  if (toRaw) {
    const target = findUserByUsername(toRaw);
    if (!target) return res.status(404).json({ detail: "No player with that name." });
    if (target.id === req.user!.id) return res.status(400).json({ detail: "You can't trade with yourself." });
    toUsername = target.username;
  }
  const doc = {
    id: uuid(),
    edition_id: ed.id,
    item_id: ed.item_id,
    rarity: ed.rarity,
    serial: ed.serial,
    supply: ed.supply,
    ask_coins: askCoins,
    from_id: req.user!.id,
    from_username: req.user!.username,
    to_username: toUsername,
    status: "open" as const,
    created_at: new Date().toISOString(),
  };
  db.trades.push(doc);
  res.json(tradeOut(doc));
});

apiRouter.get("/trades", requireAuth, (req: AuthedRequest, res) => {
  const outgoing = db.trades
    .filter((t) => t.from_id === req.user!.id && t.status === "open")
    .sort((a, b) => b.created_at.localeCompare(a.created_at))
    .map(tradeOut);
  const incoming = db.trades
    .filter((t) => t.to_username === req.user!.username && t.status === "open")
    .sort((a, b) => b.created_at.localeCompare(a.created_at))
    .map(tradeOut);
  const market = db.trades
    .filter((t) => t.to_username === null && t.status === "open" && t.from_id !== req.user!.id)
    .sort((a, b) => b.created_at.localeCompare(a.created_at))
    .map(tradeOut);
  res.json({ outgoing, incoming, market });
});

apiRouter.get("/trades/market", (_req, res) => {
  const market = db.trades
    .filter((t) => t.to_username === null && t.status === "open")
    .sort((a, b) => b.created_at.localeCompare(a.created_at))
    .map(tradeOut);
  res.json(market);
});

apiRouter.post("/trades/:tradeId/accept", requireAuth, (req: AuthedRequest, res) => {
  const trade = db.trades.find((t) => t.id === req.params.tradeId && t.status === "open");
  if (!trade) return res.status(404).json({ detail: "That trade is gone." });
  if (trade.from_id === req.user!.id) return res.status(400).json({ detail: "That's your own listing." });
  if (trade.to_username && trade.to_username !== req.user!.username) {
    return res.status(403).json({ detail: "That offer isn't for you." });
  }
  const ed = db.editions.find((e) => e.id === trade.edition_id);
  if (!ed || ed.owner_id !== trade.from_id) {
    trade.status = "cancelled";
    return res.status(400).json({ detail: "The seller no longer owns that edition." });
  }
  if (req.user!.coins < trade.ask_coins) {
    return res.status(400).json({ detail: "Not enough coins for that trade." });
  }
  req.user!.coins -= trade.ask_coins;
  const seller = db.users.get(trade.from_id);
  if (seller) seller.coins += trade.ask_coins;
  ed.owner_id = req.user!.id;
  ed.owner_username = req.user!.username;
  if (!req.user!.inventory.includes(ed.item_id)) req.user!.inventory.push(ed.item_id);
  if (seller && !db.editions.some((e) => e.item_id === ed.item_id && e.owner_id === seller.id)) {
    seller.inventory = seller.inventory.filter((id) => id !== ed.item_id);
    const slot = CRATE_ITEMS_BY_ID[ed.item_id]?.slot;
    if (slot && seller.equipped[slot] === ed.item_id) delete seller.equipped[slot];
  }
  trade.status = "accepted";
  trade.to_username = req.user!.username;
  trade.closed_at = new Date().toISOString();
  res.json({ ok: true, user: publicUser(req.user!) });
});

apiRouter.post("/trades/:tradeId/cancel", requireAuth, (req: AuthedRequest, res) => {
  const trade = db.trades.find((t) => t.id === req.params.tradeId && t.status === "open");
  if (!trade) return res.status(404).json({ detail: "That trade is gone." });
  if (trade.from_id !== req.user!.id && trade.to_username !== req.user!.username) {
    return res.status(403).json({ detail: "Not your trade." });
  }
  const newStatus = trade.from_id === req.user!.id ? "cancelled" : "declined";
  trade.status = newStatus;
  trade.closed_at = new Date().toISOString();
  res.json({ ok: true, status: newStatus });
});

// ---------------------------------------------------------------------------
// Guestbook / Wall / Visits / Scores / Leaderboards / Superwall / Admin
// ---------------------------------------------------------------------------
apiRouter.post("/guestbook", (req, res) => {
  if (!checkPostLimit(clientIp(req))) {
    return res.status(429).json({ detail: "Whoa, slow down! Try again in a few minutes." });
  }
  const name = cleanText(String(req.body?.name || "").trim()).slice(0, 40) || "anon";
  const message = cleanText(String(req.body?.message || "").trim()).slice(0, 280);
  if (!message) return res.status(400).json({ detail: "Message can't be empty" });
  const doc = { id: uuid(), name, message, timestamp: new Date().toISOString() };
  db.guestbook.unshift(doc);
  res.json(doc);
});

apiRouter.get("/guestbook", (_req, res) => {
  res.json(db.guestbook.slice(0, 100));
});

apiRouter.post("/wall", (req, res) => {
  if (!checkPostLimit(clientIp(req))) {
    return res.status(429).json({ detail: "Whoa, slow down! Try again in a few minutes." });
  }
  const name = cleanText(String(req.body?.name || "").trim()).slice(0, 40) || "anon";
  const note = cleanText(String(req.body?.note || "").trim()).slice(0, 120);
  if (!note) return res.status(400).json({ detail: "Note can't be empty" });
  const doc = { id: uuid(), name, note, timestamp: new Date().toISOString() };
  db.wall.push(doc);
  res.json(doc);
});

apiRouter.get("/wall", (_req, res) => {
  res.json(db.wall.slice(0, 200));
});

apiRouter.post("/visits/hit", (_req, res) => {
  db.visits_count += 1;
  res.json({ count: db.visits_count });
});

apiRouter.get("/visits/count", (_req, res) => {
  res.json({ count: db.visits_count });
});

const GAME_MAX_SCORES: Record<string, number> = {
  snake: 25000,
  flappy: 1000,
  slope: 15000,
  pong: 5000,
  bowling: 300,
  golf: 150,
  golf3d: 25000,
  ttt: 100,
  chess: 1000,
  pool: 15,
  dragrace: 2000,
  reaction: 834, // Math.round(100000 / avgMs): >= 120ms human minimum => <= 834
  clicker: 500,
  whack: 600,
  minesweeper: 1200,
  tetris: 600000,
  royale3d: 25000,
};

apiRouter.post("/scores", optionalAuth, (req: AuthedRequest, res) => {
  if (!checkPostLimit(clientIp(req))) {
    return res.status(429).json({ detail: "Slow down! Try again shortly." });
  }

  // Anti-cheat rate limit: min 2s between score submits
  const now = Date.now();
  if (req.user) {
    if (req.user.last_score_at && now - req.user.last_score_at < 2000) {
      return res.status(429).json({ detail: "Anti-cheat: Submitting scores too quickly." });
    }
    req.user.last_score_at = now;
  }

  const game = String(req.body?.game || "").trim().toLowerCase().slice(0, 30);
  const rawScore = Number(req.body?.score);
  const timeSeconds = req.body?.time_seconds != null ? Math.max(0, Math.floor(Number(req.body.time_seconds))) : undefined;

  if (!Number.isFinite(rawScore) || rawScore < 0) {
    return res.status(400).json({ detail: "Anti-cheat: Invalid score payload." });
  }

  // Reaction time special human limit: sub-120ms (score > 834) is physiologically impossible without automation
  if (game === "reaction" && rawScore > 834) {
    return res.status(400).json({ detail: "Anti-cheat: Reaction time below human threshold (<120ms)." });
  }

  // Max score bound verification
  const maxAllowed = GAME_MAX_SCORES[game] ?? 100000;
  if (rawScore > maxAllowed) {
    return res.status(400).json({ detail: `Anti-cheat: Score exceeds verified game limit (${maxAllowed}).` });
  }

  const score = Math.floor(rawScore);
  const rawHandle = req.user ? req.user.username : String(req.body?.handle || "");
  const handle = cleanText(rawHandle.trim()).slice(0, 20) || "anon";
  const timestamp = new Date().toISOString();

  db.scores.push({
    id: uuid(),
    game,
    handle,
    user_id: req.user?.id || null,
    score,
    time_seconds: timeSeconds,
    timestamp,
  });

  // Challenge progress update (daily, weekly & all 22 per-game ladders)
  if (req.user) {
    recordGameChallengeProgress(req.user, game, {
      score,
      won: req.body?.won === true,
    });
  }

  let coinsAwarded = 0;
  let xpAwarded = 0;
  let levelUp = false;
  let account = null;
  if (req.user) {
    coinsAwarded = Math.min(Math.floor(score / 5), 300);
    if (coinsAwarded > 0) req.user.coins += coinsAwarded;
    const xpGain = Math.max(20, Math.min(250, Math.round(score / 4)));
    const xpRes = grantXp(req.user, xpGain);
    xpAwarded = xpRes.xpGained;
    levelUp = xpRes.levelUp;
    account = publicUser(req.user);
  }

  res.json({
    entry: { handle, score, time_seconds: timeSeconds, timestamp },
    coins_awarded: coinsAwarded,
    xp_awarded: xpAwarded,
    level_up: levelUp,
    user: account,
  });
});

apiRouter.post("/games/play-xp", requireAuth, (req: AuthedRequest, res) => {
  const now = Date.now();
  const game = String(req.body?.game || "").trim().toLowerCase().slice(0, 30);
  const rawScore = Math.max(0, Number(req.body?.score) || 0);
  const won = req.body?.won === true;
  const throttled = Boolean(req.user!.last_play_xp_at && now - req.user!.last_play_xp_at < 1000);

  if (throttled) {
    if (game === "paint" && won) {
      recordGameChallengeProgress(req.user!, "paint", { score: rawScore, won: true });
    }
    return res.json({ xp_awarded: 0, level_up: false, user: publicUser(req.user!) });
  }
  req.user!.last_play_xp_at = now;

  const baseXp = 25;
  const bonusXp = Math.min(75, Math.floor(rawScore / 12)) + (won ? 25 : 0);
  const totalXp = Math.max(20, Math.min(125, baseXp + bonusXp));
  const xpRes = grantXp(req.user!, totalXp);

  if (game && game !== "paint_sketch") {
    recordGameChallengeProgress(req.user!, game, { score: rawScore, won });
  }

  res.json({
    xp_awarded: xpRes.xpGained,
    level_up: xpRes.levelUp,
    new_level: xpRes.newLevel,
    user: publicUser(req.user!),
  });
});

function sortScoresForGame(
  a: { score: number; time_seconds?: number; timestamp: string },
  b: { score: number; time_seconds?: number; timestamp: string },
  game?: string
) {
  if (b.score !== a.score) return b.score - a.score;
  if ((game || "").toLowerCase() === "golf") {
    const ta = a.time_seconds ?? Number.MAX_SAFE_INTEGER;
    const tb = b.time_seconds ?? Number.MAX_SAFE_INTEGER;
    if (ta !== tb) return ta - tb;
  }
  return a.timestamp.localeCompare(b.timestamp);
}

function scoreUserMeta(handle: string, userId?: string | null) {
  const u = (userId ? db.users.get(userId) : undefined) || findUserByUsername(handle);
  if (!u || u.banned) {
    return { avatar: null as string | null, level: null as number | null, registered: false };
  }
  return {
    avatar: u.avatar || "cat",
    level: levelFromXp(u.xp || 0).level,
    registered: true,
  };
}

apiRouter.get("/scores/:game", (req, res) => {
  const game = req.params.game.trim().toLowerCase();
  const rows = db.scores
    .filter((s) => s.game === game)
    .sort((a, b) => sortScoresForGame(a, b, game))
    .slice(0, 10)
    .map(({ handle, user_id, score, time_seconds, timestamp }) => ({
      handle,
      score,
      time_seconds,
      timestamp,
      ...scoreUserMeta(handle, user_id),
    }));
  res.json(rows);
});

apiRouter.get("/leaderboard/:game", (req, res) => {
  const game = req.params.game.trim().toLowerCase().slice(0, 30);
  const period = String(req.query.period || "all");
  const limit = Math.max(1, Math.min(Number(req.query.limit) || 10, 35));
  const cutoff = new Date(Date.now() - 7 * 86400000).toISOString();
  const rows = db.scores
    .filter((s) => s.game === game && (period !== "week" || s.timestamp >= cutoff))
    .sort((a, b) => sortScoresForGame(a, b, game))
    .slice(0, limit)
    .map(({ handle, user_id, score, time_seconds, timestamp }) => ({
      handle,
      score,
      time_seconds,
      timestamp,
      ...scoreUserMeta(handle, user_id),
    }));
  res.json(rows);
});

apiRouter.get("/pb/:game", optionalAuth, (req: AuthedRequest, res) => {
  if (!req.user) return res.json({ pb: null });
  const game = req.params.game.trim().toLowerCase().slice(0, 30);
  const best = db.scores
    .filter((s) => s.game === game && s.handle === req.user!.username)
    .sort((a, b) => sortScoresForGame(a, b, game))[0];
  res.json({ pb: best ? best.score : null, time_seconds: best?.time_seconds ?? null });
});

apiRouter.get("/superwall", (_req, res) => {
  const bestByName: Record<
    string,
    { handle: string; game: string; score: number; avatar: string | null; level: number | null; registered: boolean }
  > = {};
  for (const g of GAMES) {
    const top = db.scores.filter((s) => s.game === g).sort((a, b) => sortScoresForGame(a, b, g))[0];
    if (!top) continue;
    if (!bestByName[top.handle] || top.score > bestByName[top.handle].score) {
      bestByName[top.handle] = {
        handle: top.handle,
        game: g,
        score: top.score,
        ...scoreUserMeta(top.handle, top.user_id),
      };
    }
  }
  res.json(Object.values(bestByName).sort((a, b) => b.score - a.score));
});

apiRouter.get("/marquee", (_req, res) => {
  res.json({ text: db.marquee });
});

apiRouter.post("/admin/marquee", requireAdmin, (req, res) => {
  db.marquee = String(req.body?.text || "").trim().slice(0, 280);
  res.json({ text: db.marquee });
});

apiRouter.get("/admin/state", requireAdmin, (_req, res) => {
  res.json({
    marquee: db.marquee,
    lottery: db.lottery,
    item_overrides: Object.fromEntries(db.item_overrides),
    counts: {
      users: db.users.size,
      wall: db.wall.length,
      guestbook: db.guestbook.length,
      scores: db.scores.length,
      trades: db.trades.filter((t) => t.status === "open").length,
    },
  });
});

apiRouter.get("/admin/users", requireAdmin, (_req, res) => {
  const users = [...db.users.values()]
    .sort((a, b) => b.coins - a.coins)
    .slice(0, 500)
    .map((d) => ({
      id: d.id,
      username: d.username,
      coins: d.coins,
      diamonds: d.diamonds ?? 0,
      xp: d.xp || 0,
      level: levelFromXp(d.xp || 0).level,
      online_wins: d.online_wins || 0,
      online_streak: d.online_streak || 0,
      is_admin: d.is_admin,
      banned: Boolean(d.banned),
      avatar: d.avatar,
      cars: d.cars || ["fiesta"],
      car: d.car || "fiesta",
      garage: d.garage || {},
      inventory: d.inventory,
      unlocked_avatars: d.unlocked_avatars || [],
    }));
  res.json(users);
});

apiRouter.post("/admin/user/:userId", requireAdmin, (req, res) => {
  const target = db.users.get(req.params.userId);
  if (!target) return res.status(404).json({ detail: "User not found." });
  const body = req.body || {};
  if (body.coins != null) target.coins = Math.max(0, Math.min(Math.floor(Number(body.coins)), 100_000_000));
  if (body.diamonds != null) target.diamonds = Math.max(0, Math.min(Math.floor(Number(body.diamonds)), 10_000_000));
  if (body.xp != null) {
    target.xp = Math.max(0, Math.min(Math.floor(Number(body.xp)), 50_000_000));
    syncLevelRewards(target);
  } else if (body.level != null) {
    const lvl = Math.max(1, Math.min(Math.floor(Number(body.level)), MAX_LEVEL));
    target.xp = xpForLevel(lvl);
    syncLevelRewards(target);
  }
  if (body.online_wins != null) target.online_wins = Math.max(0, Math.floor(Number(body.online_wins)));
  if (body.online_streak != null) target.online_streak = Math.max(0, Math.floor(Number(body.online_streak)));
  if (body.reset_daily) target.last_daily = null;
  if (body.banned != null) target.banned = Boolean(body.banned);
  if (body.is_admin != null) target.is_admin = Boolean(body.is_admin);
  if (body.username) {
    const uname = String(body.username).trim();
    const clash = findUserByUsername(uname);
    if (clash && clash.id !== target.id) return res.status(409).json({ detail: "Username taken." });
    target.username = uname;
    target.username_lower = uname.toLowerCase();
  }
  if (body.unlock_all_cars) {
    target.cars = CARS.map((c) => c.id);
  }
  if (body.max_garage) {
    target.garage = Object.fromEntries(GARAGE_PARTS.map((p) => [p.id, GARAGE_MAX]));
  }
  if (body.garage && typeof body.garage === "object") {
    target.garage = target.garage || {};
    for (const part of GARAGE_PARTS) {
      if (body.garage[part.id] != null) {
        target.garage[part.id] = Math.max(0, Math.min(GARAGE_MAX, Math.floor(Number(body.garage[part.id]))));
      }
    }
  }
  if (body.car && CARS.some((c) => c.id === body.car)) {
    if (!target.cars) target.cars = ["fiesta"];
    if (!target.cars.includes(body.car)) target.cars.push(body.car);
    target.car = body.car;
  }
  if (body.unlock_all_avatars) {
    target.unlocked_avatars = [...AVATARS];
  }
  if (body.unlock_all_items) {
    for (const item of Object.values(ALL_ITEMS_BY_ID)) {
      if (!target.inventory.includes(item.id)) {
        target.inventory.push(item.id);
        const ci = CRATE_ITEMS_BY_ID[item.id];
        if (ci) {
          db.editions.push({
            id: uuid(),
            item_id: item.id,
            rarity: ci.rarity!,
            serial: nextSerial(item.id),
            supply: ci.supply ?? null,
            owner_id: target.id,
            owner_username: target.username,
            minted_at: new Date().toISOString(),
            crate_id: "admin_gift",
          });
        }
      }
    }
  }
  if (body.give_item) {
    const itemId = String(body.give_item).trim();
    if (!ALL_ITEMS_BY_ID[itemId]) return res.status(404).json({ detail: "No such item." });
    if (!target.inventory.includes(itemId)) target.inventory.push(itemId);
    const ci = CRATE_ITEMS_BY_ID[itemId];
    if (ci) {
      db.editions.push({
        id: uuid(),
        item_id: itemId,
        rarity: ci.rarity!,
        serial: nextSerial(itemId),
        supply: ci.supply ?? null,
        owner_id: target.id,
        owner_username: target.username,
        minted_at: new Date().toISOString(),
        crate_id: "admin_gift",
      });
    }
  }
  if (body.take_item) {
    const itemId = String(body.take_item).trim();
    target.inventory = target.inventory.filter((id) => id !== itemId);
    db.editions = db.editions.filter((e) => !(e.item_id === itemId && e.owner_id === target.id));
    for (const t of db.trades) {
      if (t.item_id === itemId && t.from_id === target.id && t.status === "open") t.status = "cancelled";
    }
    const item = ALL_ITEMS_BY_ID[itemId];
    if (item && target.equipped[item.slot] === itemId) delete target.equipped[item.slot];
  }
  res.json(publicUser(target));
});

apiRouter.post("/admin/grant-all", requireAdmin, (req: AuthedRequest, res) => {
  pruneExpiredGifts();
  const addCoins = Math.max(0, Math.min(Math.floor(Number(req.body?.coins) || 0), 10_000_000));
  const addDiamonds = Math.max(0, Math.min(Math.floor(Number(req.body?.diamonds) || 0), 1_000_000));
  const addXp = Math.max(0, Math.min(Math.floor(Number(req.body?.xp) || 0), 5_000_000));
  const title = cleanText(String(req.body?.title || "Admin Gift").trim()).slice(0, 80) || "Admin Gift";
  const message = cleanText(String(req.body?.message || "").trim()).slice(0, 320);
  const popup = req.body?.popup !== false;
  const expiresInMin = Number(req.body?.expires_in_minutes);
  const hasExpiry = Number.isFinite(expiresInMin) && expiresInMin > 0;

  if (addCoins === 0 && addDiamonds === 0 && addXp === 0 && !message) {
    return res.status(400).json({ detail: "Include coins, diamonds, XP, or a gift message." });
  }

  if (!popup && !hasExpiry) {
    let count = 0;
    for (const u of db.users.values()) {
      if (addCoins) u.coins += addCoins;
      if (addDiamonds) u.diamonds = (u.diamonds ?? 0) + addDiamonds;
      if (addXp) grantXp(u, addXp);
      count += 1;
    }
    return res.json({ ok: true, mode: "instant", users_updated: count });
  }

  const clampedMin = hasExpiry ? Math.max(0.5, Math.min(43200, expiresInMin)) : 0;
  const gift = {
    id: uuid(),
    title,
    message: message || "A special gift from the admin team!",
    coins: addCoins,
    diamonds: addDiamonds,
    xp: addXp,
    from_username: req.user!.username,
    created_at: new Date().toISOString(),
    expires_at: hasExpiry ? new Date(Date.now() + clampedMin * 60_000).toISOString() : null,
    claimed_by: [] as string[],
  };
  db.global_gifts.unshift(gift);
  if (db.global_gifts.length > 40) db.global_gifts.length = 40;
  res.json({ ok: true, mode: "popup", gift, users_updated: db.users.size });
});

apiRouter.get("/admin/gifts", requireAdmin, (_req, res) => {
  pruneExpiredGifts();
  res.json(
    db.global_gifts.map((g) => ({
      ...g,
      claimed_count: g.claimed_by.length,
    }))
  );
});

apiRouter.delete("/admin/gifts/:giftId", requireAdmin, (req, res) => {
  const idx = db.global_gifts.findIndex((g) => g.id === req.params.giftId);
  if (idx === -1) return res.status(404).json({ detail: "Gift not found." });
  db.global_gifts.splice(idx, 1);
  res.json({ ok: true });
});

apiRouter.get("/gifts", requireAuth, (req: AuthedRequest, res) => {
  pruneExpiredGifts();
  const uid = req.user!.id;
  const pending = db.global_gifts
    .filter((g) => !g.claimed_by.includes(uid))
    .map(({ claimed_by: _cb, ...rest }) => rest);
  res.json({ gifts: pending });
});

apiRouter.post("/gifts/:giftId/claim", requireAuth, (req: AuthedRequest, res) => {
  pruneExpiredGifts();
  const gift = db.global_gifts.find((g) => g.id === req.params.giftId);
  if (!gift) {
    return res.status(404).json({ detail: "This gift has expired or is no longer available." });
  }
  if (gift.claimed_by.includes(req.user!.id)) {
    return res.status(400).json({ detail: "You already opened this gift." });
  }
  gift.claimed_by.push(req.user!.id);
  if (gift.coins > 0) req.user!.coins += gift.coins;
  if (gift.diamonds > 0) req.user!.diamonds = (req.user!.diamonds ?? 0) + gift.diamonds;
  const xpRes = gift.xp > 0 ? grantXp(req.user!, gift.xp) : { xpGained: 0, levelUp: false, newLevel: undefined };

  res.json({
    ok: true,
    gift: {
      id: gift.id,
      title: gift.title,
      message: gift.message,
      coins: gift.coins,
      diamonds: gift.diamonds,
      xp: gift.xp,
      from_username: gift.from_username,
    },
    xp_awarded: xpRes.xpGained,
    level_up: xpRes.levelUp,
    new_level: xpRes.newLevel,
    user: publicUser(req.user!),
  });
});

apiRouter.post("/admin/lottery", requireAdmin, (req, res) => {
  const body = req.body || {};
  if (body.base_pool != null) db.lottery.base_pool = Math.max(0, Math.min(Math.floor(Number(body.base_pool)), 100_000_000));
  if (body.bonus_pool != null) db.lottery.bonus_pool = Math.max(0, Math.min(Math.floor(Number(body.bonus_pool)), 100_000_000));
  if (body.draw_now) {
    db.lottery.draw_time = new Date(Date.now() - 1000).toISOString();
    checkLotteryDraw();
  }
  res.json({ lottery: db.lottery });
});

apiRouter.post("/admin/clear", requireAdmin, (req, res) => {
  const target = String(req.body?.target || "");
  if (target === "wall") {
    db.wall = [];
  } else if (target === "guestbook") {
    db.guestbook = [];
  } else if (target === "canvas") {
    db.canvas = new Array<number>(CANVAS_W * CANVAS_H).fill(0);
    db.canvas_log = [];
  } else if (target === "scores") {
    const game = String(req.body?.game || "").trim();
    db.scores = game ? db.scores.filter((s) => s.game !== game) : [];
  } else {
    return res.status(400).json({ detail: "Unknown clear target." });
  }
  res.json({ ok: true, target });
});

apiRouter.delete("/admin/wall/:entryId", requireAdmin, (req, res) => {
  const idx = db.wall.findIndex((w) => w.id === req.params.entryId);
  if (idx === -1) return res.status(404).json({ detail: "Entry not found." });
  db.wall.splice(idx, 1);
  res.json({ ok: true });
});

apiRouter.delete("/admin/guestbook/:entryId", requireAdmin, (req, res) => {
  const idx = db.guestbook.findIndex((g) => g.id === req.params.entryId);
  if (idx === -1) return res.status(404).json({ detail: "Entry not found." });
  db.guestbook.splice(idx, 1);
  res.json({ ok: true });
});

apiRouter.post("/admin/item-price", requireAdmin, (req, res) => {
  const itemId = String(req.body?.item_id || "");
  const price = Math.max(0, Math.min(Math.floor(Number(req.body?.price) || 0), 100_000_000));
  db.item_overrides.set(itemId, price);
  res.json({ item_id: itemId, price });
});

apiRouter.get("/admin/scores", requireAdmin, (req, res) => {
  const game = String(req.query.game || "").trim().toLowerCase();
  for (const s of db.scores) {
    if (!s.id) s.id = uuid();
  }
  const rows = db.scores
    .filter((s) => !game || s.game === game)
    .sort((a, b) => sortScoresForGame(a, b, game || (a.game === b.game ? a.game : undefined)))
    .slice(0, 200)
    .map((s) => ({
      id: s.id,
      game: s.game,
      handle: s.handle,
      score: s.score,
      time_seconds: s.time_seconds,
      timestamp: s.timestamp,
    }));
  res.json(rows);
});

apiRouter.post("/admin/scores", requireAdmin, (req, res) => {
  const game = String(req.body?.game || "").trim().toLowerCase().slice(0, 30);
  const handle = cleanText(String(req.body?.handle || "Edward").trim()).slice(0, 20) || "Edward";
  const rawScore = Number(req.body?.score);
  const timeSeconds = req.body?.time_seconds != null && req.body.time_seconds !== ""
    ? Math.max(0, Math.floor(Number(req.body.time_seconds)))
    : undefined;
  if (!GAMES.includes(game)) {
    return res.status(400).json({ detail: "Invalid game id." });
  }
  if (!Number.isFinite(rawScore) || rawScore < 0) {
    return res.status(400).json({ detail: "Score must be a non-negative number." });
  }
  const entry = {
    id: uuid(),
    game,
    handle,
    user_id: null,
    score: Math.floor(rawScore),
    time_seconds: timeSeconds,
    timestamp: new Date().toISOString(),
  };
  db.scores.push(entry);
  res.json(entry);
});

apiRouter.delete("/admin/scores/:scoreId", requireAdmin, (req, res) => {
  const idx = db.scores.findIndex((s) => s.id === req.params.scoreId);
  if (idx === -1) return res.status(404).json({ detail: "Score entry not found." });
  db.scores.splice(idx, 1);
  res.json({ ok: true });
});

// ---------------------------------------------------------------------------
// Focus timer rewards
// ---------------------------------------------------------------------------
apiRouter.post("/focus/start", requireAuth, (req: AuthedRequest, res) => {
  const minutes = Math.max(1, Math.min(180, Math.floor(Number(req.body?.minutes) || 25)));
  const label = String(req.body?.label || "").trim().slice(0, 60);
  const doc = {
    id: uuid(),
    user_id: req.user!.id,
    minutes,
    label,
    started_at: new Date().toISOString(),
    status: "running" as const,
  };
  db.focus_sessions.push(doc);
  res.json({ id: doc.id, started_at: doc.started_at, minutes: doc.minutes });
});

apiRouter.post("/focus/complete", requireAuth, (req: AuthedRequest, res) => {
  const doc = db.focus_sessions.find((s) => s.id === req.body?.id && s.user_id === req.user!.id);
  if (!doc || doc.status !== "running") return res.status(404).json({ detail: "No running focus session." });
  const elapsed = (Date.now() - new Date(doc.started_at).getTime()) / 1000;
  if (elapsed < doc.minutes * 60 * 0.95) {
    return res.status(400).json({ detail: "Session isn't finished yet." });
  }
  const today = new Date().toISOString().slice(0, 10);
  const earnedToday = db.focus_sessions
    .filter((s) => s.user_id === req.user!.id && s.status === "done" && s.day === today)
    .reduce((sum, s) => sum + (s.coins || 0), 0);
  const coins = Math.max(0, Math.min(doc.minutes, 250 - earnedToday));
  doc.status = "done";
  doc.coins = coins;
  doc.day = today;
  doc.completed_at = new Date().toISOString();
  if (coins) req.user!.coins += coins;
  const xpRes = grantXp(req.user!, doc.minutes * 5);
  res.json({ coins, xp_gained: xpRes.xpGained, capped: coins < doc.minutes, user: publicUser(req.user!) });
});

// ---------------------------------------------------------------------------
// Community Pixel Canvas
// ---------------------------------------------------------------------------
apiRouter.get("/canvas", (_req, res) => {
  res.json({
    w: CANVAS_W,
    h: CANVAS_H,
    palette: CANVAS_PALETTE,
    grid: db.canvas,
    cooldown: CANVAS_COOLDOWN_SECONDS,
    recent: db.canvas_log.slice(0, 20),
  });
});

apiRouter.post("/canvas/pixel", requireAuth, (req: AuthedRequest, res) => {
  const x = Math.floor(Number(req.body?.x));
  const y = Math.floor(Number(req.body?.y));
  const colour = Math.floor(Number(req.body?.colour));
  if (!(x >= 0 && x < CANVAS_W && y >= 0 && y < CANVAS_H)) {
    return res.status(400).json({ detail: "Off the canvas." });
  }
  if (!(colour >= 0 && colour < CANVAS_PALETTE.length)) {
    return res.status(400).json({ detail: "Unknown colour." });
  }
  if (!req.user!.is_admin && req.user!.canvas_last) {
    const waited = (Date.now() - new Date(req.user!.canvas_last).getTime()) / 1000;
    if (waited < CANVAS_COOLDOWN_SECONDS) {
      const rem = Math.max(0.05, CANVAS_COOLDOWN_SECONDS - waited);
      const remLabel = rem < 1 ? rem.toFixed(2) : String(Math.ceil(rem));
      return res.status(429).json({ detail: `Hold on — ${remLabel}s left.` });
    }
  }
  db.canvas[y * CANVAS_W + x] = colour;
  const now = new Date().toISOString();
  req.user!.canvas_last = now;
  db.canvas_log.unshift({ user: req.user!.username, x, y, colour, at: now });
  if (db.canvas_log.length > 50) db.canvas_log.length = 50;
  const xpRes = grantXp(req.user!, 10);
  res.json({
    ok: true,
    x,
    y,
    colour,
    cooldown: CANVAS_COOLDOWN_SECONDS,
    xp_awarded: xpRes.xpGained,
    user: publicUser(req.user!),
  });
});

// ---------------------------------------------------------------------------
// Weekly featured / style sets / wishlist
// ---------------------------------------------------------------------------
function setsFor(user: UserDoc) {
  const claimed = new Set(user.claimed_sets || []);
  return Object.entries(STYLE_SETS)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([style, ids]) => ({
      style,
      items: ids,
      owned: ids.filter((i) => ownsItem(user, i)).length,
      total: ids.length,
      reward: ids.length * SET_REWARD_PER_ITEM,
      claimed: claimed.has(style),
    }));
}

apiRouter.get("/shop/featured", (_req, res) => {
  const { item, key, endsAt } = featuredItem();
  const base = db.item_overrides.get(item.id) ?? (item.price || 0);
  const fPrice = featuredPrice(item.id, base);
  res.json({
    item,
    week: key,
    ends_at: endsAt,
    discount: FEATURED_DISCOUNT,
    base_price: base,
    price: applyAdminDiscount(item.id, fPrice),
  });
});

apiRouter.get("/collections/styles", requireAuth, (req: AuthedRequest, res) => {
  res.json(setsFor(req.user!));
});

apiRouter.post("/collections/claim", requireAuth, (req: AuthedRequest, res) => {
  const style = String(req.body?.style || "");
  const ids = STYLE_SETS[style];
  if (!ids) return res.status(404).json({ detail: "No such style set." });
  if (!ids.every((i) => ownsItem(req.user!, i))) {
    return res.status(400).json({ detail: "You haven't collected the full set yet." });
  }
  if (req.user!.claimed_sets.includes(style)) {
    return res.status(409).json({ detail: "Already claimed." });
  }
  const reward = ids.length * SET_REWARD_PER_ITEM;
  req.user!.claimed_sets.push(style);
  req.user!.coins += reward;
  res.json({ reward, user: publicUser(req.user!), sets: setsFor(req.user!) });
});

apiRouter.post("/wishlist/toggle", requireAuth, (req: AuthedRequest, res) => {
  const itemId = String(req.body?.item_id || "");
  const item = ALL_ITEMS_BY_ID[itemId];
  if (!item || item.slot !== "site") {
    return res.status(404).json({ detail: "Only themes can be wishlisted." });
  }
  const on = !req.user!.wishlist.includes(itemId);
  if (on) req.user!.wishlist.push(itemId);
  else req.user!.wishlist = req.user!.wishlist.filter((id) => id !== itemId);
  res.json({ on, user: publicUser(req.user!) });
});

// ---------------------------------------------------------------------------
// Versus REST & Garage
// ---------------------------------------------------------------------------
apiRouter.get("/versus/bounties", (_req, res) => {
  const nowIso = new Date().toISOString();
  const list = [...db.bounties.values()]
    .filter((b) => b.active && b.expires_at > nowIso)
    .sort((a, b) => b.streak - a.streak)
    .map((b) => ({
      username: b.username,
      user_id: b.user_id,
      streak: b.streak,
      game: b.game,
      reward: b.streak * 100,
      expires_at: b.expires_at,
    }));
  res.json({ bounties: list, per_streak: 100, min_streak: 3 });
});

apiRouter.get("/versus/matches", (_req, res) => {
  res.json({ matches: db.matches.slice(0, 20) });
});

apiRouter.get("/versus/stats", optionalAuth, (req: AuthedRequest, res) => {
  const nowIso = new Date().toISOString();
  let me = null;
  if (req.user) {
    const b = db.bounties.get(req.user.id);
    const activeB = b && b.active && b.expires_at > nowIso ? b : null;
    me = {
      wins: req.user.online_wins,
      losses: req.user.online_losses,
      streak: req.user.online_streak,
      bountied: Boolean(activeB),
      bounty_reward: activeB ? activeB.streak * 100 : 0,
      user: publicUser(req.user),
    };
  }
  res.json({
    online: { ...onlineCounts(), royale3d: royaleOnlineCount(), stumbl: stumblOnlineCount() },
    win_coins: 100,
    cpu_win_coins: 10,
    max_wager: 1000,
    me,
  });
});

type CosmeticCategory = keyof typeof COSMETIC_CATALOG;

function resolvePaintOption(user: UserDoc, carId: string, rawColorId: string) {
  const trimmed = rawColorId.trim();
  const factoryList = CAR_FACTORY_PAINTS[carId] || [];
  const ownedList = user.owned_paints?.[carId] || [];

  const facIdx = factoryList.findIndex((p) => p.id === trimmed);
  if (facIdx !== -1) {
    const p = factoryList[facIdx];
    const isStockDefault = facIdx === 0;
    const owned = isStockDefault || ownedList.includes(p.id);
    return {
      key: p.id,
      label: p.name,
      price: owned ? 0 : FACTORY_PAINT_PRICE,
      owned,
    };
  }

  const nonFac = NON_FACTORY_PAINTS.find((p) => p.id === trimmed);
  if (nonFac) {
    const owned = ownedList.includes(nonFac.id);
    return {
      key: nonFac.id,
      label: nonFac.name,
      price: owned ? 0 : (nonFac.price ?? 750),
      owned,
    };
  }

  if (/^#[0-9a-f]{6}$/i.test(trimmed)) {
    const hexKey = trimmed.toLowerCase();
    const owned = ownedList.includes(hexKey);
    return {
      key: hexKey,
      label: hexKey.toUpperCase(),
      price: owned ? 0 : CUSTOM_HEX_PAINT_PRICE,
      owned,
    };
  }

  return null;
}

function resolveCosmeticEntry(user: UserDoc, carId: string, category: string, rawValue: string) {
  if (!(category in COSMETIC_CATALOG)) return null;
  const cat = category as CosmeticCategory;
  const list = COSMETIC_CATALOG[cat] as Array<{ id: string; name: string; price: number; hex?: string }>;
  const val = String(rawValue ?? "").trim();
  const item = list.find(
    (entry) =>
      entry.id === val ||
      (typeof entry.hex === "string" && entry.hex.toLowerCase() === val.toLowerCase())
  );
  if (!item) return null;

  const ownershipKey = `${cat}:${item.id}`;
  const ownedList = user.owned_cosmetics?.[carId] || [];
  const owned = item.price === 0 || ownedList.includes(ownershipKey);
  const storedValue = typeof item.hex === "string" ? item.hex : item.id;

  return {
    cat,
    item,
    ownershipKey,
    storedValue,
    owned,
    price: owned ? 0 : item.price,
  };
}

apiRouter.get("/garage", requireAuth, (req: AuthedRequest, res) => {
  const levels = Object.fromEntries(GARAGE_PARTS.map((p) => [p.id, req.user!.garage[p.id] || 0]));
  const owned = new Set([...(req.user!.cars || []), "fiesta"]);
  const selected = owned.has(req.user!.car) ? req.user!.car : "fiesta";
  res.json({
    levels,
    max_level: GARAGE_MAX,
    coins: req.user!.coins,
    parts: GARAGE_PARTS.map((p) => ({
      ...p,
      level: levels[p.id],
      cost: levels[p.id] < GARAGE_MAX ? p.base * (levels[p.id] + 1) : null,
    })),
    cars: CARS.map((c) => ({ ...c, owned: owned.has(c.id), selected: c.id === selected })),
    car: selected,
    car_colors: req.user!.car_colors || {},
    owned_paints: req.user!.owned_paints || {},
    car_liveries: req.user!.car_liveries || {},
    owned_liveries: req.user!.owned_liveries || {},
    car_cosmetics: req.user!.car_cosmetics || {},
    owned_cosmetics: req.user!.owned_cosmetics || {},
    car_engine_swaps: req.user!.car_engine_swaps || {},
    owned_engine_swaps: req.user!.owned_engine_swaps || {},
    car_tunes: req.user!.car_tunes || {},
    factory_paints: CAR_FACTORY_PAINTS,
    non_factory_paints: NON_FACTORY_PAINTS,
    liveries: CAR_LIVERIES,
    engine_swaps: ENGINE_SWAPS,
    cosmetic_catalog: COSMETIC_CATALOG,
    factory_paint_price: FACTORY_PAINT_PRICE,
    custom_hex_price: CUSTOM_HEX_PAINT_PRICE,
    tune_price: TUNE_SAVE_PRICE,
  });
});

apiRouter.post("/garage/car/buy", requireAuth, (req: AuthedRequest, res) => {
  const car = CARS.find((c) => c.id === req.body?.car);
  if (!car) return res.status(404).json({ detail: "No such car." });
  const owned = new Set([...(req.user!.cars || []), "fiesta"]);
  if (owned.has(car.id)) return res.status(400).json({ detail: "That one's already in your garage." });
  if (req.user!.coins < car.price) return res.status(400).json({ detail: `You need ${car.price.toLocaleString()} coins for that.` });
  req.user!.coins -= car.price;
  req.user!.cars.push(car.id);
  req.user!.car = car.id;
  res.json({ user: publicUser(req.user!), car: car.id, spent: car.price });
});

apiRouter.post("/garage/car/select", requireAuth, (req: AuthedRequest, res) => {
  const carId = String(req.body?.car || "");
  const owned = new Set([...(req.user!.cars || []), "fiesta"]);
  if (!owned.has(carId)) return res.status(400).json({ detail: "You don't own that car yet." });
  req.user!.car = carId;
  res.json({ car: carId });
});

apiRouter.post("/garage/car/color", requireAuth, (req: AuthedRequest, res) => {
  const carId = String(req.body?.car || "");
  const colorId = String(req.body?.color_id || "").trim();
  const owned = new Set([...(req.user!.cars || []), "fiesta"]);
  if (!owned.has(carId)) return res.status(400).json({ detail: "You don't own that car yet." });

  const resolved = resolvePaintOption(req.user!, carId, colorId);
  if (!resolved) {
    return res.status(400).json({ detail: "Unknown paint colour." });
  }

  if (!resolved.owned && resolved.price > 0) {
    if (req.user!.coins < resolved.price) {
      return res.status(400).json({ detail: `You need ${resolved.price.toLocaleString()} coins for ${resolved.label}.` });
    }
    req.user!.coins -= resolved.price;
    if (!req.user!.owned_paints) req.user!.owned_paints = {};
    if (!Array.isArray(req.user!.owned_paints[carId])) req.user!.owned_paints[carId] = [];
    if (!req.user!.owned_paints[carId].includes(resolved.key)) {
      req.user!.owned_paints[carId].push(resolved.key);
    }
  }

  if (!req.user!.car_colors) req.user!.car_colors = {};
  req.user!.car_colors[carId] = resolved.key;
  res.json({
    car: carId,
    color_id: resolved.key,
    spent: resolved.price,
    car_colors: req.user!.car_colors,
    owned_paints: req.user!.owned_paints || {},
    user: publicUser(req.user!),
  });
});

apiRouter.post("/garage/car/livery", requireAuth, (req: AuthedRequest, res) => {
  const carId = String(req.body?.car || "");
  const liveryId = String(req.body?.livery_id || "none").trim();
  const owned = new Set([...(req.user!.cars || []), "fiesta"]);
  if (!owned.has(carId)) return res.status(400).json({ detail: "You don't own that car yet." });
  const def = CAR_LIVERIES.find((l) => l.id === liveryId);
  if (!def) return res.status(400).json({ detail: "Unknown livery." });
  if (def.exclusive_to && def.exclusive_to !== carId) {
    return res.status(400).json({ detail: `${def.name} is exclusive to another car.` });
  }
  if (!req.user!.owned_liveries) req.user!.owned_liveries = {};
  if (!Array.isArray(req.user!.owned_liveries[carId])) req.user!.owned_liveries[carId] = [];

  let spent = 0;
  const alreadyOwned = def.price === 0 || req.user!.owned_liveries[carId].includes(liveryId);
  if (!alreadyOwned) {
    if (req.user!.coins < def.price) {
      return res.status(400).json({ detail: `You need ${def.price.toLocaleString()} coins for ${def.name}.` });
    }
    req.user!.coins -= def.price;
    req.user!.owned_liveries[carId].push(liveryId);
    spent = def.price;
  }

  if (!req.user!.car_liveries) req.user!.car_liveries = {};
  req.user!.car_liveries[carId] = liveryId;
  res.json({
    car: carId,
    livery_id: liveryId,
    spent,
    owned_liveries: req.user!.owned_liveries,
    car_liveries: req.user!.car_liveries,
    user: publicUser(req.user!),
  });
});

apiRouter.post("/garage/car/cosmetic", requireAuth, (req: AuthedRequest, res) => {
  const carId = String(req.body?.car || "");
  const category = String(req.body?.category || "");
  const rawValue = String(req.body?.value ?? "");
  const owned = new Set([...(req.user!.cars || []), "fiesta"]);
  if (!owned.has(carId)) return res.status(400).json({ detail: "You don't own that car yet." });

  const resolved = resolveCosmeticEntry(req.user!, carId, category, rawValue);
  if (!resolved) return res.status(400).json({ detail: "Unknown visual mod." });

  const activeEngine = req.user!.car_engine_swaps?.[carId] || "stock";
  if (resolved.cat === "blower" && resolved.item.id !== "none" && !BLOWER_ELIGIBLE_CAR_IDS.has(carId) && activeEngine !== "ls3_v8") {
    return res.status(400).json({ detail: "Bonnet blower requires a front-engine car or LS-SC V8 swap." });
  }

  if (resolved.price > 0) {
    if (req.user!.coins < resolved.price) {
      return res.status(400).json({ detail: `You need ${resolved.price.toLocaleString()} coins for ${resolved.item.name}.` });
    }
    req.user!.coins -= resolved.price;
    if (!req.user!.owned_cosmetics) req.user!.owned_cosmetics = {};
    if (!Array.isArray(req.user!.owned_cosmetics[carId])) req.user!.owned_cosmetics[carId] = [];
    if (!req.user!.owned_cosmetics[carId].includes(resolved.ownershipKey)) {
      req.user!.owned_cosmetics[carId].push(resolved.ownershipKey);
    }
  }

  if (!req.user!.car_cosmetics) req.user!.car_cosmetics = {};
  req.user!.car_cosmetics[carId] = {
    ...(req.user!.car_cosmetics[carId] || {}),
    [resolved.cat]: resolved.storedValue,
  };

  res.json({
    car: carId,
    category: resolved.cat,
    value: resolved.storedValue,
    spent: resolved.price,
    car_cosmetics: req.user!.car_cosmetics,
    owned_cosmetics: req.user!.owned_cosmetics || {},
    user: publicUser(req.user!),
  });
});

apiRouter.post("/garage/car/cosmetics/reset", requireAuth, (req: AuthedRequest, res) => {
  const carId = String(req.body?.car || "");
  const owned = new Set([...(req.user!.cars || []), "fiesta"]);
  if (!owned.has(carId)) return res.status(400).json({ detail: "You don't own that car yet." });
  if (!req.user!.car_cosmetics) req.user!.car_cosmetics = {};
  req.user!.car_cosmetics[carId] = {
    wheelStyle: "stock",
    wheelColor: "",
    tireStyle: "street",
    frontBumper: "stock",
    rearBumper: "stock",
    underglow: "",
    blower: "none",
  };
  res.json({
    car: carId,
    car_cosmetics: req.user!.car_cosmetics,
    user: publicUser(req.user!),
  });
});

apiRouter.post("/garage/car/engine", requireAuth, (req: AuthedRequest, res) => {
  const carId = String(req.body?.car || "");
  const engineId = String(req.body?.engine_id || "stock").trim();
  const owned = new Set([...(req.user!.cars || []), "fiesta"]);
  if (!owned.has(carId)) return res.status(400).json({ detail: "You don't own that car yet." });

  const def = ENGINE_SWAPS.find((e) => e.id === engineId);
  if (!def) return res.status(400).json({ detail: "Unknown engine swap." });

  if (!req.user!.owned_engine_swaps) req.user!.owned_engine_swaps = {};
  if (!Array.isArray(req.user!.owned_engine_swaps[carId])) req.user!.owned_engine_swaps[carId] = [];

  let spent = 0;
  const alreadyOwned = def.price === 0 || req.user!.owned_engine_swaps[carId].includes(def.id);
  if (!alreadyOwned) {
    if (req.user!.coins < def.price) {
      return res.status(400).json({ detail: `You need ${def.price.toLocaleString()} coins for ${def.name}.` });
    }
    req.user!.coins -= def.price;
    req.user!.owned_engine_swaps[carId].push(def.id);
    spent = def.price;
  }

  if (!req.user!.car_engine_swaps) req.user!.car_engine_swaps = {};
  req.user!.car_engine_swaps[carId] = def.id;

  res.json({
    car: carId,
    engine_id: def.id,
    spent,
    car_engine_swaps: req.user!.car_engine_swaps,
    owned_engine_swaps: req.user!.owned_engine_swaps,
    user: publicUser(req.user!),
  });
});

apiRouter.post("/garage/car/mods/buy", requireAuth, (req: AuthedRequest, res) => {
  const carId = String(req.body?.car || "");
  const owned = new Set([...(req.user!.cars || []), "fiesta"]);
  if (!owned.has(carId)) return res.status(400).json({ detail: "You don't own that car yet." });

  let totalCost = 0;
  let paintPlan: ReturnType<typeof resolvePaintOption> = null;
  if (req.body?.color_id !== undefined && req.body?.color_id !== null && req.body?.color_id !== "") {
    paintPlan = resolvePaintOption(req.user!, carId, String(req.body.color_id));
    if (!paintPlan) return res.status(400).json({ detail: "Unknown paint colour." });
    totalCost += paintPlan.price;
  }

  let liveryPlan: { def: (typeof CAR_LIVERIES)[number]; price: number } | null = null;
  if (req.body?.livery_id !== undefined && req.body?.livery_id !== null) {
    const lid = String(req.body.livery_id).trim();
    const def = CAR_LIVERIES.find((l) => l.id === lid);
    if (!def) return res.status(400).json({ detail: "Unknown livery." });
    if (def.exclusive_to && def.exclusive_to !== carId) {
      return res.status(400).json({ detail: `${def.name} is exclusive to another car.` });
    }
    const alreadyOwned = def.price === 0 || (req.user!.owned_liveries?.[carId] || []).includes(def.id);
    const price = alreadyOwned ? 0 : def.price;
    liveryPlan = { def, price };
    totalCost += price;
  }

  let enginePlan: { def: (typeof ENGINE_SWAPS)[number]; price: number } | null = null;
  if (req.body?.engine_id !== undefined && req.body?.engine_id !== null) {
    const eid = String(req.body.engine_id).trim();
    const def = ENGINE_SWAPS.find((e) => e.id === eid);
    if (!def) return res.status(400).json({ detail: "Unknown engine swap." });
    const alreadyOwned = def.price === 0 || (req.user!.owned_engine_swaps?.[carId] || []).includes(def.id);
    const price = alreadyOwned ? 0 : def.price;
    enginePlan = { def, price };
    totalCost += price;
  }

  const targetEngineId = enginePlan?.def.id || req.user!.car_engine_swaps?.[carId] || "stock";

  const cosmeticPlans: NonNullable<ReturnType<typeof resolveCosmeticEntry>>[] = [];
  if (req.body?.cosmetics && typeof req.body.cosmetics === "object") {
    for (const [cat, val] of Object.entries(req.body.cosmetics as Record<string, unknown>)) {
      const plan = resolveCosmeticEntry(req.user!, carId, cat, String(val ?? ""));
      if (!plan) return res.status(400).json({ detail: `Unknown visual mod for ${cat}.` });
      if (plan.cat === "blower" && plan.item.id !== "none" && !BLOWER_ELIGIBLE_CAR_IDS.has(carId) && targetEngineId !== "ls3_v8") {
        return res.status(400).json({ detail: "Bonnet blower requires a front-engine car or LS-SC V8 swap." });
      }
      cosmeticPlans.push(plan);
      totalCost += plan.price;
    }
  }

  if (req.user!.coins < totalCost) {
    return res.status(400).json({ detail: `You need ${totalCost.toLocaleString()} coins for this build.` });
  }

  req.user!.coins -= totalCost;

  if (paintPlan) {
    if (!req.user!.owned_paints) req.user!.owned_paints = {};
    if (!Array.isArray(req.user!.owned_paints[carId])) req.user!.owned_paints[carId] = [];
    if (paintPlan.price > 0 && !req.user!.owned_paints[carId].includes(paintPlan.key)) {
      req.user!.owned_paints[carId].push(paintPlan.key);
    }
    if (!req.user!.car_colors) req.user!.car_colors = {};
    req.user!.car_colors[carId] = paintPlan.key;
  }

  if (liveryPlan) {
    if (!req.user!.owned_liveries) req.user!.owned_liveries = {};
    if (!Array.isArray(req.user!.owned_liveries[carId])) req.user!.owned_liveries[carId] = [];
    if (liveryPlan.price > 0 && !req.user!.owned_liveries[carId].includes(liveryPlan.def.id)) {
      req.user!.owned_liveries[carId].push(liveryPlan.def.id);
    }
    if (!req.user!.car_liveries) req.user!.car_liveries = {};
    req.user!.car_liveries[carId] = liveryPlan.def.id;
  }

  if (enginePlan) {
    if (!req.user!.owned_engine_swaps) req.user!.owned_engine_swaps = {};
    if (!Array.isArray(req.user!.owned_engine_swaps[carId])) req.user!.owned_engine_swaps[carId] = [];
    if (enginePlan.price > 0 && !req.user!.owned_engine_swaps[carId].includes(enginePlan.def.id)) {
      req.user!.owned_engine_swaps[carId].push(enginePlan.def.id);
    }
    if (!req.user!.car_engine_swaps) req.user!.car_engine_swaps = {};
    req.user!.car_engine_swaps[carId] = enginePlan.def.id;
  }

  if (cosmeticPlans.length > 0) {
    if (!req.user!.owned_cosmetics) req.user!.owned_cosmetics = {};
    if (!Array.isArray(req.user!.owned_cosmetics[carId])) req.user!.owned_cosmetics[carId] = [];
    if (!req.user!.car_cosmetics) req.user!.car_cosmetics = {};
    const nextCos = { ...(req.user!.car_cosmetics[carId] || {}) };
    for (const plan of cosmeticPlans) {
      if (plan.price > 0 && !req.user!.owned_cosmetics[carId].includes(plan.ownershipKey)) {
        req.user!.owned_cosmetics[carId].push(plan.ownershipKey);
      }
      nextCos[plan.cat] = plan.storedValue;
    }
    req.user!.car_cosmetics[carId] = nextCos;
  }

  if (totalCost > 0) {
    grantXp(req.user!, Math.min(100, Math.max(10, Math.round(totalCost / 200))));
  }

  res.json({
    car: carId,
    spent: totalCost,
    car_colors: req.user!.car_colors || {},
    owned_paints: req.user!.owned_paints || {},
    car_liveries: req.user!.car_liveries || {},
    owned_liveries: req.user!.owned_liveries || {},
    car_cosmetics: req.user!.car_cosmetics || {},
    owned_cosmetics: req.user!.owned_cosmetics || {},
    car_engine_swaps: req.user!.car_engine_swaps || {},
    owned_engine_swaps: req.user!.owned_engine_swaps || {},
    user: publicUser(req.user!),
  });
});

apiRouter.post("/garage/car/tune", requireAuth, (req: AuthedRequest, res) => {
  const carId = String(req.body?.car || "");
  const owned = new Set([...(req.user!.cars || []), "fiesta"]);
  if (!owned.has(carId)) return res.status(400).json({ detail: "You don't own that car yet." });

  const gearRatio = Math.max(2.5, Math.min(4.5, Math.round((Number(req.body?.gear_ratio) || 3.5) * 100) / 100));
  const nitroTune = Math.max(20, Math.min(100, Math.round(Number(req.body?.nitro_tune) || 50)));
  const tirePsi = Math.max(14, Math.min(42, Math.round(Number(req.body?.tire_psi) || 28)));

  const prevTune = req.user!.car_tunes?.[carId] || { gear_ratio: 3.5, nitro_tune: 50, tire_psi: 28 };
  const isStockReset = gearRatio === 3.5 && nitroTune === 50 && tirePsi === 28;
  const isUnchanged =
    prevTune.gear_ratio === gearRatio && prevTune.nitro_tune === nitroTune && prevTune.tire_psi === tirePsi;

  let spent = 0;
  if (!isStockReset && !isUnchanged) {
    if (req.user!.coins < TUNE_SAVE_PRICE) {
      return res.status(400).json({ detail: `You need ${TUNE_SAVE_PRICE} coins to flash a custom tune.` });
    }
    req.user!.coins -= TUNE_SAVE_PRICE;
    spent = TUNE_SAVE_PRICE;
  }

  if (!req.user!.car_tunes) req.user!.car_tunes = {};
  req.user!.car_tunes[carId] = { gear_ratio: gearRatio, nitro_tune: nitroTune, tire_psi: tirePsi };
  res.json({
    car: carId,
    spent,
    tune: req.user!.car_tunes[carId],
    car_tunes: req.user!.car_tunes,
    user: publicUser(req.user!),
  });
});

apiRouter.post("/garage/buy", requireAuth, (req: AuthedRequest, res) => {
  const part = GARAGE_PARTS.find((p) => p.id === req.body?.part);
  if (!part) return res.status(404).json({ detail: "No such part." });
  const lvl = req.user!.garage[part.id] || 0;
  if (lvl >= GARAGE_MAX) return res.status(400).json({ detail: "That part is already maxed out." });
  const cost = part.base * (lvl + 1);
  if (req.user!.coins < cost) return res.status(400).json({ detail: `You need ${cost} coins for that.` });
  req.user!.coins -= cost;
  req.user!.garage[part.id] = lvl + 1;
  grantXp(req.user!, 30);
  const levels = Object.fromEntries(GARAGE_PARTS.map((p) => [p.id, req.user!.garage[p.id] || 0]));
  res.json({ user: publicUser(req.user!), levels, spent: cost });
});

apiRouter.post("/dragrace/finish", requireAuth, (req: AuthedRequest, res) => {
  const now = Date.now();
  if (req.user!.last_drag_payout_at && now - req.user!.last_drag_payout_at < 3000) {
    return res.json({ coins_awarded: 0, user: publicUser(req.user!) });
  }
  req.user!.last_drag_payout_at = now;

  const won = Boolean(req.body?.won);
  const foul = Boolean(req.body?.foul);
  const diffRaw = String(req.body?.difficulty || "medium").toLowerCase();
  const difficulty = diffRaw === "easy" || diffRaw === "hard" ? diffRaw : "medium";
  const distRaw = String(req.body?.distance || "quarter").toLowerCase();
  const distance = distRaw === "half" ? "half" : "quarter";
  const playerPi = Math.max(300, Math.min(999, Math.floor(Number(req.body?.player_pi) || 360)));

  if (foul) {
    return res.json({ coins_awarded: 0, user: publicUser(req.user!) });
  }

  const baseWin = difficulty === "easy" ? 75 : difficulty === "hard" ? 280 : 150;
  const distMult = distance === "half" ? 1.45 : 1.0;
  const classBonus = Math.round(playerPi * (difficulty === "easy" ? 0.08 : difficulty === "hard" ? 0.25 : 0.14));

  const coinsAwarded = won
    ? Math.round(baseWin * distMult + classBonus)
    : Math.round((difficulty === "hard" ? 45 : difficulty === "medium" ? 30 : 20) * distMult);

  req.user!.coins += coinsAwarded;
  res.json({ coins_awarded: coinsAwarded, user: publicUser(req.user!) });
});

// ---------------------------------------------------------------------------
// Social: Friends & Direct Messages
// ---------------------------------------------------------------------------
function areFriends(a: string, b: string): boolean {
  return db.friendships.some(
    (f) => (f.users[0] === a && f.users[1] === b) || (f.users[0] === b && f.users[1] === a)
  );
}

function addFriendship(a: string, b: string) {
  if (a === b || areFriends(a, b)) return;
  db.friendships.push({
    users: [a, b],
    since: new Date().toISOString(),
  });
}

function socialUserCard(u: UserDoc) {
  return {
    id: u.id,
    username: u.username,
    avatar: u.avatar || "cat",
    level: levelFromXp(u.xp || 0).level,
    xp: u.xp || 0,
    online_wins: u.online_wins || 0,
  };
}

apiRouter.get("/users/profile/:handle", optionalAuth, (req: AuthedRequest, res) => {
  const raw = decodeURIComponent(String(req.params.handle || "")).trim().slice(0, 40);
  if (!raw) return res.status(400).json({ detail: "handle required" });

  const candidate = findUserByUsername(raw) || db.users.get(raw);
  const u = candidate && !candidate.banned ? candidate : undefined;
  const handleLower = (u ? u.username_lower : raw.toLowerCase());

  const bestPerGame = new Map<string, { game: string; score: number; time_seconds?: number; timestamp: string }>();
  for (const s of db.scores) {
    const match = u ? s.user_id === u.id || s.handle.toLowerCase() === handleLower : s.handle.toLowerCase() === handleLower;
    if (!match) continue;
    const prev = bestPerGame.get(s.game);
    if (!prev) {
      bestPerGame.set(s.game, { game: s.game, score: s.score, time_seconds: s.time_seconds, timestamp: s.timestamp });
    } else {
      const winner = sortScoresForGame(prev, s, s.game);
      if (winner > 0) {
        bestPerGame.set(s.game, { game: s.game, score: s.score, time_seconds: s.time_seconds, timestamp: s.timestamp });
      }
    }
  }

  let relationship: "self" | "friend" | "incoming" | "outgoing" | "none" | null = null;
  if (req.user && u) {
    if (req.user.id === u.id) {
      relationship = "self";
    } else if (areFriends(req.user.id, u.id)) {
      relationship = "friend";
    } else {
      const inc = db.friend_requests.find((r) => r.from_id === u.id && r.to_id === req.user!.id && r.status === "pending");
      const out = db.friend_requests.find((r) => r.from_id === req.user!.id && r.to_id === u.id && r.status === "pending");
      relationship = inc ? "incoming" : out ? "outgoing" : "none";
    }
  }

  res.json({
    id: u ? u.id : null,
    username: u ? u.username : raw,
    registered: Boolean(u),
    avatar: u ? u.avatar || "cat" : "gamepad",
    level: u ? levelFromXp(u.xp || 0).level : 1,
    xp: u ? u.xp || 0 : 0,
    online_wins: u ? u.online_wins || 0 : 0,
    online_losses: u ? u.online_losses || 0 : 0,
    online_streak: u ? u.online_streak || 0 : 0,
    is_admin: u ? Boolean(u.is_admin) : false,
    created_at: u ? u.created_at : null,
    relationship,
    best_scores: [...bestPerGame.values()]
      .sort((a, b) => b.score - a.score)
      .slice(0, 6)
      .map(({ game, score, time_seconds }) => ({ game, score, time_seconds })),
  });
});

apiRouter.get("/social/overview", requireAuth, (req: AuthedRequest, res) => {
  const me = req.user!.id;

  const friends = db.friendships
    .filter((f) => f.users[0] === me || f.users[1] === me)
    .map((f) => {
      const fid = f.users[0] === me ? f.users[1] : f.users[0];
      const u = db.users.get(fid);
      if (!u || u.banned) return null;
      const thread = db.direct_messages.filter(
        (m) => (m.from_id === me && m.to_id === fid) || (m.from_id === fid && m.to_id === me)
      );
      const unread_count = thread.filter((m) => m.from_id === fid && m.to_id === me && !m.read).length;
      const last = thread.length ? thread[thread.length - 1] : null;
      return {
        ...socialUserCard(u),
        since: f.since,
        unread_count,
        last_message: last
          ? {
              id: last.id,
              from_id: last.from_id,
              body: last.body,
              created_at: last.created_at,
            }
          : null,
      };
    })
    .filter((x): x is NonNullable<typeof x> => Boolean(x))
    .sort((a, b) => {
      const ta = a.last_message ? Date.parse(a.last_message.created_at) : Date.parse(a.since);
      const tb = b.last_message ? Date.parse(b.last_message.created_at) : Date.parse(b.since);
      return tb - ta;
    });

  const incoming_requests = db.friend_requests
    .filter((r) => r.to_id === me && r.status === "pending")
    .map((r) => {
      const u = db.users.get(r.from_id);
      if (!u || u.banned) return null;
      return {
        id: r.id,
        from: socialUserCard(u),
        created_at: r.created_at,
      };
    })
    .filter((x): x is NonNullable<typeof x> => Boolean(x))
    .sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at));

  const outgoing_requests = db.friend_requests
    .filter((r) => r.from_id === me && r.status === "pending")
    .map((r) => {
      const u = db.users.get(r.to_id);
      if (!u || u.banned) return null;
      return {
        id: r.id,
        to: socialUserCard(u),
        created_at: r.created_at,
      };
    })
    .filter((x): x is NonNullable<typeof x> => Boolean(x))
    .sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at));

  const unread_total = friends.reduce((sum, f) => sum + f.unread_count, 0);

  res.json({ friends, incoming_requests, outgoing_requests, unread_total });
});

apiRouter.get("/social/users", requireAuth, (req: AuthedRequest, res) => {
  const me = req.user!.id;
  const q = String(req.query?.q || "").trim().toLowerCase();

  const matches = [...db.users.values()]
    .filter((u) => u.id !== me && !u.banned && (!q || u.username_lower.includes(q)))
    .sort((a, b) => a.username.localeCompare(b.username))
    .slice(0, 20)
    .map((u) => {
      let relationship: "friend" | "incoming" | "outgoing" | "none" = "none";
      let request_id: string | null = null;
      if (areFriends(me, u.id)) {
        relationship = "friend";
      } else {
        const inc = db.friend_requests.find((r) => r.from_id === u.id && r.to_id === me && r.status === "pending");
        const out = db.friend_requests.find((r) => r.from_id === me && r.to_id === u.id && r.status === "pending");
        if (inc) {
          relationship = "incoming";
          request_id = inc.id;
        } else if (out) {
          relationship = "outgoing";
          request_id = out.id;
        }
      }
      return {
        ...socialUserCard(u),
        relationship,
        request_id,
      };
    });

  res.json({ users: matches });
});

apiRouter.post("/social/requests", requireAuth, (req: AuthedRequest, res) => {
  const me = req.user!.id;
  const userIdRaw = String(req.body?.user_id || "").trim();
  const usernameRaw = String(req.body?.username || "").trim();

  let target: UserDoc | undefined;
  if (userIdRaw) target = db.users.get(userIdRaw);
  else if (usernameRaw) target = findUserByUsername(usernameRaw);

  if (!target || target.banned) {
    return res.status(404).json({ detail: "Player not found." });
  }
  if (target.id === me) {
    return res.status(400).json({ detail: "You can't add yourself as a friend." });
  }
  if (areFriends(me, target.id)) {
    return res.status(400).json({ detail: `You're already friends with ${target.username}.` });
  }

  const existingOut = db.friend_requests.find(
    (r) => r.from_id === me && r.to_id === target!.id && r.status === "pending"
  );
  if (existingOut) {
    return res.status(400).json({ detail: "Friend request already sent." });
  }

  // Auto-accept if they already requested us
  const existingInc = db.friend_requests.find(
    (r) => r.from_id === target!.id && r.to_id === me && r.status === "pending"
  );
  if (existingInc) {
    existingInc.status = "accepted";
    addFriendship(me, target.id);
    return res.json({ status: "accepted", message: `You and ${target.username} are now friends!` });
  }

  const request = {
    id: uuid(),
    from_id: me,
    to_id: target.id,
    status: "pending" as const,
    created_at: new Date().toISOString(),
  };
  db.friend_requests.push(request);
  res.json({ status: "pending", request_id: request.id, message: `Friend request sent to ${target.username}.` });
});

apiRouter.post("/social/requests/:id/respond", requireAuth, (req: AuthedRequest, res) => {
  const me = req.user!.id;
  const reqId = String(req.params.id || "");
  const action = String(req.body?.action || "").toLowerCase();
  if (action !== "accept" && action !== "decline") {
    return res.status(400).json({ detail: "Action must be accept or decline." });
  }

  const doc = db.friend_requests.find((r) => r.id === reqId && r.to_id === me && r.status === "pending");
  if (!doc) return res.status(404).json({ detail: "Friend request not found." });

  doc.status = action === "accept" ? "accepted" : "declined";
  if (action === "accept") {
    addFriendship(doc.from_id, doc.to_id);
  }
  res.json({ status: doc.status });
});

apiRouter.delete("/social/friends/:friendId", requireAuth, (req: AuthedRequest, res) => {
  const me = req.user!.id;
  const fid = String(req.params.friendId || "");
  const idx = db.friendships.findIndex(
    (f) => (f.users[0] === me && f.users[1] === fid) || (f.users[0] === fid && f.users[1] === me)
  );
  if (idx === -1) return res.status(404).json({ detail: "Friendship not found." });
  db.friendships.splice(idx, 1);
  res.json({ ok: true });
});

apiRouter.get("/social/messages/:friendId", requireAuth, (req: AuthedRequest, res) => {
  const me = req.user!.id;
  const fid = String(req.params.friendId || "");
  if (!areFriends(me, fid)) {
    return res.status(403).json({ detail: "Add them as a friend first to message." });
  }

  const messages = db.direct_messages
    .filter((m) => (m.from_id === me && m.to_id === fid) || (m.from_id === fid && m.to_id === me))
    .slice(-150);

  // Mark incoming messages as read
  for (const m of messages) {
    if (m.from_id === fid && m.to_id === me && !m.read) {
      m.read = true;
    }
  }

  res.json({ messages });
});

apiRouter.post("/social/messages/:friendId", requireAuth, (req: AuthedRequest, res) => {
  const me = req.user!.id;
  const fid = String(req.params.friendId || "");
  if (!areFriends(me, fid)) {
    return res.status(403).json({ detail: "You can only message friends." });
  }
  if (!checkPostLimit(clientIp(req))) {
    return res.status(429).json({ detail: "Slow down! Rate limited." });
  }

  const raw = String(req.body?.body || "").trim();
  if (!raw) return res.status(400).json({ detail: "Message can't be empty." });
  if (raw.length > 500) return res.status(400).json({ detail: "Message too long (max 500 chars)." });

  const msg = {
    id: uuid(),
    from_id: me,
    to_id: fid,
    body: cleanText(raw),
    read: false,
    created_at: new Date().toISOString(),
  };
  db.direct_messages.push(msg);
  if (db.direct_messages.length > 5000) {
    db.direct_messages.splice(0, db.direct_messages.length - 5000);
  }
  res.json({ message: msg });
});

// ---------------------------------------------------------------------------
// Admin Abuse — Live Effects, Snowflakes, Popups, Shop Discounts, Free Lucky Blocks
// ---------------------------------------------------------------------------
const ABUSE_EFFECT_TYPES = [
  "snowflakes",
  "confetti_rain",
  "matrix_rain",
  "disco_fever",
  "meteor_shower",
  "glitch_storm",
  "gravity_flip",
  "fireworks",
  "golden_hour",
] as const;

apiRouter.get("/abuse/state", (_req, res) => {
  res.json(buildAbuseSnapshot());
});

apiRouter.post("/admin/abuse/effect", requireAdmin, (req: AuthedRequest, res) => {
  pruneExpiredAbuse();
  const rawType = String(req.body?.type || "snowflakes").trim().toLowerCase();
  if (rawType === "clear") {
    db.admin_abuse.effects = [];
    broadcastAbuseEvent("abuse_effect_cleared", { by: req.user!.username });
    return res.json({ ok: true, state: buildAbuseSnapshot() });
  }

  const chosenType =
    rawType === "random"
      ? ABUSE_EFFECT_TYPES[Math.floor(Math.random() * ABUSE_EFFECT_TYPES.length)]
      : ABUSE_EFFECT_TYPES.includes(rawType as (typeof ABUSE_EFFECT_TYPES)[number])
      ? rawType
      : "snowflakes";

  const durationSec = Math.max(0, Math.min(3600, Number(req.body?.duration_sec) || 45));
  const intensity = Math.max(0.4, Math.min(2.5, Number(req.body?.intensity) || 1.2));

  // Replace existing effect of same type so they don't stack infinitely
  db.admin_abuse.effects = db.admin_abuse.effects.filter((e) => e.type !== chosenType);
  const effect = {
    id: uuid(),
    type: chosenType,
    intensity,
    started_at: new Date().toISOString(),
    expires_at: durationSec > 0 ? new Date(Date.now() + durationSec * 1000).toISOString() : null,
    triggered_by: req.user!.username,
  };
  db.admin_abuse.effects.push(effect);
  broadcastAbuseEvent("abuse_effect", { effect });
  res.json({ ok: true, effect, state: buildAbuseSnapshot() });
});

apiRouter.post("/admin/abuse/popup", requireAdmin, (req: AuthedRequest, res) => {
  pruneExpiredAbuse();
  const title = cleanText(String(req.body?.title || "ADMIN ANNOUNCEMENT").trim()).slice(0, 80) || "ADMIN ANNOUNCEMENT";
  const message = cleanText(String(req.body?.message || "").trim()).slice(0, 360);
  if (!message) return res.status(400).json({ detail: "Popup message cannot be empty." });

  const validStyles = ["chaos", "snow", "party", "alert", "gold"] as const;
  const style = validStyles.includes(req.body?.style) ? req.body.style : "chaos";
  const durationSec = Math.max(0, Math.min(3600, Number(req.body?.duration_sec) || 120));
  const ctaTab = typeof req.body?.cta_tab === "string" ? req.body.cta_tab.trim().slice(0, 24) : "";
  const ctaLabel = typeof req.body?.cta_label === "string" ? req.body.cta_label.trim().slice(0, 32) : "";

  const popup = {
    id: uuid(),
    title,
    message,
    style,
    cta_tab: ctaTab || undefined,
    cta_label: ctaLabel || undefined,
    from_username: req.user!.username,
    created_at: new Date().toISOString(),
    expires_at: durationSec > 0 ? new Date(Date.now() + durationSec * 1000).toISOString() : null,
  };
  db.admin_abuse.popups.unshift(popup);
  if (db.admin_abuse.popups.length > 20) db.admin_abuse.popups.length = 20;
  broadcastAbuseEvent("abuse_popup", { popup });
  res.json({ ok: true, popup, state: buildAbuseSnapshot() });
});

apiRouter.delete("/admin/abuse/popup/:popupId", requireAdmin, (req, res) => {
  if (req.params.popupId === "all") {
    db.admin_abuse.popups = [];
  } else {
    db.admin_abuse.popups = db.admin_abuse.popups.filter((p) => p.id !== req.params.popupId);
  }
  broadcastAbuseEvent("abuse_sync");
  res.json({ ok: true, state: buildAbuseSnapshot() });
});

apiRouter.post("/admin/abuse/discount", requireAdmin, (req: AuthedRequest, res) => {
  pruneExpiredAbuse();
  const mode = String(req.body?.mode || "global");
  const pct = Math.max(0, Math.min(100, Math.round(Number(req.body?.pct) || 0)));
  const durationMin = Math.max(0, Math.min(1440, Number(req.body?.duration_min) || 30));
  const label = cleanText(String(req.body?.label || "ADMIN SALE").trim()).slice(0, 32) || "ADMIN SALE";
  const expiresAt = durationMin > 0 ? new Date(Date.now() + durationMin * 60_000).toISOString() : null;

  if (mode === "clear") {
    db.admin_abuse.global_discount_pct = 0;
    db.admin_abuse.global_discount_label = "";
    db.admin_abuse.global_discount_expires_at = null;
    db.admin_abuse.item_discounts = {};
    broadcastAbuseEvent("abuse_discount", { cleared: true });
    return res.json({ ok: true, state: buildAbuseSnapshot() });
  }

  if (mode === "global") {
    db.admin_abuse.global_discount_pct = pct;
    db.admin_abuse.global_discount_label = label;
    db.admin_abuse.global_discount_expires_at = expiresAt;
    broadcastAbuseEvent("abuse_discount", { mode: "global", pct, label });
    return res.json({ ok: true, state: buildAbuseSnapshot() });
  }

  if (mode === "random_items") {
    const count = Math.max(1, Math.min(15, Number(req.body?.count) || 5));
    const eligible = BASE_SHOP_ITEMS.filter((i) => !i.secret && (i.price ?? 0) > 0);
    const shuffled = [...eligible].sort(() => Math.random() - 0.5).slice(0, count);
    for (const item of shuffled) {
      db.admin_abuse.item_discounts[item.id] = { pct, label, expires_at: expiresAt };
    }
    broadcastAbuseEvent("abuse_discount", {
      mode: "random_items",
      pct,
      items: shuffled.map((i) => i.name),
    });
    return res.json({
      ok: true,
      discounted_items: shuffled.map((i) => ({ id: i.id, name: i.name })),
      state: buildAbuseSnapshot(),
    });
  }

  // Specific item
  const itemId = String(req.body?.item_id || "");
  if (!ALL_ITEMS_BY_ID[itemId]) {
    return res.status(404).json({ detail: "Shop item not found." });
  }
  if (pct <= 0) {
    delete db.admin_abuse.item_discounts[itemId];
  } else {
    db.admin_abuse.item_discounts[itemId] = { pct, label, expires_at: expiresAt };
  }
  broadcastAbuseEvent("abuse_discount", { mode: "item", item_id: itemId, pct, label });
  res.json({ ok: true, state: buildAbuseSnapshot() });
});

apiRouter.post("/admin/abuse/lucky-blocks", requireAdmin, (req: AuthedRequest, res) => {
  const reqCrateId = String(req.body?.crate_id || "lucky_block");
  const count = Math.max(1, Math.min(25, Math.floor(Number(req.body?.count) || 1)));
  const targetUserId = typeof req.body?.user_id === "string" ? req.body.user_id.trim() : "";
  const announce = req.body?.announce !== false;

  const chosenCrate =
    reqCrateId === "random"
      ? CRATES[Math.floor(Math.random() * CRATES.length)]
      : CRATES.find((c) => c.id === reqCrateId);

  if (!chosenCrate) return res.status(404).json({ detail: "No such lucky block / crate." });

  let usersUpdated = 0;
  for (const u of db.users.values()) {
    if (targetUserId && u.id !== targetUserId) continue;
    if (!u.free_crates) u.free_crates = {};
    u.free_crates[chosenCrate.id] = (u.free_crates[chosenCrate.id] || 0) + count;
    usersUpdated += 1;
  }

  if (announce) {
    const popup = {
      id: uuid(),
      title: `FREE ${chosenCrate.name.toUpperCase()}!`,
      message: `${req.user!.username} just dropped ${count} FREE ${chosenCrate.name}${count > 1 ? "s" : ""} for ${
        targetUserId ? "a lucky player" : "EVERYONE"
      }! Go crack them open now!`,
      style: "gold" as const,
      cta_tab: "crates",
      cta_label: "OPEN LUCKY BLOCKS",
      from_username: req.user!.username,
      created_at: new Date().toISOString(),
      expires_at: new Date(Date.now() + 90_000).toISOString(),
    };
    db.admin_abuse.popups.unshift(popup);
    if (db.admin_abuse.popups.length > 20) db.admin_abuse.popups.length = 20;
  }

  broadcastAbuseEvent("abuse_lucky_blocks", {
    crate_id: chosenCrate.id,
    crate_name: chosenCrate.name,
    count,
    target_user_id: targetUserId || null,
  });

  res.json({
    ok: true,
    crate_id: chosenCrate.id,
    crate_name: chosenCrate.name,
    count,
    users_updated: usersUpdated,
    state: buildAbuseSnapshot(),
  });
});

apiRouter.post("/admin/abuse/chaos", requireAdmin, (req: AuthedRequest, res) => {
  pruneExpiredAbuse();
  const now = Date.now();

  // 1. Spawn Snowflakes + Confetti
  const spawnEffect = (type: string, durationSec: number) => {
    db.admin_abuse.effects = db.admin_abuse.effects.filter((e) => e.type !== type);
    db.admin_abuse.effects.push({
      id: uuid(),
      type,
      intensity: 1.5,
      started_at: new Date(now).toISOString(),
      expires_at: new Date(now + durationSec * 1000).toISOString(),
      triggered_by: req.user!.username,
    });
  };
  spawnEffect("snowflakes", 60);
  spawnEffect("confetti_rain", 35);

  // 2. 50% Shop Flash Sale for 15 mins
  db.admin_abuse.global_discount_pct = 50;
  db.admin_abuse.global_discount_label = "ADMIN CHAOS -50%";
  db.admin_abuse.global_discount_expires_at = new Date(now + 15 * 60_000).toISOString();

  // 3. Give everyone 2 free Lucky Blocks
  for (const u of db.users.values()) {
    if (!u.free_crates) u.free_crates = {};
    u.free_crates.lucky_block = (u.free_crates.lucky_block || 0) + 2;
  }

  // 4. Broadcast chaos popup
  const popup = {
    id: uuid(),
    title: "ADMIN ABUSE HOUR!!",
    message: `${req.user!.username} unleashed SNOWFLAKES, CONFETTI, 50% OFF THE ENTIRE SHOP, and +2 FREE LUCKY BLOCKS for everyone!`,
    style: "chaos" as const,
    cta_tab: "crates",
    cta_label: "CLAIM LUCKY BLOCKS",
    from_username: req.user!.username,
    created_at: new Date(now).toISOString(),
    expires_at: new Date(now + 90_000).toISOString(),
  };
  db.admin_abuse.popups.unshift(popup);
  if (db.admin_abuse.popups.length > 20) db.admin_abuse.popups.length = 20;

  broadcastAbuseEvent("abuse_chaos", { by: req.user!.username });
  res.json({ ok: true, state: buildAbuseSnapshot() });
});


