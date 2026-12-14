import { useRef, type MutableRefObject } from "react";

export function useSound(enabledRef: MutableRefObject<boolean>) {
  const ctxRef = useRef<AudioContext | null>(null);
  const beep = (freq = 660, dur = 0.05, type: OscillatorType = "square", vol = 0.04) => {
    if (!enabledRef.current) return;
    try {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!ctxRef.current) ctxRef.current = new AC();
      const ctx = ctxRef.current;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.value = freq;
      gain.gain.value = vol;
      osc.connect(gain).connect(ctx.destination);
      osc.start();
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + dur);
      osc.stop(ctx.currentTime + dur);
    } catch {
      // ignore audio context restrictions
    }
  };
  return {
    hover: () => beep(880, 0.03, "square", 0.02),
    click: () => beep(440, 0.07, "square", 0.05),
    good: () => {
      beep(660, 0.06);
      setTimeout(() => beep(990, 0.09), 60);
    },
  };
}
