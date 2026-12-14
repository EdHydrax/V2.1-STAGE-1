import { useCallback, useEffect, useRef, useState } from "react";

/** Wall-clock based focus/break timer (survives tab throttling). */
export function useFocusTimer(preset, { onFocusDone, onBreakDone }) {
  const [phase, setPhase] = useState("focus");
  const [running, setRunning] = useState(false);
  const [remaining, setRemaining] = useState(preset.focus * 60);
  const endAt = useRef(0);
  const cb = useRef({ onFocusDone, onBreakDone });
  cb.current = { onFocusDone, onBreakDone };

  const total = (phase === "focus" ? preset.focus : preset.rest) * 60;

  useEffect(() => {
    if (running) return;
    setPhase("focus");
    setRemaining(preset.focus * 60);
  }, [preset.focus, preset.rest]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!running) return undefined;
    const id = setInterval(() => {
      const rem = Math.max(0, Math.ceil((endAt.current - Date.now()) / 1000));
      setRemaining(rem);
      if (rem > 0) return;
      if (phase === "focus") {
        cb.current.onFocusDone?.(preset.focus);
        setPhase("break");
        setRemaining(preset.rest * 60);
        endAt.current = Date.now() + preset.rest * 60000;
      } else {
        cb.current.onBreakDone?.();
        setPhase("focus");
        setRemaining(preset.focus * 60);
        setRunning(false);
      }
    }, 250);
    return () => clearInterval(id);
  }, [running, phase, preset.focus, preset.rest]);

  const start = useCallback(() => { endAt.current = Date.now() + remaining * 1000; setRunning(true); }, [remaining]);
  const pause = useCallback(() => {
    setRemaining(Math.max(0, Math.ceil((endAt.current - Date.now()) / 1000)));
    setRunning(false);
  }, []);
  const reset = useCallback(() => { setRunning(false); setPhase("focus"); setRemaining(preset.focus * 60); }, [preset.focus]);
  const skip = useCallback(() => {
    const next = phase === "focus" ? "break" : "focus";
    setRunning(false);
    setPhase(next);
    setRemaining((next === "focus" ? preset.focus : preset.rest) * 60);
  }, [phase, preset.focus, preset.rest]);

  return { phase, running, remaining, total, start, pause, reset, skip };
}

export const fmt = (s) => `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
