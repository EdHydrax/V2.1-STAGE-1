import React, { useState } from "react";
import { Palette, Sliders, Check } from "lucide-react";
import {
  PAINTBALL_SKINS,
  PaintballSkinDef,
  PaintballSkinPattern,
  resolvePaintballSkin,
} from "@/lib/royaleSkins";

interface PaintballSkinPickerProps {
  selectedId: string;
  customSkin: PaintballSkinDef;
  onChange: (selectedId: string, customSkin: PaintballSkinDef) => void;
}

const PATTERNS: Array<{ id: PaintballSkinPattern; label: string }> = [
  { id: "solid", label: "SOLID" },
  { id: "stripes", label: "STRIPES" },
  { id: "camo", label: "CAMO" },
  { id: "chrome", label: "CHROME" },
  { id: "neon", label: "NEON" },
];

export default function PaintballSkinPicker({
  selectedId,
  customSkin,
  onChange,
}: PaintballSkinPickerProps) {
  const [expanded, setExpanded] = useState(false);
  const activeSkin = resolvePaintballSkin(selectedId, customSkin);

  const selectPreset = (skin: PaintballSkinDef) => {
    onChange(skin.id, customSkin);
  };

  const updateCustom = (patch: Partial<PaintballSkinDef>) => {
    const nextCustom: PaintballSkinDef = {
      ...customSkin,
      ...patch,
      id: "skin_custom_studio",
      isCustom: true,
    };
    onChange("skin_custom_studio", nextCustom);
  };

  return (
    <div className="p-3 border border-[var(--eb-line)] bg-[var(--eb-bg-soft)] space-y-2.5" data-testid="paintball-skin-picker">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="text-xs font-bold text-[var(--eb-cyan)] flex items-center gap-1.5">
          <Palette size={14} /> 14 CUSTOM PAINTBALL SKINS
        </div>
        <div className="flex items-center gap-2 text-xs font-mono">
          <span className="inline-flex items-center gap-1.5 px-2 py-0.5 border border-[var(--eb-line)] bg-[var(--eb-bg)]">
            <span className="w-2.5 h-2.5 inline-block border border-white/40" style={{ backgroundColor: activeSkin.suitColor }} />
            <span className="w-2.5 h-2.5 inline-block border border-white/40" style={{ backgroundColor: activeSkin.armorColor }} />
            <span className="w-2.5 h-2.5 inline-block border border-white/40" style={{ backgroundColor: activeSkin.visorColor }} />
            <strong className="text-slate-100">{activeSkin.name}</strong>
          </span>
          <button
            type="button"
            onClick={() => setExpanded((e) => !e)}
            className="eb-btn text-[11px] py-1 px-2 flex items-center gap-1 cursor-pointer"
            data-testid="toggle-custom-skins-btn"
          >
            <Sliders size={12} /> {expanded ? "COMPACT" : "ALL 14 + STUDIO"}
          </button>
        </div>
      </div>

      {/* 14-Skin Swatch Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-7 gap-1.5">
        {PAINTBALL_SKINS.map((sk) => {
          const resolved = sk.id === "skin_custom_studio" ? customSkin : sk;
          const isSelected = selectedId === sk.id;
          return (
            <button
              key={sk.id}
              type="button"
              onClick={() => {
                selectPreset(sk);
                if (sk.isCustom) setExpanded(true);
              }}
              className={`p-1.5 border text-left transition-colors cursor-pointer relative ${
                isSelected
                  ? "border-[var(--eb-lime)] bg-[var(--eb-lime)]/12"
                  : "border-[var(--eb-line)] bg-[var(--eb-bg)] hover:border-[var(--eb-cyan)]"
              }`}
              data-testid={`pb-skin-${sk.id}`}
            >
              {/* Mini Paintball Mask + Suit Emblem */}
              <div className="flex items-center justify-between gap-1 mb-1">
                <div
                  className="w-6 h-6 border border-white/25 flex flex-col items-center justify-center shrink-0"
                  style={{
                    background:
                      resolved.pattern === "stripes"
                        ? `repeating-linear-gradient(45deg, ${resolved.suitColor}, ${resolved.suitColor} 4px, ${resolved.armorColor} 4px, ${resolved.armorColor} 8px)`
                        : resolved.pattern === "chrome"
                          ? `linear-gradient(135deg, ${resolved.armorColor}, ${resolved.suitColor}, #ffffff)`
                          : resolved.suitColor,
                  }}
                >
                  <div className="w-4 h-1.5 border border-black/40" style={{ backgroundColor: resolved.visorColor }} />
                </div>
                {isSelected && <Check size={12} className="text-[var(--eb-lime)] shrink-0" />}
              </div>
              <div className="text-[10px] font-bold truncate text-slate-100">{resolved.name}</div>
              <div className="text-[9px] font-mono text-[var(--eb-muted)] truncate">{sk.tag}</div>
            </button>
          );
        })}
      </div>

      {/* Custom Studio Editor (always visible when #14 Custom is picked or drawer expanded) */}
      {(expanded || selectedId === "skin_custom_studio") && (
        <div className="p-2.5 border border-[var(--eb-cyan)]/60 bg-[var(--eb-bg)] space-y-2 text-xs font-mono">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-bold text-[var(--eb-cyan)]">CUSTOM SKIN STUDIO (#14)</span>
            {selectedId !== "skin_custom_studio" && (
              <button
                type="button"
                onClick={() =>
                  onChange("skin_custom_studio", {
                    ...activeSkin,
                    id: "skin_custom_studio",
                    name: "Custom Paintballer",
                    tag: "14 · CUSTOM",
                    isCustom: true,
                  })
                }
                className="px-2 py-0.5 border border-[var(--eb-lime)] text-[var(--eb-lime)] text-[10px] font-bold cursor-pointer"
              >
                USE CURRENT AS CUSTOM BASE
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-4 gap-2 items-center">
            <label className="flex items-center justify-between gap-2 p-1.5 border border-[var(--eb-line)] bg-[var(--eb-bg-soft)]">
              <span className="text-[10px] text-slate-300">SUIT</span>
              <input
                type="color"
                value={customSkin.suitColor}
                onChange={(e) => updateCustom({ suitColor: e.target.value })}
                className="w-7 h-5 bg-transparent border-0 cursor-pointer"
                data-testid="custom-skin-suit-color"
              />
            </label>
            <label className="flex items-center justify-between gap-2 p-1.5 border border-[var(--eb-line)] bg-[var(--eb-bg-soft)]">
              <span className="text-[10px] text-slate-300">ARMOR</span>
              <input
                type="color"
                value={customSkin.armorColor}
                onChange={(e) => updateCustom({ armorColor: e.target.value })}
                className="w-7 h-5 bg-transparent border-0 cursor-pointer"
                data-testid="custom-skin-armor-color"
              />
            </label>
            <label className="flex items-center justify-between gap-2 p-1.5 border border-[var(--eb-line)] bg-[var(--eb-bg-soft)]">
              <span className="text-[10px] text-slate-300">VISOR</span>
              <input
                type="color"
                value={customSkin.visorColor}
                onChange={(e) => updateCustom({ visorColor: e.target.value })}
                className="w-7 h-5 bg-transparent border-0 cursor-pointer"
                data-testid="custom-skin-visor-color"
              />
            </label>
            <div className="flex items-center gap-1 flex-wrap">
              {PATTERNS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => updateCustom({ pattern: p.id })}
                  className={`px-1.5 py-1 text-[9px] border cursor-pointer ${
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
        </div>
      )}
    </div>
  );
}
