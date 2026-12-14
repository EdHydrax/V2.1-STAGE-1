import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { Flame, Minimize2 } from "lucide-react";
import { TimerRing, TimerControls } from "@/components/focus/TimerParts";

/** Distraction-free full-screen focus view. Esc or the button exits. */
export default function FocusFull({ t, label, streak, onStart, onExit }) {
  const ref = useRef(null);
  const exitRef = useRef(onExit);
  exitRef.current = onExit;

  useEffect(() => {
    const onExit = () => exitRef.current();
    ref.current?.requestFullscreen?.().catch(() => {});
    const onKey = (e) => { if (e.key === "Escape") onExit(); };
    let entered = false;
    const onFs = () => { if (document.fullscreenElement) entered = true; else if (entered) onExit(); };
    window.addEventListener("keydown", onKey);
    document.addEventListener("fullscreenchange", onFs);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.removeEventListener("fullscreenchange", onFs);
      if (document.fullscreenElement) document.exitFullscreen?.().catch(() => {});
    };
  }, []);

  return createPortal(
    <div className={`eb-focus-full ${t.phase}`} ref={ref} data-testid="focus-fullscreen">
      <div className="eb-focus-full-top">
        <span><Flame size={14} /> {streak} day streak</span>
        <button className="eb-toggle" onClick={onExit} data-testid="focus-exit-fullscreen"><Minimize2 size={14} /> EXIT</button>
      </div>
      <div className="eb-focus-full-label">{label || (t.phase === "focus" ? "deep work" : "stretch. hydrate. breathe.")}</div>
      <TimerRing remaining={t.remaining} total={t.total} phase={t.phase} size={Math.min(440, window.innerWidth - 60)} />
      <TimerControls t={t} onStart={onStart} />
      <div className="eb-focus-full-hint">space = start / pause · esc = exit</div>
    </div>,
    document.body,
  );
}
