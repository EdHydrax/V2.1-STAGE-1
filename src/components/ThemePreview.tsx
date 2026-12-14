import { palette, STYLE_RADIUS, type ThemeDef } from "@/lib/themes";

const ANIMATED_IDS = new Set([
  "ltd_site_diamond_prism",
  "ltd_site_prism_flux",
  "ltd_site_cyber_holo",
  "ltd_site_nebula_drift",
  "ltd_site_liquid_chrome",
]);

export default function ThemePreview({
  def,
  themeId,
  mode = "auto",
  big = false,
  mini = false,
  testid,
}: {
  def: ThemeDef;
  themeId?: string;
  mode?: string;
  big?: boolean;
  mini?: boolean;
  testid?: string;
}) {
  const p = palette(def, mode);
  const r = mini ? 3 : STYLE_RADIUS[def.style] ?? 0;
  const isXbox360 = themeId === "ltd_site_xbox360";
  const isVice = themeId === "site_vice";
  const isChristmas = themeId === "site_christmas";
  const isAnim = Boolean(themeId && ANIMATED_IDS.has(themeId));

  return (
    <div
      className={`eb-tp eb-tp-${def.style} ${big ? "big" : ""} ${mini ? "mini" : ""}`}
      style={{
        background: isXbox360
          ? "linear-gradient(125deg, #0d1c11 0%, #1d3522 50%, #26323a 100%)"
          : isVice
          ? "linear-gradient(145deg, #130722 0%, #3a0f4a 52%, #ff4da6 92%, #ffb347 100%)"
          : isChristmas
          ? "linear-gradient(145deg, #05180d 0%, #0d321c 56%, #7f1d1d 100%)"
          : isAnim
          ? `linear-gradient(135deg, ${p.bg}, ${p.magenta}33, ${p.cyan}33)`
          : p.bg,
        color: p.fg,
        borderRadius: (isVice || isChristmas) && !mini ? 10 : r,
        borderColor: isXbox360 ? "#84cc16" : isVice ? "#ff4da6" : isChristmas ? "#facc15" : p.line,
      }}
      data-testid={testid}
    >
      {isXbox360 && !mini && (
        <div
          aria-hidden="true"
          style={{
            position: "absolute",
            inset: 0,
            pointerEvents: "none",
            background:
              "linear-gradient(108deg, rgba(226,232,240,0.16) 0 24%, transparent 25%), radial-gradient(circle at 18% 58%, rgba(163,230,53,0.45), transparent 42%)",
          }}
        />
      )}
      {isVice && !mini && (
        <div
          aria-hidden="true"
          style={{
            position: "absolute",
            inset: 0,
            pointerEvents: "none",
            background:
              "radial-gradient(circle at 82% 28%, rgba(255, 179, 71, 0.45), transparent 36%), radial-gradient(circle at 22% 80%, rgba(0, 229, 255, 0.25), transparent 45%)",
          }}
        />
      )}
      {isChristmas && !mini && (
        <div
          aria-hidden="true"
          style={{
            position: "absolute",
            inset: 0,
            pointerEvents: "none",
            background:
              "radial-gradient(circle at 20% 30%, rgba(255,255,255,0.65) 0 1.5px, transparent 2px), radial-gradient(circle at 78% 22%, rgba(250,204,21,0.7) 0 2px, transparent 3px), radial-gradient(circle at 64% 72%, rgba(255,255,255,0.55) 0 1.5px, transparent 2px)",
          }}
        />
      )}
      <div
        className="eb-tp-bar"
        style={{
          background: isXbox360
            ? "#cbd5e1"
            : isVice
            ? "rgba(19,7,34,0.86)"
            : isChristmas
            ? "rgba(153, 27, 27, 0.9)"
            : def.style === "win98"
            ? p.lime
            : p.surface2,
        }}
      >
        <i style={{ background: isXbox360 ? "#84cc16" : isVice ? "#ff4da6" : isChristmas ? "#ef4444" : p.magenta }} />
        <i style={{ background: isXbox360 ? "#65a30d" : isVice ? "#ffb347" : isChristmas ? "#22c55e" : p.lime }} />
        <i style={{ background: isXbox360 ? "#38bdf8" : isVice ? "#00e5ff" : isChristmas ? "#facc15" : p.cyan }} />
        {!mini && isXbox360 && (
          <span style={{ marginLeft: "auto", fontSize: 8, fontWeight: 900, color: "#1e293b", letterSpacing: 1 }}>
            360
          </span>
        )}
        {!mini && isVice && (
          <span style={{ marginLeft: "auto", fontSize: 8, fontWeight: 900, color: "#ffb347", letterSpacing: 1.5 }}>
            VICE
          </span>
        )}
        {!mini && isChristmas && (
          <span style={{ marginLeft: "auto", fontSize: 8, fontWeight: 900, color: "#fde047", letterSpacing: 1.5 }}>
            XMAS
          </span>
        )}
        {!mini && isAnim && (
          <span style={{ marginLeft: "auto", fontSize: 7, fontWeight: 800, color: p.cyan, letterSpacing: 1 }}>
            ANIMATED
          </span>
        )}
      </div>
      <div className="eb-tp-body" style={{ position: "relative" }}>
        <span className="eb-tp-h" style={{ background: isXbox360 ? "#a3e635" : isVice ? "linear-gradient(90deg,#ff4da6,#ffb347)" : isChristmas ? "linear-gradient(90deg,#ef4444,#facc15,#4ade80)" : p.lime }} />
        <span className="eb-tp-l" style={{ background: p.dim }} />
        <span className="eb-tp-l short" style={{ background: p.faint }} />
        <div className="eb-tp-row">
          <span className="eb-tp-btn" style={{ background: isXbox360 ? "#84cc16" : isVice ? "#ff4da6" : isChristmas ? "#ef4444" : p.lime, borderRadius: Math.min(r, 8) }} />
          <span className="eb-tp-btn ghost" style={{ borderColor: isXbox360 ? "#e2e8f0" : isVice ? "#00e5ff" : isChristmas ? "#4ade80" : p.cyan, borderRadius: Math.min(r, 8) }} />
        </div>
      </div>
    </div>
  );
}

