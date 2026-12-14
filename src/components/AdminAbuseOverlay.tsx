import React, { useEffect, useRef, useState } from "react";
import { AlertTriangle, Box, Crown, Flame, Snowflake, Sparkles, X, Zap } from "lucide-react";
import { api, wsUrl } from "@/lib/api";
import { isAnyGameActive, subscribeActiveGame } from "@/lib/activeGame";
import { toast } from "@/components/ui/sonner";

export interface AbuseEffect {
  id: string;
  type: string;
  intensity: number;
  started_at: string;
  expires_at: string | null;
  triggered_by: string;
}

export interface AbusePopup {
  id: string;
  title: string;
  message: string;
  style: "chaos" | "snow" | "party" | "alert" | "gold";
  cta_tab?: string;
  cta_label?: string;
  from_username: string;
  created_at: string;
  expires_at: string | null;
}

export interface AbuseState {
  effects: AbuseEffect[];
  popups: AbusePopup[];
  global_discount_pct: number;
  global_discount_label: string;
  global_discount_expires_at: string | null;
  item_discounts: Record<string, { pct: number; label: string; expires_at: string | null }>;
}

const EMPTY_STATE: AbuseState = {
  effects: [],
  popups: [],
  global_discount_pct: 0,
  global_discount_label: "",
  global_discount_expires_at: null,
  item_discounts: {},
};

const POPUP_STYLES: Record<string, { border: string; badge: string; icon: React.ComponentType<{ size?: number }> }> = {
  chaos: { border: "#ff2fb9", badge: "ADMIN ABUSE", icon: Zap },
  snow: { border: "#38bdf8", badge: "BLIZZARD EVENT", icon: Snowflake },
  party: { border: "#b6ff00", badge: "PARTY DROP", icon: Sparkles },
  alert: { border: "#ef4444", badge: "SYSTEM ALERT", icon: AlertTriangle },
  gold: { border: "#facc15", badge: "GOLDEN DROP", icon: Crown },
};

interface Particle {
  kind: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  rot: number;
  vr: number;
  color: string;
  alpha: number;
  char?: string;
  life?: number;
  maxLife?: number;
}

export default function AdminAbuseOverlay({ onTab }: { onTab: (tab: string) => void }) {
  const [state, setState] = useState<AbuseState>(EMPTY_STATE);
  const [dismissedPopups, setDismissedPopups] = useState<string[]>([]);
  const [gameActive, setGameActive] = useState(() => isAnyGameActive());
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const effectsRef = useRef<AbuseEffect[]>([]);

  useEffect(() => {
    setGameActive(isAnyGameActive());
    return subscribeActiveGame(() => setGameActive(isAnyGameActive()));
  }, []);

  useEffect(() => {
    effectsRef.current = state.effects;
  }, [state.effects]);

  // Connect to /api/ws/events with auto-reconnect + initial REST fetch
  useEffect(() => {
    let alive = true;
    let ws: WebSocket | null = null;
    let reconnectTimer: number | null = null;
    let pingTimer: number | null = null;

    api("/abuse/state")
      .then((s) => {
        if (alive && s) setState(s);
      })
      .catch(() => {});

    const connect = () => {
      if (!alive) return;
      ws = new WebSocket(wsUrl("/api/ws/events"));

      ws.onopen = () => {
        pingTimer = window.setInterval(() => {
          if (ws && ws.readyState === WebSocket.OPEN) {
            ws.send(JSON.stringify({ type: "ping" }));
          }
        }, 25000);
      };

      ws.onmessage = (ev) => {
        try {
          const msg = JSON.parse(ev.data);
          if (msg.state) {
            setState(msg.state);
          }
          if (msg.type === "abuse_discount") {
            window.dispatchEvent(new CustomEvent("eb:abuse-update", { detail: { refreshShop: true } }));
            if (msg.cleared) {
              toast("Admin flash sale ended");
            } else {
              toast.success(`Shop Sale Active: ${msg.pct}% OFF!`);
            }
          } else if (msg.type === "abuse_lucky_blocks") {
            window.dispatchEvent(new CustomEvent("eb:abuse-update", { detail: { refreshUser: true } }));
            toast.success(`Admin dropped ${msg.count} FREE ${msg.crate_name}!`);
          } else if (msg.type === "abuse_chaos") {
            window.dispatchEvent(
              new CustomEvent("eb:abuse-update", { detail: { refreshShop: true, refreshUser: true } })
            );
            toast.success("ADMIN ABUSE HOUR TRIGGERED!");
          } else if (msg.type === "abuse_effect" && msg.effect) {
            toast(`Admin spawned ${msg.effect.type.replace(/_/g, " ").toUpperCase()}!`);
          }
        } catch {
          // ignore
        }
      };

      ws.onclose = () => {
        if (pingTimer) window.clearInterval(pingTimer);
        if (alive) {
          reconnectTimer = window.setTimeout(connect, 3500);
        }
      };
    };

    connect();

    return () => {
      alive = false;
      if (reconnectTimer) window.clearTimeout(reconnectTimer);
      if (pingTimer) window.clearInterval(pingTimer);
      if (ws) {
        try {
          ws.close();
        } catch {
          // ignore
        }
      }
    };
  }, []);

  // Prune expired effects & popups client-side every second
  useEffect(() => {
    const iv = window.setInterval(() => {
      const now = Date.now();
      setState((prev) => {
        const nextEffects = prev.effects.filter((e) => !e.expires_at || Date.parse(e.expires_at) > now);
        const nextPopups = prev.popups.filter((p) => !p.expires_at || Date.parse(p.expires_at) > now);
        if (nextEffects.length === prev.effects.length && nextPopups.length === prev.popups.length) {
          return prev;
        }
        return { ...prev, effects: nextEffects, popups: nextPopups };
      });
    }, 1000);
    return () => window.clearInterval(iv);
  }, []);

  // Body classes for CSS effects (disco_fever, glitch_storm, gravity_flip)
  useEffect(() => {
    const types = new Set(state.effects.map((e) => e.type));
    document.body.classList.toggle("eb-abuse-disco", types.has("disco_fever"));
    document.body.classList.toggle("eb-abuse-glitch", types.has("glitch_storm"));
    document.body.classList.toggle("eb-abuse-float", types.has("gravity_flip"));
    return () => {
      document.body.classList.remove("eb-abuse-disco", "eb-abuse-glitch", "eb-abuse-float");
    };
  }, [state.effects]);

  // Canvas particle engine (Snowflakes, Confetti, Matrix Rain, Meteors, Fireworks, Golden Coins)
  const hasCanvasEffects = state.effects.some((e) =>
    ["snowflakes", "confetti_rain", "matrix_rain", "meteor_shower", "fireworks", "golden_hour"].includes(e.type)
  );

  useEffect(() => {
    if (!hasCanvasEffects) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener("resize", resize);

    const particles: Particle[] = [];
    const CONFETTI_COLORS = ["#b6ff00", "#ff2fb9", "#00e5ff", "#facc15", "#fb923c", "#a78bfa", "#ffffff"];
    const MATRIX_CHARS = "01アイウエオカキクケコ★⚡$%";
    let lastTime = performance.now();
    let fireworkCooldown = 0;
    let rafId = 0;

    const spawn = (kind: string, fromTop = false): Particle => {
      const w = canvas.width;
      const h = canvas.height;
      if (kind === "snowflakes") {
        return {
          kind,
          x: Math.random() * w,
          y: fromTop ? -12 : Math.random() * h,
          vx: (Math.random() - 0.5) * 32,
          vy: 42 + Math.random() * 68,
          size: 2.2 + Math.random() * 5.2,
          rot: Math.random() * Math.PI * 2,
          vr: (Math.random() - 0.5) * 1.4,
          color: Math.random() > 0.25 ? "#ffffff" : "#bae6fd",
          alpha: 0.55 + Math.random() * 0.45,
        };
      }
      if (kind === "confetti_rain") {
        return {
          kind,
          x: Math.random() * w,
          y: fromTop ? -15 : Math.random() * h,
          vx: (Math.random() - 0.5) * 90,
          vy: 110 + Math.random() * 140,
          size: 5 + Math.random() * 7,
          rot: Math.random() * Math.PI * 2,
          vr: (Math.random() - 0.5) * 7,
          color: CONFETTI_COLORS[Math.floor(Math.random() * CONFETTI_COLORS.length)],
          alpha: 0.9,
        };
      }
      if (kind === "matrix_rain") {
        return {
          kind,
          x: Math.floor(Math.random() * (w / 18)) * 18,
          y: fromTop ? -20 : Math.random() * h,
          vx: 0,
          vy: 180 + Math.random() * 180,
          size: 14,
          rot: 0,
          vr: 0,
          color: Math.random() > 0.15 ? "#22c55e" : "#b6ff00",
          alpha: 0.55 + Math.random() * 0.45,
          char: MATRIX_CHARS[Math.floor(Math.random() * MATRIX_CHARS.length)],
        };
      }
      if (kind === "meteor_shower") {
        return {
          kind,
          x: Math.random() * w * 1.2,
          y: -20,
          vx: -260 - Math.random() * 200,
          vy: 240 + Math.random() * 180,
          size: 2 + Math.random() * 2.5,
          rot: 0,
          vr: 0,
          color: Math.random() > 0.5 ? "#00e5ff" : "#ff2fb9",
          alpha: 0.95,
        };
      }
      // golden_hour
      return {
        kind: "golden_hour",
        x: Math.random() * w,
        y: fromTop ? -18 : Math.random() * h,
        vx: (Math.random() - 0.5) * 40,
        vy: 100 + Math.random() * 110,
        size: 7 + Math.random() * 5,
        rot: Math.random() * Math.PI * 2,
        vr: (Math.random() - 0.5) * 4,
        color: "#facc15",
        alpha: 0.95,
      };
    };

    const drawSnowflake = (p: Particle) => {
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.globalAlpha = p.alpha;
      ctx.fillStyle = p.color;
      ctx.strokeStyle = p.color;
      if (p.size > 4.6) {
        ctx.lineWidth = 1.2;
        for (let i = 0; i < 3; i++) {
          ctx.beginPath();
          ctx.moveTo(-p.size, 0);
          ctx.lineTo(p.size, 0);
          ctx.stroke();
          ctx.rotate(Math.PI / 3);
        }
      } else {
        ctx.beginPath();
        ctx.arc(0, 0, p.size * 0.7, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    };

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      const activeEffects = effectsRef.current;
      const activeTypes = new Set(activeEffects.map((e) => e.type));

      ctx.clearRect(0, 0, canvas.width, canvas.height);

      // Maintain particle pools per active effect
      const targets: Record<string, number> = {
        snowflakes: activeTypes.has("snowflakes") ? 130 : 0,
        confetti_rain: activeTypes.has("confetti_rain") ? 85 : 0,
        matrix_rain: activeTypes.has("matrix_rain") ? 75 : 0,
        meteor_shower: activeTypes.has("meteor_shower") ? 18 : 0,
        golden_hour: activeTypes.has("golden_hour") ? 55 : 0,
      };

      for (const [kind, target] of Object.entries(targets)) {
        if (target <= 0) continue;
        const count = particles.filter((p) => p.kind === kind).length;
        for (let i = count; i < target; i++) {
          particles.push(spawn(kind, count > 0));
        }
      }

      if (activeTypes.has("fireworks")) {
        fireworkCooldown -= dt;
        if (fireworkCooldown <= 0) {
          fireworkCooldown = 0.55 + Math.random() * 0.55;
          const cx = canvas.width * (0.15 + Math.random() * 0.7);
          const cy = canvas.height * (0.15 + Math.random() * 0.45);
          const color = CONFETTI_COLORS[Math.floor(Math.random() * CONFETTI_COLORS.length)];
          for (let i = 0; i < 28; i++) {
            const ang = (i / 28) * Math.PI * 2 + Math.random() * 0.2;
            const spd = 80 + Math.random() * 190;
            particles.push({
              kind: "fireworks",
              x: cx,
              y: cy,
              vx: Math.cos(ang) * spd,
              vy: Math.sin(ang) * spd,
              size: 2.5 + Math.random() * 2.5,
              rot: 0,
              vr: 0,
              color,
              alpha: 1,
              life: 0,
              maxLife: 0.9 + Math.random() * 0.5,
            });
          }
        }
      }

      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        if (p.kind !== "fireworks" && !activeTypes.has(p.kind)) {
          particles.splice(i, 1);
          continue;
        }

        if (p.kind === "snowflakes") {
          p.x += (p.vx + Math.sin(now * 0.0014 + p.y * 0.02) * 22) * dt;
        } else {
          p.x += p.vx * dt;
        }
        p.y += p.vy * dt;
        p.rot += p.vr * dt;

        if (p.kind === "fireworks") {
          p.vy += 170 * dt;
          p.life = (p.life || 0) + dt;
          p.alpha = Math.max(0, 1 - p.life / (p.maxLife || 1));
          if (p.life >= (p.maxLife || 1)) {
            particles.splice(i, 1);
            continue;
          }
          ctx.save();
          ctx.globalAlpha = p.alpha;
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
          continue;
        }

        if (p.y > canvas.height + 30 || p.x < -60 || p.x > canvas.width + 60) {
          particles[i] = spawn(p.kind, true);
          continue;
        }

        if (p.kind === "snowflakes") {
          drawSnowflake(p);
        } else if (p.kind === "confetti_rain") {
          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rot);
          ctx.globalAlpha = p.alpha;
          ctx.fillStyle = p.color;
          ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2);
          ctx.restore();
        } else if (p.kind === "matrix_rain") {
          ctx.save();
          ctx.globalAlpha = p.alpha;
          ctx.fillStyle = p.color;
          ctx.font = `bold ${p.size}px monospace`;
          ctx.fillText(p.char || "1", p.x, p.y);
          ctx.restore();
        } else if (p.kind === "meteor_shower") {
          ctx.save();
          ctx.strokeStyle = p.color;
          ctx.lineWidth = p.size;
          ctx.globalAlpha = p.alpha;
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(p.x - p.vx * 0.08, p.y - p.vy * 0.08);
          ctx.stroke();
          ctx.restore();
        } else if (p.kind === "golden_hour") {
          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.scale(Math.max(0.25, Math.abs(Math.cos(p.rot))), 1);
          ctx.globalAlpha = p.alpha;
          ctx.fillStyle = "#facc15";
          ctx.strokeStyle = "#92400e";
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.arc(0, 0, p.size, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        }
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", resize);
    };
  }, [hasCanvasEffects]);

  const visiblePopup = !gameActive
    ? state.popups.find((p) => !dismissedPopups.includes(p.id))
    : null;

  const isSnowing = state.effects.some((e) => e.type === "snowflakes");

  return (
    <>
      {hasCanvasEffects && (
        <canvas
          ref={canvasRef}
          className="fixed inset-0 pointer-events-none"
          style={{ zIndex: 90 }}
          data-testid="abuse-effects-canvas"
        />
      )}

      {isSnowing && (
        <div
          className="fixed inset-0 pointer-events-none"
          style={{
            zIndex: 89,
            boxShadow: "inset 0 0 80px rgba(186, 230, 253, 0.25)",
          }}
        />
      )}

      {visiblePopup && (
        <div
          className="fixed bottom-4 right-4 max-w-sm w-[calc(100vw-2rem)] p-4 border-2 shadow-2xl space-y-2.5"
          style={{
            zIndex: 95,
            backgroundColor: "var(--eb-surface, #121216)",
            backgroundImage: `linear-gradient(160deg, ${(POPUP_STYLES[visiblePopup.style] || POPUP_STYLES.chaos).border}24 0%, rgba(12,13,18,0.98) 55%, rgba(10,11,15,1) 100%)`,
            borderColor: (POPUP_STYLES[visiblePopup.style] || POPUP_STYLES.chaos).border,
            boxShadow: `0 12px 36px rgba(0,0,0,0.85), 0 0 28px ${(POPUP_STYLES[visiblePopup.style] || POPUP_STYLES.chaos).border}44`,
          }}
          data-testid="abuse-popup-card"
        >
          {(() => {
            const st = POPUP_STYLES[visiblePopup.style] || POPUP_STYLES.chaos;
            const Icon = st.icon;
            return (
              <>
                <div className="flex items-center justify-between gap-2">
                  <span
                    className="inline-flex items-center gap-1.5 text-[10px] font-mono font-bold px-2 py-0.5 border"
                    style={{ borderColor: st.border, color: st.border, backgroundColor: "rgba(9,10,14,0.9)" }}
                  >
                    <Icon size={12} /> {st.badge} · FROM {visiblePopup.from_username.toUpperCase()}
                  </span>
                  <button
                    className="eb-icon"
                    onClick={() => setDismissedPopups((ids) => [...ids, visiblePopup.id])}
                    aria-label="Dismiss popup"
                    data-testid="abuse-popup-close"
                  >
                    <X size={14} />
                  </button>
                </div>
                <div className="text-sm font-bold text-white flex items-center gap-2">
                  <Flame size={15} style={{ color: st.border }} /> {visiblePopup.title}
                </div>
                <p className="text-xs font-mono leading-relaxed text-slate-200">{visiblePopup.message}</p>
                <div className="flex items-center gap-2 pt-1">
                  {visiblePopup.cta_tab && (
                    <button
                      className="eb-btn eb-btn-sm"
                      onClick={() => {
                        onTab(visiblePopup.cta_tab!);
                        setDismissedPopups((ids) => [...ids, visiblePopup.id]);
                      }}
                      data-testid="abuse-popup-cta"
                    >
                      <Box size={12} /> {visiblePopup.cta_label || "CHECK IT OUT"}
                    </button>
                  )}
                  <button
                    className="eb-toggle text-[10px]"
                    onClick={() => setDismissedPopups((ids) => [...ids, visiblePopup.id])}
                  >
                    DISMISS
                  </button>
                </div>
              </>
            );
          })()}
        </div>
      )}
    </>
  );
}
