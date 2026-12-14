import type { CSSProperties } from "react";
import { swatchCss, type SkinItemLike } from "@/lib/skins";
import { themeDef, type ThemeDef } from "@/lib/themes";
import ThemePreview from "@/components/ThemePreview";

export interface SkinPreviewItem extends SkinItemLike {
  id?: string;
  item_id?: string;
  slot?: string;
  theme?: ThemeDef;
}

function bgPreviewStyle(itemId: string, main: string, alt: string): CSSProperties {
  if (itemId === "bg_plain") return { background: "#090b10" };
  if (itemId === "bg_dots") {
    return {
      backgroundColor: "#080c14",
      backgroundImage: `radial-gradient(${main}99 1.6px, transparent 1.8px)`,
      backgroundSize: "11px 11px",
    };
  }
  if (itemId === "bg_scanlines") {
    return {
      backgroundColor: "#090a10",
      backgroundImage: "repeating-linear-gradient(rgba(255,255,255,0.16) 0 2px, transparent 2px 5px)",
    };
  }
  if (itemId === "bg_checker") {
    return {
      backgroundColor: "#0e1018",
      backgroundImage:
        "linear-gradient(45deg, rgba(255,255,255,0.13) 25%, transparent 25% 75%, rgba(255,255,255,0.13) 75%), linear-gradient(45deg, rgba(255,255,255,0.13) 25%, transparent 25% 75%, rgba(255,255,255,0.13) 75%)",
      backgroundSize: "16px 16px",
      backgroundPosition: "0 0, 8px 8px",
    };
  }
  if (itemId === "bg_stars" || itemId === "ltd_bg_diamond_Matrix") {
    return {
      backgroundColor: "#040714",
      backgroundImage:
        `radial-gradient(#ffffff 1.2px, transparent 1.6px), radial-gradient(${main}cc 1.2px, transparent 1.5px)`,
      backgroundSize: "22px 22px, 15px 15px",
      backgroundPosition: "0 0, 8px 10px",
    };
  }
  if (itemId === "bg_retro_grid") {
    return {
      backgroundColor: "#0c041c",
      backgroundImage:
        "linear-gradient(180deg, #1b0536 0%, #090418 100%), linear-gradient(to right, rgba(255,47,185,0.45) 1px, transparent 1px), linear-gradient(to bottom, rgba(0,229,255,0.45) 1px, transparent 1px)",
      backgroundSize: "100% 100%, 14px 14px, 14px 14px",
    };
  }
  if (itemId === "bg_carbon") {
    return {
      backgroundColor: "#111318",
      backgroundImage:
        "repeating-linear-gradient(45deg, rgba(255,255,255,0.08) 0 3px, rgba(0,0,0,0.4) 3px 6px)",
    };
  }
  if (itemId === "bg_circuit") {
    return {
      backgroundColor: "#04160e",
      backgroundImage:
        "radial-gradient(rgba(0,255,136,0.6) 1.5px, transparent 2px), linear-gradient(90deg, rgba(0,255,136,0.22) 1px, transparent 1px)",
      backgroundSize: "14px 14px, 28px 28px",
    };
  }
  if (itemId === "lvl_bg_nebula" || itemId === "ltd_bg_aurora") {
    return {
      backgroundColor: "#060416",
      backgroundImage:
        "radial-gradient(circle at 26% 32%, rgba(168,85,247,0.65), transparent 54%), radial-gradient(circle at 76% 68%, rgba(56,189,248,0.58), transparent 52%)",
    };
  }
  if (itemId === "ltd_bg_static") {
    return {
      backgroundColor: "#121218",
      backgroundImage:
        "repeating-radial-gradient(circle at 30% 40%, rgba(255,255,255,0.12) 0 1px, rgba(0,0,0,0.4) 1px 3px)",
    };
  }
  return {
    background: `linear-gradient(135deg, ${alt || "#0b1120"}, ${main || "#1e293b"}55)`,
  };
}

function cleanId(str: string): string {
  return str.replace(/[^a-zA-Z0-9_-]/g, "_");
}

export default function SkinPreview({
  item,
  mode = "auto",
  big = false,
  mini = false,
  testid,
}: {
  item: SkinPreviewItem;
  mode?: string;
  big?: boolean;
  mini?: boolean;
  testid?: string;
}) {
  const itemId = item?.item_id || item?.id || "";

  // Whole-site themes keep the full mini-window preview
  if (item?.slot === "site" || item?.theme) {
    const def = item.theme || themeDef(itemId, itemId ? [{ id: itemId, theme: item.theme }] : []);
    return <ThemePreview def={def} themeId={itemId} mode={mode} big={big} mini={mini} testid={testid} />;
  }

  const main = item?.value || "#b6ff00";
  const alt = item?.alt || "#111827";
  const pattern = item?.pattern || "solid";
  const isRainbow = pattern === "rainbow";
  const uid = cleanId(itemId || `${main}_${alt}`);
  const swatch = swatchCss(item);
  const slot = item?.slot || "";
  const wrapClass = `eb-skin-preview ${big ? "big" : ""} ${mini ? "mini" : ""}`;

  // 1. Site Background Pattern Preview — Wallpaper Mountain/Horizon Scene Icon (distinct from ThemePreview window)
  if (slot === "bg" || itemId.startsWith("bg_") || itemId.startsWith("ltd_bg_") || itemId === "lvl_bg_nebula") {
    const bgCss = bgPreviewStyle(itemId, main, alt);
    return (
      <div className={wrapClass} style={bgCss} data-testid={testid}>
        <svg viewBox="0 0 120 68" className="w-[82%] h-[78%] drop-shadow-[0_3px_8px_rgba(0,0,0,0.65)]">
          <defs>
            <linearGradient id={`bgGrad-${uid}`} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor={main} stopOpacity="0.9" />
              <stop offset="100%" stopColor={alt} stopOpacity="0.9" />
            </linearGradient>
          </defs>
          <rect x="6" y="6" width="108" height="56" rx="8" fill="rgba(5,8,16,0.45)" stroke="rgba(255,255,255,0.45)" strokeWidth="1.5" />
          <circle cx="88" cy="22" r="7" fill={main} opacity="0.9" />
          <circle cx="88" cy="22" r="11" fill={main} opacity="0.22" />
          <path d="M12 56 L36 28 L56 44 L76 22 L108 56 Z" fill={`url(#bgGrad-${uid})`} opacity="0.88" />
          <path d="M12 56 L36 35 L58 50 L82 32 L108 56 Z" fill="#070b14" opacity="0.55" />
          <circle cx="28" cy="18" r="1.4" fill="#fff" />
          <circle cx="52" cy="14" r="1.1" fill="#fff" />
          <circle cx="67" cy="20" r="1.5" fill={main} />
        </svg>
        <span className="eb-skin-preview-tag">WALLPAPER</span>
      </div>
    );
  }

  // 2. Flappy Bird Sprite Preview — Winged SVG Aviator Bird + Pipes
  if (slot === "bird" || itemId.startsWith("bird") || itemId.startsWith("ltd_bird")) {
    return (
      <div
        className={wrapClass}
        style={{ background: "linear-gradient(180deg, #091830 0%, #113254 74%, #0f472e 74%, #08291a 100%)" }}
        data-testid={testid}
      >
        <svg viewBox="0 0 120 68" className="w-full h-full">
          <defs>
            <linearGradient id={`bird-${uid}`} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor={isRainbow ? "#ff2fb9" : main} />
              <stop offset="50%" stopColor={isRainbow ? "#ffd400" : main} />
              <stop offset="100%" stopColor={isRainbow ? "#00e5ff" : alt !== main ? alt : main} />
            </linearGradient>
          </defs>
          {/* distant arcade pipes */}
          <rect x="88" y="0" width="14" height="22" rx="2" fill="#18a34a" stroke="#062e16" strokeWidth="1.5" />
          <rect x="86" y="18" width="18" height="5" rx="1" fill="#22c55e" stroke="#062e16" strokeWidth="1.2" />
          <rect x="88" y="45" width="14" height="23" rx="2" fill="#18a34a" stroke="#062e16" strokeWidth="1.5" />
          <rect x="86" y="42" width="18" height="5" rx="1" fill="#22c55e" stroke="#062e16" strokeWidth="1.2" />
          {/* speed trail */}
          <line x1="16" y1="30" x2="32" y2="30" stroke="#ffffff66" strokeWidth="2" strokeLinecap="round" />
          <line x1="20" y1="36" x2="34" y2="36" stroke="#ffffff44" strokeWidth="2" strokeLinecap="round" />
          {/* bird body */}
          <ellipse cx="56" cy="34" rx="17" ry="13" fill={`url(#bird-${uid})`} stroke="#ffffff" strokeWidth="2" />
          {pattern === "stripes" && (
            <path d="M48 23 L48 45 M56 21 L56 47" stroke={alt} strokeWidth="3.2" opacity="0.8" />
          )}
          {pattern === "stars" && (
            <>
              <circle cx="48" cy="29" r="1.4" fill="#fff" />
              <circle cx="57" cy="39" r="1.3" fill="#fff" />
              <circle cx="52" cy="35" r="1" fill="#00e5ff" />
            </>
          )}
          {/* wing */}
          <ellipse cx="47" cy="36" rx="8" ry="5.5" transform="rotate(-14 47 36)" fill="#ffffffcc" stroke="#0f172a" strokeWidth="1.2" />
          {/* eye */}
          <circle cx="64" cy="29" r="4.5" fill="#ffffff" stroke="#0f172a" strokeWidth="1" />
          <circle cx="65.6" cy="29" r="2.1" fill="#090a0f" />
          <circle cx="66.2" cy="28.1" r="0.8" fill="#fff" />
          {/* beak */}
          <path d="M71 33 L82 36 L71 39 Z" fill="#fb923c" stroke="#7c2d12" strokeWidth="1.2" />
        </svg>
        <span className="eb-skin-preview-tag">BIRD</span>
      </div>
    );
  }

  // 3. Snake Skin Preview — Slithering SVG Serpent + Berry
  if (slot === "snake" || itemId.startsWith("snake") || itemId.startsWith("ltd_snake") || itemId.includes("diamond_snake")) {
    const segColors = Array.from({ length: 6 }, (_, idx) =>
      isRainbow
        ? `hsl(${idx * 55}, 92%, 58%)`
        : pattern === "stripes" || pattern === "checker" || pattern === "chrome"
        ? idx % 2 === 1
          ? alt
          : main
        : main
    );
    const pts: Array<[number, number]> = [
      [22, 42],
      [34, 34],
      [46, 26],
      [60, 32],
      [72, 42],
      [85, 34],
    ];
    return (
      <div
        className={wrapClass}
        style={{
          backgroundColor: "#060b10",
          backgroundImage:
            "linear-gradient(to right, rgba(255,255,255,0.06) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.06) 1px, transparent 1px)",
          backgroundSize: "14px 14px",
        }}
        data-testid={testid}
      >
        <svg viewBox="0 0 120 68" className="w-full h-full">
          {/* target fruit */}
          <circle cx="104" cy="24" r="5" fill="#ff2fb9" />
          <path d="M104 19 Q107 14 110 17" stroke="#4ade80" strokeWidth="1.8" fill="none" />
          {/* snake tongue */}
          <path d="M92 34 L100 32 M96 33 L100 36" stroke="#ff3d68" strokeWidth="1.6" strokeLinecap="round" />
          {pts.map(([cx, cy], idx) => (
            <g key={idx}>
              <circle
                cx={cx}
                cy={cy}
                r={idx === 5 ? 8.5 : 6.4 + idx * 0.25}
                fill={segColors[idx]}
                stroke="#04070b"
                strokeWidth="1.5"
              />
              {idx === 5 && (
                <>
                  <circle cx={cx + 3} cy={cy - 3} r="2" fill="#fff" />
                  <circle cx={cx + 3.5} cy={cy - 3} r="1" fill="#000" />
                  <circle cx={cx + 3} cy={cy + 3} r="2" fill="#fff" />
                  <circle cx={cx + 3.5} cy={cy + 3} r="1" fill="#000" />
                </>
              )}
            </g>
          ))}
        </svg>
        <span className="eb-skin-preview-tag">SNAKE</span>
      </div>
    );
  }

  // 4. Pong Paddle Preview — Vector Arcade Arena + Ball Trail
  if (slot === "paddle" || itemId.startsWith("paddle") || itemId.startsWith("ltd_paddle") || itemId.includes("diamond_paddle")) {
    return (
      <div className={wrapClass} style={{ background: "radial-gradient(circle at 50% 50%, #0f172a, #05060b)" }} data-testid={testid}>
        <svg viewBox="0 0 120 68" className="w-full h-full">
          <defs>
            <linearGradient id={`pad-${uid}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={isRainbow ? "#ff2fb9" : main} />
              <stop offset="50%" stopColor={isRainbow ? "#ffd400" : main} />
              <stop offset="100%" stopColor={isRainbow ? "#00e5ff" : alt !== main ? alt : main} />
            </linearGradient>
          </defs>
          <rect x="8" y="8" width="104" height="52" rx="4" fill="none" stroke="rgba(255,255,255,0.16)" strokeWidth="1.5" />
          <line x1="60" y1="10" x2="60" y2="58" stroke="rgba(255,255,255,0.25)" strokeDasharray="3 3" strokeWidth="1.5" />
          {/* glowing player paddle */}
          <rect x="16" y="18" width="8" height="32" rx="4" fill={`url(#pad-${uid})`} stroke="#fff" strokeWidth="1.2" />
          {/* enemy paddle */}
          <rect x="96" y="24" width="6" height="24" rx="3" fill="rgba(255,255,255,0.3)" />
          {/* ball trail */}
          <path d="M26 30 L58 44 L94 28" stroke="#00e5ff55" strokeWidth="2.5" strokeDasharray="3 2" fill="none" />
          <circle cx="72" cy="37" r="4.5" fill="#00e5ff" stroke="#ffffff" strokeWidth="1.2" />
        </svg>
        <span className="eb-skin-preview-tag">PADDLE</span>
      </div>
    );
  }

  // 5. Pool Cue Preview — Detailed Angled Billiard Stick + Chalk + Tip
  if (slot === "pool_cue" || itemId.includes("pool_cue")) {
    return (
      <div className={wrapClass} style={{ background: "radial-gradient(circle at 50% 45%, #0c4d32, #052014)" }} data-testid={testid}>
        <svg viewBox="0 0 120 68" className="w-full h-full">
          <defs>
            <linearGradient id={`cue-${uid}`} x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor={isRainbow ? "#ff2fb9" : main} />
              <stop offset="50%" stopColor={isRainbow ? "#00e5ff" : alt !== main ? alt : main} />
              <stop offset="100%" stopColor={main} />
            </linearGradient>
          </defs>
          <g transform="rotate(-14 60 34)">
            {/* butt wrap */}
            <rect x="12" y="29" width="46" height="9" rx="2.5" fill={`url(#cue-${uid})`} stroke="#000" strokeWidth="1" />
            {/* brass joint collar */}
            <rect x="58" y="29.5" width="6" height="8" fill="#facc15" />
            {/* maple shaft */}
            <polygon points="64,30 103,31.5 103,35.5 64,37" fill="#ebd6b5" stroke="#00000044" strokeWidth="0.6" />
            {/* ferrule & chalked tip */}
            <rect x="103" y="31.5" width="4" height="4" fill="#ffffff" />
            <rect x="107" y="31.7" width="3" height="3.6" rx="1" fill="#0ea5e9" />
          </g>
          {/* chalk & 8-ball accent */}
          <circle cx="96" cy="51" r="8" fill="#111827" stroke="#ffffff55" strokeWidth="1" />
          <circle cx="96" cy="51" r="3.4" fill="#ffffff" />
          <text x="96" y="53" fontSize="5" fontWeight="bold" textAnchor="middle" fill="#000">8</text>
        </svg>
        <span className="eb-skin-preview-tag">CUE</span>
      </div>
    );
  }

  // 6. Pool Table Preview — Full Felt Table SVG with Pockets, Diamond Sights & Triangle Rack
  if (slot === "pool_table" || itemId.includes("pool_table")) {
    return (
      <div className={wrapClass} style={{ background: "#07090e" }} data-testid={testid}>
        <svg viewBox="0 0 120 68" className="w-full h-full">
          {/* outer rail */}
          <rect x="10" y="9" width="100" height="50" rx="6" fill={alt || "#4a2511"} stroke="#ffffff33" strokeWidth="1.2" />
          {/* baize felt */}
          <rect x="16" y="15" width="88" height="38" rx="3" fill={main} stroke="#00000055" strokeWidth="1" />
          {/* 6 pockets */}
          {[[17, 16], [60, 15], [103, 16], [17, 52], [60, 53], [103, 52]].map(([px, py], idx) => (
            <circle key={idx} cx={px} cy={py} r="3.5" fill="#050508" stroke="#ffffff33" strokeWidth="0.7" />
          ))}
          {/* cue ball */}
          <circle cx="34" cy="34" r="3.5" fill="#ffffff" stroke="#00000044" strokeWidth="0.6" />
          {/* mini triangle rack */}
          <circle cx="74" cy="34" r="3" fill="#facc15" />
          <circle cx="80" cy="30.5" r="3" fill="#ef4444" />
          <circle cx="80" cy="37.5" r="3" fill="#2563eb" />
          <circle cx="86" cy="27" r="3" fill="#9333ea" />
          <circle cx="86" cy="34" r="3" fill="#111827" />
          <circle cx="86" cy="41" r="3" fill="#16a34a" />
        </svg>
        <span className="eb-skin-preview-tag">POOL TABLE</span>
      </div>
    );
  }

  // 7. Roulette Casino Felt Preview — SVG Wheel + Casino Felt Chips
  if (slot === "table" || itemId.startsWith("table") || itemId.startsWith("ltd_table")) {
    return (
      <div className={wrapClass} style={{ ...swatch, borderColor: "#d4af37" }} data-testid={testid}>
        <svg viewBox="0 0 120 68" className="w-full h-full">
          {/* mini wheel on left */}
          <circle cx="32" cy="34" r="20" fill="#2b1708" stroke="#d4af37" strokeWidth="2.5" />
          <circle cx="32" cy="34" r="14" fill="none" stroke="#b91c1c" strokeWidth="4" strokeDasharray="5 5" />
          <circle cx="32" cy="34" r="14" fill="none" stroke="#111827" strokeWidth="4" strokeDasharray="5 5" strokeDashoffset="5" />
          <circle cx="32" cy="34" r="7" fill="#d4af37" />
          <circle cx="32" cy="22" r="2.2" fill="#ffffff" />
          {/* bet grid + chip on right */}
          <rect x="60" y="16" width="48" height="36" rx="4" fill="rgba(0,0,0,0.45)" stroke="#d4af37" strokeWidth="1.2" />
          <rect x="64" y="20" width="11" height="28" rx="1.5" fill="#15803d" stroke="#ffffff55" strokeWidth="0.7" />
          <rect x="78" y="20" width="12" height="13" rx="1.5" fill="#b91c1c" stroke="#ffffff55" strokeWidth="0.7" />
          <rect x="92" y="20" width="12" height="13" rx="1.5" fill="#18181b" stroke="#ffffff55" strokeWidth="0.7" />
          <rect x="78" y="35" width="12" height="13" rx="1.5" fill="#18181b" stroke="#ffffff55" strokeWidth="0.7" />
          <rect x="92" y="35" width="12" height="13" rx="1.5" fill="#b91c1c" stroke="#ffffff55" strokeWidth="0.7" />
          <circle cx="96" cy="40" r="5" fill="#facc15" stroke="#ffffff" strokeWidth="1.2" strokeDasharray="2 1.5" />
        </svg>
        <span className="eb-skin-preview-tag">ROULETTE</span>
      </div>
    );
  }

  // 8. 3D Slope Ball Preview — Perspective Downhill Ramp + Glowing Shaded Sphere
  if (slot === "slope_ball" || itemId.includes("slope")) {
    return (
      <div
        className={wrapClass}
        style={{ background: "linear-gradient(180deg, #040814 0%, #0b1936 65%, #0e2954 100%)" }}
        data-testid={testid}
      >
        <svg viewBox="0 0 120 68" className="w-full h-full">
          <defs>
            <radialGradient id={`orb-${uid}`} cx="34%" cy="30%" r="68%">
              <stop offset="0%" stopColor="#ffffff" />
              <stop offset="45%" stopColor={isRainbow ? "#ff2fb9" : main} />
              <stop offset="100%" stopColor={isRainbow ? "#00e5ff" : alt !== main ? alt : "#020617"} />
            </radialGradient>
          </defs>
          {/* neon perspective downhill track */}
          <polygon points="10,68 42,20 78,20 110,68" fill="#061224" stroke="#00f0ff" strokeWidth="1.5" />
          <line x1="60" y1="20" x2="60" y2="68" stroke="#00f0ff33" strokeWidth="1.2" />
          <line x1="28" y1="42" x2="92" y2="42" stroke="#00f0ff33" strokeWidth="1" />
          <line x1="20" y1="54" x2="100" y2="54" stroke="#00f0ff44" strokeWidth="1.2" />
          {/* glowing rolling orb */}
          <ellipse cx="60" cy="49" rx="13" ry="4" fill="#00000088" />
          <circle cx="60" cy="36" r="14" fill={`url(#orb-${uid})`} stroke="#ffffff88" strokeWidth="1.4" />
          <ellipse cx="60" cy="36" rx="14" ry="4.5" fill="none" stroke="#ffffff55" strokeWidth="1" />
        </svg>
        <span className="eb-skin-preview-tag">3D ORB</span>
      </div>
    );
  }

  // 9. Chess Board Theme Preview — Uniform Squares + Crisp Chess Piece Silhouettes
  if (slot === "chess_board" || itemId.includes("chess")) {
    return (
      <div className={wrapClass} style={{ background: "#090b10" }} data-testid={testid}>
        <div className="w-[54px] h-[54px] relative border-2 border-white/45 shadow-lg overflow-hidden">
          <div className="w-full h-full grid grid-cols-4 grid-rows-4">
            {Array.from({ length: 16 }).map((_, idx) => {
              const r = Math.floor(idx / 4);
              const c = idx % 4;
              const light = (r + c) % 2 === 0;
              return (
                <span
                  key={idx}
                  className="w-full h-full block"
                  style={{ background: light ? main : alt }}
                />
              );
            })}
          </div>
          <svg viewBox="0 0 40 40" className="absolute inset-0 w-full h-full pointer-events-none drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)]">
            <path d="M19 6 L21 6 L21 8 L23 8 L23 10 L21 10 L21 12 L24 12 L23 18 L25 25 L27 28 L13 28 L15 25 L17 18 L16 12 L19 12 L19 10 L17 10 L17 8 L19 8 Z" fill="#ffffff" stroke="#000000" strokeWidth="1.2" transform="translate(8, 5) scale(0.75)" />
          </svg>
        </div>
        <span className="eb-skin-preview-tag">CHESS</span>
      </div>
    );
  }

  // 10. Bowling Ball Preview — Marbled Glossy 3-Hole Sphere on Wood Lane
  if (slot === "bowling_ball" || itemId.includes("bowling_ball")) {
    return (
      <div
        className={wrapClass}
        style={{ background: "linear-gradient(180deg, #090d1a 0%, #1e1b2e 55%, #8a5e2c 55%, #b98344 100%)" }}
        data-testid={testid}
      >
        <svg viewBox="0 0 120 68" className="w-full h-full">
          <defs>
            <radialGradient id={`bball-${uid}`} cx="35%" cy="30%" r="70%">
              <stop offset="0%" stopColor="#ffffff" />
              <stop offset="38%" stopColor={isRainbow ? "#ff2fb9" : main} />
              <stop offset="100%" stopColor={isRainbow ? "#00e5ff" : alt !== main ? alt : "#020617"} />
            </radialGradient>
          </defs>
          <ellipse cx="60" cy="54" rx="18" ry="4.5" fill="rgba(0,0,0,0.45)" />
          <circle cx="60" cy="34" r="18" fill={`url(#bball-${uid})`} stroke="#ffffff88" strokeWidth="1.5" />
          <circle cx="57" cy="24" r="2.2" fill="#05060a" />
          <circle cx="63" cy="24" r="2.2" fill="#05060a" />
          <circle cx="60" cy="30" r="2.3" fill="#05060a" />
        </svg>
        <span className="eb-skin-preview-tag">BOWL BALL</span>
      </div>
    );
  }

  // 11. Bowling Pins Preview — Trio of Custom Stripped Pins
  if (slot === "bowling_pins" || itemId.includes("bowling_pins")) {
    return (
      <div className={wrapClass} style={{ background: "linear-gradient(180deg, #090d1a 0%, #131c33 70%, #8a5e2c 70%)" }} data-testid={testid}>
        <svg viewBox="0 0 120 68" className="w-full h-full">
          {[-18, 0, 18].map((dx, i) => (
            <g key={dx} transform={`translate(${60 + dx}, ${i === 1 ? 37 : 34}) scale(${i === 1 ? 1.05 : 0.9})`}>
              <path d="M-7,18 C-9,8 -4,0 -3,-8 C-5,-13 -3,-20 0,-20 C3,-20 5,-13 3,-8 C4,0 9,8 7,18 Z" fill={main} stroke="#0f172a" strokeWidth="1.4" />
              <rect x="-3.4" y="-9.5" width="6.8" height="2.4" fill={alt} />
              <rect x="-3.1" y="-5.8" width="6.2" height="2" fill={alt} />
            </g>
          ))}
        </svg>
        <span className="eb-skin-preview-tag">PINS</span>
      </div>
    );
  }

  // 12. Golf Ball Preview — Dimpled Golf Ball on Tee
  if (slot === "golf_ball" || itemId.includes("golf_ball")) {
    return (
      <div
        className={wrapClass}
        style={{ background: "linear-gradient(180deg, #052010 0%, #0b3b1e 72%, #15803d 72%)" }}
        data-testid={testid}
      >
        <svg viewBox="0 0 120 68" className="w-full h-full">
          <defs>
            <radialGradient id={`gball-${uid}`} cx="35%" cy="30%" r="70%">
              <stop offset="0%" stopColor="#ffffff" />
              <stop offset="48%" stopColor={isRainbow ? "#ff2fb9" : main} />
              <stop offset="100%" stopColor={isRainbow ? "#00e5ff" : alt !== main ? alt : "#1e293b"} />
            </radialGradient>
          </defs>
          <polygon points="56,47 64,47 61,60 59,60" fill="#f8fafc" />
          <circle cx="60" cy="31" r="16" fill={`url(#gball-${uid})`} stroke="#ffffffaa" strokeWidth="1.4" />
          <circle cx="55" cy="26" r="1.4" fill="rgba(0,0,0,0.22)" />
          <circle cx="63" cy="25" r="1.4" fill="rgba(0,0,0,0.22)" />
          <circle cx="58" cy="32" r="1.4" fill="rgba(0,0,0,0.22)" />
          <circle cx="66" cy="33" r="1.4" fill="rgba(0,0,0,0.22)" />
          <circle cx="54" cy="37" r="1.4" fill="rgba(0,0,0,0.22)" />
        </svg>
        <span className="eb-skin-preview-tag">GOLF BALL</span>
      </div>
    );
  }

  // 13. Mini Golf Course Theme Preview — Decorated Fairway, Flag & Hazard
  if (slot === "golf_theme" || itemId.includes("golf_theme")) {
    return (
      <div className={wrapClass} style={{ background: main, borderColor: alt }} data-testid={testid}>
        <svg viewBox="0 0 120 68" className="w-full h-full">
          <rect x="6" y="6" width="108" height="56" rx="6" fill={main} stroke={alt} strokeWidth="2.5" />
          <ellipse cx="32" cy="44" rx="14" ry="8" fill="#083d77" stroke="#38bdf8" strokeWidth="1.4" />
          <ellipse cx="88" cy="20" rx="12" ry="7" fill="#c2a15f" stroke="#8a6d36" strokeWidth="1.4" />
          <circle cx="88" cy="44" r="5" fill="#05080c" stroke="#fff" strokeWidth="1.2" />
          <line x1="88" y1="44" x2="88" y2="18" stroke="#fff" strokeWidth="1.5" />
          <polygon points="88,18 101,23 88,28" fill={alt} />
          <circle cx="26" cy="22" r="4" fill="#ffffff" />
        </svg>
        <span className="eb-skin-preview-tag">COURSE</span>
      </div>
    );
  }

  // 13b. 3D Golf Club Set Preview — Bag & Angled Driver/Iron Silhouette
  if (slot === "golf_club" || itemId.includes("golf_club")) {
    return (
      <div
        className={wrapClass}
        style={{ background: "linear-gradient(155deg, #0b1322 0%, #162238 100%)" }}
        data-testid={testid}
      >
        <svg viewBox="0 0 120 68" className="w-full h-full">
          <defs>
            <linearGradient id={`gclub-${uid}`} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor={isRainbow ? "#ff2fb9" : main} />
              <stop offset="100%" stopColor={isRainbow ? "#00e5ff" : alt !== main ? alt : "#334155"} />
            </linearGradient>
          </defs>
          {/* Shafts */}
          <line x1="34" y1="54" x2="72" y2="14" stroke="#e2e8f0" strokeWidth="2.4" strokeLinecap="round" />
          <line x1="46" y1="56" x2="86" y2="20" stroke={alt !== main ? alt : "#94a3b8"} strokeWidth="2" strokeLinecap="round" />
          {/* Grips */}
          <line x1="65" y1="21" x2="74" y2="12" stroke={main} strokeWidth="4" strokeLinecap="round" />
          <line x1="78" y1="27" x2="88" y2="18" stroke={main} strokeWidth="3.5" strokeLinecap="round" />
          {/* Driver & Iron Heads */}
          <ellipse cx="29" cy="53" rx="11" ry="6.5" transform="rotate(-14 29 53)" fill={`url(#gclub-${uid})`} stroke="#ffffff88" strokeWidth="1.2" />
          <polygon points="41,54 55,49 57,56 43,59" fill={`url(#gclub-${uid})`} stroke="#ffffff88" strokeWidth="1" />
        </svg>
        <span className="eb-skin-preview-tag">CLUB SET</span>
      </div>
    );
  }

  // 13c. 3D Golf Ball Trail Preview — Glowing Parabolic Shot Tracer
  if (slot === "golf_trail" || itemId.includes("golf_trail")) {
    return (
      <div
        className={wrapClass}
        style={{ background: "radial-gradient(circle at 75% 28%, #172554, #050814)" }}
        data-testid={testid}
      >
        <svg viewBox="0 0 120 68" className="w-full h-full">
          <defs>
            <linearGradient id={`gtrail-${uid}`} x1="0" y1="1" x2="1" y2="0">
              <stop offset="0%" stopColor={isRainbow ? "#ff0066" : main} stopOpacity="0.1" />
              <stop offset="50%" stopColor={isRainbow ? "#fde047" : main} stopOpacity="0.85" />
              <stop offset="100%" stopColor={isRainbow ? "#00e5ff" : alt !== main ? alt : "#ffffff"} stopOpacity="1" />
            </linearGradient>
          </defs>
          <path
            d="M 14 55 Q 52 10 96 24"
            fill="none"
            stroke={`url(#gtrail-${uid})`}
            strokeWidth="5"
            strokeLinecap="round"
          />
          <circle cx="96" cy="24" r="5" fill="#ffffff" stroke={main} strokeWidth="1.5" />
          <circle cx="52" cy="24" r="2" fill={main} opacity="0.85" />
          <circle cx="72" cy="20" r="2.2" fill={alt !== main ? alt : main} opacity="0.9" />
        </svg>
        <span className="eb-skin-preview-tag">BALL TRAIL</span>
      </div>
    );
  }

  // 14. Weapon Wrap Preview — Sleek Tactical Rifle Silhouette with Swatch Pattern
  if (slot === "weapon_wrap" || itemId.includes("wrap")) {
    return (
      <div className={wrapClass} style={{ background: "radial-gradient(circle at 50% 45%, #161d2e, #06080f)" }} data-testid={testid}>
        <svg viewBox="0 0 120 68" className="w-full h-full">
          <defs>
            <linearGradient id={`wrap-${uid}`} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor={isRainbow ? "#ff2fb9" : main} />
              <stop offset="50%" stopColor={isRainbow ? "#fde047" : alt !== main ? alt : main} />
              <stop offset="100%" stopColor={isRainbow ? "#00e5ff" : main} />
            </linearGradient>
            <pattern id={`wrapPat-${uid}`} width="10" height="10" patternUnits="userSpaceOnUse" patternTransform="rotate(35)">
              <rect width="10" height="10" fill={isRainbow ? "#ff2fb9" : main} />
              {pattern === "stripes" && <rect width="5" height="10" fill={alt} />}
              {pattern === "checker" && (
                <>
                  <rect width="5" height="5" fill={alt} />
                  <rect x="5" y="5" width="5" height="5" fill={alt} />
                </>
              )}
              {pattern === "dots" && <circle cx="5" cy="5" r="2.2" fill={alt} />}
              {pattern === "stars" && <circle cx="3" cy="3" r="1.2" fill="#ffffff" />}
            </pattern>
          </defs>
          {/* barrel & suppressor */}
          <rect x="86" y="25" width="24" height="4" rx="1" fill="#94a3b8" />
          <rect x="102" y="24" width="8" height="6" rx="1" fill="#475569" />
          {/* stock */}
          <polygon points="14,24 34,24 34,36 12,42 12,26" fill={pattern === "chrome" || isRainbow ? `url(#wrap-${uid})` : `url(#wrapPat-${uid})`} stroke="#0f172a" strokeWidth="1.2" />
          {/* receiver + handguard */}
          <rect x="33" y="22" width="55" height="12" rx="2" fill={pattern === "chrome" || isRainbow ? `url(#wrap-${uid})` : `url(#wrapPat-${uid})`} stroke="#ffffff55" strokeWidth="1" />
          {/* rail & optic */}
          <rect x="44" y="16" width="18" height="6" rx="1.5" fill="#1e293b" stroke="#94a3b8" strokeWidth="0.8" />
          <circle cx="59" cy="19" r="1.8" fill="#38bdf8" />
          {/* magazine */}
          <polygon points="56,34 65,34 69,53 59,53" fill={main} stroke="#0f172a" strokeWidth="1.2" />
          {/* pistol grip */}
          <polygon points="36,34 45,34 42,49 34,49" fill="#111827" stroke="#000" strokeWidth="1" />
        </svg>
        <span className="eb-skin-preview-tag">PAINTBALL WRAP</span>
      </div>
    );
  }

  // 14b. Stumbl Bean Skin Preview — Cute Pill Character with Visor & Pattern
  if (slot === "stumbl_skin" || itemId.startsWith("bean_")) {
    return (
      <div
        className={wrapClass}
        style={{ background: "radial-gradient(circle at 50% 42%, #1e1b4b, #070a14)" }}
        data-testid={testid}
      >
        <svg viewBox="0 0 120 68" className="w-full h-full">
          <defs>
            <linearGradient id={`bean-${uid}`} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor={isRainbow ? "#ff2fb9" : main} />
              <stop offset="55%" stopColor={isRainbow ? "#facc15" : main} />
              <stop offset="100%" stopColor={isRainbow ? "#00e5ff" : alt !== main ? alt : main} />
            </linearGradient>
          </defs>
          <ellipse cx="60" cy="58" rx="16" ry="4" fill="rgba(0,0,0,0.45)" />
          {/* feet */}
          <ellipse cx="52" cy="54" rx="5" ry="3.5" fill={alt} stroke="#0f172a" strokeWidth="1" />
          <ellipse cx="68" cy="54" rx="5" ry="3.5" fill={alt} stroke="#0f172a" strokeWidth="1" />
          {/* arms */}
          <ellipse cx="40" cy="36" rx="4.5" ry="9" transform="rotate(18 40 36)" fill={main} stroke="#0f172a" strokeWidth="1" />
          <ellipse cx="80" cy="36" rx="4.5" ry="9" transform="rotate(-18 80 36)" fill={main} stroke="#0f172a" strokeWidth="1" />
          {/* bean torso */}
          <rect x="44" y="13" width="32" height="41" rx="16" fill={`url(#bean-${uid})`} stroke="#ffffff55" strokeWidth="1.2" />
          {/* belly */}
          <ellipse cx="60" cy="40" rx="10" ry="11" fill={alt} opacity="0.85" />
          {/* faceplate & eyes */}
          <rect x="49" y="19" width="22" height="12" rx="6" fill="#0f172a" stroke="#ffffff44" strokeWidth="1" />
          <circle cx="55.5" cy="25" r="2.2" fill="#ffffff" />
          <circle cx="64.5" cy="25" r="2.2" fill="#ffffff" />
        </svg>
        <span className="eb-skin-preview-tag">STUMBL BEAN</span>
      </div>
    );
  }

  // 14c. Pinball Cabinet Preview
  if (slot === "pinball_table") {
    return (
      <div className={wrapClass} style={{ background: `linear-gradient(160deg, ${main}, ${alt}33)` }} data-testid={testid}>
        <svg viewBox="0 0 120 68" className="w-full h-full">
          <rect x="26" y="4" width="68" height="60" rx="6" fill={main} stroke={alt} strokeWidth="2.5" />
          <circle cx="48" cy="20" r="6" fill={alt} />
          <circle cx="72" cy="20" r="6" fill={alt} />
          <circle cx="60" cy="33" r="5" fill="#fff" opacity="0.85" />
          <line x1="38" y1="53" x2="54" y2="57" stroke={alt} strokeWidth="3.5" strokeLinecap="round" />
          <line x1="82" y1="53" x2="66" y2="57" stroke={alt} strokeWidth="3.5" strokeLinecap="round" />
        </svg>
        <span className="eb-skin-preview-tag">PINBALL</span>
      </div>
    );
  }

  // 14d. Drag Race Livery Preview
  if (slot === "drag_livery") {
    return (
      <div className={wrapClass} style={{ background: "#0b0f18" }} data-testid={testid}>
        <svg viewBox="0 0 120 68" className="w-full h-full">
          <rect x="8" y="42" width="104" height="14" fill="#18181b" />
          <line x1="8" y1="42" x2="112" y2="42" stroke={main} strokeWidth="2" strokeDasharray="6 4" />
          <path d="M22,38 L36,24 L68,24 L92,32 L98,38 Z" fill={main} stroke={alt} strokeWidth="1.8" />
          <circle cx="38" cy="40" r="6.5" fill="#111" stroke={alt} strokeWidth="2" />
          <circle cx="84" cy="40" r="5.5" fill="#111" stroke={alt} strokeWidth="2" />
          <polygon points="10,34 22,31 22,37" fill="#ff6b00" />
        </svg>
        <span className="eb-skin-preview-tag">DRAG LIVERY</span>
      </div>
    );
  }

  // 14e. Tetris Matrix Preview
  if (slot === "tetris_skin") {
    return (
      <div className={wrapClass} style={{ background: main }} data-testid={testid}>
        <svg viewBox="0 0 120 68" className="w-full h-full">
          <rect x="34" y="5" width="52" height="58" rx="3" fill={main} stroke={alt} strokeWidth="2.5" />
          <rect x="40" y="44" width="10" height="10" fill={alt} />
          <rect x="50" y="44" width="10" height="10" fill={alt} />
          <rect x="60" y="44" width="10" height="10" fill={alt} />
          <rect x="50" y="34" width="10" height="10" fill={alt} />
          <rect x="60" y="20" width="10" height="10" fill="#ff2fb9" />
          <rect x="70" y="20" width="10" height="10" fill="#ff2fb9" />
        </svg>
        <span className="eb-skin-preview-tag">TETRIS</span>
      </div>
    );
  }

  // 14f. Noughts & Crosses Set Preview
  if (slot === "ttt_skin") {
    return (
      <div className={wrapClass} style={{ background: "#0c0f18" }} data-testid={testid}>
        <svg viewBox="0 0 120 68" className="w-full h-full">
          <line x1="48" y1="10" x2="48" y2="58" stroke="#64748b" strokeWidth="2" />
          <line x1="72" y1="10" x2="72" y2="58" stroke="#64748b" strokeWidth="2" />
          <line x1="28" y1="26" x2="92" y2="26" stroke="#64748b" strokeWidth="2" />
          <line x1="28" y1="42" x2="92" y2="42" stroke="#64748b" strokeWidth="2" />
          <path d="M33,13 L43,23 M43,13 L33,23" stroke={main} strokeWidth="3" strokeLinecap="round" />
          <circle cx="60" cy="34" r="6" fill="none" stroke={alt} strokeWidth="3" />
          <path d="M77,45 L87,55 M87,45 L77,55" stroke={main} strokeWidth="3" strokeLinecap="round" />
        </svg>
        <span className="eb-skin-preview-tag">NOUGHTS</span>
      </div>
    );
  }

  // 14g. Reaction Pad Preview
  if (slot === "reaction_skin") {
    return (
      <div className={wrapClass} style={{ background: "#090d14" }} data-testid={testid}>
        <svg viewBox="0 0 120 68" className="w-full h-full">
          <rect x="14" y="10" width="92" height="48" rx="8" fill={alt} stroke={main} strokeWidth="3" />
          <polygon points="62,16 50,36 60,36 56,52 72,30 62,30" fill={main} />
        </svg>
        <span className="eb-skin-preview-tag">REFLEX PAD</span>
      </div>
    );
  }

  // 14h. Whack-a-Mole Turf Preview
  if (slot === "whack_skin") {
    return (
      <div className={wrapClass} style={{ background: main }} data-testid={testid}>
        <svg viewBox="0 0 120 68" className="w-full h-full">
          <rect x="10" y="8" width="100" height="52" rx="6" fill={main} stroke={alt} strokeWidth="2.5" />
          <ellipse cx="36" cy="40" rx="11" ry="5" fill="#090d12" />
          <ellipse cx="84" cy="40" rx="11" ry="5" fill="#090d12" />
          <ellipse cx="60" cy="36" rx="11" ry="5" fill="#090d12" />
          <rect x="52" y="19" width="16" height="16" rx="8" fill="#a16207" stroke={alt} strokeWidth="1.5" />
          <circle cx="57" cy="25" r="1.5" fill="#fff" />
          <circle cx="63" cy="25" r="1.5" fill="#fff" />
        </svg>
        <span className="eb-skin-preview-tag">MOLE TURF</span>
      </div>
    );
  }

  // 14i. Minesweeper Grid Preview
  if (slot === "minesweeper_skin") {
    return (
      <div className={wrapClass} style={{ background: main }} data-testid={testid}>
        <svg viewBox="0 0 120 68" className="w-full h-full">
          <rect x="26" y="8" width="68" height="52" rx="4" fill={main} stroke={alt} strokeWidth="2.2" />
          {[0, 1, 2].map((r) =>
            [0, 1, 2, 3].map((c) => (
              <rect
                key={`${r}-${c}`}
                x={32 + c * 15}
                y={13 + r * 15}
                width="12"
                height="12"
                rx="2"
                fill={(r + c) % 2 === 0 ? alt : "#0f172a"}
                opacity="0.7"
              />
            ))
          )}
          <circle cx="67" cy="34" r="4" fill="#ef4444" />
        </svg>
        <span className="eb-skin-preview-tag">MINESWEEPER</span>
      </div>
    );
  }

  // 14j. Clicker Pad Preview
  if (slot === "clicker_skin") {
    return (
      <div className={wrapClass} style={{ background: "#0c0a14" }} data-testid={testid}>
        <svg viewBox="0 0 120 68" className="w-full h-full">
          <circle cx="60" cy="34" r="24" fill={main} stroke={alt} strokeWidth="3" />
          <circle cx="60" cy="34" r="15" fill="none" stroke="#ffffffaa" strokeWidth="1.5" strokeDasharray="4 3" />
          <polygon points="58,28 69,43 62,43 58,48" fill="#ffffff" />
        </svg>
        <span className="eb-skin-preview-tag">CLICK PAD</span>
      </div>
    );
  }

  // 14k. Battleships Radar Preview
  if (slot === "battleships_skin") {
    return (
      <div className={wrapClass} style={{ background: main }} data-testid={testid}>
        <svg viewBox="0 0 120 68" className="w-full h-full">
          <circle cx="60" cy="34" r="25" fill="#041923" stroke={alt} strokeWidth="2" />
          <circle cx="60" cy="34" r="15" fill="none" stroke={alt} strokeWidth="1" opacity="0.55" />
          <line x1="60" y1="9" x2="60" y2="59" stroke={alt} strokeWidth="1" opacity="0.4" />
          <line x1="35" y1="34" x2="85" y2="34" stroke={alt} strokeWidth="1" opacity="0.4" />
          <line x1="60" y1="34" x2="77" y2="17" stroke={alt} strokeWidth="2.5" />
          <circle cx="49" cy="26" r="2.5" fill="#ef4444" />
        </svg>
        <span className="eb-skin-preview-tag">FLEET RADAR</span>
      </div>
    );
  }

  // 14l. MS Paint Studio Frame Preview
  if (slot === "paint_frame") {
    return (
      <div className={wrapClass} style={{ background: "#111318" }} data-testid={testid}>
        <svg viewBox="0 0 120 68" className="w-full h-full">
          <rect x="20" y="10" width="80" height="48" rx="3" fill="#ffffff" stroke={main} strokeWidth="5" />
          <path d="M32,42 Q48,18 64,36 T90,26" fill="none" stroke={alt} strokeWidth="4" strokeLinecap="round" />
          <circle cx="38" cy="24" r="4" fill={main} />
        </svg>
        <span className="eb-skin-preview-tag">STUDIO FRAME</span>
      </div>
    );
  }

  // 14m. Wheelie Dirt Bike Preview
  if (slot === "wheelie_bike" || itemId.startsWith("bike_")) {
    return (
      <div className={wrapClass} style={{ background: "linear-gradient(180deg, #0b132b 0%, #1c2541 68%, #5c3d24 68%)" }} data-testid={testid}>
        <svg viewBox="0 0 120 68" className="w-full h-full">
          <circle cx="38" cy="46" r="11" fill="#111827" stroke={main} strokeWidth="2.4" />
          <circle cx="80" cy="30" r="11" fill="#111827" stroke={main} strokeWidth="2.4" />
          <path d="M38,46 L56,30 L74,24 L80,30" stroke="#cbd5e1" strokeWidth="3" fill="none" />
          <polygon points="32,34 55,22 72,20 68,28 45,34" fill={main} stroke={alt} strokeWidth="1.2" />
          <path d="M72,20 Q85,16 91,23 L76,24 Z" fill={main} />
        </svg>
        <span className="eb-skin-preview-tag">DIRT BIKE</span>
      </div>
    );
  }

  // 14n. Space Invaders Ship / Enemy / Background Previews
  if (slot === "space_ship" || itemId.startsWith("ship_")) {
    return (
      <div className={wrapClass} style={{ background: "radial-gradient(circle at 50% 45%, #0b132b, #03050a)" }} data-testid={testid}>
        <svg viewBox="0 0 120 68" className="w-full h-full">
          <circle cx="22" cy="18" r="1.2" fill="#fff" />
          <circle cx="96" cy="24" r="1.3" fill="#fff" />
          <circle cx="76" cy="12" r="1" fill={main} />
          <rect x="42" y="34" width="3" height="10" fill={alt} />
          <rect x="75" y="34" width="3" height="10" fill={alt} />
          <polygon points="60,11 67,25 84,44 72,49 60,42 48,49 36,44 53,25" fill={isRainbow ? "#e879f9" : main} stroke="#ffffffaa" strokeWidth="1.4" />
          <polygon points="60,18 65,30 60,37 55,30" fill="#38bdf8" stroke="#fff" strokeWidth="0.8" />
          <polygon points="53,46 56,56 59,46" fill="#facc15" />
          <polygon points="61,46 64,56 67,46" fill="#facc15" />
        </svg>
        <span className="eb-skin-preview-tag">SPACESHIP</span>
      </div>
    );
  }

  if (slot === "space_enemy" || itemId.startsWith("enemy_")) {
    return (
      <div className={wrapClass} style={{ background: "#050711" }} data-testid={testid}>
        <svg viewBox="0 0 120 68" className="w-full h-full">
          <rect x="30" y="16" width="4" height="5" fill={main} />
          <rect x="44" y="16" width="4" height="5" fill={main} />
          <rect x="27" y="21" width="24" height="13" rx="2" fill={main} />
          <rect x="22" y="26" width="34" height="6" fill={main} />
          <rect x="25" y="34" width="5" height="5" fill={main} />
          <rect x="48" y="34" width="5" height="5" fill={main} />
          <rect x="33" y="25" width="3.5" height="3.5" fill="#050711" />
          <rect x="42" y="25" width="3.5" height="3.5" fill="#050711" />

          <rect x="72" y="22" width="4" height="5" fill={alt} />
          <rect x="86" y="22" width="4" height="5" fill={alt} />
          <rect x="69" y="27" width="24" height="13" rx="2" fill={alt} />
          <rect x="64" y="32" width="34" height="6" fill={alt} />
          <rect x="67" y="40" width="5" height="5" fill={alt} />
          <rect x="90" y="40" width="5" height="5" fill={alt} />
          <rect x="75" y="31" width="3.5" height="3.5" fill="#050711" />
          <rect x="84" y="31" width="3.5" height="3.5" fill="#050711" />
        </svg>
        <span className="eb-skin-preview-tag">ALIEN PACK</span>
      </div>
    );
  }

  if (slot === "space_bg" || itemId.startsWith("spacebg_")) {
    return (
      <div className={wrapClass} style={{ background: `radial-gradient(circle at 50% 40%, ${alt}55, ${main})` }} data-testid={testid}>
        <svg viewBox="0 0 120 68" className="w-full h-full">
          <circle cx="20" cy="18" r="1.4" fill="#fff" />
          <circle cx="48" cy="28" r="1.1" fill={alt} />
          <circle cx="88" cy="16" r="1.5" fill="#fff" />
          <circle cx="102" cy="44" r="1.2" fill={alt} />
          <circle cx="34" cy="50" r="1.3" fill="#fff" />
          <circle cx="62" cy="34" r="12" fill="none" stroke={alt} strokeWidth="1.2" opacity="0.6" />
        </svg>
        <span className="eb-skin-preview-tag">SPACE BG</span>
      </div>
    );
  }

  if (slot === "seeker_skin" || itemId.startsWith("seeker_")) {
    const trim = (item as any)?.meta?.trim || "#0f172a";
    const beam = (item as any)?.meta?.beam || alt || "#38bdf8";
    return (
      <div
        className={wrapClass}
        style={{ background: "radial-gradient(circle at 50% 35%, #111c33, #060913)" }}
        data-testid={testid}
      >
        <svg viewBox="0 0 120 68" className="w-full h-full">
          <defs>
            <linearGradient id={`seeker-${uid}`} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor={isRainbow ? "#e879f9" : main} />
              <stop offset="100%" stopColor={isRainbow ? "#22d3ee" : trim} />
            </linearGradient>
          </defs>
          {/* scanner beam */}
          <line x1="74" y1="39" x2="112" y2="27" stroke={beam} strokeWidth="2.5" strokeLinecap="round" opacity="0.85" />
          <circle cx="109" cy="28" r="3" fill={beam} opacity="0.9" />
          {/* shoulder pads + torso */}
          <rect x="33" y="34" width="32" height="24" rx="7" fill={`url(#seeker-${uid})`} stroke="#ffffff55" strokeWidth="1.2" />
          <rect x="29" y="35" width="9" height="12" rx="3" fill={trim} stroke={alt} strokeWidth="1" />
          <rect x="60" y="35" width="9" height="12" rx="3" fill={trim} stroke={alt} strokeWidth="1" />
          {/* helmet + glowing visor */}
          <circle cx="49" cy="23" r="12" fill={isRainbow ? "#f0abfc" : main} stroke="#ffffff88" strokeWidth="1.2" />
          <rect x="41" y="19" width="17" height="6.5" rx="2.5" fill={alt} stroke="#090d16" strokeWidth="1" />
          <rect x="43" y="20.5" width="12" height="2.4" rx="1" fill="#ffffffaa" />
          {/* scanner blaster */}
          <rect x="60" y="38" width="19" height="6" rx="1.5" fill={trim} stroke="#ffffff66" strokeWidth="1" />
          <rect x="64" y="39.5" width="11" height="2.4" rx="1" fill={beam} />
        </svg>
        <span className="eb-skin-preview-tag">SEEKER SKIN</span>
      </div>
    );
  }

  // 15. Clean emblem fallback for any other non-site slot
  return (
    <div className={wrapClass} style={swatch} data-testid={testid}>
      <svg viewBox="0 0 64 64" className="w-10 h-10 drop-shadow-md">
        <polygon points="32,8 54,24 44,54 20,54 10,24" fill="rgba(255,255,255,0.22)" stroke="#ffffff" strokeWidth="2.5" />
        <polygon points="32,16 44,26 39,44 25,44 20,26" fill={main} stroke="#ffffffaa" strokeWidth="1.5" />
      </svg>
    </div>
  );
}
