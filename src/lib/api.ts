const RAW_ENV_API_URL = (import.meta.env.VITE_API_URL || "").trim().replace(/\/+$/, "");

function resolveApiOrigin(): string {
  if (RAW_ENV_API_URL) return RAW_ENV_API_URL;
  return "";
}

export const API_ORIGIN = resolveApiOrigin();

export function apiUrl(path: string): string {
  const normalized = path.startsWith("/") ? path : `/${path}`;
  return `${API_ORIGIN}${normalized}`;
}

export function wsUrl(path: string): string {
  const normalized = path.startsWith("/") ? path : `/${path}`;
  if (API_ORIGIN) {
    const wsOrigin = API_ORIGIN.replace(/^http:/i, "ws:").replace(/^https:/i, "wss:");
    return `${wsOrigin}${normalized}`;
  }
  const proto = window.location.protocol === "https:" ? "wss:" : "ws:";
  return `${proto}//${window.location.host}${normalized}`;
}

const API = apiUrl("/api");

export const getToken = () => localStorage.getItem("eb_token");
export const setToken = (t: string) => localStorage.setItem("eb_token", t);
export const clearToken = () => localStorage.removeItem("eb_token");

function detailToString(detail: unknown): string {
  if (detail == null) return "";
  if (typeof detail === "string") return detail;
  if (Array.isArray(detail)) {
    return detail.map((e: { msg?: string }) => e?.msg || JSON.stringify(e)).join(" ");
  }
  if (typeof (detail as { msg?: string }).msg === "string") {
    return (detail as { msg: string }).msg;
  }
  return String(detail);
}

export async function api(
  path: string,
  { method = "GET", body, auth = true }: { method?: string; body?: unknown; auth?: boolean } = {}
) {
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  const t = getToken();
  if (auth && t) headers.Authorization = `Bearer ${t}`;
  const res = await fetch(`${API}${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => null);
  if (!res.ok) throw new Error(detailToString(data?.detail) || "something went wrong");
  return data;
}

export const postScore = (game: string, score: number, handle?: string, time_seconds?: number) =>
  api("/scores", { method: "POST", body: { game, handle: handle || "anon", score, time_seconds } });

export const getScores = (game: string) => api(`/scores/${game}`, { auth: false });
export const getLeaderboard = (game: string, period = "all", limit = 10) =>
  api(`/leaderboard/${game}?period=${period}&limit=${limit}`, { auth: false });
export const getPB = (game: string) => api(`/pb/${game}`);

export const getLottery = () => api("/lottery");
export const buyLotteryTickets = (count = 1) => api("/lottery/buy", { method: "POST", body: { count } });

export const getChallenges = () => api("/challenges");
export const claimChallenge = (challenge_id: string) => api("/challenges/claim", { method: "POST", body: { challenge_id } });

export const getAvatars = () => api("/avatars", { auth: false });
export const unlockAvatar = (avatar_id: string) => api("/avatars/unlock", { method: "POST", body: { avatar_id } });

export const getCrates = () => api("/crates", { auth: false });
export const openCrate = (crate_id: string) => api("/crates/open", { method: "POST", body: { crate_id } });
export const openCrateMulti = (crate_id: string) => api("/crates/open-multi", { method: "POST", body: { crate_id } });
export const getDrops = () => api("/crates/drops", { auth: false });
export const getCollection = () => api("/collection");

export const getTrades = () => api("/trades");
export const getPublicMarket = () => api("/trades/market", { auth: false });
export const createTrade = (body: unknown) => api("/trades", { method: "POST", body });
export const acceptTrade = (id: string) => api(`/trades/${id}/accept`, { method: "POST" });
export const cancelTrade = (id: string) => api(`/trades/${id}/cancel`, { method: "POST" });

export const getSuperwall = () => api("/superwall", { auth: false });
export const getVersusStats = () => api("/versus/stats");
export const getBounties = () => api("/versus/bounties", { auth: false });
export const getVersusMatches = () => api("/versus/matches", { auth: false });

export const getCanvas = () => api("/canvas", { auth: false });
export const paintPixel = (x: number, y: number, colour: number) =>
  api("/canvas/pixel", { method: "POST", body: { x, y, colour } });

export const getMarquee = () => api("/marquee", { auth: false });
export const startFocus = (minutes: number, label: string) =>
  api("/focus/start", { method: "POST", body: { minutes, label } });
export const completeFocus = (id: string) =>
  api("/focus/complete", { method: "POST", body: { id } });

export const getFeatured = () => api("/shop/featured", { auth: false });
export const getStyleSets = () => api("/collections/styles");
export const claimStyleSet = (style: string) =>
  api("/collections/claim", { method: "POST", body: { style } });
export const toggleWishlist = (item_id: string) =>
  api("/wishlist/toggle", { method: "POST", body: { item_id } });

export const getLevels = () => api("/levels");
export const claimLevelRewards = () => api("/levels/claim", { method: "POST" });

export const getMyGifts = () => api("/gifts");
export const claimGift = (giftId: string) => api(`/gifts/${giftId}/claim`, { method: "POST" });

export const getSocialOverview = () => api("/social/overview");
export const searchSocialUsers = (q = "") => api(`/social/users?q=${encodeURIComponent(q)}`);
export const sendFriendRequest = (payload: { user_id?: string; username?: string }) =>
  api("/social/requests", { method: "POST", body: payload });
export const respondFriendRequest = (id: string, action: "accept" | "decline") =>
  api(`/social/requests/${id}/respond`, { method: "POST", body: { action } });
export const removeFriend = (friendId: string) =>
  api(`/social/friends/${friendId}`, { method: "DELETE" });
export const getDirectMessages = (friendId: string) => api(`/social/messages/${friendId}`);
export const sendDirectMessage = (friendId: string, body: string) =>
  api(`/social/messages/${friendId}`, { method: "POST", body: { body } });
export const getUserProfile = (handle: string) =>
  api(`/users/profile/${encodeURIComponent(handle)}`);

