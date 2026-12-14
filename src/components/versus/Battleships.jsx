import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Ship, Shuffle, Check, RotateCw, Coins, Trophy, Bot, X, Crosshair, Flame } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { useVersus } from "@/hooks/useVersus";
import { swatchCss } from "@/lib/skins";
import Lobby from "@/components/versus/Lobby";

const GRID = 10;
const SIZES = [5, 4, 3, 3, 2];
const NAMES = ["CARRIER", "BATTLESHIP", "CRUISER", "SUBMARINE", "PATROL"];
const COLS = ["A", "B", "C", "D", "E", "F", "G", "H", "I", "J"];
const key = (x, y) => `${x},${y}`;

function layoutCells(x, y, size, horiz) {
  if (x < 0 || y < 0) return null;
  const cells = [];
  for (let i = 0; i < size; i++) {
    const cx = horiz ? x + i : x;
    const cy = horiz ? y : y + i;
    if (cx >= GRID || cy >= GRID || cx < 0 || cy < 0) return null;
    cells.push(key(cx, cy));
  }
  return cells;
}

function findFitOffset(x, y, size, horiz, occupiedSet) {
  // Try exact coordinate first, then nudge back toward board edge if near boundary
  const maxX = horiz ? GRID - size : GRID - 1;
  const maxY = horiz ? GRID - 1 : GRID - size;
  const clampedX = Math.max(0, Math.min(x, maxX));
  const clampedY = Math.max(0, Math.min(y, maxY));
  const exact = layoutCells(x, y, size, horiz);
  if (exact && !exact.some((c) => occupiedSet.has(c))) return { x, y, cells: exact };
  const clamped = layoutCells(clampedX, clampedY, size, horiz);
  if (clamped && !clamped.some((c) => occupiedSet.has(c))) return { x: clampedX, y: clampedY, cells: clamped };
  return null;
}

function randomPlacements() {
  const used = new Set();
  const placed = [];
  SIZES.forEach((size, index) => {
    for (;;) {
      const horiz = Math.random() < 0.5;
      const x = Math.floor(Math.random() * (GRID - (horiz ? size - 1 : 0)));
      const y = Math.floor(Math.random() * (GRID - (horiz ? 0 : size - 1)));
      const cells = layoutCells(x, y, size, horiz);
      if (!cells || cells.some((c) => used.has(c))) continue;
      cells.forEach((c) => used.add(c));
      placed.push({ index, name: NAMES[index], size, x, y, horiz, cells });
      break;
    }
  });
  return placed;
}

function ShipGraphic({ index, size, horiz = true, ghost = false, invalid = false, damaged = false }) {
  const w = size * 100;
  const h = 100;
  const vb = horiz ? `0 0 ${w} ${h}` : `0 0 ${h} ${w}`;
  const hullFill = invalid
    ? "#ff2f6d"
    : damaged
    ? "#7c2d3b"
    : index === 3
    ? "#1e3a4c"
    : "#3b4c5e";
  const hullTrim = invalid
    ? "#ffa6c1"
    : ghost
    ? "#b6ff00"
    : index === 0
    ? "#00e5ff"
    : index === 1
    ? "#b6ff00"
    : index === 2
    ? "#38bdf8"
    : index === 3
    ? "#22d3ee"
    : "#a3e635";
  const deckFill = invalid ? "#58162c" : index === 3 ? "#132938" : "#253241";

  const renderHorizontal = () => {
    if (index === 0) {
      // Aircraft Carrier (5)
      return (
        <g>
          {/* Wake */}
          <path d="M 18 32 Q 4 50 18 68" fill="none" stroke="rgba(255,255,255,0.28)" strokeWidth="4" strokeLinecap="round" />
          {/* Hull */}
          <path
            d="M 22 22 L 430 14 L 486 30 L 490 50 L 486 70 L 430 86 L 22 78 Q 10 50 22 22 Z"
            fill={hullFill}
            stroke={hullTrim}
            strokeWidth="4"
          />
          {/* Angled Flight Deck */}
          <path
            d="M 32 26 L 424 19 L 474 34 L 476 66 L 424 81 L 32 74 Z"
            fill={deckFill}
          />
          {/* Runway Centerline & Markings */}
          <line x1="48" y1="54" x2="452" y2="42" stroke="#f8fafc" strokeWidth="3" strokeDasharray="16 12" opacity="0.85" />
          <line x1="65" y1="31" x2="425" y2="25" stroke={hullTrim} strokeWidth="2.5" opacity="0.7" />
          <line x1="65" y1="69" x2="425" y2="75" stroke={hullTrim} strokeWidth="2.5" opacity="0.7" />
          {/* Arresting wires & Catapult */}
          <line x1="105" y1="30" x2="105" y2="70" stroke="#94a3b8" strokeWidth="2.5" />
          <line x1="122" y1="30" x2="122" y2="70" stroke="#94a3b8" strokeWidth="2.5" />
          {/* Starboard Island Tower */}
          <rect x="215" y="14" width="76" height="22" rx="4" fill="#64748b" stroke="#0f172a" strokeWidth="3" />
          <rect x="234" y="18" width="32" height="12" rx="2" fill="#0f172a" />
          <circle cx="276" cy="24" r="4" fill={hullTrim} />
          {/* Parked deck jets */}
          <polygon points="340,62 358,56 355,68" fill="#cbd5e1" />
          <polygon points="376,62 394,56 391,68" fill="#cbd5e1" />
        </g>
      );
    }
    if (index === 1) {
      // Battleship (4)
      return (
        <g>
          <path d="M 16 34 Q 3 50 16 66" fill="none" stroke="rgba(255,255,255,0.28)" strokeWidth="4" strokeLinecap="round" />
          {/* Heavy Armored Hull */}
          <path
            d="M 18 26 L 285 20 L 390 50 L 285 80 L 18 74 Q 10 50 18 26 Z"
            fill={hullFill}
            stroke={hullTrim}
            strokeWidth="4"
          />
          <path d="M 28 32 L 280 27 L 368 50 L 280 73 L 28 68 Z" fill={deckFill} />
          {/* Aft Turret X */}
          <rect x="48" y="37" width="34" height="26" rx="6" fill="#64748b" stroke="#0f172a" strokeWidth="3" />
          <line x1="48" y1="45" x2="24" y2="45" stroke="#e2e8f0" strokeWidth="4" strokeLinecap="round" />
          <line x1="48" y1="55" x2="24" y2="55" stroke="#e2e8f0" strokeWidth="4" strokeLinecap="round" />
          {/* Superstructure & Funnel */}
          <rect x="118" y="31" width="96" height="38" rx="6" fill="#475569" stroke="#0f172a" strokeWidth="3" />
          <rect x="142" y="37" width="36" height="26" rx="4" fill="#94a3b8" />
          <circle cx="195" cy="50" r="8" fill="#0f172a" stroke={hullTrim} strokeWidth="2.5" />
          {/* Forward Turrets B & A */}
          <rect x="234" y="38" width="30" height="24" rx="5" fill="#64748b" stroke="#0f172a" strokeWidth="3" />
          <line x1="264" y1="45" x2="294" y2="45" stroke="#e2e8f0" strokeWidth="4" strokeLinecap="round" />
          <line x1="264" y1="55" x2="294" y2="55" stroke="#e2e8f0" strokeWidth="4" strokeLinecap="round" />
          <rect x="284" y="40" width="28" height="20" rx="5" fill="#64748b" stroke="#0f172a" strokeWidth="3" />
          <line x1="312" y1="46" x2="346" y2="46" stroke="#e2e8f0" strokeWidth="4" strokeLinecap="round" />
          <line x1="312" y1="54" x2="346" y2="54" stroke="#e2e8f0" strokeWidth="4" strokeLinecap="round" />
        </g>
      );
    }
    if (index === 2) {
      // Cruiser (3)
      return (
        <g>
          <path d="M 16 36 Q 4 50 16 64" fill="none" stroke="rgba(255,255,255,0.28)" strokeWidth="4" strokeLinecap="round" />
          <path
            d="M 18 28 L 210 23 L 290 50 L 210 77 L 18 72 Q 10 50 18 28 Z"
            fill={hullFill}
            stroke={hullTrim}
            strokeWidth="4"
          />
          <path d="M 28 34 L 204 30 L 270 50 L 204 70 L 28 66 Z" fill={deckFill} />
          {/* Helipad stern */}
          <circle cx="48" cy="50" r="14" fill="none" stroke="#94a3b8" strokeWidth="2.5" strokeDasharray="6 4" />
          <path d="M 43 44 L 43 56 M 53 44 L 53 56 M 43 50 L 53 50" stroke="#e2e8f0" strokeWidth="2.5" />
          {/* Bridge & Radar */}
          <rect x="92" y="34" width="76" height="32" rx="6" fill="#475569" stroke="#0f172a" strokeWidth="3" />
          <rect x="116" y="40" width="24" height="20" rx="3" fill="#94a3b8" />
          <circle cx="152" cy="50" r="6" fill={hullTrim} />
          {/* Forward Missile/Gun Turret */}
          <rect x="188" y="39" width="26" height="22" rx="5" fill="#64748b" stroke="#0f172a" strokeWidth="3" />
          <line x1="214" y1="50" x2="250" y2="50" stroke="#e2e8f0" strokeWidth="5" strokeLinecap="round" />
        </g>
      );
    }
    if (index === 3) {
      // Submarine (3)
      return (
        <g>
          {/* Stern Cruciform Fins & Prop */}
          <rect x="14" y="24" width="12" height="52" rx="3" fill={hullTrim} opacity="0.85" />
          <path
            d="M 20 34 C 65 20, 245 20, 286 50 C 245 80, 65 80, 20 66 Z"
            fill={hullFill}
            stroke={hullTrim}
            strokeWidth="4"
          />
          {/* Spine & Torpedo Hatches */}
          <line x1="36" y1="50" x2="262" y2="50" stroke={hullTrim} strokeWidth="2.5" strokeDasharray="10 8" opacity="0.65" />
          {/* Conning Tower / Sail + Diving Planes */}
          <rect x="132" y="18" width="22" height="64" rx="4" fill="#334155" stroke={hullTrim} strokeWidth="2.5" />
          <rect x="112" y="37" width="66" height="26" rx="13" fill="#0f172a" stroke={hullTrim} strokeWidth="3.5" />
          <circle cx="154" cy="50" r="5" fill={hullTrim} />
        </g>
      );
    }
    // Patrol Boat (2)
    return (
      <g>
        <path d="M 14 38 Q 4 50 14 62" fill="none" stroke="rgba(255,255,255,0.28)" strokeWidth="4" strokeLinecap="round" />
        <path
          d="M 16 28 L 132 24 L 190 50 L 132 76 L 16 72 Q 10 50 16 28 Z"
          fill={hullFill}
          stroke={hullTrim}
          strokeWidth="4"
        />
        <path d="M 24 34 L 128 31 L 172 50 L 128 69 L 24 66 Z" fill={deckFill} />
        {/* Cabin */}
        <rect x="50" y="34" width="56" height="32" rx="6" fill="#475569" stroke="#0f172a" strokeWidth="3" />
        <rect x="76" y="39" width="20" height="22" rx="3" fill="#0f172a" />
        {/* Bow Gun */}
        <circle cx="132" cy="50" r="9" fill="#64748b" stroke="#0f172a" strokeWidth="2.5" />
        <line x1="140" y1="50" x2="164" y2="50" stroke="#e2e8f0" strokeWidth="4" strokeLinecap="round" />
      </g>
    );
  };

  return (
    <svg viewBox={vb} className="w-full h-full block" style={{ filter: invalid ? "drop-shadow(0 0 6px #ff2f6d)" : "drop-shadow(0 2px 4px rgba(0,0,0,0.65))" }}>
      {horiz ? renderHorizontal() : <g transform={`translate(${h}, 0) rotate(90)`}>{renderHorizontal()}</g>}
    </svg>
  );
}

export default function Battleships({ onLogin, solo = false }) {
  const { user, refreshUser, skinItem } = useAuth();
  const bsSkin = skinItem("battleships_skin", "battleships_skin_default");
  const hasCustomBsSkin = Boolean(bsSkin && bsSkin.id !== "battleships_skin_default");
  const bsFrameStyle = hasCustomBsSkin
    ? { ...swatchCss(bsSkin), borderColor: bsSkin?.value || "var(--eb-cyan)", padding: 6 }
    : undefined;
  const [ships, setShips] = useState(() => Array(SIZES.length).fill(null));
  const [selectedIdx, setSelectedIdx] = useState(0);
  const [horiz, setHoriz] = useState(true);
  const [hoverCell, setHoverCell] = useState(null); // { x, y }
  const [dragState, setDragState] = useState(null); // { index, grabOffset, horiz }
  const [ready, setReady] = useState(false);
  const [oppReady, setOppReady] = useState(false);
  const [myHits, setMyHits] = useState({});
  const [enemy, setEnemy] = useState({});
  const [turn, setTurn] = useState(null);
  const [log, setLog] = useState([]);
  const [sunkEnemyCount, setSunkEnemyCount] = useState(0);
  const meRef = useRef(null);

  const onMessage = useCallback((msg) => {
    if (msg.type === "matched") {
      meRef.current = msg.you.id;
      setShips(Array(SIZES.length).fill(null));
      setSelectedIdx(0);
      setHoverCell(null);
      setDragState(null);
      setReady(false);
      setOppReady(false);
      setMyHits({});
      setEnemy({});
      setLog([]);
      setSunkEnemyCount(0);
    }
    if (msg.type === "opponent_ready") setOppReady(true);
    if (msg.type === "start") setTurn(msg.turn);
    if (msg.type === "fire_result") {
      setTurn(msg.turn);
      const mine = msg.shooter === meRef.current;
      if (mine) {
        setEnemy((e) => ({ ...e, [msg.cell]: msg.hit ? "hit" : "miss" }));
        if (msg.sunk) setSunkEnemyCount((c) => c + 1);
      } else if (msg.hit) {
        setMyHits((h) => ({ ...h, [msg.cell]: true }));
      } else {
        setMyHits((h) => ({ ...h, [`miss:${msg.cell}`]: true }));
      }
      if (msg.sunk) {
        setLog((l) => [`${mine ? "you sank" : "they sank"} a ${msg.sunk}-cell ship`, ...l].slice(0, 6));
      }
    }
    if (msg.type === "result") refreshUser().catch(() => {});
  }, [refreshUser]);

  const { phase, info, connect, send, reset } = useVersus("battleships", onMessage);

  useEffect(() => {
    if (!solo || !user) return;
    connect({ mode: "solo" });
  }, [solo, !!user, connect]); // eslint-disable-line react-hooks/exhaustive-deps

  // Keyboard [R] shortcut to rotate during setup
  useEffect(() => {
    const onKey = (e) => {
      if (ready || phase === "playing" || phase === "over") return;
      const tag = document.activeElement?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA") return;
      if (e.key.toLowerCase() === "r") {
        e.preventDefault();
        setHoriz((h) => !h);
        setDragState((d) => (d ? { ...d, horiz: !d.horiz } : null));
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [ready, phase]);

  const placedShips = useMemo(() => ships.filter(Boolean), [ships]);
  const occupiedMap = useMemo(() => {
    const map = new Map();
    ships.forEach((s) => {
      if (!s) return;
      s.cells.forEach((c) => map.set(c, s.index));
    });
    return map;
  }, [ships]);

  const nextUnplaced = useMemo(() => ships.findIndex((s) => !s), [ships]);

  if (!user) {
    return (
      <div className="eb-vs-lobby" data-testid="bs-need-login">
        <h3 className="eb-shop-head">ONLINE BATTLESHIPS</h3>
        <p className="eb-muted">log in to play other people (or a CPU) for coins.</p>
        <button className="eb-btn" onClick={onLogin} data-testid="bs-login">LOG IN</button>
      </div>
    );
  }

  if (phase === "idle" || phase === "queue" || phase === "room") {
    if (solo) {
      return (
        <div className="eb-vs-lobby" data-testid="bs-solo-loading">
          <h3 className="eb-shop-head">BATTLESHIPS — SOLO</h3>
          <p className="eb-muted">setting up your cpu opponent...</p>
        </div>
      );
    }
    return (
      <div className="eb-game-single" data-testid="game-battleships">
        <Lobby
          game="battleships"
          phase={phase}
          info={info}
          onConnect={connect}
          onPlayCpu={() => send({ type: "play_cpu" })}
          onCancel={reset}
        />
      </div>
    );
  }

  const getOccupiedExcluding = (excludeIdx) => {
    const set = new Set();
    ships.forEach((s) => {
      if (s && s.index !== excludeIdx) s.cells.forEach((c) => set.add(c));
    });
    return set;
  };

  const placeShipAt = (index, rawX, rawY, useHoriz, grabOffset = 0) => {
    if (ready || index < 0 || index >= SIZES.length) return false;
    const size = SIZES[index];
    const targetX = useHoriz ? rawX - grabOffset : rawX;
    const targetY = useHoriz ? rawY : rawY - grabOffset;
    const occ = getOccupiedExcluding(index);
    const fit = findFitOffset(targetX, targetY, size, useHoriz, occ);
    if (!fit) return false;

    const next = [...ships];
    next[index] = {
      index,
      name: NAMES[index],
      size,
      x: fit.x,
      y: fit.y,
      horiz: useHoriz,
      cells: fit.cells,
    };
    setShips(next);
    const remaining = next.findIndex((s) => !s);
    if (remaining !== -1) setSelectedIdx(remaining);
    return true;
  };

  const removeShip = (index) => {
    if (ready) return;
    const next = [...ships];
    next[index] = null;
    setShips(next);
    setSelectedIdx(index);
  };

  const rotatePlacedShip = (index) => {
    if (ready) return;
    const s = ships[index];
    if (!s) return;
    const nextHoriz = !s.horiz;
    const occ = getOccupiedExcluding(index);
    const fit = findFitOffset(s.x, s.y, s.size, nextHoriz, occ);
    if (fit) {
      const next = [...ships];
      next[index] = { ...s, x: fit.x, y: fit.y, horiz: nextHoriz, cells: fit.cells };
      setShips(next);
      setHoriz(nextHoriz);
    } else {
      // Pick it back up if rotation doesn't fit here
      setSelectedIdx(index);
      setHoriz(nextHoriz);
      removeShip(index);
    }
  };

  const handleOwnCellClick = (x, y) => {
    if (ready || phase === "playing" || phase === "over") return;
    const existingIdx = occupiedMap.get(key(x, y));
    if (existingIdx !== undefined) {
      rotatePlacedShip(existingIdx);
      return;
    }
    const targetIdx = ships[selectedIdx] ? nextUnplaced : selectedIdx;
    if (targetIdx === -1) return;
    placeShipAt(targetIdx, x, y, horiz, 0);
  };

  const activeSetupIdx = dragState
    ? dragState.index
    : selectedIdx >= 0 && !ships[selectedIdx]
    ? selectedIdx
    : nextUnplaced;

  // Compute live placement ghost preview
  let preview = null;
  if (!ready && phase !== "playing" && phase !== "over" && hoverCell && activeSetupIdx !== -1) {
    const size = SIZES[activeSetupIdx];
    const useHoriz = dragState ? dragState.horiz : horiz;
    const offset = dragState ? dragState.grabOffset : 0;
    const px = useHoriz ? hoverCell.x - offset : hoverCell.x;
    const py = useHoriz ? hoverCell.y : hoverCell.y - offset;
    const occ = getOccupiedExcluding(activeSetupIdx);
    const fit = findFitOffset(px, py, size, useHoriz, occ);
    if (fit) {
      preview = { index: activeSetupIdx, size, x: fit.x, y: fit.y, horiz: useHoriz, cells: new Set(fit.cells), valid: true };
    } else {
      const clampedX = Math.max(0, Math.min(px, useHoriz ? GRID - size : GRID - 1));
      const clampedY = Math.max(0, Math.min(py, useHoriz ? GRID - 1 : GRID - size));
      const rawCells = layoutCells(clampedX, clampedY, size, useHoriz) || [];
      preview = { index: activeSetupIdx, size, x: clampedX, y: clampedY, horiz: useHoriz, cells: new Set(rawCells), valid: false };
    }
  }

  const submit = () => {
    if (placedShips.length !== SIZES.length) return;
    send({
      type: "place",
      ships: placedShips.map((s) => ({ cells: s.cells.map((c) => c.split(",").map(Number)) })),
    });
    setReady(true);
  };

  const fire = (x, y) => {
    if (phase !== "playing" || turn !== meRef.current || enemy[key(x, y)]) return;
    send({ type: "fire", x, y });
  };

  const myTurn = turn === meRef.current;
  const result = info.result;
  const isSetup = phase !== "playing" && phase !== "over";

  return (
    <div className="eb-game-single" data-testid="game-battleships">
      <div className="eb-hud">
        <span className="eb-hud-item">
          {info.opponent?.cpu ? <Bot size={13} /> : <Ship size={13} />} VS <b data-testid="bs-opponent">{info.opponent?.username || "?"}</b>
        </span>
        {info.wager > 0 && <span className="eb-hud-item hot"><Coins size={13} /> POT <b data-testid="bs-pot">{info.pot}</b></span>}
        <span className={`eb-hud-item ${myTurn && phase === "playing" ? "hot" : ""}`} data-testid="bs-status">
          {phase === "over"
            ? "MATCH OVER"
            : phase === "playing"
            ? (myTurn ? "YOUR SHOT — CLICK ENEMY WATERS" : "OPPONENT AIMING...")
            : ready
            ? "WAITING FOR OPPONENT"
            : "DRAG OR CLICK SHIPS ONTO GRID"}
        </span>
        {phase === "playing" && (
          <span className="eb-hud-item">
            ENEMY SHIPS LEFT <b>{SIZES.length - sunkEnemyCount}</b>
          </span>
        )}
      </div>

      {isSetup && (
        <div className="eb-vs-place">
          <div className="eb-controls">
            <button
              className="eb-toggle"
              onClick={() => {
                setHoriz((h) => !h);
                setDragState((d) => (d ? { ...d, horiz: !d.horiz } : null));
              }}
              data-testid="bs-rotate"
            >
              <RotateCw size={13} /> {horiz ? "HORIZONTAL" : "VERTICAL"} (R)
            </button>
            <button
              className="eb-toggle"
              onClick={() => {
                if (ready) return;
                setShips(randomPlacements());
                setSelectedIdx(-1);
                setHoverCell(null);
              }}
              data-testid="bs-random"
            >
              <Shuffle size={13} /> RANDOMISE
            </button>
            <button
              className="eb-toggle"
              onClick={() => {
                if (ready) return;
                setShips(Array(SIZES.length).fill(null));
                setSelectedIdx(0);
                setHoverCell(null);
              }}
              data-testid="bs-clear"
            >
              CLEAR
            </button>
            <button className="eb-btn" onClick={submit} disabled={placedShips.length !== SIZES.length || ready} data-testid="bs-ready">
              <Check size={13} /> {ready ? "READY ✓" : "READY"}
            </button>
          </div>

          <div className="eb-bs-dock" data-testid="bs-ship-dock">
            {SIZES.map((size, idx) => {
              const isPlaced = Boolean(ships[idx]);
              const isSelected = activeSetupIdx === idx;
              return (
                <div
                  key={NAMES[idx]}
                  draggable={!ready}
                  onDragStart={(e) => {
                    if (ready) return;
                    e.dataTransfer.effectAllowed = "move";
                    e.dataTransfer.setData("text/plain", String(idx));
                    const useHoriz = ships[idx]?.horiz ?? horiz;
                    setDragState({ index: idx, grabOffset: 0, horiz: useHoriz });
                    setSelectedIdx(idx);
                  }}
                  onDragEnd={() => {
                    setDragState(null);
                    setHoverCell(null);
                  }}
                  onClick={() => {
                    if (ready) return;
                    if (isPlaced) rotatePlacedShip(idx);
                    else setSelectedIdx(idx);
                  }}
                  className={`eb-bs-ship-card ${isPlaced ? "placed" : ""} ${isSelected ? "selected" : ""}`}
                  title={isPlaced ? "Drag to move · Click to rotate · × to remove" : "Drag onto board or click then click a square"}
                  data-testid={`bs-dock-ship-${idx}`}
                >
                  <div className="eb-bs-ship-meta">
                    <span>{NAMES[idx]} ({size})</span>
                    {isPlaced ? (
                      <button
                        type="button"
                        className="eb-bs-ship-rm"
                        onClick={(e) => {
                          e.stopPropagation();
                          removeShip(idx);
                        }}
                        title="Remove from board"
                      >
                        <X size={11} />
                      </button>
                    ) : (
                      <span className="eb-bs-drag-hint">DRAG</span>
                    )}
                  </div>
                  <div className="eb-bs-ship-preview" style={{ width: size * 20, height: 22 }}>
                    <ShipGraphic index={idx} size={size} horiz={true} />
                  </div>
                </div>
              );
            })}
          </div>

          <p className="eb-muted" data-testid="bs-next-ship">
            {nextUnplaced !== -1
              ? `drag or click to place your ${NAMES[nextUnplaced]} (${SIZES[nextUnplaced]}) · press R or click a placed ship to rotate · right-click to remove`
              : "all 5 ships deployed — drag any ship to reposition or hit READY"}
            {oppReady && " · opponent is ready"}
          </p>
        </div>
      )}

      <div className="eb-bs-boards">
        <div>
          <h4 className="eb-bs-label">YOUR FLEET</h4>
          <div className="eb-bs-frame" style={bsFrameStyle}>
            <div className="eb-bs-col-hdr">
              <span />
              {COLS.map((c) => <span key={c}>{c}</span>)}
            </div>
            <div className="eb-bs-body-row">
              <div className="eb-bs-row-hdr">
                {Array.from({ length: GRID }, (_, r) => <span key={r}>{r + 1}</span>)}
              </div>
              <div
                className="eb-bs-grid-wrap"
                onMouseLeave={() => setHoverCell(null)}
              >
                <div className="eb-bs-grid" data-testid="bs-own-grid">
                  {Array.from({ length: GRID * GRID }).map((_, i) => {
                    const x = i % GRID, y = Math.floor(i / GRID);
                    const k = key(x, y);
                    const shipIdx = occupiedMap.get(k);
                    const hasShip = shipIdx !== undefined;
                    const hit = myHits[k];
                    const miss = myHits[`miss:${k}`];
                    const inPreview = preview?.cells.has(k);
                    return (
                      <button
                        key={k}
                        type="button"
                        draggable={isSetup && !ready && hasShip}
                        onDragStart={(e) => {
                          if (!isSetup || ready || !hasShip) return;
                          const s = ships[shipIdx];
                          const grabOffset = s.horiz ? x - s.x : y - s.y;
                          e.dataTransfer.effectAllowed = "move";
                          e.dataTransfer.setData("text/plain", String(shipIdx));
                          setDragState({ index: shipIdx, grabOffset, horiz: s.horiz });
                          setSelectedIdx(shipIdx);
                        }}
                        onDragEnd={() => {
                          setDragState(null);
                          setHoverCell(null);
                        }}
                        onDragOver={(e) => {
                          if (!isSetup || ready) return;
                          e.preventDefault();
                          e.dataTransfer.dropEffect = "move";
                          if (!hoverCell || hoverCell.x !== x || hoverCell.y !== y) {
                            setHoverCell({ x, y });
                          }
                        }}
                        onDrop={(e) => {
                          if (!isSetup || ready) return;
                          e.preventDefault();
                          const rawIdx = e.dataTransfer.getData("text/plain");
                          const idx = dragState ? dragState.index : Number(rawIdx);
                          const useHoriz = dragState ? dragState.horiz : horiz;
                          const offset = dragState ? dragState.grabOffset : 0;
                          if (!Number.isNaN(idx)) {
                            placeShipAt(idx, x, y, useHoriz, offset);
                          }
                          setDragState(null);
                          setHoverCell(null);
                        }}
                        onMouseEnter={() => {
                          if (isSetup && !ready) setHoverCell({ x, y });
                        }}
                        onContextMenu={(e) => {
                          if (!isSetup || ready || !hasShip) return;
                          e.preventDefault();
                          removeShip(shipIdx);
                        }}
                        onClick={() => handleOwnCellClick(x, y)}
                        className={`eb-bs-cell ${hasShip ? "ship-occupied" : ""} ${hit ? "hit" : ""} ${miss ? "miss" : ""} ${
                          inPreview ? (preview.valid ? "preview-ok" : "preview-bad") : ""
                        }`}
                        data-testid={`bs-own-${x}-${y}`}
                      >
                        {hit && <Flame size={15} className="eb-bs-marker-hit" />}
                      </button>
                    );
                  })}
                </div>

                {/* Ship SVG Overlay Layer */}
                <div className="eb-bs-ship-layer">
                  {placedShips.map((s) => {
                    const isDragged = dragState?.index === s.index;
                    const damaged = s.cells.every((c) => myHits[c]);
                    return (
                      <div
                        key={s.index}
                        className="eb-bs-ship-overlay"
                        style={{
                          left: `calc(${s.x} * (var(--bs-cell) + var(--bs-gap)))`,
                          top: `calc(${s.y} * (var(--bs-cell) + var(--bs-gap)))`,
                          width: `calc(${s.horiz ? s.size : 1} * var(--bs-cell) + ${(s.horiz ? s.size : 1) - 1} * var(--bs-gap))`,
                          height: `calc(${s.horiz ? 1 : s.size} * var(--bs-cell) + ${(s.horiz ? 1 : s.size) - 1} * var(--bs-gap))`,
                          opacity: isDragged ? 0.3 : 1,
                        }}
                      >
                        <ShipGraphic index={s.index} size={s.size} horiz={s.horiz} damaged={damaged} />
                      </div>
                    );
                  })}

                  {preview && (
                    <div
                      className="eb-bs-ship-overlay ghost"
                      style={{
                        left: `calc(${preview.x} * (var(--bs-cell) + var(--bs-gap)))`,
                        top: `calc(${preview.y} * (var(--bs-cell) + var(--bs-gap)))`,
                        width: `calc(${preview.horiz ? preview.size : 1} * var(--bs-cell) + ${(preview.horiz ? preview.size : 1) - 1} * var(--bs-gap))`,
                        height: `calc(${preview.horiz ? 1 : preview.size} * var(--bs-cell) + ${(preview.horiz ? 1 : preview.size) - 1} * var(--bs-gap))`,
                        opacity: 0.78,
                      }}
                    >
                      <ShipGraphic index={preview.index} size={preview.size} horiz={preview.horiz} ghost invalid={!preview.valid} />
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>

        <div>
          <h4 className="eb-bs-label">ENEMY WATERS</h4>
          <div className="eb-bs-frame" style={bsFrameStyle}>
            <div className="eb-bs-col-hdr">
              <span />
              {COLS.map((c) => <span key={c}>{c}</span>)}
            </div>
            <div className="eb-bs-body-row">
              <div className="eb-bs-row-hdr">
                {Array.from({ length: GRID }, (_, r) => <span key={r}>{r + 1}</span>)}
              </div>
              <div className={`eb-bs-grid ${myTurn && phase === "playing" ? "live" : ""}`} data-testid="bs-enemy-grid">
                {Array.from({ length: GRID * GRID }).map((_, i) => {
                  const x = i % GRID, y = Math.floor(i / GRID);
                  const k = key(x, y);
                  const state = enemy[k];
                  return (
                    <button
                      key={k}
                      type="button"
                      onClick={() => fire(x, y)}
                      className={`eb-bs-cell ${state === "hit" ? "hit" : ""} ${state === "miss" ? "miss" : ""} ${
                        myTurn && phase === "playing" && !state ? "aimable" : ""
                      }`}
                      data-testid={`bs-enemy-${x}-${y}`}
                    >
                      {state === "hit" && <Flame size={15} className="eb-bs-marker-hit" />}
                      {!state && myTurn && phase === "playing" && (
                        <Crosshair size={11} className="eb-bs-crosshair" />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>

      {!!log.length && (
        <ul className="eb-vs-log" data-testid="bs-log">
          {log.map((l, i) => <li key={i}>{l}</li>)}
        </ul>
      )}

      {result && (
        <div className="eb-vs-result" data-testid="bs-result">
          <div className="eb-ov-title">{result.you_won ? "VICTORY" : "SUNK"}</div>
          <p>{result.winner} wins — {result.reason}</p>
          {result.you_won && (
            <p className="eb-ok" data-testid="bs-reward">
              <Trophy size={14} /> +{result.coins_awarded} coins
              {result.bounty_bonus > 0 && ` (incl. ${result.bounty_bonus} bounty)`}
            </p>
          )}
          {result.xp_awarded > 0 && (
            <p className="text-xs font-mono" style={{ color: "var(--eb-cyan)" }}>
              +{result.xp_awarded} XP{result.level_up ? ` · LEVEL UP! LV.${result.new_level}` : ""}
            </p>
          )}
          <button className="eb-btn" onClick={reset} data-testid="bs-again">PLAY AGAIN</button>
        </div>
      )}
    </div>
  );
}
