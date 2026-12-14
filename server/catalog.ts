export interface ThemeDef {
  style: string;
  c: [string, string, string, string, string]; // [bg, fg, accent1, accent2, accent3]
}

export interface CatalogItem {
  id: string;
  slot:
    | "bird"
    | "table"
    | "snake"
    | "paddle"
    | "site"
    | "bg"
    | "slope_ball"
    | "chess_board"
    | "pool_cue"
    | "pool_table"
    | "drag_car"
    | "bowling_ball"
    | "bowling_pins"
    | "golf_ball"
    | "golf_theme"
    | "golf_club"
    | "golf_trail"
    | "weapon_wrap"
    | "stumbl_skin"
    | "pinball_table"
    | "drag_livery"
    | "tetris_skin"
    | "ttt_skin"
    | "reaction_skin"
    | "whack_skin"
    | "minesweeper_skin"
    | "clicker_skin"
    | "battleships_skin"
    | "paint_frame";
  name: string;
  price: number | null;
  value: string;
  pattern: string;
  alt?: string;
  secret?: boolean;
  rarity?: "common" | "rare" | "epic" | "legendary" | "mythic";
  supply?: number | null;
  theme?: ThemeDef;
  crate_only?: boolean;
  diamond_exclusive?: boolean;
  level_exclusive?: boolean;
  unlock_level?: number;
  challenge_exclusive?: boolean;
  challenge_game?: string;
}

export interface AvatarCatalogItem {
  id: string;
  name: string;
  rarity: "common" | "rare" | "epic" | "legendary" | "mythic";
  free?: boolean;
  price_diamonds?: number;
}

export interface CrateDef {
  id: string;
  name: string;
  price: number;
  currency?: "coins" | "diamonds";
  pool?: "themes" | "motorsport" | "diamond";
  blurb: string;
  odds: Record<string, number>;
}

export const STORE_THEMES: Array<[string, string, string, number, [string, string, string, string, string]]> = [
  ["site_motorsport", "Motorsport", "motorsport", 2500, ["#0d0e11", "#f0f2f5", "#ff3c00", "#24e058", "#00d4ff"]],
  ["site_pitlane", "Pit Lane", "motorsport", 1800, ["#101214", "#eef0f3", "#ffd400", "#ff3c00", "#3fa9ff"]],
  ["site_crt_amber", "Amber CRT", "terminal", 700, ["#120a00", "#ffd9a0", "#ffb000", "#ff6a00", "#ffe08a"]],
  ["site_phosphor", "Green Phosphor", "terminal", 700, ["#020b05", "#c8ffd8", "#33ff66", "#00cc44", "#99ffbb"]],
  ["site_gameboy", "Pocket Pea", "pixel", 900, ["#0f380f", "#e0f8d0", "#9bbc0f", "#c4f0c2", "#8bac0f"]],
  ["site_arcade", "Coin-Op", "pixel", 1100, ["#0b0b1e", "#fdfdfd", "#ffde00", "#ff2a2a", "#2ad4ff"]],
  ["site_win98", "Silver 98", "win98", 1400, ["#c0c0c0", "#000000", "#000080", "#800080", "#008080"]],
  ["site_swiss", "Swiss Poster", "swiss", 1200, ["#f2efe6", "#111111", "#e30613", "#0047ab", "#111111"]],
  ["site_bauhaus", "Bauhaus", "swiss", 1200, ["#f5f0e1", "#1a1a1a", "#d92b2b", "#1f4fb0", "#c99a00"]],
  ["site_blueprint", "Blueprint", "blueprint", 1000, ["#0b2a5b", "#e6f0ff", "#7fd1ff", "#ffffff", "#ffd166"]],
  ["site_graph", "Graph Paper", "blueprint", 900, ["#f7f9fc", "#1b2b44", "#2563eb", "#e11d48", "#0e7490"]],
  ["site_bubbletea", "Bubble Tea", "pastel", 1000, ["#fff4e8", "#2b1d16", "#e0507a", "#2f9e57", "#2b7fa8"]],
  ["site_mintchoc", "Mint Choc", "pastel", 1000, ["#e6fff4", "#2a1a12", "#0f8f6e", "#6b3e26", "#c46a00"]],
  ["site_chrome", "Liquid Chrome", "chrome", 2000, ["#0e1014", "#eef2f7", "#c7d2e0", "#ff3db5", "#5ad1ff"]],
  ["site_y2kblue", "Y2K Ice Blue", "chrome", 1600, ["#06142b", "#e8f2ff", "#6fb6ff", "#c0f0ff", "#ff6ad5"]],
  ["site_aqua", "Aqua Bubble", "glass", 1500, ["#062a3a", "#e9fbff", "#46e0ff", "#7bffcf", "#b3f0ff"]],
  ["site_lavender", "Lavender Haze", "glass", 1300, ["#1a1530", "#f3eeff", "#c9a7ff", "#ff9ecd", "#9ad7ff"]],
  ["site_synth", "Synth Rider", "neon", 1100, ["#0d0221", "#fbe9ff", "#ff2a6d", "#05d9e8", "#f9c80e"]],
  ["site_toxic", "Toxic Spill", "neon", 800, ["#07100a", "#eaffe0", "#c6ff00", "#ff6b00", "#00ffa3"]],
  ["site_cherry", "Cherry Cola", "neon", 800, ["#1a0508", "#ffecee", "#ff2d55", "#ffb300", "#ff8fa3"]],
  ["site_cyberpunk", "Night City 2077", "neon", 2200, ["#080812", "#f8f9fa", "#fcee0a", "#00f0ff", "#ff003c"]],
  ["site_vice", "Vice", "neon", 1800, ["#130722", "#fff5f9", "#ff4da6", "#ffb347", "#00e5ff"]],
  ["site_emerald", "Emerald Mirage", "glass", 1400, ["#03170e", "#e8fff3", "#10b981", "#34d399", "#fbbf24"]],
  ["site_espresso", "Espresso Noir", "swiss", 1100, ["#16100c", "#f5ede2", "#d97706", "#b45309", "#fde68a"]],
  ["site_christmas", "Christmas Wonderland", "neon", 0, ["#07170f", "#fffdf7", "#ef4444", "#22c55e", "#facc15"]],
];

export const CRATE_THEMES: Record<
  "common" | "rare" | "epic" | "legendary" | "mythic",
  Array<[string, string, string, [string, string, string, string, string]]>
> = {
  common: [
    ["ltd_th_akiba", "Akihabara Neon", "neon", ["#0a0614", "#fdeeff", "#ff2fd6", "#00f0ff", "#fff200"]],
    ["ltd_th_miami", "Miami Nights", "neon", ["#120624", "#fff0fb", "#ff5fa2", "#2de2e6", "#fcd34d"]],
    ["ltd_th_lime", "Lime Soda", "neon", ["#071006", "#f2ffe8", "#a3ff12", "#12ffb0", "#ffe600"]],
    ["ltd_th_dosblue", "DOS Blue", "terminal", ["#0000aa", "#ffffff", "#ffff55", "#55ffff", "#ff55ff"]],
    ["ltd_th_c64", "Commodore", "pixel", ["#352879", "#e8e6ff", "#a8f07a", "#ff9a9a", "#9fd3e0"]],
    ["ltd_th_nes", "Console Grey", "pixel", ["#1d1d1d", "#f2f2f2", "#ff3344", "#bdbdbd", "#ffd23f"]],
    ["ltd_th_notebook", "School Notebook", "blueprint", ["#fbfaf4", "#1d2a3a", "#2f6fde", "#d6334f", "#1d8a5c"]],
    ["ltd_th_peach", "Peach Ring", "pastel", ["#fff1ea", "#33211a", "#d9542f", "#b7791f", "#2c7a73"]],
    ["ltd_th_sky", "Sky Day", "glass", ["#e8f6ff", "#0d2a3d", "#1475c2", "#00876b", "#5b4bd6"]],
    ["ltd_th_rust", "Rust Belt", "swiss", ["#efe6dc", "#1e1410", "#b5471b", "#2e5e4e", "#9a6b10"]],
    ["ltd_th_ocean", "Deep Ocean", "glass", ["#021526", "#e2f3ff", "#3ec1d3", "#7ae582", "#ffd166"]],
    ["ltd_th_forest", "Pine Forest", "neon", ["#06130c", "#e7f8ec", "#4ade80", "#facc15", "#38bdf8"]],
    ["ltd_th_slate", "Slate Office", "swiss", ["#1c2026", "#eef1f5", "#4f8cff", "#ff6b6b", "#ffd166"]],
    ["ltd_th_news", "Newsprint", "swiss", ["#f4f1ea", "#141414", "#141414", "#c8102e", "#555555"]],
    ["ltd_th_rally", "Rally Stage", "motorsport", ["#14110d", "#f4efe6", "#ffb100", "#e03a1e", "#4fc3f7"]],
  ],
  rare: [
    ["ltd_th_nurb", "Nurburgring Wet", "motorsport", ["#0b0f12", "#e9eef2", "#00d4ff", "#24e058", "#ffd400"]],
    ["ltd_th_gulf", "Gulf Livery", "motorsport", ["#0e1a24", "#f4f8fb", "#ff7a00", "#8fd3f4", "#ffffff"]],
    ["ltd_th_lemans", "Le Mans Night", "motorsport", ["#07080c", "#f1f1f1", "#ff2a2a", "#ffd000", "#3ad1ff"]],
    ["ltd_th_desk98", "Desktop 98", "win98", ["#c0c0c0", "#000000", "#000080", "#006b6b", "#800000"]],
    ["ltd_th_xp", "Bliss XP", "glass", ["#0a3d91", "#f3f8ff", "#5fdc5f", "#ffcc00", "#9dd3ff"]],
    ["ltd_th_vhs", "VHS Tape", "terminal", ["#0a0a12", "#f0f0ff", "#ff3366", "#33ffcc", "#ffee33"]],
    ["ltd_th_tokyo", "Tokyo Drift", "neon", ["#09070f", "#f7f2ff", "#ff3df2", "#3dffec", "#ffb03d"]],
    ["ltd_th_candy", "Candy Shop", "pastel", ["#fff0f6", "#2d1424", "#d61f7a", "#6a3de8", "#00806e"]],
    ["ltd_th_sakura", "Sakura", "pastel", ["#fff3f6", "#3a1f2b", "#c9306b", "#3f8f44", "#a8406a"]],
    ["ltd_th_cobalt", "Cobalt Draft", "blueprint", ["#0a1f44", "#dde9ff", "#5cc8ff", "#ffe066", "#ff7b9c"]],
    ["ltd_th_titan", "Titanium", "chrome", ["#16181d", "#eef0f3", "#aab4c3", "#4fd1c5", "#f6ad55"]],
    ["ltd_th_glacier", "Glacier Glass", "glass", ["#071a24", "#eafcff", "#8be9fd", "#c3f0ff", "#ff9ad5"]],
    ["ltd_th_mainframe", "Mainframe", "terminal", ["#0c0700", "#ffe8c2", "#ffa31a", "#ffd480", "#ff5e3a"]],
  ],
  epic: [
    ["ltd_th_cyber", "Cyberpunk Glitch", "neon", ["#0a0a0f", "#f5f5f5", "#fcee0a", "#ff003c", "#00f0ff"]],
    ["ltd_th_mall", "Mall Fountain", "chrome", ["#1b0b2e", "#ffeefe", "#ff9de2", "#7afcff", "#feff9c"]],
    ["ltd_th_circuit", "Circuit Board", "terminal", ["#03140b", "#d6ffe6", "#00ff88", "#ffcc00", "#00c2ff"]],
    ["ltd_th_dream", "Dreamcast Swirl", "glass", ["#f2f5f8", "#1a1f26", "#e25a00", "#1d5fe0", "#00877c"]],
    ["ltd_th_memphis", "Memphis '86", "pastel", ["#fff8e1", "#1a1a1a", "#e0225f", "#0083a3", "#b38600"]],
    ["ltd_th_sunset_drive", "Sunset Drive", "neon", ["#1c0920", "#ffe9dc", "#ff7a3d", "#ffd29e", "#7fe3ff"]],
    ["ltd_th_holo", "Hologram", "chrome", ["#0b0d18", "#f2f6ff", "#9ef0ff", "#ffa6f4", "#c3ff9e"]],
  ],
  legendary: [
    ["ltd_th_fm4", "FM4 Telemetry", "motorsport", ["#0b0c10", "#f0f2f5", "#ff3c00", "#24e058", "#00d4ff"]],
    ["ltd_th_gold24", "24K Chrome", "chrome", ["#120d02", "#fff6db", "#ffcc33", "#ffe9a3", "#ff8a00"]],
    ["ltd_th_station", "Deep Space Station", "blueprint", ["#02030a", "#e8ecff", "#8ab4ff", "#ff8adf", "#7affd4"]],
    ["ltd_th_noir", "Neon Noir", "neon", ["#050505", "#f5f5f5", "#ff0044", "#ffffff", "#00e5ff"]],
    ["ltd_th_kaiju", "Kaiju Arcade", "pixel", ["#0e0018", "#fff0ff", "#ff00e6", "#00ff9c", "#ffe100"]],
    ["ltd_th_aurora", "Aurora Glass", "glass", ["#03141c", "#e9fff8", "#45ff8f", "#7ad7ff", "#c79bff"]],
    ["ltd_th_silver", "Silver Surfer", "win98", ["#d4d0c8", "#000000", "#0a246a", "#5a3d8a", "#800000"]],
  ],
  mythic: [
    ["ltd_th_champion", "World Champion", "motorsport", ["#090909", "#ffffff", "#ffd700", "#ff2800", "#ffffff"]],
    ["ltd_th_source", "The Source", "terminal", ["#000000", "#d0ffd0", "#00ff41", "#ffffff", "#00c21d"]],
    ["ltd_th_prism", "Prism Break", "chrome", ["#07070c", "#ffffff", "#ff4fd8", "#4ff0ff", "#fff94f"]],
    ["ltd_th_founder", "Founder's Edition", "neon", ["#000000", "#ffffff", "#b6ff00", "#ff2fb9", "#00e5ff"]],
  ],
};

function patternForStyle(style: string): string {
  const map: Record<string, string> = {
    chrome: "chrome",
    glass: "chrome",
    pixel: "checker",
    terminal: "stripes",
    blueprint: "dots",
    motorsport: "stripes",
  };
  return map[style] || "solid";
}

export const LEGACY_STYLES: Record<string, string> = {
  site_default: "neon",
  site_mono: "terminal",
  site_vapor: "neon",
  site_matrix: "terminal",
  site_sunset: "neon",
  site_ice: "glass",
  site_bubblegum: "pastel",
  site_gold: "chrome",
  site_papaya: "motorsport",
  ltd_site_frutiger: "glass",
  ltd_site_wii: "glass",
  ltd_site_flat: "swiss",
  ltd_site_xbox: "chrome",
  ltd_site_playstation: "chrome",
  ltd_site_edward: "neon",
  ltd_site_diamond_prism: "chrome",
};

export function themeStyle(item: CatalogItem): string | undefined {
  return item.theme?.style || LEGACY_STYLES[item.id];
}

export const RARITY_ORDER = ["common", "rare", "epic", "legendary", "mythic"] as const;

const STORE_THEME_ITEMS: CatalogItem[] = STORE_THEMES.map(([id, name, style, price, c]) => ({
  id,
  slot: "site",
  name,
  price,
  value: c[2],
  alt: c[0],
  pattern: patternForStyle(style),
  theme: { style, c },
}));

const CRATE_THEME_ITEMS: CatalogItem[] = Object.entries(CRATE_THEMES).flatMap(([rarity, rows]) =>
  rows.map(([id, name, style, c]) => ({
    id,
    slot: "site" as const,
    name,
    price: null,
    rarity: rarity as CatalogItem["rarity"],
    supply: null,
    value: c[2],
    alt: c[0],
    pattern: patternForStyle(style),
    theme: { style, c },
    crate_only: true,
  }))
);

export const BASE_SHOP_ITEMS: CatalogItem[] = [
  // Flappy Bird Skins
  { id: "bird_default", slot: "bird", name: "Classic Yellow Bird", price: 0, value: "#ffd400", pattern: "solid" },
  { id: "bird_lime", slot: "bird", name: "Lime Bird", price: 150, value: "#b6ff00", pattern: "solid" },
  { id: "bird_magenta", slot: "bird", name: "Hot Magenta Bird", price: 150, value: "#ff2fb9", pattern: "solid" },
  { id: "bird_cyan", slot: "bird", name: "Cyber Cyan Bird", price: 300, value: "#00e5ff", pattern: "solid" },
  { id: "bird_chrome", slot: "bird", name: "Chrome Bird", price: 600, value: "#dfe3e8", pattern: "chrome", alt: "#8b94a3" },
  { id: "bird_gold", slot: "bird", name: "Solid Gold Bird", price: 1200, value: "#ffbf00", pattern: "chrome", alt: "#a06b00" },
  { id: "bird_stripe", slot: "bird", name: "Bee Stripes Bird", price: 400, value: "#ffd400", pattern: "stripes", alt: "#0a0a0b" },
  { id: "bird_checker", slot: "bird", name: "Checker Bird", price: 450, value: "#f4f4f0", pattern: "checker", alt: "#ff2fb9" },
  { id: "bird_camo", slot: "bird", name: "Camo Bird", price: 700, value: "#6f8f4a", pattern: "dots", alt: "#2f3d20" },
  { id: "bird_rainbow", slot: "bird", name: "Rainbow Bird", price: 1000, value: "#ff0066", pattern: "rainbow" },
  { id: "bird_galaxy", slot: "bird", name: "Galaxy Bird", price: 1400, value: "#2a1b5e", pattern: "stars", alt: "#ffffff" },

  // Roulette Tables
  { id: "table_default", slot: "table", name: "Classic Green Felt", price: 0, value: "#0f5132", pattern: "solid" },
  { id: "table_neon", slot: "table", name: "Neon Nights Felt", price: 250, value: "#1b0033", pattern: "solid" },
  { id: "table_chrome", slot: "table", name: "Chrome Deck Felt", price: 500, value: "#2b2f36", pattern: "chrome", alt: "#12141a" },
  { id: "table_carbon", slot: "table", name: "Carbon Fibre Felt", price: 700, value: "#17191d", pattern: "checker", alt: "#24272e" },
  { id: "table_felt", slot: "table", name: "Striped Casino Felt", price: 600, value: "#0c3d5c", pattern: "stripes", alt: "#082a3f" },
  { id: "table_gold", slot: "table", name: "High Roller Felt", price: 1500, value: "#3a2c00", pattern: "chrome", alt: "#ffbf00" },

  // Snake Skins
  { id: "snake_default", slot: "snake", name: "Lime Snake", price: 0, value: "#b6ff00", pattern: "solid" },
  { id: "snake_ice", slot: "snake", name: "Ice Snake", price: 200, value: "#8ad8ff", pattern: "solid" },
  { id: "snake_ember", slot: "snake", name: "Ember Snake", price: 400, value: "#ff6a2b", pattern: "solid" },
  { id: "snake_stripe", slot: "snake", name: "Viper Stripes Snake", price: 350, value: "#b6ff00", pattern: "stripes", alt: "#1d3300" },
  { id: "snake_checker", slot: "snake", name: "Checker Snake", price: 500, value: "#00e5ff", pattern: "checker", alt: "#0a0a0b" },
  { id: "snake_camo", slot: "snake", name: "Camo Snake", price: 650, value: "#6f8f4a", pattern: "dots", alt: "#2f3d20" },
  { id: "snake_rainbow", slot: "snake", name: "Rainbow Snake", price: 900, value: "#ff0066", pattern: "rainbow" },

  // Pong Paddles
  { id: "paddle_default", slot: "paddle", name: "White Paddle", price: 0, value: "#f4f4f0", pattern: "solid" },
  { id: "paddle_lime", slot: "paddle", name: "Lime Paddle", price: 150, value: "#b6ff00", pattern: "solid" },
  { id: "paddle_magenta", slot: "paddle", name: "Magenta Paddle", price: 150, value: "#ff2fb9", pattern: "solid" },
  { id: "paddle_stripe", slot: "paddle", name: "Striped Paddle", price: 300, value: "#f4f4f0", pattern: "stripes", alt: "#ff2fb9" },
  { id: "paddle_checker", slot: "paddle", name: "Checker Paddle", price: 400, value: "#ffd400", pattern: "checker", alt: "#0a0a0b" },
  { id: "paddle_rainbow", slot: "paddle", name: "Rainbow Paddle", price: 750, value: "#ff0066", pattern: "rainbow" },

  // 3D Slope Balls
  { id: "slope_ball_default", slot: "slope_ball", name: "OG Neon Ball", price: 0, value: "#00ff88", pattern: "solid" },
  { id: "slope_ball_crimson", slot: "slope_ball", name: "Crimson Core Ball", price: 350, value: "#ff2a55", pattern: "chrome", alt: "#4a0414" },
  { id: "slope_ball_gold", slot: "slope_ball", name: "24K Gold Sphere", price: 850, value: "#ffbf00", pattern: "chrome", alt: "#6e4e00" },
  { id: "slope_ball_plasma", slot: "slope_ball", name: "Plasma Orb", price: 1100, value: "#7a5cff", pattern: "rainbow" },

  // Chess Boards
  { id: "chess_board_default", slot: "chess_board", name: "Tournament Green Board", price: 0, value: "#769656", pattern: "checker", alt: "#eeeed2" },
  { id: "chess_board_walnut", slot: "chess_board", name: "Royal Walnut Board", price: 400, value: "#b58863", pattern: "checker", alt: "#f0d9b5" },
  { id: "chess_board_slate", slot: "chess_board", name: "Slate Pro Board", price: 550, value: "#4a5a6a", pattern: "checker", alt: "#ced6de" },
  { id: "chess_board_cyber", slot: "chess_board", name: "Cyber Grid Board", price: 750, value: "#0f172a", pattern: "checker", alt: "#00f0ff" },

  // Pool Cues
  { id: "pool_cue_default", slot: "pool_cue", name: "Classic Maple Cue", price: 0, value: "#d4a373", pattern: "solid", alt: "#5c3317" },
  { id: "pool_cue_carbon", slot: "pool_cue", name: "Carbon Pro Cue", price: 350, value: "#1f2937", pattern: "stripes", alt: "#00e5ff" },
  { id: "pool_cue_crimson", slot: "pool_cue", name: "Crimson Viper Cue", price: 500, value: "#dc2626", pattern: "chrome", alt: "#111111" },
  { id: "pool_cue_emerald", slot: "pool_cue", name: "Emerald Shark Cue", price: 650, value: "#10b981", pattern: "stripes", alt: "#064e3b" },
  { id: "pool_cue_gold", slot: "pool_cue", name: "24K Gold Cue", price: 1100, value: "#ffbf00", pattern: "chrome", alt: "#7a5c00" },
  { id: "pool_cue_plasma", slot: "pool_cue", name: "Neon Plasma Cue", price: 1400, value: "#ff2fb9", pattern: "rainbow", alt: "#00e5ff" },

  // Pool Tables / Board Themes
  { id: "pool_table_default", slot: "pool_table", name: "Tournament Blue Felt", price: 0, value: "#0d5c9c", pattern: "solid", alt: "#093d69" },
  { id: "pool_table_green", slot: "pool_table", name: "Classic Pub Green", price: 200, value: "#126b3a", pattern: "solid", alt: "#0b4725" },
  { id: "pool_table_burgundy", slot: "pool_table", name: "Royal Burgundy Felt", price: 450, value: "#78182a", pattern: "solid", alt: "#520e1b" },
  { id: "pool_table_charcoal", slot: "pool_table", name: "Pro Charcoal Slate", price: 600, value: "#232830", pattern: "checker", alt: "#161a20" },
  { id: "pool_table_neon", slot: "pool_table", name: "Cyber Neon Felt", price: 950, value: "#14082e", pattern: "stripes", alt: "#00e5ff" },
  { id: "pool_table_gold", slot: "pool_table", name: "High Roller Gold Trim", price: 1500, value: "#0a3622", pattern: "chrome", alt: "#ffbf00" },

  // 3D Bowling Balls (Solo & Multiplayer)
  { id: "bowling_ball_default", slot: "bowling_ball", name: "House Cobalt Ball", price: 0, value: "#38bdf8", pattern: "solid", alt: "#0284c7" },
  { id: "bowling_ball_crimson", slot: "bowling_ball", name: "Crimson Flame Ball", price: 250, value: "#ef4444", pattern: "chrome", alt: "#7f1d1d" },
  { id: "bowling_ball_lime", slot: "bowling_ball", name: "Toxic Lime Swirl", price: 350, value: "#84cc16", pattern: "stripes", alt: "#14532d" },
  { id: "bowling_ball_galaxy", slot: "bowling_ball", name: "Cosmic Nebula Ball", price: 700, value: "#6d28d9", pattern: "stars", alt: "#38bdf8" },
  { id: "bowling_ball_gold", slot: "bowling_ball", name: "24K Pro Gold Ball", price: 1100, value: "#f59e0b", pattern: "chrome", alt: "#fde047" },
  { id: "bowling_ball_prism", slot: "bowling_ball", name: "Prismatic Strike Ball", price: 1400, value: "#ff2fb9", pattern: "rainbow", alt: "#00e5ff" },

  // 3D Bowling Pins (Single Player)
  { id: "bowling_pins_default", slot: "bowling_pins", name: "Classic Maple & Red Pins", price: 0, value: "#fafaf7", pattern: "stripes", alt: "#dc2626" },
  { id: "bowling_pins_neon", slot: "bowling_pins", name: "Cyber Neon Pins", price: 450, value: "#0f172a", pattern: "stripes", alt: "#00e5ff" },
  { id: "bowling_pins_obsidian", slot: "bowling_pins", name: "Obsidian Magenta Pins", price: 750, value: "#18181b", pattern: "stripes", alt: "#ff2fb9" },
  { id: "bowling_pins_gold", slot: "bowling_pins", name: "Championship Gold Pins", price: 950, value: "#facc15", pattern: "chrome", alt: "#78350f" },

  // Golf Balls (Shared between Mini Golf & 3D Pro Golf — Solo & Multiplayer)
  { id: "golf_ball_default", slot: "golf_ball", name: "Tour Dimple White", price: 0, value: "#f8fafc", pattern: "solid", alt: "#0f172a" },
  { id: "golf_ball_neon", slot: "golf_ball", name: "Hi-Vis Volt Lime", price: 200, value: "#b6ff00", pattern: "solid", alt: "#14532d" },
  { id: "golf_ball_magenta", slot: "golf_ball", name: "Hyper Magenta Orb", price: 350, value: "#ff2fb9", pattern: "chrome", alt: "#ffffff" },
  { id: "golf_ball_sakura", slot: "golf_ball", name: "Tokyo Sakura Pearl", price: 500, value: "#fda4af", pattern: "dots", alt: "#fff1f2" },
  { id: "golf_ball_vice", slot: "golf_ball", name: "Vice Tour Chrome", price: 650, value: "#ff4da6", pattern: "stripes", alt: "#00e5ff" },
  { id: "golf_ball_gold", slot: "golf_ball", name: "Master Trophy Gold", price: 800, value: "#facc15", pattern: "chrome", alt: "#713f12" },
  { id: "golf_ball_galaxy", slot: "golf_ball", name: "Starlight Comet Ball", price: 950, value: "#312e81", pattern: "stars", alt: "#38bdf8" },
  { id: "golf_ball_rainbow", slot: "golf_ball", name: "Chroma Prism Ball", price: 1300, value: "#ff0066", pattern: "rainbow", alt: "#00e5ff" },

  // 3D Golf Custom Club Sets (Coins)
  { id: "golf_club_default", slot: "golf_club", name: "Classic Tour Steel Set", price: 0, value: "#cbd5e1", pattern: "solid", alt: "#1e293b" },
  { id: "golf_club_carbon", slot: "golf_club", name: "Stealth Carbon Blades", price: 450, value: "#18181b", pattern: "stripes", alt: "#38bdf8" },
  { id: "golf_club_heritage", slot: "golf_club", name: "Goodwood Heritage Hickory", price: 650, value: "#8b5a2b", pattern: "chrome", alt: "#166534" },
  { id: "golf_club_chrome", slot: "golf_club", name: "Mirror Titanium Pro", price: 850, value: "#f1f5f9", pattern: "chrome", alt: "#64748b" },
  { id: "golf_club_vice", slot: "golf_club", name: "Vice Sunset Tour Bag", price: 1100, value: "#ff4da6", pattern: "stripes", alt: "#00e5ff" },
  { id: "golf_club_papaya", slot: "golf_club", name: "McLaren Papaya Aero Set", price: 1250, value: "#ff8000", pattern: "chrome", alt: "#0090d0" },
  { id: "golf_club_gold", slot: "golf_club", name: "24K Championship Gold", price: 1450, value: "#fbbf24", pattern: "chrome", alt: "#78350f" },

  // 3D Golf Ball Trails (Coins)
  { id: "golf_trail_default", slot: "golf_trail", name: "Classic Aero Ribbon", price: 0, value: "#f8fafc", pattern: "solid", alt: "#94a3b8" },
  { id: "golf_trail_emerald", slot: "golf_trail", name: "Fairway Emerald Mist", price: 300, value: "#34d399", pattern: "solid", alt: "#065f46" },
  { id: "golf_trail_cyan", slot: "golf_trail", name: "Electric Tracer Cyan", price: 550, value: "#00e5ff", pattern: "chrome", alt: "#0284c7" },
  { id: "golf_trail_gold", slot: "golf_trail", name: "Golden Tour Comet", price: 750, value: "#fbbf24", pattern: "chrome", alt: "#f59e0b" },
  { id: "golf_trail_sakura", slot: "golf_trail", name: "Tokyo Blossom Petals", price: 900, value: "#ff8ad1", pattern: "dots", alt: "#fbcfe8" },
  { id: "golf_trail_vice", slot: "golf_trail", name: "Vice Neon Sunset", price: 1050, value: "#ff4da6", pattern: "stripes", alt: "#00e5ff" },
  { id: "golf_trail_rainbow", slot: "golf_trail", name: "Chroma Pro Spectrum", price: 1400, value: "#ff0066", pattern: "rainbow", alt: "#00e5ff" },

  // Mini Golf Course Decor Themes (Single Player)
  { id: "golf_theme_default", slot: "golf_theme", name: "Neon Links Turf", price: 0, value: "#0b2413", pattern: "stripes", alt: "#b6ff00" },
  { id: "golf_theme_sakura", slot: "golf_theme", name: "Cherry Blossom Garden", price: 550, value: "#162d24", pattern: "dots", alt: "#ff8ad1" },
  { id: "golf_theme_sunset", slot: "golf_theme", name: "Desert Canyon Resort", price: 650, value: "#683314", pattern: "stripes", alt: "#fbbf24" },
  { id: "golf_theme_frost", slot: "golf_theme", name: "Alpine Ice Glade", price: 800, value: "#0c2942", pattern: "chrome", alt: "#bae6fd" },
  { id: "golf_theme_royal", slot: "golf_theme", name: "Championship Emerald", price: 1000, value: "#064e3b", pattern: "checker", alt: "#facc15" },

  // Paintball Wraps (Applies to ALL markers in Offline & Online)
  { id: "wrap_default", slot: "weapon_wrap", name: "Factory Polymer Wrap", price: 0, value: "#2a2f3a", pattern: "solid", alt: "#141820" },
  { id: "wrap_carbon", slot: "weapon_wrap", name: "Stealth Carbon Wrap", price: 250, value: "#1e242b", pattern: "checker", alt: "#0b0e14" },
  { id: "wrap_arctic", slot: "weapon_wrap", name: "Arctic Camo Wrap", price: 350, value: "#e2e8f0", pattern: "dots", alt: "#64748b" },
  { id: "wrap_cobalt", slot: "weapon_wrap", name: "Cobalt Tiger Wrap", price: 450, value: "#0ea5e9", pattern: "stripes", alt: "#082f49" },
  { id: "wrap_emerald", slot: "weapon_wrap", name: "Venom Circuit Wrap", price: 500, value: "#22c55e", pattern: "dots", alt: "#052e16" },
  { id: "wrap_crimson", slot: "weapon_wrap", name: "Crimson Hazard Wrap", price: 600, value: "#ef4444", pattern: "stripes", alt: "#18181b" },
  { id: "wrap_sunset", slot: "weapon_wrap", name: "Sunset Chrome Wrap", price: 750, value: "#ff6a3d", pattern: "chrome", alt: "#7c2d12" },
  { id: "wrap_cyber", slot: "weapon_wrap", name: "Cyber Neon Grid Wrap", price: 950, value: "#00e5ff", pattern: "checker", alt: "#120424" },
  { id: "wrap_galaxy", slot: "weapon_wrap", name: "Deep Space Nebula Wrap", price: 1100, value: "#312e81", pattern: "stars", alt: "#38bdf8" },
  { id: "wrap_gold", slot: "weapon_wrap", name: "24K Solid Gold Wrap", price: 1200, value: "#fbbf24", pattern: "chrome", alt: "#78350f" },
  { id: "wrap_specialised", slot: "weapon_wrap", name: "Specialised Ops Red Wrap", price: 1400, value: "#dc2626", pattern: "chrome", alt: "#450a0a" },
  { id: "wrap_rainbow", slot: "weapon_wrap", name: "Chroma Reactive Wrap", price: 1600, value: "#ff0066", pattern: "rainbow", alt: "#00e5ff" },
  { id: "wrap_vice", slot: "weapon_wrap", name: "Vice Sunset Wrap", price: 850, value: "#ff4da6", pattern: "chrome", alt: "#00e5ff" },

  // Stumbl Rush Bean Skins (paid cosmetics + Custom Studio Pass)
  { id: "bean_bubblegum", slot: "stumbl_skin", name: "Bubblegum Bean", price: 0, value: "#ff2fb9", pattern: "solid", alt: "#fbcfe8" },
  { id: "bean_mint_propeller", slot: "stumbl_skin", name: "Mint Rookie Bean", price: 250, value: "#34d399", pattern: "dots", alt: "#ecfdf5" },
  { id: "bean_sunset_surfer", slot: "stumbl_skin", name: "Sunset Turbo Bean", price: 400, value: "#fb7185", pattern: "solid", alt: "#fde047" },
  { id: "bean_toxic_slime", slot: "stumbl_skin", name: "Toxic Slime Bean", price: 550, value: "#84cc16", pattern: "dots", alt: "#14532d" },
  { id: "bean_frost_yeti", slot: "stumbl_skin", name: "Frosty Yeti Bean", price: 700, value: "#e0f2fe", pattern: "chrome", alt: "#38bdf8" },
  { id: "bean_lava_demon", slot: "stumbl_skin", name: "Magma Imp Bean", price: 850, value: "#ef4444", pattern: "stripes", alt: "#fb923c" },
  { id: "bean_gentleman", slot: "stumbl_skin", name: "Sir Wobbly Bean", price: 950, value: "#1e293b", pattern: "stripes", alt: "#f8fafc" },
  { id: "bean_cyber_volt", slot: "stumbl_skin", name: "Cyber Volt Bean", price: 1100, value: "#06b6d4", pattern: "stripes", alt: "#b6ff00" },
  { id: "bean_galaxy_angel", slot: "stumbl_skin", name: "Starlight Halo Bean", price: 1400, value: "#6366f1", pattern: "stars", alt: "#e879f9" },
  { id: "bean_crown_royale", slot: "stumbl_skin", name: "Crown Champion Bean", price: 1800, value: "#f59e0b", pattern: "chrome", alt: "#fef08a" },
  { id: "bean_custom", slot: "stumbl_skin", name: "Custom Bean Studio Pass", price: 2200, value: "#a855f7", pattern: "rainbow", alt: "#22d3ee" },

  // Default Starter Cosmetics for New Per-Game Slots
  { id: "pinball_table_default", slot: "pinball_table", name: "Neon Cabinet Felt", price: 0, value: "#0d1326", pattern: "stripes", alt: "#00e5ff" },
  { id: "drag_livery_default", slot: "drag_livery", name: "Factory Drag Strip", price: 0, value: "#b6ff00", pattern: "stripes", alt: "#0d121c" },
  { id: "tetris_skin_default", slot: "tetris_skin", name: "Classic Matrix Well", price: 0, value: "#0c0e14", pattern: "checker", alt: "#00e5ff" },
  { id: "ttt_skin_default", slot: "ttt_skin", name: "Chalk & Neon Grid", price: 0, value: "#b6ff00", pattern: "solid", alt: "#ff2fb9" },
  { id: "reaction_skin_default", slot: "reaction_skin", name: "Standard Reflex Pad", price: 0, value: "#22c55e", pattern: "solid", alt: "#0b1410" },
  { id: "whack_skin_default", slot: "whack_skin", name: "Backyard Lawn Turf", price: 0, value: "#166534", pattern: "dots", alt: "#b6ff00" },
  { id: "minesweeper_skin_default", slot: "minesweeper_skin", name: "Steel Hazard Field", price: 0, value: "#334155", pattern: "checker", alt: "#94a3b8" },
  { id: "clicker_skin_default", slot: "clicker_skin", name: "Arcade Button Pad", price: 0, value: "#ff2fb9", pattern: "solid", alt: "#1e1b2e" },
  { id: "battleships_skin_default", slot: "battleships_skin", name: "Naval Sonar Grid", price: 0, value: "#0e7490", pattern: "checker", alt: "#38bdf8" },
  { id: "paint_frame_default", slot: "paint_frame", name: "Raw Studio Canvas", price: 0, value: "#2a2a2e", pattern: "solid", alt: "#f4f4f0" },

  // Whole-Site Themes
  { id: "site_default", slot: "site", name: "Default Y2K", price: 0, value: "#b6ff00", pattern: "solid" },
  { id: "site_mono", slot: "site", name: "Mono Terminal", price: 400, value: "#45ff8f", pattern: "solid" },
  { id: "site_vapor", slot: "site", name: "Vapourwave", price: 600, value: "#ff71ce", pattern: "solid" },
  { id: "site_matrix", slot: "site", name: "Matrix Green", price: 600, value: "#00ff41", pattern: "solid" },
  { id: "site_sunset", slot: "site", name: "Sunset Arcade", price: 800, value: "#ff8a3d", pattern: "solid" },
  { id: "site_ice", slot: "site", name: "Ice Cold", price: 800, value: "#7ae7ff", pattern: "solid" },
  { id: "site_bubblegum", slot: "site", name: "Bubblegum", price: 1000, value: "#ff4fa3", pattern: "solid" },
  { id: "site_gold", slot: "site", name: "Gold Plated", price: 1600, value: "#ffbf00", pattern: "chrome", alt: "#7a5c00" },
  { id: "site_papaya", slot: "site", name: "Papaya McLaren", price: 0, value: "#ff8000", pattern: "chrome", alt: "#0090d0", secret: true },

  // Site Backgrounds
  { id: "bg_grid", slot: "bg", name: "Classic Grid", price: 0, value: "#00e5ff", pattern: "solid" },
  { id: "bg_plain", slot: "bg", name: "Plain Black", price: 100, value: "#0a0a0b", pattern: "solid" },
  { id: "bg_dots", slot: "bg", name: "Dot Matrix", price: 250, value: "#00e5ff", pattern: "dots", alt: "#0a0a0b" },
  { id: "bg_scanlines", slot: "bg", name: "CRT Scanlines", price: 350, value: "#f4f4f0", pattern: "stripes", alt: "#0a0a0b" },
  { id: "bg_checker", slot: "bg", name: "Checkerboard", price: 450, value: "#17171a", pattern: "checker", alt: "#0a0a0b" },
  { id: "bg_stars", slot: "bg", name: "Starfield", price: 600, value: "#0b1020", pattern: "stars", alt: "#ffffff" },
  { id: "bg_retro_grid", slot: "bg", name: "Synth Horizon Grid", price: 750, value: "#ff2fb9", pattern: "stripes", alt: "#120424" },
  { id: "bg_carbon", slot: "bg", name: "Carbon Weave", price: 800, value: "#1c2026", pattern: "checker", alt: "#090b0e" },
  { id: "bg_circuit", slot: "bg", name: "PCB Circuitry", price: 900, value: "#00ff88", pattern: "dots", alt: "#02120a" },
  ...STORE_THEME_ITEMS,
];

export const CRATE_ITEMS: CatalogItem[] = [
  { id: "ltd_bird_bubble", slot: "bird", name: "Bubble Bird", price: null, rarity: "common", supply: null, value: "#7ae7ff", pattern: "dots", alt: "#0b3b4a", crate_only: true },
  { id: "ltd_snake_worm", slot: "snake", name: "Neon Worm", price: null, rarity: "common", supply: null, value: "#ff71ce", pattern: "solid", crate_only: true },
  { id: "ltd_paddle_glow", slot: "paddle", name: "Glowstick Paddle", price: null, rarity: "common", supply: null, value: "#45ff8f", pattern: "stripes", alt: "#073b22", crate_only: true },
  { id: "ltd_table_arcade", slot: "table", name: "Arcade Carpet Felt", price: null, rarity: "common", supply: null, value: "#1b0033", pattern: "dots", alt: "#ff2fb9", crate_only: true },

  { id: "ltd_site_frutiger", slot: "site", name: "Frutiger Aero", price: null, rarity: "rare", supply: null, value: "#7ae7ff", pattern: "chrome", alt: "#b6ff00", crate_only: true },
  { id: "ltd_bird_ufo", slot: "bird", name: "UFO Bird", price: null, rarity: "rare", supply: null, value: "#2a1b5e", pattern: "stars", alt: "#00e5ff", crate_only: true },
  { id: "ltd_snake_tiger", slot: "snake", name: "Tiger Snake", price: null, rarity: "rare", supply: null, value: "#ffbf00", pattern: "stripes", alt: "#1a1200", crate_only: true },
  { id: "ltd_table_velvet", slot: "table", name: "Velvet Rope Felt", price: null, rarity: "rare", supply: null, value: "#4a0d24", pattern: "stripes", alt: "#2a0715", crate_only: true },

  { id: "ltd_site_wii", slot: "site", name: "Wii Menu White", price: null, rarity: "epic", supply: null, value: "#f4f4f0", pattern: "chrome", alt: "#9fd6ff", crate_only: true },
  { id: "ltd_site_flat", slot: "site", name: "Modern Flat", price: null, rarity: "epic", supply: null, value: "#2d7ff9", pattern: "solid", crate_only: true },
  { id: "ltd_bird_diamond", slot: "bird", name: "Diamond Bird", price: null, rarity: "epic", supply: null, value: "#dff6ff", pattern: "chrome", alt: "#69b7d6", crate_only: true, diamond_exclusive: true },
  { id: "ltd_bg_aurora", slot: "bg", name: "Aurora Sky", price: null, rarity: "epic", supply: null, value: "#06121f", pattern: "stars", alt: "#45ff8f", crate_only: true },

  { id: "ltd_site_xbox", slot: "site", name: "Xbox Green", price: null, rarity: "legendary", supply: null, value: "#107c10", pattern: "chrome", alt: "#062f06", crate_only: true },
  { id: "ltd_site_playstation", slot: "site", name: "PlayStation Blue", price: null, rarity: "legendary", supply: null, value: "#0070d1", pattern: "chrome", alt: "#00214d", crate_only: true },
  { id: "ltd_snake_chrome", slot: "snake", name: "Chrome Serpent", price: null, rarity: "legendary", supply: null, value: "#dfe3e8", pattern: "chrome", alt: "#6a7484", crate_only: true },
  { id: "ltd_bg_static", slot: "bg", name: "TV Static", price: null, rarity: "legendary", supply: null, value: "#101014", pattern: "checker", alt: "#2a2a33", crate_only: true },

  { id: "ltd_site_edward", slot: "site", name: "Edward's Own", price: null, rarity: "mythic", supply: null, value: "#ff0066", pattern: "rainbow", crate_only: true },
  { id: "ltd_bird_void", slot: "bird", name: "Void Bird", price: null, rarity: "mythic", supply: null, value: "#05050a", pattern: "stars", alt: "#ff2fb9", crate_only: true },
  { id: "ltd_table_obsidian", slot: "table", name: "Obsidian Royale Felt", price: null, rarity: "mythic", supply: null, value: "#0c0c10", pattern: "chrome", alt: "#ffbf00", crate_only: true },
  { id: "ltd_pool_cue_void", slot: "pool_cue", name: "Void Star Cue", price: null, rarity: "epic", supply: null, value: "#1e1b4b", pattern: "stars", alt: "#38bdf8", crate_only: true },
  { id: "ltd_pool_table_obsidian", slot: "pool_table", name: "Obsidian Baize Table", price: null, rarity: "legendary", supply: null, value: "#0b0d14", pattern: "chrome", alt: "#ff2fb9", crate_only: true },

  // Diamond Vault Exclusives (Special high-tier cosmetics unlocked via Diamonds!)
  {
    id: "ltd_diamond_slope_prism",
    slot: "slope_ball",
    name: "Diamond Prism Orb",
    price: null,
    rarity: "epic",
    supply: null,
    value: "#a5f3fc",
    pattern: "chrome",
    alt: "#0284c7",
    crate_only: true,
    diamond_exclusive: true,
  },
  {
    id: "ltd_diamond_chess_crystal",
    slot: "chess_board",
    name: "Crystal Ice Chessboard",
    price: null,
    rarity: "epic",
    supply: null,
    value: "#0ea5e9",
    pattern: "checker",
    alt: "#e0f2fe",
    crate_only: true,
    diamond_exclusive: true,
  },
  {
    id: "ltd_diamond_snake",
    slot: "snake",
    name: "Diamondback Viper",
    price: null,
    rarity: "legendary",
    supply: null,
    value: "#67e8f9",
    pattern: "chrome",
    alt: "#0e7490",
    crate_only: true,
    diamond_exclusive: true,
  },
  {
    id: "ltd_diamond_paddle",
    slot: "paddle",
    name: "Sapphire Laser Paddle",
    price: null,
    rarity: "legendary",
    supply: null,
    value: "#38bdf8",
    pattern: "stripes",
    alt: "#ffffff",
    crate_only: true,
    diamond_exclusive: true,
  },
  {
    id: "ltd_site_diamond_prism",
    slot: "site",
    name: "Diamond Crown Edition",
    price: null,
    rarity: "mythic",
    supply: null,
    value: "#38bdf8",
    pattern: "chrome",
    alt: "#020617",
    theme: { style: "chrome", c: ["#030712", "#f0f9ff", "#38bdf8", "#a855f7", "#fef08a"] },
    crate_only: true,
    diamond_exclusive: true,
  },
  {
    id: "ltd_site_xbox360",
    slot: "site",
    name: "Xbox 360 Blades",
    price: null,
    rarity: "legendary",
    supply: null,
    value: "#84cc16",
    pattern: "chrome",
    alt: "#e2e8f0",
    theme: { style: "chrome", c: ["#0a160c", "#f3fff5", "#84cc16", "#38bdf8", "#e2e8f0"] },
    crate_only: true,
    diamond_exclusive: true,
  },
  {
    id: "ltd_site_prism_flux",
    slot: "site",
    name: "Prismatic Flux (Animated)",
    price: null,
    rarity: "mythic",
    supply: null,
    value: "#ff4fd8",
    pattern: "rainbow",
    alt: "#070514",
    theme: { style: "chrome", c: ["#070514", "#ffffff", "#ff4fd8", "#00f0ff", "#fde047"] },
    crate_only: true,
    diamond_exclusive: true,
  },
  {
    id: "ltd_site_cyber_holo",
    slot: "site",
    name: "Cyber Holo Matrix (Animated)",
    price: null,
    rarity: "legendary",
    supply: null,
    value: "#00f0ff",
    pattern: "stripes",
    alt: "#040b18",
    theme: { style: "neon", c: ["#040b18", "#e0f7ff", "#00f0ff", "#7c3aed", "#38bdf8"] },
    crate_only: true,
    diamond_exclusive: true,
  },
  {
    id: "ltd_site_nebula_drift",
    slot: "site",
    name: "Singularity Vortex (Animated)",
    price: null,
    rarity: "mythic",
    supply: null,
    value: "#c084fc",
    pattern: "stars",
    alt: "#050212",
    theme: { style: "glass", c: ["#050212", "#f5f3ff", "#c084fc", "#38bdf8", "#f472b6"] },
    crate_only: true,
    diamond_exclusive: true,
  },
  {
    id: "ltd_site_liquid_chrome",
    slot: "site",
    name: "Liquid Mercury (Animated)",
    price: null,
    rarity: "legendary",
    supply: null,
    value: "#e2e8f0",
    pattern: "chrome",
    alt: "#0c0f16",
    theme: { style: "chrome", c: ["#0c0f16", "#f8fafc", "#e2e8f0", "#38bdf8", "#94a3b8"] },
    crate_only: true,
    diamond_exclusive: true,
  },
  {
    id: "ltd_bg_diamond_Matrix",
    slot: "bg",
    name: "Diamond Starfield",
    price: null,
    rarity: "mythic",
    supply: null,
    value: "#38bdf8",
    pattern: "stars",
    alt: "#ffffff",
    crate_only: true,
    diamond_exclusive: true,
  },
  {
    id: "ltd_diamond_pool_cue",
    slot: "pool_cue",
    name: "Diamond Prism Cue",
    price: null,
    rarity: "legendary",
    supply: null,
    value: "#7dd3fc",
    pattern: "chrome",
    alt: "#0369a1",
    crate_only: true,
    diamond_exclusive: true,
  },
  {
    id: "ltd_diamond_pool_table",
    slot: "pool_table",
    name: "Diamond Ice Pool Table",
    price: null,
    rarity: "epic",
    supply: null,
    value: "#0369a1",
    pattern: "chrome",
    alt: "#bae6fd",
    crate_only: true,
    diamond_exclusive: true,
  },
  {
    id: "ltd_diamond_bowling_ball",
    slot: "bowling_ball",
    name: "Crystal Diamond Bowling Ball",
    price: null,
    rarity: "legendary",
    supply: null,
    value: "#7dd3fc",
    pattern: "chrome",
    alt: "#e0f2fe",
    crate_only: true,
    diamond_exclusive: true,
  },
  {
    id: "ltd_diamond_bowling_pins",
    slot: "bowling_pins",
    name: "Sapphire Ice Pins",
    price: null,
    rarity: "epic",
    supply: null,
    value: "#e0f2fe",
    pattern: "chrome",
    alt: "#0284c7",
    crate_only: true,
    diamond_exclusive: true,
  },
  {
    id: "ltd_diamond_golf_ball",
    slot: "golf_ball",
    name: "Faceted Diamond Golf Ball",
    price: null,
    rarity: "legendary",
    supply: null,
    value: "#67e8f9",
    pattern: "chrome",
    alt: "#ffffff",
    crate_only: true,
    diamond_exclusive: true,
  },
  {
    id: "ltd_diamond_golf_theme",
    slot: "golf_theme",
    name: "Crystal Sky Course Decor",
    price: null,
    rarity: "mythic",
    supply: null,
    value: "#082f49",
    pattern: "chrome",
    alt: "#38bdf8",
    crate_only: true,
    diamond_exclusive: true,
  },
  {
    id: "ltd_wrap_void",
    slot: "weapon_wrap",
    name: "Void Starfire Wrap",
    price: null,
    rarity: "epic",
    supply: null,
    value: "#1e1b4b",
    pattern: "stars",
    alt: "#ff2fb9",
    crate_only: true,
  },
  {
    id: "ltd_diamond_wrap_prism",
    slot: "weapon_wrap",
    name: "Diamond Prism Paintball Wrap",
    price: null,
    rarity: "mythic",
    supply: null,
    value: "#67e8f9",
    pattern: "chrome",
    alt: "#0c4a6e",
    crate_only: true,
    diamond_exclusive: true,
  },
  ...CRATE_THEME_ITEMS,
];

export const LEVEL_EXCLUSIVE_ITEMS: CatalogItem[] = [
  {
    id: "lvl_site_rookie",
    slot: "site",
    name: "Level 5: Rookie Glow",
    price: null,
    value: "#b6ff00",
    pattern: "solid",
    alt: "#0a0e14",
    theme: { style: "neon", c: ["#0a0e14", "#f4f9f0", "#b6ff00", "#00e5ff", "#7cffb2"] },
    level_exclusive: true,
    unlock_level: 5,
  },
  {
    id: "lvl_slope_hyperion",
    slot: "slope_ball",
    name: "Level 10: Hyperion Core",
    price: null,
    value: "#38bdf8",
    pattern: "chrome",
    alt: "#082f49",
    level_exclusive: true,
    unlock_level: 10,
  },
  {
    id: "lvl_site_horizon",
    slot: "site",
    name: "Level 15: Arcade Horizon",
    price: null,
    value: "#ff3d9a",
    pattern: "stripes",
    alt: "#140621",
    theme: { style: "neon", c: ["#140621", "#fff0fa", "#ff3d9a", "#00f0ff", "#ffd166"] },
    level_exclusive: true,
    unlock_level: 15,
  },
  {
    id: "lvl_pool_cue_shadow",
    slot: "pool_cue",
    name: "Level 25: Midnight Obsidian Cue",
    price: null,
    value: "#1e293b",
    pattern: "chrome",
    alt: "#38bdf8",
    level_exclusive: true,
    unlock_level: 25,
  },
  {
    id: "lvl_site_overdrive",
    slot: "site",
    name: "Level 40: Cobalt Overdrive",
    price: null,
    value: "#00e5ff",
    pattern: "chrome",
    alt: "#061224",
    theme: { style: "motorsport", c: ["#061224", "#ecf6ff", "#00e5ff", "#b6ff00", "#4f8cff"] },
    level_exclusive: true,
    unlock_level: 40,
  },
  {
    id: "lvl_pool_table_amethyst",
    slot: "pool_table",
    name: "Level 60: Royal Amethyst Table",
    price: null,
    value: "#3b0764",
    pattern: "chrome",
    alt: "#d8b4fe",
    level_exclusive: true,
    unlock_level: 60,
  },
  {
    id: "lvl_site_solar",
    slot: "site",
    name: "Level 75: Solar Flare",
    price: null,
    value: "#ffbf00",
    pattern: "chrome",
    alt: "#160c02",
    theme: { style: "chrome", c: ["#160c02", "#fff7e0", "#ffbf00", "#ff5a00", "#ffe89a"] },
    level_exclusive: true,
    unlock_level: 75,
  },
  {
    id: "lvl_site_century",
    slot: "site",
    name: "Level 100: Century Crimson",
    price: null,
    value: "#ff1e42",
    pattern: "chrome",
    alt: "#120408",
    theme: { style: "chrome", c: ["#120408", "#fff0f3", "#ff1e42", "#ffbf00", "#ff758f"] },
    level_exclusive: true,
    unlock_level: 100,
  },
  {
    id: "lvl_site_astral",
    slot: "site",
    name: "Level 150: Astral Void",
    price: null,
    value: "#a855f7",
    pattern: "stars",
    alt: "#080416",
    theme: { style: "glass", c: ["#080416", "#f3e8ff", "#a855f7", "#38bdf8", "#f0abfc"] },
    level_exclusive: true,
    unlock_level: 150,
  },
  {
    id: "lvl_site_prism",
    slot: "site",
    name: "Level 200: Mythic Prism",
    price: null,
    value: "#ff4fd8",
    pattern: "rainbow",
    alt: "#07070c",
    theme: { style: "chrome", c: ["#07070c", "#ffffff", "#ff4fd8", "#00f0ff", "#ffe14f"] },
    level_exclusive: true,
    unlock_level: 200,
  },
  {
    id: "lvl_site_inferno",
    slot: "site",
    name: "Level 300: Eternal Inferno",
    price: null,
    value: "#c084fc",
    pattern: "stars",
    alt: "#0a0214",
    theme: { style: "neon", c: ["#0a0214", "#f5e8ff", "#c084fc", "#ff6b00", "#e879f9"] },
    level_exclusive: true,
    unlock_level: 300,
  },
  {
    id: "lvl_chess_obsidian",
    slot: "chess_board",
    name: "Level 250: Obsidian Crown Board",
    price: null,
    value: "#18181b",
    pattern: "checker",
    alt: "#facc15",
    level_exclusive: true,
    unlock_level: 250,
  },
  {
    id: "lvl_bg_nebula",
    slot: "bg",
    name: "Level 350: Nebula Pulse",
    price: null,
    value: "#0b041c",
    pattern: "stars",
    alt: "#38bdf8",
    level_exclusive: true,
    unlock_level: 350,
  },
  {
    id: "lvl_site_celestial",
    slot: "site",
    name: "Level 400: Celestial Dawn",
    price: null,
    value: "#38bdf8",
    pattern: "chrome",
    alt: "#040b18",
    theme: { style: "chrome", c: ["#040b18", "#f0f9ff", "#38bdf8", "#facc15", "#a5f3fc"] },
    level_exclusive: true,
    unlock_level: 400,
  },
  {
    id: "lvl_slope_quantum",
    slot: "slope_ball",
    name: "Level 450: Quantum Hypercore",
    price: null,
    value: "#00f5d4",
    pattern: "rainbow",
    alt: "#14052b",
    level_exclusive: true,
    unlock_level: 450,
  },
  {
    id: "lvl_site_immortal",
    slot: "site",
    name: "Level 500: Immortal 500",
    price: null,
    value: "#fde047",
    pattern: "chrome",
    alt: "#05040a",
    theme: { style: "chrome", c: ["#05040a", "#ffffff", "#fde047", "#38bdf8", "#ff2fb9"] },
    level_exclusive: true,
    unlock_level: 500,
  },
];

export const CHALLENGE_EXCLUSIVE_ITEMS: CatalogItem[] = [
  // 1. Stumbl Rush
  { id: "chal_stumbl_comet", slot: "stumbl_skin", name: "Comet Dash Bean", price: null, value: "#38bdf8", pattern: "stars", alt: "#0284c7", challenge_exclusive: true, challenge_game: "stumbl" },
  { id: "chal_stumbl_champion", slot: "stumbl_skin", name: "Trophy Crown Bean", price: null, value: "#facc15", pattern: "chrome", alt: "#b6ff00", challenge_exclusive: true, challenge_game: "stumbl" },

  // 2. Chess
  { id: "chal_chess_marble", slot: "chess_board", name: "Grandmaster Ivory & Obsidian", price: null, value: "#1e1b24", pattern: "checker", alt: "#f5e6c8", challenge_exclusive: true, challenge_game: "chess" },
  { id: "chal_chess_imperial", slot: "chess_board", name: "Imperial Emerald & Brass", price: null, value: "#064e3b", pattern: "checker", alt: "#fde68a", challenge_exclusive: true, challenge_game: "chess" },

  // 3. Paintball 3D (royale3d)
  { id: "chal_wrap_splatter", slot: "weapon_wrap", name: "Champion Splatter Wrap", price: null, value: "#ff2fb9", pattern: "dots", alt: "#b6ff00", challenge_exclusive: true, challenge_game: "royale3d" },
  { id: "chal_wrap_apex", slot: "weapon_wrap", name: "Apex Arena Hologram", price: null, value: "#00e5ff", pattern: "rainbow", alt: "#111827", challenge_exclusive: true, challenge_game: "royale3d" },

  // 4. 8-Ball Pool
  { id: "chal_pool_cue_shark", slot: "pool_cue", name: "Master Break Carbon Cue", price: null, value: "#00e5ff", pattern: "stripes", alt: "#0f172a", challenge_exclusive: true, challenge_game: "pool" },
  { id: "chal_pool_table_midnight", slot: "pool_table", name: "Velvet Midnight Hustler Felt", price: null, value: "#17112e", pattern: "chrome", alt: "#facc15", challenge_exclusive: true, challenge_game: "pool" },

  // 5. Pinball
  { id: "chal_pinball_vapor", slot: "pinball_table", name: "Synthwave Sunset Cabinet", price: null, value: "#2a0944", pattern: "stripes", alt: "#ff2fb9", challenge_exclusive: true, challenge_game: "pinball" },
  { id: "chal_pinball_gold", slot: "pinball_table", name: "24K Wizard Mode Table", price: null, value: "#141106", pattern: "chrome", alt: "#facc15", challenge_exclusive: true, challenge_game: "pinball" },

  // 6. Drag Race
  { id: "chal_drag_turbo", slot: "drag_livery", name: "Nitrous Carbon Telemetry", price: null, value: "#00e5ff", pattern: "stripes", alt: "#18181b", challenge_exclusive: true, challenge_game: "dragrace" },
  { id: "chal_drag_gold", slot: "drag_livery", name: "Top Fuel Gold Stripes", price: null, value: "#facc15", pattern: "chrome", alt: "#ef4444", challenge_exclusive: true, challenge_game: "dragrace" },

  // 7. 3D Slope
  { id: "chal_slope_plasma", slot: "slope_ball", name: "Plasma Core Reactor", price: null, value: "#00f0ff", pattern: "chrome", alt: "#ff2fb9", challenge_exclusive: true, challenge_game: "slope" },
  { id: "chal_slope_nova", slot: "slope_ball", name: "Supernova Astral Orb", price: null, value: "#fde047", pattern: "stars", alt: "#7c3aed", challenge_exclusive: true, challenge_game: "slope" },

  // 8. Tetris
  { id: "chal_tetris_cyber", slot: "tetris_skin", name: "Cyber Grid Matrix Well", price: null, value: "#081426", pattern: "checker", alt: "#38bdf8", challenge_exclusive: true, challenge_game: "tetris" },
  { id: "chal_tetris_holo", slot: "tetris_skin", name: "Holoprism Arcade Well", price: null, value: "#1a0826", pattern: "rainbow", alt: "#ff2fb9", challenge_exclusive: true, challenge_game: "tetris" },

  // 9. Noughts & Crosses (ttt)
  { id: "chal_ttt_neon", slot: "ttt_skin", name: "Laser Duel Glow Set", price: null, value: "#00e5ff", pattern: "stripes", alt: "#ff2fb9", challenge_exclusive: true, challenge_game: "ttt" },
  { id: "chal_ttt_royal", slot: "ttt_skin", name: "Gilded Crown Grid", price: null, value: "#facc15", pattern: "chrome", alt: "#a855f7", challenge_exclusive: true, challenge_game: "ttt" },

  // 10. Snake
  { id: "chal_snake_venom", slot: "snake", name: "Cyber Venom Viper", price: null, value: "#b6ff00", pattern: "dots", alt: "#064e3b", challenge_exclusive: true, challenge_game: "snake" },
  { id: "chal_snake_dragon", slot: "snake", name: "Solar Dragon Scale", price: null, value: "#f97316", pattern: "stripes", alt: "#fde047", challenge_exclusive: true, challenge_game: "snake" },

  // 11. Flappy Bird
  { id: "chal_bird_phoenix", slot: "bird", name: "Blaze Phoenix Bird", price: null, value: "#ff5a3d", pattern: "chrome", alt: "#fde047", challenge_exclusive: true, challenge_game: "flappy" },
  { id: "chal_bird_astro", slot: "bird", name: "Astral Jet Falcon", price: null, value: "#38bdf8", pattern: "stars", alt: "#e0f2fe", challenge_exclusive: true, challenge_game: "flappy" },

  // 12. Pong
  { id: "chal_paddle_laser", slot: "paddle", name: "Cobalt Pulse Blade", price: null, value: "#00e5ff", pattern: "chrome", alt: "#ffffff", challenge_exclusive: true, challenge_game: "pong" },
  { id: "chal_paddle_overdrive", slot: "paddle", name: "Hyperdrive Rainbow Bar", price: null, value: "#ff2fb9", pattern: "rainbow", alt: "#b6ff00", challenge_exclusive: true, challenge_game: "pong" },

  // 13. 3D Golf (golf3d)
  { id: "chal_golf3d_club_pro", slot: "golf_club", name: "Tour Emerald Carbon Driver", price: null, value: "#10b981", pattern: "chrome", alt: "#064e3b", challenge_exclusive: true, challenge_game: "golf3d" },
  { id: "chal_golf3d_trail_comet", slot: "golf_trail", name: "Solar Flare Ion Trail", price: null, value: "#f97316", pattern: "stars", alt: "#fde047", challenge_exclusive: true, challenge_game: "golf3d" },

  // 14. Mini Golf (golf)
  { id: "chal_golf_ball_emerald", slot: "golf_ball", name: "Eagle Eye Emerald Sphere", price: null, value: "#10b981", pattern: "chrome", alt: "#ecfdf5", challenge_exclusive: true, challenge_game: "golf" },
  { id: "chal_golf_theme_night", slot: "golf_theme", name: "Midnight Neon Fairway", price: null, value: "#0b1120", pattern: "stripes", alt: "#00e5ff", challenge_exclusive: true, challenge_game: "golf" },

  // 15. 3D Bowling (bowling)
  { id: "chal_bowling_ball_magma", slot: "bowling_ball", name: "Molten Core Strike Ball", price: null, value: "#ea580c", pattern: "chrome", alt: "#fde047", challenge_exclusive: true, challenge_game: "bowling" },
  { id: "chal_bowling_pins_star", slot: "bowling_pins", name: "Starlight Kingpin Set", price: null, value: "#1e1b4b", pattern: "stars", alt: "#facc15", challenge_exclusive: true, challenge_game: "bowling" },

  // 16. Reaction Test
  { id: "chal_reaction_bolt", slot: "reaction_skin", name: "Hypervolt Reflex Pad", price: null, value: "#00e5ff", pattern: "stripes", alt: "#082f49", challenge_exclusive: true, challenge_game: "reaction" },
  { id: "chal_reaction_quantum", slot: "reaction_skin", name: "Zero-Latency Plasma Pad", price: null, value: "#ff2fb9", pattern: "rainbow", alt: "#180624", challenge_exclusive: true, challenge_game: "reaction" },

  // 17. Whack-a-Mole
  { id: "chal_whack_cyber", slot: "whack_skin", name: "Neon Arcade Bopper Lawn", price: null, value: "#14102b", pattern: "checker", alt: "#00e5ff", challenge_exclusive: true, challenge_game: "whack" },
  { id: "chal_whack_gold", slot: "whack_skin", name: "Golden Mallet Meadow", price: null, value: "#2c1e05", pattern: "chrome", alt: "#facc15", challenge_exclusive: true, challenge_game: "whack" },

  // 18. Minesweeper
  { id: "chal_mine_radar", slot: "minesweeper_skin", name: "Tactical Night-Vision Grid", price: null, value: "#052e16", pattern: "checker", alt: "#4ade80", challenge_exclusive: true, challenge_game: "minesweeper" },
  { id: "chal_mine_hazard", slot: "minesweeper_skin", name: "Cryo Lab Reactor Grid", price: null, value: "#082f49", pattern: "chrome", alt: "#38bdf8", challenge_exclusive: true, challenge_game: "minesweeper" },

  // 19. Clicker
  { id: "chal_clicker_turbo", slot: "clicker_skin", name: "Nitro Trigger Core", price: null, value: "#00e5ff", pattern: "stripes", alt: "#0f172a", challenge_exclusive: true, challenge_game: "clicker" },
  { id: "chal_clicker_omega", slot: "clicker_skin", name: "Omega Overclock Switch", price: null, value: "#facc15", pattern: "rainbow", alt: "#3b0764", challenge_exclusive: true, challenge_game: "clicker" },

  // 20. Battleships
  { id: "chal_bs_stealth", slot: "battleships_skin", name: "Stealth Destroyer Sonar", price: null, value: "#064e3b", pattern: "dots", alt: "#34d399", challenge_exclusive: true, challenge_game: "battleships" },
  { id: "chal_bs_admiral", slot: "battleships_skin", name: "Admiral Flagship Brass", price: null, value: "#1e1b4b", pattern: "chrome", alt: "#facc15", challenge_exclusive: true, challenge_game: "battleships" },

  // 21. MS Paint
  { id: "chal_paint_neon", slot: "paint_frame", name: "Neon Studio Easel Frame", price: null, value: "#00e5ff", pattern: "stripes", alt: "#ff2fb9", challenge_exclusive: true, challenge_game: "paint" },
  { id: "chal_paint_master", slot: "paint_frame", name: "Baroque Gold Gallery Frame", price: null, value: "#facc15", pattern: "chrome", alt: "#78350f", challenge_exclusive: true, challenge_game: "paint" },

  // 22. Roulette
  { id: "chal_table_emperor", slot: "table", name: "Monte Carlo Emerald Felt", price: null, value: "#064e3b", pattern: "chrome", alt: "#facc15", challenge_exclusive: true, challenge_game: "roulette" },
  { id: "chal_table_violet", slot: "table", name: "VIP Midnight Velvet Felt", price: null, value: "#3b0764", pattern: "stars", alt: "#f472b6", challenge_exclusive: true, challenge_game: "roulette" },
];

export const ALL_ITEMS_BY_ID: Record<string, CatalogItem> = Object.fromEntries(
  [...BASE_SHOP_ITEMS, ...CRATE_ITEMS, ...LEVEL_EXCLUSIVE_ITEMS, ...CHALLENGE_EXCLUSIVE_ITEMS].map((i) => [i.id, i])
);

export interface GameChallengeDef {
  id: string;
  game: string;
  title: string;
  desc: string;
  metric: "runs" | "score" | "wins";
  target: number;
  reward_coins: number;
  reward_diamonds: number;
  reward_xp: number;
  reward_item_id?: string;
}

export interface GameChallengeGroup {
  game: string;
  label: string;
  tag: string;
  challenges: GameChallengeDef[];
}

export const GAME_CHALLENGE_GROUPS: GameChallengeGroup[] = [
  {
    game: "stumbl",
    label: "Stumbl Rush",
    tag: "3D COURSE",
    challenges: [
      { id: "gc-stumbl-1", game: "stumbl", title: "Wobbly Warmup", desc: "Complete 1 Stumbl Rush race", metric: "runs", target: 1, reward_coins: 150, reward_diamonds: 5, reward_xp: 120 },
      { id: "gc-stumbl-2", game: "stumbl", title: "Comet Runner", desc: "Finish 3 Stumbl Rush races", metric: "runs", target: 3, reward_coins: 250, reward_diamonds: 10, reward_xp: 200, reward_item_id: "chal_stumbl_comet" },
      { id: "gc-stumbl-3", game: "stumbl", title: "Bean Monarch", desc: "Win 1st place in Stumbl Rush", metric: "wins", target: 1, reward_coins: 400, reward_diamonds: 15, reward_xp: 350, reward_item_id: "chal_stumbl_champion" },
    ],
  },
  {
    game: "chess",
    label: "Chess",
    tag: "STRATEGY",
    challenges: [
      { id: "gc-chess-1", game: "chess", title: "Opening Gambit", desc: "Finish 1 Chess match", metric: "runs", target: 1, reward_coins: 120, reward_diamonds: 5, reward_xp: 120 },
      { id: "gc-chess-2", game: "chess", title: "Checkmate!", desc: "Win 1 match of Chess", metric: "wins", target: 1, reward_coins: 280, reward_diamonds: 12, reward_xp: 250, reward_item_id: "chal_chess_marble" },
      { id: "gc-chess-3", game: "chess", title: "Imperial Tactician", desc: "Win 3 matches of Chess", metric: "wins", target: 3, reward_coins: 500, reward_diamonds: 20, reward_xp: 450, reward_item_id: "chal_chess_imperial" },
    ],
  },
  {
    game: "royale3d",
    label: "Paintball 3D",
    tag: "ARENA",
    challenges: [
      { id: "gc-royale3d-1", game: "royale3d", title: "First Drop", desc: "Complete 1 Paintball 3D match", metric: "runs", target: 1, reward_coins: 150, reward_diamonds: 6, reward_xp: 140 },
      { id: "gc-royale3d-2", game: "royale3d", title: "Splatter Spree", desc: "Score 300+ points in a Paintball 3D match", metric: "score", target: 300, reward_coins: 300, reward_diamonds: 12, reward_xp: 260, reward_item_id: "chal_wrap_splatter" },
      { id: "gc-royale3d-3", game: "royale3d", title: "Last Splat Standing", desc: "Win 1 Paintball 3D match", metric: "wins", target: 1, reward_coins: 450, reward_diamonds: 18, reward_xp: 400, reward_item_id: "chal_wrap_apex" },
    ],
  },
  {
    game: "pool",
    label: "8-Ball Pool",
    tag: "PHYSICS",
    challenges: [
      { id: "gc-pool-1", game: "pool", title: "Rack 'Em Up", desc: "Complete 1 8-Ball Pool frame", metric: "runs", target: 1, reward_coins: 120, reward_diamonds: 5, reward_xp: 110 },
      { id: "gc-pool-2", game: "pool", title: "Clean Pocket", desc: "Finish 3 8-Ball Pool matches", metric: "runs", target: 3, reward_coins: 260, reward_diamonds: 10, reward_xp: 220, reward_item_id: "chal_pool_cue_shark" },
      { id: "gc-pool-3", game: "pool", title: "Midnight Hustler", desc: "Win 1 match of 8-Ball Pool", metric: "wins", target: 1, reward_coins: 420, reward_diamonds: 16, reward_xp: 360, reward_item_id: "chal_pool_table_midnight" },
    ],
  },
  {
    game: "pinball",
    label: "Pinball",
    tag: "ARCADE",
    challenges: [
      { id: "gc-pinball-1", game: "pinball", title: "Plunger Pull", desc: "Play 1 Pinball game to finish", metric: "runs", target: 1, reward_coins: 100, reward_diamonds: 4, reward_xp: 100 },
      { id: "gc-pinball-2", game: "pinball", title: "Multiball Fever", desc: "Score 4,000+ points in Pinball", metric: "score", target: 4000, reward_coins: 250, reward_diamonds: 10, reward_xp: 220, reward_item_id: "chal_pinball_vapor" },
      { id: "gc-pinball-3", game: "pinball", title: "Pinball Wizard", desc: "Score 10,000+ points in Pinball", metric: "score", target: 10000, reward_coins: 450, reward_diamonds: 18, reward_xp: 400, reward_item_id: "chal_pinball_gold" },
    ],
  },
  {
    game: "dragrace",
    label: "Drag Race",
    tag: "RACING",
    challenges: [
      { id: "gc-dragrace-1", game: "dragrace", title: "Clean Launch", desc: "Finish 1 Drag Race run", metric: "runs", target: 1, reward_coins: 140, reward_diamonds: 5, reward_xp: 120 },
      { id: "gc-dragrace-2", game: "dragrace", title: "BoostJunkie", desc: "Win 2 Drag Races", metric: "wins", target: 2, reward_coins: 300, reward_diamonds: 12, reward_xp: 250, reward_item_id: "chal_drag_turbo" },
      { id: "gc-dragrace-3", game: "dragrace", title: "Top Fuel Legend", desc: "Win 5 Drag Races", metric: "wins", target: 5, reward_coins: 520, reward_diamonds: 20, reward_xp: 420, reward_item_id: "chal_drag_gold" },
    ],
  },
  {
    game: "slope",
    label: "3D Slope",
    tag: "3D RUN",
    challenges: [
      { id: "gc-slope-1", game: "slope", title: "First Drop", desc: "Roll down 1 run in 3D Slope", metric: "runs", target: 1, reward_coins: 100, reward_diamonds: 4, reward_xp: 100 },
      { id: "gc-slope-2", game: "slope", title: "Plasma Velocity", desc: "Reach 250m in 3D Slope", metric: "score", target: 250, reward_coins: 260, reward_diamonds: 10, reward_xp: 230, reward_item_id: "chal_slope_plasma" },
      { id: "gc-slope-3", game: "slope", title: "Hyperdrive Roll", desc: "Reach 600m in 3D Slope", metric: "score", target: 600, reward_coins: 480, reward_diamonds: 18, reward_xp: 400, reward_item_id: "chal_slope_nova" },
    ],
  },
  {
    game: "tetris",
    label: "Tetris",
    tag: "PUZZLE",
    challenges: [
      { id: "gc-tetris-1", game: "tetris", title: "Stack 'Em", desc: "Finish 1 Tetris game", metric: "runs", target: 1, reward_coins: 100, reward_diamonds: 4, reward_xp: 100 },
      { id: "gc-tetris-2", game: "tetris", title: "Line Clearer", desc: "Score 1,000+ points in Tetris", metric: "score", target: 1000, reward_coins: 240, reward_diamonds: 10, reward_xp: 210, reward_item_id: "chal_tetris_cyber" },
      { id: "gc-tetris-3", game: "tetris", title: "Holoprism Architect", desc: "Score 3,000+ points in Tetris", metric: "score", target: 3000, reward_coins: 450, reward_diamonds: 18, reward_xp: 380, reward_item_id: "chal_tetris_holo" },
    ],
  },
  {
    game: "ttt",
    label: "Noughts & Crosses",
    tag: "CPU / VERSUS",
    challenges: [
      { id: "gc-ttt-1", game: "ttt", title: "Grid Starter", desc: "Play 2 rounds of Noughts & Crosses", metric: "runs", target: 2, reward_coins: 90, reward_diamonds: 4, reward_xp: 90 },
      { id: "gc-ttt-2", game: "ttt", title: "Three in a Row", desc: "Win 1 round of Noughts & Crosses", metric: "wins", target: 1, reward_coins: 180, reward_diamonds: 8, reward_xp: 170, reward_item_id: "chal_ttt_neon" },
      { id: "gc-ttt-3", game: "ttt", title: "Tactical Lockout", desc: "Win 4 rounds of Noughts & Crosses", metric: "wins", target: 4, reward_coins: 360, reward_diamonds: 14, reward_xp: 310, reward_item_id: "chal_ttt_royal" },
    ],
  },
  {
    game: "snake",
    label: "Snake",
    tag: "CLASSIC",
    challenges: [
      { id: "gc-snake-1", game: "snake", title: "Slither Start", desc: "Finish 1 Snake run", metric: "runs", target: 1, reward_coins: 90, reward_diamonds: 4, reward_xp: 90 },
      { id: "gc-snake-2", game: "snake", title: "Venom Appetite", desc: "Score 25+ in Snake", metric: "score", target: 25, reward_coins: 220, reward_diamonds: 9, reward_xp: 190, reward_item_id: "chal_snake_venom" },
      { id: "gc-snake-3", game: "snake", title: "Solar Serpent", desc: "Score 60+ in Snake", metric: "score", target: 60, reward_coins: 420, reward_diamonds: 16, reward_xp: 350, reward_item_id: "chal_snake_dragon" },
    ],
  },
  {
    game: "flappy",
    label: "Flappy Bird",
    tag: "ARCADE",
    challenges: [
      { id: "gc-flappy-1", game: "flappy", title: "Take Flight", desc: "Complete 1 Flappy Bird run", metric: "runs", target: 1, reward_coins: 90, reward_diamonds: 4, reward_xp: 90 },
      { id: "gc-flappy-2", game: "flappy", title: "Pipe Dodger", desc: "Clear 10 pipes in Flappy Bird", metric: "score", target: 10, reward_coins: 240, reward_diamonds: 10, reward_xp: 200, reward_item_id: "chal_bird_phoenix" },
      { id: "gc-flappy-3", game: "flappy", title: "Sky Ace", desc: "Clear 25 pipes in Flappy Bird", metric: "score", target: 25, reward_coins: 450, reward_diamonds: 18, reward_xp: 380, reward_item_id: "chal_bird_astro" },
    ],
  },
  {
    game: "pong",
    label: "Pong",
    tag: "VERSUS CPU",
    challenges: [
      { id: "gc-pong-1", game: "pong", title: "Rally Warmup", desc: "Finish 1 Pong match", metric: "runs", target: 1, reward_coins: 100, reward_diamonds: 4, reward_xp: 100 },
      { id: "gc-pong-2", game: "pong", title: "Pulse Return", desc: "Score 5+ points in a Pong match", metric: "score", target: 5, reward_coins: 220, reward_diamonds: 9, reward_xp: 190, reward_item_id: "chal_paddle_laser" },
      { id: "gc-pong-3", game: "pong", title: "Overdrive Shutout", desc: "Win 2 Pong matches", metric: "wins", target: 2, reward_coins: 400, reward_diamonds: 16, reward_xp: 340, reward_item_id: "chal_paddle_overdrive" },
    ],
  },
  {
    game: "golf3d",
    label: "3D Golf",
    tag: "3D SPORTS",
    challenges: [
      { id: "gc-golf3d-1", game: "golf3d", title: "Tee Time", desc: "Complete 1 3D Golf round", metric: "runs", target: 1, reward_coins: 150, reward_diamonds: 6, reward_xp: 140 },
      { id: "gc-golf3d-2", game: "golf3d", title: "Tour Approach", desc: "Complete 3 3D Golf rounds", metric: "runs", target: 3, reward_coins: 300, reward_diamonds: 12, reward_xp: 260, reward_item_id: "chal_golf3d_club_pro" },
      { id: "gc-golf3d-3", game: "golf3d", title: "Solar Fairway Pro", desc: "Score 400+ points in 3D Golf", metric: "score", target: 400, reward_coins: 480, reward_diamonds: 18, reward_xp: 400, reward_item_id: "chal_golf3d_trail_comet" },
    ],
  },
  {
    game: "golf",
    label: "Mini Golf",
    tag: "SPORTS",
    challenges: [
      { id: "gc-golf-1", game: "golf", title: "Putting Green", desc: "Complete 1 Mini Golf round", metric: "runs", target: 1, reward_coins: 120, reward_diamonds: 5, reward_xp: 110 },
      { id: "gc-golf-2", game: "golf", title: "Under Par", desc: "Score 200+ in Mini Golf", metric: "score", target: 200, reward_coins: 250, reward_diamonds: 10, reward_xp: 220, reward_item_id: "chal_golf_ball_emerald" },
      { id: "gc-golf-3", game: "golf", title: "Midnight Course Master", desc: "Complete 3 Mini Golf rounds", metric: "runs", target: 3, reward_coins: 400, reward_diamonds: 16, reward_xp: 350, reward_item_id: "chal_golf_theme_night" },
    ],
  },
  {
    game: "bowling",
    label: "3D Bowling",
    tag: "3D SPORTS",
    challenges: [
      { id: "gc-bowling-1", game: "bowling", title: "Open Frame", desc: "Complete 1 3D Bowling game", metric: "runs", target: 1, reward_coins: 130, reward_diamonds: 5, reward_xp: 120 },
      { id: "gc-bowling-2", game: "bowling", title: "Turkey Chase", desc: "Score 90+ in 3D Bowling", metric: "score", target: 90, reward_coins: 280, reward_diamonds: 12, reward_xp: 240, reward_item_id: "chal_bowling_ball_magma" },
      { id: "gc-bowling-3", game: "bowling", title: "Kingpin Legend", desc: "Score 150+ in 3D Bowling", metric: "score", target: 150, reward_coins: 480, reward_diamonds: 18, reward_xp: 400, reward_item_id: "chal_bowling_pins_star" },
    ],
  },
  {
    game: "reaction",
    label: "Reaction Test",
    tag: "SPEED",
    challenges: [
      { id: "gc-reaction-1", game: "reaction", title: "Quick Draw", desc: "Complete 1 Reaction test", metric: "runs", target: 1, reward_coins: 90, reward_diamonds: 4, reward_xp: 90 },
      { id: "gc-reaction-2", game: "reaction", title: "Laser Reflex", desc: "Score 700+ (under 300ms avg) in Reaction", metric: "score", target: 700, reward_coins: 220, reward_diamonds: 9, reward_xp: 190, reward_item_id: "chal_reaction_bolt" },
      { id: "gc-reaction-3", game: "reaction", title: "Zero Latency", desc: "Score 800+ (under 200ms avg) in Reaction", metric: "score", target: 800, reward_coins: 380, reward_diamonds: 15, reward_xp: 320, reward_item_id: "chal_reaction_quantum" },
    ],
  },
  {
    game: "whack",
    label: "Whack-a-Mole",
    tag: "REFLEX",
    challenges: [
      { id: "gc-whack-1", game: "whack", title: "Mallet Ready", desc: "Complete 1 Whack-a-Mole round", metric: "runs", target: 1, reward_coins: 90, reward_diamonds: 4, reward_xp: 90 },
      { id: "gc-whack-2", game: "whack", title: "Turf Defender", desc: "Score 150+ in Whack-a-Mole", metric: "score", target: 150, reward_coins: 220, reward_diamonds: 9, reward_xp: 190, reward_item_id: "chal_whack_cyber" },
      { id: "gc-whack-3", game: "whack", title: "Golden Bopper", desc: "Score 300+ in Whack-a-Mole", metric: "score", target: 300, reward_coins: 380, reward_diamonds: 15, reward_xp: 320, reward_item_id: "chal_whack_gold" },
    ],
  },
  {
    game: "minesweeper",
    label: "Minesweeper",
    tag: "PUZZLE",
    challenges: [
      { id: "gc-minesweeper-1", game: "minesweeper", title: "First Sweep", desc: "Play 1 Minesweeper board", metric: "runs", target: 1, reward_coins: 100, reward_diamonds: 4, reward_xp: 100 },
      { id: "gc-minesweeper-2", game: "minesweeper", title: "Mine Clearer", desc: "Win 1 Minesweeper board", metric: "wins", target: 1, reward_coins: 260, reward_diamonds: 11, reward_xp: 230, reward_item_id: "chal_mine_radar" },
      { id: "gc-minesweeper-3", game: "minesweeper", title: "Bomb Squad Ace", desc: "Win 3 Minesweeper boards", metric: "wins", target: 3, reward_coins: 460, reward_diamonds: 18, reward_xp: 380, reward_item_id: "chal_mine_hazard" },
    ],
  },
  {
    game: "clicker",
    label: "Clicker",
    tag: "SPEED",
    challenges: [
      { id: "gc-clicker-1", game: "clicker", title: "Warmup Taps", desc: "Complete 1 Clicker sprint", metric: "runs", target: 1, reward_coins: 90, reward_diamonds: 4, reward_xp: 90 },
      { id: "gc-clicker-2", game: "clicker", title: "Rapid Fire", desc: "Reach 120+ clicks in 20s", metric: "score", target: 120, reward_coins: 210, reward_diamonds: 9, reward_xp: 180, reward_item_id: "chal_clicker_turbo" },
      { id: "gc-clicker-3", game: "clicker", title: "Overclocked", desc: "Reach 180+ clicks in 20s", metric: "score", target: 180, reward_coins: 360, reward_diamonds: 15, reward_xp: 300, reward_item_id: "chal_clicker_omega" },
    ],
  },
  {
    game: "battleships",
    label: "Battleships",
    tag: "FLEET TACTICS",
    challenges: [
      { id: "gc-battleships-1", game: "battleships", title: "Anchors Away", desc: "Finish 1 Battleships battle", metric: "runs", target: 1, reward_coins: 120, reward_diamonds: 5, reward_xp: 120 },
      { id: "gc-battleships-2", game: "battleships", title: "Direct Hit", desc: "Win 1 Battleships battle", metric: "wins", target: 1, reward_coins: 280, reward_diamonds: 12, reward_xp: 240, reward_item_id: "chal_bs_stealth" },
      { id: "gc-battleships-3", game: "battleships", title: "Fleet Admiral", desc: "Win 3 Battleships battles", metric: "wins", target: 3, reward_coins: 480, reward_diamonds: 18, reward_xp: 400, reward_item_id: "chal_bs_admiral" },
    ],
  },
  {
    game: "paint",
    label: "MS Paint",
    tag: "CREATIVE",
    challenges: [
      { id: "gc-paint-1", game: "paint", title: "First Sketch", desc: "Save 1 artwork from MS Paint", metric: "wins", target: 1, reward_coins: 100, reward_diamonds: 5, reward_xp: 100 },
      { id: "gc-paint-2", game: "paint", title: "Neon Gallery", desc: "Save 3 artworks from MS Paint", metric: "wins", target: 3, reward_coins: 220, reward_diamonds: 10, reward_xp: 200, reward_item_id: "chal_paint_neon" },
      { id: "gc-paint-3", game: "paint", title: "Curator's Frame", desc: "Save 5 artworks from MS Paint", metric: "wins", target: 5, reward_coins: 380, reward_diamonds: 16, reward_xp: 320, reward_item_id: "chal_paint_master" },
    ],
  },
  {
    game: "roulette",
    label: "Roulette",
    tag: "CASINO",
    challenges: [
      { id: "gc-roulette-1", game: "roulette", title: "First Spin", desc: "Spin the Roulette wheel 1 time", metric: "runs", target: 1, reward_coins: 120, reward_diamonds: 5, reward_xp: 100 },
      { id: "gc-roulette-2", game: "roulette", title: "Table Regular", desc: "Spin the Roulette wheel 5 times", metric: "runs", target: 5, reward_coins: 280, reward_diamonds: 12, reward_xp: 220, reward_item_id: "chal_table_emperor" },
      { id: "gc-roulette-3", game: "roulette", title: "VIP High Roller", desc: "Win 3 Roulette spins", metric: "wins", target: 3, reward_coins: 480, reward_diamonds: 18, reward_xp: 380, reward_item_id: "chal_table_violet" },
    ],
  },
];

export const ALL_GAME_CHALLENGES_BY_ID: Record<string, GameChallengeDef> = Object.fromEntries(
  GAME_CHALLENGE_GROUPS.flatMap((g) => g.challenges.map((c) => [c.id, c]))
);

export const CRATE_ITEMS_BY_ID: Record<string, CatalogItem> = Object.fromEntries(
  CRATE_ITEMS.map((i) => [i.id, i])
);

export const FREE_ITEMS = BASE_SHOP_ITEMS.filter((i) => i.price === 0 && !i.secret).map((i) => i.id);

export const CRATES: CrateDef[] = [
  {
    id: "lucky_block",
    name: "Lucky Block",
    price: 500,
    currency: "coins",
    blurb: "the cheap thrill. mostly commons, tiny mythic chance.",
    odds: { common: 0.62, rare: 0.27, epic: 0.09, legendary: 0.018, mythic: 0.002 },
  },
  {
    id: "neon_crate",
    name: "Neon Crate",
    price: 1500,
    currency: "coins",
    blurb: "better rares, decent shot at an epic.",
    odds: { common: 0.4, rare: 0.36, epic: 0.17, legendary: 0.06, mythic: 0.01 },
  },
  {
    id: "mega_crate",
    name: "Mega Crate",
    price: 5000,
    currency: "coins",
    blurb: "for the high rollers. epics are the baseline.",
    odds: { common: 0.15, rare: 0.3, epic: 0.33, legendary: 0.18, mythic: 0.04 },
  },
  {
    id: "theme_vault",
    name: "Theme Vault",
    price: 2500,
    currency: "coins",
    pool: "themes",
    blurb: "whole-site themes only. 50+ numbered looks inside.",
    odds: { common: 0.45, rare: 0.32, epic: 0.16, legendary: 0.06, mythic: 0.01 },
  },
  {
    id: "pit_crate",
    name: "Pit Lane Crate",
    price: 3500,
    currency: "coins",
    pool: "motorsport",
    blurb: "motorsport liveries only. box box, box box.",
    odds: { common: 0.3, rare: 0.36, epic: 0.22, legendary: 0.1, mythic: 0.02 },
  },
  {
    id: "champion_vault",
    name: "Champion's Vault",
    price: 15000,
    currency: "coins",
    blurb: "no commons. ever. a real shot at a mythic.",
    odds: { common: 0.0, rare: 0.22, epic: 0.4, legendary: 0.28, mythic: 0.1 },
  },
  {
    id: "diamond_vault",
    name: "The Diamond Vault",
    price: 75,
    currency: "diamonds",
    pool: "diamond",
    blurb: "diamond-only vault (75 diamonds). unlock custom animated site themes, Xbox 360 Blades, and ultra-rare mythic diamond cosmetics.",
    odds: { common: 0.0, rare: 0.0, epic: 0.45, legendary: 0.35, mythic: 0.2 },
  },
];

export const CODES: Record<string, { coins?: number; diamonds?: number; item?: string; message: string }> = {
  metchog: { coins: 1000, message: "METCHOG APPROVES. +1000 coins" },
  edward: { coins: 100, diamonds: 5, message: "edward says hi. +100 coins & +5 diamonds" },
  admin11: { coins: 90000, diamonds: 100, message: "ADMIN OVERRIDE ACCEPTED. +90000 coins & +100 diamonds" },
  bt10: { coins: 10000, message: "BT10 REDEEMED — +10,000 coins!" },
  piastri: { item: "site_papaya", message: "PAPAYA RULES — mclaren theme unlocked, free in the shop" },
  diamondrush: { diamonds: 25, message: "DIAMOND RUSH — +25 💎 credited!" },
};

export const AVATAR_CATALOG: AvatarCatalogItem[] = [
  // Stock Free (12 unique icons)
  { id: "cat", name: "Cat", rarity: "common", free: true },
  { id: "dog", name: "Dog", rarity: "common", free: true },
  { id: "rabbit", name: "Rabbit", rarity: "common", free: true },
  { id: "bird", name: "Bird", rarity: "common", free: true },
  { id: "fish", name: "Fish", rarity: "common", free: true },
  { id: "turtle", name: "Turtle", rarity: "common", free: true },
  { id: "squirrel", name: "Squirrel", rarity: "common", free: true },
  { id: "rat", name: "Mouse", rarity: "common", free: true },
  { id: "robot", name: "Robot", rarity: "common", free: true },
  { id: "ghost", name: "Ghost", rarity: "common", free: true },
  { id: "skull", name: "Skull", rarity: "common", free: true },
  { id: "crown", name: "Crown", rarity: "common", free: true },

  // Common (+8, 2 💎)
  { id: "flame", name: "Flame", rarity: "common", price_diamonds: 2 },
  { id: "heart", name: "Heart", rarity: "common", price_diamonds: 2 },
  { id: "star", name: "Star", rarity: "common", price_diamonds: 2 },
  { id: "moon", name: "Crescent Moon", rarity: "common", price_diamonds: 2 },
  { id: "sun", name: "Sun", rarity: "common", price_diamonds: 2 },
  { id: "bug", name: "Bug", rarity: "common", price_diamonds: 2 },
  { id: "coffee", name: "Coffee Cup", rarity: "common", price_diamonds: 2 },
  { id: "music", name: "Music Note", rarity: "common", price_diamonds: 2 },

  // Rare (+8, 5 💎)
  { id: "rocket", name: "Rocket", rarity: "rare", price_diamonds: 5 },
  { id: "zap", name: "Lightning Bolt", rarity: "rare", price_diamonds: 5 },
  { id: "shield", name: "Shield", rarity: "rare", price_diamonds: 5 },
  { id: "swords", name: "Crossed Swords", rarity: "rare", price_diamonds: 5 },
  { id: "wand", name: "Magic Wand", rarity: "rare", price_diamonds: 5 },
  { id: "anchor", name: "Anchor", rarity: "rare", price_diamonds: 5 },
  { id: "compass", name: "Compass", rarity: "rare", price_diamonds: 5 },
  { id: "gamepad", name: "Gamepad", rarity: "rare", price_diamonds: 5 },

  // Epic (+8, 10 💎)
  { id: "eye", name: "Eye", rarity: "epic", price_diamonds: 10 },
  { id: "feather", name: "Feather", rarity: "epic", price_diamonds: 10 },
  { id: "snowflake", name: "Snowflake", rarity: "epic", price_diamonds: 10 },
  { id: "tornado", name: "Tornado", rarity: "epic", price_diamonds: 10 },
  { id: "bomb", name: "Bomb", rarity: "epic", price_diamonds: 10 },
  { id: "target", name: "Target", rarity: "epic", price_diamonds: 10 },
  { id: "headphones", name: "Headphones", rarity: "epic", price_diamonds: 10 },
  { id: "cpu", name: "Microchip", rarity: "epic", price_diamonds: 10 },

  // Legendary (+7, 20 💎)
  { id: "medal", name: "Medal", rarity: "legendary", price_diamonds: 20 },
  { id: "trophy", name: "Trophy", rarity: "legendary", price_diamonds: 20 },
  { id: "atom", name: "Atom", rarity: "legendary", price_diamonds: 20 },
  { id: "dna", name: "DNA Helix", rarity: "legendary", price_diamonds: 20 },
  { id: "orbit", name: "Planet Orbit", rarity: "legendary", price_diamonds: 20 },
  { id: "hourglass", name: "Hourglass", rarity: "legendary", price_diamonds: 20 },
  { id: "telescope", name: "Telescope", rarity: "legendary", price_diamonds: 20 },

  // Mythic (+6, 35 💎)
  { id: "gem", name: "Diamond Gem", rarity: "mythic", price_diamonds: 35 },
  { id: "sparkles", name: "Sparkles", rarity: "mythic", price_diamonds: 35 },
  { id: "clock", name: "Clock", rarity: "mythic", price_diamonds: 35 },
  { id: "infinity", name: "Infinity", rarity: "mythic", price_diamonds: 35 },
  { id: "radar", name: "Radar", rarity: "mythic", price_diamonds: 35 },
  { id: "award", name: "Award Ribbon", rarity: "mythic", price_diamonds: 35 },
];

export const AVATARS = AVATAR_CATALOG.map((a) => a.id);

export const GAMES = [
  "snake", "flappy", "pong", "clicker", "whack", "minesweeper", "roulette",
  "reaction", "bowling", "ttt", "slope", "golf", "golf3d", "tetris", "chess", "pool", "dragrace", "pinball", "stumbl",
];

export const CANVAS_W = 96;
export const CANVAS_H = 96;
export const CANVAS_COOLDOWN_SECONDS = 0.68;
export const CANVAS_PALETTE = [
  "#0a0a0b", "#f4f4f0", "#b6ff00", "#ff2fb9", "#00e5ff", "#ffbf00", "#ff5a3d", "#45ff8f",
  "#7a5cff", "#ff8ad1", "#2d7ff9", "#9b6b3f", "#6b7280", "#ffe89a", "#0f766e", "#7f1d1d",
  "#ffffff", "#1e293b", "#ef4444", "#22c55e", "#38bdf8", "#a855f7", "#f97316", "#ec4899",
];

export type ForzaCarClass = "C" | "B" | "A" | "S" | "X";

export function carClassFromPi(pi: number): ForzaCarClass {
  if (pi >= 950) return "X";
  if (pi >= 800) return "S";
  if (pi >= 651) return "A";
  if (pi >= 501) return "B";
  return "C";
}

export const GARAGE_PARTS = [
  { id: "engine", name: "ENGINE", blurb: "more horsepower & quicker revs", base: 400 },
  { id: "turbo", name: "TURBOCHARGER", blurb: "boosted mid & top-end pull", base: 450 },
  { id: "tyres", name: "TYRES", blurb: "better launch, less wheelspin", base: 300 },
  { id: "suspension", name: "DRAG SUSPENSION", blurb: "launches harder with cleaner grip", base: 320 },
  { id: "gearbox", name: "GEARBOX", blurb: "wider green shift window", base: 350 },
  { id: "weight", name: "WEIGHT REDUCTION", blurb: "carbon panels for faster 0-60", base: 380 },
  { id: "ecu", name: "ECU TUNE", blurb: "sharper throttle & stronger shift kick", base: 420 },
  { id: "nitro", name: "NITRO", blurb: "one big shove down the strip", base: 500 },
];
export const GARAGE_MAX = 5;
export const FACTORY_PAINT_PRICE = 250;
export const CUSTOM_HEX_PAINT_PRICE = 1000;
export const TUNE_SAVE_PRICE = 150;

export interface CarPaintOption {
  id: string;
  name: string;
  bodyColor: string;
  accentColor: string;
  factory: boolean;
  price?: number;
}

export const NON_FACTORY_PAINTS: CarPaintOption[] = [
  { id: "custom_acid_lime", name: "Acid Lime", bodyColor: "#b6ff00", accentColor: "#111111", factory: false, price: 650 },
  { id: "custom_hot_magenta", name: "Hot Magenta", bodyColor: "#ff2fb9", accentColor: "#ffffff", factory: false, price: 650 },
  { id: "custom_electric_cyan", name: "Electric Cyan", bodyColor: "#00e5ff", accentColor: "#0f172a", factory: false, price: 650 },
  { id: "custom_midnight_purple", name: "Midnight Purple", bodyColor: "#5b21b6", accentColor: "#f0abfc", factory: false, price: 750 },
  { id: "custom_nardo_grey", name: "Nardo Grey", bodyColor: "#71717a", accentColor: "#ef4444", factory: false, price: 600 },
  { id: "custom_papaya", name: "Papaya Track", bodyColor: "#ff8000", accentColor: "#0090d0", factory: false, price: 750 },
  { id: "custom_stealth", name: "Matte Stealth", bodyColor: "#18181b", accentColor: "#b6ff00", factory: false, price: 850 },
  { id: "custom_gold", name: "24K Gold Foil", bodyColor: "#eab308", accentColor: "#18181b", factory: false, price: 1200 },
];

export const CAR_FACTORY_PAINTS: Record<string, CarPaintOption[]> = {
  fiesta: [
    { id: "factory_race_blue", name: "Performance Blue", bodyColor: "#2563eb", accentColor: "#ffffff", factory: true },
    { id: "factory_race_red", name: "Race Red", bodyColor: "#dc2626", accentColor: "#f8fafc", factory: true },
    { id: "factory_frozen_white", name: "Frozen White", bodyColor: "#f1f5f9", accentColor: "#1e293b", factory: true },
    { id: "factory_hot_mustard", name: "Hot Mustard", bodyColor: "#eab308", accentColor: "#18181b", factory: true },
  ],
  granada: [
    { id: "factory_arizona_gold", name: "Arizona Gold", bodyColor: "#9c6429", accentColor: "#1c1917", factory: true },
    { id: "factory_roman_bronze", name: "Roman Bronze", bodyColor: "#92400e", accentColor: "#fde68a", factory: true },
    { id: "factory_daytona_yellow", name: "Daytona Yellow", bodyColor: "#eab308", accentColor: "#111111", factory: true },
    { id: "factory_stardust_silver", name: "Stardust Silver", bodyColor: "#94a3b8", accentColor: "#1e293b", factory: true },
  ],
  focus_rs_2008: [
    { id: "factory_focusrs_ultimate_green", name: "Ultimate Green", bodyColor: "#65a30d", accentColor: "#18181b", factory: true },
    { id: "factory_focusrs_performance_blue", name: "Performance Blue", bodyColor: "#1d4ed8", accentColor: "#18181b", factory: true },
    { id: "factory_focusrs_frozen_white", name: "Frozen White", bodyColor: "#f8fafc", accentColor: "#18181b", factory: true },
    { id: "factory_focusrs_panther_black", name: "Panther Black", bodyColor: "#18181b", accentColor: "#84cc16", factory: true },
  ],
  discovery: [
    { id: "factory_collarin_red", name: "Collarin Red", bodyColor: "#8f1d2c", accentColor: "#e2e8f0", factory: true },
    { id: "factory_epsom_green", name: "Epsom Green", bodyColor: "#15803d", accentColor: "#fef08a", factory: true },
    { id: "factory_camel_sand", name: "Camel Sandglow", bodyColor: "#ca8a04", accentColor: "#1c1917", factory: true },
    { id: "factory_windjammer_blue", name: "Windjammer Blue", bodyColor: "#1e40af", accentColor: "#e2e8f0", factory: true },
  ],
  falcon_xa_gt: [
    { id: "factory_wild_violet", name: "Wild Violet", bodyColor: "#6d28d9", accentColor: "#111827", factory: true },
    { id: "factory_brambles_red", name: "Brambles Red", bodyColor: "#991b1b", accentColor: "#111827", factory: true },
    { id: "factory_yellow_fire", name: "Yellow Fire", bodyColor: "#f59e0b", accentColor: "#111827", factory: true },
    { id: "factory_polar_white", name: "Polar White", bodyColor: "#f8fafc", accentColor: "#111827", factory: true },
  ],
  impreza: [
    { id: "factory_rally_blue", name: "World Rally Blue", bodyColor: "#1d4ed8", accentColor: "#eab308", factory: true },
    { id: "factory_feather_white", name: "Feather White", bodyColor: "#f8fafc", accentColor: "#dc2626", factory: true },
    { id: "factory_sonic_yellow", name: "Sonic Yellow", bodyColor: "#facc15", accentColor: "#111111", factory: true },
    { id: "factory_royal_silver", name: "Royal Silver", bodyColor: "#9ca3af", accentColor: "#1d4ed8", factory: true },
  ],
  gt500: [
    { id: "factory_wimbledon_white", name: "Wimbledon White", bodyColor: "#f5f5f0", accentColor: "#1d4ed8", factory: true },
    { id: "factory_guardsman_blue", name: "Guardsman Blue", bodyColor: "#1d4ed8", accentColor: "#f8fafc", factory: true },
    { id: "factory_raven_black", name: "Raven Black", bodyColor: "#18181b", accentColor: "#eab308", factory: true },
    { id: "factory_candyapple_red", name: "Candyapple Red", bodyColor: "#b91c1c", accentColor: "#f8fafc", factory: true },
    { id: "factory_ivy_green", name: "Ivy Green", bodyColor: "#14532d", accentColor: "#f8fafc", factory: true },
  ],
  bmwm5: [
    { id: "factory_interlagos_blue", name: "Interlagos Blue", bodyColor: "#1e40af", accentColor: "#e2e8f0", factory: true },
    { id: "factory_sepang_bronze", name: "Sepang Bronze", bodyColor: "#8b6f47", accentColor: "#18181b", factory: true },
    { id: "factory_silverstone", name: "Silverstone II", bodyColor: "#cbd5e1", accentColor: "#0f172a", factory: true },
    { id: "factory_indianapolis_red", name: "Indianapolis Red", bodyColor: "#b91c1c", accentColor: "#f8fafc", factory: true },
    { id: "factory_alpine_white", name: "Alpine White", bodyColor: "#f8fafc", accentColor: "#1d4ed8", factory: true },
  ],
  audirs6: [
    { id: "factory_nardo_rs6", name: "Nardo Grey", bodyColor: "#71717a", accentColor: "#111827", factory: true },
    { id: "factory_tango_red", name: "Tango Red", bodyColor: "#dc2626", accentColor: "#18181b", factory: true },
    { id: "factory_navarra_blue", name: "Navarra Blue", bodyColor: "#1e3a8a", accentColor: "#e2e8f0", factory: true },
    { id: "factory_mythos_black", name: "Mythos Black", bodyColor: "#18181b", accentColor: "#dc2626", factory: true },
  ],
  porsche911: [
    { id: "factory_guards_red", name: "Guards Red", bodyColor: "#dc2626", accentColor: "#18181b", factory: true },
    { id: "factory_shark_blue", name: "Shark Blue", bodyColor: "#0284c7", accentColor: "#18181b", factory: true },
    { id: "factory_racing_yellow", name: "Racing Yellow", bodyColor: "#facc15", accentColor: "#18181b", factory: true },
    { id: "factory_gt_silver", name: "GT Silver", bodyColor: "#cbd5e1", accentColor: "#dc2626", factory: true },
  ],
  aston_db11: [
    { id: "factory_db11_sunburst_orange", name: "Sunburst Orange (Brown)", bodyColor: "#b85418", accentColor: "#18181b", factory: true },
    { id: "factory_db11_british_green", name: "Aston Racing Green", bodyColor: "#14532d", accentColor: "#eab308", factory: true },
    { id: "factory_db11_skyfall_silver", name: "Skyfall Silver", bodyColor: "#cbd5e1", accentColor: "#18181b", factory: true },
    { id: "factory_db11_jet_black", name: "Onyx Black", bodyColor: "#18181b", accentColor: "#b85418", factory: true },
  ],
  aventador: [
    { id: "factory_arancio_argos", name: "Arancio Argos", bodyColor: "#f97316", accentColor: "#111111", factory: true },
    { id: "factory_giallo_orion", name: "Giallo Orion", bodyColor: "#facc15", accentColor: "#111111", factory: true },
    { id: "factory_rosso_mars", name: "Rosso Mars", bodyColor: "#dc2626", accentColor: "#18181b", factory: true },
    { id: "factory_nero_nemesis", name: "Nero Nemesis", bodyColor: "#18181b", accentColor: "#f97316", factory: true },
  ],
  ferrari458: [
    { id: "factory_rosso_corsa", name: "Rosso Corsa", bodyColor: "#dc2626", accentColor: "#facc15", factory: true },
    { id: "factory_giallo_modena", name: "Giallo Modena", bodyColor: "#facc15", accentColor: "#18181b", factory: true },
    { id: "factory_bianco_avus", name: "Bianco Avus", bodyColor: "#f8fafc", accentColor: "#dc2626", factory: true },
    { id: "factory_nero_daytona", name: "Nero Daytona", bodyColor: "#18181b", accentColor: "#facc15", factory: true },
    { id: "factory_blu_tdf", name: "Blu Tour de France", bodyColor: "#1e3a8a", accentColor: "#e2e8f0", factory: true },
  ],
  mclarenp1: [
    { id: "factory_volcano_orange", name: "Volcano Orange", bodyColor: "#f97316", accentColor: "#18181b", factory: true },
    { id: "factory_volcano_yellow", name: "Volcano Yellow", bodyColor: "#eab308", accentColor: "#18181b", factory: true },
    { id: "factory_papaya_spark", name: "Papaya Spark", bodyColor: "#ff7a00", accentColor: "#0f172a", factory: true },
    { id: "factory_amethyst_black", name: "Amethyst Black", bodyColor: "#2e1065", accentColor: "#c084fc", factory: true },
    { id: "factory_supernova_silver", name: "Supernova Silver", bodyColor: "#cbd5e1", accentColor: "#f97316", factory: true },
  ],
  veyron: [
    { id: "factory_bugatti_blue", name: "French Racing Blue", bodyColor: "#0284c7", accentColor: "#0f172a", factory: true },
    { id: "factory_sang_noir", name: "Sang Noir Black", bodyColor: "#0f172a", accentColor: "#06b6d4", factory: true },
    { id: "factory_pur_blanc", name: "Pur Blanc White", bodyColor: "#f8fafc", accentColor: "#1e293b", factory: true },
    { id: "factory_crimson_noir", name: "Crimson & Carbon", bodyColor: "#991b1b", accentColor: "#18181b", factory: true },
  ],
  chiron: [
    { id: "factory_chiron_french_blue", name: "French Racing Blue", bodyColor: "#0284c7", accentColor: "#0f172a", factory: true },
    { id: "factory_chiron_nocturne", name: "Nocturne Carbon", bodyColor: "#09090b", accentColor: "#38bdf8", factory: true },
    { id: "factory_chiron_italian_red", name: "Italian Red", bodyColor: "#b91c1c", accentColor: "#18181b", factory: true },
    { id: "factory_chiron_glacier", name: "Glacier White", bodyColor: "#f8fafc", accentColor: "#0284c7", factory: true },
  ],
  jesko: [
    { id: "factory_jesko_tang", name: "Tang Orange", bodyColor: "#f97316", accentColor: "#18181b", factory: true },
    { id: "factory_jesko_crystal", name: "Crystal White", bodyColor: "#f8fafc", accentColor: "#84cc16", factory: true },
    { id: "factory_jesko_carbon", name: "Exposed Carbon", bodyColor: "#18181b", accentColor: "#eab308", factory: true },
    { id: "factory_jesko_imperial", name: "Imperial Blue", bodyColor: "#1d4ed8", accentColor: "#f8fafc", factory: true },
  ],
  mini_cooper: [
    { id: "factory_mini_chili_red", name: "Chili Red", bodyColor: "#dc2626", accentColor: "#f8fafc", factory: true },
    { id: "factory_mini_brg", name: "British Racing Green", bodyColor: "#14532d", accentColor: "#f8fafc", factory: true },
    { id: "factory_mini_electric_blue", name: "Electric Blue", bodyColor: "#0284c7", accentColor: "#f8fafc", factory: true },
    { id: "factory_mini_pepper_white", name: "Pepper White", bodyColor: "#f5f5f0", accentColor: "#18181b", factory: true },
  ],
  renault5_turbo: [
    { id: "factory_r5_red", name: "Grenade Red", bodyColor: "#dc2626", accentColor: "#1d4ed8", factory: true },
    { id: "factory_r5_olympe_blue", name: "Olympe Blue", bodyColor: "#1d4ed8", accentColor: "#dc2626", factory: true },
    { id: "factory_r5_pearl_white", name: "Pearl White", bodyColor: "#f1f5f9", accentColor: "#dc2626", factory: true },
    { id: "factory_r5_sun_yellow", name: "Renault Yellow", bodyColor: "#eab308", accentColor: "#18181b", factory: true },
  ],
  audi_a1_rally_e: [
    { id: "factory_a1_audi_red", name: "Audi Sport Red", bodyColor: "#e11d48", accentColor: "#f8fafc", factory: true },
    { id: "factory_a1_glacier", name: "Glacier White", bodyColor: "#f8fafc", accentColor: "#dc2626", factory: true },
    { id: "factory_a1_chronos", name: "Chronos Grey", bodyColor: "#52525b", accentColor: "#ef4444", factory: true },
    { id: "factory_a1_python_yellow", name: "Python Yellow", bodyColor: "#facc15", accentColor: "#18181b", factory: true },
  ],
  rx7: [
    { id: "factory_rx7_sunburst", name: "Sunburst Yellow", bodyColor: "#facc15", accentColor: "#18181b", factory: true },
    { id: "factory_rx7_vintage_red", name: "Vintage Red", bodyColor: "#dc2626", accentColor: "#18181b", factory: true },
    { id: "factory_rx7_innocent_blue", name: "Innocent Blue", bodyColor: "#2563eb", accentColor: "#e2e8f0", factory: true },
    { id: "factory_rx7_titanium", name: "Titanium Grey", bodyColor: "#64748b", accentColor: "#dc2626", factory: true },
  ],
  mustang_dark_horse: [
    { id: "factory_dh_blue_ember", name: "Blue Ember", bodyColor: "#1e3a8a", accentColor: "#38bdf8", factory: true },
    { id: "factory_dh_vapor_blue", name: "Vapor Blue", bodyColor: "#475569", accentColor: "#0f172a", factory: true },
    { id: "factory_dh_shadow_black", name: "Shadow Black", bodyColor: "#111827", accentColor: "#38bdf8", factory: true },
    { id: "factory_dh_race_red", name: "Race Red", bodyColor: "#dc2626", accentColor: "#18181b", factory: true },
  ],
  gtr: [
    { id: "factory_gtr_bayside", name: "Bayside Blue", bodyColor: "#1d4ed8", accentColor: "#e2e8f0", factory: true },
    { id: "factory_gtr_millennium", name: "Millennium Jade", bodyColor: "#6b7d65", accentColor: "#18181b", factory: true },
    { id: "factory_gtr_pearl_white", name: "Pearl White", bodyColor: "#f8fafc", accentColor: "#dc2626", factory: true },
    { id: "factory_gtr_gun_metal", name: "Gun Metallic", bodyColor: "#3f3f46", accentColor: "#dc2626", factory: true },
  ],
  bentley_continental: [
    { id: "factory_bentley_brg", name: "British Racing Green", bodyColor: "#14532d", accentColor: "#eab308", factory: true },
    { id: "factory_bentley_tourmaline", name: "Tourmaline Green", bodyColor: "#065f46", accentColor: "#e2e8f0", factory: true },
    { id: "factory_bentley_beluga", name: "Beluga Black", bodyColor: "#18181b", accentColor: "#eab308", factory: true },
    { id: "factory_bentley_ice", name: "Ice Metallic", bodyColor: "#e2e8f0", accentColor: "#0f172a", factory: true },
  ],
  mercedes_sls: [
    { id: "factory_sls_alubeam", name: "Alubeam Silver", bodyColor: "#cbd5e1", accentColor: "#dc2626", factory: true },
    { id: "factory_sls_le_mans_red", name: "Le Mans Red", bodyColor: "#b91c1c", accentColor: "#18181b", factory: true },
    { id: "factory_sls_solarbeam", name: "Solarbeam Yellow", bodyColor: "#eab308", accentColor: "#18181b", factory: true },
    { id: "factory_sls_obsidian", name: "Obsidian Black", bodyColor: "#111827", accentColor: "#cbd5e1", factory: true },
  ],
  challenger_1970: [
    { id: "factory_challenger70_tor_red", name: "Tor Red (White Roof)", bodyColor: "#dc2626", accentColor: "#f8fafc", factory: true },
    { id: "factory_challenger70_plum_crazy", name: "Plum Crazy (White Roof)", bodyColor: "#6d28d9", accentColor: "#f8fafc", factory: true },
    { id: "factory_challenger70_sublime", name: "Sub-Lime Green (Black Roof)", bodyColor: "#84cc16", accentColor: "#18181b", factory: true },
    { id: "factory_challenger70_go_mango", name: "Go Mango (Black Roof)", bodyColor: "#ea580c", accentColor: "#18181b", factory: true },
  ],
  challenger_2018: [
    { id: "factory_challenger18_torred", name: "TorRed", bodyColor: "#dc2626", accentColor: "#18181b", factory: true },
    { id: "factory_challenger18_b5_blue", name: "B5 Blue", bodyColor: "#0284c7", accentColor: "#18181b", factory: true },
    { id: "factory_challenger18_destroyer", name: "Destroyer Grey", bodyColor: "#71717a", accentColor: "#dc2626", factory: true },
    { id: "factory_challenger18_pitch_black", name: "Pitch Black", bodyColor: "#111827", accentColor: "#dc2626", factory: true },
  ],
  cortina_mk1: [
    { id: "factory_cortina1_glacier_blue", name: "Glacier Blue", bodyColor: "#7cb9e8", accentColor: "#f8fafc", factory: true },
    { id: "factory_cortina1_ermine_white", name: "Ermine White", bodyColor: "#f8fafc", accentColor: "#16a34a", factory: true },
    { id: "factory_cortina1_ambassador_blue", name: "Ambassador Blue", bodyColor: "#1e3a8a", accentColor: "#e2e8f0", factory: true },
    { id: "factory_cortina1_dragoon_red", name: "Dragoon Red", bodyColor: "#b91c1c", accentColor: "#f8fafc", factory: true },
  ],
  cortina_mk3_gxl: [
    { id: "factory_cortina3_pacific_blue", name: "Pacific Blue", bodyColor: "#1d4e89", accentColor: "#18181b", factory: true },
    { id: "factory_cortina3_maize_yellow", name: "Maize Yellow", bodyColor: "#eab308", accentColor: "#18181b", factory: true },
    { id: "factory_cortina3_sunset_red", name: "Sunset Red", bodyColor: "#dc2626", accentColor: "#18181b", factory: true },
    { id: "factory_cortina3_fern_green", name: "Fern Green", bodyColor: "#166534", accentColor: "#18181b", factory: true },
  ],
  bmw_m2_2026: [
    { id: "factory_m2_zandvoort", name: "Zandvoort Blue", bodyColor: "#38bdf8", accentColor: "#111827", factory: true },
    { id: "factory_m2_toronto_red", name: "Toronto Red", bodyColor: "#dc2626", accentColor: "#111827", factory: true },
    { id: "factory_m2_portimao", name: "Portimao Blue", bodyColor: "#1d4ed8", accentColor: "#111827", factory: true },
    { id: "factory_m2_black_sapphire", name: "Black Sapphire", bodyColor: "#111827", accentColor: "#38bdf8", factory: true },
  ],
  corvette_zr1_2008: [
    { id: "factory_zr1_jetstream", name: "Jetstream Blue", bodyColor: "#0284c7", accentColor: "#111827", factory: true },
    { id: "factory_zr1_victory_red", name: "Victory Red", bodyColor: "#dc2626", accentColor: "#111827", factory: true },
    { id: "factory_zr1_velocity_yellow", name: "Velocity Yellow", bodyColor: "#eab308", accentColor: "#111827", factory: true },
    { id: "factory_zr1_cyber_grey", name: "Cyber Grey", bodyColor: "#52525b", accentColor: "#dc2626", factory: true },
  ],
  audi_r8: [
    { id: "factory_r8_vegas_yellow", name: "Vegas Yellow", bodyColor: "#facc15", accentColor: "#18181b", factory: true },
    { id: "factory_r8_suzuka_grey", name: "Suzuka Grey", bodyColor: "#e2e8f0", accentColor: "#18181b", factory: true },
    { id: "factory_r8_tango_red", name: "Tango Red", bodyColor: "#dc2626", accentColor: "#18181b", factory: true },
    { id: "factory_r8_kemora_grey", name: "Kemora Grey", bodyColor: "#475569", accentColor: "#0f172a", factory: true },
  ],
  hennessey_exorcist: [
    { id: "factory_exorcist_red_hot", name: "Red Hot", bodyColor: "#dc2626", accentColor: "#18181b", factory: true },
    { id: "factory_exorcist_summit_white", name: "Summit White", bodyColor: "#f8fafc", accentColor: "#dc2626", factory: true },
    { id: "factory_exorcist_satin_steel", name: "Satin Steel", bodyColor: "#64748b", accentColor: "#18181b", factory: true },
    { id: "factory_exorcist_mosaic_black", name: "Mosaic Black", bodyColor: "#111827", accentColor: "#dc2626", factory: true },
  ],
  mustang_code_red: [
    { id: "factory_codered_crimson", name: "Code Red Metallic", bodyColor: "#b91c1c", accentColor: "#18181b", factory: true },
    { id: "factory_codered_oxford", name: "Oxford White", bodyColor: "#f8fafc", accentColor: "#b91c1c", factory: true },
    { id: "factory_codered_dark_matter", name: "Dark Matter Grey", bodyColor: "#334155", accentColor: "#dc2626", factory: true },
    { id: "factory_codered_shadow_black", name: "Shadow Black", bodyColor: "#0f172a", accentColor: "#ef4444", factory: true },
  ],
};

export interface CarLiveryDef {
  id: string;
  name: string;
  desc: string;
  price: number;
  exclusive_to?: string;
}

export const CAR_LIVERIES: CarLiveryDef[] = [
  { id: "none", name: "Clean Stock", desc: "pure factory paint, no decals", price: 0 },
  { id: "stripes_twin", name: "Twin Stripes", desc: "classic over-the-top racing stripes", price: 400 },
  { id: "stripe_side", name: "Side Speed Stripe", desc: "crisp horizontal motorsport stripe", price: 350 },
  { id: "two_tone", name: "Rally Two-Tone", desc: "contrasting lower rocker band & trim", price: 500 },
  { id: "checker", name: "Checkered Flag", desc: "pixel-checker racing skirt", price: 600 },
  { id: "carbon_hood", name: "Carbon Hood", desc: "exposed weave bonnet & dark roof", price: 750 },
  // Car-exclusive liveries
  { id: "subaru_stars", name: "555 Rally Stars", desc: "iconic gold Subaru star cluster", price: 2500, exclusive_to: "impreza" },
  { id: "r5_turbo_rally", name: "Turbo Elf Rally", desc: "classic French Group B blocks", price: 2200, exclusive_to: "renault5_turbo" },
  { id: "audi_rally_e", name: "Audi Sport Rally", desc: "quattro diagonal slash livery", price: 2800, exclusive_to: "audi_a1_rally_e" },
  { id: "mini_rally", name: "Cooper Rally 37", desc: "bonnet stripes & roundel #37", price: 1500, exclusive_to: "mini_cooper" },
  { id: "rx7_spirit", name: "Rotary Street", desc: "katana side slash & rotor mark", price: 2000, exclusive_to: "rx7" },
  { id: "dark_horse_track", name: "Dark Horse Pack", desc: "matte track stripe & cyan pin", price: 2400, exclusive_to: "mustang_dark_horse" },
  { id: "gtr_nismo", name: "NISMO Track Spec", desc: "red aero skirt & white slash", price: 3000, exclusive_to: "gtr" },
  { id: "bentley_gt3", name: "Continental GT3", desc: "endurance gold slash & #07", price: 3200, exclusive_to: "bentley_continental" },
  { id: "sls_gt3", name: "AMG GT3 Silver", desc: "red/cyan gullwing race livery", price: 3500, exclusive_to: "mercedes_sls" },
];

export interface EngineSwapDef {
  id: string;
  name: string;
  code: string;
  desc: string;
  price: number;
  powerMult: number;
  topMult: number;
  gripDelta: number;
  piBonus: number;
  pitchMult: number;
}

export const ENGINE_SWAPS: EngineSwapDef[] = [
  { id: "stock", name: "Stock Engine", code: "OEM", desc: "original factory powerplant", price: 0, powerMult: 1.0, topMult: 1.0, gripDelta: 0, piBonus: 0, pitchMult: 1.0 },
  { id: "k20_turbo", name: "2.0L Turbo I4", code: "K20T", desc: "lightweight high-rev boost swap", price: 2500, powerMult: 1.12, topMult: 1.06, gripDelta: 0.03, piBonus: 35, pitchMult: 1.18 },
  { id: "2jz_gte", name: "3.0L Twin-Turbo I6", code: "2JZ-GTE", desc: "legendary forged inline-six boost monster", price: 6000, powerMult: 1.24, topMult: 1.14, gripDelta: 0.0, piBonus: 70, pitchMult: 1.06 },
  { id: "ls3_v8", name: "6.2L Supercharged V8", code: "LS-SC", desc: "brutal V8 torque (unlocks blower hood)", price: 11000, powerMult: 1.36, topMult: 1.18, gripDelta: -0.02, piBonus: 105, pitchMult: 0.86 },
  { id: "v10_52", name: "5.2L High-Rev V10", code: "5.2 V10", desc: "razor-sharp exotic naturally aspirated V10", price: 18000, powerMult: 1.48, topMult: 1.26, gripDelta: 0.02, piBonus: 140, pitchMult: 1.22 },
  { id: "v12_tt", name: "6.5L Twin-Turbo V12", code: "TT V12", desc: "relentless 12-cylinder hypercar pull", price: 28000, powerMult: 1.62, topMult: 1.34, gripDelta: 0.01, piBonus: 180, pitchMult: 1.12 },
  { id: "quad_w16", name: "8.0L Quad-Turbo W16", code: "QUAD W16", desc: "four turbos, pure top-speed madness", price: 45000, powerMult: 1.78, topMult: 1.44, gripDelta: 0.04, piBonus: 220, pitchMult: 0.94 },
];

export const COSMETIC_CATALOG = {
  wheelStyle: [
    { id: "stock", name: "Stock", desc: "factory wheel setup", price: 0 },
    { id: "five_spoke", name: "5-Spoke Star", desc: "classic deep-dish alloy", price: 350 },
    { id: "te37", name: "TE37 6-Spoke", desc: "chunky forged street rim", price: 550 },
    { id: "mesh", name: "BBS Mesh", desc: "split Y-spoke motorsport", price: 600 },
    { id: "beadlock", name: "Drag Beadlock", desc: "fat slick & bolted ring", price: 850 },
    { id: "multi_spoke", name: "Multi-Spoke", desc: "fine touring rim", price: 500 },
    { id: "aero_disc", name: "Aero Turbofan", desc: "solid track wheel cover", price: 750 },
  ],
  wheelColor: [
    { id: "stock", name: "Stock", hex: "", price: 0 },
    { id: "silver", name: "Silver", hex: "#e4e4e7", price: 150 },
    { id: "black", name: "Matte Black", hex: "#18181b", price: 200 },
    { id: "bronze", name: "Bronze", hex: "#b45309", price: 300 },
    { id: "gold", name: "Gold", hex: "#eab308", price: 400 },
    { id: "gunmetal", name: "Gunmetal", hex: "#64748b", price: 200 },
    { id: "white", name: "White", hex: "#f8fafc", price: 220 },
    { id: "lime", name: "Acid Lime", hex: "#b6ff00", price: 350 },
    { id: "cyan", name: "Cyan", hex: "#00e5ff", price: 350 },
    { id: "red", name: "Hot Red", hex: "#ef4444", price: 350 },
  ],
  tireStyle: [
    { id: "street", name: "Street Radial", desc: "clean factory sidewall", price: 0 },
    { id: "semi_slick", name: "Semi-Slick", desc: "track compound stripe", price: 400 },
    { id: "drag_slick", name: "Drag Slick", desc: "fat meaty wrinkle wall", price: 800 },
    { id: "whitewall", name: "Whitewall", desc: "classic retro cream band", price: 450 },
    { id: "lettered", name: "Race Lettered", desc: "yellow/white markings", price: 550 },
    { id: "redline", name: "Redline", desc: "heritage crimson ring", price: 450 },
  ],
  frontBumper: [
    { id: "stock", name: "Stock", desc: "factory front bumper", price: 0 },
    { id: "lip", name: "Chin Lip", desc: "low street lip spoiler", price: 400 },
    { id: "splitter", name: "Race Splitter", desc: "extended blade + struts", price: 750 },
    { id: "canards", name: "Aero Canards", desc: "splitter + dive planes", price: 1100 },
  ],
  rearBumper: [
    { id: "stock", name: "Stock", desc: "factory rear bumper", price: 0 },
    { id: "diffuser", name: "Diffuser", desc: "finned lower valance", price: 450 },
    { id: "track", name: "Track Aero", desc: "deep diffuser + tow hook", price: 800 },
    { id: "chute", name: "Drag Chute", desc: "diffuser + chute pack", price: 1250 },
  ],
  underglow: [
    { id: "none", name: "Off", hex: "", price: 0 },
    { id: "lime", name: "Acid Lime", hex: "#b6ff00", price: 500 },
    { id: "cyan", name: "Neon Cyan", hex: "#00e5ff", price: 500 },
    { id: "pink", name: "Hot Pink", hex: "#ff2fb9", price: 500 },
    { id: "purple", name: "Violet", hex: "#a855f7", price: 500 },
    { id: "red", name: "Crimson", hex: "#ef4444", price: 500 },
    { id: "blue", name: "Blue", hex: "#3b82f6", price: 500 },
    { id: "amber", name: "Amber", hex: "#f59e0b", price: 500 },
    { id: "white", name: "Ice White", hex: "#f8fafc", price: 450 },
  ],
  blower: [
    { id: "none", name: "Stock Hood", desc: "clean factory bonnet", price: 0 },
    { id: "blower", name: "Chrome Blower", desc: "supercharger w/ butterflies", price: 1400 },
    { id: "drag_scoop", name: "Drag Bugcatcher", desc: "tall matte intake scoop", price: 1650 },
  ],
};

export const BLOWER_ELIGIBLE_CAR_IDS = new Set<string>([
  "cortina_mk1",
  "cortina_mk3_gxl",
  "granada",
  "focus_rs_2008",
  "discovery",
  "falcon_xa_gt",
  "gt500",
  "challenger_1970",
  "challenger_2018",
  "bmwm5",
  "bmw_m2_2026",
  "mustang_dark_horse",
  "audirs6",
  "corvette_zr1_2008",
  "gtr",
  "aston_db11",
  "bentley_continental",
  "mercedes_sls",
  "hennessey_exorcist",
  "mustang_code_red",
]);

export const CARS = [
  { id: "fiesta", name: "Ford Fiesta", year: "2012", price: 0, power: 1.0, top: 1.0, grip: 1.0, gears: 5, base_pi: 360, car_class: "C" as ForzaCarClass, blurb: "the starter shopping trolley" },
  { id: "cortina_mk1", name: "Ford Cortina Mk1", year: "1964", price: 2400, power: 1.06, top: 1.02, grip: 0.94, gears: 4, base_pi: 395, car_class: "C" as ForzaCarClass, blurb: "classic 60s British saloon in Glacier Blue" },
  { id: "cortina_mk3_gxl", name: "Ford Cortina Mk3 GXL", year: "1971", price: 3800, power: 1.14, top: 1.08, grip: 0.92, gears: 4, base_pi: 435, car_class: "C" as ForzaCarClass, blurb: "Coke-bottle 70s saloon in Pacific Blue" },
  { id: "discovery", name: "Land Rover Discovery 1", year: "1993", price: 5000, power: 1.05, top: 0.95, grip: 1.25, gears: 5, base_pi: 455, car_class: "C" as ForzaCarClass, blurb: "heavy, grippy, stubborn" },
  { id: "mini_cooper", name: "Mini Cooper S", year: "2006", price: 7500, power: 1.2, top: 1.12, grip: 1.22, gears: 6, base_pi: 470, car_class: "C" as ForzaCarClass, blurb: "go-kart handling & contrast roof" },
  { id: "granada", name: "Ford Granada Mk1", year: "1974", price: 8000, power: 1.24, top: 1.15, grip: 0.96, gears: 4, base_pi: 525, car_class: "B" as ForzaCarClass, blurb: "rear-drive classic, zero grip" },
  { id: "falcon_xa_gt", name: "Ford Falcon XA GT", year: "1974", price: 11000, power: 1.34, top: 1.22, grip: 1.06, gears: 4, base_pi: 565, car_class: "B" as ForzaCarClass, blurb: "Aussie 351 Cleveland V8 fastback legend" },
  { id: "renault5_turbo", name: "Renault 5 Turbo", year: "1980", price: 13500, power: 1.38, top: 1.2, grip: 1.28, gears: 5, base_pi: 590, car_class: "B" as ForzaCarClass, blurb: "classic widebody mid-engine Group B icon" },
  { id: "impreza", name: "Subaru Impreza WRX", year: "1998", price: 14000, power: 1.42, top: 1.24, grip: 1.3, gears: 5, base_pi: 610, car_class: "B" as ForzaCarClass, blurb: "all-wheel-drive rocket launch" },
  { id: "focus_rs_2008", name: "Ford Focus RS", year: "2008", price: 16500, power: 1.46, top: 1.3, grip: 1.24, gears: 6, base_pi: 618, car_class: "B" as ForzaCarClass, blurb: "305HP 2.5L 5-cylinder turbo Mk2 hot hatch" },
  { id: "rx7", name: "Mazda RX-7 FD3S", year: "1995", price: 19500, power: 1.5, top: 1.36, grip: 1.26, gears: 5, base_pi: 625, car_class: "B" as ForzaCarClass, blurb: "twin-turbo 13B rotary legend" },
  { id: "gt500", name: "1965 Shelby GT500", year: "1965", price: 24000, power: 1.56, top: 1.35, grip: 1.05, gears: 4, base_pi: 640, car_class: "B" as ForzaCarClass, blurb: "big-block V8 muscle icon" },
  { id: "challenger_1970", name: "1970 Dodge Challenger R/T", year: "1970", price: 26500, power: 1.6, top: 1.38, grip: 1.08, gears: 4, base_pi: 648, car_class: "B" as ForzaCarClass, blurb: "426 Hemi classic muscle with vinyl roof" },
  { id: "bmwm5", name: "BMW M5", year: "2008", price: 32000, power: 1.65, top: 1.45, grip: 1.22, gears: 7, base_pi: 715, car_class: "A" as ForzaCarClass, blurb: "5.0L V10 executive Autobahn missile" },
  { id: "audi_a1_rally_e", name: "Audi A1 Rally", year: "2014", price: 36000, power: 1.7, top: 1.42, grip: 1.44, gears: 6, base_pi: 725, car_class: "A" as ForzaCarClass, blurb: "2.0L turbo quattro rally hatch" },
  { id: "bmw_m2_2026", name: "BMW M2", year: "2026", price: 39000, power: 1.72, top: 1.48, grip: 1.34, gears: 8, base_pi: 735, car_class: "A" as ForzaCarClass, blurb: "473HP twin-turbo G87 widebody coupe" },
  { id: "mustang_dark_horse", name: "Ford Mustang Dark Horse", year: "2024", price: 41000, power: 1.73, top: 1.5, grip: 1.26, gears: 6, base_pi: 745, car_class: "A" as ForzaCarClass, blurb: "S650 5.0L Coyote V8 track weapon" },
  { id: "challenger_2018", name: "Dodge Challenger SRT Hellcat", year: "2018", price: 42500, power: 1.78, top: 1.52, grip: 1.22, gears: 8, base_pi: 755, car_class: "A" as ForzaCarClass, blurb: "707HP supercharged 6.2L V8 widebody" },
  { id: "audirs6", name: "Audi RS6 Avant", year: "2023", price: 44000, power: 1.74, top: 1.5, grip: 1.36, gears: 8, base_pi: 760, car_class: "A" as ForzaCarClass, blurb: "twin-turbo V8 quattro super-wagon" },
  { id: "porsche911", name: "Porsche 911 GT3", year: "2022", price: 54000, power: 1.8, top: 1.54, grip: 1.42, gears: 7, base_pi: 790, car_class: "A" as ForzaCarClass, blurb: "9,000 RPM flat-six track scalpel" },
  { id: "corvette_zr1_2008", name: "Chevrolet Corvette ZR1", year: "2008", price: 68000, power: 1.88, top: 1.62, grip: 1.32, gears: 6, base_pi: 835, car_class: "S" as ForzaCarClass, blurb: "638HP supercharged LS9 Blue Devil" },
  { id: "gtr", name: "Nissan GT-R R35", year: "2024", price: 72000, power: 1.9, top: 1.6, grip: 1.45, gears: 6, base_pi: 855, car_class: "S" as ForzaCarClass, blurb: "Godzilla twin-turbo V6 AWD launch king" },
  { id: "aston_db11", name: "Aston Martin DB11", year: "2017", price: 74000, power: 1.89, top: 1.63, grip: 1.38, gears: 8, base_pi: 825, car_class: "S" as ForzaCarClass, blurb: "5.2L twin-turbo V12 British grand tourer" },
  { id: "audi_r8", name: "Audi R8 V10 Plus", year: "2016", price: 76000, power: 1.91, top: 1.64, grip: 1.42, gears: 7, base_pi: 850, car_class: "S" as ForzaCarClass, blurb: "602HP mid-engine 5.2L V10 quattro" },
  { id: "ferrari458", name: "Ferrari 458 Italia", year: "2010", price: 78000, power: 1.92, top: 1.62, grip: 1.28, gears: 7, base_pi: 840, car_class: "S" as ForzaCarClass, blurb: "naturally aspirated V8 screamer" },
  { id: "bentley_continental", name: "Bentley Continental GT", year: "2024", price: 82000, power: 1.94, top: 1.65, grip: 1.36, gears: 8, base_pi: 830, car_class: "S" as ForzaCarClass, blurb: "new Speed V8 hybrid grand tourer" },
  { id: "aventador", name: "Lamborghini Aventador", year: "2011", price: 60000, power: 1.85, top: 1.55, grip: 1.15, gears: 7, base_pi: 880, car_class: "S" as ForzaCarClass, blurb: "v12, all noise, all speed" },
  { id: "mercedes_sls", name: "Mercedes-AMG SLS", year: "2011", price: 92000, power: 1.98, top: 1.68, grip: 1.34, gears: 7, base_pi: 865, car_class: "S" as ForzaCarClass, blurb: "6.2L V8 gullwing icon" },
  { id: "hennessey_exorcist", name: "Hennessey Exorcist", year: "2018", price: 96000, power: 1.99, top: 1.7, grip: 1.36, gears: 10, base_pi: 895, car_class: "S" as ForzaCarClass, blurb: "1,000HP supercharged Camaro ZL1 demon slayer" },
  { id: "mustang_code_red", name: "Shelby Mustang Code Red", year: "2022", price: 108000, power: 2.05, top: 1.75, grip: 1.38, gears: 7, base_pi: 915, car_class: "S" as ForzaCarClass, blurb: "1,300HP twin-turbo GT500 drag monster" },
  { id: "mclarenp1", name: "McLaren P1", year: "2013", price: 110000, power: 2.02, top: 1.72, grip: 1.38, gears: 7, base_pi: 925, car_class: "S" as ForzaCarClass, blurb: "twin-turbo hybrid hypercar weapon" },
  { id: "veyron", name: "Bugatti Veyron", year: "2005", price: 150000, power: 2.1, top: 1.8, grip: 1.35, gears: 7, base_pi: 960, car_class: "X" as ForzaCarClass, blurb: "quad-turbo w16 madness" },
  { id: "chiron", name: "Bugatti Chiron", year: "2018", price: 185000, power: 2.22, top: 1.92, grip: 1.42, gears: 7, base_pi: 980, car_class: "X" as ForzaCarClass, blurb: "1,500HP quad-turbo W16 hyper-GT" },
  { id: "jesko", name: "Koenigsegg Jesko", year: "2021", price: 225000, power: 2.34, top: 2.05, grip: 1.44, gears: 9, base_pi: 995, car_class: "X" as ForzaCarClass, blurb: "1,600HP 9-speed Light Speed megacar" },
];

export const FEATURED_DISCOUNT = 0.4;
export const SET_REWARD_PER_ITEM = 150;

export interface LevelRewardDef {
  level: number;
  title: string;
  coins?: number;
  diamonds?: number;
  item_id?: string;
}

export const LEVEL_REWARDS: LevelRewardDef[] = [
  { level: 2, title: "First Steps", coins: 150, diamonds: 2 },
  { level: 5, title: "Rookie Glow Theme", coins: 250, diamonds: 5, item_id: "lvl_site_rookie" },
  { level: 10, title: "Hyperion Slope Ball", coins: 400, diamonds: 5, item_id: "lvl_slope_hyperion" },
  { level: 15, title: "Arcade Horizon Theme", coins: 500, diamonds: 8, item_id: "lvl_site_horizon" },
  { level: 25, title: "Midnight Obsidian Cue", coins: 750, diamonds: 10, item_id: "lvl_pool_cue_shadow" },
  { level: 40, title: "Cobalt Overdrive Theme", coins: 1000, diamonds: 15, item_id: "lvl_site_overdrive" },
  { level: 50, title: "Solar Milestone Cache", coins: 1200, diamonds: 15 },
  { level: 60, title: "Royal Amethyst Pool Table", coins: 1400, diamonds: 18, item_id: "lvl_pool_table_amethyst" },
  { level: 75, title: "Solar Flare Theme", coins: 1800, diamonds: 22, item_id: "lvl_site_solar" },
  { level: 100, title: "Century Crimson Theme", coins: 2500, diamonds: 30, item_id: "lvl_site_century" },
  { level: 125, title: "Apex Bonus Stash", coins: 3000, diamonds: 35 },
  { level: 150, title: "Astral Void Theme", coins: 3500, diamonds: 40, item_id: "lvl_site_astral" },
  { level: 175, title: "Starlight Reserve", coins: 4200, diamonds: 50 },
  { level: 200, title: "Mythic Prism Theme", coins: 5000, diamonds: 60, item_id: "lvl_site_prism" },
  { level: 250, title: "Obsidian Crown Chessboard", coins: 7500, diamonds: 80, item_id: "lvl_chess_obsidian" },
  { level: 300, title: "Eternal Inferno Theme", coins: 10000, diamonds: 100, item_id: "lvl_site_inferno" },
  { level: 350, title: "Nebula Pulse Background", coins: 14000, diamonds: 125, item_id: "lvl_bg_nebula" },
  { level: 400, title: "Celestial Dawn Theme", coins: 20000, diamonds: 175, item_id: "lvl_site_celestial" },
  { level: 450, title: "Quantum Hypercore Ball", coins: 30000, diamonds: 250, item_id: "lvl_slope_quantum" },
  { level: 500, title: "Immortal 500 Legend Theme", coins: 50000, diamonds: 500, item_id: "lvl_site_immortal" },
];

export const MAX_LEVEL = 500;

export function xpForLevel(level: number): number {
  const l = Math.max(1, Math.min(MAX_LEVEL, Math.floor(level)));
  if (l <= 1) return 0;
  return Math.floor(85 * (l - 1) + 1.2 * Math.pow(l - 1, 1.85));
}

export function levelFromXp(rawXp: number): {
  level: number;
  xp: number;
  currentLevelXp: number;
  nextLevelXp: number;
  progress: number;
} {
  const xp = Math.max(0, Math.floor(rawXp || 0));
  let lo = 1;
  let hi = MAX_LEVEL;
  while (lo < hi) {
    const mid = Math.ceil((lo + hi) / 2);
    if (xpForLevel(mid) <= xp) lo = mid;
    else hi = mid - 1;
  }
  const level = lo;
  const currentLevelXp = xpForLevel(level);
  if (level >= MAX_LEVEL) {
    return { level: MAX_LEVEL, xp, currentLevelXp, nextLevelXp: currentLevelXp, progress: 1 };
  }
  const nextLevelXp = xpForLevel(level + 1);
  const span = Math.max(1, nextLevelXp - currentLevelXp);
  const progress = Math.max(0, Math.min(1, (xp - currentLevelXp) / span));
  return { level, xp, currentLevelXp, nextLevelXp, progress };
}

export const STYLE_SETS: Record<string, string[]> = {};
for (const item of Object.values(ALL_ITEMS_BY_ID)) {
  const s = item.slot === "site" ? themeStyle(item) : undefined;
  if (s && !item.secret && !item.level_exclusive) {
    if (!STYLE_SETS[s]) STYLE_SETS[s] = [];
    STYLE_SETS[s].push(item.id);
  }
}

function getIsoDayKey(): { key: string; endsAt: string } {
  const now = new Date();
  const key = now.toISOString().slice(0, 10);
  const tomorrow = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1));
  return { key, endsAt: tomorrow.toISOString() };
}

export function featuredItem() {
  const { key, endsAt } = getIsoDayKey();
  const pool = BASE_SHOP_ITEMS.filter((i) => i.slot === "site" && (i.price ?? 0) > 0 && !i.secret).sort((a, b) =>
    a.id.localeCompare(b.id)
  );
  let hash = 0;
  for (let i = 0; i < key.length; i++) hash = (hash * 31 + key.charCodeAt(i)) >>> 0;
  const item = pool[hash % pool.length];
  return { item, key, endsAt };
}

export function featuredPrice(itemId: string, base: number): number {
  const { item } = featuredItem();
  return item.id === itemId ? Math.round(base * (1 - FEATURED_DISCOUNT)) : base;
}

export const WALL_OF_FAME_NAMES = [
  "Raayan Zaid", "Reuben Rampersad", "Johnnie Wardle", "Sam Moss",
  "Tyler Davey", "Ayden Lai", "Aron Halldorsson", "Mark Lazar",
  "Lewis Fiddaman", "J1_Splashy", "Toby Gibson", "Sam Lee",
  "Adam De Silva", "Matthew Jones", "Max Drew", "Lucy Sawyer",
  "Bob Roads", "Daniel Folorunso", "Callum Adam", "Thomas Breault",
  "Samuel Searly", "Jonah Feitz", "Riley Colquhoun", "Edwin Paul",
  "Zac Stein", "Tobi Mathias", "The Biologist?", "Lewis Byrnes",
  "Matthew Talbot", "Alberto Garea", "Dylan Watson-Jones",
  "Louis Honeybourne",
];
