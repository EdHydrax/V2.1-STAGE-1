import React, { useEffect, useState } from "react";
import { Check, Send, UserPlus, Users, X } from "lucide-react";
import { toast } from "@/components/ui/sonner";
import { useAuth } from "@/context/AuthContext";
import { AvatarIcon } from "@/lib/avatars";
import { getSocialOverview, sendDirectMessage } from "@/lib/api";
import { encodeLobbyInvite } from "@/lib/lobbyInvites";

interface FriendItem {
  id: string;
  username: string;
  avatar: string;
  level: number;
}

export default function FriendInviteButton({
  game,
  gameLabel,
  code,
  modeLabel,
  visibility = "private",
}: {
  game: string;
  gameLabel: string;
  code: string;
  modeLabel?: string;
  visibility?: "public" | "private";
}) {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [friends, setFriends] = useState<FriendItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [sentIds, setSentIds] = useState<string[]>([]);

  useEffect(() => {
    if (!open || !user) return;
    setLoading(true);
    getSocialOverview()
      .then((data) => {
        setFriends(Array.isArray(data?.friends) ? data.friends : []);
      })
      .catch(() => setFriends([]))
      .finally(() => setLoading(false));
  }, [open, user]);

  if (!user || !code) return null;

  const sendInvite = async (friend: FriendItem) => {
    try {
      const msg = encodeLobbyInvite({
        game,
        gameLabel,
        code,
        fromUsername: user.username,
        modeLabel,
        visibility,
      });
      await sendDirectMessage(friend.id, msg);
      setSentIds((prev) => [...prev, friend.id]);
      toast.success(`Invited ${friend.username} to ${gameLabel} (${code})!`);
    } catch (err: any) {
      toast.error(err?.message || "Could not send invite.");
    }
  };

  return (
    <div className="relative inline-block">
      <button
        type="button"
        className="eb-toggle"
        onClick={() => setOpen((o) => !o)}
        data-testid={`invite-friends-btn-${game}`}
      >
        <UserPlus size={14} /> INVITE FRIENDS
      </button>

      {open && (
        <div
          className="absolute right-0 mt-2 w-72 border-2 border-[var(--eb-cyan)] bg-[var(--eb-surface,#12141c)] p-3 shadow-2xl space-y-2 text-left"
          style={{ zIndex: 90 }}
          data-testid="invite-friends-popover"
        >
          <div className="flex items-center justify-between border-b border-[var(--eb-line)] pb-1.5">
            <span className="text-[11px] font-mono font-bold text-[var(--eb-cyan)] flex items-center gap-1.5">
              <Users size={12} /> INVITE TO CODE {code}
            </span>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="text-xs opacity-70 hover:opacity-100 cursor-pointer bg-transparent border-0"
              aria-label="Close invite list"
            >
              <X size={13} />
            </button>
          </div>

          {loading ? (
            <div className="text-xs font-mono text-[var(--eb-muted)] py-2">loading friends...</div>
          ) : friends.length === 0 ? (
            <div className="text-xs font-mono text-[var(--eb-muted)] py-2">
              no friends added yet — add players in the Social tab!
            </div>
          ) : (
            <div className="max-h-52 overflow-y-auto space-y-1.5 pr-0.5">
              {friends.map((f) => {
                const sent = sentIds.includes(f.id);
                return (
                  <div
                    key={f.id}
                    className="flex items-center justify-between gap-2 px-2 py-1.5 border border-[var(--eb-line)] bg-[var(--eb-surface-2,#0c0d12)]"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <AvatarIcon name={f.avatar} size={15} />
                      <span className="text-xs font-mono font-bold truncate">{f.username}</span>
                    </div>
                    <button
                      type="button"
                      disabled={sent}
                      onClick={() => sendInvite(f)}
                      className="eb-btn eb-btn-sm !py-1 !px-2 text-[10px]"
                      data-testid={`send-invite-${f.username}`}
                    >
                      {sent ? (
                        <>
                          <Check size={11} /> SENT
                        </>
                      ) : (
                        <>
                          <Send size={11} /> INVITE
                        </>
                      )}
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
