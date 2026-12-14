import type { ShopItem } from "@/context/AuthContext";

const STORE_THEMES: Array<[string, string, string, number, [string, string, string, string, string]]> = [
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

const STORE_THEME_ITEMS: ShopItem[] = STORE_THEMES.map(([id, name, style, price, c]) => ({
  id,
  slot: "site",
  name,
  price,
  value: c[2],
  alt: c[0],
  pattern: patternForStyle(style),
  theme: { style, c },
}));

export const FALLBACK_SHOP_ITEMS: ShopItem[] = [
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

  // Pool Tables
  { id: "pool_table_default", slot: "pool_table", name: "Tournament Blue Felt", price: 0, value: "#0d5c9c", pattern: "solid", alt: "#093d69" },
  { id: "pool_table_green", slot: "pool_table", name: "Classic Pub Green", price: 200, value: "#126b3a", pattern: "solid", alt: "#0b4725" },
  { id: "pool_table_burgundy", slot: "pool_table", name: "Royal Burgundy Felt", price: 450, value: "#78182a", pattern: "solid", alt: "#520e1b" },
  { id: "pool_table_charcoal", slot: "pool_table", name: "Pro Charcoal Slate", price: 600, value: "#232830", pattern: "checker", alt: "#161a20" },
  { id: "pool_table_neon", slot: "pool_table", name: "Cyber Neon Felt", price: 950, value: "#14082e", pattern: "stripes", alt: "#00e5ff" },
  { id: "pool_table_gold", slot: "pool_table", name: "High Roller Gold Trim", price: 1500, value: "#0a3622", pattern: "chrome", alt: "#ffbf00" },

  // Bowling Balls & Pins
  { id: "bowling_ball_default", slot: "bowling_ball", name: "House Cobalt Ball", price: 0, value: "#38bdf8", pattern: "solid", alt: "#0284c7" },
  { id: "bowling_ball_crimson", slot: "bowling_ball", name: "Crimson Flame Ball", price: 250, value: "#ef4444", pattern: "chrome", alt: "#7f1d1d" },
  { id: "bowling_ball_lime", slot: "bowling_ball", name: "Toxic Lime Swirl", price: 350, value: "#84cc16", pattern: "stripes", alt: "#14532d" },
  { id: "bowling_ball_galaxy", slot: "bowling_ball", name: "Cosmic Nebula Ball", price: 700, value: "#6d28d9", pattern: "stars", alt: "#38bdf8" },
  { id: "bowling_ball_gold", slot: "bowling_ball", name: "24K Pro Gold Ball", price: 1100, value: "#f59e0b", pattern: "chrome", alt: "#fde047" },
  { id: "bowling_ball_prism", slot: "bowling_ball", name: "Prismatic Strike Ball", price: 1400, value: "#ff2fb9", pattern: "rainbow", alt: "#00e5ff" },
  { id: "bowling_pins_default", slot: "bowling_pins", name: "Classic Maple & Red Pins", price: 0, value: "#fafaf7", pattern: "stripes", alt: "#dc2626" },
  { id: "bowling_pins_neon", slot: "bowling_pins", name: "Cyber Neon Pins", price: 450, value: "#0f172a", pattern: "stripes", alt: "#00e5ff" },
  { id: "bowling_pins_obsidian", slot: "bowling_pins", name: "Obsidian Magenta Pins", price: 750, value: "#18181b", pattern: "stripes", alt: "#ff2fb9" },
  { id: "bowling_pins_gold", slot: "bowling_pins", name: "Championship Gold Pins", price: 950, value: "#facc15", pattern: "chrome", alt: "#78350f" },

  // Golf
  { id: "golf_ball_default", slot: "golf_ball", name: "Tour Dimple White", price: 0, value: "#f8fafc", pattern: "solid", alt: "#0f172a" },
  { id: "golf_ball_neon", slot: "golf_ball", name: "Hi-Vis Volt Lime", price: 200, value: "#b6ff00", pattern: "solid", alt: "#14532d" },
  { id: "golf_ball_magenta", slot: "golf_ball", name: "Hyper Magenta Orb", price: 350, value: "#ff2fb9", pattern: "chrome", alt: "#ffffff" },
  { id: "golf_ball_sakura", slot: "golf_ball", name: "Tokyo Sakura Pearl", price: 500, value: "#fda4af", pattern: "dots", alt: "#fff1f2" },
  { id: "golf_ball_vice", slot: "golf_ball", name: "Vice Tour Chrome", price: 650, value: "#ff4da6", pattern: "stripes", alt: "#00e5ff" },
  { id: "golf_ball_gold", slot: "golf_ball", name: "Master Trophy Gold", price: 800, value: "#facc15", pattern: "chrome", alt: "#713f12" },
  { id: "golf_ball_galaxy", slot: "golf_ball", name: "Starlight Comet Ball", price: 950, value: "#312e81", pattern: "stars", alt: "#38bdf8" },
  { id: "golf_ball_rainbow", slot: "golf_ball", name: "Chroma Prism Ball", price: 1300, value: "#ff0066", pattern: "rainbow", alt: "#00e5ff" },
  { id: "golf_club_default", slot: "golf_club", name: "Classic Tour Steel Set", price: 0, value: "#cbd5e1", pattern: "solid", alt: "#1e293b" },
  { id: "golf_club_carbon", slot: "golf_club", name: "Stealth Carbon Blades", price: 450, value: "#18181b", pattern: "stripes", alt: "#38bdf8" },
  { id: "golf_club_heritage", slot: "golf_club", name: "Goodwood Heritage Hickory", price: 650, value: "#8b5a2b", pattern: "chrome", alt: "#166534" },
  { id: "golf_club_chrome", slot: "golf_club", name: "Mirror Titanium Pro", price: 850, value: "#f1f5f9", pattern: "chrome", alt: "#64748b" },
  { id: "golf_club_vice", slot: "golf_club", name: "Vice Sunset Tour Bag", price: 1100, value: "#ff4da6", pattern: "stripes", alt: "#00e5ff" },
  { id: "golf_club_papaya", slot: "golf_club", name: "McLaren Papaya Aero Set", price: 1250, value: "#ff8000", pattern: "chrome", alt: "#0090d0" },
  { id: "golf_club_gold", slot: "golf_club", name: "24K Championship Gold", price: 1450, value: "#fbbf24", pattern: "chrome", alt: "#78350f" },
  { id: "golf_trail_default", slot: "golf_trail", name: "Classic Aero Ribbon", price: 0, value: "#f8fafc", pattern: "solid", alt: "#94a3b8" },
  { id: "golf_trail_emerald", slot: "golf_trail", name: "Fairway Emerald Mist", price: 300, value: "#34d399", pattern: "solid", alt: "#065f46" },
  { id: "golf_trail_cyan", slot: "golf_trail", name: "Electric Tracer Cyan", price: 550, value: "#00e5ff", pattern: "chrome", alt: "#0284c7" },
  { id: "golf_trail_gold", slot: "golf_trail", name: "Golden Tour Comet", price: 750, value: "#fbbf24", pattern: "chrome", alt: "#f59e0b" },
  { id: "golf_trail_sakura", slot: "golf_trail", name: "Tokyo Blossom Petals", price: 900, value: "#ff8ad1", pattern: "dots", alt: "#fbcfe8" },
  { id: "golf_trail_vice", slot: "golf_trail", name: "Vice Neon Sunset", price: 1050, value: "#ff4da6", pattern: "stripes", alt: "#00e5ff" },
  { id: "golf_trail_rainbow", slot: "golf_trail", name: "Chroma Pro Spectrum", price: 1400, value: "#ff0066", pattern: "rainbow", alt: "#00e5ff" },
  { id: "golf_theme_default", slot: "golf_theme", name: "Neon Links Turf", price: 0, value: "#0b2413", pattern: "stripes", alt: "#b6ff00" },
  { id: "golf_theme_sakura", slot: "golf_theme", name: "Cherry Blossom Garden", price: 550, value: "#162d24", pattern: "dots", alt: "#ff8ad1" },
  { id: "golf_theme_sunset", slot: "golf_theme", name: "Desert Canyon Resort", price: 650, value: "#683314", pattern: "stripes", alt: "#fbbf24" },
  { id: "golf_theme_frost", slot: "golf_theme", name: "Alpine Ice Glade", price: 800, value: "#0c2942", pattern: "chrome", alt: "#bae6fd" },
  { id: "golf_theme_royal", slot: "golf_theme", name: "Championship Emerald", price: 1000, value: "#064e3b", pattern: "checker", alt: "#facc15" },

  // Paintball Wraps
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

  // Stumbl Rush Skins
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

  // Default Per-Game Starter Slots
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

  // Classic Whole-Site Themes
  { id: "site_default", slot: "site", name: "Default Y2K", price: 0, value: "#b6ff00", pattern: "solid" },
  { id: "site_mono", slot: "site", name: "Mono Terminal", price: 400, value: "#45ff8f", pattern: "solid" },
  { id: "site_vapor", slot: "site", name: "Vapourwave", price: 600, value: "#ff71ce", pattern: "solid" },
  { id: "site_matrix", slot: "site", name: "Matrix Green", price: 600, value: "#00ff41", pattern: "solid" },
  { id: "site_sunset", slot: "site", name: "Sunset Arcade", price: 800, value: "#ff8a3d", pattern: "solid" },
  { id: "site_ice", slot: "site", name: "Ice Cold", price: 800, value: "#7ae7ff", pattern: "solid" },
  { id: "site_bubblegum", slot: "site", name: "Bubblegum", price: 1000, value: "#ff4fa3", pattern: "solid" },
  { id: "site_gold", slot: "site", name: "Gold Plated", price: 1600, value: "#ffbf00", pattern: "chrome", alt: "#7a5c00" },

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
