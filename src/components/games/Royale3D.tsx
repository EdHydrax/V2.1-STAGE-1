import React, { useMemo, useState } from "react";
import { Crosshair, MapPin, Play, Shield, Sparkles, Users } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { api } from "@/lib/api";
import {
  MAPS,
  MAP_LIST,
  MapId,
  RARITIES,
  RARITY_ORDER,
  RarityId,
  RoyaleMode,
  WEAPON_LIST,
  computeWeaponStats,
  pickRandomMap,
} from "@/lib/royaleData";
import {
  loadSavedPaintballSkin,
  resolvePaintballSkin,
  savePaintballSkinSelection,
} from "@/lib/royaleSkins";
import PaintballSkinPicker from "./PaintballSkinPicker";
import PaintballWrapPicker from "./PaintballWrapPicker";
import Royale3DArena from "./Royale3DArena";

export default function Royale3D({ onLogin }: { onLogin?: () => void }) {
  const { user, setUser, skinItem } = useAuth();
  const activeWrap = skinItem("weapon_wrap", "wrap_default");

  const [skinSelection, setSkinSelection] = useState(() => loadSavedPaintballSkin());
  const activeSkin = useMemo(
    () => resolvePaintballSkin(skinSelection.selectedId, skinSelection.customSkin),
    [skinSelection],
  );

  const [mode, setMode] = useState<RoyaleMode>("solo");
  const [mapChoice, setMapChoice] = useState<"random" | MapId>("random");
  const [playerCountOverride, setPlayerCountOverride] = useState<number | null>(null);
  const [previewRarity, setPreviewRarity] = useState<RarityId>("specialised");
  const [showArmory, setShowArmory] = useState(false);

  const [phase, setPhase] = useState<"lobby" | "playing">("lobby");
  const [activeMatch, setActiveMatch] = useState<{
    key: number;
    mapId: MapId;
    seed: number;
    mode: RoyaleMode;
    botCount: number;
  } | null>(null);

  const selectedMapPreview = useMemo(() => {
    if (mapChoice === "random") return null;
    return MAPS[mapChoice];
  }, [mapChoice]);

  const startDrop = () => {
    const resolvedMap = mapChoice === "random" ? pickRandomMap() : mapChoice;
    const mapDef = MAPS[resolvedMap];
    let totalPlayers = playerCountOverride ?? mapDef.defaultPlayers;
    totalPlayers = Math.max(mapDef.minPlayers, Math.min(mapDef.maxPlayers, totalPlayers));
    if (mode === "duo" && totalPlayers % 2 !== 0) {
      totalPlayers = Math.min(mapDef.maxPlayers, totalPlayers + 1);
    }
    const botCount = Math.max(1, totalPlayers - 1);
    const seed = Math.floor(Math.random() * 999999) + 1;

    setActiveMatch((prev) => ({
      key: (prev?.key || 0) + 1,
      mapId: resolvedMap,
      seed,
      mode,
      botCount,
    }));
    setPhase("playing");
  };

  if (phase === "playing" && activeMatch) {
    return (
      <Royale3DArena
        key={activeMatch.key}
        mapId={activeMatch.mapId}
        mapSeed={activeMatch.seed}
        mode={activeMatch.mode}
        botCount={activeMatch.botCount}
        wrapItem={activeWrap}
        playerSkin={activeSkin}
        playerName={user?.username || "YOU"}
        onExit={() => setPhase("lobby")}
        onQuickRedrop={startDrop}
        onMatchEnd={(res) => {
          if (!user) return;
          const matchScore = Math.max(25, res.kills * 100 + (res.won ? 500 : 50));
          api("/games/play-xp", {
            method: "POST",
            body: { game: "royale3d", score: matchScore, won: Boolean(res.won) },
          })
            .then((d) => {
              if (d?.user) setUser(d.user);
            })
            .catch(() => {});
        }}
      />
    );
  }

  return (
    <div className="space-y-4" data-testid="royale3d-game">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--eb-line)] pb-3">
        <div>
          <h3 className="text-lg font-bold flex items-center gap-2 text-[var(--eb-lime)]">
            <Crosshair size={18} /> PAINTBALL BATTLEFIELD — FIRST PERSON 3D
          </h3>
          <p className="text-xs text-[var(--eb-muted)]">
            100 HP + 100 Shield, +50 Siphon on elims, heals &amp; chests, shrinking storm, 20 paintball markers across 5 rarities, 14 custom skins.
          </p>
        </div>

        <div className="flex items-center gap-2 text-xs">
          <div className="px-2.5 py-1.5 border border-[var(--eb-line)] bg-[var(--eb-bg-soft)] flex items-center gap-2">
            <Sparkles size={13} className="text-[var(--eb-cyan)]" />
            <span>
              PAINTBALL WRAP: <strong>{activeWrap?.name || "Factory Polymer Wrap"}</strong>
            </span>
          </div>
          <button
            type="button"
            className="eb-btn text-xs cursor-pointer"
            onClick={() => setShowArmory((s) => !s)}
          >
            {showArmory ? "HIDE ARMORY" : "MARKERS & RARITIES"}
          </button>
        </div>
      </div>

      {phase === "lobby" && (
        <div className="space-y-4">
          <PaintballSkinPicker
            selectedId={skinSelection.selectedId}
            customSkin={skinSelection.customSkin}
            onChange={(selectedId, customSkin) => {
              setSkinSelection({ selectedId, customSkin });
              savePaintballSkinSelection(selectedId, customSkin);
            }}
          />

          <PaintballWrapPicker onLogin={onLogin} />

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            {/* Left 2 columns: Mode + Map Picker */}
            <div className="lg:col-span-2 space-y-4">
              {/* Mode Toggle */}
              <div className="p-3 border border-[var(--eb-line)] bg-[var(--eb-bg-soft)] space-y-2">
                <div className="text-xs font-bold text-[var(--eb-cyan)] flex items-center gap-1.5">
                  <Users size={14} /> 1. SELECT SQUAD MODE
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {(
                    [
                      { id: "solo", label: "SOLOS", desc: "Free-for-all survival against CPU fighters" },
                      { id: "duo", label: "DUOS (YOU + AI PARTNER)", desc: "2-player squads; spectate mate if knocked" },
                    ] as const
                  ).map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setMode(m.id)}
                      className={`p-2.5 text-left border transition-colors cursor-pointer ${
                        mode === m.id
                          ? "border-[var(--eb-lime)] bg-[var(--eb-lime)]/10"
                          : "border-[var(--eb-line)] hover:border-[var(--eb-cyan)]"
                      }`}
                      data-testid={`royale-mode-${m.id}`}
                    >
                      <div className="font-bold text-sm">{m.label}</div>
                      <div className="text-[11px] text-[var(--eb-muted)]">{m.desc}</div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Map Picker */}
              <div className="p-3 border border-[var(--eb-line)] bg-[var(--eb-bg-soft)] space-y-2">
                <div className="text-xs font-bold text-[var(--eb-cyan)] flex items-center gap-1.5">
                  <MapPin size={14} /> 2. SELECT ARENA MAP
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setMapChoice("random");
                      setPlayerCountOverride(null);
                    }}
                    className={`p-2.5 text-left border transition-colors cursor-pointer ${
                      mapChoice === "random"
                        ? "border-[var(--eb-lime)] bg-[var(--eb-lime)]/10"
                        : "border-[var(--eb-line)] hover:border-[var(--eb-cyan)]"
                    }`}
                    data-testid="royale-map-random"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-sm">RANDOM MAP</span>
                      <span className="eb-tag text-[10px]">AUTO</span>
                    </div>
                    <div className="text-[11px] text-[var(--eb-muted)]">
                      Randomly drops into BLOC, Hyper Bloc, Pacific Island, Raptor Isle, Sunset Isle, or Snowy Village
                    </div>
                  </button>

                  {MAP_LIST.map((mp) => (
                    <button
                      key={mp.id}
                      type="button"
                      onClick={() => {
                        setMapChoice(mp.id);
                        setPlayerCountOverride(mp.defaultPlayers);
                      }}
                      className={`p-2.5 text-left border transition-colors cursor-pointer ${
                        mapChoice === mp.id
                          ? "border-[var(--eb-lime)] bg-[var(--eb-lime)]/10"
                          : "border-[var(--eb-line)] hover:border-[var(--eb-cyan)]"
                      }`}
                      data-testid={`royale-map-${mp.id}`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-sm" style={{ color: mp.accentColor }}>
                          {mp.name.toUpperCase()}
                        </span>
                        <span className="eb-tag text-[10px]">{mp.recommendedPlayers}</span>
                      </div>
                      <div className="text-[11px] text-[var(--eb-muted)]">{mp.subtitle}</div>
                    </button>
                  ))}
                </div>

                {selectedMapPreview && (
                  <div className="pt-2 flex flex-wrap items-center justify-between gap-2 text-xs border-t border-[var(--eb-line)]/50">
                    <span>
                      LOBBY SIZE ({selectedMapPreview.minPlayers}–{selectedMapPreview.maxPlayers} players):
                    </span>
                    <div className="flex flex-wrap items-center gap-1.5">
                      {selectedMapPreview.maxPlayers - selectedMapPreview.minPlayers <= 7 ? (
                        Array.from(
                          { length: selectedMapPreview.maxPlayers - selectedMapPreview.minPlayers + 1 },
                          (_, i) => selectedMapPreview.minPlayers + i,
                        ).map((n) => (
                          <button
                            key={n}
                            type="button"
                            onClick={() => setPlayerCountOverride(n)}
                            className={`px-2 py-0.5 border font-mono cursor-pointer ${
                              (playerCountOverride ?? selectedMapPreview.defaultPlayers) === n
                                ? "border-[var(--eb-lime)] text-[var(--eb-lime)] font-bold"
                                : "border-[var(--eb-line)] text-[var(--eb-muted)]"
                            }`}
                          >
                            {n}p
                          </button>
                        ))
                      ) : (
                        <>
                          {[4, 6, 8, 10, 12, 14, 16]
                            .filter(
                              (n) => n >= selectedMapPreview.minPlayers && n <= selectedMapPreview.maxPlayers,
                            )
                            .map((n) => (
                              <button
                                key={n}
                                type="button"
                                onClick={() => setPlayerCountOverride(n)}
                                className={`px-2 py-0.5 border font-mono cursor-pointer ${
                                  (playerCountOverride ?? selectedMapPreview.defaultPlayers) === n
                                    ? "border-[var(--eb-lime)] text-[var(--eb-lime)] font-bold"
                                    : "border-[var(--eb-line)] text-[var(--eb-muted)]"
                                }`}
                              >
                                {n}p
                              </button>
                            ))}
                        </>
                      )}
                    </div>
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={startDrop}
                className="eb-btn eb-btn-primary w-full py-3 text-base font-extrabold flex items-center justify-center gap-2 cursor-pointer"
                data-testid="royale-drop-btn"
              >
                <Play size={18} /> ENTER PAINTBALL BATTLEFIELD ({mode.toUpperCase()})
              </button>
            </div>

            {/* Right column: Rarities & Paintball Wrap Summary */}
            <div className="space-y-3">
              <div className="p-3 border border-[var(--eb-line)] bg-[var(--eb-bg-soft)] space-y-2">
                <div className="text-xs font-bold text-[var(--eb-cyan)] flex items-center gap-1.5">
                  <Shield size={14} /> 5 MARKER RARITIES
                </div>
                <div className="space-y-1.5 text-xs">
                  {RARITY_ORDER.map((rid) => {
                    const r = RARITIES[rid];
                    return (
                      <div
                        key={rid}
                        className="p-2 border flex items-center justify-between"
                        style={{ borderColor: r.color }}
                      >
                        <span className="font-bold" style={{ color: r.color }}>
                          {r.label.toUpperCase()}
                        </span>
                        <span className="font-mono text-[11px] text-[var(--eb-muted)]">
                          {Math.round(r.damageMult * 100)}% DMG · {Math.round(r.rangeMult * 100)}% RNG ·{" "}
                          {Math.round(r.magMult * 100)}% MAG
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="p-3 border border-[var(--eb-line)] bg-[var(--eb-surface)] text-xs space-y-1.5">
                <div className="font-bold text-[var(--eb-lime)]">EQUIPPED MARKER WRAP</div>
                <p className="text-[var(--eb-dim)]">
                  Active wrap: <strong className="text-[var(--eb-white)]">{activeWrap?.name || "Factory Polymer Wrap"}</strong>.
                  Unlock &amp; equip coin wraps above — your active wrap applies to every marker in both offline &amp; online matches.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {showArmory && (
        <div className="p-3 border border-[var(--eb-line)] bg-[var(--eb-bg-soft)] space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-bold text-[var(--eb-cyan)]">
              FULL 20-PAINTBALL MARKER ARMORY — PREVIEW BY RARITY:
            </span>
            <div className="flex items-center gap-1.5">
              {RARITY_ORDER.map((rid) => (
                <button
                  key={rid}
                  type="button"
                  onClick={() => setPreviewRarity(rid)}
                  className="px-2 py-0.5 text-xs font-mono border cursor-pointer"
                  style={{
                    borderColor: previewRarity === rid ? RARITIES[rid].color : "var(--eb-line)",
                    color: RARITIES[rid].color,
                    fontWeight: previewRarity === rid ? 700 : 400,
                  }}
                >
                  {RARITIES[rid].label.toUpperCase()}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 text-xs">
            {WEAPON_LIST.map((w) => {
              const s = computeWeaponStats(w.id, previewRarity);
              const r = RARITIES[previewRarity];
              return (
                <div
                  key={w.id}
                  className="p-2 border bg-[var(--eb-bg)]"
                  style={{ borderColor: r.color }}
                >
                  <div className="flex items-center justify-between font-bold">
                    <span style={{ color: r.color }}>{w.name}</span>
                    <span className="text-[10px] text-[var(--eb-muted)]">{w.categoryLabel.toUpperCase()}</span>
                  </div>
                  <div className="text-[11px] text-[var(--eb-muted)] my-0.5">{w.desc}</div>
                  <div className="font-mono text-[10px] text-slate-300 flex items-center justify-between pt-1">
                    <span>DMG: {s.totalBodyDamage} (HS {s.headDamagePerPellet * w.pellets})</span>
                    <span>MAG: {s.magSize}</span>
                    <span>RNG: {s.range}m</span>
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
