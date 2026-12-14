import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Coins, Eye, EyeOff, Flame, LogIn, NotebookPen, Target, Timer } from "lucide-react";
import { toast } from "@/components/ui/sonner";
import { useAuth } from "@/context/AuthContext";
import { completeFocus, startFocus } from "@/lib/api";
import { focusStats, loadFocus, saveFocus } from "@/lib/focusStore";
import { fmt, useFocusTimer } from "@/components/focus/useFocusTimer";
import { PresetPicker, PRESETS, TimerControls, TimerRing } from "@/components/focus/TimerParts";
import FocusStats from "@/components/focus/FocusStats";
import FocusFull from "@/components/focus/FocusFull";

export default function FocusMode({
  onLogin,
  sfx,
  active,
  embedded = false,
}: {
  onLogin: () => void;
  sfx: any;
  active: boolean;
  embedded?: boolean;
}) {
  const { user, setUser } = useAuth();
  const [data, setData] = useState(loadFocus);
  const [presetId, setPresetId] = useState("classic");
  const [custom, setCustom] = useState({ focus: 40, rest: 8 });
  const [label, setLabel] = useState("");
  const [full, setFull] = useState(false);
  const session = useRef<string | null>(null);
  const [zen, setZen] = useState(() => localStorage.getItem("eb_focus_zen") !== "off");
  const [zenPaused, setZenPaused] = useState(false);
  const clearArmedAt = useRef(0);

  const preset = useMemo(() => {
    const p = PRESETS.find(([id]: any[]) => id === presetId) as any;
    return p?.[2] ? { focus: p[2], rest: p[3] } : custom;
  }, [presetId, custom]);

  const update = useCallback(
    (patch: Partial<ReturnType<typeof loadFocus>>) =>
      setData((d) => {
        const n = { ...d, ...patch };
        saveFocus(n);
        return n;
      }),
    []
  );

  const onFocusDone = useCallback(
    async (minutes: number) => {
      sfx?.good();
      const entry = { at: Date.now(), minutes, label: label.trim(), coins: 0 };
      const id = session.current;
      session.current = null;
      if (id) {
        try {
          const r = await completeFocus(id);
          entry.coins = r.coins;
          setUser(r.user);
          toast.success(
            `session banked — +${r.coins} coins${r.capped ? " (daily cap hit)" : ""}`
          );
        } catch (e: any) {
          toast.error(e.message);
        }
      } else {
        toast.success(`${minutes} minute session done — break time`);
      }
      setData((d) => {
        const n = { ...d, history: [entry, ...d.history].slice(0, 500) };
        saveFocus(n);
        return n;
      });
    },
    [label, sfx, setUser]
  );

  const t = useFocusTimer(preset, {
    onFocusDone,
    onBreakDone: () => toast("break over — ready for another?"),
  });

  const start = useCallback(async () => {
    if (t.phase === "focus" && user && !session.current) {
      try {
        session.current = (await startFocus(Math.ceil(t.remaining / 60), label.trim())).id;
      } catch {
        session.current = null;
      }
    }
    t.start();
  }, [t, user, label]);

  const resetAll = () => {
    session.current = null;
    t.reset();
  };

  const ctl = {
    ...t,
    reset: resetAll,
    skip: () => {
      session.current = null;
      t.skip();
    },
  };

  useEffect(() => {
    document.title = t.running
      ? `${fmt(t.remaining)} · ${t.phase === "focus" ? "FOCUS" : "BREAK"}`
      : "edwardlongiscool.com";
    return () => {
      document.title = "edwardlongiscool.com";
    };
  }, [t.running, t.remaining, t.phase]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!active && !full) return;
      if (
        e.code !== "Space" ||
        ["INPUT", "TEXTAREA"].includes(document.activeElement?.tagName || "")
      ) {
        return;
      }
      e.preventDefault();
      t.running ? t.pause() : start();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [t, start, active, full]);

  const stats = focusStats(data.history);
  const zenOn = zen && !zenPaused && active && t.running && t.phase === "focus";

  useEffect(() => {
    document.body.classList.toggle("eb-zen", zenOn);
    return () => document.body.classList.remove("eb-zen");
  }, [zenOn]);

  useEffect(() => {
    if (!t.running) setZenPaused(false);
  }, [t.running]);

  const toggleZen = () => {
    localStorage.setItem("eb_focus_zen", zen ? "off" : "on");
    setZen(!zen);
  };

  const handleClear = () => {
    const now = Date.now();
    if (now - clearArmedAt.current < 4000) {
      clearArmedAt.current = 0;
      update({ history: [] });
      toast.success("focus history cleared");
    } else {
      clearArmedAt.current = now;
      toast("click trash again within 4s to clear all focus history");
    }
  };

  const Container = embedded ? "div" : "section";

  return (
    <Container className={embedded ? "eb-focus" : "eb-section eb-focus"} data-testid="focus-section">
      <h2 className="eb-h2">
        <Timer size={22} /> FOCUS MODE
      </h2>
      <p className="eb-section-sub">
        lock in. pick a preset, hit start, and every finished session builds your streak
        {user ? " — and pays 1 coin per minute (240/day cap)." : "."}
      </p>

      <div className="eb-focus-grid">
        <div className="eb-panel eb-focus-main">
          <PresetPicker
            presetId={presetId}
            setPresetId={setPresetId}
            custom={custom}
            setCustom={setCustom}
            disabled={t.running}
          />
          <input
            className="eb-field eb-focus-label"
            placeholder="what are you working on?"
            maxLength={60}
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            data-testid="focus-label-input"
          />
          {zenOn && (
            <div className="eb-zen-bar" data-testid="focus-zen-bar">
              {label.trim() && (
                <b className="eb-zen-task" data-testid="focus-zen-task">
                  {label.trim()}
                </b>
              )}
              <span>
                <Flame size={13} /> {stats.streak} day streak
              </span>
              <span>
                <Target size={13} /> {stats.today}/{data.goal} min today
              </span>
            </div>
          )}
          <TimerRing remaining={t.remaining} total={t.total} phase={t.phase} />
          <TimerControls t={ctl} onStart={start} onFull={() => setFull(true)} />
          <div className="eb-zen-row">
            {zenOn ? (
              <button
                className="eb-linklike"
                onClick={() => setZenPaused(true)}
                data-testid="focus-zen-exit"
              >
                <Eye size={13} /> show everything
              </button>
            ) : (
              <button
                className={`eb-chip-btn ${zen ? "on" : ""}`}
                onClick={toggleZen}
                aria-pressed={zen}
                data-testid="focus-zen-toggle"
              >
                <EyeOff size={12} /> HIDE DISTRACTIONS WHILE FOCUSING: {zen ? "ON" : "OFF"}
              </button>
            )}
          </div>
          {!user && (
            <button className="eb-linklike" onClick={onLogin} data-testid="focus-login">
              <LogIn size={13} /> log in to earn <Coins size={12} /> for focusing
            </button>
          )}
          <div className="eb-scratch">
            <div className="eb-focus-card-head">
              <NotebookPen size={13} /> SCRATCHPAD
            </div>
            <textarea
              className="eb-field eb-textarea"
              value={data.notes}
              placeholder="> notes, todo, brain dump… saves automatically"
              onChange={(e) => update({ notes: e.target.value })}
              data-testid="focus-scratchpad"
            />
          </div>
        </div>

        <FocusStats
          stats={stats}
          history={data.history}
          goal={data.goal}
          setGoal={(g: number) => update({ goal: g })}
          onClear={handleClear}
        />
      </div>

      {full && (
        <FocusFull
          t={ctl}
          label={label}
          streak={stats.streak}
          onStart={start}
          onExit={() => setFull(false)}
        />
      )}
    </Container>
  );
}
