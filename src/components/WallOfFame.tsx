import React, { useEffect, useState } from "react";
import { Crown, Plus, Star, Trash2, Trophy } from "lucide-react";
import { api, apiUrl, getLeaderboard, getSuperwall } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { AvatarIcon } from "@/lib/avatars";
import LevelBadge from "@/components/LevelBadge";
import PlayerProfileModal, { PlayerProfileTarget } from "@/components/PlayerProfileModal";

const SUPERWALL_GAMES = [
  "snake",
  "flappy",
  "pong",
  "bowling",
  "golf",
  "golf3d",
  "tetris",
  "chess",
  "pool",
  "dragrace",
  "slope",
  "reaction",
  "whack",
  "minesweeper",
  "clicker",
  "ttt",
  "royale3d",
  "stumbl",
  "prophunt",
  "stackcut",
  "wheelie",
  "spaceinvaders",
  "memory",
];

interface SuperChamp {
  handle: string;
  avatar: string | null;
  level: number | null;
  totalScore: number;
  gamesCount: number;
  topGames: Array<{ game: string; score: number }>;
}

export default function WallOfFame({ sfx }: { sfx: any }) {
  const { user } = useAuth();
  const isAdmin = !!user?.is_admin;
  const [entries, setEntries] = useState<any[]>([]);
  const [supers, setSupers] = useState<SuperChamp[]>([]);
  const [name, setName] = useState("");
  const [note, setNote] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const [profileTarget, setProfileTarget] = useState<PlayerProfileTarget | null>(null);

  const load = () =>
    fetch(apiUrl("/api/wall"))
      .then((r) => r.json())
      .then((d) => Array.isArray(d) && setEntries(d))
      .catch(() => {});

  const loadSupers = async () => {
    try {
      const [superFallback, ...lbResults] = await Promise.allSettled([
        getSuperwall(),
        ...SUPERWALL_GAMES.map((g) => getLeaderboard(g, "all", 35)),
      ]);

      const byPlayer = new Map<
        string,
        {
          handle: string;
          avatar: string | null;
          level: number | null;
          perGame: Record<string, number>;
        }
      >();

      const recordScore = (
        handle: string,
        game: string,
        score: number,
        avatar?: string | null,
        level?: number | null,
      ) => {
        if (!handle || !Number.isFinite(score) || score <= 0) return;
        const key = handle.toLowerCase();
        const existing = byPlayer.get(key) || {
          handle,
          avatar: avatar ?? null,
          level: level ?? null,
          perGame: {},
        };
        if (!existing.avatar && avatar) existing.avatar = avatar;
        if (existing.level == null && level != null) existing.level = level;
        const prev = existing.perGame[game] ?? 0;
        if (score > prev) existing.perGame[game] = score;
        byPlayer.set(key, existing);
      };

      lbResults.forEach((res, idx) => {
        if (res.status !== "fulfilled" || !Array.isArray(res.value)) return;
        const game = SUPERWALL_GAMES[idx];
        for (const row of res.value) {
          recordScore(row.handle, game, Number(row.score) || 0, row.avatar, row.level);
        }
      });

      if (superFallback.status === "fulfilled" && Array.isArray(superFallback.value)) {
        for (const row of superFallback.value) {
          recordScore(row.handle, row.game, Number(row.score) || 0, row.avatar, row.level);
        }
      }

      const ranked: SuperChamp[] = [...byPlayer.values()]
        .map((p) => {
          const games = Object.entries(p.perGame)
            .map(([game, score]) => ({ game, score }))
            .sort((a, b) => b.score - a.score);
          const totalScore = games.reduce((sum, g) => sum + g.score, 0);
          return {
            handle: p.handle,
            avatar: p.avatar,
            level: p.level,
            totalScore,
            gamesCount: games.length,
            topGames: games.slice(0, 3),
          };
        })
        .sort((a, b) => b.totalScore - a.totalScore);

      setSupers(ranked);
    } catch {
      // ignore load failure
    }
  };

  useEffect(() => {
    load();
    loadSupers();
  }, []);

  const submit = async () => {
    if (!note.trim() || busy) return;
    setBusy(true);
    setErr("");
    sfx.click();
    try {
      const res = await fetch(apiUrl("/api/wall"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: name.trim() || "anon", note: note.trim() }),
      });
      if (res.status === 429) {
        setErr("slow down! rate limited.");
        setBusy(false);
        return;
      }
      if (!res.ok) {
        setErr("could not post.");
        setBusy(false);
        return;
      }
      setNote("");
      sfx.good();
      await load();
    } catch {
      setErr("connection error.");
    }
    setBusy(false);
  };

  const del = async (id: string) => {
    try {
      await api(`/admin/wall/${id}`, { method: "DELETE" });
      await load();
    } catch (e: any) {
      setErr(e.message);
    }
  };

  const medal = ["#ffd400", "#c0c7d0", "#cd7f32"];

  return (
    <section id="wall" className="eb-section" data-testid="section-wall">
      <h2 className="eb-h2">
        <Crown size={22} /> SUPER WALL OF FAME
      </h2>
      <p className="eb-section-sub">
        the reigning legends — ranked by best total combined score across all games, alongside their top 3 best games.
      </p>
      <div className="eb-superwall" data-testid="superwall">
        {supers.length === 0 && (
          <div className="eb-muted">no champions yet — set high scores across games to claim your throne ✦</div>
        )}
        {supers.map((s, i) => (
          <div
            key={s.handle}
            className={`eb-champ ${i < 3 ? "top" : ""}`}
            data-testid="superwall-item"
          >
            <span className="eb-champ-rank" style={i < 3 ? { color: medal[i] } : undefined}>
              {i < 3 ? <Crown size={18} /> : String(i + 1).padStart(2, "0")}
            </span>
            <button
              type="button"
              onClick={() => setProfileTarget({ username: s.handle, avatar: s.avatar, level: s.level })}
              className="eb-champ-name flex flex-wrap items-center gap-2 text-left bg-transparent border-0 p-0 cursor-pointer hover:text-[var(--eb-cyan)] transition-colors"
              title={`View ${s.handle}'s profile`}
              data-testid={`superwall-profile-${s.handle}`}
            >
              <AvatarIcon name={s.avatar || "crown"} size={20} className="shrink-0 opacity-90" />
              <span className="truncate font-bold">{s.handle}</span>
              {s.level != null && <LevelBadge level={s.level} size="sm" />}
              <span className="flex flex-wrap items-center gap-1 ml-1">
                {s.topGames.map((tg, idx) => (
                  <span
                    key={tg.game}
                    className="px-1.5 py-0.5 text-[10px] font-mono uppercase border border-[var(--eb-line)] bg-[var(--eb-black)] text-slate-200"
                    style={idx === 0 ? { borderColor: "var(--eb-cyan)", color: "var(--eb-cyan)" } : undefined}
                  >
                    #{idx + 1} {tg.game} ({tg.score.toLocaleString()})
                  </span>
                ))}
              </span>
            </button>
            <span className="eb-champ-game text-[11px] opacity-80">
              {s.gamesCount} {s.gamesCount === 1 ? "GAME" : "GAMES"}
            </span>
            <span className="eb-champ-score" title="Total Score Across Games">
              {s.totalScore.toLocaleString()} PTS
            </span>
          </div>
        ))}
      </div>

      <h2 className="eb-h2 eb-wall-h2">
        <Trophy size={22} /> WALL OF FAME
      </h2>
      <p className="eb-section-sub">the certified cool people. add your name.</p>
      <div className="eb-wall-form">
        <input
          data-testid="wall-name"
          className="eb-field eb-field-sm"
          placeholder="handle"
          value={name}
          maxLength={40}
          onChange={(e) => setName(e.target.value)}
        />
        <input
          data-testid="wall-note"
          className="eb-field"
          placeholder="drop a note..."
          value={note}
          maxLength={120}
          onChange={(e) => setNote(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && submit()}
        />
        <button
          data-testid="wall-submit"
          className="eb-btn"
          onClick={submit}
          disabled={busy}
        >
          <Plus size={14} /> ADD
        </button>
      </div>
      {err && (
        <div className="eb-err" data-testid="wall-err">
          {err}
        </div>
      )}
      <div className="eb-wall-grid" data-testid="wall-list">
        {entries.length === 0 && <div className="eb-muted">be the first on the wall ✦</div>}
        {entries.map((e) => (
          <div key={e.id} className="eb-star" data-testid="wall-item">
            <div className="eb-star-name">
              <button
                type="button"
                onClick={() => setProfileTarget({ username: e.name })}
                className="inline-flex items-center gap-1.5 bg-transparent border-0 p-0 text-inherit font-inherit cursor-pointer hover:text-[var(--eb-cyan)] transition-colors"
                title={`View ${e.name}'s profile`}
              >
                <Star size={12} /> {e.name}
              </button>
              {isAdmin && (
                <button
                  className="eb-star-del"
                  onClick={() => del(e.id)}
                  title="delete"
                  data-testid="wall-del"
                >
                  <Trash2 size={12} />
                </button>
              )}
            </div>
            <div className="eb-star-note">{e.note}</div>
          </div>
        ))}
      </div>
      <PlayerProfileModal target={profileTarget} onClose={() => setProfileTarget(null)} />
    </section>
  );
}
