import type { SkinItemLike } from "@/lib/skins";

export const BALL_COLORS: Record<number, string> = {
  0: "#ffffff",
  1: "#facc15",
  2: "#2563eb",
  3: "#dc2626",
  4: "#9333ea",
  5: "#f97316",
  6: "#16a34a",
  7: "#991b1b",
  8: "#111111",
  9: "#facc15",
  10: "#2563eb",
  11: "#dc2626",
  12: "#9333ea",
  13: "#f97316",
  14: "#16a34a",
  15: "#991b1b",
};

export interface Ball {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  potted: boolean;
}

export interface Pocket {
  x: number;
  y: number;
  r: number;
}

export interface TableThemeStyle {
  id: string;
  name: string;
  felt: string;
  feltBorder: string;
  wood: string;
  pattern?: string;
  accent?: string;
}

export const VW = 760;
export const VH = 420;
export const RAIL = 36;
export const PLAY_X = RAIL;
export const PLAY_Y = RAIL;
export const PLAY_W = VW - RAIL * 2;
export const PLAY_H = VH - RAIL * 2;
export const BALL_R = 11;
export const POCKET_R = 19;

export const POCKETS: Pocket[] = [
  { x: PLAY_X + 2, y: PLAY_Y + 2, r: POCKET_R },
  { x: PLAY_X + PLAY_W / 2, y: PLAY_Y - 3, r: POCKET_R - 2 },
  { x: PLAY_X + PLAY_W - 2, y: PLAY_Y + 2, r: POCKET_R },
  { x: PLAY_X + 2, y: PLAY_Y + PLAY_H - 2, r: POCKET_R },
  { x: PLAY_X + PLAY_W / 2, y: PLAY_Y + PLAY_H + 3, r: POCKET_R - 2 },
  { x: PLAY_X + PLAY_W - 2, y: PLAY_Y + PLAY_H - 2, r: POCKET_R },
];

export function tableStyleFromItem(item: (SkinItemLike & { id?: string; name?: string }) | null | undefined): TableThemeStyle {
  const main = item?.value || "#0d5c9c";
  const alt = item?.alt || "#093d69";
  const isGold = item?.id?.includes("gold") || alt === "#ffbf00";
  return {
    id: item?.id || "pool_table_default",
    name: item?.name || "TOURNAMENT BLUE",
    felt: main,
    feltBorder: alt,
    wood: isGold ? "#2b1f07" : item?.pattern === "chrome" ? "#12141a" : "#1c140d",
    pattern: item?.pattern,
    accent: alt,
  };
}

export function createRack(): Ball[] {
  const list: Ball[] = [
    {
      id: 0,
      x: PLAY_X + PLAY_W * 0.25,
      y: PLAY_Y + PLAY_H * 0.5,
      vx: 0,
      vy: 0,
      r: BALL_R,
      potted: false,
    },
  ];
  const rackX = PLAY_X + PLAY_W * 0.72;
  const rackY = PLAY_Y + PLAY_H * 0.5;
  const dy = BALL_R * 2.02;
  const dx = BALL_R * Math.sqrt(3) * 1.02;
  const rackOrder = [
    [1],
    [9, 2],
    [3, 8, 10],
    [11, 4, 12, 5],
    [6, 13, 7, 14, 15],
  ];
  rackOrder.forEach((row, colIdx) => {
    const colX = rackX + colIdx * dx;
    const startY = rackY - ((row.length - 1) * dy) / 2;
    row.forEach((ballNum, rowIdx) => {
      list.push({
        id: ballNum,
        x: colX,
        y: startY + rowIdx * dy,
        vx: 0,
        vy: 0,
        r: BALL_R,
        potted: false,
      });
    });
  });
  return list;
}

export function findSafeCueSpot(balls: Ball[]): { x: number; y: number } {
  const baseX = PLAY_X + PLAY_W * 0.25;
  const baseY = PLAY_Y + PLAY_H * 0.5;
  const candidates = [
    { x: baseX, y: baseY },
    { x: baseX, y: baseY - 34 },
    { x: baseX, y: baseY + 34 },
    { x: baseX - 34, y: baseY },
    { x: baseX + 34, y: baseY },
    { x: baseX - 34, y: baseY - 34 },
    { x: baseX - 34, y: baseY + 34 },
    { x: baseX, y: baseY - 68 },
    { x: baseX, y: baseY + 68 },
  ];
  for (const pt of candidates) {
    const blocked = balls.some(
      (b) => b.id !== 0 && !b.potted && Math.hypot(b.x - pt.x, b.y - pt.y) < BALL_R * 2.2
    );
    if (!blocked) return pt;
  }
  return { x: baseX, y: baseY };
}

export function stepPoolPhysics(
  balls: Ball[],
  onEvent?: (type: "clack" | "cushion" | "pocket" | "scratch", ballId?: number) => void
): { anyMoving: boolean; newlyPotted: number[] } {
  let anyMoving = false;
  const newlyPotted: number[] = [];
  const friction = 0.985;

  for (let i = 0; i < balls.length; i++) {
    const b = balls[i];
    if (b.potted) continue;

    if (Math.abs(b.vx) > 0.02 || Math.abs(b.vy) > 0.02) {
      anyMoving = true;
      b.x += b.vx;
      b.y += b.vy;
      b.vx *= friction;
      b.vy *= friction;

      if (Math.abs(b.vx) < 0.04 && Math.abs(b.vy) < 0.04) {
        b.vx = 0;
        b.vy = 0;
      }

      let sunk = false;
      for (const p of POCKETS) {
        if (Math.hypot(b.x - p.x, b.y - p.y) < p.r + 1) {
          b.potted = true;
          b.vx = 0;
          b.vy = 0;
          sunk = true;
          newlyPotted.push(b.id);
          onEvent?.(b.id === 0 ? "scratch" : "pocket", b.id);
          break;
        }
      }
      if (sunk) continue;

      if (b.x - b.r < PLAY_X) {
        b.x = PLAY_X + b.r;
        b.vx = Math.abs(b.vx) * 0.86;
        onEvent?.("cushion");
      } else if (b.x + b.r > PLAY_X + PLAY_W) {
        b.x = PLAY_X + PLAY_W - b.r;
        b.vx = -Math.abs(b.vx) * 0.86;
        onEvent?.("cushion");
      }
      if (b.y - b.r < PLAY_Y) {
        b.y = PLAY_Y + b.r;
        b.vy = Math.abs(b.vy) * 0.86;
        onEvent?.("cushion");
      } else if (b.y + b.r > PLAY_Y + PLAY_H) {
        b.y = PLAY_Y + PLAY_H - b.r;
        b.vy = -Math.abs(b.vy) * 0.86;
        onEvent?.("cushion");
      }
    }
  }

  for (let i = 0; i < balls.length; i++) {
    for (let j = i + 1; j < balls.length; j++) {
      const b1 = balls[i];
      const b2 = balls[j];
      if (b1.potted || b2.potted) continue;

      const dx = b2.x - b1.x;
      const dy = b2.y - b1.y;
      const dist = Math.hypot(dx, dy);

      if (dist < b1.r + b2.r && dist > 0.0001) {
        const nx = dx / dist;
        const ny = dy / dist;
        const overlap = b1.r + b2.r - dist;
        b1.x -= nx * overlap * 0.5;
        b1.y -= ny * overlap * 0.5;
        b2.x += nx * overlap * 0.5;
        b2.y += ny * overlap * 0.5;

        const dvx = b1.vx - b2.vx;
        const dvy = b1.vy - b2.vy;
        const vn = dvx * nx + dvy * ny;
        if (vn > 0) {
          const impulse = vn * 0.96;
          b1.vx -= impulse * nx;
          b1.vy -= impulse * ny;
          b2.vx += impulse * nx;
          b2.vy += impulse * ny;
          onEvent?.("clack");
        }
      }
    }
  }

  return { anyMoving, newlyPotted };
}

export function drawPoolTable(
  ctx: CanvasRenderingContext2D,
  theme: TableThemeStyle,
  balls: Ball[],
  cueOverlay?: {
    show: boolean;
    angle: number;
    power: number;
    charging: boolean;
    cueSkin?: SkinItemLike | null;
  }
) {
  ctx.clearRect(0, 0, VW, VH);
  ctx.fillStyle = theme.wood;
  ctx.fillRect(0, 0, VW, VH);

  ctx.fillStyle = "rgba(0,0,0,0.32)";
  ctx.fillRect(0, 0, VW, 6);
  ctx.fillRect(0, VH - 6, VW, 6);
  ctx.fillRect(0, 0, 6, VH);
  ctx.fillRect(VW - 6, 0, 6, VH);

  // Rail diamonds
  ctx.fillStyle = theme.accent === "#ffbf00" ? "#ffbf00" : "#ffffff";
  [0.25, 0.5, 0.75].forEach((frac) => {
    const sx = PLAY_X + PLAY_W * frac;
    ctx.beginPath();
    ctx.arc(sx, 16, 2.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(sx, VH - 16, 2.5, 0, Math.PI * 2);
    ctx.fill();
  });

  // Felt bed
  ctx.fillStyle = theme.felt;
  ctx.fillRect(PLAY_X, PLAY_Y, PLAY_W, PLAY_H);

  // Optional subtle felt pattern for shop themes (checker/stripes/chrome)
  if (theme.pattern === "checker") {
    ctx.save();
    ctx.beginPath();
    ctx.rect(PLAY_X, PLAY_Y, PLAY_W, PLAY_H);
    ctx.clip();
    ctx.fillStyle = "rgba(255,255,255,0.035)";
    const sz = 24;
    for (let y = PLAY_Y; y < PLAY_Y + PLAY_H; y += sz) {
      for (let x = PLAY_X; x < PLAY_X + PLAY_W; x += sz) {
        if (((x + y) / sz) % 2 === 0) ctx.fillRect(x, y, sz, sz);
      }
    }
    ctx.restore();
  } else if (theme.pattern === "stripes") {
    ctx.save();
    ctx.beginPath();
    ctx.rect(PLAY_X, PLAY_Y, PLAY_W, PLAY_H);
    ctx.clip();
    ctx.strokeStyle = "rgba(0, 229, 255, 0.08)";
    ctx.lineWidth = 8;
    for (let x = PLAY_X - PLAY_H; x < PLAY_X + PLAY_W + PLAY_H; x += 36) {
      ctx.beginPath();
      ctx.moveTo(x, PLAY_Y + PLAY_H);
      ctx.lineTo(x + PLAY_H, PLAY_Y);
      ctx.stroke();
    }
    ctx.restore();
  } else if (theme.pattern === "chrome") {
    const grd = ctx.createLinearGradient(PLAY_X, PLAY_Y, PLAY_X + PLAY_W, PLAY_Y + PLAY_H);
    grd.addColorStop(0, "rgba(255,255,255,0.08)");
    grd.addColorStop(0.5, "rgba(0,0,0,0.08)");
    grd.addColorStop(1, "rgba(255,255,255,0.08)");
    ctx.fillStyle = grd;
    ctx.fillRect(PLAY_X, PLAY_Y, PLAY_W, PLAY_H);
  }

  ctx.lineWidth = 3;
  ctx.strokeStyle = theme.feltBorder;
  ctx.strokeRect(PLAY_X, PLAY_Y, PLAY_W, PLAY_H);

  // Baulk line & rack spot
  ctx.strokeStyle = "rgba(255,255,255,0.12)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(PLAY_X + PLAY_W * 0.25, PLAY_Y);
  ctx.lineTo(PLAY_X + PLAY_W * 0.25, PLAY_Y + PLAY_H);
  ctx.stroke();

  ctx.fillStyle = "rgba(0,0,0,0.25)";
  ctx.beginPath();
  ctx.arc(PLAY_X + PLAY_W * 0.72, PLAY_Y + PLAY_H * 0.5, 3, 0, Math.PI * 2);
  ctx.fill();

  // Pockets
  POCKETS.forEach((p) => {
    ctx.fillStyle = "#1e1b18";
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r + 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#050505";
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.fill();
  });

  // Aiming line + Equipped Cue Stick
  const cue = balls.find((b) => b.id === 0);
  if (cueOverlay?.show && cue && !cue.potted) {
    const ang = cueOverlay.angle;
    const cos = Math.cos(ang);
    const sin = Math.sin(ang);

    let closestDist = 800;
    let targetBall: Ball | null = null;

    for (const b of balls) {
      if (b.id === 0 || b.potted) continue;
      const tox = b.x - cue.x;
      const toy = b.y - cue.y;
      const proj = tox * cos + toy * sin;
      if (proj > 0) {
        const perpDistSq = tox * tox + toy * toy - proj * proj;
        if (perpDistSq < BALL_R * 2 * (BALL_R * 2)) {
          const hitDist = proj - Math.sqrt(BALL_R * 2 * (BALL_R * 2) - perpDistSq);
          if (hitDist > 0 && hitDist < closestDist) {
            closestDist = hitDist;
            targetBall = b;
          }
        }
      }
    }

    const endX = cue.x + cos * closestDist;
    const endY = cue.y + sin * closestDist;

    ctx.setLineDash([4, 4]);
    ctx.strokeStyle = "rgba(255,255,255,0.75)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(cue.x, cue.y);
    ctx.lineTo(endX, endY);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.strokeStyle = "rgba(255,255,255,0.9)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(endX, endY, BALL_R, 0, Math.PI * 2);
    ctx.stroke();

    if (targetBall) {
      const tdx = targetBall.x - endX;
      const tdy = targetBall.y - endY;
      const tLen = Math.hypot(tdx, tdy);
      if (tLen > 0) {
        ctx.strokeStyle = "rgba(250, 204, 21, 0.85)";
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(targetBall.x, targetBall.y);
        ctx.lineTo(targetBall.x + (tdx / tLen) * 58, targetBall.y + (tdy / tLen) * 58);
        ctx.stroke();
      }
    }

    // Cue pull-back scales clearly with charged power
    const cueOffset = 16 + (cueOverlay.power / 100) * 58;
    const cueStartX = cue.x - cos * cueOffset;
    const cueStartY = cue.y - sin * cueOffset;
    const cueEndX = cue.x - cos * (cueOffset + 225);
    const cueEndY = cue.y - sin * (cueOffset + 225);

    const skin = cueOverlay.cueSkin;
    const shaftColor = skin?.value || "#d4a373";
    const buttColor = skin?.alt || "#5c3317";
    const cueGrad = ctx.createLinearGradient(cueStartX, cueStartY, cueEndX, cueEndY);
    if (skin?.pattern === "rainbow") {
      cueGrad.addColorStop(0, "#f4f4f0");
      cueGrad.addColorStop(0.2, "#ff0066");
      cueGrad.addColorStop(0.45, "#ffbf00");
      cueGrad.addColorStop(0.7, "#00e5ff");
      cueGrad.addColorStop(1, "#7c5cff");
    } else if (skin?.pattern === "chrome") {
      cueGrad.addColorStop(0, "#ffffff");
      cueGrad.addColorStop(0.25, shaftColor);
      cueGrad.addColorStop(0.55, buttColor);
      cueGrad.addColorStop(0.75, shaftColor);
      cueGrad.addColorStop(1, buttColor);
    } else {
      cueGrad.addColorStop(0, "#f5eadb");
      cueGrad.addColorStop(0.32, shaftColor);
      cueGrad.addColorStop(0.7, buttColor);
      cueGrad.addColorStop(1, "#16161a");
    }

    ctx.strokeStyle = cueGrad;
    ctx.lineWidth = 5;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(cueStartX, cueStartY);
    ctx.lineTo(cueEndX, cueEndY);
    ctx.stroke();

    // Accent rings on cue wrap if striped/stars
    if (skin?.pattern === "stripes" || skin?.pattern === "stars") {
      ctx.strokeStyle = buttColor;
      ctx.lineWidth = 5;
      for (const t of [0.42, 0.56, 0.7]) {
        const rx1 = cueStartX + (cueEndX - cueStartX) * t;
        const ry1 = cueStartY + (cueEndY - cueStartY) * t;
        const rx2 = cueStartX + (cueEndX - cueStartX) * (t + 0.04);
        const ry2 = cueStartY + (cueEndY - cueStartY) * (t + 0.04);
        ctx.beginPath();
        ctx.moveTo(rx1, ry1);
        ctx.lineTo(rx2, ry2);
        ctx.stroke();
      }
    }

    // Chalked Cue Tip
    ctx.strokeStyle = skin?.pattern === "rainbow" ? "#ff2fb9" : "#00d4ff";
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(cueStartX, cueStartY);
    ctx.lineTo(cueStartX - cos * 5, cueStartY - sin * 5);
    ctx.stroke();

    // Live Charge Gauge next to cue ball while holding mouse down
    if (cueOverlay.charging) {
      const gx = Math.max(PLAY_X + 10, Math.min(PLAY_X + PLAY_W - 86, cue.x - 38));
      const gy = cue.y - 34 < PLAY_Y + 8 ? cue.y + 24 : cue.y - 34;
      ctx.fillStyle = "rgba(0,0,0,0.82)";
      ctx.fillRect(gx, gy, 76, 10);
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 1;
      ctx.strokeRect(gx, gy, 76, 10);
      const pFrac = Math.max(0, Math.min(1, cueOverlay.power / 100));
      ctx.fillStyle = pFrac < 0.45 ? "#b6ff00" : pFrac < 0.8 ? "#ffbf00" : "#ff2fb9";
      ctx.fillRect(gx + 1.5, gy + 1.5, (73) * pFrac, 7);
    }
  }

  // Balls
  balls.forEach((b) => {
    if (b.potted) return;

    ctx.fillStyle = "rgba(0,0,0,0.35)";
    ctx.beginPath();
    ctx.arc(b.x + 2, b.y + 2, b.r, 0, Math.PI * 2);
    ctx.fill();

    const baseColor = BALL_COLORS[b.id] || "#ffffff";
    ctx.fillStyle = b.id > 8 ? "#ffffff" : baseColor;
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
    ctx.fill();

    if (b.id > 8) {
      ctx.fillStyle = baseColor;
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.r * 0.65, 0, Math.PI * 2);
      ctx.fill();
    }

    if (b.id > 0) {
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.r * 0.45, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "#000000";
      ctx.font = "bold 7px monospace";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(String(b.id), b.x, b.y);
    }

    const hl = ctx.createRadialGradient(b.x - b.r * 0.35, b.y - b.r * 0.35, 1, b.x, b.y, b.r);
    hl.addColorStop(0, "rgba(255,255,255,0.75)");
    hl.addColorStop(0.3, "rgba(255,255,255,0.15)");
    hl.addColorStop(1, "rgba(0,0,0,0.4)");
    ctx.fillStyle = hl;
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
    ctx.fill();
  });
}
