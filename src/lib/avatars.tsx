import React from "react";
import {
  Anchor,
  Atom,
  Award,
  Bird,
  Bomb,
  Bot,
  Bug,
  Cat,
  Clock,
  Coffee,
  Compass,
  Cpu,
  Crown,
  Dna,
  Dog,
  Eye,
  Feather,
  Fish,
  Flame,
  Gamepad2,
  Gem,
  Ghost,
  Headphones,
  Heart,
  Hourglass,
  Infinity as InfinityIcon,
  Medal,
  Moon,
  Music,
  Orbit,
  Rabbit,
  Radar,
  Rat,
  Rocket,
  Shield,
  Skull,
  Snowflake,
  Sparkles,
  Squirrel,
  Star,
  Sun,
  Swords,
  Target,
  Telescope,
  Tornado,
  Trophy,
  Turtle,
  Wand2,
  Zap,
} from "lucide-react";

export interface AvatarItemDef {
  id: string;
  name: string;
  rarity: "common" | "rare" | "epic" | "legendary" | "mythic";
  free?: boolean;
  price_diamonds?: number;
  icon: React.ComponentType<{ size?: number; className?: string }>;
}

export const AVATAR_DEFINITIONS: AvatarItemDef[] = [
  // Stock Free (12 unique icons)
  { id: "cat", name: "Cat", rarity: "common", free: true, icon: Cat },
  { id: "dog", name: "Dog", rarity: "common", free: true, icon: Dog },
  { id: "rabbit", name: "Rabbit", rarity: "common", free: true, icon: Rabbit },
  { id: "bird", name: "Bird", rarity: "common", free: true, icon: Bird },
  { id: "fish", name: "Fish", rarity: "common", free: true, icon: Fish },
  { id: "turtle", name: "Turtle", rarity: "common", free: true, icon: Turtle },
  { id: "squirrel", name: "Squirrel", rarity: "common", free: true, icon: Squirrel },
  { id: "rat", name: "Mouse", rarity: "common", free: true, icon: Rat },
  { id: "robot", name: "Robot", rarity: "common", free: true, icon: Bot },
  { id: "ghost", name: "Ghost", rarity: "common", free: true, icon: Ghost },
  { id: "skull", name: "Skull", rarity: "common", free: true, icon: Skull },
  { id: "crown", name: "Crown", rarity: "common", free: true, icon: Crown },

  // Common (+8, 2 💎)
  { id: "flame", name: "Flame", rarity: "common", price_diamonds: 2, icon: Flame },
  { id: "heart", name: "Heart", rarity: "common", price_diamonds: 2, icon: Heart },
  { id: "star", name: "Star", rarity: "common", price_diamonds: 2, icon: Star },
  { id: "moon", name: "Crescent Moon", rarity: "common", price_diamonds: 2, icon: Moon },
  { id: "sun", name: "Sun", rarity: "common", price_diamonds: 2, icon: Sun },
  { id: "bug", name: "Bug", rarity: "common", price_diamonds: 2, icon: Bug },
  { id: "coffee", name: "Coffee Cup", rarity: "common", price_diamonds: 2, icon: Coffee },
  { id: "music", name: "Music Note", rarity: "common", price_diamonds: 2, icon: Music },

  // Rare (+8, 5 💎)
  { id: "rocket", name: "Rocket", rarity: "rare", price_diamonds: 5, icon: Rocket },
  { id: "zap", name: "Lightning Bolt", rarity: "rare", price_diamonds: 5, icon: Zap },
  { id: "shield", name: "Shield", rarity: "rare", price_diamonds: 5, icon: Shield },
  { id: "swords", name: "Crossed Swords", rarity: "rare", price_diamonds: 5, icon: Swords },
  { id: "wand", name: "Magic Wand", rarity: "rare", price_diamonds: 5, icon: Wand2 },
  { id: "anchor", name: "Anchor", rarity: "rare", price_diamonds: 5, icon: Anchor },
  { id: "compass", name: "Compass", rarity: "rare", price_diamonds: 5, icon: Compass },
  { id: "gamepad", name: "Gamepad", rarity: "rare", price_diamonds: 5, icon: Gamepad2 },

  // Epic (+8, 10 💎)
  { id: "eye", name: "Eye", rarity: "epic", price_diamonds: 10, icon: Eye },
  { id: "feather", name: "Feather", rarity: "epic", price_diamonds: 10, icon: Feather },
  { id: "snowflake", name: "Snowflake", rarity: "epic", price_diamonds: 10, icon: Snowflake },
  { id: "tornado", name: "Tornado", rarity: "epic", price_diamonds: 10, icon: Tornado },
  { id: "bomb", name: "Bomb", rarity: "epic", price_diamonds: 10, icon: Bomb },
  { id: "target", name: "Target", rarity: "epic", price_diamonds: 10, icon: Target },
  { id: "headphones", name: "Headphones", rarity: "epic", price_diamonds: 10, icon: Headphones },
  { id: "cpu", name: "Microchip", rarity: "epic", price_diamonds: 10, icon: Cpu },

  // Legendary (+7, 20 💎)
  { id: "medal", name: "Medal", rarity: "legendary", price_diamonds: 20, icon: Medal },
  { id: "trophy", name: "Trophy", rarity: "legendary", price_diamonds: 20, icon: Trophy },
  { id: "atom", name: "Atom", rarity: "legendary", price_diamonds: 20, icon: Atom },
  { id: "dna", name: "DNA Helix", rarity: "legendary", price_diamonds: 20, icon: Dna },
  { id: "orbit", name: "Planet Orbit", rarity: "legendary", price_diamonds: 20, icon: Orbit },
  { id: "hourglass", name: "Hourglass", rarity: "legendary", price_diamonds: 20, icon: Hourglass },
  { id: "telescope", name: "Telescope", rarity: "legendary", price_diamonds: 20, icon: Telescope },

  // Mythic (+6, 35 💎)
  { id: "gem", name: "Diamond Gem", rarity: "mythic", price_diamonds: 35, icon: Gem },
  { id: "sparkles", name: "Sparkles", rarity: "mythic", price_diamonds: 35, icon: Sparkles },
  { id: "clock", name: "Clock", rarity: "mythic", price_diamonds: 35, icon: Clock },
  { id: "infinity", name: "Infinity", rarity: "mythic", price_diamonds: 35, icon: InfinityIcon },
  { id: "radar", name: "Radar", rarity: "mythic", price_diamonds: 35, icon: Radar },
  { id: "award", name: "Award Ribbon", rarity: "mythic", price_diamonds: 35, icon: Award },
];

export const RARITY_BORDER_COLORS: Record<string, string> = {
  common: "border-[var(--eb-line)] text-[var(--eb-white)] bg-[var(--eb-surface-2)]",
  rare: "border-blue-500/60 text-blue-400 bg-blue-500/10",
  epic: "border-purple-500/60 text-purple-400 bg-purple-500/10",
  legendary: "border-amber-500/70 text-amber-400 bg-amber-500/15",
  mythic: "border-red-500/80 text-red-400 bg-red-500/20",
};

export const AVATAR_KEYS = AVATAR_DEFINITIONS.map((a) => a.id);

export function AvatarIcon({
  name,
  size = 16,
  className = "",
  ...props
}: {
  name?: string;
  size?: number;
  className?: string;
}) {
  const id = name === "bot" ? "robot" : name;
  const item = AVATAR_DEFINITIONS.find((a) => a.id === id) || AVATAR_DEFINITIONS[0];
  const Icon = item.icon || Cat;
  return <Icon size={size} className={className} {...props} />;
}
