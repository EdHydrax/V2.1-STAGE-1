import { useSyncExternalStore } from "react";

export interface ThemeDef {
  style: string;
  c: [string, string, string, string, string];
  v?: number;
}

export const THEMES: Record<string, ThemeDef> = {
  site_default: { style: "neon", c: ["#0a0a0b", "#f4f4f0", "#b6ff00", "#ff2fb9", "#00e5ff"] },
  site_mono: { style: "terminal", c: ["#05070a", "#d9f5e4", "#45ff8f", "#2bd97a", "#8affc4"] },
  site_vapor: { style: "neon", c: ["#130a24", "#f6e9ff", "#ff71ce", "#b967ff", "#05ffa1"] },
  site_matrix: { style: "terminal", c: ["#020a04", "#d7ffd9", "#00ff41", "#0bbf3a", "#7cff9b"] },
  site_sunset: { style: "neon", c: ["#1a0a10", "#fff1e6", "#ff8a3d", "#ff2e63", "#ffd166"] },
  site_ice: { style: "glass", c: ["#060f18", "#eaf8ff", "#7ae7ff", "#4d8dff", "#c9f4ff"] },
  site_bubblegum: { style: "pastel", c: ["#1b0714", "#fff0f8", "#ff4fa3", "#ffd23f", "#66e5ff"] },
  site_gold: { style: "chrome", c: ["#100c02", "#fff7e0", "#ffbf00", "#ff7a00", "#ffe89a"] },
  site_papaya: { style: "motorsport", c: ["#140a02", "#fff3e6", "#ff8000", "#0090d0", "#ffb066"] },
  ltd_site_frutiger: { style: "glass", c: ["#04202b", "#eaffff", "#7ef9c0", "#2ee6a8", "#9fe8ff"] },
  ltd_site_wii: { style: "glass", c: ["#eef6fb", "#12222e", "#0a86d0", "#2f6f9f", "#1f7fb8"] },
  ltd_site_flat: { style: "swiss", c: ["#1e2430", "#f5f7fa", "#3d8bfd", "#ff5a5f", "#22c1a4"] },
  ltd_site_xbox: { style: "chrome", c: ["#04140a", "#eafff0", "#3ecf3e", "#7cd92b", "#9dffb0"] },
  ltd_site_xbox360: { style: "chrome", c: ["#0a160c", "#f3fff5", "#84cc16", "#38bdf8", "#e2e8f0"] },
  ltd_site_diamond_prism: { style: "chrome", c: ["#030712", "#f0f9ff", "#38bdf8", "#a855f7", "#fef08a"] },
  ltd_site_prism_flux: { style: "chrome", c: ["#070514", "#ffffff", "#ff4fd8", "#00f0ff", "#fde047"] },
  ltd_site_cyber_holo: { style: "neon", c: ["#040b18", "#e0f7ff", "#00f0ff", "#7c3aed", "#38bdf8"] },
  ltd_site_nebula_drift: { style: "glass", c: ["#050212", "#f5f3ff", "#c084fc", "#38bdf8", "#f472b6"] },
  ltd_site_liquid_chrome: { style: "chrome", c: ["#0c0f16", "#f8fafc", "#e2e8f0", "#38bdf8", "#94a3b8"] },
  ltd_site_playstation: { style: "chrome", c: ["#030b1a", "#eaf2ff", "#00a0ff", "#4d8dff", "#8fd4ff"] },
  ltd_site_edward: { style: "neon", c: ["#0a0a0b", "#ffffff", "#ff0066", "#ffbf00", "#00e5ff"] },
  site_vice: { style: "neon", c: ["#130722", "#fff5f9", "#ff4da6", "#ffb347", "#00e5ff"] },
  site_christmas: { style: "neon", c: ["#07170f", "#fffdf7", "#ef4444", "#22c55e", "#facc15"] },
  site_tiger: { style: "motorsport", c: ["#140a02", "#fff5e6", "#ff7b00", "#111827", "#ffb703"] },
  site_dorific: { style: "chrome", c: ["#120d02", "#fff8dc", "#ffd700", "#ff8c00", "#00e5ff"] },
  site_lemon: { style: "pastel", c: ["#131602", "#fefce8", "#fde047", "#84cc16", "#fef08a"] },
  site_cotton_candy: { style: "pastel", c: ["#170b1e", "#fff0fa", "#ff77cc", "#67e8f9", "#f9a8d4"] },
  site_fire: { style: "neon", c: ["#160502", "#fff5eb", "#ff4500", "#ff003c", "#facc15"] },
  site_candy_cane: { style: "pastel", c: ["#1a0608", "#fffafa", "#ff2a4b", "#ffffff", "#22c55e"] },
  site_wood: { style: "swiss", c: ["#140d06", "#faf3e8", "#c27838", "#5c3317", "#84cc16"] },
  site_ruby: { style: "chrome", c: ["#18040a", "#fff0f4", "#e11d48", "#881337", "#fda4af"] },
  site_ice_bundle: { style: "glass", c: ["#04121c", "#f0f9ff", "#38bdf8", "#0284c7", "#e0f2fe"] },
};

export const STYLE_LABELS: Record<string, string> = {
  neon: "Y2K NEON",
  motorsport: "MOTORSPORT",
  glass: "AERO GLASS",
  terminal: "TERMINAL",
  pixel: "8-BIT",
  swiss: "SWISS POSTER",
  pastel: "NEO-PASTEL",
  blueprint: "BLUEPRINT",
  chrome: "CHROME",
  win98: "DESKTOP 98",
};

export const STYLE_RADIUS: Record<string, number> = {
  neon: 0,
  motorsport: 3,
  glass: 14,
  terminal: 0,
  pixel: 0,
  swiss: 0,
  pastel: 10,
  blueprint: 2,
  chrome: 8,
  win98: 0,
};

export const THEME_FONTS: Record<string, { display: string; body: string; size: number; weight?: number; italic?: boolean; label: string }> = {
  ltd_site_xbox: { display: "'Russo One', sans-serif", body: "'Exo 2', sans-serif", size: 0.62, label: "OG Xbox" },
  ltd_site_xbox360: { display: "'Exo 2', sans-serif", body: "'Exo 2', sans-serif", size: 0.66, weight: 800, label: "Xbox 360" },
  ltd_site_playstation: { display: "'Hind', sans-serif", body: "'Hind', sans-serif", size: 0.7, weight: 300, label: "PS4 / SST" },
  ltd_site_wii: { display: "'M PLUS Rounded 1c', sans-serif", body: "'M PLUS Rounded 1c', sans-serif", size: 0.7, label: "Wii" },
  site_gameboy: { display: "'Press Start 2P', monospace", body: "'VT323', monospace", size: 0.48, label: "Game Boy" },
  ltd_th_nes: { display: "'Press Start 2P', monospace", body: "'VT323', monospace", size: 0.48, label: "NES" },
  ltd_th_c64: { display: "'Silkscreen', monospace", body: "'VT323', monospace", size: 0.6, label: "Commodore 64" },
  ltd_th_atari: { display: "'Audiowide', sans-serif", body: "'Silkscreen', monospace", size: 0.6, label: "Atari 2600" },
  ltd_th_dream: { display: "'Kanit', sans-serif", body: "'Kanit', sans-serif", size: 0.7, italic: true, label: "Dreamcast" },
  site_arcade: { display: "'Press Start 2P', monospace", body: "'VT323', monospace", size: 0.48, label: "Arcade" },
  ltd_th_kaiju: { display: "'Press Start 2P', monospace", body: "'VT323', monospace", size: 0.48, label: "Arcade" },
  site_vice: { display: "'Righteous', sans-serif", body: "'DM Sans', sans-serif", size: 0.72, weight: 700, label: "Vice Sunset" },
  site_christmas: { display: "'Fredoka', sans-serif", body: "'DM Sans', sans-serif", size: 0.72, weight: 700, label: "Holiday" },
};

export const DEFAULT_THEME = "site_default";
export const DEFAULT_BG = "bg_grid";

export const themeVariant = (id: string) =>
  id === DEFAULT_THEME ? 0 : [...id].reduce((a, ch) => (a * 31 + ch.charCodeAt(0)) % 9973, 7) % 4;

export const themeDef = (id: string, items: Array<{ id: string; theme?: ThemeDef }> = []): ThemeDef =>
  items.find((i) => i.id === id)?.theme || THEMES[id] || THEMES[DEFAULT_THEME];

const toRgb = (h: string): [number, number, number] => {
  const n = parseInt(h.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};
const toHex = (r: number[]) =>
  "#" + r.map((v) => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, "0")).join("");
const mix = (a: string, b: string, t: number) => {
  const x = toRgb(a);
  const y = toRgb(b);
  return toHex(x.map((v, i) => v + (y[i] - v) * t));
};
const lum = (h: string) => {
  const [r, g, b] = toRgb(h).map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a: string, b: string) => {
  const x = lum(a);
  const y = lum(b);
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
};
const ensure = (fg: string, bg: string, min: number) => {
  const target = lum(bg) > 0.4 ? "#000000" : "#ffffff";
  let out = fg;
  for (let t = 0.08; contrast(out, bg) < min && t <= 1; t += 0.08) out = mix(fg, target, t);
  return out;
};
const rgba = (h: string, a: number) => `rgba(${toRgb(h).join(",")},${a})`;

export function palette(def: ThemeDef, mode = "auto") {
  const [b0, f0, a1, a2, a3] = def.c;
  const nativeLight = lum(b0) > 0.4;
  const light = mode === "light" || (mode === "auto" && nativeLight);
  let bg = b0;
  let fg = f0;
  if (light !== nativeLight) {
    bg = light ? mix("#f7f6f1", a1, 0.07) : mix("#0b0b0d", a1, 0.05);
    fg = light ? mix(b0, "#0b0b0c", 0.55) : mix(b0, "#ffffff", 0.35);
  }
  fg = ensure(fg, bg, 8);
  const acc = [a1, a2, a3].map((a) => ensure(a, bg, light ? 4 : 3.5));
  return {
    light,
    native: light === nativeLight,
    bg,
    fg,
    lime: acc[0],
    magenta: acc[1],
    cyan: acc[2],
    surface: light ? mix(bg, "#ffffff", 0.55) : mix(bg, fg, 0.05),
    surface2: light ? mix(bg, fg, 0.06) : mix(bg, "#000000", 0.35),
    dim: ensure(mix(fg, bg, 0.2), bg, 6),
    faint: ensure(mix(fg, bg, 0.45), bg, 3.6),
    line: mix(fg, bg, 0.8),
    grid: rgba(acc[2], light ? 0.12 : 0.07),
  };
}

export function applyTheme(def: ThemeDef, mode: string, themeId?: string, bgId?: string) {
  const p = palette(def, mode);
  const s = document.documentElement.style;
  const vars: Record<string, string> = {
    black: p.bg,
    white: p.fg,
    border: p.fg,
    lime: p.lime,
    magenta: p.magenta,
    cyan: p.cyan,
    surface: p.surface,
    "surface-2": p.surface2,
    dim: p.dim,
    faint: p.faint,
    line: p.line,
    grid: p.grid,
  };
  Object.entries(vars).forEach(([k, v]) => s.setProperty(`--eb-${k}`, v));

  const font = themeId ? THEME_FONTS[themeId] : undefined;
  const bs = document.body.style;
  if (font) {
    bs.setProperty("--eb-font-display", font.display);
    bs.setProperty("--eb-font-body", font.body);
    bs.setProperty("--eb-display-size", String(font.size));
    bs.setProperty("--eb-display-weight", String(font.weight || 700));
    bs.setProperty("--eb-display-style", font.italic ? "italic" : "normal");
  } else {
    ["--eb-font-display", "--eb-font-body", "--eb-display-size", "--eb-display-weight", "--eb-display-style"].forEach((k) =>
      bs.removeProperty(k)
    );
  }
  const b = document.body.dataset;
  b.console = font ? "1" : "";
  b.bg = bgId || DEFAULT_BG;
  b.theme = themeId || DEFAULT_THEME;
  b.style = def.style || "neon";
  b.variant = String(def.v ?? themeVariant(themeId || DEFAULT_THEME));
  b.mode = p.native ? "native" : p.light ? "light" : "dark";
  b.scheme = p.light ? "light" : "dark";
}

function store<T>(initial: T) {
  let v = initial;
  const subs = new Set<() => void>();
  return {
    get: () => v,
    set: (n: T) => {
      v = n;
      subs.forEach((f) => f());
    },
    sub: (f: () => void) => {
      subs.add(f);
      return () => subs.delete(f);
    },
  };
}

const legacyLight = (() => {
  try {
    return JSON.parse(localStorage.getItem("eb_a11y") || "{}").light === "on";
  } catch {
    return false;
  }
})();

const modeStore = store<string>(localStorage.getItem("eb_mode") || (legacyLight ? "light" : "auto"));
const previewStore = store<string | null>(null);

export const setMode = (m: string) => {
  localStorage.setItem("eb_mode", m);
  modeStore.set(m);
};
export const useThemeMode = () => useSyncExternalStore(modeStore.sub, modeStore.get);
export const previewTheme = (id: string | null) => previewStore.set(id);
export const usePreview = () => useSyncExternalStore(previewStore.sub, previewStore.get);
