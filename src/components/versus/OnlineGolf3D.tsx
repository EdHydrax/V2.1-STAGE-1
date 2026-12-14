import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Flag, RotateCcw, Sparkles, Trophy } from "lucide-react";
import Lobby from "@/components/versus/Lobby";
import Golf3DArena, { OpponentLiveGolfState } from "@/components/games/Golf3DArena";
import Golf3DCustomizers from "@/components/games/Golf3DCustomizers";
import { useAuth } from "@/context/AuthContext";
import { useVersus } from "@/hooks/useVersus";
import {
  COURSE_LIST,
  CourseId,
  DEFAULT_GOLFER_LOOK,
  GolferLook,
  clampHoleCount,
  getHolesForSelection,
  loadSavedGolferLook,
  sampleTerrain,
  saveGolferLook,
} from "@/lib/golf3dCourses";

export default function OnlineGolf3D({ onLogin }: { onLogin: () => void }) {
  const { user, refreshUser, skinItem } = useAuth();
  const activeBall = skinItem("golf_ball", "golf_ball_default");
  const activeClub = skinItem("golf_club", "golf_club_default");
  const activeTrail = skinItem("golf_trail", "golf_trail_default");

  const [golferLook, setGolferLook] = useState<GolferLook>(() => loadSavedGolferLook());
  const [coursePick, setCoursePick] = useState<CourseId | "tour12">("goodwood");
  const [holeCount, setHoleCount] = useState<number>(12);
  const [activeCoursePick, setActiveCoursePick] = useState<CourseId | "tour12">("goodwood");
  const [activeHoleCount, setActiveHoleCount] = useState<number>(12);
  const [showGear, setShowGear] = useState(false);
  const [meFinished, setMeFinished] = useState(false);

  const meIdRef = useRef<string | null>(null);
  const hostIdRef = useRef<string | null>(null);
  const isCpuRef = useRef(false);
  const settledRef = useRef(false);
  const myDoneRef = useRef<{ done: boolean; totalStrokes: number; elapsedSec: number }>({
    done: false,
    totalStrokes: 0,
    elapsedSec: 0,
  });

  const opponentRef = useRef<OpponentLiveGolfState | null>(null);
  const sendRef = useRef<(msg: unknown) => void>(() => {});

  const activeHoles = useMemo(
    () => getHolesForSelection(activeCoursePick, activeHoleCount),
    [activeCoursePick, activeHoleCount]
  );

  const tryDecideMatch = useCallback(() => {
    const opp = opponentRef.current;
    const me = myDoneRef.current;
    if (settledRef.current || !me.done || !opp?.done) return;
    settledRef.current = true;

    const myS = me.totalStrokes;
    const opS = opp.totalStrokes;
    const iWon = myS < opS || (myS === opS && me.elapsedSec <= 9999);
    const reason =
      myS === opS
        ? `Tied ${myS} strokes across ${activeHoles.length} holes!`
        : iWon
          ? `Won ${myS} to ${opS} strokes across ${activeHoles.length} holes!`
          : `Finished ${myS} vs ${opS} strokes.`;

    if (myS === opS) {
      sendRef.current({ type: "game_draw", reason });
    } else if (iWon) {
      sendRef.current({ type: "game_win", reason });
    } else if (isCpuRef.current) {
      sendRef.current({ type: "forfeit" });
    }
  }, [activeHoles.length]);

  const onMessage = useCallback(
    (msg: Record<string, unknown>) => {
      if (msg.type === "matched") {
        const you = msg.you as { id?: string } | undefined;
        const opp = msg.opponent as { id?: string; username?: string; cpu?: boolean } | undefined;
        meIdRef.current = you?.id || null;
        isCpuRef.current = Boolean(opp?.cpu);
        const first = getHolesForSelection(coursePick, holeCount)[0];
        const y = sampleTerrain(first, first.tee.x, first.tee.z).height + 0.16;
        opponentRef.current = {
          name: opp?.username || "Opponent",
          holeIndex: 0,
          bx: first.tee.x + 1.2,
          by: y,
          bz: first.tee.z,
          strokes: 0,
          totalStrokes: 0,
          done: false,
          look: DEFAULT_GOLFER_LOOK,
        };
      }

      if (msg.type === "start") {
        settledRef.current = false;
        myDoneRef.current = { done: false, totalStrokes: 0, elapsedSec: 0 };
        setMeFinished(false);
        hostIdRef.current = String(msg.host || "");
        if (hostIdRef.current === meIdRef.current) {
          setActiveCoursePick(coursePick);
          setActiveHoleCount(holeCount);
          sendRef.current({
            type: "golf3d_config",
            selection: coursePick,
            holeCount,
            look: golferLook,
            clubSkin: activeClub,
          });
        } else {
          sendRef.current({ type: "golf3d_hello", look: golferLook, clubSkin: activeClub });
        }
      }

      if (msg.type === "golf3d_config") {
        const sel = (msg.selection as CourseId | "tour12") || "goodwood";
        const hc = clampHoleCount(Number(msg.holeCount || 12));
        setActiveCoursePick(sel);
        setActiveHoleCount(hc);
        if (opponentRef.current) {
          opponentRef.current = {
            ...opponentRef.current,
            look: (msg.look as GolferLook) || DEFAULT_GOLFER_LOOK,
            clubSkin: (msg.clubSkin as OpponentLiveGolfState["clubSkin"]) || null,
          };
        }
      }

      if (msg.type === "golf3d_hello" && opponentRef.current) {
        opponentRef.current = {
          ...opponentRef.current,
          look: (msg.look as GolferLook) || DEFAULT_GOLFER_LOOK,
          clubSkin: (msg.clubSkin as OpponentLiveGolfState["clubSkin"]) || null,
        };
      }

      if (msg.type === "golf3d_shot" && opponentRef.current) {
        opponentRef.current = {
          ...opponentRef.current,
          holeIndex: Number(msg.holeIndex || 0),
          bx: Number(msg.bx || 0),
          by: Number(msg.by || 0),
          bz: Number(msg.bz || 0),
          strokes: Number(msg.strokes || 0),
          totalStrokes: Number(msg.totalStrokes || 0),
        };
      }

      if (msg.type === "golf3d_hole_done" && opponentRef.current) {
        opponentRef.current = {
          ...opponentRef.current,
          holeIndex: Number(msg.holeIndex || 0),
          strokes: Number(msg.strokes || 0),
          totalStrokes: Number(msg.totalStrokes || 0),
          done: Boolean(msg.doneAll),
        };
        tryDecideMatch();
      }

      if (msg.type === "result") {
        refreshUser().catch(() => {});
      }
    },
    [activeClub, coursePick, holeCount, golferLook, refreshUser, tryDecideMatch]
  );

  const { phase, info, connect, send, reset } = useVersus("golf3d", onMessage);
  sendRef.current = send;

  // Smart CPU simulation when matched against CPU in online lobby
  useEffect(() => {
    if (phase !== "playing" || !isCpuRef.current) return;
    const holes = activeHoles;
    let hIdx = 0;
    let hStrokes = 0;
    let total = 0;
    let target = holes[0].par + (Math.random() < 0.3 ? -1 : 0);

    const iv = window.setInterval(() => {
      if (hIdx >= holes.length || !opponentRef.current) return;
      const h = holes[hIdx];
      hStrokes += 1;
      total += 1;
      const frac = Math.min(1, hStrokes / target);
      const cx = h.tee.x + (h.pin.x - h.tee.x) * frac;
      const cz = h.tee.z + (h.pin.z - h.tee.z) * frac;
      const cy = sampleTerrain(h, cx, cz).height + 0.16;

      if (hStrokes >= target) {
        const finishedAll = hIdx >= holes.length - 1;
        opponentRef.current = {
          ...opponentRef.current,
          holeIndex: hIdx,
          bx: h.pin.x,
          by: cy,
          bz: h.pin.z,
          strokes: hStrokes,
          totalStrokes: total,
          done: finishedAll,
        };
        if (finishedAll) {
          window.clearInterval(iv);
          tryDecideMatch();
          return;
        }
        hIdx += 1;
        hStrokes = 0;
        const nh = holes[hIdx];
        target = nh.par + (Math.random() < 0.25 ? -1 : Math.random() < 0.7 ? 0 : 1);
      } else {
        opponentRef.current = {
          ...opponentRef.current,
          holeIndex: hIdx,
          bx: cx,
          by: cy,
          bz: cz,
          strokes: hStrokes,
          totalStrokes: total,
          done: false,
        };
      }
    }, 3200);

    return () => window.clearInterval(iv);
  }, [phase, activeHoles, tryDecideMatch]);

  const handleChangeLook = (next: GolferLook) => {
    setGolferLook(next);
    saveGolferLook(next);
  };

  if (!user) {
    return (
      <div className="p-6 border border-[var(--eb-line)] bg-[var(--eb-surface)] text-center space-y-3" data-testid="online-golf3d-login">
        <Flag size={28} className="mx-auto text-[var(--eb-lime)]" />
        <h3 className="text-lg font-bold">PRO TOUR 3D GOLF ONLINE</h3>
        <p className="text-xs text-[var(--eb-dim)] max-w-md mx-auto">
          Sign in to play real-time 1v1 3D golf matches across Goodwood, Zandvoort, Los Angeles &amp; Tokyo with coin wagers and custom clubs, balls &amp; trails.
        </p>
        <button type="button" className="eb-btn eb-btn-primary cursor-pointer" onClick={onLogin}>
          SIGN IN TO TEE OFF ONLINE
        </button>
      </div>
    );
  }

  if (phase === "playing" || phase === "matched") {
    return (
      <div className="space-y-3" data-testid="online-golf3d-playing">
        <Golf3DArena
          holes={activeHoles}
          playerName={user.username}
          golferLook={golferLook}
          ballSkin={activeBall}
          clubSkin={activeClub}
          trailSkin={activeTrail}
          opponentRef={opponentRef}
          extraTopBadge={info.pot ? `POT: ${info.pot}c` : "ONLINE 1V1"}
          onShotBroadcast={(payload) => {
            send({ type: "golf3d_shot", ...payload });
          }}
          onHoleDoneBroadcast={(payload) => {
            if (payload.doneAll) {
              myDoneRef.current = {
                done: true,
                totalStrokes: payload.totalStrokes,
                elapsedSec: payload.elapsedSec,
              };
              setMeFinished(true);
            }
            send({ type: "golf3d_hole_done", ...payload });
            tryDecideMatch();
          }}
          onRoundComplete={(summary) => {
            myDoneRef.current = {
              done: true,
              totalStrokes: summary.totalStrokes,
              elapsedSec: summary.elapsedSec,
            };
            setMeFinished(true);
            tryDecideMatch();
          }}
          onExit={() => {
            setMeFinished(false);
            reset();
          }}
        />

        {meFinished && phase === "playing" && (
          <div className="p-3 border border-[var(--eb-cyan)] bg-[var(--eb-surface)] text-center text-xs font-mono text-[var(--eb-cyan)]">
            You finished in {myDoneRef.current.totalStrokes} strokes! Waiting for {opponentRef.current?.name || "opponent"} to finish their final hole...
          </div>
        )}
      </div>
    );
  }

  if (phase === "over" && info.result) {
    const r = info.result;
    return (
      <div className="eb-vs-result space-y-3" data-testid="online-golf3d-result">
        <div className="flex items-center gap-2 text-lg font-black">
          <Trophy size={20} className="text-[var(--eb-yellow)]" />
          <span>{r.draw ? "MATCH TIED" : r.you_won ? "TOURNAMENT VICTORY!" : `${r.winner} WINS`}</span>
        </div>
        <p className="text-sm">{r.reason}</p>
        <div className="text-xs font-mono text-[var(--eb-lime)]">
          +{r.coins_awarded} coins · +{r.xp_awarded || 0} XP
        </div>
        <button type="button" onClick={reset} className="eb-btn eb-btn-primary cursor-pointer">
          <RotateCcw size={14} /> BACK TO LOBBY
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-4" data-testid="online-golf3d">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--eb-line)] pb-3">
        <div>
          <h3 className="text-lg font-bold flex items-center gap-2 text-[var(--eb-cyan)]">
            <Flag size={18} /> PRO TOUR 3D GOLF ONLINE
          </h3>
          <p className="text-xs text-[var(--eb-dim)]">
            Compete live across Goodwood, Zandvoort, Los Angeles, Tokyo, Florida, or the full Tour Mix. Lowest total strokes takes the coin pot.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowGear((g) => !g)}
          className="eb-btn text-xs cursor-pointer"
        >
          <Sparkles size={13} /> {showGear ? "HIDE GOLFER & GEAR" : "GOLFER & COIN GEAR"}
        </button>
      </div>

      {showGear && (
        <Golf3DCustomizers
          golferLook={golferLook}
          onChangeLook={handleChangeLook}
          onLogin={onLogin}
        />
      )}

      <Lobby
        game="golf3d"
        phase={phase}
        info={info}
        onConnect={(opts) => connect(opts)}
        onPlayCpu={() => send({ type: "play_cpu" })}
        onCancel={reset}
        extra={
          <div className="space-y-2.5 mb-3">
            <div className="space-y-1.5">
              <div className="text-[11px] font-mono text-[var(--eb-dim)]">HOST COURSE SELECTION</div>
              <div className="flex flex-wrap gap-1.5">
                {COURSE_LIST.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setCoursePick(c.id)}
                    className={`px-2.5 py-1 text-xs font-mono border cursor-pointer ${
                      coursePick === c.id
                        ? "border-[var(--eb-lime)] text-[var(--eb-lime)] font-bold bg-[var(--eb-surface-2)]"
                        : "border-[var(--eb-line)] text-[var(--eb-dim)]"
                    }`}
                  >
                    {c.name} (12H)
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => setCoursePick("tour12")}
                  className={`px-2.5 py-1 text-xs font-mono border cursor-pointer ${
                    coursePick === "tour12"
                      ? "border-[var(--eb-yellow)] text-[var(--eb-yellow)] font-bold bg-[var(--eb-surface-2)]"
                      : "border-[var(--eb-line)] text-[var(--eb-dim)]"
                  }`}
                >
                  World Tour Mix
                </button>
              </div>
            </div>

            <div className="space-y-1">
              <div className="text-[11px] font-mono text-[var(--eb-dim)]">
                HOLES TO PLAY: <strong className="text-[var(--eb-lime)]">{holeCount} HOLES</strong> (3–12)
              </div>
              <div className="flex flex-wrap gap-1">
                {[3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map((cnt) => (
                  <button
                    key={cnt}
                    type="button"
                    onClick={() => setHoleCount(cnt)}
                    className={`px-2 py-1 text-xs font-mono border cursor-pointer ${
                      holeCount === cnt
                        ? "border-[var(--eb-lime)] bg-[var(--eb-lime)] text-black font-bold"
                        : "border-[var(--eb-line)] text-[var(--eb-dim)] hover:border-[var(--eb-cyan)]"
                    }`}
                  >
                    {cnt}H
                  </button>
                ))}
              </div>
            </div>
          </div>
        }
      />
    </div>
  );
}
