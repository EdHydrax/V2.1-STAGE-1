import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  Check,
  MessageSquare,
  Search,
  Send,
  UserMinus,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import { toast } from "@/components/ui/sonner";
import { useAuth } from "@/context/AuthContext";
import { AvatarIcon } from "@/lib/avatars";
import LevelBadge from "@/components/LevelBadge";
import PlayerProfileModal, { PlayerProfileTarget } from "@/components/PlayerProfileModal";
import {
  getDirectMessages,
  getSocialOverview,
  removeFriend,
  respondFriendRequest,
  searchSocialUsers,
  sendDirectMessage,
  sendFriendRequest,
} from "@/lib/api";
import {
  formatLobbyInviteSummary,
  parseLobbyInvite,
  triggerLobbyJoin,
} from "@/lib/lobbyInvites";

interface SocialUserCard {
  id: string;
  username: string;
  avatar: string;
  level: number;
  xp?: number;
  online_wins: number;
}

interface FriendEntry extends SocialUserCard {
  since: string;
  unread_count: number;
  last_message: {
    id: string;
    from_id: string;
    body: string;
    created_at: string;
  } | null;
}

interface FriendRequestEntry {
  id: string;
  from?: SocialUserCard;
  to?: SocialUserCard;
  created_at: string;
}

interface SearchUserEntry extends SocialUserCard {
  relationship: "friend" | "incoming" | "outgoing" | "none";
  request_id: string | null;
}

interface DirectMessage {
  id: string;
  from_id: string;
  to_id: string;
  body: string;
  read: boolean;
  created_at: string;
}

function formatTime(iso: string) {
  try {
    const d = new Date(iso);
    return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  } catch {
    return "";
  }
}

export default function Social({
  onLogin,
  sfx,
}: {
  onLogin: () => void;
  sfx: { click: () => void; good: () => void };
}) {
  const { user } = useAuth();
  const [panel, setPanel] = useState<"friends" | "requests" | "find">("friends");
  const [friends, setFriends] = useState<FriendEntry[]>([]);
  const [incoming, setIncoming] = useState<FriendRequestEntry[]>([]);
  const [outgoing, setOutgoing] = useState<FriendRequestEntry[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [messages, setMessages] = useState<DirectMessage[]>([]);
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);

  const [query, setQuery] = useState("");
  const [searchResults, setSearchResults] = useState<SearchUserEntry[]>([]);
  const [searching, setSearching] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [profileTarget, setProfileTarget] = useState<PlayerProfileTarget | null>(null);

  const openProfile = (u: { username: string; avatar?: string; level?: number; xp?: number }) => {
    sfx.click();
    setProfileTarget({ username: u.username, avatar: u.avatar, level: u.level, xp: u.xp });
  };

  const endRef = useRef<HTMLDivElement | null>(null);

  const loadOverview = useCallback(async () => {
    if (!user) return;
    try {
      const data = await getSocialOverview();
      setFriends(data.friends || []);
      setIncoming(data.incoming_requests || []);
      setOutgoing(data.outgoing_requests || []);
      if (data.friends?.length && !selectedId) {
        setSelectedId((prev) => prev || data.friends[0].id);
      }
    } catch {
      // silent polling error
    }
  }, [user, selectedId]);

  const loadMessages = useCallback(
    async (friendId: string) => {
      if (!user) return;
      try {
        const data = await getDirectMessages(friendId);
        setMessages(data.messages || []);
      } catch {
        setMessages([]);
      }
    },
    [user]
  );

  const runSearch = useCallback(
    async (q: string) => {
      if (!user) return;
      setSearching(true);
      try {
        const data = await searchSocialUsers(q);
        setSearchResults(data.users || []);
      } catch {
        setSearchResults([]);
      }
      setSearching(false);
    },
    [user]
  );

  useEffect(() => {
    if (!user) return;
    loadOverview();
    const id = setInterval(loadOverview, 5000);
    return () => clearInterval(id);
  }, [user, loadOverview]);

  useEffect(() => {
    if (!user || !selectedId) {
      setMessages([]);
      return;
    }
    loadMessages(selectedId);
    const id = setInterval(() => loadMessages(selectedId), 3500);
    return () => clearInterval(id);
  }, [user, selectedId, loadMessages]);

  useEffect(() => {
    if (panel === "find" && user) {
      const t = setTimeout(() => runSearch(query), 180);
      return () => clearTimeout(t);
    }
  }, [panel, query, user, runSearch]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length, selectedId]);

  const selectedFriend = friends.find((f) => f.id === selectedId) || null;

  const handleSend = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!selectedId || !draft.trim() || sending) return;
    setSending(true);
    try {
      const data = await sendDirectMessage(selectedId, draft.trim());
      setDraft("");
      if (data?.message) {
        setMessages((prev) => [...prev, data.message]);
      } else {
        await loadMessages(selectedId);
      }
      sfx.good();
      loadOverview();
    } catch (err: any) {
      toast.error(err?.message || "Could not send message.");
    }
    setSending(false);
  };

  const handleAddFriend = async (u: SearchUserEntry) => {
    setBusyId(u.id);
    sfx.click();
    try {
      const res = await sendFriendRequest({ user_id: u.id });
      toast.success(res.message || "Request sent.");
      await Promise.all([loadOverview(), runSearch(query)]);
    } catch (err: any) {
      toast.error(err?.message || "Could not send request.");
    }
    setBusyId(null);
  };

  const handleRespond = async (requestId: string, action: "accept" | "decline") => {
    setBusyId(requestId);
    sfx.click();
    try {
      await respondFriendRequest(requestId, action);
      toast.success(action === "accept" ? "Friend added!" : "Request declined.");
      await loadOverview();
      if (panel === "find") await runSearch(query);
    } catch (err: any) {
      toast.error(err?.message || "Action failed.");
    }
    setBusyId(null);
  };

  const handleUnfriend = async (friend: FriendEntry) => {
    setBusyId(friend.id);
    sfx.click();
    try {
      await removeFriend(friend.id);
      toast.success(`Removed ${friend.username} from friends.`);
      if (selectedId === friend.id) {
        setSelectedId(null);
        setMessages([]);
      }
      await loadOverview();
    } catch (err: any) {
      toast.error(err?.message || "Could not remove friend.");
    }
    setBusyId(null);
  };

  if (!user) {
    return (
      <section className="eb-section" data-testid="section-social">
        <h2 className="eb-h2">
          <Users size={22} /> SOCIAL
        </h2>
        <p className="eb-section-sub">add friends and send direct messages right inside the arcade.</p>
        <div
          className="rounded-lg border p-8 text-center"
          style={{ borderColor: "var(--eb-line)", background: "var(--eb-surface)" }}
        >
          <MessageSquare size={36} className="mx-auto mb-3 opacity-70" />
          <div className="mb-2 text-lg font-bold">sign in to use friends & messaging</div>
          <p className="mb-4 text-sm opacity-75">
            create a free account or log in to add players, accept requests, and chat.
          </p>
          <button className="eb-btn" onClick={onLogin} data-testid="social-login">
            SIGN IN / REGISTER
          </button>
        </div>
      </section>
    );
  }

  return (
    <section className="eb-section" data-testid="section-social">
      <h2 className="eb-h2">
        <Users size={22} /> SOCIAL
      </h2>
      <p className="eb-section-sub">add friends, manage requests, and chat with players.</p>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-[300px_1fr]">
        {/* Left Sidebar */}
        <div
          className="flex flex-col rounded-lg border overflow-hidden"
          style={{
            borderColor: "var(--eb-line)",
            background: "var(--eb-surface)",
            minHeight: "460px",
          }}
        >
          <div
            className="grid grid-cols-3 border-b text-xs font-bold tracking-wide"
            style={{ borderColor: "var(--eb-line)" }}
          >
            <button
              className="py-2.5 transition-colors cursor-pointer"
              style={{
                background: panel === "friends" ? "var(--eb-accent)" : "transparent",
                color: panel === "friends" ? "#0a0c10" : "var(--eb-fg)",
              }}
              onClick={() => {
                setPanel("friends");
                sfx.click();
              }}
              data-testid="social-tab-friends"
            >
              FRIENDS ({friends.length})
            </button>
            <button
              className="py-2.5 transition-colors cursor-pointer border-x"
              style={{
                borderColor: "var(--eb-line)",
                background: panel === "requests" ? "var(--eb-accent)" : "transparent",
                color: panel === "requests" ? "#0a0c10" : "var(--eb-fg)",
              }}
              onClick={() => {
                setPanel("requests");
                sfx.click();
              }}
              data-testid="social-tab-requests"
            >
              REQ{incoming.length > 0 ? ` (${incoming.length})` : ""}
            </button>
            <button
              className="py-2.5 transition-colors cursor-pointer"
              style={{
                background: panel === "find" ? "var(--eb-accent)" : "transparent",
                color: panel === "find" ? "#0a0c10" : "var(--eb-fg)",
              }}
              onClick={() => {
                setPanel("find");
                sfx.click();
              }}
              data-testid="social-tab-find"
            >
              FIND
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-2 space-y-1.5">
            {panel === "friends" && (
              <>
                {friends.length === 0 ? (
                  <div className="p-4 text-center text-xs opacity-70">
                    no friends yet. open <b>FIND</b> to add players!
                  </div>
                ) : (
                  friends.map((f) => {
                    const active = f.id === selectedId;
                    return (
                      <div
                        key={f.id}
                        role="button"
                        tabIndex={0}
                        onClick={() => {
                          setSelectedId(f.id);
                          sfx.click();
                        }}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" || e.key === " ") {
                            e.preventDefault();
                            setSelectedId(f.id);
                            sfx.click();
                          }
                        }}
                        className="w-full flex items-center gap-2.5 rounded border p-2.5 text-left transition-colors cursor-pointer"
                        style={{
                          borderColor: active ? "var(--eb-accent)" : "var(--eb-line)",
                          background: active ? "rgba(255,255,255,0.06)" : "transparent",
                        }}
                        data-testid={`friend-item-${f.username}`}
                      >
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            openProfile(f);
                          }}
                          className="flex h-9 w-9 shrink-0 items-center justify-center rounded border cursor-pointer hover:border-[var(--eb-cyan)] transition-colors"
                          style={{ borderColor: "var(--eb-line)", background: "var(--eb-surface-2)" }}
                          title={`View ${f.username}'s profile`}
                          data-testid={`social-friend-profile-${f.username}`}
                        >
                          <AvatarIcon name={f.avatar} size={18} />
                        </button>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-1">
                            <span className="flex items-center gap-1.5 min-w-0">
                              <span className="truncate text-sm font-bold">{f.username}</span>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  openProfile(f);
                                }}
                                className="bg-transparent border-0 p-0 cursor-pointer shrink-0"
                                title={`View ${f.username}'s profile`}
                              >
                                <LevelBadge level={f.level} xp={f.xp} size="sm" />
                              </button>
                            </span>
                            {f.unread_count > 0 && (
                              <span
                                className="rounded px-1.5 py-0.5 text-[10px] font-bold"
                                style={{ background: "var(--eb-accent)", color: "#0a0c10" }}
                              >
                                {f.unread_count}
                              </span>
                            )}
                          </div>
                          <div className="truncate text-xs opacity-65">
                            {f.last_message
                              ? (() => {
                                  const inv = parseLobbyInvite(f.last_message.body);
                                  return inv ? formatLobbyInviteSummary(inv) : f.last_message.body;
                                })()
                              : `lvl ${f.level} · say hi`}
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
              </>
            )}

            {panel === "requests" && (
              <div className="space-y-3 p-1">
                <div>
                  <div className="mb-1.5 text-[11px] font-bold uppercase opacity-65">
                    Incoming ({incoming.length})
                  </div>
                  {incoming.length === 0 ? (
                    <div className="text-xs opacity-60">no incoming requests.</div>
                  ) : (
                    <div className="space-y-1.5">
                      {incoming.map((r) => (
                        <div
                          key={r.id}
                          className="flex items-center gap-2 rounded border p-2"
                          style={{ borderColor: "var(--eb-line)" }}
                        >
                          <button
                            type="button"
                            onClick={() => r.from && openProfile(r.from)}
                            className="flex items-center gap-2 min-w-0 flex-1 text-left bg-transparent border-0 p-0 cursor-pointer hover:text-[var(--eb-cyan)] transition-colors"
                            title={r.from ? `View ${r.from.username}'s profile` : undefined}
                          >
                            <AvatarIcon name={r.from?.avatar} size={18} />
                            <div className="min-w-0 flex-1">
                              <div className="truncate text-sm font-bold">{r.from?.username}</div>
                              <div className="text-[11px] opacity-65">lvl {r.from?.level}</div>
                            </div>
                          </button>
                          <button
                            className="rounded p-1.5 cursor-pointer"
                            style={{ background: "var(--eb-accent)", color: "#0a0c10" }}
                            onClick={() => handleRespond(r.id, "accept")}
                            disabled={busyId === r.id}
                            title="Accept"
                          >
                            <Check size={14} />
                          </button>
                          <button
                            className="rounded border p-1.5 cursor-pointer opacity-80 hover:opacity-100"
                            style={{ borderColor: "var(--eb-line)" }}
                            onClick={() => handleRespond(r.id, "decline")}
                            disabled={busyId === r.id}
                            title="Decline"
                          >
                            <X size={14} />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div>
                  <div className="mb-1.5 text-[11px] font-bold uppercase opacity-65">
                    Sent ({outgoing.length})
                  </div>
                  {outgoing.length === 0 ? (
                    <div className="text-xs opacity-60">no pending sent requests.</div>
                  ) : (
                    <div className="space-y-1.5">
                      {outgoing.map((r) => (
                        <button
                          key={r.id}
                          type="button"
                          onClick={() => r.to && openProfile(r.to)}
                          className="w-full flex items-center gap-2 rounded border p-2 opacity-85 hover:opacity-100 text-left bg-transparent cursor-pointer"
                          style={{ borderColor: "var(--eb-line)" }}
                          title={r.to ? `View ${r.to.username}'s profile` : undefined}
                        >
                          <AvatarIcon name={r.to?.avatar} size={18} />
                          <div className="min-w-0 flex-1">
                            <div className="truncate text-sm font-bold">{r.to?.username}</div>
                            <div className="text-[11px] opacity-65">lvl {r.to?.level} · pending...</div>
                          </div>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}

            {panel === "find" && (
              <div className="space-y-2 p-1">
                <div className="relative">
                  <Search
                    size={14}
                    className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 opacity-60"
                  />
                  <input
                    className="eb-field w-full pl-8 text-sm"
                    placeholder="search username..."
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    data-testid="social-search"
                  />
                </div>
                {searching && <div className="p-2 text-xs opacity-60">searching...</div>}
                {!searching && searchResults.length === 0 && (
                  <div className="p-2 text-xs opacity-60">no matching players found.</div>
                )}
                <div className="space-y-1.5">
                  {searchResults.map((u) => (
                    <div
                      key={u.id}
                      className="flex items-center gap-2 rounded border p-2"
                      style={{ borderColor: "var(--eb-line)" }}
                    >
                      <button
                        type="button"
                        onClick={() => openProfile(u)}
                        className="flex items-center gap-2 min-w-0 flex-1 text-left bg-transparent border-0 p-0 cursor-pointer hover:text-[var(--eb-cyan)] transition-colors"
                        title={`View ${u.username}'s profile`}
                        data-testid={`social-find-profile-${u.username}`}
                      >
                        <AvatarIcon name={u.avatar} size={18} />
                        <div className="min-w-0 flex-1">
                          <div className="truncate text-sm font-bold flex items-center gap-1.5">
                            <span className="truncate">{u.username}</span>
                            <LevelBadge level={u.level} xp={u.xp} size="sm" />
                          </div>
                          <div className="text-[11px] opacity-65">{u.online_wins} wins</div>
                        </div>
                      </button>
                      {u.relationship === "none" && (
                        <button
                          className="eb-btn !py-1 !px-2 text-xs"
                          onClick={() => handleAddFriend(u)}
                          disabled={busyId === u.id}
                          data-testid={`add-friend-${u.username}`}
                        >
                          <UserPlus size={12} /> ADD
                        </button>
                      )}
                      {u.relationship === "outgoing" && (
                        <span className="text-[11px] font-bold opacity-65">SENT</span>
                      )}
                      {u.relationship === "incoming" && u.request_id && (
                        <button
                          className="eb-btn !py-1 !px-2 text-xs"
                          onClick={() => handleRespond(u.request_id!, "accept")}
                          disabled={busyId === u.request_id}
                        >
                          <Check size={12} /> ACCEPT
                        </button>
                      )}
                      {u.relationship === "friend" && (
                        <span className="text-[11px] font-bold opacity-70">FRIEND</span>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right Chat Pane */}
        <div
          className="flex flex-col rounded-lg border overflow-hidden"
          style={{
            borderColor: "var(--eb-line)",
            background: "var(--eb-surface)",
            height: "460px",
          }}
        >
          {!selectedFriend ? (
            <div className="flex flex-1 flex-col items-center justify-center p-6 text-center opacity-70">
              <MessageSquare size={34} className="mb-2" />
              <div className="text-sm font-bold">select a friend to start chatting</div>
              <div className="mt-1 text-xs">
                or switch to the <b>FIND</b> tab to send a friend request.
              </div>
            </div>
          ) : (
            <>
              <div
                className="flex items-center justify-between border-b px-4 py-2.5"
                style={{ borderColor: "var(--eb-line)" }}
              >
                <button
                  type="button"
                  onClick={() => openProfile(selectedFriend)}
                  className="flex items-center gap-2.5 text-left bg-transparent border-0 p-0 cursor-pointer hover:opacity-85 transition-opacity"
                  title={`View ${selectedFriend.username}'s profile`}
                  data-testid="social-chat-header-profile"
                >
                  <div
                    className="flex h-8 w-8 items-center justify-center rounded border"
                    style={{ borderColor: "var(--eb-line)", background: "var(--eb-surface-2)" }}
                  >
                    <AvatarIcon name={selectedFriend.avatar} size={16} />
                  </div>
                  <div>
                    <div className="text-sm font-bold flex items-center gap-1.5">
                      <span>{selectedFriend.username}</span>
                      <LevelBadge level={selectedFriend.level} xp={selectedFriend.xp} size="sm" />
                    </div>
                    <div className="text-[11px] opacity-65">
                      level {selectedFriend.level} · click to view profile
                    </div>
                  </div>
                </button>
                <button
                  className="flex items-center gap-1 rounded border px-2 py-1 text-xs opacity-75 hover:opacity-100 cursor-pointer"
                  style={{ borderColor: "var(--eb-line)" }}
                  onClick={() => handleUnfriend(selectedFriend)}
                  disabled={busyId === selectedFriend.id}
                  title="Remove friend"
                >
                  <UserMinus size={12} /> Remove
                </button>
              </div>

              <div className="flex-1 overflow-y-auto p-4 space-y-2.5" data-testid="social-messages">
                {messages.length === 0 ? (
                  <div className="flex h-full items-center justify-center text-xs opacity-60">
                    no messages yet — say hey to {selectedFriend.username}!
                  </div>
                ) : (
                  messages.map((m) => {
                    const mine = m.from_id === user.id;
                    const inv = parseLobbyInvite(m.body);
                    return (
                      <div
                        key={m.id}
                        className={`flex flex-col ${mine ? "items-end" : "items-start"}`}
                      >
                        {inv ? (
                          <div
                            className="max-w-[82%] rounded border-2 p-2.5 space-y-1.5 font-mono"
                            style={{
                              borderColor: "var(--eb-lime)",
                              background: "rgba(182, 255, 0, 0.08)",
                            }}
                          >
                            <div className="text-[11px] font-bold text-[var(--eb-lime)]">
                              LOBBY INVITE · {inv.gameLabel}
                            </div>
                            <div className="text-xs text-slate-200 flex items-center gap-2">
                              <span>CODE: <b>{inv.code}</b></span>
                              <span className="opacity-70">· {(inv.visibility || "private").toUpperCase()}</span>
                              {inv.modeLabel && <span className="opacity-70">· {inv.modeLabel}</span>}
                            </div>
                            <button
                              type="button"
                              onClick={() => triggerLobbyJoin(inv.game, inv.code)}
                              className="eb-btn eb-btn-sm !py-1 !px-2.5 text-[11px]"
                            >
                              JOIN LOBBY
                            </button>
                          </div>
                        ) : (
                          <div
                            className="max-w-[78%] rounded border px-3 py-2 text-sm break-words"
                            style={{
                              borderColor: mine ? "var(--eb-accent)" : "var(--eb-line)",
                              background: mine ? "rgba(255,255,255,0.08)" : "var(--eb-surface-2)",
                            }}
                          >
                            {m.body}
                          </div>
                        )}
                        <span className="mt-0.5 text-[10px] opacity-50">
                          {formatTime(m.created_at)}
                        </span>
                      </div>
                    );
                  })
                )}
                <div ref={endRef} />
              </div>

              <form
                onSubmit={handleSend}
                className="flex items-center gap-2 border-t p-3"
                style={{ borderColor: "var(--eb-line)" }}
              >
                <input
                  className="eb-field flex-1 text-sm"
                  placeholder={`message ${selectedFriend.username}...`}
                  value={draft}
                  maxLength={500}
                  onChange={(e) => setDraft(e.target.value)}
                  data-testid="social-message-input"
                />
                <button
                  type="submit"
                  className="eb-btn shrink-0"
                  disabled={sending || !draft.trim()}
                  data-testid="social-message-send"
                >
                  <Send size={14} /> SEND
                </button>
              </form>
            </>
          )}
        </div>
      </div>
      <PlayerProfileModal target={profileTarget} onClose={() => setProfileTarget(null)} />
    </section>
  );
}
