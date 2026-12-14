import { useEffect, useRef, useState } from "react";
import { Send, Sparkles } from "lucide-react";
import { api, postScore } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";

/**
 * Shared game-over score submit + automatic Play XP reward for logged-in players.
 * @param {{ game: string; score: number; timeSeconds?: number; onSaved?: () => void; allowSave?: boolean; won?: boolean; skipPlayXp?: boolean; roundKey?: number|string }} props
 */
export default function ScoreSubmit({
  game,
  score,
  timeSeconds = undefined,
  onSaved = undefined,
  allowSave = true,
  won = false,
  skipPlayXp = false,
  roundKey = 0,
}) {
  const { user, setUser } = useAuth();
  const [handle, setHandle] = useState(() => localStorage.getItem("eb_handle") || "");
  const [done, setDone] = useState(false);
  const [msg, setMsg] = useState("");
  const [xpNote, setXpNote] = useState("");
  const [err, setErr] = useState("");
  const xpSentRef = useRef(false);

  useEffect(() => {
    xpSentRef.current = false;
    setDone(false);
    setMsg("");
    setXpNote("");
    setErr("");
  }, [roundKey]);

  useEffect(() => {
    if (skipPlayXp || !user || xpSentRef.current) return;
    xpSentRef.current = true;
    api("/games/play-xp", {
      method: "POST",
      body: { game, score: Math.max(0, Number(score) || 0), won: Boolean(won) },
    })
      .then((d) => {
        if (d?.user) setUser(d.user);
        if (d?.xp_awarded > 0) {
          setXpNote(
            d.level_up
              ? `+${d.xp_awarded} XP · LEVEL UP! LV.${d.new_level}`
              : `+${d.xp_awarded} XP`
          );
        }
      })
      .catch(() => {
        // Ignore silent XP sync errors
      });
  }, [game, score, setUser, skipPlayXp, user, won, roundKey]);

  const canSave = allowSave && score > 0;
  if (!canSave && !xpNote) return null;

  const save = async () => {
    if (done || !canSave) return;
    setErr("");
    const h = user ? user.username : (handle.trim() || "anon");
    if (!user) localStorage.setItem("eb_handle", h);
    try {
      const d = await postScore(game, score, h, timeSeconds);
      setDone(true);
      if (d.user) setUser(d.user);
      const parts = [];
      if (d.coins_awarded) parts.push(`+${d.coins_awarded} coins`);
      if (d.xp_awarded) parts.push(`+${d.xp_awarded} XP`);
      if (d.level_up && d.user?.level) parts.push(`LEVEL UP! LV.${d.user.level}`);
      setMsg(parts.length ? `saved ✦ ${parts.join(" · ")}` : "saved to the board ✦");
      onSaved?.();
    } catch (e) { setErr(e.message); }
  };

  return (
    <div className="space-y-1.5">
      {xpNote && (
        <div className="text-[11px] font-mono inline-flex items-center gap-1" style={{ color: "var(--eb-cyan)" }} data-testid={`${game}-xp-award`}>
          <Sparkles size={12} /> {xpNote}
        </div>
      )}
      {canSave && (
        done ? (
          <div className="eb-ok" data-testid={`${game}-saved`}>{msg}</div>
        ) : (
          <div className="eb-ov-form">
            {!user && (
              <input
                className="eb-field eb-field-sm"
                placeholder="handle"
                maxLength={20}
                value={handle}
                onChange={(e) => setHandle(e.target.value)}
                data-testid={`${game}-handle`}
              />
            )}
            <button className="eb-btn" onClick={save} data-testid={`${game}-submit-score`}>
              <Send size={14} /> SAVE SCORE
            </button>
            {err && <div className="eb-err" data-testid={`${game}-err`}>{err}</div>}
          </div>
        )
      )}
    </div>
  );
}
