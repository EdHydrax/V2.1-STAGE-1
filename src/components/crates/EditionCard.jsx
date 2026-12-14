import { useThemeMode } from "@/lib/themes";
import SkinPreview from "@/components/SkinPreview";

export const RARITY_COLORS = {
  common: "#a0a0a8",
  rare: "#00b8e6",
  epic: "#b967ff",
  legendary: "#ffb300",
  mythic: "#ff0066",
};

export const SLOT_LABELS = {
  site: "Whole-Site Theme",
  bg: "Site Background",
  bird: "Flappy Bird Skin",
  snake: "Snake Skin",
  paddle: "Pong Paddle",
  table: "Roulette Table",
  slope_ball: "3D Slope Ball",
  chess_board: "Chess Board",
  pool_cue: "Pool Cue",
  pool_table: "Pool Table",
  weapon_wrap: "Paintball Wrap",
};

export const fmtSupply = () => "unlimited";

export function RarityTag({ rarity }) {
  return (
    <span className="eb-rarity" style={{ color: RARITY_COLORS[rarity], borderColor: RARITY_COLORS[rarity] }}>
      {rarity}
    </span>
  );
}

export default function EditionCard({ edition, footer, testid }) {
  const mode = useThemeMode();
  const slotLabel = SLOT_LABELS[edition.slot] || edition.slot;
  return (
    <div className={`eb-ed-card r-${edition.rarity}`} style={{ borderColor: RARITY_COLORS[edition.rarity], "--rc": RARITY_COLORS[edition.rarity] }} data-testid={testid}>
      <div className="eb-ed-theme"><SkinPreview item={edition} mode={mode} /></div>
      <div className="eb-ed-body">
        <div className="eb-ed-name">{edition.name}</div>
        <div className="eb-ed-meta">
          <RarityTag rarity={edition.rarity} />
          <span className="eb-muted">
            {edition.serial != null ? `#${edition.serial} · ` : ""}{slotLabel}
          </span>
        </div>
        {footer}
      </div>
    </div>
  );
}
