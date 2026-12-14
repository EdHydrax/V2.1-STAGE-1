import React, { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { Check, Coins, Lock, Palette, Sliders, Sparkles } from "lucide-react";
import {
  STUMBL_SKIN_PRESETS,
  StumblAccessory,
  StumblFace,
  StumblHat,
  StumblPattern,
  StumblSkinDef,
  isStumblSkinOwned,
  resolveStumblSkin,
} from "@/lib/stumblData";
import { buildStumblBean, detectSoftwareGl, setupStudioEnv } from "@/lib/stumbl3d";
import { useAuth } from "@/context/AuthContext";
import { api } from "@/lib/api";
import { toast } from "@/components/ui/sonner";

interface StumblSkinPickerProps {
  selectedId: string;
  customSkin: StumblSkinDef;
  onChange: (selectedId: string, customSkin: StumblSkinDef) => void;
  onLogin?: () => void;
}

const PATTERNS: Array<{ id: StumblPattern; label: string }> = [
  { id: "solid", label: "SOLID" },
  { id: "stripes", label: "STRIPES" },
  { id: "polka", label: "POLKA" },
  { id: "gradient", label: "GRADIENT" },
  { id: "galaxy", label: "GALAXY" },
  { id: "neon_trim", label: "NEON TRIM" },
];

const HATS: Array<{ id: StumblHat; label: string }> = [
  { id: "none", label: "NONE" },
  { id: "crown", label: "CROWN" },
  { id: "tophat", label: "TOP HAT" },
  { id: "propeller", label: "PROPELLER" },
  { id: "halo", label: "HALO" },
  { id: "horns", label: "HORNS" },
  { id: "headphones", label: "HEADPHONES" },
  { id: "santa", label: "SANTA" },
];

const ACCESSORIES: Array<{ id: StumblAccessory; label: string }> = [
  { id: "none", label: "NONE" },
  { id: "cape", label: "CAPE" },
  { id: "jetpack", label: "JETPACK" },
  { id: "wings", label: "WINGS" },
];

const FACES: Array<{ id: StumblFace; label: string }> = [
  { id: "happy", label: "HAPPY" },
  { id: "shades", label: "SHADES" },
  { id: "hyped", label: "HYPED" },
  { id: "robot", label: "CYBER" },
  { id: "cheeky", label: "CHEEKY" },
];

function BeanPreview3D({ skin }: { skin: StumblSkinDef }) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const skinRef = useRef(skin);
  skinRef.current = skin;
  const rebuildRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    const el = mountRef.current;
    if (!el) return;
    const isSw = detectSoftwareGl();
    const renderer = new THREE.WebGLRenderer({ antialias: !isSw, alpha: true });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.setPixelRatio(isSw ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(150, 150);
    el.innerHTML = "";
    el.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const envTex = setupStudioEnv(renderer, scene);
    const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 30);
    camera.position.set(0, 1.35, 3.6);
    camera.lookAt(0, 0.98, 0);

    const hemi = new THREE.HemisphereLight(0xe0f2fe, 0x1e1b4b, 1.1);
    const key = new THREE.DirectionalLight(0xfff1d6, 1.6);
    key.position.set(3, 5, 4);
    scene.add(hemi, key);

    let bean = buildStumblBean(skinRef.current);
    scene.add(bean.group);

    rebuildRef.current = () => {
      scene.remove(bean.group);
      bean.dispose();
      bean = buildStumblBean(skinRef.current);
      scene.add(bean.group);
    };

    let alive = true;
    let frameId = 0;
    const clock = new THREE.Clock();

    const afterDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync?.(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (!alive) return;
        const st = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (st === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 8);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 8);
    };

    const tick = () => {
      if (!alive) return;
      const dt = Math.min(0.1, clock.getDelta());
      const t = clock.elapsedTime;
      bean.group.rotation.y += dt * 1.15;
      bean.bodyPivot.position.y = Math.sin(t * 3.0) * 0.04;
      bean.leftArm.rotation.x = Math.sin(t * 4) * 0.25;
      bean.rightArm.rotation.x = -Math.sin(t * 4) * 0.25;
      if (bean.propeller) bean.propeller.rotation.y += dt * 12;
      renderer.render(scene, camera);
      if (isSw) afterDraw(tick);
      else frameId = requestAnimationFrame(tick);
    };
    tick();

    return () => {
      alive = false;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      bean.dispose();
      envTex.dispose();
      renderer.dispose();
      el.innerHTML = "";
    };
  }, []);

  useEffect(() => {
    rebuildRef.current?.();
  }, [
    skin.bodyColor,
    skin.bellyColor,
    skin.visorColor,
    skin.pattern,
    skin.hat,
    skin.accessory,
    skin.face,
  ]);

  return (
    <div
      ref={mountRef}
      className="w-[150px] h-[150px] border border-[var(--eb-line)] bg-[radial-gradient(circle_at_center,#1e1b4b,#090d16)] flex items-center justify-center shrink-0"
      data-testid="stumbl-bean-preview-3d"
    />
  );
}

export default function StumblSkinPicker({
  selectedId,
  customSkin,
  onChange,
  onLogin,
}: StumblSkinPickerProps) {
  const { user, setUser, items } = useAuth();
  const [expanded, setExpanded] = useState(true);
  const [buyingId, setBuyingId] = useState<string | null>(null);

  const shopMap = useMemo(() => {
    const map = new Map<string, { price: number; original_price?: number; pct?: number }>();
    for (const it of items) {
      if (it.slot === "stumbl_skin" && typeof it.price === "number") {
        map.set(it.id, {
          price: it.price,
          original_price: it.original_price ?? undefined,
          pct: it.admin_sale?.pct,
        });
      }
    }
    return map;
  }, [items]);

  const getPriceInfo = (skin: StumblSkinDef) => {
    const shopEntry = shopMap.get(skin.id);
    if (shopEntry) return shopEntry;
    return { price: skin.price };
  };

  const activeSkin = resolveStumblSkin(selectedId, customSkin);
  const activeOwned = isStumblSkinOwned(user?.inventory, selectedId);
  const activePrice = getPriceInfo(activeSkin);
  const customOwned = isStumblSkinOwned(user?.inventory, "bean_custom");
  const customPrice = getPriceInfo(
    STUMBL_SKIN_PRESETS.find((s) => s.isCustom) || STUMBL_SKIN_PRESETS[STUMBL_SKIN_PRESETS.length - 1]
  );

  const handleBuySkin = async (skinId: string, skinName: string) => {
    if (!user) {
      onLogin?.();
      return;
    }
    if (buyingId) return;
    setBuyingId(skinId);
    try {
      const updatedUser = await api("/shop/buy", {
        method: "POST",
        body: { item_id: skinId },
      });
      setUser(updatedUser);
      onChange(skinId, customSkin);
      toast.success(`Unlocked & equipped ${skinName}!`);
    } catch (err: any) {
      toast.error(err?.message || "Could not unlock skin.");
    }
    setBuyingId(null);
  };

  const updateCustom = (patch: Partial<StumblSkinDef>) => {
    onChange("bean_custom", {
      ...customSkin,
      ...patch,
      id: "bean_custom",
      isCustom: true,
    });
  };

  return (
    <div
      className="p-3 border border-[var(--eb-line)] bg-[var(--eb-bg-soft)] space-y-3"
      data-testid="stumbl-skin-picker"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="text-xs font-bold text-[var(--eb-cyan)] flex items-center gap-1.5">
          <Palette size={14} /> STUMBL BEAN WARDROBE &amp; PAID SKINS
        </div>
        <div className="flex items-center gap-2">
          {user && (
            <span className="text-[11px] font-mono text-[#facc15] flex items-center gap-1">
              <Coins size={12} /> {user.coins}
            </span>
          )}
          <button
            type="button"
            onClick={() => setExpanded((e) => !e)}
            className="eb-btn text-[11px] py-1 px-2 flex items-center gap-1 cursor-pointer"
            data-testid="stumbl-toggle-studio"
          >
            <Sliders size={12} /> {expanded ? "HIDE STUDIO" : "CUSTOMIZE SKIN"}
          </button>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row gap-3 items-start">
        <div className="flex flex-col items-center gap-1.5 shrink-0">
          <BeanPreview3D skin={activeSkin} />
          <div className="text-[11px] font-mono font-bold text-white text-center">
            {activeSkin.name}
          </div>
          <div className="text-[10px] font-mono text-[var(--eb-lime)] uppercase">
            {activeSkin.hat !== "none" ? `${activeSkin.hat} · ` : ""}
            {activeSkin.pattern.replace("_", " ")}
          </div>
          {!activeOwned ? (
            activeSkin.isChallenge ? (
              <span className="text-[10px] font-mono text-[#38bdf8] font-bold text-center">
                <Lock size={11} className="inline mr-1" /> CHALLENGE UNLOCK
              </span>
            ) : (
              <button
                type="button"
                disabled={buyingId === activeSkin.id}
                onClick={() => handleBuySkin(activeSkin.id, activeSkin.name)}
                className="eb-btn eb-btn-sm w-full justify-center text-[10px]"
                data-testid="stumbl-buy-selected-btn"
              >
                {user ? (
                  <>
                    <Coins size={11} />{" "}
                    {buyingId === activeSkin.id ? "BUYING..." : `UNLOCK ${activePrice.price}`}
                  </>
                ) : (
                  <>
                    <Lock size={11} /> SIGN IN TO BUY
                  </>
                )}
              </button>
            )
          ) : (
            <span className="text-[10px] font-mono text-[#4ade80] font-bold flex items-center gap-1">
              <Check size={11} /> EQUIPPED
            </span>
          )}
        </div>

        <div className="flex-1 w-full space-y-2.5">
          {/* Presets */}
          <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-1.5">
            {STUMBL_SKIN_PRESETS.map((sk) => {
              const resolved = sk.id === "bean_custom" ? customSkin : sk;
              const isSelected = selectedId === sk.id;
              const owned = isStumblSkinOwned(user?.inventory, sk.id);
              const priceInfo = getPriceInfo(sk);
              return (
                <button
                  key={sk.id}
                  type="button"
                  onClick={() => {
                    onChange(sk.id, customSkin);
                    if (sk.isCustom) setExpanded(true);
                  }}
                  className={`p-1.5 border text-left transition-colors cursor-pointer ${
                    isSelected
                      ? owned
                        ? "border-[var(--eb-lime)] bg-[var(--eb-lime)]/15"
                        : "border-[#facc15] bg-[#facc15]/10"
                      : "border-[var(--eb-line)] bg-[var(--eb-bg)] hover:border-[var(--eb-cyan)]"
                  }`}
                  data-testid={`stumbl-preset-${sk.id}`}
                >
                  <div className="flex items-center justify-between gap-1 mb-1">
                    <span
                      className="w-5 h-5 rounded-full border border-white/30 inline-block shrink-0"
                      style={{
                        background: `linear-gradient(135deg, ${resolved.bodyColor}, ${resolved.bellyColor})`,
                      }}
                    />
                    {owned ? (
                      isSelected ? (
                        <Check size={12} className="text-[var(--eb-lime)]" />
                      ) : (
                        <span className="text-[8px] font-mono text-[#4ade80]">
                          {sk.isChallenge ? "CHALLENGE" : sk.price === 0 ? "FREE" : "OWNED"}
                        </span>
                      )
                    ) : sk.isChallenge ? (
                      <span className="text-[8px] font-mono text-[#38bdf8] flex items-center gap-0.5 font-bold">
                        <Lock size={9} /> CHAL
                      </span>
                    ) : (
                      <span className="text-[9px] font-mono text-[#facc15] flex items-center gap-0.5 font-bold">
                        <Lock size={9} /> {priceInfo.price}
                      </span>
                    )}
                  </div>
                  <div className="text-[10px] font-bold truncate text-white">{resolved.name}</div>
                  <div className="text-[9px] font-mono text-[var(--eb-muted)] truncate">
                    {sk.isCustom ? "STUDIO PASS" : resolved.hat !== "none" ? resolved.hat : resolved.pattern}
                  </div>
                </button>
              );
            })}
          </div>

          {!activeOwned && (
            <div className="p-2 border border-[#facc15]/70 bg-[#facc15]/10 flex flex-wrap items-center justify-between gap-2 text-xs font-mono">
              {activeSkin.isChallenge ? (
                <span className="text-[#bae6fd]">
                  <Lock size={12} className="inline mr-1" />
                  Previewing <b>{activeSkin.name}</b> — complete Stumbl Rush missions in the{" "}
                  <b>Challenges</b> tab to unlock this skin!
                </span>
              ) : (
                <>
                  <span className="text-[#fef08a]">
                    <Lock size={12} className="inline mr-1" />
                    Previewing <b>{activeSkin.name}</b> — unlock it for{" "}
                    <b>{activePrice.price} coins</b> to race with it (Bubblegum Bean is used while locked).
                  </span>
                  <button
                    type="button"
                    disabled={buyingId === activeSkin.id}
                    onClick={() => handleBuySkin(activeSkin.id, activeSkin.name)}
                    className="eb-btn eb-btn-sm"
                  >
                    <Coins size={12} />{" "}
                    {user ? `BUY & EQUIP (${activePrice.price})` : "SIGN IN TO BUY"}
                  </button>
                </>
              )}
            </div>
          )}

          {/* Custom Studio */}
          {expanded && (
            <div className="p-2.5 border border-[var(--eb-cyan)]/50 bg-[var(--eb-bg)] space-y-2.5 text-xs font-mono">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-bold text-[var(--eb-cyan)] flex items-center gap-1">
                  <Sparkles size={12} /> CUSTOM BEAN STUDIO{" "}
                  {!customOwned && (
                    <span className="text-[#facc15] text-[10px]">
                      (PASS: {customPrice.price} COINS)
                    </span>
                  )}
                </span>
                <div className="flex items-center gap-1.5">
                  {!customOwned && (
                    <button
                      type="button"
                      disabled={buyingId === "bean_custom"}
                      onClick={() => handleBuySkin("bean_custom", "Custom Bean Studio Pass")}
                      className="px-2 py-0.5 border border-[#facc15] bg-[#facc15]/15 text-[#facc15] text-[10px] font-bold cursor-pointer"
                      data-testid="stumbl-buy-custom-studio"
                    >
                      {user ? `UNLOCK STUDIO (${customPrice.price})` : "SIGN IN TO UNLOCK"}
                    </button>
                  )}
                  {selectedId !== "bean_custom" && (
                    <button
                      type="button"
                      onClick={() =>
                        onChange("bean_custom", {
                          ...activeSkin,
                          id: "bean_custom",
                          name: "Custom Bean",
                          price: customPrice.price,
                          isCustom: true,
                        })
                      }
                      className="px-2 py-0.5 border border-[var(--eb-lime)] text-[var(--eb-lime)] text-[10px] font-bold cursor-pointer"
                    >
                      CLONE PRESET TO CUSTOM
                    </button>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <label className="flex items-center justify-between gap-2 p-1.5 border border-[var(--eb-line)] bg-[var(--eb-bg-soft)]">
                  <span className="text-[10px] text-slate-300">BODY COLOR</span>
                  <input
                    type="color"
                    value={customSkin.bodyColor}
                    onChange={(e) => updateCustom({ bodyColor: e.target.value })}
                    className="w-7 h-5 bg-transparent border-0 cursor-pointer"
                    data-testid="stumbl-custom-body"
                  />
                </label>
                <label className="flex items-center justify-between gap-2 p-1.5 border border-[var(--eb-line)] bg-[var(--eb-bg-soft)]">
                  <span className="text-[10px] text-slate-300">BELLY / TRIM</span>
                  <input
                    type="color"
                    value={customSkin.bellyColor}
                    onChange={(e) => updateCustom({ bellyColor: e.target.value })}
                    className="w-7 h-5 bg-transparent border-0 cursor-pointer"
                    data-testid="stumbl-custom-belly"
                  />
                </label>
                <label className="flex items-center justify-between gap-2 p-1.5 border border-[var(--eb-line)] bg-[var(--eb-bg-soft)]">
                  <span className="text-[10px] text-slate-300">FACEPLATE</span>
                  <input
                    type="color"
                    value={customSkin.visorColor}
                    onChange={(e) => updateCustom({ visorColor: e.target.value })}
                    className="w-7 h-5 bg-transparent border-0 cursor-pointer"
                    data-testid="stumbl-custom-visor"
                  />
                </label>
              </div>

              <div className="grid sm:grid-cols-2 gap-2">
                <div>
                  <div className="text-[9px] text-[var(--eb-muted)] mb-1">PATTERN</div>
                  <div className="flex flex-wrap gap-1">
                    {PATTERNS.map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => updateCustom({ pattern: p.id })}
                        className={`px-1.5 py-0.5 text-[9px] border cursor-pointer ${
                          customSkin.pattern === p.id
                            ? "border-[var(--eb-lime)] text-[var(--eb-lime)] font-bold"
                            : "border-[var(--eb-line)] text-slate-400"
                        }`}
                      >
                        {p.label}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <div className="text-[9px] text-[var(--eb-muted)] mb-1">HAT / CROWN</div>
                  <div className="flex flex-wrap gap-1">
                    {HATS.map((h) => (
                      <button
                        key={h.id}
                        type="button"
                        onClick={() => updateCustom({ hat: h.id })}
                        className={`px-1.5 py-0.5 text-[9px] border cursor-pointer ${
                          customSkin.hat === h.id
                            ? "border-[var(--eb-lime)] text-[var(--eb-lime)] font-bold"
                            : "border-[var(--eb-line)] text-slate-400"
                        }`}
                      >
                        {h.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-2">
                <div>
                  <div className="text-[9px] text-[var(--eb-muted)] mb-1">BACK ACCESSORY</div>
                  <div className="flex flex-wrap gap-1">
                    {ACCESSORIES.map((a) => (
                      <button
                        key={a.id}
                        type="button"
                        onClick={() => updateCustom({ accessory: a.id })}
                        className={`px-1.5 py-0.5 text-[9px] border cursor-pointer ${
                          customSkin.accessory === a.id
                            ? "border-[var(--eb-lime)] text-[var(--eb-lime)] font-bold"
                            : "border-[var(--eb-line)] text-slate-400"
                        }`}
                      >
                        {a.label}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <div className="text-[9px] text-[var(--eb-muted)] mb-1">FACE EXPRESSION</div>
                  <div className="flex flex-wrap gap-1">
                    {FACES.map((f) => (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => updateCustom({ face: f.id })}
                        className={`px-1.5 py-0.5 text-[9px] border cursor-pointer ${
                          customSkin.face === f.id
                            ? "border-[var(--eb-lime)] text-[var(--eb-lime)] font-bold"
                            : "border-[var(--eb-line)] text-slate-400"
                        }`}
                      >
                        {f.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
