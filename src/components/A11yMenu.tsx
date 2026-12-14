import React, { useEffect, useState } from "react";
import { Accessibility, X } from "lucide-react";

const DEFAULTS: Record<string, string> = {
  text: "normal",
  contrast: "off",
  motion: "on",
  font: "default",
  cursor: "off",
  invert: "off",
  cblind: "off",
  focus: "off",
  underline: "off",
  spacing: "off",
};

const KEY = "eb_a11y";

const load = (): Record<string, string> => {
  try {
    return { ...DEFAULTS, ...JSON.parse(localStorage.getItem(KEY) || "{}") };
  } catch {
    return { ...DEFAULTS };
  }
};

const OPTIONS: { key: string; label: string; choices: [string, string][] }[] = [
  { key: "invert", label: "INVERT COLOURS", choices: [["off", "OFF"], ["on", "ON"]] },
  { key: "text", label: "TEXT SIZE", choices: [["normal", "100%"], ["large", "115%"], ["huge", "130%"]] },
  { key: "contrast", label: "HIGH CONTRAST", choices: [["off", "OFF"], ["on", "ON"]] },
  { key: "motion", label: "ANIMATIONS", choices: [["on", "ON"], ["off", "REDUCED"]] },
  { key: "font", label: "FONT", choices: [["default", "MONO"], ["readable", "EASY-READ"], ["dyslexic", "DYSLEXIA"]] },
  { key: "spacing", label: "LETTER SPACING", choices: [["off", "NORMAL"], ["on", "WIDE"]] },
  { key: "cblind", label: "COLOUR-BLIND SAFE", choices: [["off", "OFF"], ["deut", "RED/GREEN"], ["trit", "BLUE/YELLOW"]] },
  { key: "focus", label: "FOCUS OUTLINES", choices: [["off", "AUTO"], ["on", "ALWAYS"]] },
  { key: "underline", label: "UNDERLINE LINKS", choices: [["off", "OFF"], ["on", "ON"]] },
  { key: "cursor", label: "BIG CURSOR", choices: [["off", "OFF"], ["on", "ON"]] },
];

export default function A11yMenu() {
  const [open, setOpen] = useState(false);
  const [prefs, setPrefs] = useState(load);

  useEffect(() => {
    const root = document.documentElement;
    Object.entries(prefs).forEach(([k, v]) => {
      root.dataset[`a11y${k[0].toUpperCase()}${k.slice(1)}`] = v;
    });
    localStorage.setItem(KEY, JSON.stringify(prefs));
  }, [prefs]);

  const set = (key: string, val: string) => setPrefs((p) => ({ ...p, [key]: val }));

  return (
    <>
      <button
        className="eb-a11y-btn"
        onClick={() => setOpen((o) => !o)}
        title="Accessibility options"
        aria-label="Accessibility options"
        aria-expanded={open}
        data-testid="a11y-toggle"
      >
        <Accessibility size={16} />
      </button>

      {open && (
        <div
          className="eb-a11y-panel"
          role="dialog"
          aria-label="Display and accessibility options"
          data-testid="a11y-panel"
        >
          <div className="eb-a11y-head">
            DISPLAY & ACCESS
            <button
              className="eb-icon"
              onClick={() => setOpen(false)}
              aria-label="Close accessibility options"
              data-testid="a11y-close"
            >
              <X size={14} />
            </button>
          </div>
          {OPTIONS.map((opt) => (
            <div className="eb-a11y-row" key={opt.key}>
              <span>{opt.label}</span>
              <div className="eb-a11y-choices" role="group" aria-label={opt.label}>
                {opt.choices.map(([val, label]) => (
                  <button
                    key={val}
                    className={prefs[opt.key] === val ? "on" : ""}
                    aria-pressed={prefs[opt.key] === val}
                    onClick={() => set(opt.key, val)}
                    data-testid={`a11y-${opt.key}-${val}`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
          ))}
          <button
            className="eb-toggle"
            onClick={() => setPrefs({ ...DEFAULTS })}
            data-testid="a11y-reset"
          >
            RESET ALL
          </button>
        </div>
      )}
    </>
  );
}
