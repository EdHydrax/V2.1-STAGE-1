import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Copy,
  Crown,
  Flag,
  Globe,
  Lock,
  MapPin,
  Play,
  Shuffle,
  Sparkles,
  Trophy,
  UserCheck,
  Users,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { getToken, postScore, wsUrl } from "@/lib/api";
import FriendInviteButton from "@/components/versus/FriendInviteButton";
import {
  clearPendingLobbyJoin,
  listPublicRooms,
  publishPublicRoom,
  removePublicRoom,
  subscribePublicRooms,
  usePendingLobbyJoin,
  type PublicRoomListing,
} from "@/lib/lobbyInvites";
import {
  DEFAULT_STUMBL_SKIN,
  STUMBL_COURSES_LIST,
  STUMBL_COURSES_MAP,
  StumblCourseId,
  getStumblRoundConfig,
  isStumblSkinOwned,
  loadSavedStumblSkin,
  resolveStumblSkin,
  saveStumblSkinSelection,
} from "@/lib/stumblData";
import StumblSkinPicker from "@/components/games/StumblSkinPicker";
import StumblArena, {
  StumblOnlineCallbacks,
  StumblRaceSnapshot,
  StumblResultInfo,
  StumblRunnerInit,
} from "@/components/games/StumblArena";
import Leaderboard from "@/components/games/Leaderboard";

interface LobbyPlayer {
  id: string;
  name: string;
  skin?: {
    name?: string;
    bodyColor?: string;
    bellyColor?: string;
    hat?: string;
  };
}

export default function StumblRush({
  onLogin,
  initialMode = "online",
}: {
  onLogin: () => void;
  initialMode?: "online" | "solo";
}) {
  const { user, refreshUser } = useAuth();

  const [mode, setMode] = useState<"online" | "solo">(initialMode);
  const [courseChoice, setCourseChoice] = useState<"random" | StumblCourseId>(
    initialMode === "solo" ? "neon_gauntlet" : "random"
  );
  const [skinSelection, setSkinSelection] = useState(() => loadSavedStumblSkin());
  const activeSkin = useMemo(
    () => resolveStumblSkin(skinSelection.selectedId, skinSelection.customSkin),
    [skinSelection]
  );
  const raceSkin = useMemo(
    () => (isStumblSkinOwned(user?.inventory, activeSkin.id) ? activeSkin : DEFAULT_STUMBL_SKIN),
    [user?.inventory, activeSkin]
  );

  const [round, setRound] = useState(1);
  const roundCfg = getStumblRoundConfig(round);

  const [roomVisibility, setRoomVisibility] = useState<"public" | "private">("private");
  const [publicRooms, setPublicRooms] = useState<PublicRoomListing[]>(() => listPublicRooms("stumbl"));
  const [joinCode, setJoinCode] = useState("");
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);
  const [lbKey, setLbKey] = useState(0);

  const [stage, setStage] = useState<"menu" | "waiting" | "playing">("menu");
  const [soloSeed, setSoloSeed] = useState(1);
  const [soloCourseId, setSoloCourseId] = useState<StumblCourseId>("neon_gauntlet");

  const [lobby, setLobby] = useState<{
    code: string;
    isPrivate: boolean;
    hostId: string;
    requestedCourse: "random" | StumblCourseId;
    countdown: number;
    players: LobbyPlayer[];
  } | null>(null);

  const [matchInfo, setMatchInfo] = useState<{
    myId: string;
    courseId: StumblCourseId;
    spawn: { x: number; y: number; z: number };
    runners: StumblRunnerInit[];
  } | null>(null);

  const [onlineResult, setOnlineResult] = useState<StumblResultInfo | null>(null);

  const wsRef = useRef<WebSocket | null>(null);
  const snapshotRef = useRef<StumblRaceSnapshot | null>(null);
  const activeCodeRef = useRef("");
  const pendingJoin = usePendingLobbyJoin();

  useEffect(() => {
    setPublicRooms(listPublicRooms("stumbl"));
    return subscribePublicRooms(() => setPublicRooms(listPublicRooms("stumbl")));
  }, []);

  const disconnect = () => {
    if (activeCodeRef.current) {
      removePublicRoom("stumbl", activeCodeRef.current);
      activeCodeRef.current = "";
    }
    if (wsRef.current) {
      try {
        wsRef.current.close();
      } catch {
        // ignore
      }
      wsRef.current = null;
    }
    snapshotRef.current = null;
    setLobby(null);
    setMatchInfo(null);
    setOnlineResult(null);
    setStage("menu");
  };

  useEffect(() => {
    return () => {
      if (activeCodeRef.current) {
        removePublicRoom("stumbl", activeCodeRef.current);
      }
      if (wsRef.current) {
        try {
          wsRef.current.close();
        } catch {
          // ignore
        }
      }
    };
  }, []);

  const connectOnline = (
    action: "quick" | "create" | "join",
    roundOverride?: number,
    codeOverride?: string,
    visOverride?: "public" | "private",
  ) => {
    const token = getToken();
    if (!token || !user) {
      onLogin();
      return;
    }
    const desiredVis = visOverride ?? roomVisibility;
    if (visOverride) setRoomVisibility(visOverride);
    const targetCode = (codeOverride ?? joinCode).trim().toUpperCase();

    setError("");
    setOnlineResult(null);
    if (activeCodeRef.current) {
      removePublicRoom("stumbl", activeCodeRef.current);
      activeCodeRef.current = "";
    }
    if (wsRef.current) {
      try {
        wsRef.current.close();
      } catch {
        // ignore
      }
    }

    const qs = new URLSearchParams({
      token,
      action,
      course: courseChoice,
      round: String(roundOverride ?? round),
      room: targetCode,
      skin: JSON.stringify(raceSkin),
    });
    const ws = new WebSocket(wsUrl(`/api/ws/stumbl?${qs.toString()}`));
    wsRef.current = ws;

    ws.onmessage = (ev) => {
      try {
        const msg = JSON.parse(ev.data);
        if (msg.type === "error") {
          setError(msg.message || "connection error");
          setStage("menu");
          return;
        }
        if (msg.type === "lobby_state") {
          activeCodeRef.current = msg.code;
          const players: LobbyPlayer[] = msg.players || [];
          if (action === "create" && msg.hostId === user?.id && desiredVis === "public") {
            publishPublicRoom({
              id: `stumbl:${msg.code}`,
              game: "stumbl",
              code: msg.code,
              hostUsername: user?.username || "Host",
              label:
                msg.requestedCourse === "random"
                  ? "Random Course"
                  : STUMBL_COURSES_MAP[msg.requestedCourse as StumblCourseId]?.name || "Race",
              players: players.length,
              maxPlayers: 8,
            });
          }
          setLobby({
            code: msg.code,
            isPrivate: Boolean(msg.isPrivate),
            hostId: msg.hostId,
            requestedCourse: msg.requestedCourse || "random",
            countdown: msg.countdown ?? 0,
            players,
          });
          setStage("waiting");
          return;
        }
        if (msg.type === "match_start") {
          if (activeCodeRef.current) {
            removePublicRoom("stumbl", activeCodeRef.current);
          }
          snapshotRef.current = null;
          setOnlineResult(null);
          setMatchInfo({
            myId: msg.myId,
            courseId: msg.courseId,
            spawn: msg.spawn || { x: 0, y: 1.6, z: 4 },
            runners: msg.runners || [],
          });
          setStage("playing");
          return;
        }
        if (msg.type === "race_snapshot") {
          snapshotRef.current = msg;
          return;
        }
        if (msg.type === "race_over") {
          setOnlineResult({
            courseId: msg.courseId,
            yourPlace: msg.yourPlace || 1,
            won: Boolean(msg.won),
            coins_awarded: msg.coins_awarded || 0,
            xp_awarded: msg.xp_awarded || 0,
            podium: msg.podium || [],
          });
          setLbKey((k) => k + 1);
          refreshUser().catch(() => {});
        }
      } catch {
        // ignore malformed packets
      }
    };

    ws.onclose = () => {
      if (activeCodeRef.current) {
        removePublicRoom("stumbl", activeCodeRef.current);
      }
      wsRef.current = null;
    };
  };

  useEffect(() => {
    if (!pendingJoin || pendingJoin.game !== "stumbl" || stage !== "menu" || !user) return;
    const code = pendingJoin.code;
    clearPendingLobbyJoin("stumbl");
    setMode("online");
    setJoinCode(code);
    connectOnline("join", undefined, code);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pendingJoin, stage, user]);

  const sendWs = (payload: unknown) => {
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify(payload));
    }
  };

  const launchSolo = (overrideCourse?: StumblCourseId) => {
    setError("");
    const picked =
      overrideCourse ||
      (courseChoice === "random"
        ? STUMBL_COURSES_LIST[Math.floor(Math.random() * STUMBL_COURSES_LIST.length)].id
        : courseChoice);
    setSoloCourseId(picked);
    setSoloSeed((s) => s + 1);
    setStage("playing");
  };

  const handleNextRound = () => {
    const nextRound = round + 1;
    setRound(nextRound);
    if (mode === "online") {
      connectOnline("quick", nextRound);
      return;
    }
    const idx = STUMBL_COURSES_LIST.findIndex((c) => c.id === soloCourseId);
    const nextCourse =
      courseChoice === "random"
        ? STUMBL_COURSES_LIST[Math.floor(Math.random() * STUMBL_COURSES_LIST.length)].id
        : STUMBL_COURSES_LIST[(Math.max(0, idx) + 1) % STUMBL_COURSES_LIST.length].id;
    launchSolo(nextCourse);
  };

  if (stage === "playing") {
    if (mode === "online" && matchInfo) {
      const callbacks: StumblOnlineCallbacks = {
        myId: matchInfo.myId,
        spawn: matchInfo.spawn,
        runners: matchInfo.runners,
        snapshotRef,
        onSendPose: (pose) => sendWs({ type: "pose", ...pose }),
      };

      return (
        <StumblArena
          key={`online_${matchInfo.courseId}_${matchInfo.myId}_${round}`}
          courseId={matchInfo.courseId}
          playerName={user?.username || "Runner"}
          playerSkin={raceSkin}
          round={round}
          online={callbacks}
          onlineResult={onlineResult}
          onExit={disconnect}
          onPlayAgain={() => connectOnline("quick")}
          onNextRound={handleNextRound}
        />
      );
    }

    return (
      <StumblArena
        key={`solo_${soloCourseId}_${soloSeed}_${round}`}
        courseId={soloCourseId}
        playerName={user?.username || "You"}
        playerSkin={raceSkin}
        round={round}
        onSoloFinish={(res) => {
          if (user) {
            const me = res.podium.find((p) => p.id === "local");
            const timeSec = me?.finishTimeMs ? Math.max(1, Math.round(me.finishTimeMs / 100) / 10) : 60;
            const raceScore = Math.max(
              100,
              Math.round(((100 - Math.min(95, timeSec)) * 20 + (9 - res.yourPlace) * 120) * roundCfg.rewardMult)
            );
            postScore("stumbl", raceScore, user.username, timeSec)
              .then(() => {
                setLbKey((k) => k + 1);
                refreshUser().catch(() => {});
              })
              .catch(() => {});
          }
        }}
        onExit={() => setStage("menu")}
        onPlayAgain={() => launchSolo()}
        onNextRound={handleNextRound}
      />
    );
  }

  return (
    <div className="space-y-4" data-testid="stumbl-rush">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--eb-line)] pb-3">
        <div>
          <h3 className="text-lg font-bold flex items-center gap-2 text-[var(--eb-lime)]">
            <Crown size={18} className="text-[#facc15]" /> STUMBL RUSH — 3D OBSTACLE ROYALE
            <span
              className="px-2 py-0.5 text-[11px] font-mono border"
              style={{ borderColor: roundCfg.color, color: roundCfg.color }}
              data-testid="stumbl-round-badge"
            >
              {roundCfg.label} ({roundCfg.rewardMult}×)
            </span>
            {round > 1 && (
              <button
                type="button"
                onClick={() => setRound(1)}
                className="px-2 py-0.5 text-[10px] font-mono border border-[var(--eb-line)] text-slate-300 hover:text-white cursor-pointer"
              >
                RESET TO RD 1
              </button>
            )}
          </h3>
          <p className="text-xs text-[var(--eb-muted)]">
            5 full-3D obstacle courses with bouncy bumpers, rotating sweepers, vanishing hex tiles &amp; unlockable bean skins. Starts easy in Round 1 and escalates each round!
          </p>
        </div>

        {/* Mode Switcher */}
        <div className="flex items-center gap-1.5" data-testid="stumbl-mode-toggle">
          <button
            type="button"
            onClick={() => {
              disconnect();
              setMode("online");
            }}
            className={`px-3 py-1.5 text-xs font-mono font-bold border flex items-center gap-1.5 cursor-pointer ${
              mode === "online"
                ? "border-[var(--eb-lime)] bg-[var(--eb-lime)]/15 text-[var(--eb-lime)]"
                : "border-[var(--eb-line)] text-[var(--eb-muted)]"
            }`}
            data-testid="stumbl-mode-online"
          >
            <Users size={13} /> ONLINE MULTIPLAYER
          </button>
          <button
            type="button"
            onClick={() => {
              disconnect();
              setMode("solo");
            }}
            className={`px-3 py-1.5 text-xs font-mono font-bold border flex items-center gap-1.5 cursor-pointer ${
              mode === "solo"
                ? "border-[var(--eb-cyan)] bg-[var(--eb-cyan)]/15 text-[var(--eb-cyan)]"
                : "border-[var(--eb-line)] text-[var(--eb-muted)]"
            }`}
            data-testid="stumbl-mode-solo"
          >
            <UserCheck size={13} /> SOLO PRACTICE
          </button>
        </div>
      </div>

      {error && (
        <div className="p-2.5 border border-rose-500 bg-rose-950/40 text-rose-200 text-xs font-mono">
          {error}
        </div>
      )}

      {stage === "waiting" && lobby ? (
        <div className="p-4 border-2 border-[var(--eb-cyan)] bg-[var(--eb-bg-soft)] space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="text-xs text-[var(--eb-muted)] font-mono flex items-center gap-1.5">
                {roomVisibility === "public" && lobby.isPrivate ? (
                  <><Globe size={12} /> PUBLIC LOBBY</>
                ) : lobby.isPrivate ? (
                  <><Lock size={12} /> PRIVATE LOBBY</>
                ) : (
                  "PUBLIC MATCHMAKING"
                )}{" "}
                ·{" "}
                {lobby.requestedCourse === "random"
                  ? "RANDOM COURSE"
                  : STUMBL_COURSES_MAP[lobby.requestedCourse]?.name.toUpperCase()}
              </div>
              <div className="text-xl font-mono font-bold text-[var(--eb-lime)] flex flex-wrap items-center gap-2 mt-1">
                CODE: {lobby.code}
                <button
                  type="button"
                  className="eb-btn text-xs py-0.5 px-2"
                  onClick={() => {
                    navigator.clipboard?.writeText(lobby.code);
                    setCopied(true);
                    setTimeout(() => setCopied(false), 1500);
                  }}
                >
                  <Copy size={12} /> {copied ? "COPIED" : "COPY"}
                </button>
                <FriendInviteButton
                  game="stumbl"
                  gameLabel="STUMBL RUSH"
                  code={lobby.code}
                  modeLabel={
                    lobby.requestedCourse === "random"
                      ? "Random Course"
                      : STUMBL_COURSES_MAP[lobby.requestedCourse]?.name
                  }
                  visibility={roomVisibility}
                />
              </div>
            </div>
            {lobby.hostId === user?.id && lobby.isPrivate && (
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  className={`eb-toggle text-[11px] py-1 px-2 ${roomVisibility === "public" ? "on" : ""}`}
                  onClick={() => {
                    setRoomVisibility("public");
                    publishPublicRoom({
                      id: `stumbl:${lobby.code}`,
                      game: "stumbl",
                      code: lobby.code,
                      hostUsername: user?.username || "Host",
                      label:
                        lobby.requestedCourse === "random"
                          ? "Random Course"
                          : STUMBL_COURSES_MAP[lobby.requestedCourse]?.name || "Race",
                      players: lobby.players.length,
                      maxPlayers: 8,
                    });
                  }}
                >
                  <Globe size={12} /> PUBLIC
                </button>
                <button
                  type="button"
                  className={`eb-toggle text-[11px] py-1 px-2 ${roomVisibility === "private" ? "on" : ""}`}
                  onClick={() => {
                    setRoomVisibility("private");
                    removePublicRoom("stumbl", lobby.code);
                  }}
                >
                  <Lock size={12} /> PRIVATE
                </button>
              </div>
            )}
            {!lobby.isPrivate && lobby.countdown > 0 && (
              <div className="px-3 py-1.5 border border-[var(--eb-lime)] font-mono text-sm">
                STARTING IN <strong>{lobby.countdown}s</strong>
              </div>
            )}
          </div>

          {lobby.hostId === user?.id && (
            <div className="space-y-1.5">
              <div className="text-[11px] font-mono font-bold text-[var(--eb-cyan)]">
                HOST COURSE PICK:
              </div>
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => sendWs({ type: "set_course", course: "random" })}
                  className={`px-2 py-1 text-[11px] font-mono border cursor-pointer ${
                    lobby.requestedCourse === "random"
                      ? "border-[var(--eb-lime)] text-[var(--eb-lime)] font-bold"
                      : "border-[var(--eb-line)] text-slate-300"
                  }`}
                >
                  RANDOM
                </button>
                {STUMBL_COURSES_LIST.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => sendWs({ type: "set_course", course: c.id })}
                    className={`px-2 py-1 text-[11px] font-mono border cursor-pointer ${
                      lobby.requestedCourse === c.id
                        ? "border-[var(--eb-lime)] text-[var(--eb-lime)] font-bold"
                        : "border-[var(--eb-line)] text-slate-300"
                    }`}
                  >
                    {c.name.toUpperCase()}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="space-y-1.5">
            <div className="text-xs font-bold text-[var(--eb-cyan)]">
              HUMAN RUNNERS READY ({lobby.players.length}/8):
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {lobby.players.map((p) => (
                <div
                  key={p.id}
                  className="p-2 border border-[var(--eb-line)] bg-[var(--eb-bg)] flex items-center justify-between text-xs font-mono"
                >
                  <span className="flex items-center gap-2">
                    <span
                      className="w-3.5 h-3.5 rounded-full inline-block border border-white/40"
                      style={{
                        background: `linear-gradient(135deg, ${p.skin?.bodyColor || "#ff2fb9"}, ${p.skin?.bellyColor || "#ffffff"})`,
                      }}
                    />
                    <span className="font-bold text-white">{p.name}</span>
                    {p.id === lobby.hostId && (
                      <span className="text-[10px] text-[#facc15] font-bold">LEADER</span>
                    )}
                  </span>
                  <span className="text-[var(--eb-muted)]">
                    {p.skin?.name || "Bean"}
                    {p.skin?.hat && p.skin.hat !== "none" ? ` · ${p.skin.hat}` : ""}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {lobby.hostId === user?.id ? (
              <button
                type="button"
                className="eb-btn eb-btn-primary font-bold"
                onClick={() => sendWs({ type: "start_now" })}
                data-testid="stumbl-start-now"
              >
                <Play size={14} /> LEADER: START RACE (FILL SLOTS WITH BOTS)
              </button>
            ) : (
              <span className="text-xs font-mono text-[var(--eb-muted)]">
                Waiting for lobby leader to launch race...
              </span>
            )}
            <button type="button" className="eb-btn" onClick={disconnect}>
              LEAVE LOBBY
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          {/* Custom Bean Skin Picker with Live 3D Preview */}
          <StumblSkinPicker
            selectedId={skinSelection.selectedId}
            customSkin={skinSelection.customSkin}
            onLogin={onLogin}
            onChange={(selectedId, customSkin) => {
              setSkinSelection({ selectedId, customSkin });
              saveStumblSkinSelection(selectedId, customSkin);
            }}
          />

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            {/* Course Selector + Match Controls */}
            <div className="lg:col-span-2 space-y-4">
              <div className="p-3 border border-[var(--eb-line)] bg-[var(--eb-bg-soft)] space-y-2.5">
                <div className="text-xs font-bold text-[var(--eb-cyan)] flex items-center gap-1.5">
                  <MapPin size={14} /> SELECT COURSE (5 OBSTACLE ARENAS)
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setCourseChoice("random")}
                    className={`p-2.5 border text-left transition-colors cursor-pointer ${
                      courseChoice === "random"
                        ? "border-[var(--eb-lime)] bg-[var(--eb-lime)]/12"
                        : "border-[var(--eb-line)] bg-[var(--eb-bg)] hover:border-[var(--eb-cyan)]"
                    }`}
                    data-testid="stumbl-course-random"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-sm flex items-center gap-1.5 text-[var(--eb-lime)]">
                        <Shuffle size={14} /> RANDOM SHUFFLE
                      </span>
                      <span className="eb-tag text-[10px]">ALL 5</span>
                    </div>
                    <div className="text-[11px] text-[var(--eb-muted)] mt-0.5">
                      Surprise obstacle course every round!
                    </div>
                  </button>

                  {STUMBL_COURSES_LIST.map((c) => {
                    const active = courseChoice === c.id;
                    return (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => setCourseChoice(c.id)}
                        className={`p-2.5 border text-left transition-colors cursor-pointer ${
                          active
                            ? "border-[var(--eb-lime)] bg-[var(--eb-lime)]/12"
                            : "border-[var(--eb-line)] bg-[var(--eb-bg)] hover:border-[var(--eb-cyan)]"
                        }`}
                        data-testid={`stumbl-course-${c.id}`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-bold text-sm" style={{ color: c.accent }}>
                            {c.name.toUpperCase()}
                          </span>
                          <span
                            className="eb-tag text-[9px] font-bold"
                            style={{ borderColor: c.accent, color: c.accent }}
                          >
                            {c.difficulty}
                          </span>
                        </div>
                        <div className="text-[10px] font-mono text-slate-400 mt-0.5">{c.tag}</div>
                        <div className="text-[11px] text-[var(--eb-muted)] mt-1 leading-snug">
                          {c.description}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {mode === "online" ? (
                !user ? (
                  <div className="p-4 border border-[var(--eb-line)] bg-[var(--eb-bg-soft)] flex flex-wrap items-center justify-between gap-3">
                    <div className="text-xs text-slate-300">
                      Sign in to race live 8-bean lobbies and earn coin payouts + XP — or try{" "}
                      <b>SOLO PRACTICE</b> right now!
                    </div>
                    <div className="flex items-center gap-2">
                      <button type="button" className="eb-btn eb-btn-primary" onClick={onLogin}>
                        SIGN IN TO PLAY ONLINE
                      </button>
                      <button
                        type="button"
                        className="eb-btn"
                        onClick={() => setMode("solo")}
                      >
                        TRY SOLO PRACTICE
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="p-3 border border-[var(--eb-line)] bg-[var(--eb-bg-soft)] space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono">
                      <span className="text-[var(--eb-muted)]">LOBBY VISIBILITY:</span>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          className={`eb-toggle text-[11px] py-1 px-2.5 ${roomVisibility === "public" ? "on" : ""}`}
                          onClick={() => setRoomVisibility("public")}
                          data-testid="stumbl-vis-public"
                        >
                          <Globe size={12} /> PUBLIC
                        </button>
                        <button
                          type="button"
                          className={`eb-toggle text-[11px] py-1 px-2.5 ${roomVisibility === "private" ? "on" : ""}`}
                          onClick={() => setRoomVisibility("private")}
                          data-testid="stumbl-vis-private"
                        >
                          <Lock size={12} /> PRIVATE
                        </button>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        className="eb-btn eb-btn-primary flex-1 py-2.5 font-bold flex items-center justify-center gap-2"
                        onClick={() => connectOnline("create", undefined, undefined, roomVisibility)}
                        data-testid="stumbl-create-room"
                      >
                        {roomVisibility === "public" ? <Globe size={15} /> : <Lock size={15} />}
                        {roomVisibility === "public" ? "CREATE PUBLIC LOBBY (LEADER START)" : "CREATE PRIVATE LOBBY"}
                      </button>
                      <button
                        type="button"
                        className="eb-btn py-2.5 font-bold flex items-center justify-center gap-2"
                        onClick={() => connectOnline("quick")}
                        data-testid="stumbl-quick-match"
                      >
                        <Play size={16} /> QUICK MATCH
                      </button>
                    </div>

                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        value={joinCode}
                        onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                        placeholder="ENTER 5-CHAR ROOM CODE"
                        maxLength={5}
                        className="eb-input font-mono uppercase flex-1"
                        data-testid="stumbl-join-input"
                      />
                      <button
                        type="button"
                        className="eb-btn"
                        disabled={joinCode.trim().length < 4}
                        onClick={() => connectOnline("join")}
                        data-testid="stumbl-join-btn"
                      >
                        JOIN ROOM
                      </button>
                    </div>

                    {publicRooms.length > 0 && (
                      <div className="pt-2 border-t border-[var(--eb-line)] space-y-1.5">
                        <div className="text-[11px] font-mono font-bold text-[var(--eb-lime)]">
                          OPEN PUBLIC STUMBL LOBBIES ({publicRooms.length})
                        </div>
                        <div className="space-y-1">
                          {publicRooms.map((r) => (
                            <div
                              key={r.id}
                              className="flex items-center justify-between gap-2 px-2.5 py-1.5 border border-[var(--eb-line)] bg-[var(--eb-bg)] text-xs font-mono"
                            >
                              <span>
                                <b>{r.hostUsername}</b> · {r.label} · CODE {r.code} ({r.players}/{r.maxPlayers})
                              </span>
                              <button
                                type="button"
                                className="eb-btn eb-btn-sm !py-0.5 !px-2 text-[11px]"
                                onClick={() => connectOnline("join", undefined, r.code)}
                              >
                                JOIN
                              </button>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )
              ) : (
                <div className="p-3 border border-[var(--eb-cyan)]/60 bg-[var(--eb-bg-soft)] flex flex-wrap items-center justify-between gap-3">
                  <div className="text-xs font-mono text-slate-300">
                    Solo race vs 7 AI Stumbl Bots ·{" "}
                    <b className="text-[var(--eb-lime)]">
                      {courseChoice === "random"
                        ? "Random Course"
                        : STUMBL_COURSES_MAP[courseChoice].name}
                    </b>
                  </div>
                  <button
                    type="button"
                    className="eb-btn eb-btn-primary py-2.5 px-5 font-bold flex items-center gap-2"
                    onClick={() => launchSolo()}
                    data-testid="stumbl-solo-start"
                  >
                    <Flag size={16} /> START SOLO RACE
                  </button>
                </div>
              )}
            </div>

            {/* Rewards & Leaderboard */}
            <div className="space-y-4">
              <div className="p-3 border border-[var(--eb-line)] bg-[var(--eb-bg-soft)] space-y-2 text-xs">
                <div className="font-bold text-[#facc15] flex items-center gap-1.5">
                  <Trophy size={14} /> STUMBL REWARDS &amp; CONTROLS
                </div>
                <div className="space-y-1 font-mono text-[11px] text-slate-300">
                  <div className="flex justify-between">
                    <span className="text-[#facc15] font-bold">#1 CROWN WIN</span>
                    <span>+150 COINS · +120 XP</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[var(--eb-cyan)]">#2 PODIUM</span>
                    <span>+95 COINS · +80 XP</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[var(--eb-lime)]">#3 PODIUM</span>
                    <span>+65 COINS · +80 XP</span>
                  </div>
                  <div className="flex justify-between text-[var(--eb-muted)]">
                    <span>FINISHERS</span>
                    <span>+20–35 COINS</span>
                  </div>
                </div>
                <div className="pt-2 border-t border-[var(--eb-line)] text-[11px] font-mono text-[var(--eb-muted)] space-y-0.5">
                  <div><Sparkles size={11} className="inline text-[var(--eb-cyan)] mr-1" /><b>WASD / Arrows</b> to run</div>
                  <div><b>SPACE</b> jump · <b>SHIFT / F / R-CLICK</b> air dive</div>
                  <div><b>Drag / Q · E</b> orbit camera</div>
                </div>
              </div>

              <Leaderboard game="stumbl" refreshKey={lbKey} />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
