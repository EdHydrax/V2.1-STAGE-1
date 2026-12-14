import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Check, Eye, RotateCcw, X, Coins } from "lucide-react";
import { RARITY_COLORS, RarityTag, SLOT_LABELS } from "@/components/crates/EditionCard";
import { previewTheme, useThemeMode } from "@/lib/themes";
import SkinPreview from "@/components/SkinPreview";
import Confetti from "@/components/Confetti";

const TILE = 140;
const TILE_V = 158;
const WIN_AT = 38;

/** Every crate opens differently: intro → reel axis/speed → burst → reveal style. */
export const ANIM = {
  lucky_block: { intro: "shake", axis: "x", ms: 5200, burst: "flash", reveal: "pop", wait: 1100, caption: "cracking it open" },
  neon_crate: { intro: "glitch", axis: "y", ms: 4600, burst: "scan", reveal: "glitch", wait: 1300, caption: "decrypting" },
  mega_crate: { intro: "slam", axis: "x", ms: 3800, burst: "rings", reveal: "slam", wait: 1300, caption: "incoming" },
  theme_vault: { intro: "vault", axis: "y", ms: 5000, burst: "flash", reveal: "flip", wait: 1700, caption: "cracking the vault" },
  pit_crate: { intro: "lights", axis: "x", ms: 4200, burst: "streaks", reveal: "flag", wait: 2600, caption: "lights out and away we go" },
  champion_vault: { intro: "ascend", axis: "x", ms: 6400, burst: "gold", reveal: "crown", wait: 1800, caption: "the champion's vault opens" },
  diamond_vault: { intro: "ascend", axis: "y", ms: 5600, burst: "gold", reveal: "crown", wait: 1600, caption: "unlocking the diamond vault" },
};

export const reduced = () => document.documentElement.dataset.a11yMotion === "off" || window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export function fillerReel(crate, pool) {
  const pick = () => {
    let roll = Math.random(), acc = 0, rarity = "common";
    for (const [r, p] of Object.entries(crate.odds)) { acc += p; if (roll <= acc) { rarity = r; break; } }
    const tier = pool.filter((i) => i.rarity === rarity);
    const from = tier.length ? tier : pool;
    return from[Math.floor(Math.random() * from.length)];
  };
  return Array.from({ length: WIN_AT + 6 }, pick);
}

export const Art = ({ item, mode, big }) => <SkinPreview item={item} mode={mode} big={big} />;

export function Intro({ kind, crate }) {
  if (kind === "lights") {
    return (
      <div className="eb-lights" data-testid="lucky-block-crate-box">
        {[0, 1, 2, 3, 4].map((i) => <span key={i} style={{ animationDelay: `${i * 380}ms` }} />)}
      </div>
    );
  }
  if (kind === "vault") {
    return (
      <div className="eb-vault" data-testid="lucky-block-crate-box">
        <div className="eb-vault-dial"><i /></div>
      </div>
    );
  }
  return <div className={`eb-cube ${kind} crate-${crate.id}`} data-testid="lucky-block-crate-box"><span>?</span></div>;
}

/** Shake → reel spin → burst → reveal. `run` performs the real (server-side) roll. */
export default function LuckyBlockOpener({ crate, pool, run, onClose, onEquip, canAgain, onAgain, sfx }) {
  const mode = useThemeMode();
  const A = ANIM[crate.id] || ANIM.lucky_block;
  const T = A.axis === "y" ? TILE_V : TILE;
  const SPIN_MS = A.ms;
  const [phase, setPhase] = useState("shake");
  const [result, setResult] = useState(null);
  const [err, setErr] = useState("");
  const [offset, setOffset] = useState(0);
  const reel = useMemo(() => fillerReel(crate, pool), [crate, pool]);
  const wrap = useRef(null);
  const strip = useRef(null);
  const sfxRef = useRef(sfx);
  sfxRef.current = sfx;

  // the roll is a paid side effect — fire it exactly once per opener, even if effects re-run (StrictMode)
  const pending = useRef(null);
  useEffect(() => {
    let alive = true;
    if (!pending.current) pending.current = run();
    const minShake = new Promise((r) => setTimeout(r, A.wait));
    Promise.all([pending.current, minShake]).then(([d]) => {
      if (!alive) return;
      setResult(d);
      if (reduced()) { setPhase("reveal"); return; }
      setPhase("spin");
    }).catch((e) => { if (alive) { setErr(e.message); setPhase("error"); } });
    return () => { alive = false; };
  }, [run, A.wait]);

  useEffect(() => {
    if (phase !== "spin") return undefined;
    const vert = A.axis === "y";
    const w = (vert ? wrap.current?.offsetHeight : wrap.current?.offsetWidth) || 600;
    const jitter = (Math.random() - 0.5) * (T * 0.6);
    requestAnimationFrame(() => requestAnimationFrame(() => setOffset(-(WIN_AT * T + T / 2) + w / 2 + jitter)));
    let last = -1, raf;
    const tick = () => {
      const m = strip.current && new DOMMatrixReadOnly(getComputedStyle(strip.current).transform);
      const idx = m ? Math.floor((-(vert ? m.m42 : m.m41) + w / 2) / T) : 0;
      if (idx !== last) { last = idx; sfxRef.current?.hover(); }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    const done = setTimeout(() => { cancelAnimationFrame(raf); setPhase("burst"); sfxRef.current?.good(); }, SPIN_MS + 150);
    return () => { cancelAnimationFrame(raf); clearTimeout(done); };
  }, [phase]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (phase !== "burst") return undefined;
    const id = setTimeout(() => setPhase("reveal"), 750);
    return () => clearTimeout(id);
  }, [phase]);

  const ed = result?.edition;
  const tiles = ed ? reel.map((it, i) => (i === WIN_AT ? { ...ed, id: ed.item_id } : it)) : reel;
  const color = RARITY_COLORS[result?.rarity] || "var(--eb-lime)";
  const big = ["epic", "legendary", "mythic"].includes(result?.rarity);

  return createPortal(
    <div className={`eb-lb-modal phase-${phase} anim-${A.intro}`} style={{ "--rc": color }} data-testid="lucky-block-modal" role="dialog" aria-label="Opening lucky block">
      <button className="eb-lb-close eb-icon-btn" onClick={onClose} aria-label="Close" data-testid="lucky-block-close"><X size={16} /></button>

      {phase === "shake" && (
        <div className="eb-lb-stage">
          <Intro kind={A.intro} crate={crate} />
          <div className="eb-lb-caption">{A.caption}…</div>
        </div>
      )}

      {(phase === "spin" || phase === "burst") && (
        <div className="eb-lb-stage">
          <div className={`eb-reel ${A.axis === "y" ? "vert" : ""} burst-${A.burst}`} ref={wrap} data-testid="lucky-block-reel-container">
            <div className="eb-reel-strip" ref={strip}
              style={{ transform: A.axis === "y" ? `translateY(${offset}px)` : `translateX(${offset}px)`, transition: offset ? `transform ${SPIN_MS}ms cubic-bezier(.12,.8,.2,1)` : "none" }}>
              {tiles.map((it, i) => (
                <div key={i} className={`eb-reel-tile ${phase === "burst" && i === WIN_AT ? "win" : ""}`} style={{ "--tc": RARITY_COLORS[it.rarity] }} data-testid={i === WIN_AT ? "lucky-block-reel-winner" : undefined}>
                  <Art item={it} mode={mode} />
                  <small>{it.name}</small>
                </div>
              ))}
            </div>
            <span className="eb-reel-needle" />
          </div>
          {phase === "burst" && <div className={`eb-lb-burst ${A.burst}`} data-testid="lucky-block-burst-fx"><i /><i /><i /></div>}
        </div>
      )}

      {phase === "reveal" && ed && (
        <div className="eb-lb-stage">
          <div className={`eb-lb-rays ${A.reveal}`} />
          {(big || A.reveal === "crown") && <Confetti onDone={() => {}} />}
          <div className={`eb-lb-reveal rv-${A.reveal}`} data-testid="lucky-block-reveal-card">
            <div className="eb-lb-rarity" data-testid="crate-result-rarity">{result.rarity.toUpperCase()} DROP</div>
            <div className="eb-lb-art"><Art item={ed} mode={mode} big /></div>
            <div className="eb-lb-name" data-testid="crate-result">{ed.name}</div>
            <div className="eb-lb-meta"><RarityTag rarity={ed.rarity} /><span className="eb-lb-serial">#{ed.serial}</span><span className="eb-muted">{SLOT_LABELS[ed.slot] || ed.slot}</span></div>
            {result.duplicate && <div className="eb-muted" data-testid="crate-dupe">you already had one — keep it as a spare to trade.</div>}
            <div className="eb-lb-actions">
              <button className="eb-btn" onClick={() => onEquip(ed)} data-testid="lucky-block-equip-now-btn"><Check size={14} /> EQUIP NOW</button>
              {ed.slot === "site" && <button className="eb-toggle" onClick={() => { previewTheme(ed.item_id); onClose(); }} data-testid="lucky-block-preview-btn"><Eye size={14} /> PREVIEW</button>}
              <button className="eb-toggle" disabled={!canAgain} onClick={onAgain} data-testid="lucky-block-again-btn"><RotateCcw size={14} /> AGAIN {crate.currency === "diamonds" ? `💎 ${crate.price}` : <><Coins size={12} /> {crate.price}</>}</button>
            </div>
          </div>
        </div>
      )}

      {phase === "error" && (
        <div className="eb-lb-stage">
          <div className="eb-err" data-testid="crate-err">{err}</div>
          <button className="eb-toggle" onClick={onClose} data-testid="lucky-block-error-close">CLOSE</button>
        </div>
      )}
    </div>,
    document.body,
  );
}
