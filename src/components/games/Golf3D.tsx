import React, { useEffect, useMemo, useRef, useState } from "react";
import { Award, Bot, Flag, Play, RotateCcw, Sparkles, Trophy, UserCheck } from "lucide-react";
import Leaderboard from "@/components/games/Leaderboard";
import ScoreSubmit from "@/components/games/ScoreSubmit";
import Golf3DArena, {
  Golf3DRoundSummary,
  OpponentLiveGolfState,
} from "@/components/games/Golf3DArena";
import Golf3DCustomizers from "@/components/games/Golf3DCustomizers";
import { useAuth } from "@/context/AuthContext";
import { useGameActivity } from "@/lib/activeGame";
import {
  COURSE_LIST,
  CourseId,
  DEFAULT_GOLFER_LOOK,
  GOLF_CLUBS,
  GolferLook,
  getHolesForSelection,
  loadSavedGolferLook,
  saveGolferLook,
} from "@/lib/golf3dCourses";
import { sampleTerrain } from "@/lib/golf3dCourses";

export default function Golf3D({ onLogin }: { onLogin?: () => void }) {
  const { user, skinItem } = useAuth();
  const activeBall = skinItem("golf_ball", "golf_ball_default");
  const activeClub = skinItem("golf_club", "golf_club_default");
  const activeTrail = skinItem("golf_trail", "golf_trail_default");

  const [golferLook, setGolferLook] = useState<GolferLook>(() => loadSavedGolferLook());
  const [selection, setSelection] = useState<CourseId | "tour12">("goodwood");
  const [holeCount, setHoleCount] = useState<number>(12);
  const [vsCpu, setVsCpu] = useState(true);
  const [phase, setPhase] = useState<"lobby" | "playing" | "summary">("lobby");
  const [showCustomizer, setShowCustomizer] = useState(true);
  const [summary, setSummary] = useState<Golf3DRoundSummary | null>(null);
  const [roundKey, setRoundKey] = useState(1);
  const [refreshKey, setRefreshKey] = useState(0);

  useGameActivity("golf3d", phase === "playing");

  const holes = useMemo(() => getHolesForSelection(selection, holeCount), [selection, holeCount]);
  const totalPar = useMemo(() => holes.reduce((acc, h) => acc + h.par, 0), [holes]);
  const totalYards = useMemo(() => holes.reduce((acc, h) => acc + h.yards, 0), [holes]);

  // Optional Offline CPU Tour Pro simulation
  const cpuOpponentRef = useRef<OpponentLiveGolfState | null>(null);

  useEffect(() => {
    if (phase !== "playing" || !vsCpu) {
      cpuOpponentRef.current = null;
      return;
    }

    const first = holes[0];
    const startH = sampleTerrain(first, first.tee.x, first.tee.z).height + 0.16;
    cpuOpponentRef.current = {
      name: "Tour Pro CPU",
      holeIndex: 0,
      bx: first.tee.x + 1.4,
      by: startH,
      bz: first.tee.z,
      strokes: 0,
      totalStrokes: 0,
      done: false,
      look: {
        ...DEFAULT_GOLFER_LOOK,
        hatColor: "#dc2626",
        shirtColor: "#0f172a",
        accentColor: "#facc15",
      },
    };

    let cpuHole = 0;
    let cpuHoleStrokes = 0;
    let cpuTotal = 0;
    let cpuTargetForHole = holes[0].par + (Math.random() < 0.3 ? -1 : Math.random() < 0.7 ? 0 : 1);

    const iv = window.setInterval(() => {
      if (cpuHole >= holes.length) return;
      const h = holes[cpuHole];
      cpuHoleStrokes += 1;
      cpuTotal += 1;
      const frac = Math.min(1, cpuHoleStrokes / cpuTargetForHole);
      const cx = h.tee.x + (h.pin.x - h.tee.x) * frac + (frac < 1 ? (Math.random() - 0.5) * 6 : 0);
      const cz = h.tee.z + (h.pin.z - h.tee.z) * frac + (frac < 1 ? (Math.random() - 0.5) * 6 : 0);
      const cy = sampleTerrain(h, cx, cz).height + 0.16;

      if (cpuHoleStrokes >= cpuTargetForHole) {
        cpuHole += 1;
        if (cpuHole >= holes.length) {
          cpuOpponentRef.current = {
            ...(cpuOpponentRef.current as OpponentLiveGolfState),
            holeIndex: holes.length - 1,
            bx: h.pin.x,
            by: cy,
            bz: h.pin.z,
            strokes: cpuHoleStrokes,
            totalStrokes: cpuTotal,
            done: true,
          };
          window.clearInterval(iv);
          return;
        }
        cpuHoleStrokes = 0;
        const nh = holes[cpuHole];
        cpuTargetForHole = nh.par + (Math.random() < 0.28 ? -1 : Math.random() < 0.72 ? 0 : 1);
        const ny = sampleTerrain(nh, nh.tee.x, nh.tee.z).height + 0.16;
        cpuOpponentRef.current = {
          ...(cpuOpponentRef.current as OpponentLiveGolfState),
          holeIndex: cpuHole,
          bx: nh.tee.x + 1.4,
          by: ny,
          bz: nh.tee.z,
          strokes: 0,
          totalStrokes: cpuTotal,
          done: false,
        };
      } else {
        cpuOpponentRef.current = {
          ...(cpuOpponentRef.current as OpponentLiveGolfState),
          holeIndex: cpuHole,
          bx: cx,
          by: cy,
          bz: cz,
          strokes: cpuHoleStrokes,
          totalStrokes: cpuTotal,
          done: false,
        };
      }
    }, 3400);

    return () => window.clearInterval(iv);
  }, [phase, vsCpu, holes]);

  const handleChangeLook = (next: GolferLook) => {
    setGolferLook(next);
    saveGolferLook(next);
  };

  const startRound = () => {
    setSummary(null);
    setRoundKey((k) => k + 1);
    setPhase("playing");
  };

  if (phase === "playing") {
    return (
      <div className="space-y-3" data-testid="golf3d-playing">
        <Golf3DArena
          key={roundKey}
          holes={holes}
          playerName={user?.username || "YOU"}
          golferLook={golferLook}
          ballSkin={activeBall}
          clubSkin={activeClub}
          trailSkin={activeTrail}
          opponentRef={vsCpu ? cpuOpponentRef : undefined}
          onExit={() => setPhase("lobby")}
          onRoundComplete={(res) => {
            setSummary(res);
            setPhase("summary");
          }}
        />
      </div>
    );
  }

  return (
    <div className="space-y-4" data-testid="game-golf3d">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--eb-line)] pb-3">
        <div>
          <h3 className="text-lg font-bold flex items-center gap-2 text-[var(--eb-lime)]">
            <Flag size={18} /> PRO TOUR 3D GOLF — 5 COURSES · 12 HOLES EACH
          </h3>
          <p className="text-xs text-[var(--eb-dim)]">
            3rd-person championship golf across Goodwood, Zandvoort, Los Angeles, Tokyo &amp; Florida (toggleable 3–12 holes) with 7 custom clubs + putter, shared balls &amp; trails.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowCustomizer((s) => !s)}
          className="eb-btn text-xs cursor-pointer"
          data-testid="golf3d-toggle-customizer"
        >
          <Sparkles size={13} /> {showCustomizer ? "HIDE STUDIO & GEAR" : "CUSTOMIZE GOLFER & GEAR"}
        </button>
      </div>

      {phase === "summary" && summary && (
        <div
          className="p-5 border-2 border-[var(--eb-lime)] bg-[var(--eb-surface)] space-y-4"
          data-testid="golf3d-summary"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="text-xs font-mono text-[var(--eb-cyan)]">ROUND COMPLETE</div>
              <h4 className="text-xl font-black text-[var(--eb-white)]">
                {summary.totalStrokes} STROKES (PAR {summary.totalPar} ·{" "}
                {summary.relToPar === 0
                  ? "EVEN"
                  : summary.relToPar > 0
                    ? `+${summary.relToPar}`
                    : summary.relToPar}
                )
              </h4>
            </div>
            <div className="text-right font-mono">
              <div className="text-[11px] text-[var(--eb-dim)]">TOUR POINTS</div>
              <div className="text-xl font-black text-[var(--eb-yellow)]">
                {summary.scorePoints.toLocaleString()} PTS
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-2 text-xs font-mono">
            {summary.holes.map((rec, i) => (
              <div key={rec.holeId} className="p-2 border border-[var(--eb-line)] bg-[var(--eb-surface-2)]">
                <div className="text-[10px] text-[var(--eb-dim)] truncate">
                  {i + 1}. {rec.holeName}
                </div>
                <div className="flex items-center justify-between mt-1">
                  <span>P{rec.par}</span>
                  <strong
                    className={
                      rec.strokes < rec.par
                        ? "text-emerald-400"
                        : rec.strokes === rec.par
                          ? "text-white"
                          : "text-amber-300"
                    }
                  >
                    {rec.strokes}
                  </strong>
                </div>
              </div>
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[var(--eb-line)]">
            <ScoreSubmit
              game="golf3d"
              score={summary.scorePoints}
              timeSeconds={summary.elapsedSec}
              won={summary.relToPar <= 1}
              roundKey={roundKey}
              onSaved={() => setRefreshKey((k) => k + 1)}
            />
            <div className="flex items-center gap-2">
              <button type="button" onClick={startRound} className="eb-btn eb-btn-primary cursor-pointer">
                <RotateCcw size={14} /> PLAY AGAIN
              </button>
              <button type="button" onClick={() => setPhase("lobby")} className="eb-btn cursor-pointer">
                COURSE SELECT
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Course & Tour Selection Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {COURSE_LIST.map((c, idx) => {
              const selected = selection === c.id;
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setSelection(c.id)}
                  className={`p-3 border text-left transition-colors cursor-pointer bg-[var(--eb-surface)] ${
                    selected
                      ? "border-[var(--eb-lime)] bg-[var(--eb-surface-2)]"
                      : "border-[var(--eb-line)] hover:border-[var(--eb-cyan)]"
                  }`}
                  data-testid={`golf3d-course-${c.id}`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-extrabold text-sm" style={{ color: c.accent }}>
                      {idx + 1}. {c.name.toUpperCase()}
                    </span>
                    <span className="text-[10px] font-mono text-[var(--eb-dim)]">12 HOLES</span>
                  </div>
                  <div className="text-[11px] font-mono text-[var(--eb-cyan)] mt-0.5">{c.location}</div>
                  <p className="text-xs text-[var(--eb-dim)] mt-1">{c.subtitle}</p>
                </button>
              );
            })}

            <button
              type="button"
              onClick={() => setSelection("tour12")}
              className={`p-3 border text-left transition-colors cursor-pointer bg-[var(--eb-surface)] flex flex-col justify-between ${
                selection === "tour12"
                  ? "border-[var(--eb-yellow)] bg-[var(--eb-surface-2)]"
                  : "border-[var(--eb-line)] hover:border-[var(--eb-yellow)]"
              }`}
              data-testid="golf3d-course-tour12"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="font-extrabold text-sm text-[var(--eb-yellow)] flex items-center gap-1.5">
                    <Trophy size={15} /> WORLD TOUR MIX
                  </span>
                  <span className="text-[10px] font-mono font-bold text-[var(--eb-yellow)]">ALL 5 COURSES</span>
                </div>
                <div className="text-[11px] font-mono text-[var(--eb-cyan)] mt-0.5">Global Championship</div>
                <p className="text-xs text-[var(--eb-dim)] mt-1">
                  Rotate across Goodwood, Zandvoort, LA, Tokyo &amp; Florida (3–12 holes)
                </p>
              </div>
            </button>
          </div>

          {/* Toggleable Round Length: 3 to 12 Holes */}
          <div className="p-3 border border-[var(--eb-line)] bg-[var(--eb-surface)] space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono">
              <span className="font-bold text-[var(--eb-cyan)]">ROUND LENGTH (3–12 HOLES)</span>
              <span className="text-[var(--eb-dim)]">
                <strong className="text-[var(--eb-lime)]">{holes.length} HOLES</strong> · PAR{" "}
                <strong className="text-[var(--eb-white)]">{totalPar}</strong> ·{" "}
                <strong className="text-[var(--eb-yellow)]">{totalYards.toLocaleString()} YDS</strong>
              </span>
            </div>
            <div className="grid grid-cols-5 sm:grid-cols-10 gap-1.5">
              {[3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map((cnt) => {
                const active = holeCount === cnt;
                return (
                  <button
                    key={cnt}
                    type="button"
                    onClick={() => setHoleCount(cnt)}
                    className={`py-1.5 text-xs font-mono font-bold border transition-colors cursor-pointer ${
                      active
                        ? "border-[var(--eb-lime)] bg-[var(--eb-lime)] text-black"
                        : "border-[var(--eb-line)] bg-[var(--eb-surface-2)] text-[var(--eb-dim)] hover:border-[var(--eb-cyan)] hover:text-white"
                    }`}
                    data-testid={`golf3d-holes-${cnt}`}
                  >
                    {cnt}H
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 p-3 border border-[var(--eb-line)] bg-[var(--eb-surface)]">
            <label className="flex items-center gap-2 text-xs font-mono cursor-pointer">
              <input
                type="checkbox"
                checked={vsCpu}
                onChange={(e) => setVsCpu(e.target.checked)}
                className="accent-lime-400"
              />
              <Bot size={14} className="text-[var(--eb-cyan)]" />
              <span>PLAY ALONGSIDE CPU TOUR PRO OPPONENT</span>
            </label>

            <button
              type="button"
              onClick={startRound}
              className="eb-btn eb-btn-primary py-2.5 px-6 text-sm font-black cursor-pointer"
              data-testid="golf3d-tee-off-btn"
            >
              <Play size={15} /> TEE OFF ({holes.length} HOLES)
            </button>
          </div>
        </div>

        {/* Right Summary: Bag Loadout & Equipped Gear */}
        <div className="space-y-3">
          <div className="p-3 border border-[var(--eb-line)] bg-[var(--eb-surface)] space-y-2 text-xs">
            <div className="font-bold text-[var(--eb-cyan)] flex items-center gap-1.5">
              <Award size={14} /> TOUR BAG (7 CLUBS + PUTTER)
            </div>
            <div className="space-y-1 font-mono text-[11px]">
              {GOLF_CLUBS.map((cl) => (
                <div key={cl.id} className="flex items-center justify-between text-[var(--eb-dim)]">
                  <span>
                    <strong className="text-[var(--eb-white)]">[{cl.keyNum}] {cl.name}</strong>
                  </span>
                  <span className="text-[var(--eb-yellow)]">{cl.maxYards} yds</span>
                </div>
              ))}
            </div>
          </div>

          <div className="p-3 border border-[var(--eb-line)] bg-[var(--eb-surface)] space-y-1.5 text-xs font-mono">
            <div className="font-bold text-[var(--eb-lime)] flex items-center gap-1.5">
              <UserCheck size={14} /> EQUIPPED KIT
            </div>
            <div className="flex justify-between">
              <span className="text-[var(--eb-dim)]">CLUB SET:</span>
              <strong className="text-[var(--eb-white)]">{activeClub?.name || "Classic Tour Steel Set"}</strong>
            </div>
            <div className="flex justify-between">
              <span className="text-[var(--eb-dim)]">BALL (SHARED):</span>
              <strong className="text-[var(--eb-white)]">{activeBall?.name || "Tour Dimple White"}</strong>
            </div>
            <div className="flex justify-between">
              <span className="text-[var(--eb-dim)]">BALL TRAIL:</span>
              <strong className="text-[var(--eb-white)]">{activeTrail?.name || "Classic Aero Ribbon"}</strong>
            </div>
          </div>
        </div>
      </div>

      {showCustomizer && (
        <Golf3DCustomizers
          golferLook={golferLook}
          onChangeLook={handleChangeLook}
          onLogin={onLogin}
        />
      )}

      <Leaderboard game="golf3d" refreshKey={refreshKey} />
    </div>
  );
}
