import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Car,
  Palette,
  Play,
  RotateCcw,
  SlidersHorizontal,
  Volume2,
  VolumeX,
  Wrench,
  Zap,
  Flame,
  Cpu,
  Moon,
  Sun,
  Eye,
  ShoppingCart,
  X,
  Search,
  ArrowLeft,
  Check,
} from "lucide-react";
import ScoreSubmit from "@/components/games/ScoreSubmit";
import Leaderboard from "@/components/games/Leaderboard";
import { useAuth } from "@/context/AuthContext";
import { api } from "@/lib/api";
import { useGameActivity } from "@/lib/activeGame";
import { swatchCss } from "@/lib/skins";

import {
  BLOWER_ELIGIBLE_CARS,
  BLOWER_MODS,
  CAR_VISUALS,
  CLASS_STYLE,
  CUSTOM_HEX_PAINT_PRICE,
  DEFAULT_FACTORY_PAINTS,
  DEFAULT_LIVERIES,
  DEFAULT_NON_FACTORY_PAINTS,
  DEFAULT_TUNE,
  DRAG_LOCATIONS,
  DRAG_TIMES_OF_DAY,
  DRIVER_NAMES,
  ENGINE_SWAPS,
  FACTORY_PAINT_PRICE,
  FALLBACK_CARS,
  FRONT_BUMPER_MODS,
  REAR_BUMPER_MODS,
  TIRE_STYLES,
  TUNE_SAVE_PRICE,
  UNDERGLOW_COLORS,
  WHEEL_COLORS,
  WHEEL_STYLES,
  carClassFromPi,
  colorDistance,
  computeCarThreeStats,
  drawCarModel,
  drawDragStripScene,
  liveriesForCar,
  resolveCarPaint,
  resolveEngineSwap,
  type CarDef,
  type CarLiveryDef,
  type CarPaintOption,
  type CarTune,
  type DragLocationId,
  type DragTimeOfDay,
  type EngineSwapDef,
  type ForzaCarClass,
  type RaceDifficulty,
  type RaceDistance,
} from "@/lib/dragRaceRender";

interface CarCosmetics {
  wheelStyle?: string;
  wheelColor?: string;
  tireStyle?: string;
  frontBumper?: string;
  rearBumper?: string;
  underglow?: string;
  blower?: string;
}

interface ModDraft {
  colorId?: string;
  liveryId?: string;
  engineId?: string;
  wheelStyle?: string;
  wheelColor?: string;
  tireStyle?: string;
  frontBumper?: string;
  rearBumper?: string;
  underglow?: string;
  blower?: string;
}

const DEFAULT_CAR_COSMETICS: Required<CarCosmetics> = {
  wheelStyle: "stock",
  wheelColor: "",
  tireStyle: "street",
  frontBumper: "stock",
  rearBumper: "stock",
  underglow: "",
  blower: "none",
};

export type { CarPaintOption };

function ForzaBadge({ carClass, pi }: { carClass: ForzaCarClass; pi: number }) {
  const st = CLASS_STYLE[carClass];
  return (
    <span
      className="inline-flex items-stretch font-mono text-[10px] font-bold leading-none rounded-sm overflow-hidden border align-middle"
      style={{ borderColor: st.border }}
      data-testid={`forza-badge-${carClass}`}
    >
      <span className="px-1.5 py-0.5" style={{ backgroundColor: st.bg, color: st.text }}>
        {carClass}
      </span>
      <span className="px-1.5 py-0.5 bg-[#090d16] text-white tabular-nums">{pi}</span>
    </span>
  );
}

interface GaragePart {
  id: string;
  name: string;
  blurb: string;
  level: number;
  cost: number | null;
}

const DEFAULT_PARTS: GaragePart[] = [
  { id: "engine", name: "ENGINE", blurb: "more horsepower & quicker revs", level: 0, cost: 400 },
  { id: "turbo", name: "TURBOCHARGER", blurb: "boosted mid & top-end pull", level: 0, cost: 450 },
  { id: "tyres", name: "TYRES", blurb: "better launch, less wheelspin", level: 0, cost: 300 },
  { id: "suspension", name: "DRAG SUSPENSION", blurb: "launches harder with cleaner grip", level: 0, cost: 320 },
  { id: "gearbox", name: "GEARBOX", blurb: "wider green shift window", level: 0, cost: 350 },
  { id: "weight", name: "WEIGHT REDUCTION", blurb: "carbon panels for faster 0-60", level: 0, cost: 380 },
  { id: "ecu", name: "ECU TUNE", blurb: "sharper throttle & stronger shift kick", level: 0, cost: 420 },
  { id: "nitro", name: "NITRO", blurb: "one big shove down the strip", level: 0, cost: 500 },
];

interface OpponentInfo {
  driverName: string;
  carId: string;
  name: string;
  pi: number;
  carClass: ForzaCarClass;
  power: number;
  top: number;
  bodyColor: string;
  accentColor: string;
}

function pickMatchedOpponent(
  playerCarId: string,
  playerPi: number,
  playerBodyColor: string,
  difficulty: RaceDifficulty,
  carsList: CarDef[],
  factoryPaintsMap: Record<string, CarPaintOption[]>,
  nonFactoryPaints: CarPaintOption[]
): OpponentInfo {
  const targetOffset = difficulty === "easy" ? -115 : difficulty === "hard" ? 65 : 5;
  const targetPi = Math.max(340, Math.min(999, playerPi + targetOffset));

  const others = carsList.filter((c) => c.id !== playerCarId);
  const candidates = others.length > 0 ? others : carsList;
  const sortedByClose = [...candidates].sort(
    (a, b) => Math.abs((a.base_pi || 400) - targetPi) - Math.abs((b.base_pi || 400) - targetPi)
  );
  const topCluster = sortedByClose.slice(0, Math.min(3, sortedByClose.length));
  const oppCar = topCluster[Math.floor(Math.random() * topCluster.length)] || carsList[0];

  const piJitter = difficulty === "easy" ? -35 + Math.floor(Math.random() * 20) : difficulty === "hard" ? 15 + Math.floor(Math.random() * 40) : -15 + Math.floor(Math.random() * 35);
  const oppPi = Math.max(310, Math.min(999, Math.round((oppCar.base_pi * 0.45 + targetPi * 0.55) + piJitter)));
  const oppClass = carClassFromPi(oppPi);

  const candidatePaints: CarPaintOption[] = [
    ...(factoryPaintsMap[oppCar.id] || DEFAULT_FACTORY_PAINTS[oppCar.id] || []),
    ...nonFactoryPaints,
  ];
  const distinct = candidatePaints.filter((p) => colorDistance(p.bodyColor, playerBodyColor) > 135);
  const picks = distinct.length > 0 ? distinct : candidatePaints;
  const chosen = picks[Math.floor(Math.random() * picks.length)] || {
    bodyColor: colorDistance("#00e5ff", playerBodyColor) > 135 ? "#00e5ff" : "#b6ff00",
    accentColor: "#111111",
    name: "Rival",
  };
  const driverName = DRIVER_NAMES[Math.floor(Math.random() * DRIVER_NAMES.length)];

  return {
    driverName,
    carId: oppCar.id,
    name: oppCar.name,
    pi: oppPi,
    carClass: oppClass,
    power: oppCar.power,
    top: oppCar.top,
    bodyColor: chosen.bodyColor,
    accentColor: chosen.accentColor,
  };
}



function CarPreviewCanvas({
  carId,
  bodyColor,
  accentColor,
  livery,
  wheelStyle,
  wheelColor,
  tireStyle,
  frontBumper,
  rearBumper,
  underglow,
  blower,
  engineSwap,
  nightMode = false,
  headlights = false,
  className = "",
}: {
  carId: string;
  bodyColor: string;
  accentColor: string;
  livery?: string;
  wheelStyle?: string;
  wheelColor?: string;
  tireStyle?: string;
  frontBumper?: string;
  rearBumper?: string;
  underglow?: string;
  blower?: string;
  engineSwap?: string;
  nightMode?: boolean;
  headlights?: boolean;
  className?: string;
}) {
  const ref = useRef<HTMLCanvasElement | null>(null);
  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const W = canvas.width;
    const H = canvas.height;
    ctx.clearRect(0, 0, W, H);
    ctx.save();
    ctx.scale(2, 2);
    const LW = W / 2;
    const LH = H / 2;

    const bg = ctx.createLinearGradient(0, 0, 0, LH);
    if (nightMode) {
      bg.addColorStop(0, "#020307");
      bg.addColorStop(0.7, "#090e1c");
      bg.addColorStop(1, "#05070c");
    } else {
      bg.addColorStop(0, "#070910");
      bg.addColorStop(0.72, "#141928");
      bg.addColorStop(1, "#0d1018");
    }
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, LW, LH);

    if (nightMode) {
      ctx.fillStyle = "rgba(255,255,255,0.45)";
      for (const [sx, sy] of [[24, 11], [62, 7], [118, 14], [174, 9], [218, 16], [242, 6]]) {
        ctx.fillRect(sx, sy, 1, 1);
      }
    } else {
      const spot = ctx.createRadialGradient(LW * 0.52, 8, 6, LW * 0.52, LH * 0.62, LW * 0.62);
      spot.addColorStop(0, "rgba(255,255,255,0.22)");
      spot.addColorStop(0.6, "rgba(0,229,255,0.06)");
      spot.addColorStop(1, "rgba(255,255,255,0)");
      ctx.fillStyle = spot;
      ctx.fillRect(0, 0, LW, LH);
    }

    const floorY = LH - 20;
    ctx.fillStyle = nightMode ? "#0d1017" : "#181d2a";
    ctx.fillRect(0, floorY, LW, LH - floorY);
    ctx.fillStyle = nightMode ? "rgba(182,255,0,0.25)" : "rgba(0,229,255,0.28)";
    ctx.fillRect(0, floorY, LW, 1);

    const drawScale = 1.72;
    const drawX = 36;
    const drawY = floorY - 33 * drawScale;

    ctx.save();
    ctx.beginPath();
    ctx.rect(0, floorY + 1, LW, LH - floorY - 1);
    ctx.clip();
    ctx.translate(0, floorY * (1 + 0.28));
    ctx.scale(1, -0.28);
    ctx.globalAlpha = nightMode ? 0.3 : 0.22;
    drawCarModel(ctx, carId, drawX, drawY, bodyColor, accentColor, {
      scale: drawScale,
      livery,
      wheelStyle,
      wheelColor,
      tireStyle,
      frontBumper,
      rearBumper,
      underglow,
      blower,
      engineSwap,
    });
    ctx.restore();

    drawCarModel(ctx, carId, drawX, drawY, bodyColor, accentColor, {
      scale: drawScale,
      headlights,
      livery,
      wheelStyle,
      wheelColor,
      tireStyle,
      frontBumper,
      rearBumper,
      underglow,
      blower,
      engineSwap,
    });
    ctx.restore();
  }, [
    carId,
    bodyColor,
    accentColor,
    livery,
    wheelStyle,
    wheelColor,
    tireStyle,
    frontBumper,
    rearBumper,
    underglow,
    blower,
    engineSwap,
    nightMode,
    headlights,
  ]);

  return (
    <canvas
      ref={ref}
      width={520}
      height={192}
      style={{ imageRendering: "pixelated" }}
      className={`w-full h-auto block border border-[var(--eb-line)] bg-[#090b12] ${className}`}
    />
  );
}

function pickRandomLocation(prev?: DragLocationId): DragLocationId {
  const pool = prev && DRAG_LOCATIONS.length > 1
    ? DRAG_LOCATIONS.filter((l) => l.id !== prev)
    : DRAG_LOCATIONS;
  return pool[Math.floor(Math.random() * pool.length)].id;
}

function pickRandomTimeOfDay(prev?: DragTimeOfDay): DragTimeOfDay {
  const pool = prev && DRAG_TIMES_OF_DAY.length > 1
    ? DRAG_TIMES_OF_DAY.filter((t) => t.id !== prev)
    : DRAG_TIMES_OF_DAY;
  return pool[Math.floor(Math.random() * pool.length)].id;
}

export default function DragRaceGame() {
  const { user, setUser, skinItem } = useAuth();
  const dragLivery = skinItem("drag_livery", "drag_livery_default");
  const hasCustomDragLivery = Boolean(dragLivery && dragLivery.id !== "drag_livery_default");
  const [roundSeq, setRoundSeq] = useState(1);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const [cars, setCars] = useState<CarDef[]>(FALLBACK_CARS);
  const [ownedCars, setOwnedCars] = useState<string[]>(["fiesta"]);
  const [selectedCarId, setSelectedCarId] = useState("fiesta");
  const [carColors, setCarColors] = useState<Record<string, string>>({});
  const [ownedPaints, setOwnedPaints] = useState<Record<string, string[]>>({});
  const [carLiveries, setCarLiveries] = useState<Record<string, string>>({});
  const [ownedLiveries, setOwnedLiveries] = useState<Record<string, string[]>>({});
  const [carCosmetics, setCarCosmetics] = useState<Record<string, CarCosmetics>>({});
  const [ownedCosmetics, setOwnedCosmetics] = useState<Record<string, string[]>>({});
  const [carEngineSwaps, setCarEngineSwaps] = useState<Record<string, string>>({});
  const [ownedEngineSwaps, setOwnedEngineSwaps] = useState<Record<string, string[]>>({});
  const [engineSwapsCatalog, setEngineSwapsCatalog] = useState<EngineSwapDef[]>(ENGINE_SWAPS);
  const [liveriesCatalog, setLiveriesCatalog] = useState<CarLiveryDef[]>(DEFAULT_LIVERIES);
  const [carTunes, setCarTunes] = useState<Record<string, CarTune>>({});
  const [factoryPaintsMap, setFactoryPaintsMap] = useState<Record<string, CarPaintOption[]>>(DEFAULT_FACTORY_PAINTS);
  const [nonFactoryPaints, setNonFactoryPaints] = useState<CarPaintOption[]>(DEFAULT_NON_FACTORY_PAINTS);
  const [factoryPaintPrice, setFactoryPaintPrice] = useState(FACTORY_PAINT_PRICE);
  const [customHexPrice, setCustomHexPrice] = useState(CUSTOM_HEX_PAINT_PRICE);
  const [tunePrice, setTunePrice] = useState(TUNE_SAVE_PRICE);

  const [modDraft, setModDraft] = useState<ModDraft>({});
  const [inspectedCarId, setInspectedCarId] = useState<string | null>(null);
  const [carClassFilter, setCarClassFilter] = useState<"ALL" | "OWNED" | ForzaCarClass>("ALL");
  const [carSearch, setCarSearch] = useState("");
  const [previewNight, setPreviewNight] = useState(false);
  const [previewLights, setPreviewLights] = useState(false);
  const [activeModBlock, setActiveModBlock] = useState<"cars" | "engine" | "paint" | "body" | "tune" | "parts">("cars");
  const [activePaintSub, setActivePaintSub] = useState<"factory" | "custom" | "livery">("factory");
  const [activeBodySub, setActiveBodySub] = useState<"wheels" | "rims" | "tires" | "bumpers" | "glow" | "blower">("wheels");

  const [parts, setParts] = useState<GaragePart[]>(DEFAULT_PARTS);
  const [upgrades, setUpgrades] = useState<Record<string, number>>({
    engine: 0,
    turbo: 0,
    tyres: 0,
    suspension: 0,
    gearbox: 0,
    weight: 0,
    ecu: 0,
    nitro: 0,
  });
  const [garageMsg, setGarageMsg] = useState<string | null>(null);
  const [garageBusy, setGarageBusy] = useState(false);

  const [difficulty, setDifficulty] = useState<RaceDifficulty>("medium");
  const [raceDistance, setRaceDistance] = useState<RaceDistance>("quarter");
  const [raceLocation, setRaceLocation] = useState<DragLocationId>(() => pickRandomLocation());
  const [raceTimeOfDay, setRaceTimeOfDay] = useState<DragTimeOfDay>(() => pickRandomTimeOfDay());

  const [phase, setPhase] = useState<"idle" | "burnout" | "staging" | "racing" | "finished">("idle");
  useGameActivity("dragrace", phase === "burnout" || phase === "staging" || phase === "racing");
  const [activeTab, setActiveTab] = useState<"race" | "garage">("race");

  const [rpm, setRpm] = useState(900);
  const [gear, setGear] = useState(1);
  const [speedMph, setSpeedMph] = useState(0);
  const [nosRemaining, setNosRemaining] = useState(100);
  const [tireHeat, setTireHeat] = useState(0);
  const [treeStep, setTreeStep] = useState(0);

  const [reactionTime, setReactionTime] = useState<number | null>(null);
  const [quarterTime, setQuarterTime] = useState<number | null>(null);
  const [trapSpeed, setTrapSpeed] = useState<number | null>(null);
  const [isWinner, setIsWinner] = useState(false);
  const [foul, setFoul] = useState(false);
  const [score, setScore] = useState(0);
  const [coinsWon, setCoinsWon] = useState<number | null>(null);
  const [shiftFeedback, setShiftFeedback] = useState<{ text: string; tone: "good" | "warn" } | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);
  const [soundEnabled, setSoundEnabled] = useState(true);

  const audioCtxRef = useRef<AudioContext | null>(null);
  const treeTimersRef = useRef<number[]>([]);
  const soundRef = useRef(soundEnabled);

  useEffect(() => { soundRef.current = soundEnabled; }, [soundEnabled]);

  const clearTreeTimers = useCallback(() => {
    for (const id of treeTimersRef.current) window.clearTimeout(id);
    treeTimersRef.current = [];
  }, []);

  useEffect(() => () => clearTreeTimers(), [clearTreeTimers]);

  const loadGarage = useCallback(async () => {
    if (!user) {
      setOwnedCars(["fiesta"]);
      setSelectedCarId("fiesta");
      setCarColors({});
      setOwnedPaints({});
      setCarLiveries({});
      setOwnedLiveries({});
      setCarCosmetics({});
      setOwnedCosmetics({});
      setCarEngineSwaps({});
      setOwnedEngineSwaps({});
      setCarTunes({});
      setModDraft({});
      setUpgrades({ engine: 0, turbo: 0, tyres: 0, suspension: 0, gearbox: 0, weight: 0, ecu: 0, nitro: 0 });
      setParts(DEFAULT_PARTS);
      return;
    }
    try {
      const data = await api("/garage");
      if (Array.isArray(data?.cars)) {
        setCars(
          data.cars.map((c: CarDef & { owned?: boolean }) => ({
            ...c,
            ...(CAR_VISUALS[c.id] || { bodyColor: "#3b82f6", accentColor: "#ffffff" }),
          }))
        );
        setOwnedCars(data.cars.filter((c: { owned: boolean }) => c.owned).map((c: { id: string }) => c.id));
      }
      if (data?.car) setSelectedCarId(data.car);
      if (data?.levels) setUpgrades(data.levels);
      if (Array.isArray(data?.parts)) setParts(data.parts);
      if (data?.car_colors && typeof data.car_colors === "object") setCarColors(data.car_colors);
      if (data?.owned_paints && typeof data.owned_paints === "object") setOwnedPaints(data.owned_paints);
      if (data?.car_liveries && typeof data.car_liveries === "object") setCarLiveries(data.car_liveries);
      if (data?.owned_liveries && typeof data.owned_liveries === "object") setOwnedLiveries(data.owned_liveries);
      if (data?.car_cosmetics && typeof data.car_cosmetics === "object") setCarCosmetics(data.car_cosmetics);
      if (data?.owned_cosmetics && typeof data.owned_cosmetics === "object") setOwnedCosmetics(data.owned_cosmetics);
      if (data?.car_engine_swaps && typeof data.car_engine_swaps === "object") setCarEngineSwaps(data.car_engine_swaps);
      if (data?.owned_engine_swaps && typeof data.owned_engine_swaps === "object") setOwnedEngineSwaps(data.owned_engine_swaps);
      if (Array.isArray(data?.engine_swaps)) setEngineSwapsCatalog(data.engine_swaps);
      if (Array.isArray(data?.liveries)) setLiveriesCatalog(data.liveries);
      if (data?.car_tunes && typeof data.car_tunes === "object") setCarTunes(data.car_tunes);
      if (data?.factory_paints && typeof data.factory_paints === "object") setFactoryPaintsMap(data.factory_paints);
      if (Array.isArray(data?.non_factory_paints)) setNonFactoryPaints(data.non_factory_paints);
      if (typeof data?.factory_paint_price === "number") setFactoryPaintPrice(data.factory_paint_price);
      if (typeof data?.custom_hex_price === "number") setCustomHexPrice(data.custom_hex_price);
      if (typeof data?.tune_price === "number") setTunePrice(data.tune_price);
    } catch {
      // Guest or session expired fallback
    }
  }, [user]);

  useEffect(() => {
    loadGarage();
  }, [loadGarage]);

  const car = cars.find((c) => c.id === selectedCarId) || cars[0];
  const garageCar = cars.find((c) => c.id === (inspectedCarId || selectedCarId)) || car;
  const garageCarOwned = ownedCars.includes(garageCar.id);
  const isInspectingOther = garageCar.id !== car.id;

  useEffect(() => {
    setModDraft({});
  }, [garageCar.id]);

  const totalUpgradeLevels = useMemo(
    () => Object.values(upgrades).reduce((acc, v) => acc + (Number(v) || 0), 0),
    [upgrades]
  );
  const activeEngineSwap = useMemo(
    () => resolveEngineSwap(carEngineSwaps[car.id], engineSwapsCatalog),
    [car.id, carEngineSwaps, engineSwapsCatalog]
  );
  const garageEngineSwap = useMemo(
    () => resolveEngineSwap(carEngineSwaps[garageCar.id], engineSwapsCatalog),
    [garageCar.id, carEngineSwaps, engineSwapsCatalog]
  );
  const previewEngineSwap = useMemo(
    () => resolveEngineSwap(modDraft.engineId ?? carEngineSwaps[garageCar.id], engineSwapsCatalog),
    [garageCar.id, carEngineSwaps, engineSwapsCatalog, modDraft.engineId]
  );

  const playerPi = Math.min(999, (car.base_pi || 360) + totalUpgradeLevels * 5 + activeEngineSwap.piBonus);
  const playerClass = carClassFromPi(playerPi);
  const garageBasePi = Math.min(
    999,
    (garageCar.base_pi || 360) + (garageCarOwned ? totalUpgradeLevels * 5 : 0) + garageEngineSwap.piBonus
  );
  const garageBaseClass = carClassFromPi(garageBasePi);
  const previewPi = Math.min(
    999,
    (garageCar.base_pi || 360) + (garageCarOwned ? totalUpgradeLevels * 5 : 0) + previewEngineSwap.piBonus
  );
  const previewClass = carClassFromPi(previewPi);

  const activePaint = useMemo(
    () => resolveCarPaint(car.id, carColors[car.id], factoryPaintsMap, nonFactoryPaints),
    [car.id, carColors, factoryPaintsMap, nonFactoryPaints]
  );
  const previewPaint = useMemo(
    () => resolveCarPaint(garageCar.id, modDraft.colorId ?? carColors[garageCar.id], factoryPaintsMap, nonFactoryPaints),
    [garageCar.id, carColors, factoryPaintsMap, modDraft.colorId, nonFactoryPaints]
  );

  const drivingStats = useMemo(
    () => computeCarThreeStats(car, activeEngineSwap, upgrades),
    [car, activeEngineSwap, upgrades]
  );
  const garageBaseStats = useMemo(
    () => computeCarThreeStats(garageCar, garageEngineSwap, garageCarOwned ? upgrades : null),
    [garageCar, garageEngineSwap, garageCarOwned, upgrades]
  );
  const previewStats = useMemo(
    () => computeCarThreeStats(garageCar, previewEngineSwap, garageCarOwned ? upgrades : null),
    [garageCar, previewEngineSwap, garageCarOwned, upgrades]
  );

  const activeTune: CarTune = useMemo(() => {
    const raw = carTunes[car.id];
    if (!raw) return DEFAULT_TUNE;
    return {
      gear_ratio: Math.max(2.5, Math.min(4.5, Number(raw.gear_ratio) || DEFAULT_TUNE.gear_ratio)),
      nitro_tune: Math.max(20, Math.min(100, Number(raw.nitro_tune) || DEFAULT_TUNE.nitro_tune)),
      tire_psi: Math.max(14, Math.min(42, Number(raw.tire_psi) || DEFAULT_TUNE.tire_psi)),
    };
  }, [car.id, carTunes]);

  const garageTune: CarTune = useMemo(() => {
    const raw = carTunes[garageCar.id];
    if (!raw) return DEFAULT_TUNE;
    return {
      gear_ratio: Math.max(2.5, Math.min(4.5, Number(raw.gear_ratio) || DEFAULT_TUNE.gear_ratio)),
      nitro_tune: Math.max(20, Math.min(100, Number(raw.nitro_tune) || DEFAULT_TUNE.nitro_tune)),
      tire_psi: Math.max(14, Math.min(42, Number(raw.tire_psi) || DEFAULT_TUNE.tire_psi)),
    };
  }, [garageCar.id, carTunes]);

  const [opponent, setOpponent] = useState<OpponentInfo>(() =>
    pickMatchedOpponent("fiesta", 360, CAR_VISUALS.fiesta.bodyColor, "medium", FALLBACK_CARS, DEFAULT_FACTORY_PAINTS, DEFAULT_NON_FACTORY_PAINTS)
  );

  useEffect(() => {
    setOpponent(
      pickMatchedOpponent(car.id, playerPi, activePaint.bodyColor, difficulty, cars, factoryPaintsMap, nonFactoryPaints)
    );
  }, [car.id, playerPi, activePaint.bodyColor, difficulty, cars, factoryPaintsMap, nonFactoryPaints]);

  const targetDistM = raceDistance === "half" ? 804.7 : 402.3;
  const estRewardFor = useCallback(
    (diff: RaceDifficulty) => {
      const baseWin = diff === "easy" ? 75 : diff === "hard" ? 280 : 150;
      const distMult = raceDistance === "half" ? 1.45 : 1.0;
      const classBonus = Math.round(playerPi * (diff === "easy" ? 0.08 : diff === "hard" ? 0.25 : 0.14));
      return Math.round(baseWin * distMult + classBonus);
    },
    [playerPi, raceDistance]
  );

  const stateRef = useRef({
    phase: "idle" as "idle" | "burnout" | "staging" | "racing" | "finished",
    treeStep: 0,
    playerDist: 0,
    playerSpeedMs: 0,
    playerRpm: 900,
    playerGear: 1,
    throttle: false,
    nos: false,
    nosRemaining: 100,
    tireHeat: 0,
    tireGripBonus: 1.0,
    oppDist: 0,
    oppSpeedMs: 0,
    startTime: 0,
    greenTime: 0,
    reactionRecorded: false,
    backfireTimer: 0,
    shiftBoostTimer: 0,
    bogTimer: 0,
    oppReactionMs: 180,
    oppSkill: 1.0,
    wheelSpin: 0,
    oppWheelSpin: 0,
    smoke: [] as Array<{ x: number; y: number; r: number; a: number; vx: number; vy: number }>,
  });

  const playSfx = useCallback((type: "shift" | "nos" | "cheer" | "beep") => {
    if (!soundRef.current) return;
    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!audioCtxRef.current) audioCtxRef.current = new AudioCtx();
      const ctx = audioCtxRef.current;
      if (ctx.state === "suspended") ctx.resume();

      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);
      const now = ctx.currentTime;

      if (type === "shift") {
        osc.type = "sawtooth";
        const pitch = activeEngineSwap.pitchMult || 1.0;
        osc.frequency.setValueAtTime(Math.round(120 * pitch), now);
        osc.frequency.exponentialRampToValueAtTime(Math.round(30 * pitch), now + 0.1);
        gain.gain.setValueAtTime(0.25, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
        osc.start(now);
        osc.stop(now + 0.1);
      } else if (type === "nos") {
        osc.type = "triangle";
        osc.frequency.setValueAtTime(800, now);
        osc.frequency.exponentialRampToValueAtTime(1400, now + 0.25);
        gain.gain.setValueAtTime(0.18, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
        osc.start(now);
        osc.stop(now + 0.25);
      } else if (type === "beep") {
        osc.type = "sine";
        osc.frequency.setValueAtTime(440, now);
        gain.gain.setValueAtTime(0.15, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
        osc.start(now);
        osc.stop(now + 0.12);
      } else {
        osc.type = "sine";
        osc.frequency.setValueAtTime(520, now);
        osc.frequency.exponentialRampToValueAtTime(1040, now + 0.35);
        gain.gain.setValueAtTime(0.2, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
        osc.start(now);
        osc.stop(now + 0.35);
      }
    } catch {
      // AudioContext unavailable
    }
  }, [activeEngineSwap.pitchMult]);

  const shiftUp = useCallback(() => {
    const s = stateRef.current;
    if (s.phase !== "racing") return;
    if (s.playerGear < car.gears) {
      const gbxLvl = upgrades.gearbox || 0;
      const ecuLvl = upgrades.ecu || 0;
      const baseSweetLow = Math.max(6300, 7300 - (gbxLvl + ecuLvl * 0.5) * 125);
      const sweetLow = difficulty === "easy" ? Math.max(5600, baseSweetLow - 650) : baseSweetLow;
      const sweetHigh = difficulty === "easy" ? 8800 : 8650;
      const earlyThresh = difficulty === "easy" ? 4600 : 5600;
      const preRpm = s.playerRpm;

      if (preRpm >= sweetLow && preRpm <= sweetHigh) {
        s.shiftBoostTimer = (difficulty === "easy" ? 36 : 28) + ecuLvl * 4;
        setShiftFeedback({ text: "PERFECT SHIFT!", tone: "good" });
      } else if (preRpm > sweetHigh) {
        s.bogTimer = difficulty === "easy" ? 8 : 18;
        setShiftFeedback({ text: "OVER-REVVING!", tone: "warn" });
      } else if (preRpm < earlyThresh) {
        s.bogTimer = difficulty === "easy" ? 12 : 26;
        setShiftFeedback({ text: "SHIFTED EARLY!", tone: "warn" });
      } else {
        setShiftFeedback(null);
      }

      const gearRatios = [3.85, 2.75, 2.02, 1.52, 1.18, 0.94, 0.76, 0.63, 0.53];
      const oldRatio = gearRatios[s.playerGear - 1] || 1.0;
      const newRatio = gearRatios[s.playerGear] || 0.55;
      s.playerGear += 1;
      s.playerRpm = Math.max(2200, Math.min(7200, s.playerRpm * (newRatio / oldRatio) * 1.04));
      s.backfireTimer = 12;
      setGear(s.playerGear);
      playSfx("shift");
    }
  }, [car.gears, difficulty, playSfx, upgrades.ecu, upgrades.gearbox]);

  const shiftDown = useCallback(() => {
    const s = stateRef.current;
    if (s.phase !== "racing") return;
    if (s.playerGear > 1) {
      s.playerGear -= 1;
      s.playerRpm = Math.min(8600, s.playerRpm * 1.32);
      setGear(s.playerGear);
      playSfx("shift");
    }
  }, [playSfx]);

  const activateNos = useCallback(() => {
    if ((upgrades.nitro || 0) > 0 && stateRef.current.nosRemaining > 0 && stateRef.current.phase === "racing") {
      stateRef.current.nos = true;
      playSfx("nos");
    }
  }, [playSfx, upgrades.nitro]);

  const deactivateNos = useCallback(() => {
    stateRef.current.nos = false;
  }, []);

  const startBurnout = useCallback(() => {
    clearTreeTimers();
    setRaceLocation((prev) => pickRandomLocation(prev));
    setRaceTimeOfDay((prev) => pickRandomTimeOfDay(prev));
    setOpponent(
      pickMatchedOpponent(car.id, playerPi, activePaint.bodyColor, difficulty, cars, factoryPaintsMap, nonFactoryPaints)
    );
    const s = stateRef.current;
    s.phase = "burnout";
    s.treeStep = 0;
    s.playerDist = 0;
    s.playerSpeedMs = 0;
    s.playerRpm = 950;
    s.playerGear = 1;
    s.oppDist = 0;
    s.oppSpeedMs = 0;
    s.throttle = false;
    s.nos = false;
    s.nosRemaining = 100;
    s.tireHeat = 0;
    s.tireGripBonus = 0.88;
    s.reactionRecorded = false;
    s.shiftBoostTimer = 0;
    s.bogTimer = 0;
    s.smoke = [];
    setPhase("burnout");
    setTreeStep(0);
    setRpm(950);
    setGear(1);
    setSpeedMph(0);
    setNosRemaining(100);
    setTireHeat(0);
    setReactionTime(null);
    setQuarterTime(null);
    setTrapSpeed(null);
    setFoul(false);
    setIsWinner(false);
    setScore(0);
    setCoinsWon(null);
    setShiftFeedback(null);
    setRoundSeq((r) => r + 1);
  }, [activePaint.bodyColor, car.id, cars, clearTreeTimers, difficulty, factoryPaintsMap, nonFactoryPaints, playerPi]);

  const stageCars = useCallback(() => {
    clearTreeTimers();
    const s = stateRef.current;
    s.phase = "staging";
    s.treeStep = 0;
    s.playerDist = 0;
    s.playerSpeedMs = 0;
    s.playerRpm = 1000;
    s.playerGear = 1;
    s.oppDist = 0;
    s.oppSpeedMs = 0;
    s.throttle = false;
    s.nos = false;
    s.nosRemaining = 100;
    s.reactionRecorded = false;
    s.shiftBoostTimer = 0;
    s.bogTimer = 0;
    s.oppReactionMs = difficulty === "easy" ? 450 + Math.random() * 220 : difficulty === "hard" ? 75 + Math.random() * 75 : 140 + Math.random() * 110;
    s.oppSkill = difficulty === "easy" ? 0.72 + Math.random() * 0.08 : difficulty === "hard" ? 1.07 + Math.random() * 0.06 : 0.98 + Math.random() * 0.06;

    const heat = s.tireHeat;
    s.tireGripBonus = heat >= 55 && heat <= 80 ? 1.18 : heat > 80 ? 0.82 : 0.88;

    setPhase("staging");
    setRpm(1000);
    setGear(1);
    setSpeedMph(0);
    setTreeStep(0);
    setFoul(false);
    setCoinsWon(null);
    setShiftFeedback(null);

    const preStageWait = 450 + Math.random() * 450;
    const t1 = window.setTimeout(() => {
      if (stateRef.current.phase !== "staging") return;
      stateRef.current.treeStep = 1;
      setTreeStep(1);
      playSfx("beep");

      const t2 = window.setTimeout(() => {
        if (stateRef.current.phase !== "staging") return;
        stateRef.current.treeStep = 2;
        setTreeStep(2);
        playSfx("beep");

        const t3 = window.setTimeout(() => {
          if (stateRef.current.phase !== "staging") return;
          stateRef.current.treeStep = 3;
          setTreeStep(3);
          playSfx("beep");

          const t4 = window.setTimeout(() => {
            if (stateRef.current.phase !== "staging") return;
            stateRef.current.treeStep = 4;
            stateRef.current.phase = "racing";
            stateRef.current.greenTime = performance.now();
            stateRef.current.startTime = performance.now();
            setTreeStep(4);
            setPhase("racing");
            playSfx("nos");
          }, 330);
          treeTimersRef.current.push(t4);
        }, 330);
        treeTimersRef.current.push(t3);
      }, 330);
      treeTimersRef.current.push(t2);
    }, preStageWait);
    treeTimersRef.current.push(t1);
  }, [clearTreeTimers, difficulty, playSfx]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = document.activeElement?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA") return;
      if (activeTab !== "race") return;

      if (e.code === "Space" || e.code === "KeyW" || e.code === "ArrowUp") {
        e.preventDefault();
        if (stateRef.current.phase === "idle") {
          startBurnout();
          return;
        }
        stateRef.current.throttle = true;
      } else if (e.code === "ShiftRight" || e.code === "KeyE") {
        e.preventDefault();
        shiftUp();
      } else if (e.code === "ControlRight" || e.code === "KeyQ") {
        e.preventDefault();
        shiftDown();
      } else if (e.code === "KeyN") {
        activateNos();
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === "Space" || e.code === "KeyW" || e.code === "ArrowUp") {
        stateRef.current.throttle = false;
      } else if (e.code === "KeyN") {
        deactivateNos();
      }
    };

    const onBlur = () => {
      stateRef.current.throttle = false;
      stateRef.current.nos = false;
    };

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    window.addEventListener("blur", onBlur);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("blur", onBlur);
    };
  }, [activeTab, activateNos, deactivateNos, shiftDown, shiftUp, startBurnout]);

  // Physics + Upgraded Twilight Drag Strip Renderer
  useEffect(() => {
    if (activeTab !== "race") return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let animId = 0;

    const loop = () => {
      animId = requestAnimationFrame(loop);
      const s = stateRef.current;
      const dt = 1 / 60;
      let playerPitch = 0;

      const psiNorm = (activeTune.tire_psi - 14) / 28;
      const ratioFactor = activeTune.gear_ratio / 3.5;
      const psiGripMult = 1.16 - psiNorm * 0.26;
      const psiDragMult = 1.05 - psiNorm * 0.1;
      const nosPowerBonus = (activeTune.nitro_tune / 100) * 0.38;
      const nosDrainRate = 0.42 + (activeTune.nitro_tune / 100) * 0.88;

      if (s.phase === "burnout") {
        if (s.throttle) {
          s.playerRpm = Math.min(8500, s.playerRpm + 130);
          s.tireHeat = Math.min(100, s.tireHeat + 0.62 + (1 - psiNorm) * 0.2);
          s.wheelSpin += 0.42;
          if (Math.random() < 0.7) {
            s.smoke.push({
              x: 158 + Math.random() * 14,
              y: 300 + Math.random() * 8,
              r: 5 + Math.random() * 6,
              a: 0.45,
              vx: -1.6 - Math.random() * 1.4,
              vy: -0.6 - Math.random() * 0.9,
            });
          }
        } else {
          s.playerRpm = Math.max(900, s.playerRpm - 90);
          s.tireHeat = Math.max(0, s.tireHeat - 0.15);
        }
        setRpm(Math.round(s.playerRpm));
        setTireHeat(Math.round(s.tireHeat));
      } else if (s.phase === "staging") {
        if (s.throttle && s.treeStep > 0 && s.treeStep < 4) {
          clearTreeTimers();
          s.treeStep = -1;
          s.phase = "finished";
          s.throttle = false;
          setTreeStep(-1);
          setFoul(true);
          setPhase("finished");
        } else {
          s.playerRpm = s.throttle
            ? Math.min(4800, s.playerRpm + 110)
            : Math.max(900, s.playerRpm - 100);
          setRpm(Math.round(s.playerRpm));
        }
      } else if (s.phase === "racing") {
        if (!s.reactionRecorded && s.throttle) {
          const rt = (performance.now() - s.greenTime) / 1000;
          setReactionTime(Number(rt.toFixed(3)));
          s.reactionRecorded = true;
        }

        const engLvl = upgrades.engine || 0;
        const turboLvl = upgrades.turbo || 0;
        const tyreLvl = upgrades.tyres || 0;
        const suspLvl = upgrades.suspension || 0;
        const gbxLvl = upgrades.gearbox || 0;
        const weightLvl = upgrades.weight || 0;
        const ecuLvl = upgrades.ecu || 0;
        const nosLvl = upgrades.nitro || 0;

        const hpMultiplier = car.power * activeEngineSwap.powerMult * (1 + engLvl * 0.09 + turboLvl * 0.08 + ecuLvl * 0.045);
        const gripMultiplier = Math.max(0.5, car.grip + activeEngineSwap.gripDelta) * (1 + tyreLvl * 0.11 + suspLvl * 0.08) * s.tireGripBonus * psiGripMult;
        const massDivisor = Math.max(1.38, 1.92 - weightLvl * 0.08);
        const shiftWindowWidth = 1 + gbxLvl * 0.07 + ecuLvl * 0.03;

        if (s.shiftBoostTimer > 0) s.shiftBoostTimer -= 1;
        if (s.bogTimer > 0) s.bogTimer -= 1;

        let engineForce = 0;
        if (s.throttle) {
          const gearRatios = [3.85, 2.75, 2.02, 1.52, 1.18, 0.94, 0.76, 0.63, 0.53];
          const currentRatio = gearRatios[s.playerGear - 1] || 0.6;
          const revSpeedScale = 0.75 + 0.25 * hpMultiplier;
          const rpmGain = revSpeedScale * (18 + 9 * currentRatio) * (0.82 + ratioFactor * 0.18);

          if (s.playerRpm >= 8900) {
            s.playerRpm = 8680;
            s.backfireTimer = 6;
          } else {
            s.playerRpm = Math.min(9000, s.playerRpm + rpmGain);
          }

          const rpmNorm = Math.min(1, s.playerRpm / 9000);
          const peakCurve = Math.max(0.42, Math.sin(rpmNorm * Math.PI * 0.78 + 0.25));
          // Sharp rev-limiter fuel cut + short-shift bogging so shifting timing matters (softer on easy)
          const revPenalty = s.playerRpm >= 8750 ? (difficulty === "easy" ? 0.48 : 0.14) : 1.0;
          const bogPenalty = s.bogTimer > 0 || s.playerRpm < 3600 ? (difficulty === "easy" ? 0.88 : 0.74) : 1.0;
          const shiftKick = s.shiftBoostTimer > 0 ? 1.14 + ecuLvl * 0.025 : 1.0;
          engineForce =
            peakCurve *
            revPenalty *
            bogPenalty *
            shiftKick *
            hpMultiplier *
            14.5 *
            currentRatio *
            shiftWindowWidth *
            (0.85 + ratioFactor * 0.15);

          if (s.nos && s.nosRemaining > 0) {
            engineForce *= 1.15 + nosPowerBonus + nosLvl * 0.07;
            s.nosRemaining = Math.max(0, s.nosRemaining - nosDrainRate);
            setNosRemaining(Math.round(s.nosRemaining));
          }
        } else {
          s.playerRpm = Math.max(1000, s.playerRpm - 85);
        }

        const maxTraction = gripMultiplier * 22;
        const effectiveForce = Math.min(engineForce, maxTraction);
        const topSpeedDragFactor = 1 / Math.pow(activeEngineSwap.topMult, 1.35);
        const aeroDrag = 0.0022 * topSpeedDragFactor * (0.78 + ratioFactor * 0.22) * psiDragMult * s.playerSpeedMs * s.playerSpeedMs;
        const accel = Math.max(-2.5, (effectiveForce - aeroDrag) / massDivisor);
        playerPitch = Math.max(-0.035, Math.min(0.015, -accel * 0.0014));

        s.playerSpeedMs = Math.max(0, s.playerSpeedMs + accel * dt);
        s.playerDist += s.playerSpeedMs * dt;
        s.wheelSpin += s.playerSpeedMs * 0.04;

        // Competitive opponent AI matched to opponent car & player's tuned class + difficulty
        const oppUpgradeMult = difficulty === "easy" ? 1 + totalUpgradeLevels * 0.012 : 1 + totalUpgradeLevels * 0.028;
        const oppElapsedMs = performance.now() - s.greenTime;
        if (oppElapsedMs >= s.oppReactionMs) {
          const oppMaxSpeed = 68 * opponent.top * oppUpgradeMult * s.oppSkill;
          const oppAccel =
            15.4 *
            opponent.power *
            oppUpgradeMult *
            s.oppSkill *
            (1 - Math.pow(Math.min(0.97, s.oppSpeedMs / oppMaxSpeed), 1.45));
          s.oppSpeedMs += oppAccel * dt;
          s.oppDist += s.oppSpeedMs * dt;
          s.oppWheelSpin += s.oppSpeedMs * 0.04;
        }

        setRpm(Math.round(s.playerRpm));
        const mph = Math.round(s.playerSpeedMs * 2.237);
        setSpeedMph(mph);

        if (s.playerDist >= targetDistM || s.oppDist >= targetDistM) {
          s.phase = "finished";
          s.throttle = false;
          s.nos = false;
          setPhase("finished");

          const elapsedSec = Math.max(4.5, (performance.now() - s.startTime) / 1000);
          const won = s.playerDist >= s.oppDist;
          setQuarterTime(Number(elapsedSec.toFixed(3)));
          setTrapSpeed(mph);
          setIsWinner(won);

          const baseScoreFactor = raceDistance === "half" ? 14800 : 8500;
          const diffMult = difficulty === "hard" ? 1.25 : difficulty === "easy" ? 0.85 : 1.0;
          const computedScore = Math.max(100, Math.min(2400, Math.round((baseScoreFactor / elapsedSec) * diffMult)));
          setScore(computedScore);
          if (won) playSfx("cheer");

          if (user) {
            api("/dragrace/finish", {
              method: "POST",
              body: {
                won,
                foul: false,
                difficulty,
                distance: raceDistance,
                player_pi: playerPi,
                elapsed_sec: elapsedSec,
              },
            })
              .then((res) => {
                if (res?.user) setUser(res.user);
                if (typeof res?.coins_awarded === "number") setCoinsWon(res.coins_awarded);
              })
              .catch(() => {
                // Ignore transient payout errors
              });
          } else {
            setCoinsWon(won ? estRewardFor(difficulty) : 0);
          }
        }
      }

      if (s.backfireTimer > 0) s.backfireTimer -= 1;

      drawDragStripScene(ctx, {
        W: canvas.width,
        H: canvas.height,
        playerDist: s.playerDist,
        playerSpeedMs: s.playerSpeedMs,
        oppDist: s.oppDist,
        targetDistM,
        raceDistance,
        location: raceLocation,
        timeOfDay: raceTimeOfDay,
        playerCarId: car.id,
        playerBodyColor: activePaint.bodyColor,
        playerAccentColor: activePaint.accentColor,
        playerLivery: carLiveries[car.id] || "none",
        playerWheelStyle: carCosmetics[car.id]?.wheelStyle || "stock",
        playerWheelColor: carCosmetics[car.id]?.wheelColor || "",
        playerTireStyle: carCosmetics[car.id]?.tireStyle || "street",
        playerFrontBumper: carCosmetics[car.id]?.frontBumper || "stock",
        playerRearBumper: carCosmetics[car.id]?.rearBumper || "stock",
        playerUnderglow: carCosmetics[car.id]?.underglow || "",
        playerBlower: carCosmetics[car.id]?.blower || "none",
        playerEngineSwap: activeEngineSwap.id,
        playerNos: s.nos && s.nosRemaining > 0,
        playerBackfire: s.backfireTimer > 0,
        playerWheelSpin: s.wheelSpin,
        playerPitch,
        oppCarId: opponent.carId,
        oppBodyColor: opponent.bodyColor,
        oppAccentColor: opponent.accentColor,
        oppWheelSpin: s.oppWheelSpin,
        smoke: s.smoke,
      });
    };

    animId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(animId);
  }, [
    activeEngineSwap.gripDelta,
    activeEngineSwap.id,
    activeEngineSwap.powerMult,
    activeEngineSwap.topMult,
    activePaint.accentColor,
    activePaint.bodyColor,
    activeTab,
    activeTune,
    car.grip,
    car.id,
    car.power,
    car.top,
    carCosmetics,
    carLiveries,
    clearTreeTimers,
    difficulty,
    estRewardFor,
    opponent,
    playSfx,
    playerPi,
    raceDistance,
    raceLocation,
    raceTimeOfDay,
    setUser,
    targetDistM,
    totalUpgradeLevels,
    upgrades,
    user,
  ]);

  const handleCarAction = async (targetCar: CarDef) => {
    setGarageMsg(null);
    if (!user) {
      if (targetCar.id === "fiesta") {
        setSelectedCarId("fiesta");
        setInspectedCarId(null);
      } else {
        setInspectedCarId(targetCar.id);
        setGarageMsg(`previewing ${targetCar.name} — log in to buy (${targetCar.price.toLocaleString()}c) and race it!`);
      }
      return;
    }

    setGarageBusy(true);
    try {
      if (ownedCars.includes(targetCar.id)) {
        await api("/garage/car/select", { method: "POST", body: { car: targetCar.id } });
        setSelectedCarId(targetCar.id);
        setInspectedCarId(null);
        setGarageMsg(`${targetCar.name} selected!`);
      } else {
        const res = await api("/garage/car/buy", { method: "POST", body: { car: targetCar.id } });
        if (res?.user) setUser(res.user);
        setOwnedCars((prev) => [...prev, targetCar.id]);
        setSelectedCarId(targetCar.id);
        setInspectedCarId(null);
        setGarageMsg(`bought ${targetCar.name}!`);
      }
    } catch (e: unknown) {
      setGarageMsg(e instanceof Error ? e.message : "could not update car");
    } finally {
      setGarageBusy(false);
    }
  };

  const selectedFactoryPaints = useMemo(
    () => factoryPaintsMap[garageCar.id] || DEFAULT_FACTORY_PAINTS[garageCar.id] || [],
    [garageCar.id, factoryPaintsMap]
  );
  const currentColorId = carColors[garageCar.id] || selectedFactoryPaints[0]?.id || "";
  const previewColorId = modDraft.colorId ?? currentColorId;
  const currentLiveryId = carLiveries[garageCar.id] || "none";
  const previewLiveryId = modDraft.liveryId ?? currentLiveryId;
  const currentEngineId = carEngineSwaps[garageCar.id] || "stock";
  const previewEngineId = modDraft.engineId ?? currentEngineId;
  const equippedCosmetics: Required<CarCosmetics> = useMemo(
    () => ({ ...DEFAULT_CAR_COSMETICS, ...(carCosmetics[garageCar.id] || {}) }),
    [garageCar.id, carCosmetics]
  );
  const previewCosmetics: Required<CarCosmetics> = useMemo(
    () => ({
      wheelStyle: modDraft.wheelStyle ?? equippedCosmetics.wheelStyle,
      wheelColor: modDraft.wheelColor ?? equippedCosmetics.wheelColor,
      tireStyle: modDraft.tireStyle ?? equippedCosmetics.tireStyle,
      frontBumper: modDraft.frontBumper ?? equippedCosmetics.frontBumper,
      rearBumper: modDraft.rearBumper ?? equippedCosmetics.rearBumper,
      underglow: modDraft.underglow ?? equippedCosmetics.underglow,
      blower: modDraft.blower ?? equippedCosmetics.blower,
    }),
    [equippedCosmetics, modDraft]
  );

  const customHexValue = /^#[0-9a-f]{6}$/i.test(previewColorId) ? previewColorId : previewPaint.bodyColor;

  const getPaintCostInfo = useCallback(
    (colorId: string) => {
      const facIdx = selectedFactoryPaints.findIndex((p) => p.id === colorId);
      const ownedList = ownedPaints[garageCar.id] || [];
      if (facIdx !== -1) {
        const owned = facIdx === 0 || ownedList.includes(colorId);
        return { label: selectedFactoryPaints[facIdx].name, owned, price: owned ? 0 : factoryPaintPrice };
      }
      const nf = nonFactoryPaints.find((p) => p.id === colorId);
      if (nf) {
        const owned = ownedList.includes(nf.id);
        return { label: nf.name, owned, price: owned ? 0 : (nf.price ?? 750) };
      }
      if (/^#[0-9a-f]{6}$/i.test(colorId)) {
        const hexKey = colorId.toLowerCase();
        const owned = ownedList.includes(hexKey);
        return { label: `Hex ${hexKey.toUpperCase()}`, owned, price: owned ? 0 : customHexPrice };
      }
      return { label: "Paint", owned: true, price: 0 };
    },
    [garageCar.id, customHexPrice, factoryPaintPrice, nonFactoryPaints, ownedPaints, selectedFactoryPaints]
  );

  const getCosmeticCostInfo = useCallback(
    (cat: keyof Required<CarCosmetics>, rawVal: string) => {
      const ownedList = ownedCosmetics[garageCar.id] || [];
      const findEntry = (
        arr: Array<{ id: string; name: string; price: number; hex?: string }>,
        v: string
      ) =>
        arr.find((x) => x.id === v || (typeof x.hex === "string" && x.hex.toLowerCase() === v.toLowerCase())) || arr[0];
      const map: Record<keyof Required<CarCosmetics>, Array<{ id: string; name: string; price: number; hex?: string }>> = {
        wheelStyle: WHEEL_STYLES,
        wheelColor: WHEEL_COLORS,
        tireStyle: TIRE_STYLES,
        frontBumper: FRONT_BUMPER_MODS,
        rearBumper: REAR_BUMPER_MODS,
        underglow: UNDERGLOW_COLORS,
        blower: BLOWER_MODS,
      };
      const entry = findEntry(map[cat], rawVal);
      const owned = entry.price === 0 || ownedList.includes(`${cat}:${entry.id}`);
      return { entry, owned, price: owned ? 0 : entry.price };
    },
    [garageCar.id, ownedCosmetics]
  );

  const pendingCartItems = useMemo(() => {
    const items: Array<{ key: string; catLabel: string; name: string; price: number; owned: boolean; remove: () => void }> = [];
    if (modDraft.colorId !== undefined && modDraft.colorId !== currentColorId) {
      const info = getPaintCostInfo(modDraft.colorId);
      items.push({
        key: "colorId",
        catLabel: "PAINT",
        name: info.label,
        price: info.price,
        owned: info.owned,
        remove: () => setModDraft((d) => { const n = { ...d }; delete n.colorId; return n; }),
      });
    }
    if (modDraft.liveryId !== undefined && modDraft.liveryId !== currentLiveryId) {
      const lv = liveriesCatalog.find((l) => l.id === modDraft.liveryId);
      if (lv) {
        const owned = lv.price === 0 || (ownedLiveries[garageCar.id] || []).includes(lv.id);
        items.push({
          key: "liveryId",
          catLabel: "WRAP",
          name: lv.name,
          price: owned ? 0 : lv.price,
          owned,
          remove: () => setModDraft((d) => { const n = { ...d }; delete n.liveryId; return n; }),
        });
      }
    }
    if (modDraft.engineId !== undefined && modDraft.engineId !== currentEngineId) {
      const eng = engineSwapsCatalog.find((e) => e.id === modDraft.engineId);
      if (eng) {
        const owned = eng.price === 0 || (ownedEngineSwaps[garageCar.id] || []).includes(eng.id);
        items.push({
          key: "engineId",
          catLabel: "ENGINE",
          name: `${eng.code} (${eng.name})`,
          price: owned ? 0 : eng.price,
          owned,
          remove: () => setModDraft((d) => { const n = { ...d }; delete n.engineId; return n; }),
        });
      }
    }
    const cosLabels: Array<[keyof Required<CarCosmetics>, string]> = [
      ["wheelStyle", "WHEELS"],
      ["wheelColor", "RIMS"],
      ["tireStyle", "TIRES"],
      ["frontBumper", "FRONT"],
      ["rearBumper", "REAR"],
      ["underglow", "GLOW"],
      ["blower", "BLOWER"],
    ];
    for (const [k, label] of cosLabels) {
      if (modDraft[k] !== undefined && modDraft[k] !== equippedCosmetics[k]) {
        const info = getCosmeticCostInfo(k, modDraft[k]!);
        items.push({
          key: k,
          catLabel: label,
          name: info.entry.name,
          price: info.price,
          owned: info.owned,
          remove: () => setModDraft((d) => { const n = { ...d }; delete n[k]; return n; }),
        });
      }
    }
    return items;
  }, [
    garageCar.id,
    currentColorId,
    currentEngineId,
    currentLiveryId,
    engineSwapsCatalog,
    equippedCosmetics,
    getCosmeticCostInfo,
    getPaintCostInfo,
    liveriesCatalog,
    modDraft,
    ownedEngineSwaps,
    ownedLiveries,
  ]);

  const pendingTotalCost = useMemo(
    () => pendingCartItems.reduce((sum, i) => sum + (i.owned ? 0 : i.price), 0),
    [pendingCartItems]
  );

  const handleSelectPaint = async (colorId: string, label: string) => {
    setGarageMsg(null);
    const info = getPaintCostInfo(colorId);
    if (!user || !garageCarOwned) {
      setModDraft((d) => ({ ...d, colorId }));
      setGarageMsg(
        !user
          ? `previewing ${label}${info.price > 0 ? ` (${info.price.toLocaleString()}c — log in to buy)` : " (log in to save)"}`
          : `previewing ${label} on ${garageCar.name} — buy the car first to equip mods!`
      );
      return;
    }
    const hasUnownedPending = pendingTotalCost > 0;
    if (!info.owned || hasUnownedPending) {
      setModDraft((d) => {
        if (colorId === currentColorId) {
          const n = { ...d };
          delete n.colorId;
          return n;
        }
        return { ...d, colorId };
      });
      if (!info.owned) {
        setGarageMsg(`previewing ${label} (${info.price.toLocaleString()}c) — click BUY & EQUIP in preview window!`);
      }
      return;
    }
    setGarageBusy(true);
    try {
      const res = await api("/garage/car/color", {
        method: "POST",
        body: { car: garageCar.id, color_id: colorId },
      });
      if (res?.car_colors) setCarColors(res.car_colors);
      if (res?.owned_paints) setOwnedPaints(res.owned_paints);
      if (res?.user) setUser(res.user);
      setModDraft((d) => { const n = { ...d }; delete n.colorId; return n; });
      setGarageMsg(`painted ${garageCar.name} ${label}!`);
    } catch (e: unknown) {
      setGarageMsg(e instanceof Error ? e.message : "could not paint car");
    } finally {
      setGarageBusy(false);
    }
  };

  const handleSelectLivery = async (lv: CarLiveryDef) => {
    setGarageMsg(null);
    const ownedList = ownedLiveries[garageCar.id] || [];
    const isOwned = lv.price === 0 || ownedList.includes(lv.id);
    if (!user || !garageCarOwned) {
      setModDraft((d) => ({ ...d, liveryId: lv.id }));
      setGarageMsg(
        !user
          ? `previewing ${lv.name}${lv.price > 0 ? ` (${lv.price.toLocaleString()}c — log in to buy)` : " (log in to save)"}`
          : `previewing ${lv.name} on ${garageCar.name} — buy the car first to equip wraps!`
      );
      return;
    }
    const hasUnownedPending = pendingTotalCost > 0;
    if (!isOwned || hasUnownedPending) {
      setModDraft((d) => {
        if (lv.id === currentLiveryId) {
          const n = { ...d };
          delete n.liveryId;
          return n;
        }
        return { ...d, liveryId: lv.id };
      });
      if (!isOwned) {
        setGarageMsg(`previewing ${lv.name} (${lv.price.toLocaleString()}c) — click BUY & EQUIP in preview window!`);
      }
      return;
    }
    setGarageBusy(true);
    try {
      const res = await api("/garage/car/livery", {
        method: "POST",
        body: { car: garageCar.id, livery_id: lv.id },
      });
      if (res?.car_liveries) setCarLiveries(res.car_liveries);
      if (res?.owned_liveries) setOwnedLiveries(res.owned_liveries);
      if (res?.user) setUser(res.user);
      setModDraft((d) => { const n = { ...d }; delete n.liveryId; return n; });
      setGarageMsg(`applied ${lv.name} wrap to ${garageCar.name}!`);
    } catch (e: unknown) {
      setGarageMsg(e instanceof Error ? e.message : "could not apply wrap");
    } finally {
      setGarageBusy(false);
    }
  };

  const handleSelectCosmetic = async (cat: keyof Required<CarCosmetics>, val: string) => {
    setGarageMsg(null);
    const info = getCosmeticCostInfo(cat, val);
    if (!user || !garageCarOwned) {
      setModDraft((d) => ({ ...d, [cat]: val }));
      setGarageMsg(
        !user
          ? `previewing ${info.entry.name}${info.price > 0 ? ` (${info.price.toLocaleString()}c — log in to buy)` : " (log in to save)"}`
          : `previewing ${info.entry.name} on ${garageCar.name} — buy the car first to equip mods!`
      );
      return;
    }
    const hasUnownedPending = pendingTotalCost > 0;
    if (!info.owned || hasUnownedPending) {
      setModDraft((d) => {
        if (val === equippedCosmetics[cat]) {
          const n = { ...d };
          delete n[cat];
          return n;
        }
        return { ...d, [cat]: val };
      });
      if (!info.owned) {
        setGarageMsg(`previewing ${info.entry.name} (${info.price.toLocaleString()}c) — click BUY & EQUIP in preview window!`);
      }
      return;
    }
    setGarageBusy(true);
    try {
      const res = await api("/garage/car/cosmetic", {
        method: "POST",
        body: { car: garageCar.id, category: cat, value: val },
      });
      if (res?.car_cosmetics) setCarCosmetics(res.car_cosmetics);
      if (res?.owned_cosmetics) setOwnedCosmetics(res.owned_cosmetics);
      if (res?.user) setUser(res.user);
      setModDraft((d) => { const n = { ...d }; delete n[cat]; return n; });
      setGarageMsg(`equipped ${info.entry.name} on ${garageCar.name}!`);
    } catch (e: unknown) {
      setGarageMsg(e instanceof Error ? e.message : "could not update visual mod");
    } finally {
      setGarageBusy(false);
    }
  };

  const handleResetCosmetics = async () => {
    setGarageMsg(null);
    setModDraft((d) => {
      const n = { ...d };
      delete n.wheelStyle;
      delete n.wheelColor;
      delete n.tireStyle;
      delete n.frontBumper;
      delete n.rearBumper;
      delete n.underglow;
      delete n.blower;
      return n;
    });
    if (!user || !garageCarOwned) return;
    setGarageBusy(true);
    try {
      const res = await api("/garage/car/cosmetics/reset", { method: "POST", body: { car: garageCar.id } });
      if (res?.car_cosmetics) setCarCosmetics(res.car_cosmetics);
      if (res?.user) setUser(res.user);
      setGarageMsg(`reset visual mods on ${garageCar.name} to stock.`);
    } catch (e: unknown) {
      setGarageMsg(e instanceof Error ? e.message : "could not reset visual mods");
    } finally {
      setGarageBusy(false);
    }
  };

  const handleSelectEngine = async (eng: EngineSwapDef) => {
    setGarageMsg(null);
    const owned = eng.price === 0 || (ownedEngineSwaps[garageCar.id] || []).includes(eng.id);
    if (!user || !garageCarOwned) {
      setModDraft((d) => ({ ...d, engineId: eng.id }));
      setGarageMsg(
        !user
          ? `previewing ${eng.code}${eng.price > 0 ? ` (${eng.price.toLocaleString()}c — log in to buy)` : " (log in to save)"}`
          : `previewing ${eng.code} on ${garageCar.name} — buy the car first to install engine swaps!`
      );
      return;
    }
    const hasUnownedPending = pendingTotalCost > 0;
    if (!owned || hasUnownedPending) {
      setModDraft((d) => {
        if (eng.id === currentEngineId) {
          const n = { ...d };
          delete n.engineId;
          return n;
        }
        return { ...d, engineId: eng.id };
      });
      if (!owned) {
        setGarageMsg(`previewing ${eng.name} (${eng.price.toLocaleString()}c) — click BUY & EQUIP in preview window!`);
      }
      return;
    }
    setGarageBusy(true);
    try {
      const res = await api("/garage/car/engine", {
        method: "POST",
        body: { car: garageCar.id, engine_id: eng.id },
      });
      if (res?.car_engine_swaps) setCarEngineSwaps(res.car_engine_swaps);
      if (res?.owned_engine_swaps) setOwnedEngineSwaps(res.owned_engine_swaps);
      if (res?.user) setUser(res.user);
      setModDraft((d) => { const n = { ...d }; delete n.engineId; return n; });
      setGarageMsg(`installed ${eng.name} in ${garageCar.name}!`);
    } catch (e: unknown) {
      setGarageMsg(e instanceof Error ? e.message : "engine swap failed");
    } finally {
      setGarageBusy(false);
    }
  };

  const handleBuyModBuild = async () => {
    setGarageMsg(null);
    if (!user) {
      setGarageMsg("log in to purchase and equip your custom build.");
      return;
    }
    if (!garageCarOwned) {
      setGarageMsg(`buy ${garageCar.name} first before equipping mods.`);
      return;
    }
    if (pendingCartItems.length === 0) return;
    const cosmeticsPayload: Record<string, string> = {};
    if (modDraft.wheelStyle !== undefined) cosmeticsPayload.wheelStyle = modDraft.wheelStyle;
    if (modDraft.wheelColor !== undefined) cosmeticsPayload.wheelColor = modDraft.wheelColor;
    if (modDraft.tireStyle !== undefined) cosmeticsPayload.tireStyle = modDraft.tireStyle;
    if (modDraft.frontBumper !== undefined) cosmeticsPayload.frontBumper = modDraft.frontBumper;
    if (modDraft.rearBumper !== undefined) cosmeticsPayload.rearBumper = modDraft.rearBumper;
    if (modDraft.underglow !== undefined) cosmeticsPayload.underglow = modDraft.underglow;
    if (modDraft.blower !== undefined) cosmeticsPayload.blower = modDraft.blower;

    setGarageBusy(true);
    try {
      const res = await api("/garage/car/mods/buy", {
        method: "POST",
        body: {
          car: garageCar.id,
          ...(modDraft.colorId !== undefined ? { color_id: modDraft.colorId } : {}),
          ...(modDraft.liveryId !== undefined ? { livery_id: modDraft.liveryId } : {}),
          ...(modDraft.engineId !== undefined ? { engine_id: modDraft.engineId } : {}),
          ...(Object.keys(cosmeticsPayload).length > 0 ? { cosmetics: cosmeticsPayload } : {}),
        },
      });
      if (res?.car_colors) setCarColors(res.car_colors);
      if (res?.owned_paints) setOwnedPaints(res.owned_paints);
      if (res?.car_liveries) setCarLiveries(res.car_liveries);
      if (res?.owned_liveries) setOwnedLiveries(res.owned_liveries);
      if (res?.car_cosmetics) setCarCosmetics(res.car_cosmetics);
      if (res?.owned_cosmetics) setOwnedCosmetics(res.owned_cosmetics);
      if (res?.car_engine_swaps) setCarEngineSwaps(res.car_engine_swaps);
      if (res?.owned_engine_swaps) setOwnedEngineSwaps(res.owned_engine_swaps);
      if (res?.user) setUser(res.user);
      setModDraft({});
      setGarageMsg(
        res?.spent > 0
          ? `bought & equipped ${pendingCartItems.length} mod(s) for ${Number(res.spent).toLocaleString()} coins!`
          : `equipped ${pendingCartItems.length} mod(s) on ${garageCar.name}!`
      );
    } catch (e: unknown) {
      setGarageMsg(e instanceof Error ? e.message : "could not buy mod build");
    } finally {
      setGarageBusy(false);
    }
  };

  const handleBuyPart = async (part: GaragePart) => {
    setGarageMsg(null);
    if (!user) {
      setGarageMsg("log in to buy performance upgrades.");
      return;
    }
    if (part.cost === null) return;
    setGarageBusy(true);
    try {
      const res = await api("/garage/buy", { method: "POST", body: { part: part.id } });
      if (res?.user) setUser(res.user);
      if (res?.levels) setUpgrades(res.levels);
      await loadGarage();
      setGarageMsg(`upgraded ${part.name}!`);
    } catch (e: unknown) {
      setGarageMsg(e instanceof Error ? e.message : "upgrade failed");
    } finally {
      setGarageBusy(false);
    }
  };

  const handleTuneField = (field: keyof CarTune, value: number) => {
    setCarTunes((prev) => ({
      ...prev,
      [garageCar.id]: {
        ...(prev[garageCar.id] || DEFAULT_TUNE),
        [field]: value,
      },
    }));
  };

  const handleSaveTune = async (overrideTune?: CarTune) => {
    const nextTune = overrideTune || garageTune;
    setGarageMsg(null);
    if (!garageCarOwned) {
      setGarageMsg(`buy ${garageCar.name} first to save a tune.`);
      return;
    }
    setCarTunes((prev) => ({ ...prev, [garageCar.id]: nextTune }));
    if (!user) {
      setGarageMsg(`applied tune to ${garageCar.name} for this session (log in to save).`);
      return;
    }
    setGarageBusy(true);
    try {
      const res = await api("/garage/car/tune", {
        method: "POST",
        body: {
          car: garageCar.id,
          gear_ratio: nextTune.gear_ratio,
          nitro_tune: nextTune.nitro_tune,
          tire_psi: nextTune.tire_psi,
        },
      });
      if (res?.car_tunes) setCarTunes(res.car_tunes);
      if (res?.user) setUser(res.user);
      setGarageMsg(
        res?.spent > 0
          ? `flashed custom tune for ${garageCar.name} (-${res.spent} coins)!`
          : `saved tuning setup for ${garageCar.name}!`
      );
    } catch (e: unknown) {
      setGarageMsg(e instanceof Error ? e.message : "could not save tune");
    } finally {
      setGarageBusy(false);
    }
  };

  const gbxLevel = upgrades.gearbox || 0;
  const ecuLevel = upgrades.ecu || 0;
  const baseSweetLowUi = Math.max(6300, 7300 - (gbxLevel + ecuLevel * 0.5) * 125);
  const sweetLowRpm = difficulty === "easy" ? Math.max(5600, baseSweetLowUi - 650) : baseSweetLowUi;
  const sweetHighRpm = difficulty === "easy" ? 8800 : 8650;
  const maxGaugeRpm = 9000;
  const isSweetZone = rpm >= sweetLowRpm && rpm <= sweetHighRpm;
  const isOverRev = rpm > sweetHighRpm;
  const isBuildZone = rpm >= 5000 && rpm < sweetLowRpm;
  const revDots = useMemo(() => Array.from({ length: 18 }, (_, i) => Math.round(1200 + (i / 17) * (9000 - 1200))), []);

  return (
    <div className={`eb-game wide ${activeTab === "garage" ? "is-garage" : ""}`} data-testid="game-dragrace">
      <div className="eb-game-main min-w-0">
        <div className="eb-hud">
          <span className={`eb-hud-item ${isSweetZone ? "hot" : ""}`}>
            RPM <b>{rpm}</b>
            {phase === "racing" && isSweetZone && gear < car.gears && (
              <b className="ml-1.5 text-[var(--eb-lime)]">GEAR UP!</b>
            )}
            {phase === "racing" && isOverRev && (
              <b className="ml-1.5 text-red-400">LIMIT!</b>
            )}
          </span>
          <span className="eb-hud-item">
            GEAR <b>{gear}/{car.gears}</b>
          </span>
          <span className="eb-hud-item">
            SPEED <b>{speedMph} MPH</b>
          </span>
          <span className="eb-hud-item">
            CLASS <ForzaBadge carClass={playerClass} pi={playerPi} />
          </span>
          <span className="eb-hud-item">
            NOS <b>{nosRemaining}%</b>
          </span>
          {shiftFeedback && phase === "racing" && (
            <span className={`eb-hud-item ${shiftFeedback.tone === "good" ? "hot" : ""}`}>
              <b style={{ color: shiftFeedback.tone === "good" ? "var(--eb-lime)" : "#f87171" }}>
                {shiftFeedback.text}
              </b>
            </span>
          )}
        </div>

        <div className="eb-game-subbar">
          <div className="eb-game-subbar-group">
            <button
              className={`eb-toggle ${activeTab === "race" ? "on" : ""}`}
              onClick={() => setActiveTab("race")}
            >
              RACE STRIP
            </button>
            <button
              className={`eb-toggle ${activeTab === "garage" ? "on" : ""}`}
              onClick={() => {
                clearTreeTimers();
                stateRef.current.throttle = false;
                stateRef.current.nos = false;
                setActiveTab("garage");
              }}
              data-testid="dragrace-garage-tab"
            >
              <Wrench size={12} /> GARAGE ({car.name.toUpperCase()})
            </button>
          </div>

          <div className="eb-game-subbar-group">
            <span className="text-[11px] font-mono hidden md:inline-flex items-center gap-1.5" style={{ color: "var(--eb-dim)" }}>
              <span>YOU:</span>
              <ForzaBadge carClass={playerClass} pi={playerPi} />
              <b style={{ color: "var(--eb-white)" }}>{car.name}</b>
              <span>VS</span>
              <b style={{ color: "#facc15" }}>{opponent.driverName}</b>
              <ForzaBadge carClass={opponent.carClass} pi={opponent.pi} />
              <b style={{ color: "var(--eb-cyan)" }}>{opponent.name}</b>
            </span>
            <button
              className={`eb-toggle ${soundEnabled ? "on" : ""}`}
              onClick={() => setSoundEnabled((s) => !s)}
            >
              {soundEnabled ? <Volume2 size={13} /> : <VolumeX size={13} />} SOUND: {soundEnabled ? "ON" : "OFF"}
            </button>
          </div>
        </div>

        {activeTab === "race" && (
          <div className="flex flex-col gap-1.5 px-3 py-1.5 border border-[var(--eb-line)] bg-[#0b0d15] text-[11px] font-mono">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <span style={{ color: "var(--eb-dim)" }}>STRIP:</span>
                <button
                  className={`eb-toggle ${raceDistance === "quarter" ? "on" : ""}`}
                  disabled={phase === "staging" || phase === "racing"}
                  onClick={() => setRaceDistance("quarter")}
                  data-testid="dragrace-dist-quarter"
                >
                  1/4 MILE
                </button>
                <button
                  className={`eb-toggle ${raceDistance === "half" ? "on" : ""}`}
                  disabled={phase === "staging" || phase === "racing"}
                  onClick={() => setRaceDistance("half")}
                  data-testid="dragrace-dist-half"
                >
                  1/2 MILE (1.45× PAY)
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <span style={{ color: "var(--eb-dim)" }}>RIVAL:</span>
                {(["easy", "medium", "hard"] as const).map((d) => (
                  <button
                    key={d}
                    className={`eb-toggle ${difficulty === d ? "on" : ""}`}
                    disabled={phase === "staging" || phase === "racing"}
                    onClick={() => setDifficulty(d)}
                    data-testid={`dragrace-diff-${d}`}
                  >
                    {d.toUpperCase()} (+{estRewardFor(d)}c)
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-[var(--eb-line)]/50">
              <span style={{ color: "var(--eb-dim)" }}>LOCATION:</span>
              {(() => {
                const activeLoc = DRAG_LOCATIONS.find((l) => l.id === raceLocation) || DRAG_LOCATIONS[0];
                const activeTod = DRAG_TIMES_OF_DAY.find((t) => t.id === raceTimeOfDay) || DRAG_TIMES_OF_DAY[0];
                return (
                  <>
                    <b className="text-white" data-testid="dragrace-location-name">
                      {activeLoc.name} <span style={{ color: "var(--eb-dim)" }}>({activeLoc.region})</span>
                    </b>
                    <span style={{ color: "var(--eb-dim)" }}>• TIME:</span>
                    <b className="text-white" data-testid="dragrace-time-of-day">{activeTod.label}</b>
                  </>
                );
              })()}
            </div>
          </div>
        )}

        {activeTab === "race" ? (
          <>
            <div
              className="eb-canvas-wrap"
              style={
                hasCustomDragLivery
                  ? {
                      width: "100%",
                      ...swatchCss(dragLivery),
                      padding: 6,
                      borderColor: dragLivery?.value || "var(--eb-cyan)",
                    }
                  : { width: "100%" }
              }
            >
              <canvas
                ref={canvasRef}
                width={760}
                height={340}
                className="eb-canvas"
                style={{ width: "100%", height: "auto", imageRendering: "auto" }}
                data-testid="dragrace-canvas"
              />

              {(phase === "burnout" || phase === "staging" || phase === "racing") && (
                <div
                  className="absolute top-2.5 inset-x-0 flex flex-col items-center gap-1.5 pointer-events-none px-3 z-20"
                  data-testid="dragrace-rev-hud"
                >
                  <div className="w-full max-w-[430px] rounded-xl bg-[#070910]/85 backdrop-blur-md border border-white/15 px-3.5 py-2 shadow-[0_10px_30px_rgba(0,0,0,0.65)]">
                    {/* Sequential CSR2-inspired modern LED rev dots */}
                    <div className="flex items-center justify-between gap-1 mb-1.5" data-testid="dragrace-rev-dots">
                      {revDots.map((dotRpm, idx) => {
                        const lit = rpm >= dotRpm;
                        const inSweetTarget = dotRpm >= sweetLowRpm && dotRpm <= sweetHighRpm;
                        const inLimitTarget = dotRpm > sweetHighRpm;

                        let dotBg = "bg-white/12";
                        let dotGlow = "";
                        let targetRing = inSweetTarget
                          ? "ring-1 ring-emerald-400/75"
                          : inLimitTarget
                          ? "ring-1 ring-red-500/55"
                          : "ring-1 ring-white/10";

                        if (lit) {
                          if (inLimitTarget) {
                            dotBg = "bg-red-500";
                            dotGlow = "shadow-[0_0_10px_#ef4444,0_0_4px_#fca5a5]";
                            targetRing = "ring-1 ring-red-300";
                          } else if (inSweetTarget) {
                            dotBg = "bg-emerald-400";
                            dotGlow = "shadow-[0_0_11px_#34d399,0_0_4px_#bbf7d0]";
                            targetRing = "ring-1 ring-emerald-200";
                          } else if (dotRpm >= 5400) {
                            dotBg = "bg-amber-400";
                            dotGlow = "shadow-[0_0_8px_#fbbf24]";
                            targetRing = "ring-1 ring-amber-200/70";
                          } else {
                            dotBg = "bg-sky-400";
                            dotGlow = "shadow-[0_0_7px_#38bdf8]";
                            targetRing = "ring-1 ring-sky-200/60";
                          }
                        }

                        return (
                          <span
                            key={idx}
                            className={`h-2.5 flex-1 rounded-full transition-all duration-75 ${dotBg} ${dotGlow} ${targetRing} ${
                              lit && isOverRev && inLimitTarget ? "animate-pulse" : ""
                            }`}
                          />
                        );
                      })}
                    </div>

                    {/* Modern smooth tach bar with sweet-spot bracket */}
                    <div className="relative h-1.5 w-full rounded-full bg-white/10 overflow-hidden mb-2">
                      <div
                        className="absolute top-0 bottom-0 bg-emerald-400/25 border-x border-emerald-400/80"
                        style={{
                          left: `${(sweetLowRpm / maxGaugeRpm) * 100}%`,
                          width: `${((sweetHighRpm - sweetLowRpm) / maxGaugeRpm) * 100}%`,
                        }}
                      />
                      <div
                        className="h-full rounded-full transition-all duration-75"
                        style={{
                          width: `${Math.min(100, Math.max(0, (rpm / maxGaugeRpm) * 100))}%`,
                          background: isOverRev
                            ? "linear-gradient(90deg,#38bdf8,#f59e0b,#ef4444)"
                            : isSweetZone
                            ? "linear-gradient(90deg,#38bdf8,#fbbf24,#34d399)"
                            : "linear-gradient(90deg,#0ea5e9,#38bdf8,#f59e0b)",
                        }}
                      />
                    </div>

                    {/* Telemetry + 3 CSR2 Shift Timing Dots + GEAR UP cue */}
                    <div className="flex items-center justify-between gap-2 text-[11px] font-mono">
                      <div className="flex items-center gap-2">
                        <span className="px-1.5 py-0.5 rounded bg-white/10 border border-white/15 font-bold text-white tracking-wider">
                          G{gear}/{car.gears}
                        </span>
                        <span className="tabular-nums text-white/90 font-semibold">
                          {rpm.toLocaleString()} <span className="text-[9px] text-white/50">RPM</span>
                        </span>
                        <span className="tabular-nums text-cyan-300 font-semibold">
                          {speedMph} <span className="text-[9px] text-cyan-200/60">MPH</span>
                        </span>
                      </div>

                      {/* Shift timing indicator dots */}
                      <div className="flex items-center gap-2" data-testid="dragrace-shift-dots">
                        <div className="flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-black/70 border border-white/10">
                          <span
                            className={`w-2.5 h-2.5 rounded-full transition-all ${
                              isBuildZone
                                ? "bg-amber-400 shadow-[0_0_8px_#fbbf24]"
                                : "bg-neutral-700"
                            }`}
                          />
                          <span
                            className={`w-3 h-3 rounded-full transition-all ${
                              isSweetZone && (phase !== "racing" || gear < car.gears)
                                ? "bg-emerald-400 shadow-[0_0_12px_#34d399] scale-110"
                                : "bg-emerald-950/80 ring-1 ring-emerald-500/40"
                            }`}
                          />
                          <span
                            className={`w-2.5 h-2.5 rounded-full transition-all ${
                              isOverRev
                                ? "bg-red-500 shadow-[0_0_10px_#ef4444] animate-pulse"
                                : "bg-neutral-700"
                            }`}
                          />
                        </div>

                        <span
                          className={`text-[10px] font-bold tracking-wider uppercase px-2 py-0.5 rounded ${
                            phase === "burnout"
                              ? "bg-orange-500/20 text-orange-300 border border-orange-400/40"
                              : phase === "staging"
                              ? "bg-cyan-500/20 text-cyan-300 border border-cyan-400/40"
                              : gear >= car.gears
                              ? "bg-sky-500/20 text-sky-300 border border-sky-400/40"
                              : isOverRev
                              ? "bg-red-500/30 text-red-300 border border-red-400 animate-pulse"
                              : isSweetZone
                              ? "bg-emerald-500/30 text-emerald-300 border border-emerald-400 shadow-[0_0_12px_rgba(52,211,153,0.45)] animate-pulse"
                              : isBuildZone
                              ? "bg-amber-500/20 text-amber-300 border border-amber-400/40"
                              : "bg-white/5 text-white/60 border border-white/10"
                          }`}
                          data-testid="dragrace-shift-cue"
                        >
                          {phase === "burnout"
                            ? "WARM TIRES"
                            : phase === "staging"
                            ? "HOLD LAUNCH"
                            : gear >= car.gears
                            ? "MAX GEAR"
                            : isOverRev
                            ? "GEAR UP!"
                            : isSweetZone
                            ? "GEAR UP!"
                            : isBuildZone
                            ? "READY..."
                            : "REVVING"}
                        </span>
                      </div>
                    </div>
                  </div>

                  {phase === "staging" && (
                    <div
                      className="flex items-center gap-3 px-4 py-2 rounded-xl bg-[#05070c]/95 border-2 border-white shadow-[0_8px_28px_rgba(0,0,0,0.85)]"
                      data-testid="dragrace-start-lights"
                    >
                      <div className="flex items-center gap-1 pr-2 border-r border-white/20">
                        <div className="w-3 h-3 rounded-full bg-cyan-400 shadow-[0_0_10px_#22d3ee]" />
                        <div className="w-3 h-3 rounded-full bg-cyan-400 shadow-[0_0_10px_#22d3ee]" />
                        <span className="ml-1.5 text-[10px] font-mono font-bold tracking-wider text-cyan-300">
                          STAGE
                        </span>
                      </div>

                      <div className="flex items-center gap-2.5">
                        {[1, 2, 3].map((step) => {
                          const on = treeStep >= step && treeStep !== -1;
                          return (
                            <div
                              key={step}
                              className={`w-7 h-7 rounded-full border-2 transition-all ${
                                on
                                  ? "bg-amber-400 border-amber-100 shadow-[0_0_18px_#fbbf24,0_0_32px_rgba(251,191,36,0.65)] scale-110"
                                  : "bg-neutral-900 border-neutral-600"
                              }`}
                            />
                          );
                        })}
                        <div
                          className={`w-7 h-7 rounded-full border-2 transition-all ${
                            treeStep === 4
                              ? "bg-emerald-400 border-emerald-100 shadow-[0_0_20px_#34d399,0_0_36px_rgba(52,211,153,0.75)] scale-110"
                              : treeStep === -1
                              ? "bg-red-500 border-red-200 shadow-[0_0_20px_#ef4444]"
                              : "bg-neutral-900 border-neutral-600"
                          }`}
                        />
                      </div>

                      <span
                        className={`text-xs font-mono font-black tracking-wider min-w-[48px] text-right ${
                          treeStep === 4
                            ? "text-emerald-300"
                            : treeStep === -1
                            ? "text-red-400"
                            : treeStep >= 1
                            ? "text-amber-300"
                            : "text-white/70"
                        }`}
                      >
                        {treeStep === 4 ? "GO!" : treeStep === -1 ? "FOUL!" : treeStep >= 1 ? `${4 - treeStep}...` : "SET"}
                      </span>
                    </div>
                  )}

                  {phase === "burnout" && (
                    <div className="px-3 py-1.5 rounded-lg bg-black/85 border border-white/25 text-center">
                      <div className="text-[10px] font-mono text-white uppercase mb-1 flex items-center justify-center gap-1">
                        <Flame size={12} className="text-orange-400" /> TIRE WARMUP ({tireHeat}%)
                      </div>
                      <div className="w-48 h-2.5 bg-neutral-800 border border-white/30 relative overflow-hidden mx-auto">
                        <div
                          className="h-full transition-all"
                          style={{
                            width: `${tireHeat}%`,
                            backgroundColor: tireHeat < 55 ? "#3b82f6" : tireHeat <= 80 ? "#b6ff00" : "#ef4444",
                          }}
                        />
                        <div className="absolute top-0 bottom-0 left-[55%] w-[25%] border-x border-white/70 bg-white/15" />
                      </div>
                      <div className="text-[9px] font-mono mt-0.5 text-white/75">
                        {tireHeat < 55 ? "HOLD GAS TO WARM TIRES (55-80%)" : tireHeat <= 80 ? "OPTIMAL GRIP — CLICK STAGE CAR!" : "OVERHEATED — GRIP PENALTY!"}
                      </div>
                    </div>
                  )}

                  {phase === "racing" && shiftFeedback && (
                    <div
                      className={`px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold tracking-wider border ${
                        shiftFeedback.tone === "good"
                          ? "bg-emerald-500/25 text-emerald-300 border-emerald-400/70 shadow-[0_0_10px_rgba(52,211,153,0.4)]"
                          : "bg-red-500/25 text-red-300 border-red-400/70"
                      }`}
                    >
                      {shiftFeedback.text}
                    </div>
                  )}
                </div>
              )}

              {(phase === "idle" || phase === "finished") && (
                <div className="eb-canvas-overlay" data-testid="dragrace-overlay">
                  {phase === "idle" ? (
                    <>
                      <div className="eb-ov-title">
                        {raceDistance === "half" ? "1/2 MILE DRAG" : "1/4 MILE DRAG"}
                      </div>
                      <p>
                        vs <b>{opponent.driverName}</b> ({opponent.carClass} {opponent.pi} {opponent.name}) ·{" "}
                        {difficulty.toUpperCase()} (+{estRewardFor(difficulty)}c win)
                      </p>
                      <p className="text-[11px] opacity-80">
                        hold GAS [space] to warm tires, stage on the tree, gear UP [E] in the green rev dots
                      </p>
                      <button className="eb-btn" onClick={startBurnout} data-testid="dragrace-start">
                        <Play size={14} /> START
                      </button>
                    </>
                  ) : (
                    <>
                      <div className="eb-ov-title">
                        {foul
                          ? "RED LIGHT FOUL!"
                          : isWinner
                          ? `${raceDistance === "half" ? "1/2" : "1/4"} MILE WINNER`
                          : `BEAT BY ${opponent.driverName.toUpperCase()}`}
                      </div>
                      <p>
                        {foul
                          ? "jumped the tree before green!"
                          : `E.T. ${quarterTime ?? "--"}s · ${trapSpeed ?? 0} mph · R/T ${reactionTime ?? "0.000"}s`}
                      </p>
                      {!foul && coinsWon != null && coinsWon > 0 && (
                        <div className="text-xs font-mono font-bold" style={{ color: "var(--eb-lime)" }} data-testid="dragrace-coins-won">
                          +{coinsWon.toLocaleString()} COINS {isWinner ? "PRIZE" : "FINISH BONUS"}!
                        </div>
                      )}
                      <ScoreSubmit
                        game="dragrace"
                        score={!foul && isWinner ? score : 0}
                        allowSave={!foul && isWinner}
                        won={!foul && isWinner}
                        roundKey={roundSeq}
                        onSaved={() => setRefreshKey((k) => k + 1)}
                      />
                      <button className="eb-btn" onClick={startBurnout} data-testid="dragrace-restart">
                        <RotateCcw size={14} /> PLAY AGAIN
                      </button>
                    </>
                  )}
                </div>
              )}
            </div>

            <div className="eb-controls">
              {phase === "burnout" && (
                <button className="eb-btn" onClick={stageCars} data-testid="dragrace-stage">
                  STAGE CAR →
                </button>
              )}

              <button className="eb-btn" onClick={shiftDown} disabled={phase !== "racing" || gear <= 1} data-testid="dragrace-gear-down">
                GEAR DOWN [Q]
              </button>
              <button className="eb-btn" onClick={shiftUp} disabled={phase !== "racing" || gear >= car.gears} data-testid="dragrace-gear-up">
                GEAR UP [E]
              </button>
              <button
                className="eb-btn"
                onPointerDown={activateNos}
                onPointerUp={deactivateNos}
                onPointerLeave={deactivateNos}
                onPointerCancel={deactivateNos}
                disabled={phase !== "racing" || (upgrades.nitro || 0) === 0 || nosRemaining <= 0}
              >
                <Zap size={14} /> NOS [N]
              </button>
              <button
                className="eb-btn"
                onPointerDown={() => {
                  if (stateRef.current.phase === "idle") startBurnout();
                  else stateRef.current.throttle = true;
                }}
                onPointerUp={() => { stateRef.current.throttle = false; }}
                onPointerLeave={() => { stateRef.current.throttle = false; }}
                onPointerCancel={() => { stateRef.current.throttle = false; }}
                data-testid="dragrace-gas"
              >
                GAS [SPACE]
              </button>
              <button className="eb-btn" onClick={startBurnout} data-testid="dragrace-reset">
                <RotateCcw size={14} /> RESET
              </button>
            </div>
          </>
        ) : (
          <div className="eb-game-panel p-4 space-y-3.5 bg-[#090c15] text-slate-100" data-testid="dragrace-garage-studio">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-700/70 pb-2.5 text-xs">
              <div className="font-bold flex flex-wrap items-center gap-2 text-slate-100">
                <span>SHOWROOM, MOD STUDIO &amp; TUNING ({cars.length} CARS)</span>
                <span className="text-[10px] font-mono text-slate-400">DRIVING:</span>
                <ForzaBadge carClass={playerClass} pi={playerPi} />
                <span className="text-slate-200">{car.name}</span>
              </div>
              <div className="flex items-center gap-3">
                <span className="font-mono font-bold tabular-nums" style={{ color: "var(--eb-lime)" }}>
                  COINS: {user ? user.coins.toLocaleString() : "GUEST"}
                </span>
                <button
                  type="button"
                  onClick={() => setActiveTab("race")}
                  className="px-2.5 py-1 border border-cyan-400/50 bg-cyan-500/10 text-cyan-300 text-[10px] font-mono font-bold hover:bg-cyan-500/20 cursor-pointer flex items-center gap-1"
                >
                  <ArrowLeft size={11} /> BACK TO STRIP
                </button>
              </div>
            </div>

            {garageMsg && (
              <div
                className="px-3 py-2 border border-cyan-500/40 bg-cyan-950/30 text-xs font-mono text-cyan-200"
                data-testid="dragrace-garage-msg"
              >
                {garageMsg}
              </div>
            )}

            {/* SIDE-BY-SIDE GARAGE WORKBENCH: LEFT = LIVE CAR PREVIEW & 3 STATS, RIGHT = VEHICLE BAR & SHOWROOM/MODS */}
            <div className="grid grid-cols-1 xl:grid-cols-[minmax(360px,0.92fr)_1.38fr] gap-4 items-start">
              {/* LEFT: STICKY LIVE CAR PREVIEW WINDOW */}
              <div
                className="xl:sticky xl:top-2 border-2 border-[var(--eb-cyan)] bg-[#080a12] text-slate-100 p-3.5 space-y-3"
                data-testid="dragrace-mod-preview"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-700/70 pb-2">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5 text-sm font-bold text-cyan-300">
                      <Eye size={14} className="shrink-0" />
                      <span className="leading-tight">{garageCar.name.toUpperCase()}</span>
                      {garageCar.id === car.id ? (
                        <span className="px-1.5 py-0.5 text-[9px] font-mono bg-lime-400/15 border border-lime-400/70 text-lime-300">
                          DRIVING
                        </span>
                      ) : garageCarOwned ? (
                        <span className="px-1.5 py-0.5 text-[9px] font-mono bg-cyan-400/15 border border-cyan-400/70 text-cyan-300">
                          OWNED
                        </span>
                      ) : (
                        <span className="px-1.5 py-0.5 text-[9px] font-mono bg-amber-400/15 border border-amber-400/80 text-amber-300">
                          PREVIEW · {garageCar.price.toLocaleString()}c
                        </span>
                      )}
                      {pendingCartItems.length > 0 && (
                        <span className="px-1.5 py-0.5 text-[9px] font-mono bg-lime-400/20 border border-lime-400 text-lime-300">
                          {pendingCartItems.length} STAGED
                        </span>
                      )}
                    </div>
                    <div className="text-[11px] font-mono text-slate-400 mt-0.5">
                      {garageCar.year} · {garageCar.gears}-Speed · {garageCar.blurb}
                    </div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => setPreviewNight((v) => !v)}
                      className={`px-2 py-1 border text-[10px] font-mono font-bold inline-flex items-center gap-1 cursor-pointer ${
                        previewNight
                          ? "border-cyan-400 bg-cyan-400 text-slate-950"
                          : "border-slate-600 bg-slate-900 text-slate-200 hover:border-cyan-400"
                      }`}
                      data-testid="preview-backdrop-toggle"
                    >
                      {previewNight ? <Moon size={11} /> : <Sun size={11} />} {previewNight ? "NIGHT" : "DAY"}
                    </button>
                    <button
                      type="button"
                      onClick={() => setPreviewLights((v) => !v)}
                      className={`px-2 py-1 border text-[10px] font-mono font-bold cursor-pointer ${
                        previewLights
                          ? "border-cyan-400 bg-cyan-400 text-slate-950"
                          : "border-slate-600 bg-slate-900 text-slate-200 hover:border-cyan-400"
                      }`}
                      data-testid="preview-lights-toggle"
                    >
                      LIGHTS
                    </button>
                  </div>
                </div>

                <CarPreviewCanvas
                  carId={garageCar.id}
                  bodyColor={previewPaint.bodyColor}
                  accentColor={previewPaint.accentColor}
                  livery={previewLiveryId}
                  wheelStyle={previewCosmetics.wheelStyle}
                  wheelColor={previewCosmetics.wheelColor}
                  tireStyle={previewCosmetics.tireStyle}
                  frontBumper={previewCosmetics.frontBumper}
                  rearBumper={previewCosmetics.rearBumper}
                  underglow={previewCosmetics.underglow}
                  blower={previewCosmetics.blower}
                  engineSwap={previewEngineId}
                  nightMode={previewNight}
                  headlights={previewLights}
                />

                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono text-slate-400">
                  <span>
                    PAINT: <b className="text-slate-100">{previewPaint.name}</b>
                  </span>
                  <span>
                    ENGINE: <b className="text-lime-300">{previewEngineSwap.code}</b>
                  </span>
                  <span className="flex items-center gap-1.5">
                    PI: <ForzaBadge carClass={garageBaseClass} pi={garageBasePi} />
                    {previewPi !== garageBasePi && (
                      <>
                        <span className="text-lime-300">→</span>
                        <ForzaBadge carClass={previewClass} pi={previewPi} />
                      </>
                    )}
                  </span>
                </div>

                {/* 3 CORE STATS: ACCELERATION, TOP SPEED, GRIP */}
                <div className="space-y-2 border border-slate-700/80 bg-[#101421] p-2.5 text-[11px] font-mono" data-testid="preview-three-stats">
                  {(
                    [
                      {
                        key: "acceleration",
                        label: "ACCELERATION",
                        barVal: previewStats.acceleration,
                        display: `${previewStats.acceleration}/100`,
                        sub: `${previewStats.zeroToSixty}s 0-60`,
                        baseVal: garageBaseStats.acceleration,
                        compareVal: drivingStats.acceleration,
                        unit: "",
                        barColor: "linear-gradient(90deg, #22d3ee, #4ade80)",
                      },
                      {
                        key: "topSpeed",
                        label: "TOP SPEED",
                        barVal: previewStats.topSpeed,
                        display: `${previewStats.topSpeedMph} MPH`,
                        sub: `${previewStats.topSpeed}/100`,
                        baseVal: garageBaseStats.topSpeedMph,
                        compareVal: drivingStats.topSpeedMph,
                        unit: " MPH",
                        barColor: "linear-gradient(90deg, #38bdf8, #f59e0b)",
                      },
                      {
                        key: "grip",
                        label: "GRIP",
                        barVal: previewStats.grip,
                        display: `${previewStats.gripRating}`,
                        sub: `${previewStats.grip}/100`,
                        baseVal: garageBaseStats.gripRating,
                        compareVal: drivingStats.gripRating,
                        unit: "",
                        barColor: "linear-gradient(90deg, #a855f7, #ec4899)",
                      },
                    ] as const
                  ).map((st) => {
                    const currentVal =
                      st.key === "acceleration"
                        ? previewStats.acceleration
                        : st.key === "topSpeed"
                        ? previewStats.topSpeedMph
                        : previewStats.gripRating;
                    const modDelta = currentVal - st.baseVal;
                    const vsDrivingDelta = currentVal - st.compareVal;
                    return (
                      <div key={st.key} className="space-y-1">
                        <div className="flex items-center justify-between gap-2 tabular-nums">
                          <span className="font-bold text-slate-300 tracking-wide">{st.label}</span>
                          <div className="flex items-center gap-2">
                            <span className="text-[10px] text-slate-400">{st.sub}</span>
                            <b className="text-white">{st.display}</b>
                            {modDelta !== 0 ? (
                              <span className={`text-[10px] font-bold ${modDelta > 0 ? "text-lime-300" : "text-rose-400"}`}>
                                ({modDelta > 0 ? `+${modDelta}` : modDelta}{st.unit})
                              </span>
                            ) : isInspectingOther && vsDrivingDelta !== 0 ? (
                              <span className={`text-[10px] font-bold ${vsDrivingDelta > 0 ? "text-emerald-300" : "text-rose-400"}`}>
                                vs {car.name.split(" ")[0]}: {vsDrivingDelta > 0 ? `+${vsDrivingDelta}` : vsDrivingDelta}{st.unit}
                              </span>
                            ) : null}
                          </div>
                        </div>
                        <div className="h-2 w-full bg-slate-800 overflow-hidden border border-slate-700/70">
                          <div
                            className="h-full transition-all duration-200"
                            style={{ width: `${Math.min(100, Math.max(6, st.barVal))}%`, background: st.barColor }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* SHOWROOM CAR PREVIEW BUY / DRIVE / BACK BAR */}
                {isInspectingOther && (
                  <div className="flex flex-wrap items-center justify-between gap-2 border border-amber-400/50 bg-amber-500/10 p-2.5 text-xs font-mono" data-testid="preview-car-actions">
                    <div className="flex items-center gap-2">
                      {!garageCarOwned ? (
                        <button
                          type="button"
                          disabled={garageBusy}
                          onClick={() => handleCarAction(garageCar)}
                          className="eb-btn text-[11px] py-1.5 px-3"
                          data-testid="preview-buy-car-btn"
                        >
                          <ShoppingCart size={13} />
                          {!user
                            ? `LOG IN TO BUY (${garageCar.price.toLocaleString()}c)`
                            : `BUY FOR ${garageCar.price.toLocaleString()}c`}
                        </button>
                      ) : (
                        <button
                          type="button"
                          disabled={garageBusy}
                          onClick={() => handleCarAction(garageCar)}
                          className="eb-btn text-[11px] py-1.5 px-3"
                          data-testid="preview-drive-car-btn"
                        >
                          <Check size={13} /> DRIVE THIS CAR
                        </button>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => setInspectedCarId(null)}
                      className="px-2.5 py-1.5 border border-slate-600 bg-slate-900 text-slate-200 text-[10px] hover:border-cyan-400 cursor-pointer"
                      data-testid="preview-back-my-car"
                    >
                      BACK TO {car.name.toUpperCase()}
                    </button>
                  </div>
                )}

                {pendingCartItems.length === 0 ? (
                  <div className="border border-slate-700/70 bg-black/35 px-2.5 py-2 text-[10px] font-mono text-slate-400">
                    {garageCarOwned
                      ? "Click any car in CARS to preview stats before buying, or customize Engine, Paint, Body & Tuning live."
                      : "Previewing unowned car — test paints, wheels & swaps live, or click BUY above to add it to your garage."}
                  </div>
                ) : (
                  <div className="border border-lime-400/60 bg-black/55 p-2.5 space-y-2 text-[11px] font-mono">
                    <div className="flex flex-wrap gap-1.5">
                      {pendingCartItems.map((item) => (
                        <span
                          key={item.key}
                          className="inline-flex items-center gap-1 px-1.5 py-0.5 text-[10px] border border-slate-600 bg-[#121726] text-slate-100"
                        >
                          <span className="text-slate-400">{item.catLabel}:</span>
                          <b>{item.name}</b>
                          <span style={{ color: item.owned ? "#22d3ee" : "#facc15" }}>
                            {item.owned ? "OWNED" : `${item.price.toLocaleString()}c`}
                          </span>
                          <button
                            type="button"
                            onClick={item.remove}
                            className="ml-0.5 text-slate-400 hover:text-red-400 cursor-pointer"
                            aria-label={`Remove ${item.name} from preview`}
                          >
                            <X size={10} />
                          </button>
                        </span>
                      ))}
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1.5 border-t border-slate-700/70">
                      <div className="text-[11px] text-slate-200">
                        TOTAL:{" "}
                        <b style={{ color: pendingTotalCost > 0 ? "#facc15" : "#bef264" }}>
                          {pendingTotalCost > 0 ? `${pendingTotalCost.toLocaleString()}c` : "FREE"}
                        </b>
                        {user && pendingTotalCost > user.coins && (
                          <span className="ml-1.5 text-red-400">
                            (-{(pendingTotalCost - user.coins).toLocaleString()}c)
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setModDraft({})}
                          className="px-2 py-1 border border-slate-600 bg-[#121726] text-[10px] text-slate-200 hover:border-red-400 cursor-pointer"
                          data-testid="preview-reset-btn"
                        >
                          RESET PREVIEW
                        </button>
                        {garageCarOwned ? (
                          <button
                            type="button"
                            disabled={garageBusy || !user || user.coins < pendingTotalCost}
                            onClick={handleBuyModBuild}
                            className="eb-btn text-[10px] py-1 px-2.5 inline-flex items-center gap-1"
                            data-testid="preview-buy-btn"
                          >
                            <ShoppingCart size={12} />
                            {!user
                              ? "LOGIN TO BUY"
                              : pendingTotalCost > 0
                              ? `BUY & EQUIP (${pendingTotalCost.toLocaleString()}c)`
                              : "EQUIP BUILD"}
                          </button>
                        ) : (
                          <button
                            type="button"
                            disabled={garageBusy}
                            onClick={() => handleCarAction(garageCar)}
                            className="eb-btn text-[10px] py-1 px-2.5 inline-flex items-center gap-1"
                          >
                            <ShoppingCart size={12} /> BUY CAR FIRST ({garageCar.price.toLocaleString()}c)
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* RIGHT: VEHICLE BAR BLOCKS + ACTIVE MOD / SHOWROOM PANEL */}
              <div className="space-y-3 min-w-0">
                {/* VEHICLE BAR: Spacious category blocks */}
                <div
                  className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2"
                  data-testid="dragrace-vehicle-bar"
                >
                  {(
                    [
                      { id: "cars", label: "CARS", sub: `${ownedCars.length}/${cars.length} OWNED`, Icon: Car },
                      { id: "engine", label: "ENGINE", sub: garageEngineSwap.code, Icon: Cpu },
                      { id: "paint", label: "PAINT & WRAPS", sub: previewPaint.name.split(" ")[0], Icon: Palette },
                      { id: "body", label: "BODY", sub: "WHEELS & AERO", Icon: Wrench },
                      { id: "tune", label: "TUNING", sub: `${garageTune.gear_ratio.toFixed(2)} FD`, Icon: SlidersHorizontal },
                      { id: "parts", label: "PARTS", sub: "STAGE 1–5", Icon: Zap },
                    ] as const
                  ).map(({ id, label, sub, Icon }) => {
                    const isOn = activeModBlock === id;
                    return (
                      <button
                        key={id}
                        type="button"
                        onClick={() => setActiveModBlock(id)}
                        className={`flex flex-col items-start gap-1 px-2.5 py-2 border text-left font-mono transition-colors cursor-pointer ${
                          isOn
                            ? "border-[var(--eb-lime)] bg-[#142012] text-white"
                            : "border-slate-700 bg-[#0d101b] text-slate-200 hover:border-cyan-400"
                        }`}
                        data-testid={`vehicle-bar-${id}`}
                      >
                        <span className="text-[11px] font-bold flex items-center gap-1.5 leading-tight">
                          <Icon size={13} className="shrink-0" style={{ color: isOn ? "var(--eb-lime)" : "#22d3ee" }} />
                          <span>{label}</span>
                        </span>
                        <span className="text-[10px] text-slate-400 truncate w-full">{sub}</span>
                      </button>
                    );
                  })}
                </div>

                {/* ACTIVE STUDIO BLOCK */}
                <div className="border border-slate-700/80 bg-[#0b0d16] text-slate-100 p-3.5 space-y-3 lg:max-h-[620px] lg:overflow-y-auto">
                  {activeModBlock === "cars" && (() => {
                    const q = carSearch.trim().toLowerCase();
                    const filteredCars = cars.filter((c) => {
                      if (carClassFilter === "OWNED" && !ownedCars.includes(c.id)) return false;
                      if (
                        carClassFilter !== "ALL" &&
                        carClassFilter !== "OWNED" &&
                        carClassFromPi(c.base_pi || 360) !== carClassFilter
                      ) {
                        return false;
                      }
                      if (q && !c.name.toLowerCase().includes(q) && !c.year.includes(q) && !c.blurb.toLowerCase().includes(q)) {
                        return false;
                      }
                      return true;
                    });

                    return (
                      <div className="space-y-3" data-testid="dragrace-car-select">
                        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-700/70 pb-2">
                          <span className="text-xs font-bold text-cyan-300">
                            SHOWROOM GARAGE ({filteredCars.length}/{cars.length} CARS)
                          </span>
                          <div className="relative flex items-center min-w-[180px] flex-1 sm:flex-initial">
                            <Search size={13} className="absolute left-2.5 text-slate-400 pointer-events-none" />
                            <input
                              type="text"
                              value={carSearch}
                              onChange={(e) => setCarSearch(e.target.value)}
                              placeholder="Search car or year..."
                              className="w-full pl-8 pr-2.5 py-1 bg-[#121726] border border-slate-600 text-xs font-mono text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-cyan-400"
                              data-testid="car-menu-search"
                            />
                          </div>
                        </div>

                        {/* Class & Ownership Filter Pills */}
                        <div className="flex flex-wrap items-center gap-1.5 font-mono text-[10px]">
                          {(["ALL", "OWNED", "C", "B", "A", "S", "X"] as const).map((f) => {
                            const count =
                              f === "ALL"
                                ? cars.length
                                : f === "OWNED"
                                ? cars.filter((c) => ownedCars.includes(c.id)).length
                                : cars.filter((c) => carClassFromPi(c.base_pi || 360) === f).length;
                            const active = carClassFilter === f;
                            return (
                              <button
                                key={f}
                                type="button"
                                onClick={() => setCarClassFilter(f)}
                                className={`px-2.5 py-1 border cursor-pointer transition-colors ${
                                  active
                                    ? "border-cyan-400 bg-cyan-400 text-slate-950 font-bold"
                                    : "border-slate-700 bg-[#121726] text-slate-300 hover:border-cyan-400/70"
                                }`}
                                data-testid={`car-filter-${f}`}
                              >
                                {f} ({count})
                              </button>
                            );
                          })}
                        </div>

                        {filteredCars.length === 0 ? (
                          <div className="p-6 text-center border border-slate-700/70 bg-[#121726] text-xs font-mono text-slate-400">
                            No cars match that filter.
                          </div>
                        ) : (
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                            {filteredCars.map((c) => {
                              const owned = ownedCars.includes(c.id);
                              const selected = selectedCarId === c.id;
                              const isPreviewing = garageCar.id === c.id;
                              const paint = resolveCarPaint(c.id, carColors[c.id], factoryPaintsMap, nonFactoryPaints);
                              const cardEngine = resolveEngineSwap(carEngineSwaps[c.id], engineSwapsCatalog);
                              const cardPi = selected
                                ? playerPi
                                : Math.min(999, (c.base_pi || 360) + (owned ? totalUpgradeLevels * 5 : 0) + cardEngine.piBonus);
                              const cardClass = selected ? playerClass : carClassFromPi(cardPi);
                              const stats = computeCarThreeStats(c, cardEngine, owned ? upgrades : null);
                              return (
                                <div
                                  key={c.id}
                                  className={`p-3 border flex flex-col justify-between gap-2.5 transition-colors ${
                                    selected
                                      ? "border-lime-400 bg-[#122014]"
                                      : isPreviewing
                                      ? "border-cyan-400 bg-[#101c2c]"
                                      : "border-slate-700/90 bg-[#121726] hover:border-slate-500"
                                  }`}
                                  data-testid={`car-card-${c.id}`}
                                >
                                  <div
                                    onClick={() => setInspectedCarId(c.id)}
                                    className="space-y-2 cursor-pointer"
                                  >
                                    <div className="flex items-start justify-between gap-2">
                                      <div className="flex items-start gap-2 min-w-0">
                                        <span
                                          className="w-3.5 h-3.5 mt-0.5 shrink-0 border border-white/60"
                                          style={{ backgroundColor: paint.bodyColor }}
                                        />
                                        <div className="min-w-0">
                                          <div className="text-xs font-bold text-slate-100 leading-snug">
                                            {c.name}
                                          </div>
                                          <div className="text-[10px] font-mono text-slate-400">
                                            {c.year} · {c.gears}G · {owned ? (selected ? "ACTIVE" : "OWNED") : `${c.price.toLocaleString()}c`}
                                          </div>
                                        </div>
                                      </div>
                                      <div className="shrink-0">
                                        <ForzaBadge carClass={cardClass} pi={cardPi} />
                                      </div>
                                    </div>

                                    {/* 3 STATS ON EVERY CAR CARD: ACCELERATION, TOP SPEED, GRIP */}
                                    <div className="space-y-1 text-[10px] font-mono tabular-nums pt-1 border-t border-slate-700/60">
                                      <div className="grid grid-cols-[62px_1fr_auto] items-center gap-2">
                                        <span className="text-slate-400">ACCEL</span>
                                        <div className="h-1.5 bg-slate-800 overflow-hidden">
                                          <div
                                            className="h-full bg-gradient-to-r from-cyan-400 to-emerald-400"
                                            style={{ width: `${stats.acceleration}%` }}
                                          />
                                        </div>
                                        <span className="text-slate-100 font-bold w-14 text-right">
                                          {stats.acceleration} <span className="text-slate-400 font-normal">({stats.zeroToSixty}s)</span>
                                        </span>
                                      </div>
                                      <div className="grid grid-cols-[62px_1fr_auto] items-center gap-2">
                                        <span className="text-slate-400">TOP SPD</span>
                                        <div className="h-1.5 bg-slate-800 overflow-hidden">
                                          <div
                                            className="h-full bg-gradient-to-r from-sky-400 to-amber-400"
                                            style={{ width: `${stats.topSpeed}%` }}
                                          />
                                        </div>
                                        <span className="text-slate-100 font-bold w-14 text-right">
                                          {stats.topSpeedMph} <span className="text-slate-400 font-normal">MPH</span>
                                        </span>
                                      </div>
                                      <div className="grid grid-cols-[62px_1fr_auto] items-center gap-2">
                                        <span className="text-slate-400">GRIP</span>
                                        <div className="h-1.5 bg-slate-800 overflow-hidden">
                                          <div
                                            className="h-full bg-gradient-to-r from-purple-400 to-pink-400"
                                            style={{ width: `${stats.grip}%` }}
                                          />
                                        </div>
                                        <span className="text-slate-100 font-bold w-14 text-right">
                                          {stats.gripRating}
                                        </span>
                                      </div>
                                    </div>
                                  </div>

                                  <div className="grid grid-cols-2 gap-1.5 pt-1">
                                    <button
                                      type="button"
                                      onClick={() => setInspectedCarId(c.id)}
                                      className={`px-2 py-1.5 border text-[10px] font-mono font-bold cursor-pointer inline-flex items-center justify-center gap-1 ${
                                        isPreviewing
                                          ? "border-cyan-400 bg-cyan-400/20 text-cyan-200"
                                          : "border-slate-600 bg-slate-900 text-slate-200 hover:border-cyan-400"
                                      }`}
                                      data-testid={`car-preview-${c.id}`}
                                    >
                                      <Eye size={11} /> {isPreviewing ? "PREVIEWING" : "PREVIEW"}
                                    </button>
                                    <button
                                      type="button"
                                      className="eb-btn py-1.5 px-2 text-[10px]"
                                      disabled={garageBusy || selected}
                                      onClick={() => handleCarAction(c)}
                                      data-testid={`car-action-${c.id}`}
                                    >
                                      {selected
                                        ? "DRIVING"
                                        : owned
                                        ? "DRIVE"
                                        : !user
                                        ? `${c.price.toLocaleString()}c`
                                        : `BUY ${c.price.toLocaleString()}c`}
                                    </button>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    );
                  })()}

                  {activeModBlock === "engine" && (
                    <div className="space-y-2.5" data-testid="dragrace-engine-swaps">
                      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-700/70 pb-1.5">
                        <div className="flex items-center gap-1.5 text-xs font-bold text-cyan-300">
                          <Cpu size={14} /> ENGINE SWAPS — {garageCar.name.toUpperCase()}
                        </div>
                        <div className="text-[10px] font-mono text-slate-400">
                          ACTIVE: <b className="text-lime-300">{garageEngineSwap.code}</b>
                        </div>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {engineSwapsCatalog.map((eng) => {
                          const equipped = garageCarOwned && currentEngineId === eng.id;
                          const previewing = previewEngineId === eng.id && modDraft.engineId !== undefined;
                          const isOwned = garageCarOwned && (eng.price === 0 || (ownedEngineSwaps[garageCar.id] || []).includes(eng.id));
                          return (
                            <button
                              key={eng.id}
                              type="button"
                              disabled={garageBusy}
                              onClick={() => handleSelectEngine(eng)}
                              className={`flex flex-col gap-0.5 px-2.5 py-2 border text-left text-[11px] font-mono cursor-pointer transition-colors ${
                                previewing
                                  ? "border-amber-400 bg-amber-400/15 text-white"
                                  : equipped
                                  ? "border-lime-400 bg-lime-400/15 text-white"
                                  : "border-slate-700 bg-[#121726] text-slate-200 hover:border-cyan-400"
                              }`}
                              data-testid={`engine-swap-${eng.id}`}
                            >
                              <div className="flex items-center justify-between gap-1">
                                <span className="font-bold truncate">{eng.name}</span>
                                <span className="text-[9px] px-1 border border-slate-600 text-cyan-300 shrink-0">
                                  {eng.code}
                                </span>
                              </div>
                              <div className="text-[9px] text-slate-400 flex items-center justify-between gap-1.5">
                                <span>×{eng.powerMult.toFixed(2)} ACC · ×{eng.topMult.toFixed(2)} SPD</span>
                                <span
                                  className="font-bold"
                                  style={{
                                    color: previewing ? "#fbbf24" : equipped ? "#bef264" : isOwned ? "#22d3ee" : "#facc15",
                                  }}
                                >
                                  {previewing ? "PRV" : equipped ? "ON" : isOwned ? (eng.price === 0 ? "FREE" : "OWN") : `${eng.price.toLocaleString()}c`}
                                </span>
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {activeModBlock === "paint" && (
                    <div className="space-y-2.5" data-testid="dragrace-paint-shop">
                      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-700/70 pb-1.5">
                        <div className="flex items-center gap-1.5 text-xs font-bold text-cyan-300">
                          <Palette size={14} /> PAINT, WRAPS &amp; LIVERIES
                        </div>
                        <div className="flex items-center gap-1 font-mono text-[10px]">
                          {(
                            [
                              { id: "factory", label: "FACTORY" },
                              { id: "custom", label: "CUSTOM / HEX" },
                              { id: "livery", label: "WRAPS / LIVERIES" },
                            ] as const
                          ).map((sub) => (
                            <button
                              key={sub.id}
                              type="button"
                              onClick={() => setActivePaintSub(sub.id)}
                              className={`px-2 py-0.5 border cursor-pointer ${
                                activePaintSub === sub.id
                                  ? "border-lime-400 text-lime-300 font-bold bg-lime-400/10"
                                  : "border-slate-700 text-slate-300 bg-[#121726]"
                              }`}
                            >
                              {sub.label}
                            </button>
                          ))}
                        </div>
                      </div>

                      {activePaintSub === "factory" && (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                          {selectedFactoryPaints.map((p, idx) => {
                            const active = garageCarOwned && (currentColorId === p.id || (!carColors[garageCar.id] && idx === 0));
                            const previewing = previewColorId === p.id && modDraft.colorId !== undefined;
                            const owned = garageCarOwned && (idx === 0 || (ownedPaints[garageCar.id] || []).includes(p.id));
                            return (
                              <button
                                key={p.id}
                                type="button"
                                disabled={garageBusy}
                                onClick={() => handleSelectPaint(p.id, p.name)}
                                className={`flex items-center justify-between gap-1.5 px-2.5 py-2 border text-left text-[11px] font-mono cursor-pointer transition-colors ${
                                  previewing
                                    ? "border-amber-400 bg-amber-400/15 text-white"
                                    : active
                                    ? "border-lime-400 bg-lime-400/15 text-white"
                                    : "border-slate-700 bg-[#121726] text-slate-200 hover:border-cyan-400"
                                }`}
                                data-testid={`paint-${p.id}`}
                              >
                                <span className="flex items-center gap-2 min-w-0">
                                  <span
                                    className="w-4 h-4 shrink-0 border border-white/70"
                                    style={{ background: `linear-gradient(135deg, ${p.bodyColor} 68%, ${p.accentColor} 68%)` }}
                                  />
                                  <span className="truncate">{p.name}</span>
                                </span>
                                <span
                                  className="text-[9px] font-bold shrink-0"
                                  style={{ color: previewing ? "#fbbf24" : active ? "#bef264" : owned ? "#22d3ee" : "#facc15" }}
                                >
                                  {previewing ? "PRV" : active ? "ON" : owned ? (idx === 0 ? "FREE" : "OWN") : `${factoryPaintPrice}c`}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      )}

                      {activePaintSub === "custom" && (
                        <div className="space-y-2">
                          <div className="flex items-center justify-between text-[10px] font-mono">
                            <span className="text-slate-400">CUSTOM PALETTE + HEX SPRAY</span>
                            <label className="flex items-center gap-1.5 cursor-pointer text-cyan-300">
                              <span>HEX ({customHexPrice.toLocaleString()}c)</span>
                              <input
                                type="color"
                                value={customHexValue}
                                disabled={garageBusy}
                                onChange={(e) => setModDraft((d) => ({ ...d, colorId: e.target.value.toLowerCase() }))}
                                className="w-6 h-5 bg-transparent border border-slate-600 cursor-pointer p-0"
                                data-testid="paint-custom-hex"
                              />
                            </label>
                          </div>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                            {nonFactoryPaints.map((p) => {
                              const active = garageCarOwned && currentColorId === p.id;
                              const previewing = previewColorId === p.id && modDraft.colorId !== undefined;
                              const owned = garageCarOwned && (ownedPaints[garageCar.id] || []).includes(p.id);
                              const price = p.price ?? 750;
                              return (
                                <button
                                  key={p.id}
                                  type="button"
                                  disabled={garageBusy}
                                  onClick={() => handleSelectPaint(p.id, p.name)}
                                  className={`flex items-center justify-between gap-1.5 px-2.5 py-2 border text-left text-[11px] font-mono cursor-pointer transition-colors ${
                                    previewing
                                      ? "border-amber-400 bg-amber-400/15 text-white"
                                      : active
                                      ? "border-lime-400 bg-lime-400/15 text-white"
                                      : "border-slate-700 bg-[#121726] text-slate-200 hover:border-cyan-400"
                                  }`}
                                  data-testid={`paint-${p.id}`}
                                >
                                  <span className="flex items-center gap-2 min-w-0">
                                    <span
                                      className="w-4 h-4 shrink-0 border border-white/70"
                                      style={{ background: `linear-gradient(135deg, ${p.bodyColor} 68%, ${p.accentColor} 68%)` }}
                                    />
                                    <span className="truncate">{p.name}</span>
                                  </span>
                                  <span
                                    className="text-[9px] font-bold shrink-0"
                                    style={{ color: previewing ? "#fbbf24" : active ? "#bef264" : owned ? "#22d3ee" : "#facc15" }}
                                  >
                                    {previewing ? "PRV" : active ? "ON" : owned ? "OWN" : `${price}c`}
                                  </span>
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      )}

                      {activePaintSub === "livery" && (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5" data-testid="dragrace-liveries">
                          {liveriesForCar(garageCar.id, liveriesCatalog).map((lv) => {
                            const active = garageCarOwned && currentLiveryId === lv.id;
                            const previewing = previewLiveryId === lv.id && modDraft.liveryId !== undefined;
                            const isExclusive = Boolean(lv.exclusive_to);
                            const isOwned = garageCarOwned && (lv.price === 0 || (ownedLiveries[garageCar.id] || []).includes(lv.id));
                            return (
                              <button
                                key={lv.id}
                                type="button"
                                disabled={garageBusy}
                                onClick={() => handleSelectLivery(lv)}
                                className={`flex flex-col gap-0.5 px-2.5 py-2 border text-left text-[11px] font-mono cursor-pointer transition-colors ${
                                  previewing
                                    ? "border-amber-400 bg-amber-400/15 text-white"
                                    : active
                                    ? "border-lime-400 bg-lime-400/15 text-white"
                                    : isExclusive
                                    ? "border-amber-400/70 bg-amber-500/10 text-amber-100 hover:border-amber-300"
                                    : "border-slate-700 bg-[#121726] text-slate-200 hover:border-cyan-400"
                                }`}
                                data-testid={`livery-${lv.id}`}
                              >
                                <div className="flex items-center justify-between gap-1">
                                  <span className="font-bold truncate">{lv.name}</span>
                                  <span className="text-[9px] font-bold shrink-0" style={{ color: previewing ? "#fbbf24" : active ? "#bef264" : isOwned ? "#22d3ee" : "#facc15" }}>
                                    {previewing ? "PRV" : active ? "ON" : isOwned ? (lv.price === 0 ? "FREE" : "OWN") : `${lv.price.toLocaleString()}c`}
                                  </span>
                                </div>
                                <span className="text-[9px] text-slate-400 truncate">{lv.desc}</span>
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  )}

                  {activeModBlock === "body" && (
                    <div className="space-y-2.5" data-testid="dragrace-cosmetics">
                      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-700/70 pb-1.5">
                        <div className="flex items-center gap-1.5 text-xs font-bold text-cyan-300">
                          <Wrench size={14} /> WHEELS &amp; BODY MODS
                        </div>
                        <button
                          type="button"
                          disabled={garageBusy}
                          onClick={handleResetCosmetics}
                          className="px-2 py-0.5 border border-slate-600 bg-[#121726] text-[10px] font-mono text-slate-200 hover:border-cyan-400 cursor-pointer"
                          data-testid="cosmetics-reset"
                        >
                          RESET STOCK
                        </button>
                      </div>

                      <div className="flex flex-wrap gap-1 font-mono text-[10px]">
                        {(
                          [
                            { id: "wheels", label: "WHEELS" },
                            { id: "rims", label: "RIM COLOR" },
                            { id: "tires", label: "TIRES" },
                            { id: "bumpers", label: "BUMPERS" },
                            { id: "glow", label: "UNDERGLOW" },
                            ...(BLOWER_ELIGIBLE_CARS.has(garageCar.id) || previewEngineId === "ls3_v8"
                              ? ([{ id: "blower", label: "BLOWER" }] as const)
                              : []),
                          ] as const
                        ).map((sb) => (
                          <button
                            key={sb.id}
                            type="button"
                            onClick={() => setActiveBodySub(sb.id)}
                            className={`px-2.5 py-1 border cursor-pointer ${
                              activeBodySub === sb.id
                                ? "border-lime-400 bg-lime-400/15 text-lime-300 font-bold"
                                : "border-slate-700 bg-[#121726] text-slate-300"
                            }`}
                          >
                            {sb.label}
                          </button>
                        ))}
                      </div>

                      {activeBodySub === "wheels" && (
                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                          {WHEEL_STYLES.map((ws) => {
                            const active = garageCarOwned && equippedCosmetics.wheelStyle === ws.id;
                            const previewing = previewCosmetics.wheelStyle === ws.id && modDraft.wheelStyle !== undefined;
                            const owned = garageCarOwned && (ws.price === 0 || (ownedCosmetics[garageCar.id] || []).includes(`wheelStyle:${ws.id}`));
                            return (
                              <button
                                key={ws.id}
                                type="button"
                                disabled={garageBusy}
                                onClick={() => handleSelectCosmetic("wheelStyle", ws.id)}
                                className={`flex flex-col gap-0.5 px-2.5 py-2 border text-left text-[10px] font-mono cursor-pointer transition-colors ${
                                  previewing
                                    ? "border-amber-400 bg-amber-400/15 text-white"
                                    : active
                                    ? "border-lime-400 bg-lime-400/15 text-white"
                                    : "border-slate-700 bg-[#121726] text-slate-200 hover:border-cyan-400"
                                }`}
                                data-testid={`wheel-style-${ws.id}`}
                              >
                                <span className="font-bold truncate">{ws.name}</span>
                                <span className="text-[9px] font-bold" style={{ color: previewing ? "#fbbf24" : active ? "#bef264" : owned ? "#22d3ee" : "#facc15" }}>
                                  {previewing ? "PREVIEW" : active ? "EQUIPPED" : owned ? (ws.price === 0 ? "FREE" : "OWNED") : `${ws.price}c`}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      )}

                      {activeBodySub === "rims" && (
                        <div className="flex flex-wrap gap-1.5">
                          {WHEEL_COLORS.map((wc) => {
                            const active = garageCarOwned && equippedCosmetics.wheelColor === wc.hex;
                            const previewing = previewCosmetics.wheelColor === wc.hex && modDraft.wheelColor !== undefined;
                            const owned = garageCarOwned && (wc.price === 0 || (ownedCosmetics[garageCar.id] || []).includes(`wheelColor:${wc.id}`));
                            return (
                              <button
                                key={wc.id}
                                type="button"
                                disabled={garageBusy}
                                onClick={() => handleSelectCosmetic("wheelColor", wc.hex)}
                                className={`flex items-center gap-1.5 px-2.5 py-1.5 border text-[10px] font-mono cursor-pointer transition-colors ${
                                  previewing
                                    ? "border-amber-400 bg-amber-400/15 text-white"
                                    : active
                                    ? "border-lime-400 bg-lime-400/15 text-white"
                                    : "border-slate-700 bg-[#121726] text-slate-200 hover:border-cyan-400"
                                }`}
                                data-testid={`wheel-color-${wc.id}`}
                              >
                                {wc.hex ? (
                                  <span
                                    className="w-3 h-3 rounded-full border border-white/40 shrink-0"
                                    style={{ backgroundColor: wc.hex }}
                                  />
                                ) : (
                                  <span className="w-3 h-3 rounded-full border border-dashed border-white/50 shrink-0" />
                                )}
                                <span>{wc.name}</span>
                                <span className="text-[9px] font-bold" style={{ color: previewing ? "#fbbf24" : active ? "#bef264" : owned ? "#22d3ee" : "#facc15" }}>
                                  {previewing ? "PRV" : active ? "ON" : owned ? (wc.price === 0 ? "" : "OWN") : `${wc.price}c`}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      )}

                      {activeBodySub === "tires" && (
                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                          {TIRE_STYLES.map((ts) => {
                            const active = garageCarOwned && equippedCosmetics.tireStyle === ts.id;
                            const previewing = previewCosmetics.tireStyle === ts.id && modDraft.tireStyle !== undefined;
                            const owned = garageCarOwned && (ts.price === 0 || (ownedCosmetics[garageCar.id] || []).includes(`tireStyle:${ts.id}`));
                            return (
                              <button
                                key={ts.id}
                                type="button"
                                disabled={garageBusy}
                                onClick={() => handleSelectCosmetic("tireStyle", ts.id)}
                                className={`flex flex-col gap-0.5 px-2.5 py-2 border text-left text-[10px] font-mono cursor-pointer transition-colors ${
                                  previewing
                                    ? "border-amber-400 bg-amber-400/15 text-white"
                                    : active
                                    ? "border-lime-400 bg-lime-400/15 text-white"
                                    : "border-slate-700 bg-[#121726] text-slate-200 hover:border-cyan-400"
                                }`}
                                data-testid={`tire-style-${ts.id}`}
                              >
                                <span className="font-bold truncate">{ts.name}</span>
                                <span className="text-[9px] font-bold" style={{ color: previewing ? "#fbbf24" : active ? "#bef264" : owned ? "#22d3ee" : "#facc15" }}>
                                  {previewing ? "PREVIEW" : active ? "EQUIPPED" : owned ? (ts.price === 0 ? "FREE" : "OWNED") : `${ts.price}c`}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      )}

                      {activeBodySub === "bumpers" && (
                        <div className="grid sm:grid-cols-2 gap-2.5">
                          <div className="space-y-1">
                            <div className="text-[10px] font-mono font-bold text-slate-400">FRONT BUMPER</div>
                            <div className="grid grid-cols-2 gap-1.5">
                              {FRONT_BUMPER_MODS.map((fb) => {
                                const active = garageCarOwned && equippedCosmetics.frontBumper === fb.id;
                                const previewing = previewCosmetics.frontBumper === fb.id && modDraft.frontBumper !== undefined;
                                const owned = garageCarOwned && (fb.price === 0 || (ownedCosmetics[garageCar.id] || []).includes(`frontBumper:${fb.id}`));
                                return (
                                  <button
                                    key={fb.id}
                                    type="button"
                                    disabled={garageBusy}
                                    onClick={() => handleSelectCosmetic("frontBumper", fb.id)}
                                    className={`flex flex-col gap-0.5 px-2 py-1.5 border text-left text-[10px] font-mono cursor-pointer transition-colors ${
                                      previewing
                                        ? "border-amber-400 bg-amber-400/15 text-white"
                                        : active
                                        ? "border-lime-400 bg-lime-400/15 text-white"
                                        : "border-slate-700 bg-[#121726] text-slate-200 hover:border-cyan-400"
                                    }`}
                                    data-testid={`front-bumper-${fb.id}`}
                                  >
                                    <span className="font-bold truncate">{fb.name}</span>
                                    <span className="text-[9px] font-bold" style={{ color: previewing ? "#fbbf24" : active ? "#bef264" : owned ? "#22d3ee" : "#facc15" }}>
                                      {previewing ? "PRV" : active ? "ON" : owned ? (fb.price === 0 ? "FREE" : "OWN") : `${fb.price}c`}
                                    </span>
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                          <div className="space-y-1">
                            <div className="text-[10px] font-mono font-bold text-slate-400">REAR BUMPER</div>
                            <div className="grid grid-cols-2 gap-1.5">
                              {REAR_BUMPER_MODS.map((rb) => {
                                const active = garageCarOwned && equippedCosmetics.rearBumper === rb.id;
                                const previewing = previewCosmetics.rearBumper === rb.id && modDraft.rearBumper !== undefined;
                                const owned = garageCarOwned && (rb.price === 0 || (ownedCosmetics[garageCar.id] || []).includes(`rearBumper:${rb.id}`));
                                return (
                                  <button
                                    key={rb.id}
                                    type="button"
                                    disabled={garageBusy}
                                    onClick={() => handleSelectCosmetic("rearBumper", rb.id)}
                                    className={`flex flex-col gap-0.5 px-2 py-1.5 border text-left text-[10px] font-mono cursor-pointer transition-colors ${
                                      previewing
                                        ? "border-amber-400 bg-amber-400/15 text-white"
                                        : active
                                        ? "border-lime-400 bg-lime-400/15 text-white"
                                        : "border-slate-700 bg-[#121726] text-slate-200 hover:border-cyan-400"
                                    }`}
                                    data-testid={`rear-bumper-${rb.id}`}
                                  >
                                    <span className="font-bold truncate">{rb.name}</span>
                                    <span className="text-[9px] font-bold" style={{ color: previewing ? "#fbbf24" : active ? "#bef264" : owned ? "#22d3ee" : "#facc15" }}>
                                      {previewing ? "PRV" : active ? "ON" : owned ? (rb.price === 0 ? "FREE" : "OWN") : `${rb.price}c`}
                                    </span>
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        </div>
                      )}

                      {activeBodySub === "glow" && (
                        <div className="flex flex-wrap gap-1.5">
                          {UNDERGLOW_COLORS.map((ug) => {
                            const active = garageCarOwned && equippedCosmetics.underglow === ug.hex;
                            const previewing = previewCosmetics.underglow === ug.hex && modDraft.underglow !== undefined;
                            const owned = garageCarOwned && (ug.price === 0 || (ownedCosmetics[garageCar.id] || []).includes(`underglow:${ug.id}`));
                            return (
                              <button
                                key={ug.id}
                                type="button"
                                disabled={garageBusy}
                                onClick={() => handleSelectCosmetic("underglow", ug.hex)}
                                className={`flex items-center gap-1.5 px-2.5 py-1.5 border text-[10px] font-mono cursor-pointer transition-colors ${
                                  previewing
                                    ? "border-amber-400 bg-amber-400/15 text-white"
                                    : active
                                    ? "border-lime-400 bg-lime-400/15 text-white"
                                    : "border-slate-700 bg-[#121726] text-slate-200 hover:border-cyan-400"
                                }`}
                                data-testid={`underglow-${ug.id}`}
                              >
                                {ug.hex ? (
                                  <span
                                    className="w-3 h-3 rounded-full shrink-0"
                                    style={{ backgroundColor: ug.hex, boxShadow: `0 0 6px ${ug.hex}` }}
                                  />
                                ) : (
                                  <span className="w-3 h-3 rounded-full border border-dashed border-white/50 shrink-0" />
                                )}
                                <span>{ug.name}</span>
                                <span className="text-[9px] font-bold" style={{ color: previewing ? "#fbbf24" : active ? "#bef264" : owned ? "#22d3ee" : "#facc15" }}>
                                  {previewing ? "PRV" : active ? "ON" : owned ? (ug.price === 0 ? "" : "OWN") : `${ug.price}c`}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      )}

                      {activeBodySub === "blower" && (BLOWER_ELIGIBLE_CARS.has(garageCar.id) || previewEngineId === "ls3_v8") && (
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-1.5">
                          {BLOWER_MODS.map((bm) => {
                            const active = garageCarOwned && equippedCosmetics.blower === bm.id;
                            const previewing = previewCosmetics.blower === bm.id && modDraft.blower !== undefined;
                            const owned = garageCarOwned && (bm.price === 0 || (ownedCosmetics[garageCar.id] || []).includes(`blower:${bm.id}`));
                            return (
                              <button
                                key={bm.id}
                                type="button"
                                disabled={garageBusy}
                                onClick={() => handleSelectCosmetic("blower", bm.id)}
                                className={`flex flex-col gap-0.5 px-2.5 py-2 border text-left text-[10px] font-mono cursor-pointer transition-colors ${
                                  previewing
                                    ? "border-amber-400 bg-amber-400/15 text-white"
                                    : active
                                    ? "border-lime-400 bg-lime-400/15 text-white"
                                    : "border-slate-700 bg-[#121726] text-slate-200 hover:border-cyan-400"
                                }`}
                                data-testid={`blower-mod-${bm.id}`}
                              >
                                <span className="font-bold truncate">{bm.name}</span>
                                <span className="text-[9px] font-bold" style={{ color: previewing ? "#fbbf24" : active ? "#bef264" : owned ? "#22d3ee" : "#facc15" }}>
                                  {previewing ? "PREVIEW" : active ? "EQUIPPED" : owned ? (bm.price === 0 ? "FREE" : "OWNED") : `${bm.price.toLocaleString()}c`}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  )}

                  {activeModBlock === "tune" && (
                    <div className="space-y-2.5" data-testid="dragrace-tuning-lab">
                      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-700/70 pb-1.5">
                        <div className="flex items-center gap-1.5 text-xs font-bold text-cyan-300">
                          <SlidersHorizontal size={14} /> TUNING LAB — {garageCar.name.toUpperCase()}
                        </div>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            disabled={garageBusy || !garageCarOwned}
                            onClick={() => handleSaveTune({ ...DEFAULT_TUNE })}
                            className="px-2 py-0.5 border border-slate-600 bg-[#121726] text-[10px] font-mono text-slate-200 hover:border-cyan-400 cursor-pointer disabled:opacity-50"
                            data-testid="tune-reset"
                          >
                            RESET
                          </button>
                          <button
                            type="button"
                            disabled={garageBusy || !garageCarOwned}
                            onClick={() => handleSaveTune()}
                            className="px-2.5 py-0.5 border border-lime-400 bg-lime-400/15 text-[10px] font-mono font-bold text-lime-300 hover:bg-lime-400/25 cursor-pointer disabled:opacity-50"
                            data-testid="tune-save"
                          >
                            {!garageCarOwned ? "OWN CAR TO TUNE" : user ? `SAVE (${tunePrice}c)` : "APPLY"}
                          </button>
                        </div>
                      </div>

                      <div className="space-y-2">
                        <div className="border border-slate-700 bg-[#121726] p-2.5 space-y-1">
                          <div className="flex items-center justify-between text-[11px] font-mono">
                            <span className="font-bold text-white">FINAL DRIVE RATIO</span>
                            <span className="text-lime-300">{garageTune.gear_ratio.toFixed(2)}:1</span>
                          </div>
                          <input
                            type="range"
                            min={2.5}
                            max={4.5}
                            step={0.05}
                            value={garageTune.gear_ratio}
                            onChange={(e) => handleTuneField("gear_ratio", Number(e.target.value))}
                            className="w-full accent-[#22d3ee] cursor-pointer"
                            data-testid="tune-gear-ratio"
                          />
                          <div className="flex justify-between text-[9px] font-mono text-slate-400">
                            <span>2.50 TOP SPD</span>
                            <span>4.50 LAUNCH</span>
                          </div>
                        </div>

                        <div className="border border-slate-700 bg-[#121726] p-2.5 space-y-1">
                          <div className="flex items-center justify-between text-[11px] font-mono">
                            <span className="font-bold text-white">NITROUS TUNING</span>
                            <span className="text-sky-400">{garageTune.nitro_tune}% SHOT</span>
                          </div>
                          <input
                            type="range"
                            min={20}
                            max={100}
                            step={5}
                            value={garageTune.nitro_tune}
                            onChange={(e) => handleTuneField("nitro_tune", Number(e.target.value))}
                            className="w-full accent-[#38bdf8] cursor-pointer"
                            data-testid="tune-nitro"
                          />
                          <div className="text-[9px] font-mono text-slate-400">
                            {(upgrades.nitro || 0) === 0
                              ? "Install Nitrous Kit in PARTS to activate NOS."
                              : `Boost +${Math.round(15 + (garageTune.nitro_tune / 100) * 38 + (upgrades.nitro || 0) * 7)}%`}
                          </div>
                        </div>

                        <div className="border border-slate-700 bg-[#121726] p-2.5 space-y-1">
                          <div className="flex items-center justify-between text-[11px] font-mono">
                            <span className="font-bold text-white">TIRE PRESSURE</span>
                            <span className="text-amber-300">{garageTune.tire_psi} PSI</span>
                          </div>
                          <input
                            type="range"
                            min={14}
                            max={42}
                            step={1}
                            value={garageTune.tire_psi}
                            onChange={(e) => handleTuneField("tire_psi", Number(e.target.value))}
                            className="w-full accent-[#facc15] cursor-pointer"
                            data-testid="tune-tire-psi"
                          />
                          <div className="flex justify-between text-[9px] font-mono text-slate-400">
                            <span>14 PSI SLICK</span>
                            <span>42 PSI LOW DRAG</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}

                  {activeModBlock === "parts" && (
                    <div className="space-y-2" data-testid="dragrace-parts-grid">
                      <div className="flex items-center justify-between border-b border-slate-700/70 pb-1.5 text-xs font-bold text-cyan-300">
                        <span>GARAGE PERFORMANCE UPGRADES</span>
                        <span className="text-[10px] font-mono text-slate-400">STAGE 1–5 (APPLIES TO ALL OWNED CARS)</span>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {parts.map((part) => (
                          <div key={part.id} className="border border-slate-700 bg-[#121726] p-2.5 space-y-1.5">
                            <div className="flex items-center justify-between text-[11px] font-mono">
                              <span className="font-bold text-white">{part.name}</span>
                              <span className="text-lime-300 font-bold">LV.{part.level}</span>
                            </div>
                            <div className="text-[10px] text-slate-400">{part.blurb}</div>
                            <div className="eb-garage-pips">
                              {[1, 2, 3, 4, 5].map((lv) => (
                                <span key={lv} className={lv <= part.level ? "on" : ""} />
                              ))}
                            </div>
                            <button
                              className="eb-btn w-full py-1.5 text-[10px]"
                              disabled={garageBusy || part.cost === null || !user}
                              onClick={() => handleBuyPart(part)}
                            >
                              {part.cost === null ? "MAXED" : user ? `UPGRADE (${part.cost}c)` : "LOGIN TO BUY"}
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      <Leaderboard game="dragrace" refreshKey={refreshKey} />
    </div>
  );
}
