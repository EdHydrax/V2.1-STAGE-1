import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Bot, Coins, Flame, Play, Swords, Trophy, Volume2, VolumeX, Zap } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { api } from "@/lib/api";
import { useVersus } from "@/hooks/useVersus";
import Lobby from "@/components/versus/Lobby";
import { useGameActivity } from "@/lib/activeGame";
import {
  CAR_VISUALS,
  CLASS_STYLE,
  DEFAULT_FACTORY_PAINTS,
  DEFAULT_NON_FACTORY_PAINTS,
  DEFAULT_TUNE,
  DRIVER_NAMES,
  ENGINE_SWAPS,
  FALLBACK_CARS,
  carClassFromPi,
  colorDistance,
  computeCarThreeStats,
  drawCarModel,
  drawDragStripScene,
  resolveCarPaint,
  resolveEngineSwap,
  type CarDef,
  type CarPaintOption,
  type CarTune,
  type EngineSwapDef,
  type ForzaCarClass,
  type RaceDistance,
} from "@/lib/dragRaceRender";

function ForzaBadge({ carClass, pi }: { carClass: ForzaCarClass; pi: number }) {
  const st = CLASS_STYLE[carClass];
  return (
    <span
      className="inline-flex items-stretch font-mono text-[10px] font-bold leading-none rounded-sm overflow-hidden border align-middle"
      style={{ borderColor: st.border }}
    >
      <span className="px-1.5 py-0.5" style={{ backgroundColor: st.bg, color: st.text }}>
        {carClass}
      </span>
      <span className="px-1.5 py-0.5 bg-[#090d16] text-white tabular-nums">{pi}</span>
    </span>
  );
}

function MiniCarPreview({
  carId,
  bodyColor,
  accentColor,
  livery,
  cosmetics,
  engineSwap,
}: {
  carId: string;
  bodyColor: string;
  accentColor: string;
  livery?: string;
  cosmetics?: {
    wheelStyle?: string;
    wheelColor?: string;
    tireStyle?: string;
    frontBumper?: string;
    rearBumper?: string;
    underglow?: string;
    blower?: string;
  };
  engineSwap?: string;
}) {
  const ref = useRef<HTMLCanvasElement | null>(null);
  const wheelStyle = cosmetics?.wheelStyle || "stock";
  const wheelColor = cosmetics?.wheelColor || "";
  const tireStyle = cosmetics?.tireStyle || "street";
  const frontBumper = cosmetics?.frontBumper || "stock";
  const rearBumper = cosmetics?.rearBumper || "stock";
  const underglow = cosmetics?.underglow || "";
  const blower = cosmetics?.blower || "none";

  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    const ctx = c.getContext("2d");
    if (!ctx) return;
    ctx.clearRect(0, 0, c.width, c.height);
    const bg = ctx.createLinearGradient(0, 0, 0, c.height);
    bg.addColorStop(0, "#070910");
    bg.addColorStop(1, "#141928");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, c.width, c.height);
    drawCarModel(ctx, carId, 26, 16, bodyColor, accentColor, {
      scale: 1.5,
      headlights: true,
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
  }, [carId, bodyColor, accentColor, livery, wheelStyle, wheelColor, tireStyle, frontBumper, rearBumper, underglow, blower, engineSwap]);

  return (
    <canvas
      ref={ref}
      width={210}
      height={74}
      style={{ imageRendering: "pixelated" }}
      className="border border-[var(--eb-line)] bg-[#090b12] rounded"
    />
  );
}

interface OppSpec {
  carId: string;
  carName: string;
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
  pi: number;
  carClass: ForzaCarClass;
  power: number;
  top: number;
  dist: number;
  speedMs: number;
  nos: boolean;
  backfire: boolean;
  wheelSpin: number;
}

export default function OnlineDragRace({ onLogin }: { onLogin: () => void }) {
  const { user, refreshUser } = useAuth();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const rafRef = useRef(0);
  const treeTimersRef = useRef<number[]>([]);
  const audioCtxRef = useRef<AudioContext | null>(null);

  const meIdRef = useRef<string | null>(null);
  const oppIdRef = useRef<string | null>(null);
  const isHostRef = useRef(false);
  const isCpuRef = useRef(false);

  const [cars, setCars] = useState<CarDef[]>(FALLBACK_CARS);
  const [selectedCarId, setSelectedCarId] = useState("fiesta");
  const [carColors, setCarColors] = useState<Record<string, string>>({});
  const [carLiveries, setCarLiveries] = useState<Record<string, string>>({});
  const [carCosmetics, setCarCosmetics] = useState<Record<string, Record<string, string>>>({});
  const [carEngineSwaps, setCarEngineSwaps] = useState<Record<string, string>>({});
  const [engineSwapsCatalog, setEngineSwapsCatalog] = useState<EngineSwapDef[]>(ENGINE_SWAPS);
  const [carTunes, setCarTunes] = useState<Record<string, CarTune>>({});
  const [factoryPaintsMap, setFactoryPaintsMap] = useState<Record<string, CarPaintOption[]>>(DEFAULT_FACTORY_PAINTS);
  const [nonFactoryPaints, setNonFactoryPaints] = useState<CarPaintOption[]>(DEFAULT_NON_FACTORY_PAINTS);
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

  const [raceDistance, setRaceDistance] = useState<RaceDistance>("quarter");
  const [matchDistance, setMatchDistance] = useState<RaceDistance>("quarter");
  const [soundEnabled, setSoundEnabled] = useState(true);
  const soundRef = useRef(true);
  useEffect(() => {
    soundRef.current = soundEnabled;
  }, [soundEnabled]);

  const [raceStage, setRaceStage] = useState<"idle" | "staging" | "racing" | "finished">("idle");
  const [treeStep, setTreeStep] = useState(0);
  const [rpm, setRpm] = useState(950);
  const [gear, setGear] = useState(1);
  const [speedMph, setSpeedMph] = useState(0);
  const [nosRemaining, setNosRemaining] = useState(100);
  const [shiftFeedback, setShiftFeedback] = useState<{ text: string; tone: "good" | "warn" } | null>(null);
  const [foul, setFoul] = useState(false);
  const [oppSpec, setOppSpec] = useState<OppSpec>({
    carId: "impreza",
    carName: "Subaru Impreza WRX",
    bodyColor: "#00e5ff",
    accentColor: "#111111",
    pi: 450,
    carClass: "C",
    power: 1.42,
    top: 1.24,
    dist: 0,
    speedMs: 0,
    nos: false,
    backfire: false,
    wheelSpin: 0,
  });

  const loadGarage = useCallback(async () => {
    if (!user) return;
    try {
      const data = await api("/garage");
      if (Array.isArray(data?.cars)) {
        setCars(
          data.cars.map((c: CarDef) => ({
            ...c,
            ...(CAR_VISUALS[c.id] || { bodyColor: "#3b82f6", accentColor: "#ffffff" }),
          }))
        );
      }
      if (data?.car) setSelectedCarId(data.car);
      if (data?.levels) setUpgrades(data.levels);
      if (data?.car_colors && typeof data.car_colors === "object") setCarColors(data.car_colors);
      if (data?.car_liveries && typeof data.car_liveries === "object") setCarLiveries(data.car_liveries);
      if (data?.car_cosmetics && typeof data.car_cosmetics === "object") setCarCosmetics(data.car_cosmetics);
      if (data?.car_engine_swaps && typeof data.car_engine_swaps === "object") setCarEngineSwaps(data.car_engine_swaps);
      if (Array.isArray(data?.engine_swaps)) setEngineSwapsCatalog(data.engine_swaps);
      if (data?.car_tunes && typeof data.car_tunes === "object") setCarTunes(data.car_tunes);
      if (data?.factory_paints && typeof data.factory_paints === "object") setFactoryPaintsMap(data.factory_paints);
      if (Array.isArray(data?.non_factory_paints)) setNonFactoryPaints(data.non_factory_paints);
    } catch {
      // keep defaults
    }
  }, [user]);

  useEffect(() => {
    loadGarage();
  }, [loadGarage]);

  const car = cars.find((c) => c.id === selectedCarId) || cars[0];
  const totalUpgradeLevels = useMemo(
    () => Object.values(upgrades).reduce((acc, v) => acc + (Number(v) || 0), 0),
    [upgrades]
  );
  const activeCosmetics = carCosmetics[car.id] || {};
  const activeEngineSwapId = carEngineSwaps[car.id] || "stock";
  const activeEngineSwap = useMemo(
    () => resolveEngineSwap(activeEngineSwapId, engineSwapsCatalog),
    [activeEngineSwapId, engineSwapsCatalog]
  );
  const playerPi = Math.min(999, (car.base_pi || 360) + totalUpgradeLevels * 5 + activeEngineSwap.piBonus);
  const playerClass = carClassFromPi(playerPi);
  const activePaint = useMemo(
    () => resolveCarPaint(car.id, carColors[car.id], factoryPaintsMap, nonFactoryPaints),
    [car.id, carColors, factoryPaintsMap, nonFactoryPaints]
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

  const clearTreeTimers = useCallback(() => {
    for (const id of treeTimersRef.current) window.clearTimeout(id);
    treeTimersRef.current = [];
  }, []);
  useEffect(() => () => clearTreeTimers(), [clearTreeTimers]);

  const playSfx = useCallback((type: "shift" | "nos" | "beep") => {
    if (!soundRef.current) return;
    try {
      const AudioCtx =
        window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!audioCtxRef.current) audioCtxRef.current = new AudioCtx();
      const ctx = audioCtxRef.current;
      if (ctx.state === "suspended") ctx.resume();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);
      const now = ctx.currentTime;
      if (type === "shift") {
        const pitchMult = specRefs.current.activeEngineSwap?.pitchMult || 1;
        osc.type = "sawtooth";
        osc.frequency.setValueAtTime(120 * pitchMult, now);
        osc.frequency.exponentialRampToValueAtTime(30 * pitchMult, now + 0.1);
        gain.gain.setValueAtTime(0.22, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
        osc.start(now);
        osc.stop(now + 0.1);
      } else if (type === "nos") {
        osc.type = "triangle";
        osc.frequency.setValueAtTime(750, now);
        osc.frequency.exponentialRampToValueAtTime(1400, now + 0.24);
        gain.gain.setValueAtTime(0.18, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
        osc.start(now);
        osc.stop(now + 0.24);
      } else {
        osc.type = "sine";
        osc.frequency.setValueAtTime(440, now);
        gain.gain.setValueAtTime(0.15, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
        osc.start(now);
        osc.stop(now + 0.12);
      }
    } catch {
      // noop
    }
  }, []);

  const stateRef = useRef({
    stage: "idle" as "idle" | "staging" | "racing" | "finished",
    treeStep: 0,
    playerDist: 0,
    playerSpeedMs: 0,
    playerRpm: 1000,
    playerGear: 1,
    throttle: false,
    nos: false,
    nosRemaining: 100,
    startTime: 0,
    greenTime: 0,
    backfireTimer: 0,
    shiftBoostTimer: 0,
    bogTimer: 0,
    wheelSpin: 0,
    lastSyncSent: 0,
    settled: false,
    cpuReactionMs: 165,
    cpuSkill: 1.0,
    opp: {
      carId: "impreza",
      carName: "Subaru Impreza WRX",
      bodyColor: "#00e5ff",
      accentColor: "#111111",
      pi: 450,
      carClass: "C" as ForzaCarClass,
      power: 1.42,
      top: 1.24,
      dist: 0,
      speedMs: 0,
      nos: false,
      backfire: false,
      wheelSpin: 0,
    } as OppSpec,
    smoke: [] as Array<{ x: number; y: number; r: number; a: number; vx: number; vy: number }>,
  });

  const sendRef = useRef<(msg: unknown) => void>(() => {});
  const specRefs = useRef({
    car,
    activePaint,
    activeCosmetics,
    activeEngineSwapId,
    activeEngineSwap,
    playerLivery: carLiveries[car.id] || "none",
    playerPi,
    playerClass,
    raceDistance,
    cars,
    factoryPaintsMap,
    nonFactoryPaints,
  });
  specRefs.current = {
    car,
    activePaint,
    activeCosmetics,
    activeEngineSwapId,
    activeEngineSwap,
    playerLivery: carLiveries[car.id] || "none",
    playerPi,
    playerClass,
    raceDistance,
    cars,
    factoryPaintsMap,
    nonFactoryPaints,
  };

  const startStagingSequence = useCallback(() => {
    clearTreeTimers();
    const s = stateRef.current;
    s.stage = "staging";
    s.treeStep = 0;
    s.playerDist = 0;
    s.playerSpeedMs = 0;
    s.playerRpm = 1000;
    s.playerGear = 1;
    s.throttle = false;
    s.nos = false;
    s.nosRemaining = 100;
    s.backfireTimer = 0;
    s.shiftBoostTimer = 0;
    s.bogTimer = 0;
    s.wheelSpin = 0;
    s.settled = false;
    s.opp.dist = 0;
    s.opp.speedMs = 0;
    s.opp.nos = false;
    s.opp.backfire = false;
    s.opp.wheelSpin = 0;
    s.smoke = [];
    s.cpuReactionMs = 135 + Math.random() * 115;
    s.cpuSkill = 0.96 + Math.random() * 0.08;

    setRaceStage("staging");
    setTreeStep(0);
    setRpm(1000);
    setGear(1);
    setSpeedMph(0);
    setNosRemaining(100);
    setShiftFeedback(null);
    setFoul(false);

    const t1 = window.setTimeout(() => {
      if (stateRef.current.stage !== "staging") return;
      stateRef.current.treeStep = 1;
      setTreeStep(1);
      playSfx("beep");

      const t2 = window.setTimeout(() => {
        if (stateRef.current.stage !== "staging") return;
        stateRef.current.treeStep = 2;
        setTreeStep(2);
        playSfx("beep");

        const t3 = window.setTimeout(() => {
          if (stateRef.current.stage !== "staging") return;
          stateRef.current.treeStep = 3;
          setTreeStep(3);
          playSfx("beep");

          const t4 = window.setTimeout(() => {
            if (stateRef.current.stage !== "staging") return;
            stateRef.current.treeStep = 4;
            stateRef.current.stage = "racing";
            stateRef.current.greenTime = performance.now();
            stateRef.current.startTime = performance.now();
            setTreeStep(4);
            setRaceStage("racing");
            playSfx("nos");
          }, 360);
          treeTimersRef.current.push(t4);
        }, 360);
        treeTimersRef.current.push(t3);
      }, 360);
      treeTimersRef.current.push(t2);
    }, 850);
    treeTimersRef.current.push(t1);
  }, [clearTreeTimers, playSfx]);

  const onMessage = useCallback(
    (msg: Record<string, unknown>) => {
      if (msg.type === "matched") {
        const you = msg.you as { id?: string } | undefined;
        const opp = msg.opponent as { id?: string; cpu?: boolean } | undefined;
        meIdRef.current = you?.id || null;
        oppIdRef.current = opp?.id || null;
        isCpuRef.current = Boolean(opp?.cpu);
        isHostRef.current = Boolean(opp?.cpu) || String(you?.id || "") < String(opp?.id || "");
      }

      if (msg.type === "start") {
        const {
          car: myCar,
          activePaint: myPaint,
          activeCosmetics: myCos,
          activeEngineSwapId: myEng,
          playerLivery: myLivery,
          playerPi: myPi,
          playerClass: myCls,
          raceDistance: myDist,
          cars: list,
          factoryPaintsMap: fMap,
          nonFactoryPaints: nfList,
        } = specRefs.current;

        if (isHostRef.current) {
          setMatchDistance(myDist);
        }

        if (isCpuRef.current) {
          const others = list.filter((c) => c.id !== myCar.id);
          const candidates = others.length > 0 ? others : list;
          const sorted = [...candidates].sort(
            (a, b) => Math.abs((a.base_pi || 400) - myPi) - Math.abs((b.base_pi || 400) - myPi)
          );
          const oppCar = sorted[Math.floor(Math.random() * Math.min(3, sorted.length))] || list[0];
          const paints = [...(fMap[oppCar.id] || []), ...nfList];
          const distinct = paints.filter((p) => colorDistance(p.bodyColor, myPaint.bodyColor) > 130);
          const chosen = (distinct.length ? distinct : paints)[0] || {
            bodyColor: "#00e5ff",
            accentColor: "#111111",
          };
          const oppPi = Math.max(330, Math.min(999, Math.round(oppCar.base_pi * 0.45 + myPi * 0.55)));
          const cpuSpec: OppSpec = {
            carId: oppCar.id,
            carName: oppCar.name,
            bodyColor: chosen.bodyColor,
            accentColor: chosen.accentColor,
            livery: "none",
            engineSwap: "stock",
            pi: oppPi,
            carClass: carClassFromPi(oppPi),
            power: oppCar.power,
            top: oppCar.top,
            dist: 0,
            speedMs: 0,
            nos: false,
            backfire: false,
            wheelSpin: 0,
          };
          stateRef.current.opp = cpuSpec;
          setOppSpec(cpuSpec);
        } else {
          sendRef.current({
            type: "drag_spec",
            carId: myCar.id,
            carName: myCar.name,
            bodyColor: myPaint.bodyColor,
            accentColor: myPaint.accentColor,
            livery: myLivery,
            cosmetics: myCos,
            engineSwap: myEng,
            pi: myPi,
            carClass: myCls,
            distance: isHostRef.current ? myDist : undefined,
          });
        }

        startStagingSequence();
      }

      if (msg.type === "drag_spec" && msg.sender && msg.sender !== meIdRef.current) {
        const oppCos = (msg.cosmetics && typeof msg.cosmetics === "object" ? msg.cosmetics : {}) as Record<string, string>;
        const nextSpec: OppSpec = {
          ...stateRef.current.opp,
          carId: String(msg.carId || "impreza"),
          carName: String(msg.carName || "Rival Car"),
          bodyColor: String(msg.bodyColor || "#00e5ff"),
          accentColor: String(msg.accentColor || "#111111"),
          livery: String(msg.livery || "none"),
          wheelStyle: String(oppCos.wheelStyle || "stock"),
          wheelColor: String(oppCos.wheelColor || ""),
          tireStyle: String(oppCos.tireStyle || "street"),
          frontBumper: String(oppCos.frontBumper || "stock"),
          rearBumper: String(oppCos.rearBumper || "stock"),
          underglow: String(oppCos.underglow || ""),
          blower: String(oppCos.blower || "none"),
          engineSwap: String(msg.engineSwap || "stock"),
          pi: Number(msg.pi || 450),
          carClass: (msg.carClass as ForzaCarClass) || "C",
          power: 1.5,
          top: 1.4,
        };
        stateRef.current.opp = nextSpec;
        setOppSpec(nextSpec);
        if (msg.distance === "quarter" || msg.distance === "half") {
          setMatchDistance(msg.distance);
        }
      }

      if (msg.type === "drag_sync" && msg.sender && msg.sender !== meIdRef.current) {
        const o = stateRef.current.opp;
        o.dist = Number(msg.dist ?? o.dist);
        o.speedMs = Number(msg.speedMs ?? o.speedMs);
        o.nos = Boolean(msg.nos);
        o.backfire = Boolean(msg.backfire);
        o.wheelSpin = Number(msg.wheelSpin ?? o.wheelSpin);
      }

      if (msg.type === "result") {
        clearTreeTimers();
        stateRef.current.stage = "finished";
        stateRef.current.throttle = false;
        stateRef.current.nos = false;
        setRaceStage("finished");
        refreshUser().catch(() => {});
      }
    },
    [clearTreeTimers, refreshUser, startStagingSequence]
  );

  const { phase, info, connect, send, reset } = useVersus("dragrace", onMessage);
  sendRef.current = send;
  useGameActivity("versus-dragrace", phase === "playing" || raceStage === "staging" || raceStage === "racing");

  const targetDistM = matchDistance === "half" ? 804.7 : 402.3;

  const shiftUp = useCallback(() => {
    const s = stateRef.current;
    if (s.stage !== "racing") return;
    if (s.playerGear < car.gears) {
      const gbxLvl = upgrades.gearbox || 0;
      const ecuLvl = upgrades.ecu || 0;
      const sweetLow = Math.max(6300, 7300 - (gbxLvl + ecuLvl * 0.5) * 125);
      const sweetHigh = 8650;
      const preRpm = s.playerRpm;

      if (preRpm >= sweetLow && preRpm <= sweetHigh) {
        s.shiftBoostTimer = 28 + ecuLvl * 4;
        setShiftFeedback({ text: "PERFECT SHIFT!", tone: "good" });
      } else if (preRpm > sweetHigh) {
        s.bogTimer = 18;
        setShiftFeedback({ text: "OVER-REVVING!", tone: "warn" });
      } else if (preRpm < 5600) {
        s.bogTimer = 24;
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
  }, [car.gears, playSfx, upgrades.ecu, upgrades.gearbox]);

  const shiftDown = useCallback(() => {
    const s = stateRef.current;
    if (s.stage !== "racing") return;
    if (s.playerGear > 1) {
      s.playerGear -= 1;
      s.playerRpm = Math.min(8600, s.playerRpm * 1.32);
      setGear(s.playerGear);
      playSfx("shift");
    }
  }, [playSfx]);

  const activateNos = useCallback(() => {
    if ((upgrades.nitro || 0) > 0 && stateRef.current.nosRemaining > 0 && stateRef.current.stage === "racing") {
      stateRef.current.nos = true;
      playSfx("nos");
    }
  }, [playSfx, upgrades.nitro]);

  useEffect(() => {
    if (phase !== "playing") return;
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = document.activeElement?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA") return;
      if (e.code === "Space" || e.code === "KeyW" || e.code === "ArrowUp") {
        e.preventDefault();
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
        stateRef.current.nos = false;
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
  }, [activateNos, phase, shiftDown, shiftUp]);

  // Physics + Strip Render Loop
  useEffect(() => {
    if (phase !== "playing" && phase !== "over") return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const loop = () => {
      rafRef.current = requestAnimationFrame(loop);
      const s = stateRef.current;
      const dt = 1 / 60;
      let playerPitch = 0;

      const psiNorm = (activeTune.tire_psi - 14) / 28;
      const ratioFactor = activeTune.gear_ratio / 3.5;
      const psiGripMult = 1.16 - psiNorm * 0.26;
      const psiDragMult = 1.05 - psiNorm * 0.1;
      const nosPowerBonus = (activeTune.nitro_tune / 100) * 0.38;
      const nosDrainRate = 0.42 + (activeTune.nitro_tune / 100) * 0.88;

      if (s.stage === "staging") {
        if (s.throttle && s.treeStep > 0 && s.treeStep < 4 && !s.settled) {
          clearTreeTimers();
          s.settled = true;
          s.treeStep = -1;
          s.stage = "finished";
          s.throttle = false;
          setTreeStep(-1);
          setFoul(true);
          setRaceStage("finished");
          sendRef.current({ type: "forfeit" });
        } else {
          s.playerRpm = s.throttle
            ? Math.min(4800, s.playerRpm + 110)
            : Math.max(950, s.playerRpm - 100);
          setRpm(Math.round(s.playerRpm));
        }
      } else if (s.stage === "racing") {
        const engLvl = upgrades.engine || 0;
        const turboLvl = upgrades.turbo || 0;
        const tyreLvl = upgrades.tyres || 0;
        const suspLvl = upgrades.suspension || 0;
        const gbxLvl = upgrades.gearbox || 0;
        const weightLvl = upgrades.weight || 0;
        const ecuLvl = upgrades.ecu || 0;
        const nosLvl = upgrades.nitro || 0;

        const hpMultiplier = car.power * activeEngineSwap.powerMult * (1 + engLvl * 0.09 + turboLvl * 0.08 + ecuLvl * 0.045);
        const gripMultiplier = Math.max(0.55, (car.grip + activeEngineSwap.gripDelta) * (1 + tyreLvl * 0.11 + suspLvl * 0.08) * 1.08 * psiGripMult);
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
          const revPenalty = s.playerRpm >= 8750 ? 0.14 : 1.0;
          const bogPenalty = s.bogTimer > 0 || s.playerRpm < 3600 ? 0.74 : 1.0;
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
        const aeroDrag =
          (0.0022 / (activeEngineSwap.topMult * activeEngineSwap.topMult)) *
          (0.78 + ratioFactor * 0.22) *
          psiDragMult *
          s.playerSpeedMs *
          s.playerSpeedMs;
        const accel = Math.max(-2.5, (effectiveForce - aeroDrag) / massDivisor);
        playerPitch = Math.max(-0.035, Math.min(0.015, -accel * 0.0014));

        s.playerSpeedMs = Math.max(0, s.playerSpeedMs + accel * dt);
        s.playerDist += s.playerSpeedMs * dt;
        s.wheelSpin += s.playerSpeedMs * 0.04;

        // CPU rival simulation when playing CPU
        if (isCpuRef.current) {
          const elapsedMs = performance.now() - s.greenTime;
          if (elapsedMs >= s.cpuReactionMs) {
            const oppUpgradeMult = 1 + totalUpgradeLevels * 0.026;
            const oppMaxSpeed = 68 * s.opp.top * oppUpgradeMult * s.cpuSkill;
            const oppAccel =
              15.2 *
              s.opp.power *
              oppUpgradeMult *
              s.cpuSkill *
              (1 - Math.pow(Math.min(0.97, s.opp.speedMs / oppMaxSpeed), 1.45));
            s.opp.speedMs += oppAccel * dt;
            s.opp.dist += s.opp.speedMs * dt;
            s.opp.wheelSpin += s.opp.speedMs * 0.04;
          }
        } else {
          s.opp.dist += s.opp.speedMs * dt * 0.35;
          s.opp.wheelSpin += s.opp.speedMs * 0.04;
        }

        setRpm(Math.round(s.playerRpm));
        const mph = Math.round(s.playerSpeedMs * 2.237);
        setSpeedMph(mph);

        const now = performance.now();
        if (!isCpuRef.current && now - s.lastSyncSent > 65) {
          s.lastSyncSent = now;
          sendRef.current({
            type: "drag_sync",
            dist: s.playerDist,
            speedMs: s.playerSpeedMs,
            nos: s.nos && s.nosRemaining > 0,
            backfire: s.backfireTimer > 0,
            wheelSpin: s.wheelSpin,
          });
        }

        if (!s.settled && (s.playerDist >= targetDistM || (isCpuRef.current && s.opp.dist >= targetDistM))) {
          s.settled = true;
          s.stage = "finished";
          s.throttle = false;
          s.nos = false;
          setRaceStage("finished");
          const elapsedSec = Math.max(4.5, (performance.now() - s.startTime) / 1000);
          const iWon = s.playerDist >= targetDistM && (!isCpuRef.current || s.playerDist >= s.opp.dist);
          if (iWon) {
            sendRef.current({
              type: "game_win",
              reason: `Crossed ${matchDistance === "half" ? "1/2 mi" : "1/4 mi"} in ${elapsedSec.toFixed(2)}s @ ${mph} MPH!`,
            });
          } else if (isCpuRef.current) {
            sendRef.current({ type: "forfeit" });
          }
        }
      }

      if (s.backfireTimer > 0) s.backfireTimer -= 1;

      drawDragStripScene(ctx, {
        W: canvas.width,
        H: canvas.height,
        playerDist: s.playerDist,
        playerSpeedMs: s.playerSpeedMs,
        oppDist: s.opp.dist,
        targetDistM,
        raceDistance: matchDistance,
        playerCarId: car.id,
        playerBodyColor: activePaint.bodyColor,
        playerAccentColor: activePaint.accentColor,
        playerLivery: carLiveries[car.id] || "none",
        playerWheelStyle: activeCosmetics.wheelStyle || "stock",
        playerWheelColor: activeCosmetics.wheelColor || "",
        playerTireStyle: activeCosmetics.tireStyle || "street",
        playerFrontBumper: activeCosmetics.frontBumper || "stock",
        playerRearBumper: activeCosmetics.rearBumper || "stock",
        playerUnderglow: activeCosmetics.underglow || "",
        playerBlower: activeCosmetics.blower || "none",
        playerEngineSwap: activeEngineSwapId,
        playerNos: s.nos && s.nosRemaining > 0,
        playerBackfire: s.backfireTimer > 0,
        playerWheelSpin: s.wheelSpin,
        playerPitch,
        oppCarId: s.opp.carId,
        oppBodyColor: s.opp.bodyColor,
        oppAccentColor: s.opp.accentColor,
        oppLivery: s.opp.livery,
        oppWheelStyle: s.opp.wheelStyle,
        oppWheelColor: s.opp.wheelColor,
        oppTireStyle: s.opp.tireStyle,
        oppFrontBumper: s.opp.frontBumper,
        oppRearBumper: s.opp.rearBumper,
        oppUnderglow: s.opp.underglow,
        oppBlower: s.opp.blower,
        oppEngineSwap: s.opp.engineSwap,
        oppNos: s.opp.nos,
        oppBackfire: s.opp.backfire,
        oppWheelSpin: s.opp.wheelSpin,
        smoke: s.smoke,
      });
    };

    rafRef.current = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafRef.current);
  }, [
    activeCosmetics,
    activeEngineSwap,
    activeEngineSwapId,
    activePaint.accentColor,
    activePaint.bodyColor,
    activeTune,
    car.grip,
    car.id,
    car.power,
    carLiveries,
    clearTreeTimers,
    matchDistance,
    phase,
    targetDistM,
    totalUpgradeLevels,
    upgrades,
  ]);

  if (!user) {
    return (
      <div className="eb-vs-lobby" data-testid="dragrace-vs-need-login">
        <h3 className="eb-shop-head">DRAG RACE LIVE — 1v1</h3>
        <p className="eb-muted">log in to race your garage cars head-to-head online for coins.</p>
        <button className="eb-btn" onClick={onLogin}>
          LOG IN
        </button>
      </div>
    );
  }

  if (phase === "idle" || phase === "queue" || phase === "room") {
    return (
      <div className="eb-game-single" data-testid="game-versus-dragrace">
        <Lobby
          game="dragrace"
          phase={phase}
          info={info}
          onConnect={connect}
          onPlayCpu={() => send({ type: "play_cpu" })}
          onCancel={reset}
          extra={
            <div className="mb-4 p-3 border border-[var(--eb-line)] bg-[#0b0d15] rounded space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <MiniCarPreview
                    carId={car.id}
                    bodyColor={activePaint.bodyColor}
                    accentColor={activePaint.accentColor}
                    livery={carLiveries[car.id] || "none"}
                    cosmetics={activeCosmetics}
                    engineSwap={activeEngineSwapId}
                  />
                  <div>
                    <div className="text-[10px] font-mono uppercase tracking-wider" style={{ color: "var(--eb-dim)" }}>
                      YOUR GARAGE CAR
                    </div>
                    <div className="font-bold text-sm text-white flex items-center gap-2">
                      {car.name} <ForzaBadge carClass={playerClass} pi={playerPi} />
                    </div>
                    <div className="text-[11px] font-mono" style={{ color: "var(--eb-cyan)" }}>
                      {activePaint.name} · {activeEngineSwap.name} · {car.gears} gears · {upgrades.nitro ? `NOS Lv.${upgrades.nitro}` : "No NOS"}
                    </div>
                    {(() => {
                      const s3 = computeCarThreeStats(car, activeEngineSwap, upgrades);
                      return (
                        <div className="flex flex-wrap gap-3 pt-1 text-[10px] font-mono text-slate-300 tabular-nums">
                          <span>ACCEL <b className="text-white">{s3.acceleration}</b> ({s3.zeroToSixty}s)</span>
                          <span>TOP SPD <b className="text-white">{s3.topSpeedMph} MPH</b></span>
                          <span>GRIP <b className="text-white">{s3.gripRating}</b></span>
                        </div>
                      );
                    })()}
                  </div>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="text-[11px] font-mono" style={{ color: "var(--eb-dim)" }}>
                    STRIP:
                  </span>
                  <button
                    className={`eb-toggle ${raceDistance === "quarter" ? "on" : ""}`}
                    onClick={() => setRaceDistance("quarter")}
                  >
                    1/4 MILE
                  </button>
                  <button
                    className={`eb-toggle ${raceDistance === "half" ? "on" : ""}`}
                    onClick={() => setRaceDistance("half")}
                  >
                    1/2 MILE
                  </button>
                </div>
              </div>
              <div className="text-[11px] font-mono" style={{ color: "var(--eb-dim)" }}>
                Swap cars, paints, parts &amp; tunes anytime in solo <b>DRAG RACE</b> — your active car joins online!
              </div>
            </div>
          }
        />
      </div>
    );
  }

  const gbxLevel = upgrades.gearbox || 0;
  const ecuLevel = upgrades.ecu || 0;
  const sweetLowRpm = Math.max(6300, 7300 - (gbxLevel + ecuLevel * 0.5) * 125);
  const sweetHighRpm = 8650;
  const isSweetZone = rpm >= sweetLowRpm && rpm <= sweetHighRpm;
  const isOverRev = rpm > sweetHighRpm;
  const revDots = Array.from({ length: 18 }, (_, i) => Math.round(1200 + (i / 17) * (9000 - 1200)));
  const result = info.result;

  return (
    <div className="eb-game-single" data-testid="game-versus-dragrace">
      <div className="eb-hud">
        <span className="eb-hud-item">
          {info.opponent?.cpu ? <Bot size={13} /> : <Swords size={13} />} VS{" "}
          <b>{info.opponent?.username || DRIVER_NAMES[0]}</b>
        </span>
        {info.wager ? (
          <span className="eb-hud-item hot">
            <Coins size={13} /> POT <b>{info.pot}</b>
          </span>
        ) : null}
        <span className={`eb-hud-item ${isSweetZone ? "hot" : ""}`}>
          RPM <b>{rpm}</b>
        </span>
        <span className="eb-hud-item">
          GEAR <b>{gear}/{car.gears}</b>
        </span>
        <span className="eb-hud-item">
          SPEED <b>{speedMph} MPH</b>
        </span>
        <span className="eb-hud-item">
          NOS <b>{nosRemaining}%</b>
        </span>
        <button className={`eb-toggle ${soundEnabled ? "on" : ""}`} onClick={() => setSoundEnabled((v) => !v)}>
          {soundEnabled ? <Volume2 size={13} /> : <VolumeX size={13} />}
        </button>
      </div>

      <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono px-2 py-1 border border-[var(--eb-line)] bg-[#0b0d15]">
        <span className="flex items-center gap-1.5">
          YOU: <ForzaBadge carClass={playerClass} pi={playerPi} /> <b className="text-white">{car.name}</b>
        </span>
        <span className="text-[var(--eb-cyan)]">{matchDistance === "half" ? "1/2 MILE" : "1/4 MILE"} HEAD-TO-HEAD</span>
        <span className="flex items-center gap-1.5">
          RIVAL: <ForzaBadge carClass={oppSpec.carClass} pi={oppSpec.pi} /> <b className="text-cyan-300">{oppSpec.carName}</b>
        </span>
      </div>

      <div className="eb-canvas-wrap" style={{ width: "100%" }}>
        <canvas
          ref={canvasRef}
          width={760}
          height={340}
          className="eb-canvas"
          style={{ width: "100%", height: "auto", imageRendering: "auto" }}
          data-testid="vs-dragrace-canvas"
        />

        {raceStage === "staging" && (
          <div className="absolute top-3 left-4 p-2 rounded bg-black/85 border-2 border-[var(--eb-white)] flex flex-col items-center gap-1.5">
            <div className="flex gap-1.5 mb-1">
              <div className="w-2.5 h-2.5 rounded-full bg-cyan-400" />
              <div className="w-2.5 h-2.5 rounded-full bg-cyan-400" />
            </div>
            {[1, 2, 3].map((step) => (
              <div
                key={step}
                className={`w-4 h-4 rounded-full ${
                  treeStep >= step ? "bg-amber-400 shadow-[0_0_10px_#fbbf24]" : "bg-neutral-800"
                }`}
              />
            ))}
            <div
              className={`w-4 h-4 rounded-full ${
                treeStep === 4 ? "bg-emerald-400 shadow-[0_0_12px_#34d399]" : "bg-neutral-800"
              }`}
            />
          </div>
        )}

        {(raceStage === "staging" || raceStage === "racing") && (
          <div className="absolute top-2.5 inset-x-0 flex flex-col items-center gap-1.5 pointer-events-none px-3">
            <div className="w-full max-w-[430px] rounded-xl bg-[#070910]/85 border border-white/15 px-3.5 py-2 shadow-[0_10px_30px_rgba(0,0,0,0.65)]">
              <div className="flex items-center justify-between gap-1 mb-1.5">
                {revDots.map((dotRpm, idx) => {
                  const lit = rpm >= dotRpm;
                  const inSweet = dotRpm >= sweetLowRpm && dotRpm <= sweetHighRpm;
                  const inLimit = dotRpm > sweetHighRpm;
                  let cls = "bg-white/15";
                  if (lit) {
                    if (inLimit) cls = "bg-red-500 shadow-[0_0_8px_#ef4444]";
                    else if (inSweet) cls = "bg-emerald-400 shadow-[0_0_9px_#34d399]";
                    else if (dotRpm >= 5400) cls = "bg-amber-400";
                    else cls = "bg-sky-400";
                  }
                  return <span key={idx} className={`h-2.5 flex-1 rounded-full ${cls}`} />;
                })}
              </div>
              <div className="flex items-center justify-between text-[11px] font-mono">
                <span className="text-white font-bold">
                  G{gear}/{car.gears} · {rpm} RPM · <span className="text-cyan-300">{speedMph} MPH</span>
                </span>
                <span
                  className={`px-2 py-0.5 rounded font-bold ${
                    raceStage === "staging"
                      ? "bg-cyan-500/20 text-cyan-300"
                      : isOverRev
                      ? "bg-red-500/30 text-red-300 animate-pulse"
                      : isSweetZone && gear < car.gears
                      ? "bg-emerald-500/30 text-emerald-300 animate-pulse"
                      : "bg-white/10 text-white/75"
                  }`}
                >
                  {raceStage === "staging"
                    ? "WAIT FOR GREEN"
                    : gear >= car.gears
                    ? "MAX GEAR"
                    : isSweetZone || isOverRev
                    ? "GEAR UP!"
                    : shiftFeedback?.text || "FULL GAS"}
                </span>
              </div>
            </div>
          </div>
        )}
      </div>

      <div className="eb-controls">
        <button
          className="eb-btn"
          onMouseDown={() => {
            stateRef.current.throttle = true;
          }}
          onMouseUp={() => {
            stateRef.current.throttle = false;
          }}
          onMouseLeave={() => {
            stateRef.current.throttle = false;
          }}
          onTouchStart={() => {
            stateRef.current.throttle = true;
          }}
          onTouchEnd={() => {
            stateRef.current.throttle = false;
          }}
          disabled={raceStage === "finished"}
        >
          <Play size={14} /> HOLD GAS [SPACE / W]
        </button>
        <button
          className={`eb-toggle ${isSweetZone ? "on" : ""}`}
          onClick={shiftUp}
          disabled={raceStage !== "racing" || gear >= car.gears}
        >
          <Flame size={14} /> SHIFT UP [E / R-SHIFT]
        </button>
        {(upgrades.nitro || 0) > 0 && (
          <button
            className="eb-toggle"
            onMouseDown={activateNos}
            onMouseUp={() => {
              stateRef.current.nos = false;
            }}
            onTouchStart={activateNos}
            onTouchEnd={() => {
              stateRef.current.nos = false;
            }}
            disabled={raceStage !== "racing" || nosRemaining <= 0}
          >
            <Zap size={14} /> NOS [N]
          </button>
        )}
      </div>

      {foul && !result && (
        <div className="eb-err mt-3">RED LIGHT FOUL! You launched before green — forfeiting run.</div>
      )}

      {result && (
        <div className="eb-vs-result" data-testid="vs-dragrace-result">
          <div className="eb-ov-title">{result.you_won ? "VICTORY" : foul ? "RED LIGHT FOUL" : "DEFEAT"}</div>
          <p>
            {result.winner} wins — {result.reason}
          </p>
          {result.you_won && (
            <p className="eb-ok">
              <Trophy size={14} /> +{result.coins_awarded} coins
              {result.bounty_bonus > 0 && ` (incl. ${result.bounty_bonus} bounty)`}
            </p>
          )}
          {result.xp_awarded ? (
            <p className="text-xs font-mono" style={{ color: "var(--eb-cyan)" }}>
              +{result.xp_awarded} XP{result.level_up ? ` · LEVEL UP! LV.${result.new_level}` : ""}
            </p>
          ) : null}
          <button className="eb-btn" onClick={reset}>
            RACE AGAIN
          </button>
        </div>
      )}
    </div>
  );
}
