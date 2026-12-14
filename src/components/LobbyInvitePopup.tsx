import React, { useEffect, useState } from "react";
import { Gamepad2, Globe, Lock, Play, X } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { getDirectMessages, getSocialOverview } from "@/lib/api";
import {
  isInviteSeen,
  markInviteSeen,
  parseLobbyInvite,
  triggerLobbyJoin,
  type LobbyInvitePayload,
} from "@/lib/lobbyInvites";

interface ActiveInvite extends LobbyInvitePayload {
  friendId: string;
}

const MAX_AGE_MS = 15 * 60 * 1000;

export default function LobbyInvitePopup({
  onNavigateVersus,
}: {
  onNavigateVersus: () => void;
}) {
  const { user } = useAuth();
  const [invites, setInvites] = useState<ActiveInvite[]>([]);

  useEffect(() => {
    if (!user) {
      setInvites([]);
      return;
    }

    let cancelled = false;

    const pollInvites = async () => {
      try {
        const overview = await getSocialOverview();
        const friends: any[] = Array.isArray(overview?.friends) ? overview.friends : [];
        if (!friends.length || cancelled) return;

        const now = Date.now();
        const found: ActiveInvite[] = [];
        const checkedFriends = friends.filter(
          (f) =>
            f.unread_count > 0 ||
            (f.last_message &&
              f.last_message.from_id !== user.id &&
              parseLobbyInvite(f.last_message.body))
        );

        await Promise.all(
          checkedFriends.slice(0, 6).map(async (f) => {
            try {
              // Fast path from overview last_message
              if (f.last_message && f.last_message.from_id !== user.id) {
                const inv = parseLobbyInvite(f.last_message.body);
                if (
                  inv &&
                  !isInviteSeen(inv.id) &&
                  now - (inv.createdAt || 0) < MAX_AGE_MS
                ) {
                  found.push({ ...inv, friendId: f.id });
                  return;
                }
              }

              // Check unread message history if last_message wasn't the invite
              if (f.unread_count > 0) {
                const dm = await getDirectMessages(f.id);
                const msgs: any[] = Array.isArray(dm?.messages) ? dm.messages : [];
                for (let i = msgs.length - 1; i >= Math.max(0, msgs.length - 8); i--) {
                  const m = msgs[i];
                  if (!m || m.from_id === user.id) continue;
                  const inv = parseLobbyInvite(m.body);
                  if (
                    inv &&
                    !isInviteSeen(inv.id) &&
                    now - (inv.createdAt || 0) < MAX_AGE_MS
                  ) {
                    found.push({ ...inv, friendId: f.id });
                    break;
                  }
                }
              }
            } catch {
              // ignore per-friend fetch error
            }
          })
        );

        if (!cancelled) {
          found.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
          const unique: ActiveInvite[] = [];
          const seenIds = new Set<string>();
          for (const item of found) {
            if (!seenIds.has(item.id)) {
              seenIds.add(item.id);
              unique.push(item);
            }
          }
          setInvites(unique.slice(0, 2));
        }
      } catch {
        // silent poll failure
      }
    };

    pollInvites();
    const timer = setInterval(pollInvites, 5000);
    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, [user]);

  if (!user || invites.length === 0) return null;

  const dismiss = (inv: ActiveInvite) => {
    markInviteSeen(inv.id);
    setInvites((prev) => prev.filter((x) => x.id !== inv.id));
  };

  const acceptJoin = (inv: ActiveInvite) => {
    markInviteSeen(inv.id);
    setInvites((prev) => prev.filter((x) => x.id !== inv.id));
    onNavigateVersus();
    setTimeout(() => {
      triggerLobbyJoin(inv.game, inv.code);
    }, 40);
  };

  return (
    <div
      className="fixed bottom-4 right-4 z-[135] flex flex-col gap-2.5 max-w-xs w-full pointer-events-none"
      data-testid="lobby-invite-corner-popup"
    >
      {invites.map((inv) => (
        <div
          key={inv.id}
          className="pointer-events-auto border-2 border-[var(--eb-lime)] bg-[var(--eb-surface,#0f1219)] shadow-2xl p-3 space-y-2 animate-in fade-in slide-in-from-right-4 duration-200"
          data-testid={`lobby-invite-card-${inv.code}`}
        >
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-1.5 text-[11px] font-mono font-bold text-[var(--eb-lime)]">
              <Gamepad2 size={14} />
              <span>LOBBY INVITE FROM {inv.fromUsername.toUpperCase()}</span>
            </div>
            <button
              type="button"
              onClick={() => dismiss(inv)}
              className="text-slate-400 hover:text-white cursor-pointer bg-transparent border-0 p-0"
              aria-label="Dismiss invite"
              data-testid="lobby-invite-dismiss"
            >
              <X size={14} />
            </button>
          </div>

          <div className="space-y-0.5 font-mono">
            <div className="text-sm font-black text-white flex items-center justify-between gap-2">
              <span className="truncate">{inv.gameLabel}</span>
              <span className="px-1.5 py-0.5 text-[10px] border border-[var(--eb-cyan)] text-[var(--eb-cyan)] shrink-0">
                CODE: {inv.code}
              </span>
            </div>
            <div className="text-[11px] text-[var(--eb-muted)] flex items-center gap-2">
              <span className="inline-flex items-center gap-1">
                {inv.visibility === "public" ? <Globe size={10} /> : <Lock size={10} />}
                {(inv.visibility || "private").toUpperCase()}
              </span>
              {inv.modeLabel && <span>· {inv.modeLabel}</span>}
            </div>
          </div>

          <div className="flex items-center gap-2 pt-0.5">
            <button
              type="button"
              onClick={() => acceptJoin(inv)}
              className="eb-btn eb-btn-primary eb-btn-sm flex-1 font-bold flex items-center justify-center gap-1.5"
              data-testid="lobby-invite-join"
            >
              <Play size={12} /> JOIN LOBBY
            </button>
            <button
              type="button"
              onClick={() => dismiss(inv)}
              className="eb-toggle text-[11px] py-1 px-2.5"
            >
              IGNORE
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}
