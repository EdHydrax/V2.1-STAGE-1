import { Pause, Play, RotateCcw, SkipForward, Maximize2 } from "lucide-react";
import { fmt } from "@/components/focus/useFocusTimer";

export const PRESETS = [
  ["classic", "CLASSIC", 25, 5],
  ["power", "POWER HOUR", 50, 10],
  ["deep", "DEEP SPRINT", 90, 20],
  ["hotlap", "HOT LAP", 15, 3],
  ["custom", "CUSTOM", null, null],
];

export function TimerRing({ remaining, total, phase, size = 260 }) {
  const r = size / 2 - 14;
  const c = 2 * Math.PI * r;
  const pct = total ? remaining / total : 0;
  return (
    <div className={`eb-ring eb-ring-${phase}`} style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        <circle cx={size / 2} cy={size / 2} r={r} className="eb-ring-track" />
        <circle cx={size / 2} cy={size / 2} r={r} className="eb-ring-fill"
          strokeDasharray={c} strokeDashoffset={c * (1 - pct)} transform={`rotate(-90 ${size / 2} ${size / 2})`} />
      </svg>
      <div className="eb-ring-center">
        <span className="eb-ring-phase" data-testid="focus-phase">{phase === "focus" ? "FOCUS" : "BREAK"}</span>
        <span className="eb-ring-time" data-testid="focus-timer-display">{fmt(remaining)}</span>
      </div>
    </div>
  );
}

export function TimerControls({ t, onStart, onFull }) {
  return (
    <div className="eb-focus-controls">
      {t.running ? (
        <button className="eb-btn" onClick={t.pause} data-testid="focus-pause-btn"><Pause size={15} /> PAUSE</button>
      ) : (
        <button className="eb-btn" onClick={onStart} data-testid="focus-start-btn"><Play size={15} /> {t.remaining < t.total ? "RESUME" : "START"}</button>
      )}
      <button className="eb-toggle" onClick={t.reset} data-testid="focus-reset-btn"><RotateCcw size={14} /> RESET</button>
      <button className="eb-toggle" onClick={t.skip} data-testid="focus-skip-btn"><SkipForward size={14} /> SKIP</button>
      {onFull && <button className="eb-toggle" onClick={onFull} data-testid="focus-fullscreen-btn"><Maximize2 size={14} /> FULL SCREEN</button>}
    </div>
  );
}

export function PresetPicker({ presetId, setPresetId, custom, setCustom, disabled }) {
  return (
    <div className="eb-focus-presets">
      <div className="eb-chips" role="group" aria-label="Timer presets">
        {PRESETS.map(([id, label, f, b]) => (
          <button key={id} disabled={disabled} className={`eb-chip-btn ${presetId === id ? "on" : ""}`} onClick={() => setPresetId(id)} data-testid={`focus-preset-${id}`}>
            {label}{f ? <small>{f}/{b}</small> : null}
          </button>
        ))}
      </div>
      {presetId === "custom" && (
        <div className="eb-focus-custom">
          <label>focus <input className="eb-field eb-field-xs" type="number" min="1" max="180" value={custom.focus} disabled={disabled}
            onChange={(e) => setCustom({ ...custom, focus: Math.max(1, Math.min(180, +e.target.value || 1)) })} data-testid="focus-custom-focus" /> min</label>
          <label>break <input className="eb-field eb-field-xs" type="number" min="1" max="60" value={custom.rest} disabled={disabled}
            onChange={(e) => setCustom({ ...custom, rest: Math.max(1, Math.min(60, +e.target.value || 1)) })} data-testid="focus-custom-break" /> min</label>
        </div>
      )}
    </div>
  );
}

