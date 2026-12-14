import { useCallback, useEffect, useRef, useState } from "react";
import {
  Brush,
  Circle,
  Download,
  Eraser,
  FlipHorizontal2,
  Minus,
  PaintBucket,
  Pipette,
  Redo2,
  Sparkles,
  Square,
  Trash2,
  Undo2,
  Wand2,
} from "lucide-react";
import { api } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { swatchCss } from "@/lib/skins";
import { useGameActivity } from "@/lib/activeGame";

const W = 760;
const H = 480;
const COLOURS = [
  "#f4f4f0",
  "#0a0a0b",
  "#b6ff00",
  "#00e5ff",
  "#ff2fb9",
  "#ffbf00",
  "#ff4d4d",
  "#7c5cff",
  "#3ddc84",
  "#f97316",
  "#ec4899",
  "#38bdf8",
  "#94a3b8",
  "#7f1d1d",
];

function hexToRgba(hex) {
  const clean = hex.replace("#", "");
  const full = clean.length === 3 ? clean.split("").map((c) => c + c).join("") : clean;
  const num = parseInt(full, 16);
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255, 255];
}

function rgbaToHex(r, g, b) {
  return (
    "#" +
    [r, g, b]
      .map((v) => v.toString(16).padStart(2, "0"))
      .join("")
      .toLowerCase()
  );
}

function floodFill(ctx, startX, startY, fillHex) {
  const x0 = Math.max(0, Math.min(W - 1, Math.floor(startX)));
  const y0 = Math.max(0, Math.min(H - 1, Math.floor(startY)));
  const img = ctx.getImageData(0, 0, W, H);
  const data = img.data;
  const idx0 = (y0 * W + x0) * 4;
  const tr = data[idx0];
  const tg = data[idx0 + 1];
  const tb = data[idx0 + 2];
  const ta = data[idx0 + 3];
  const [fr, fg, fb, fa] = hexToRgba(fillHex);
  if (tr === fr && tg === fg && tb === fb && ta === fa) return;

  const tol = 18;
  const match = (i) =>
    Math.abs(data[i] - tr) <= tol &&
    Math.abs(data[i + 1] - tg) <= tol &&
    Math.abs(data[i + 2] - tb) <= tol &&
    Math.abs(data[i + 3] - ta) <= tol;

  const visited = new Uint8Array(W * H);
  const stack = [x0, y0];
  while (stack.length) {
    const y = stack.pop();
    const x = stack.pop();
    const p = y * W + x;
    if (visited[p]) continue;
    const i = p * 4;
    if (!match(i)) continue;
    visited[p] = 1;
    data[i] = fr;
    data[i + 1] = fg;
    data[i + 2] = fb;
    data[i + 3] = fa;
    if (x > 0 && !visited[p - 1]) stack.push(x - 1, y);
    if (x < W - 1 && !visited[p + 1]) stack.push(x + 1, y);
    if (y > 0 && !visited[p - W]) stack.push(x, y - 1);
    if (y < H - 1 && !visited[p + W]) stack.push(x, y + 1);
  }
  ctx.putImageData(img, 0, 0);
}

export default function Paint() {
  const { user, setUser, skinItem } = useAuth();
  const paintFrame = skinItem("paint_frame", "paint_frame_default");
  const hasCustomFrame = Boolean(paintFrame && paintFrame.id !== "paint_frame_default");
  const canvasRef = useRef(null);
  const drawing = useRef(false);
  const startPt = useRef(null);
  const last = useRef(null);
  const snapshotRef = useRef(null);
  const historyRef = useRef([]);
  const histIdxRef = useRef(-1);
  const strokesRef = useRef(0);

  const [isDrawingUi, setIsDrawingUi] = useState(false);
  const [tool, setTool] = useState("brush"); // brush | fill | line | rect | circle | spray | picker | eraser
  const [colour, setColour] = useState("#b6ff00");
  const [size, setSize] = useState(6);
  const [mirrorX, setMirrorX] = useState(false);
  const [bgTheme, setBgTheme] = useState("#101012");
  const [canUndo, setCanUndo] = useState(false);
  const [canRedo, setCanRedo] = useState(false);
  const [xpNote, setXpNote] = useState("");

  useGameActivity("paint", isDrawingUi);

  const syncHistoryFlags = useCallback(() => {
    setCanUndo(histIdxRef.current > 0);
    setCanRedo(histIdxRef.current >= 0 && histIdxRef.current < historyRef.current.length - 1);
  }, []);

  const pushHistory = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    const snap = ctx.getImageData(0, 0, W, H);
    const trimmed = historyRef.current.slice(0, histIdxRef.current + 1);
    trimmed.push(snap);
    if (trimmed.length > 26) trimmed.shift();
    historyRef.current = trimmed;
    histIdxRef.current = trimmed.length - 1;
    syncHistoryFlags();
  }, [syncHistoryFlags]);

  const fillCanvasBg = useCallback(
    (bgHex) => {
      const ctx = canvasRef.current?.getContext("2d");
      if (!ctx) return;
      if (bgHex === "checker") {
        const s = 16;
        for (let y = 0; y < H; y += s) {
          for (let x = 0; x < W; x += s) {
            ctx.fillStyle = ((x / s + y / s) % 2 === 0) ? "#1e293b" : "#0f172a";
            ctx.fillRect(x, y, s, s);
          }
        }
      } else {
        ctx.fillStyle = bgHex;
        ctx.fillRect(0, 0, W, H);
      }
      pushHistory();
    },
    [pushHistory]
  );

  useEffect(() => {
    fillCanvasBg("#101012");
  }, [fillCanvasBg]);

  const undo = useCallback(() => {
    if (histIdxRef.current <= 0) return;
    histIdxRef.current -= 1;
    const ctx = canvasRef.current?.getContext("2d");
    if (ctx) ctx.putImageData(historyRef.current[histIdxRef.current], 0, 0);
    syncHistoryFlags();
  }, [syncHistoryFlags]);

  const redo = useCallback(() => {
    if (histIdxRef.current >= historyRef.current.length - 1) return;
    histIdxRef.current += 1;
    const ctx = canvasRef.current?.getContext("2d");
    if (ctx) ctx.putImageData(historyRef.current[histIdxRef.current], 0, 0);
    syncHistoryFlags();
  }, [syncHistoryFlags]);

  useEffect(() => {
    const onKey = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z") {
        e.preventDefault();
        if (e.shiftKey) redo();
        else undo();
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "y") {
        e.preventDefault();
        redo();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [undo, redo]);

  const pos = (e) => {
    const rect = canvasRef.current.getBoundingClientRect();
    const p = e.touches ? e.touches[0] : e;
    return {
      x: ((p.clientX - rect.left) / rect.width) * W,
      y: ((p.clientY - rect.top) / rect.height) * H,
    };
  };

  const awardPaintXp = (bonus = 0, isSave = false) => {
    if (!user) return;
    api("/games/play-xp", {
      method: "POST",
      body: {
        game: isSave ? "paint" : "paint_sketch",
        score: Math.min(120, 45 + strokesRef.current + bonus),
        won: isSave,
      },
    })
      .then((d) => {
        if (d?.user) setUser(d.user);
        if (d?.xp_awarded > 0) {
          setXpNote(d.level_up ? `+${d.xp_awarded} XP · LEVEL UP! LV.${d.new_level}` : `+${d.xp_awarded} XP`);
        }
      })
      .catch(() => {});
  };

  const drawSegment = (ctx, a, b, activeColour, width) => {
    ctx.strokeStyle = activeColour;
    ctx.lineWidth = width;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();

    if (mirrorX) {
      ctx.beginPath();
      ctx.moveTo(W - a.x, a.y);
      ctx.lineTo(W - b.x, b.y);
      ctx.stroke();
    }
  };

  const sprayAt = (ctx, pt) => {
    ctx.fillStyle = colour;
    const density = Math.max(14, size * 3);
    const radius = size * 1.8;
    for (let i = 0; i < density; i++) {
      const ang = Math.random() * Math.PI * 2;
      const r = Math.random() * radius;
      const sx = pt.x + Math.cos(ang) * r;
      const sy = pt.y + Math.sin(ang) * r;
      ctx.fillRect(sx, sy, 1.8, 1.8);
      if (mirrorX) ctx.fillRect(W - sx, sy, 1.8, 1.8);
    }
  };

  const drawShape = (ctx, a, b) => {
    ctx.strokeStyle = colour;
    ctx.lineWidth = size;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    const render = (ax, ay, bx, by) => {
      if (tool === "line") {
        ctx.beginPath();
        ctx.moveTo(ax, ay);
        ctx.lineTo(bx, by);
        ctx.stroke();
      } else if (tool === "rect") {
        ctx.strokeRect(ax, ay, bx - ax, by - ay);
      } else if (tool === "circle") {
        const rx = Math.abs(bx - ax) / 2;
        const ry = Math.abs(by - ay) / 2;
        const cx = (ax + bx) / 2;
        const cy = (ay + by) / 2;
        ctx.beginPath();
        ctx.ellipse(cx, cy, Math.max(1, rx), Math.max(1, ry), 0, 0, Math.PI * 2);
        ctx.stroke();
      }
    };

    render(a.x, a.y, b.x, b.y);
    if (mirrorX) render(W - a.x, a.y, W - b.x, b.y);
  };

  const start = (e) => {
    const ctx = canvasRef.current.getContext("2d");
    const p = pos(e);

    if (tool === "picker") {
      const px = ctx.getImageData(Math.floor(p.x), Math.floor(p.y), 1, 1).data;
      setColour(rgbaToHex(px[0], px[1], px[2]));
      setTool("brush");
      return;
    }

    if (tool === "fill") {
      floodFill(ctx, p.x, p.y, colour);
      if (mirrorX) floodFill(ctx, W - p.x, p.y, colour);
      strokesRef.current += 5;
      pushHistory();
      awardPaintXp(15);
      return;
    }

    drawing.current = true;
    setIsDrawingUi(true);
    startPt.current = p;
    last.current = p;

    if (tool === "line" || tool === "rect" || tool === "circle") {
      snapshotRef.current = ctx.getImageData(0, 0, W, H);
    } else if (tool === "spray") {
      sprayAt(ctx, p);
    } else {
      const eraseColor = bgTheme === "checker" ? "#0f172a" : bgTheme;
      drawSegment(ctx, p, { x: p.x + 0.01, y: p.y + 0.01 }, tool === "eraser" ? eraseColor : colour, tool === "eraser" ? size * 2.5 : size);
    }
  };

  const move = (e) => {
    if (!drawing.current) return;
    const ctx = canvasRef.current.getContext("2d");
    const p = pos(e);

    if (tool === "line" || tool === "rect" || tool === "circle") {
      if (snapshotRef.current) ctx.putImageData(snapshotRef.current, 0, 0);
      drawShape(ctx, startPt.current, p);
    } else if (tool === "spray") {
      sprayAt(ctx, p);
    } else {
      const eraseColor = bgTheme === "checker" ? "#0f172a" : bgTheme;
      drawSegment(ctx, last.current, p, tool === "eraser" ? eraseColor : colour, tool === "eraser" ? size * 2.5 : size);
      last.current = p;
    }
    strokesRef.current += 1;
  };

  const end = () => {
    if (!drawing.current) return;
    drawing.current = false;
    setIsDrawingUi(false);
    snapshotRef.current = null;
    startPt.current = null;
    last.current = null;
    pushHistory();
    if (strokesRef.current > 0 && strokesRef.current % 25 === 0) {
      awardPaintXp();
    }
  };

  const clear = () => {
    strokesRef.current = 0;
    fillCanvasBg(bgTheme);
  };

  const download = () => {
    const link = document.createElement("a");
    link.download = "edward-paint.png";
    link.href = canvasRef.current.toDataURL("image/png");
    link.click();
    awardPaintXp(30, true);
  };

  const TOOLS = [
    { id: "brush", label: "BRUSH", icon: Brush, testid: "paint-brush" },
    { id: "fill", label: "FILL", icon: PaintBucket, testid: "paint-fill" },
    { id: "line", label: "LINE", icon: Minus, testid: "paint-line" },
    { id: "rect", label: "RECT", icon: Square, testid: "paint-rect" },
    { id: "circle", label: "CIRCLE", icon: Circle, testid: "paint-circle" },
    { id: "spray", label: "SPRAY", icon: Wand2, testid: "paint-spray" },
    { id: "picker", label: "PICK", icon: Pipette, testid: "paint-picker" },
    { id: "eraser", label: "ERASER", icon: Eraser, testid: "paint-erase" },
  ];

  return (
    <div className="eb-paint" data-testid="game-paint">
      <div className="eb-paint-tools flex-wrap">
        <div className="eb-swatches" data-testid="paint-swatches">
          {COLOURS.map((c) => (
            <button
              key={c}
              className={`eb-swatch ${colour === c && tool !== "eraser" ? "on" : ""}`}
              style={{ background: c }}
              onClick={() => {
                setColour(c);
                if (tool === "eraser" || tool === "picker") setTool("brush");
              }}
              data-testid={`swatch-${c.replace("#", "")}`}
              aria-label={`colour ${c}`}
            />
          ))}
          <label
            title="Custom Colour"
            className="inline-flex items-center gap-1 text-[10px] font-mono px-1.5 py-0.5 border border-white/20 rounded cursor-pointer"
          >
            <span>MIX</span>
            <input
              type="color"
              value={colour}
              onChange={(e) => {
                setColour(e.target.value);
                if (tool === "eraser") setTool("brush");
              }}
              style={{ width: 20, height: 20, padding: 0, border: "none", background: "transparent", cursor: "pointer" }}
              data-testid="paint-color-picker"
            />
          </label>
        </div>

        <div className="flex flex-wrap gap-1.5 items-center">
          {TOOLS.map(({ id, label, icon: Icon, testid }) => (
            <button
              key={id}
              type="button"
              className={`eb-toggle ${tool === id ? "on" : ""}`}
              onClick={() => setTool(id)}
              data-testid={testid}
            >
              <Icon size={13} /> {label}
            </button>
          ))}
        </div>

        <label className="eb-brush">
          SIZE
          <input
            type="range"
            min="2"
            max="46"
            value={size}
            onChange={(e) => setSize(Number(e.target.value))}
            data-testid="paint-size"
          />
          <b>{size}</b>
        </label>

        <button
          type="button"
          className={`eb-toggle ${mirrorX ? "on" : ""}`}
          onClick={() => setMirrorX((v) => !v)}
          data-testid="paint-mirror"
        >
          <FlipHorizontal2 size={13} /> MIRROR
        </button>

        <button type="button" className="eb-toggle" onClick={undo} disabled={!canUndo} data-testid="paint-undo">
          <Undo2 size={13} /> UNDO
        </button>
        <button type="button" className="eb-toggle" onClick={redo} disabled={!canRedo} data-testid="paint-redo">
          <Redo2 size={13} /> REDO
        </button>

        <select
          className="eb-field eb-field-sm"
          value={bgTheme}
          onChange={(e) => {
            setBgTheme(e.target.value);
            fillCanvasBg(e.target.value);
          }}
          aria-label="Canvas Background"
          data-testid="paint-bg"
        >
          <option value="#101012">BG: DARK</option>
          <option value="#f8fafc">BG: WHITE</option>
          <option value="checker">BG: GRID</option>
        </select>

        <button className="eb-btn" onClick={clear} data-testid="paint-clear">
          <Trash2 size={14} /> CLEAR
        </button>
        <button className="eb-btn" onClick={download} data-testid="paint-save">
          <Download size={14} /> SAVE PNG
        </button>
        {xpNote && (
          <span className="text-[11px] font-mono inline-flex items-center gap-1" style={{ color: "var(--eb-cyan)" }}>
            <Sparkles size={12} /> {xpNote}
          </span>
        )}
      </div>

      <div
        className="inline-block max-w-full"
        style={
          hasCustomFrame
            ? {
                ...swatchCss(paintFrame),
                padding: 10,
                borderRadius: 8,
                border: `2px solid ${paintFrame.value || "var(--eb-cyan)"}`,
              }
            : undefined
        }
      >
        <canvas
          ref={canvasRef}
          width={W}
          height={H}
          className="eb-canvas eb-paint-canvas"
          style={{ cursor: tool === "picker" ? "copy" : "crosshair", touchAction: "none" }}
          onMouseDown={start}
          onMouseMove={move}
          onMouseUp={end}
          onMouseLeave={end}
          onTouchStart={start}
          onTouchMove={move}
          onTouchEnd={end}
          data-testid="paint-canvas"
        />
      </div>
    </div>
  );
}
