import { Flame, Trophy, Clock, Target, Trash2 } from "lucide-react";

const GOALS = [30, 60, 120, 180];

function GoalRing({ today, goal }) {
  const r = 46, c = 2 * Math.PI * r;
  const pct = Math.min(1, today / goal);
  return (
    <div className="eb-goal" data-testid="focus-daily-goal">
      <svg width="112" height="112" viewBox="0 0 112 112">
        <circle cx="56" cy="56" r={r} className="eb-ring-track" />
        <circle cx="56" cy="56" r={r} className="eb-ring-fill goal" strokeDasharray={c} strokeDashoffset={c * (1 - pct)} transform="rotate(-90 56 56)" />
      </svg>
      <div className="eb-goal-center"><b>{today}</b><small>/ {goal} min</small></div>
    </div>
  );
}

export default function FocusStats({ stats, history, goal, setGoal, onClear }) {
  const max = Math.max(goal, ...stats.week.map((d) => d.minutes), 1);
  return (
    <div className="eb-focus-side">
      <div className="eb-focus-stats">
        <div className="eb-fstat hot" data-testid="focus-streak-counter"><Flame size={16} /><b>{stats.streak}</b><small>day streak</small></div>
        <div className="eb-fstat" data-testid="focus-best-streak"><Trophy size={16} /><b>{stats.best}</b><small>best streak</small></div>
        <div className="eb-fstat" data-testid="focus-total"><Clock size={16} /><b>{stats.total}</b><small>total min</small></div>
        <div className="eb-fstat" data-testid="focus-sessions"><Target size={16} /><b>{stats.sessions}</b><small>sessions</small></div>
      </div>

      <div className="eb-panel eb-focus-card">
        <div className="eb-focus-card-head">DAILY GOAL</div>
        <div className="eb-goal-row">
          <GoalRing today={stats.today} goal={goal} />
          <div className="eb-chips">
            {GOALS.map((g) => (
              <button key={g} className={`eb-chip-btn ${goal === g ? "on" : ""}`} onClick={() => setGoal(g)} data-testid={`focus-goal-${g}`}>{g}m</button>
            ))}
          </div>
        </div>
        <div className="eb-week" data-testid="focus-week-chart">
          {stats.week.map((d, i) => (
            <div key={d.key} className="eb-week-col" title={`${d.minutes} min`}>
              <span className={`eb-week-bar ${d.minutes >= goal ? "hit" : ""}`} style={{ height: `${(d.minutes / max) * 100}%`, animationDelay: `${i * 60}ms` }} />
              <small>{d.label}</small>
            </div>
          ))}
        </div>
      </div>

      <div className="eb-panel eb-focus-card">
        <div className="eb-focus-card-head">
          SESSION HISTORY
          {history.length > 0 && <button className="eb-icon-btn" onClick={onClear} title="Clear history" data-testid="focus-clear-history"><Trash2 size={13} /></button>}
        </div>
        {!history.length && <div className="eb-muted" data-testid="focus-history-empty">no sessions yet. finish one and it lands here.</div>}
        <ol className="eb-fhistory" data-testid="focus-history-list">
          {history.slice(0, 15).map((s) => (
            <li key={s.at} data-testid="focus-history-item">
              <span className="eb-fhistory-when">{new Date(s.at).toLocaleDateString(undefined, { day: "numeric", month: "short" })} · {new Date(s.at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</span>
              <span className="eb-fhistory-label">{s.label || "focus"}</span>
              <b>{s.minutes}m</b>
              {s.coins ? <span className="eb-fhistory-coins">+{s.coins}</span> : null}
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}
