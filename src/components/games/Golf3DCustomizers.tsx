import React, { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { Check, Coins, Lock, Palette, RotateCcw, Sparkles, User as UserIcon } from "lucide-react";
import { toast } from "@/components/ui/sonner";
import SkinPreview from "@/components/SkinPreview";
import { useAuth, type ShopItem } from "@/context/AuthContext";
import { useFeatured } from "@/hooks/useFeatured";
import { api } from "@/lib/api";
import {
  DEFAULT_GOLFER_LOOK,
  GOLFER_COLOR_SWATCHES,
  GOLFER_SKIN_TONES,
  GolferLook,
} from "@/lib/golf3dCourses";
import { buildGolferRig, createRoomEnv, detectSoftwareGl } from "@/lib/golf3dScene";

interface Golf3DCustomizersProps {
  golferLook: GolferLook;
  onChangeLook: (next: GolferLook) => void;
  onLogin?: () => void;
}

function GolferPreviewCanvas({ look, clubSkin }: { look: GolferLook; clubSkin?: ShopItem | null }) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const rigRef = useRef<ReturnType<typeof buildGolferRig> | null>(null);
  const lookRef = useRef(look);
  const clubRef = useRef(clubSkin);
  lookRef.current = look;
  clubRef.current = clubSkin;

  useEffect(() => {
    if (rigRef.current) {
      rigRef.current.applyLook(look, clubSkin);
    }
  }, [look, clubSkin]);

  useEffect(() => {
    const el = mountRef.current;
    if (!el) return;

    const isSoftwareGl = detectSoftwareGl();
    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      alpha: true,
      powerPreference: "high-performance",
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(el.clientWidth || 240, el.clientHeight || 260);
    el.innerHTML = "";
    el.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const envTex = createRoomEnv(renderer);
    scene.environment = envTex;

    const camera = new THREE.PerspectiveCamera(
      40,
      (el.clientWidth || 240) / (el.clientHeight || 260),
      0.1,
      50
    );
    camera.position.set(0.35, 1.38, 3.0);
    camera.lookAt(0, 0.92, 0);

    const key = new THREE.DirectionalLight("#fff3d6", 1.8);
    key.position.set(2.5, 4, 3);
    scene.add(key);
    scene.add(new THREE.HemisphereLight("#bfe3ff", "#24472a", 0.9));

    const pad = new THREE.Mesh(
      new THREE.CylinderGeometry(0.95, 1.05, 0.1, 24),
      new THREE.MeshStandardMaterial({ color: "#2d7a36", roughness: 0.85 })
    );
    pad.position.y = -0.05;
    scene.add(pad);

    const rig = buildGolferRig(lookRef.current, clubRef.current);
    rig.setSwingPose(0.14, 0, "7iron");
    scene.add(rig.group);
    rigRef.current = rig;

    let frameId = 0;
    let angle = 0.25;
    let prev = performance.now();

    const afterDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        const st = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (st === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    };

    const tick = () => {
      const now = performance.now();
      const dt = Math.min(0.05, (now - prev) / 1000);
      prev = now;
      angle += dt * 0.65;
      rig.group.rotation.y = angle;
      renderer.render(scene, camera);
      if (isSoftwareGl) afterDraw(tick);
      else frameId = requestAnimationFrame(tick);
    };
    tick();

    const onResize = () => {
      if (!el) return;
      const w = el.clientWidth || 240;
      const h = el.clientHeight || 260;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener("resize", onResize);

    return () => {
      window.removeEventListener("resize", onResize);
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      rigRef.current = null;
      envTex.dispose();
      renderer.dispose();
      el.innerHTML = "";
    };
  }, []);

  return (
    <div
      ref={mountRef}
      className="w-full h-[250px] border border-[var(--eb-line)] bg-[#0b1724] overflow-hidden"
      data-testid="golfer-3d-preview"
    />
  );
}

type GearSlot = "golf_club" | "golf_ball" | "golf_trail";

const GEAR_TABS: Array<{ slot: GearSlot; label: string; hint: string }> = [
  {
    slot: "golf_club",
    label: "GOLF CLUBS",
    hint: "Custom club sets (including McLaren Papaya Aero Set) apply across all 7 clubs & putter.",
  },
  {
    slot: "golf_ball",
    label: "GOLF BALLS (SHARED)",
    hint: "Shared seamlessly between 3D Pro Golf and 2D Mini Golf (solo & online).",
  },
  {
    slot: "golf_trail",
    label: "BALL TRAILS",
    hint: "Live 3D tracer ribbons & particle wakes behind every airborne shot.",
  },
];

export default function Golf3DCustomizers({
  golferLook,
  onChangeLook,
  onLogin,
}: Golf3DCustomizersProps) {
  const { user, setUser, items, skinItem } = useAuth();
  const featured = useFeatured();
  const [section, setSection] = useState<"golfer" | "gear">("golfer");
  const [gearSlot, setGearSlot] = useState<GearSlot>("golf_club");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [err, setErr] = useState("");

  const activeClubSkin = skinItem("golf_club", "golf_club_default");

  const slotItems = useMemo(() => {
    const inv = new Set(user?.inventory || []);
    return items.filter((item) => {
      if (item.slot !== gearSlot) return false;
      if (item.crate_only || item.level_exclusive) return inv.has(item.id);
      return true;
    });
  }, [items, gearSlot, user?.inventory]);

  const invSet = useMemo(() => new Set(user?.inventory || []), [user?.inventory]);
  const equippedId =
    user?.equipped?.[gearSlot] ||
    (gearSlot === "golf_club"
      ? "golf_club_default"
      : gearSlot === "golf_ball"
        ? "golf_ball_default"
        : "golf_trail_default");

  const isOwned = (item: ShopItem) => Number(item.price || 0) === 0 || invSet.has(item.id);
  const getPrice = (item: ShopItem) =>
    featured && featured.item.id === item.id ? featured.price : Number(item.price || 0);

  const equipItem = async (item: ShopItem) => {
    if (!user) {
      onLogin?.();
      return;
    }
    setErr("");
    setBusyId(item.id);
    try {
      const u = await api("/shop/equip", { method: "POST", body: { item_id: item.id } });
      setUser(u);
      toast.success(`Equipped ${item.name}`);
    } catch (e: unknown) {
      setErr(e instanceof Error ? e.message : "Could not equip item");
    } finally {
      setBusyId(null);
    }
  };

  const buyAndEquipItem = async (item: ShopItem) => {
    if (!user) {
      onLogin?.();
      return;
    }
    setErr("");
    setBusyId(item.id);
    try {
      await api("/shop/buy", { method: "POST", body: { item_id: item.id } });
      const u = await api("/shop/equip", { method: "POST", body: { item_id: item.id } });
      setUser(u);
      toast.success(`Unlocked & equipped ${item.name}!`);
    } catch (e: unknown) {
      setErr(e instanceof Error ? e.message : "Purchase failed");
    } finally {
      setBusyId(null);
    }
  };

  const updateLook = (patch: Partial<GolferLook>) => {
    onChangeLook({ ...golferLook, ...patch });
  };

  const activeGearTab = GEAR_TABS.find((t) => t.slot === gearSlot)!;

  return (
    <div
      className="border border-[var(--eb-line)] bg-[var(--eb-surface)] p-4 space-y-4"
      data-testid="golf3d-customizer"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--eb-line)] pb-3">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setSection("golfer")}
            className={`px-3 py-1.5 text-xs font-bold border flex items-center gap-1.5 cursor-pointer ${
              section === "golfer"
                ? "border-[var(--eb-lime)] bg-[var(--eb-lime)] text-black"
                : "border-[var(--eb-line)] bg-[var(--eb-surface-2)] text-[var(--eb-white)]"
            }`}
            data-testid="golf3d-tab-golfer"
          >
            <UserIcon size={13} /> 3RD-PERSON GOLFER
          </button>
          <button
            type="button"
            onClick={() => setSection("gear")}
            className={`px-3 py-1.5 text-xs font-bold border flex items-center gap-1.5 cursor-pointer ${
              section === "gear"
                ? "border-[var(--eb-cyan)] bg-[var(--eb-cyan)] text-black"
                : "border-[var(--eb-line)] bg-[var(--eb-surface-2)] text-[var(--eb-white)]"
            }`}
            data-testid="golf3d-tab-gear"
          >
            <Sparkles size={13} /> CLUBS, BALLS &amp; TRAILS (COINS)
          </button>
        </div>

        <div className="flex items-center gap-2 text-xs font-mono">
          {user ? (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 border border-[var(--eb-line)] bg-[var(--eb-surface-2)] text-[var(--eb-yellow)] font-bold">
              <Coins size={12} /> {user.coins.toLocaleString()}c
            </span>
          ) : (
            onLogin && (
              <button
                type="button"
                onClick={onLogin}
                className="eb-btn text-xs cursor-pointer"
                data-testid="golf3d-gear-login"
              >
                SIGN IN FOR COIN GEAR
              </button>
            )
          )}
        </div>
      </div>

      {section === "golfer" ? (
        <div className="grid grid-cols-1 md:grid-cols-[240px_1fr] gap-4 items-start">
          <div className="space-y-2">
            <GolferPreviewCanvas look={golferLook} clubSkin={activeClubSkin} />
            <button
              type="button"
              onClick={() => onChangeLook(DEFAULT_GOLFER_LOOK)}
              className="eb-btn w-full justify-center text-xs cursor-pointer"
            >
              <RotateCcw size={12} /> RESET GOLFER
            </button>
          </div>

          <div className="space-y-3 text-xs">
            <div>
              <div className="font-bold text-[var(--eb-dim)] mb-1.5 flex items-center gap-1.5">
                <Palette size={12} /> SKIN TONE
              </div>
              <div className="flex flex-wrap gap-1.5">
                {GOLFER_SKIN_TONES.map((hex) => (
                  <button
                    key={hex}
                    type="button"
                    onClick={() => updateLook({ skinTone: hex })}
                    className={`w-7 h-7 border-2 cursor-pointer ${
                      golferLook.skinTone === hex ? "border-[var(--eb-lime)] scale-110" : "border-[var(--eb-line)]"
                    }`}
                    style={{ backgroundColor: hex }}
                    aria-label={`Skin tone ${hex}`}
                  />
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <div className="font-bold text-[var(--eb-dim)] mb-1.5">HEADWEAR</div>
                <div className="flex flex-wrap gap-1">
                  {(["cap", "visor", "bucket", "beanie", "hair"] as const).map((hs) => (
                    <button
                      key={hs}
                      type="button"
                      onClick={() => updateLook({ hatStyle: hs })}
                      className={`px-2 py-1 text-[11px] font-mono border cursor-pointer ${
                        golferLook.hatStyle === hs
                          ? "border-[var(--eb-lime)] text-[var(--eb-lime)] font-bold bg-[var(--eb-surface-2)]"
                          : "border-[var(--eb-line)] text-[var(--eb-dim)]"
                      }`}
                    >
                      {hs.toUpperCase()}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <div className="font-bold text-[var(--eb-dim)] mb-1.5">SHIRT STYLE &amp; SHADES</div>
                <div className="flex flex-wrap gap-1">
                  {(["solid", "stripes", "collar"] as const).map((sp) => (
                    <button
                      key={sp}
                      type="button"
                      onClick={() => updateLook({ shirtPattern: sp })}
                      className={`px-2 py-1 text-[11px] font-mono border cursor-pointer ${
                        golferLook.shirtPattern === sp
                          ? "border-[var(--eb-cyan)] text-[var(--eb-cyan)] font-bold bg-[var(--eb-surface-2)]"
                          : "border-[var(--eb-line)] text-[var(--eb-dim)]"
                      }`}
                    >
                      {sp.toUpperCase()}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => updateLook({ sunglasses: !golferLook.sunglasses })}
                    className={`px-2 py-1 text-[11px] font-mono border cursor-pointer ${
                      golferLook.sunglasses
                        ? "border-[var(--eb-yellow)] text-[var(--eb-yellow)] font-bold bg-[var(--eb-surface-2)]"
                        : "border-[var(--eb-line)] text-[var(--eb-dim)]"
                    }`}
                  >
                    SHADES: {golferLook.sunglasses ? "ON" : "OFF"}
                  </button>
                </div>
              </div>
            </div>

            {(
              [
                { key: "hatColor", label: "HAT / HAIR COLOR" },
                { key: "shirtColor", label: "POLO SHIRT COLOR" },
                { key: "pantsColor", label: "TROUSERS COLOR" },
                { key: "accentColor", label: "GLOVE, BELT & ACCENT COLOR" },
              ] as const
            ).map((row) => (
              <div key={row.key}>
                <div className="font-bold text-[var(--eb-dim)] mb-1">{row.label}</div>
                <div className="flex flex-wrap gap-1.5">
                  {GOLFER_COLOR_SWATCHES.map((hex) => (
                    <button
                      key={hex}
                      type="button"
                      onClick={() => updateLook({ [row.key]: hex })}
                      className={`w-6 h-6 border-2 cursor-pointer ${
                        golferLook[row.key] === hex
                          ? "border-[var(--eb-lime)] scale-110"
                          : "border-[var(--eb-line)]"
                      }`}
                      style={{ backgroundColor: hex }}
                      aria-label={`${row.label} ${hex}`}
                    />
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-1.5">
              {GEAR_TABS.map((t) => (
                <button
                  key={t.slot}
                  type="button"
                  onClick={() => setGearSlot(t.slot)}
                  className={`px-3 py-1.5 text-xs font-mono font-bold border cursor-pointer ${
                    gearSlot === t.slot
                      ? "border-[var(--eb-lime)] text-[var(--eb-lime)] bg-[var(--eb-surface-2)]"
                      : "border-[var(--eb-line)] text-[var(--eb-dim)] hover:border-[var(--eb-cyan)]"
                  }`}
                  data-testid={`gear-slot-${t.slot}`}
                >
                  {t.label}
                </button>
              ))}
            </div>
            <span className="text-xs text-[var(--eb-dim)]">{activeGearTab.hint}</span>
          </div>

          {err && (
            <div className="p-2 border border-rose-500 bg-rose-950/50 text-rose-200 text-xs font-mono">
              {err}
            </div>
          )}

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2.5">
            {slotItems.map((item) => {
              const owned = isOwned(item);
              const equipped = equippedId === item.id;
              const price = getPrice(item);
              const canAfford = !!user && user.coins >= price;
              const busy = busyId === item.id;

              return (
                <div
                  key={item.id}
                  className={`p-2.5 border flex flex-col gap-2 bg-[var(--eb-surface-2)] ${
                    equipped ? "border-[var(--eb-lime)]" : "border-[var(--eb-line)]"
                  }`}
                  data-testid={`golf3d-gear-${item.id}`}
                >
                  <SkinPreview item={item} mini />
                  <div className="flex items-start justify-between gap-1">
                    <div className="text-xs font-bold text-[var(--eb-white)] leading-snug">{item.name}</div>
                    {equipped && <Check size={13} className="text-[var(--eb-lime)] shrink-0" />}
                  </div>

                  <div className="mt-auto">
                    {equipped ? (
                      <div className="w-full py-1 text-center text-[10px] font-mono font-bold border border-[var(--eb-lime)] text-[var(--eb-lime)]">
                        EQUIPPED
                      </div>
                    ) : owned ? (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => equipItem(item)}
                        className="w-full py-1 text-[10px] font-mono font-bold border border-[var(--eb-cyan)] text-[var(--eb-cyan)] hover:bg-[var(--eb-cyan)] hover:text-black cursor-pointer"
                      >
                        {busy ? "EQUIPPING..." : "EQUIP"}
                      </button>
                    ) : !user ? (
                      <button
                        type="button"
                        onClick={onLogin}
                        className="w-full py-1 text-[10px] font-mono font-bold border border-[var(--eb-line)] text-[var(--eb-dim)] flex items-center justify-center gap-1 cursor-pointer"
                      >
                        <Lock size={10} /> {price}c
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={busy || !canAfford}
                        onClick={() => buyAndEquipItem(item)}
                        className={`w-full py-1 text-[10px] font-mono font-bold border flex items-center justify-center gap-1 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
                          canAfford
                            ? "border-[var(--eb-yellow)] text-[var(--eb-yellow)] hover:bg-[var(--eb-yellow)] hover:text-black"
                            : "border-[var(--eb-line)] text-[var(--eb-faint)]"
                        }`}
                      >
                        <Coins size={10} /> {busy ? "BUYING..." : `UNLOCK ${price}c`}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
