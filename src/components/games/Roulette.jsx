import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Check,
  Coins,
  Copy,
  Gem,
  LogIn,
  RotateCcw,
  Sparkles,
  Trash2,
  Undo2,
  Users,
} from "lucide-react";
import { api, getToken, wsUrl } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { swatchCss } from "@/lib/skins";
import { AvatarIcon } from "@/lib/avatars";
import { useGameActivity } from "@/lib/activeGame";

const RED = new Set([1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36]);
const WHEEL_ORDER = [
  0, 32, 15, 19, 4, 21, 2, 25, 17, 34, 6, 27, 13, 36, 11, 30, 8, 23, 10,
  5, 24, 16, 33, 1, 20, 14, 31, 9, 22, 18, 29, 7, 28, 12, 35, 3, 26,
];

// Authentic European felt 3-row layout (top row = 3,6..36; mid = 2,5..35; bottom = 1,4..34)
const FELT_GRID_NUMBERS = [
  3, 6, 9, 12, 15, 18, 21, 24, 27, 30, 33, 36,
  2, 5, 8, 11, 14, 17, 20, 23, 26, 29, 32, 35,
  1, 4, 7, 10, 13, 16, 19, 22, 25, 28, 31, 34,
];

const COLUMN_BETS = [
  ["col3", "2:1", "Top Row (3–36)"],
  ["col2", "2:1", "Middle Row (2–35)"],
  ["col1", "2:1", "Bottom Row (1–34)"],
];

const DOZEN_BETS = [
  ["dozen1", "1st 12", "2:1"],
  ["dozen2", "2nd 12", "2:1"],
  ["dozen3", "3rd 12", "2:1"],
];

const OUTSIDE = [
  ["low", "1-18", "1:1"],
  ["even", "EVEN", "1:1"],
  ["red", "RED", "1:1"],
  ["black", "BLACK", "1:1"],
  ["odd", "ODD", "1:1"],
  ["high", "19-36", "1:1"],
];

const CHIPS = [10, 50, 100, 500];
const DIAMOND_CHIPS = [1, 2, 5, 10];

function keyOf(betType, number) {
  return betType === "number" ? `number:${number}` : betType;
}

function getWsUrl(mode, room) {
  const q = new URLSearchParams({
    token: getToken() || "",
    mode: mode || "public",
    room: room || "",
  });
  return wsUrl(`/api/ws/roulette?${q.toString()}`);
}

function EuropeanWheel({ spinning, result, rolling }) {
  const [wheelAngle, setWheelAngle] = useState(0);
  const [ballAngle, setBallAngle] = useState(0);
  const animRef = useRef({ wheel: 0, ball: 0 });
  const rafRef = useRef(0);

  useEffect(() => {
    cancelAnimationFrame(rafRef.current);
    if (spinning) {
      const tick = () => {
        animRef.current.wheel = (animRef.current.wheel + 1.35) % 360;
        animRef.current.ball = (animRef.current.ball - 3.6 + 360) % 360;
        setWheelAngle(animRef.current.wheel);
        setBallAngle(animRef.current.ball);
        rafRef.current = requestAnimationFrame(tick);
      };
      rafRef.current = requestAnimationFrame(tick);
      return () => cancelAnimationFrame(rafRef.current);
    }
    if (result != null) {
      const idx = WHEEL_ORDER.indexOf(result);
      if (idx >= 0) {
        const pocketDeg = (idx / 37) * 360;
        setWheelAngle(0);
        setBallAngle(pocketDeg);
        animRef.current.wheel = 0;
        animRef.current.ball = pocketDeg;
      }
    }
    return undefined;
  }, [spinning, result]);

  const sliceDeg = 360 / 37;
  const ballRad = spinning ? 82 : 66;
  const bx = 100 + Math.sin((ballAngle * Math.PI) / 180) * ballRad;
  const by = 100 - Math.cos((ballAngle * Math.PI) / 180) * ballRad;

  const displayNum = spinning ? rolling : result != null ? result : "—";
  const displayColor =
    displayNum === "—"
      ? ""
      : displayNum === 0
      ? "green"
      : RED.has(displayNum)
      ? "red"
      : "black";

  return (
    <div
      className={`eb-wheel ${spinning ? "spinning" : ""}`}
      style={{ width: 204, height: 204, position: "relative" }}
      data-testid="roulette-wheel"
    >
      <svg viewBox="0 0 200 200" style={{ width: "100%", height: "100%", display: "block" }}>
        <defs>
          <radialGradient id="rw-wood" cx="50%" cy="50%" r="50%">
            <stop offset="72%" stopColor="#3b1d0a" />
            <stop offset="92%" stopColor="#5c2d12" />
            <stop offset="100%" stopColor="#261105" />
          </radialGradient>
          <radialGradient id="rw-center" cx="38%" cy="32%" r="65%">
            <stop offset="0%" stopColor="#fde047" />
            <stop offset="55%" stopColor="#b45309" />
            <stop offset="100%" stopColor="#451a03" />
          </radialGradient>
        </defs>
        <circle cx="100" cy="100" r="98" fill="url(#rw-wood)" stroke="#d4af37" strokeWidth="3" />
        <circle cx="100" cy="100" r="84" fill="#111318" stroke="#ca8a04" strokeWidth="1.5" />

        <g transform={`rotate(${wheelAngle} 100 100)`}>
          {WHEEL_ORDER.map((num, idx) => {
            const a0 = ((idx - 0.5) * sliceDeg - 90) * (Math.PI / 180);
            const a1 = ((idx + 0.5) * sliceDeg - 90) * (Math.PI / 180);
            const rOut = 78;
            const rIn = 46;
            const x0o = 100 + Math.cos(a0) * rOut;
            const y0o = 100 + Math.sin(a0) * rOut;
            const x1o = 100 + Math.cos(a1) * rOut;
            const y1o = 100 + Math.sin(a1) * rOut;
            const x1i = 100 + Math.cos(a1) * rIn;
            const y1i = 100 + Math.sin(a1) * rIn;
            const x0i = 100 + Math.cos(a0) * rIn;
            const y0i = 100 + Math.sin(a0) * rIn;
            const fill = num === 0 ? "#0f763a" : RED.has(num) ? "#b91c1c" : "#111318";
            const midA = ((idx * sliceDeg - 90) * Math.PI) / 180;
            const tx = 100 + Math.cos(midA) * 67;
            const ty = 100 + Math.sin(midA) * 67;
            const hit = !spinning && result === num;
            return (
              <g key={num}>
                <path
                  d={`M ${x0o} ${y0o} A ${rOut} ${rOut} 0 0 1 ${x1o} ${y1o} L ${x1i} ${y1i} A ${rIn} ${rIn} 0 0 0 ${x0i} ${y0i} Z`}
                  fill={fill}
                  stroke={hit ? "#fde047" : "#d4af37"}
                  strokeWidth={hit ? "1.6" : "0.65"}
                />
                <text
                  x={tx}
                  y={ty}
                  fill="#ffffff"
                  fontSize="6.4"
                  fontWeight="700"
                  textAnchor="middle"
                  dominantBaseline="central"
                  transform={`rotate(${idx * sliceDeg} ${tx} ${ty})`}
                >
                  {num}
                </text>
              </g>
            );
          })}
          <circle cx="100" cy="100" r="46" fill="#090b10" stroke="#d4af37" strokeWidth="1.5" />
          {/* Brass turret spokes */}
          <line x1="64" y1="100" x2="136" y2="100" stroke="#d4af37" strokeWidth="2.5" opacity="0.55" />
          <line x1="100" y1="64" x2="100" y2="136" stroke="#d4af37" strokeWidth="2.5" opacity="0.55" />
        </g>

        {/* Ivory ball */}
        {(spinning || result != null) && (
          <circle cx={bx} cy={by} r="4.4" fill="#fefce8" stroke="#ca8a04" strokeWidth="0.9" />
        )}

        <circle cx="100" cy="100" r="29" fill="url(#rw-center)" stroke="#fde047" strokeWidth="1.8" />
        <circle cx="100" cy="100" r="24" fill="#0a0a0d" />
      </svg>

      <span
        className={`eb-wheel-num ${displayColor}`}
        style={{
          position: "absolute",
          inset: 0,
          display: "grid",
          placeItems: "center",
          pointerEvents: "none",
          fontSize: 30,
        }}
      >
        {displayNum}
      </span>
    </div>
  );
}

export default function Roulette({ onLogin, initialMultiplayer = false }) {
  const { user, setUser, skinItem } = useAuth();
  const tableStyle = swatchCss(skinItem("table", "table_default"));

  const [mode, setMode] = useState(initialMultiplayer ? "multi" : "solo");
  const [chipCurrency, setChipCurrency] = useState("coins"); // "coins" | "diamonds"
  const [selectedChip, setSelectedChip] = useState(50);
  const [selectedDiamondChip, setSelectedDiamondChip] = useState(1);
  const [draggingChip, setDraggingChip] = useState(null);
  const [dropTarget, setDropTarget] = useState(null);

  // Solo bet stack + last round bets for Rebet
  const [soloActions, setSoloActions] = useState([]);
  const [lastSoloActions, setLastSoloActions] = useState([]);

  const [spinning, setSpinning] = useState(false);
  const [result, setResult] = useState(null);
  const [rolling, setRolling] = useState(0);
  const [msg, setMsg] = useState("");
  const [xpNote, setXpNote] = useState("");
  const [err, setErr] = useState("");
  const [history, setHistory] = useState([]);

  // Multiplayer WebSocket table state
  const wsRef = useRef(null);
  const [mpStatus, setMpStatus] = useState("disconnected"); // disconnected | connecting | connected
  const [mpRoomInput, setMpRoomInput] = useState("");
  const [mpTable, setMpTable] = useState(null);
  const [mpYouUid, setMpYouUid] = useState(null);
  const [countdownSec, setCountdownSec] = useState(0);

  const isActiveSpin = spinning || (mode === "multi" && mpTable?.phase === "spinning");
  useGameActivity("roulette", Boolean(isActiveSpin));

  // Countdown tick for multiplayer table
  useEffect(() => {
    const endsAt = mpTable?.countdownEndsAt;
    if (!endsAt) {
      setCountdownSec(0);
      return;
    }
    const update = () => {
      setCountdownSec(Math.max(0, Math.ceil((endsAt - Date.now()) / 1000)));
    };
    update();
    const id = setInterval(update, 250);
    return () => clearInterval(id);
  }, [mpTable?.countdownEndsAt]);

  const disconnectMp = useCallback(() => {
    const ws = wsRef.current;
    wsRef.current = null;
    if (ws) {
      try {
        ws.close();
      } catch {
        // noop
      }
    }
    setMpStatus("disconnected");
    setMpTable(null);
  }, []);

  const connectMp = useCallback(
    (connMode = "public", room = "") => {
      if (!user) {
        onLogin?.();
        return;
      }
      disconnectMp();
      setErr("");
      setMsg("");
      setXpNote("");
      setMpStatus("connecting");
      const ws = new WebSocket(getWsUrl(connMode, room));
      wsRef.current = ws;

      let spinAnim = null;
      const keepalive = setInterval(() => {
        if (ws.readyState === WebSocket.OPEN) {
          ws.send(JSON.stringify({ type: "ping" }));
        }
      }, 24000);

      ws.onopen = () => {
        setMpStatus("connected");
      };

      ws.onmessage = (ev) => {
        let data;
        try {
          data = JSON.parse(ev.data);
        } catch {
          return;
        }
        if (data.type === "error") {
          setErr(data.message || "table error");
          return;
        }
        if (data.type === "joined") {
          setMpYouUid(data.you_uid);
          if (data.user) setUser(data.user);
          if (data.table) {
            setMpTable(data.table);
            setHistory(data.table.history || []);
          }
          return;
        }
        if (data.type === "user_sync" && data.user) {
          setUser(data.user);
          return;
        }
        if (data.type === "table_state" && data.table) {
          setMpTable(data.table);
          if (data.you_uid) setMpYouUid(data.you_uid);
          if (Array.isArray(data.table.history)) setHistory(data.table.history);
          return;
        }
        if (data.type === "spin_start") {
          setSpinning(true);
          setResult(null);
          setMsg("WHEEL SPINNING...");
          setXpNote("");
          setErr("");
          if (data.table) setMpTable(data.table);
          clearInterval(spinAnim);
          spinAnim = setInterval(() => setRolling(Math.floor(Math.random() * 37)), 110);
          return;
        }
        if (data.type === "spin_settled") {
          clearInterval(spinAnim);
          setSpinning(false);
          setRolling(data.result);
          setResult({
            result: data.result,
            colour: data.colour,
            won: (data.you?.net ?? 0) > 0,
            delta: data.you?.net ?? 0,
          });
          if (data.table) {
            setMpTable(data.table);
            if (Array.isArray(data.table.history)) setHistory(data.table.history);
          }
          if (data.you?.user) setUser(data.you.user);
          if (data.you && (data.you.totalStake > 0 || (data.you.diamondStake || 0) > 0)) {
            const cNet = data.you.net || 0;
            const dNet = data.you.diamondNet || 0;
            const parts = [];
            if (data.you.totalStake > 0) {
              parts.push(cNet > 0 ? `+${cNet} coins` : cNet === 0 ? `0 coins` : `${cNet} coins`);
            }
            if ((data.you.diamondStake || 0) > 0) {
              parts.push(dNet > 0 ? `+${dNet} diamonds` : dNet === 0 ? `0 diamonds` : `${dNet} diamonds`);
            }
            const wonAny = cNet > 0 || dNet > 0;
            const lostAll = !wonAny && (cNet < 0 || dNet < 0);
            setMsg(
              wonAny
                ? `WIN! ${parts.join(" · ")}`
                : lostAll
                ? `lost ${parts.join(" · ")} (${data.result})`
                : `PUSH (${data.result})`
            );
            setResult({
              result: data.result,
              colour: data.colour,
              won: wonAny,
              delta: cNet,
              diamond_delta: dNet,
            });
            if (data.you.xpAwarded > 0) {
              setXpNote(
                data.you.levelUp
                  ? `+${data.you.xpAwarded} XP · LEVEL UP! LV.${data.you.newLevel}`
                  : `+${data.you.xpAwarded} XP`
              );
            }
          } else {
            setMsg(`LANDED ON ${data.result} ${String(data.colour).toUpperCase()}`);
          }
        }
      };

      ws.onclose = () => {
        clearInterval(keepalive);
        clearInterval(spinAnim);
        setSpinning(false);
        if (wsRef.current === ws) {
          wsRef.current = null;
          setMpStatus("disconnected");
        }
      };
    },
    [disconnectMp, onLogin, setUser, user]
  );

  useEffect(() => {
    if (mode === "multi" && user && mpStatus === "disconnected" && !wsRef.current) {
      connectMp("public", "");
    }
    if (mode === "solo") {
      disconnectMp();
    }
  }, [mode, user, mpStatus, connectMp, disconnectMp]);

  useEffect(() => () => disconnectMp(), [disconnectMp]);

  const myMpSeat = useMemo(
    () => mpTable?.players?.find((p) => p.uid === mpYouUid) || null,
    [mpTable, mpYouUid]
  );

  // Aggregate chips per bet spot & currency for MY chips
  const myBetsList = useMemo(() => {
    const map = new Map();
    const source = mode === "multi" ? myMpSeat?.bets || [] : soloActions;
    for (const a of source) {
      const cur = a.currency === "diamonds" ? "diamonds" : "coins";
      const mapKey = `${cur}:${a.key}`;
      const existing = map.get(mapKey);
      if (existing) existing.amount += a.amount;
      else map.set(mapKey, { ...a, currency: cur });
    }
    return [...map.values()];
  }, [mode, myMpSeat, soloActions]);

  const myBetsMap = useMemo(() => {
    const map = new Map();
    for (const b of myBetsList) {
      const entry = map.get(b.key) || { coins: 0, diamonds: 0 };
      if (b.currency === "diamonds") entry.diamonds += b.amount;
      else entry.coins += b.amount;
      map.set(b.key, entry);
    }
    return map;
  }, [myBetsList]);

  // Other multiplayer players' chips grouped by key
  const otherBetsByKey = useMemo(() => {
    const map = new Map();
    if (mode !== "multi" || !mpTable?.allBets) return map;
    for (const b of mpTable.allBets) {
      if (b.uid === mpYouUid) continue;
      const arr = map.get(b.key) || [];
      arr.push(b);
      map.set(b.key, arr);
    }
    return map;
  }, [mode, mpTable, mpYouUid]);

  const { totalCoinStake, totalDiamondStake } = useMemo(() => {
    let coins = 0;
    let diamonds = 0;
    for (const b of myBetsList) {
      if (b.currency === "diamonds") diamonds += b.amount;
      else coins += b.amount;
    }
    return { totalCoinStake: coins, totalDiamondStake: diamonds };
  }, [myBetsList]);

  const hasAnyBet = totalCoinStake > 0 || totalDiamondStake > 0;

  if (!user) {
    return (
      <div className="eb-locked" data-testid="roulette-locked">
        <div className="eb-ov-title">ROULETTE</div>
        <p>you need an account to play with coins — drag chips onto the European table or join a multiplayer table.</p>
        <button className="eb-btn" onClick={onLogin} data-testid="roulette-login">
          <LogIn size={14} /> LOG IN / SIGN UP
        </button>
      </div>
    );
  }

  const placeChipOn = (betType, number = null, chipVal = null, overrideCurrency = null) => {
    setErr("");
    const cur = overrideCurrency || chipCurrency;
    const rawVal = chipVal != null ? chipVal : cur === "diamonds" ? selectedDiamondChip : selectedChip;
    const amt = Math.floor(Number(rawVal));
    if (cur === "diamonds") {
      if (!Number.isFinite(amt) || amt < 1 || amt > 25) {
        setErr("diamond chip must be between 1 and 25 diamonds");
        return;
      }
    } else {
      if (!Number.isFinite(amt) || amt < 10 || amt > 1000) {
        setErr("chip must be between 10 and 1000 coins");
        return;
      }
    }

    if (mode === "multi") {
      const ws = wsRef.current;
      if (!ws || ws.readyState !== WebSocket.OPEN) {
        setErr("connect to a multiplayer table first");
        return;
      }
      ws.send(JSON.stringify({ type: "place_bet", bet_type: betType, number, amount: amt, currency: cur }));
      return;
    }

    if (spinning) return;
    const key = keyOf(betType, betType === "number" ? number : null);
    const spot = myBetsMap.get(key) || { coins: 0, diamonds: 0 };

    if (cur === "diamonds") {
      if (totalDiamondStake + amt > 50) {
        setErr("max total diamond wager per spin is 50 diamonds");
        return;
      }
      if ((user.diamonds || 0) < totalDiamondStake + amt) {
        setErr("not enough diamonds for another diamond chip");
        return;
      }
      if (spot.diamonds + amt > 25) {
        setErr("max 25 diamonds on a single spot");
        return;
      }
    } else {
      if (totalCoinStake + amt > 2500) {
        setErr("max total wager per spin is 2500 coins");
        return;
      }
      if (user.coins < totalCoinStake + amt) {
        setErr("not enough coins for another chip");
        return;
      }
      if (spot.coins + amt > 1000) {
        setErr("max 1000 coins on a single spot");
        return;
      }
    }

    setSoloActions((prev) => [
      ...prev,
      { key, bet_type: betType, number: betType === "number" ? number : null, amount: amt, currency: cur },
    ]);
  };

  const removeSpotSolo = (key) => {
    if (mode !== "solo" || spinning) return;
    setSoloActions((prev) => prev.filter((a) => a.key !== key));
  };

  const undoBet = () => {
    setErr("");
    if (mode === "multi") {
      wsRef.current?.send(JSON.stringify({ type: "undo_bet" }));
      return;
    }
    if (spinning) return;
    setSoloActions((prev) => prev.slice(0, -1));
  };

  const clearBets = () => {
    setErr("");
    if (mode === "multi") {
      wsRef.current?.send(JSON.stringify({ type: "clear_bets" }));
      return;
    }
    if (spinning) return;
    setSoloActions([]);
  };

  const rebetSolo = () => {
    if (mode !== "solo" || spinning || lastSoloActions.length === 0) return;
    const cSum = lastSoloActions.filter((a) => a.currency !== "diamonds").reduce((s, a) => s + a.amount, 0);
    const dSum = lastSoloActions.filter((a) => a.currency === "diamonds").reduce((s, a) => s + a.amount, 0);
    if (user.coins < cSum) {
      setErr("not enough coins to rebet");
      return;
    }
    if ((user.diamonds || 0) < dSum) {
      setErr("not enough diamonds to rebet");
      return;
    }
    setErr("");
    setSoloActions(lastSoloActions);
  };

  const doubleBetsSolo = () => {
    if (mode !== "solo" || spinning || soloActions.length === 0) return;
    const nextCoins = totalCoinStake * 2;
    const nextDiamonds = totalDiamondStake * 2;
    if (nextCoins > 2500) {
      setErr("doubling exceeds 2500 coin table max");
      return;
    }
    if (nextDiamonds > 50) {
      setErr("doubling exceeds 50 diamond table max");
      return;
    }
    if (user.coins < nextCoins) {
      setErr("not enough coins to double bets");
      return;
    }
    if ((user.diamonds || 0) < nextDiamonds) {
      setErr("not enough diamonds to double bets");
      return;
    }
    setErr("");
    setSoloActions((prev) => [...prev, ...prev]);
  };

  const spin = async () => {
    setErr("");
    if (mode === "multi") {
      wsRef.current?.send(JSON.stringify({ type: "spin_now" }));
      return;
    }

    if (spinning) return;
    if (myBetsList.length === 0) {
      setErr("drag or click a bet spot on the table first");
      return;
    }

    setLastSoloActions(soloActions);
    setMsg("");
    setXpNote("");
    setSpinning(true);
    setResult(null);

    const anim = setInterval(() => setRolling(Math.floor(Math.random() * 37)), 110);
    try {
      const d = await api("/roulette/spin", {
        method: "POST",
        body: {
          bets: myBetsList.map((b) => ({
            bet_type: b.bet_type,
            number: b.number,
            amount: b.amount,
            currency: b.currency || "coins",
          })),
        },
      });
      await new Promise((r) => setTimeout(r, 2400));
      clearInterval(anim);
      setRolling(d.result);
      setResult(d);
      setUser(d.user);
      setHistory((h) => [{ n: d.result, c: d.colour }, ...h].slice(0, 14));
      const parts = [];
      if ((d.total_stake || 0) > 0) {
        parts.push(d.coin_delta > 0 ? `+${d.coin_delta} coins` : d.coin_delta === 0 ? "0 coins" : `${d.coin_delta} coins`);
      }
      if ((d.diamond_stake || 0) > 0) {
        parts.push(
          d.diamond_delta > 0
            ? `+${d.diamond_delta} diamonds`
            : d.diamond_delta === 0
            ? "0 diamonds"
            : `${d.diamond_delta} diamonds`
        );
      }
      setMsg(
        d.won
          ? `WIN! ${parts.join(" · ")}`
          : d.coin_delta === 0 && d.diamond_delta === 0
          ? `PUSH (${d.result})`
          : `lost ${parts.join(" · ")}`
      );
      if (d.xp_awarded > 0) {
        setXpNote(
          d.level_up ? `+${d.xp_awarded} XP · LEVEL UP! LV.${d.new_level}` : `+${d.xp_awarded} XP`
        );
      }
    } catch (e) {
      clearInterval(anim);
      setErr(e.message);
    }
    setSpinning(false);
  };

  const dragHandlers = (betType, number = null) => {
    const k = keyOf(betType, number);
    return {
      onDragOver: (e) => {
        e.preventDefault();
        e.dataTransfer.dropEffect = "copy";
        if (dropTarget !== k) setDropTarget(k);
      },
      onDragLeave: () => {
        if (dropTarget === k) setDropTarget(null);
      },
      onDrop: (e) => {
        e.preventDefault();
        setDropTarget(null);
        const raw = e.dataTransfer.getData("text/plain");
        let val = null;
        let cur = chipCurrency;
        if (raw && raw.includes(":")) {
          const [rc, rv] = raw.split(":");
          cur = rc === "diamonds" ? "diamonds" : "coins";
          val = Number(rv);
        } else {
          val = Number(raw) || draggingChip;
        }
        setDraggingChip(null);
        placeChipOn(betType, number, val, cur);
      },
      onContextMenu: (e) => {
        e.preventDefault();
        removeSpotSolo(k);
      },
    };
  };

  const renderCellBadges = (betKey) => {
    const mine = myBetsMap.get(betKey);
    const others = otherBetsByKey.get(betKey);
    return (
      <>
        {mine && mine.coins > 0 && <span className="eb-chip-stack">{mine.coins}</span>}
        {mine && mine.diamonds > 0 && (
          <span className="eb-chip-stack diamond" title={`${mine.diamonds} diamonds`}>
            ◆{mine.diamonds}
          </span>
        )}
        {others && others.length > 0 && (
          <span className="eb-other-chips">
            {others.map((o) => (
              <span
                key={`${o.uid}:${o.currency || "coins"}`}
                className="eb-other-chip-dot"
                style={{
                  background: o.currency === "diamonds" ? "#22d3ee" : o.seatColor,
                  borderRadius: o.currency === "diamonds" ? "3px" : "50%",
                }}
                title={`${o.username}: ${o.amount} ${o.currency === "diamonds" ? "diamonds" : "coins"}`}
              />
            ))}
          </span>
        )}
      </>
    );
  };

  const winningResult = !spinning && result ? result.result : null;
  const activeBetSummary = myBetsList
    .map(
      (b) =>
        `${b.bet_type === "number" ? `#${b.number}` : b.bet_type.toUpperCase()} (${b.amount}${
          b.currency === "diamonds" ? "◆" : "c"
        })`
    )
    .join(" · ");

  return (
    <div className="eb-roulette" data-testid="game-roulette">
      <div className="eb-roulette-main" style={tableStyle}>
        {/* Mode Switcher: Solo vs Multiplayer Live Table */}
        <div className="flex flex-wrap items-center justify-between gap-2 w-full">
          <div className="flex flex-wrap gap-2">
            <button
              className={`eb-toggle ${mode === "solo" ? "on" : ""}`}
              onClick={() => setMode("solo")}
              data-testid="roulette-mode-solo"
            >
              SOLO TABLE
            </button>
            <button
              className={`eb-toggle ${mode === "multi" ? "on" : ""}`}
              onClick={() => setMode("multi")}
              data-testid="roulette-mode-multi"
            >
              <Users size={13} /> MULTIPLAYER TABLE
            </button>
          </div>

          {mode === "multi" && mpTable && (
            <div className="flex flex-wrap items-center gap-2 text-xs font-mono">
              <span
                className="px-2 py-1 border border-[var(--eb-cyan)] bg-black/50 text-[var(--eb-cyan)]"
                data-testid="roulette-room-badge"
              >
                TABLE: <b>{mpTable.code}</b> · {mpTable.players.length}/8 SEATS
              </span>
              {countdownSec > 0 && mpTable.phase === "betting" && (
                <span className="px-2 py-1 border border-[var(--eb-lime)] bg-black/70 text-[var(--eb-lime)] font-bold">
                  SPIN IN {countdownSec}s
                </span>
              )}
            </div>
          )}
        </div>

        {/* Multiplayer Controls & Live Player Seats */}
        {mode === "multi" && (
          <div className="w-full space-y-2 border border-white/15 bg-black/45 p-2.5 rounded">
            <div className="flex flex-wrap items-center gap-2">
              <button
                className="eb-btn eb-btn-sm"
                onClick={() => connectMp("public", "")}
                data-testid="roulette-mp-public"
              >
                PUBLIC TABLE
              </button>
              <button
                className="eb-toggle"
                onClick={() => connectMp("private", "")}
                data-testid="roulette-mp-create"
              >
                <Copy size={12} /> NEW PRIVATE TABLE
              </button>
              <div className="flex items-center gap-1.5">
                <input
                  className="eb-field eb-field-sm"
                  style={{ width: 92 }}
                  placeholder="CODE"
                  value={mpRoomInput}
                  onChange={(e) => setMpRoomInput(e.target.value.toUpperCase().slice(0, 6))}
                  data-testid="roulette-mp-code"
                />
                <button
                  className="eb-toggle"
                  onClick={() => mpRoomInput.trim() && connectMp("private", mpRoomInput.trim())}
                  data-testid="roulette-mp-join"
                >
                  JOIN
                </button>
              </div>
            </div>

            {mpTable?.players && (
              <div className="flex flex-wrap gap-1.5" data-testid="roulette-seats">
                {mpTable.players.map((p) => (
                  <div
                    key={p.uid}
                    className="flex items-center gap-1.5 px-2 py-1 rounded border text-[11px] font-mono bg-black/60"
                    style={{
                      borderColor: p.uid === mpYouUid ? "var(--eb-lime)" : "rgba(255,255,255,0.2)",
                    }}
                  >
                    <span
                      className="w-2.5 h-2.5 rounded-full inline-block shrink-0"
                      style={{ background: p.seatColor }}
                    />
                    <AvatarIcon name={p.avatar} size={14} />
                    <b className="text-white">{p.username}</b>
                    <span className="text-[var(--eb-cyan)]">{p.totalBet}c</span>
                    {(p.totalDiamondBet || 0) > 0 && (
                      <span className="text-cyan-300 font-bold">◆{p.totalDiamondBet}</span>
                    )}
                    {p.ready && <Check size={11} className="text-[var(--eb-lime)]" />}
                    {(p.lastNet !== 0 || (p.lastDiamondNet || 0) !== 0) && mpTable.phase === "result" && (
                      <span style={{ color: p.lastNet + (p.lastDiamondNet || 0) > 0 ? "var(--eb-lime)" : "#fca5a5" }}>
                        {p.lastNet !== 0 ? `${p.lastNet > 0 ? "+" : ""}${p.lastNet}c` : ""}
                        {(p.lastDiamondNet || 0) !== 0
                          ? ` ${p.lastDiamondNet > 0 ? "+" : ""}${p.lastDiamondNet}◆`
                          : ""}
                      </span>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Wheel + Result + History */}
        <div className="eb-roulette-top">
          <EuropeanWheel spinning={spinning} result={result?.result ?? null} rolling={rolling} />
          <div className="flex flex-col items-center gap-2 max-w-[300px]">
            <div className="text-xs font-mono text-white/80 text-center">
              Drag a casino chip onto any spot — or tap a chip, then click numbers, dozens, columns, or outside bets.
            </div>
            {msg && (
              <div className={`eb-roulette-msg ${result?.won ? "win" : ""}`} data-testid="roulette-msg">
                {msg}
              </div>
            )}
            {xpNote && (
              <div className="text-xs font-mono flex items-center gap-1" style={{ color: "var(--eb-cyan)" }}>
                <Sparkles size={12} /> {xpNote}
              </div>
            )}
            {err && (
              <div className="eb-err" data-testid="roulette-err">
                {err}
              </div>
            )}
            <div className="eb-history" data-testid="roulette-history">
              {history.map((h, i) => (
                <span key={i} className={`eb-hist ${h.c}`}>
                  {h.n}
                </span>
              ))}
            </div>
          </div>
        </div>

        {/* Authentic European Felt Table */}
        <div className="eb-casino-table">
          <div className="eb-casino-grid-wrap">
            {/* Tall Green 0 */}
            <button
              className={`eb-num green zero-tall ${myBetsMap.has("number:0") ? "on" : ""} ${
                dropTarget === "number:0" ? "drop-over" : ""
              } ${winningResult === 0 ? "winning" : ""}`}
              onClick={() => placeChipOn("number", 0)}
              data-testid="roulette-num-0"
              {...dragHandlers("number", 0)}
            >
              0{renderCellBadges("number:0")}
            </button>

            {/* 3x12 European Felt Number Grid */}
            <div className="eb-num-grid" data-testid="roulette-numbers">
              {FELT_GRID_NUMBERS.map((n) => {
                const k = `number:${n}`;
                return (
                  <button
                    key={n}
                    className={`eb-num ${RED.has(n) ? "red" : "black"} ${myBetsMap.has(k) ? "on" : ""} ${
                      dropTarget === k ? "drop-over" : ""
                    } ${winningResult === n ? "winning" : ""}`}
                    onClick={() => placeChipOn("number", n)}
                    data-testid={`roulette-num-${n}`}
                    {...dragHandlers("number", n)}
                  >
                    {n}
                    {renderCellBadges(k)}
                  </button>
                );
              })}
            </div>

            {/* 2:1 Column Bets */}
            <div className="eb-casino-col-bets">
              {COLUMN_BETS.map(([id, label, tip]) => (
                <button
                  key={id}
                  title={tip}
                  className={`eb-table-cell ${myBetsMap.has(id) ? "on" : ""} ${
                    dropTarget === id ? "drop-over" : ""
                  }`}
                  onClick={() => placeChipOn(id)}
                  data-testid={`roulette-bet-${id}`}
                  {...dragHandlers(id)}
                >
                  {label}
                  {renderCellBadges(id)}
                </button>
              ))}
            </div>
          </div>

          {/* 1st / 2nd / 3rd 12 Dozens */}
          <div className="eb-outside-dozens">
            {DOZEN_BETS.map(([id, label, pay]) => (
              <button
                key={id}
                className={`eb-table-cell ${myBetsMap.has(id) ? "on" : ""} ${
                  dropTarget === id ? "drop-over" : ""
                }`}
                onClick={() => placeChipOn(id)}
                data-testid={`roulette-bet-${id}`}
                {...dragHandlers(id)}
              >
                {label} <small className="ml-1 opacity-70 text-[10px]">{pay}</small>
                {renderCellBadges(id)}
              </button>
            ))}
          </div>

          {/* 1-18, EVEN, RED, BLACK, ODD, 19-36 */}
          <div className="eb-outside" data-testid="roulette-outside">
            {OUTSIDE.map(([id, label, pay]) => (
              <button
                key={id}
                className={`eb-table-cell ${id === "red" ? "bg-[#9e1b1b]" : id === "black" ? "bg-[#14161a]" : ""} ${
                  myBetsMap.has(id) ? "on" : ""
                } ${dropTarget === id ? "drop-over" : ""}`}
                onClick={() => placeChipOn(id)}
                data-testid={`roulette-bet-${id}`}
                {...dragHandlers(id)}
              >
                {label} <small>{pay}</small>
                {renderCellBadges(id)}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Right Betting Rack & Draggable Chips */}
      <aside className="eb-roulette-side">
        <div className="flex flex-col gap-1.5">
          <div className="eb-acc-coins">
            <Coins size={18} /> <b data-testid="roulette-coins">{user.coins}</b> coins
          </div>
          <div className="eb-acc-coins" style={{ color: "#67e8f9", borderColor: "rgba(34,211,238,0.45)" }}>
            <Gem size={17} /> <b data-testid="roulette-diamonds">{user.diamonds || 0}</b> diamonds
          </div>
        </div>

        <div className="eb-bet-label">
          TABLE STAKE:{" "}
          <b>{totalCoinStake}</b> coins
          {totalDiamondStake > 0 && (
            <span className="ml-1.5 text-cyan-300 font-bold">+ ◆{totalDiamondStake}</span>
          )}
          <div className="text-[11px] text-[var(--eb-dim)] mt-1 break-words">
            {activeBetSummary || "No chips placed — drag a chip onto any spot!"}
          </div>
        </div>

        {/* Chip Currency Switcher */}
        <div className="grid grid-cols-2 gap-1.5">
          <button
            type="button"
            className={`eb-toggle justify-center ${chipCurrency === "coins" ? "on" : ""}`}
            onClick={() => setChipCurrency("coins")}
            data-testid="roulette-currency-coins"
          >
            <Coins size={12} /> COINS
          </button>
          <button
            type="button"
            className={`eb-toggle justify-center ${chipCurrency === "diamonds" ? "on" : ""}`}
            style={
              chipCurrency === "diamonds"
                ? { borderColor: "#22d3ee", color: "#67e8f9", boxShadow: "0 0 10px rgba(34,211,238,0.35)" }
                : undefined
            }
            onClick={() => setChipCurrency("diamonds")}
            data-testid="roulette-currency-diamonds"
          >
            <Gem size={12} /> DIAMONDS
          </button>
        </div>

        <div
          className="text-[10px] font-mono tracking-wider"
          style={{ color: chipCurrency === "diamonds" ? "#67e8f9" : "var(--eb-cyan)" }}
        >
          {chipCurrency === "diamonds" ? "SPECIAL DIAMOND CHIPS (DRAG OR TAP)" : "DRAG OR SELECT CHIP"}
        </div>

        {chipCurrency === "coins" ? (
          <div className="eb-chip-tray">
            {CHIPS.map((c) => (
              <button
                key={c}
                type="button"
                draggable
                onDragStart={(e) => {
                  setSelectedChip(c);
                  setDraggingChip(c);
                  e.dataTransfer.setData("text/plain", `coins:${c}`);
                  e.dataTransfer.effectAllowed = "copy";
                }}
                onDragEnd={() => {
                  setDraggingChip(null);
                  setDropTarget(null);
                }}
                className={`eb-casino-chip c-${c} ${Number(selectedChip) === c ? "on" : ""}`}
                onClick={() => setSelectedChip(c)}
                data-testid={`chip-${c}`}
                title={`Drag ${c} coin chip onto table or click to select`}
              >
                {c}
              </button>
            ))}
          </div>
        ) : (
          <div className="eb-chip-tray">
            {DIAMOND_CHIPS.map((d) => (
              <button
                key={d}
                type="button"
                draggable
                onDragStart={(e) => {
                  setSelectedDiamondChip(d);
                  setDraggingChip(d);
                  e.dataTransfer.setData("text/plain", `diamonds:${d}`);
                  e.dataTransfer.effectAllowed = "copy";
                }}
                onDragEnd={() => {
                  setDraggingChip(null);
                  setDropTarget(null);
                }}
                className={`eb-casino-chip diamond d-${d} ${Number(selectedDiamondChip) === d ? "on" : ""}`}
                onClick={() => setSelectedDiamondChip(d)}
                data-testid={`diamond-chip-${d}`}
                title={`Drag ${d} diamond chip onto table or click to select`}
              >
                <span className="flex flex-col items-center leading-none">
                  <Gem size={11} />
                  <span>{d}</span>
                </span>
              </button>
            ))}
          </div>
        )}

        {chipCurrency === "coins" ? (
          <input
            className="eb-field eb-field-sm"
            type="number"
            min="10"
            max="1000"
            value={selectedChip}
            onChange={(e) => setSelectedChip(e.target.value)}
            data-testid="roulette-amount"
          />
        ) : (
          <input
            className="eb-field eb-field-sm"
            type="number"
            min="1"
            max="25"
            value={selectedDiamondChip}
            onChange={(e) => setSelectedDiamondChip(e.target.value)}
            style={{ borderColor: "rgba(34,211,238,0.6)", color: "#67e8f9" }}
            data-testid="roulette-diamond-amount"
          />
        )}

        <div className="grid grid-cols-2 gap-1.5">
          <button
            className="eb-toggle"
            onClick={undoBet}
            disabled={spinning || !hasAnyBet}
            data-testid="roulette-undo"
          >
            <Undo2 size={12} /> UNDO
          </button>
          <button
            className="eb-toggle"
            onClick={clearBets}
            disabled={spinning || !hasAnyBet}
            data-testid="roulette-clear"
          >
            <Trash2 size={12} /> CLEAR
          </button>
          {mode === "solo" && (
            <>
              <button
                className="eb-toggle"
                onClick={rebetSolo}
                disabled={spinning || lastSoloActions.length === 0}
                data-testid="roulette-rebet"
              >
                <RotateCcw size={12} /> REBET
              </button>
              <button
                className="eb-toggle"
                onClick={doubleBetsSolo}
                disabled={spinning || !hasAnyBet}
                data-testid="roulette-double"
              >
                2× BET
              </button>
            </>
          )}
        </div>

        <button
          className="eb-btn eb-btn-big"
          onClick={spin}
          disabled={spinning || (mode === "solo" && !hasAnyBet) || (mode === "multi" && mpTable?.phase !== "betting")}
          data-testid="roulette-spin"
        >
          {spinning
            ? "SPINNING..."
            : mode === "multi"
            ? myMpSeat?.ready
              ? "READY ✓ (WAITING)"
              : "READY / SPIN NOW"
            : "SPIN"}
        </button>
        <p className="eb-muted">
          right-click a spot in solo to remove it · coins: 10–1000/spot (2500 max) · diamonds: 1–25/spot (50 max) · earn XP every spin.
        </p>
      </aside>
    </div>
  );
}
