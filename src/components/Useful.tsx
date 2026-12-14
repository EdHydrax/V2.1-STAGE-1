import React, { useEffect, useState } from "react";
import {
  Atom,
  BookOpenCheck,
  Calculator as CalcIcon,
  ExternalLink,
  FileText,
  GraduationCap,
  Timer,
} from "lucide-react";
import WordCounter from "@/components/useful/WordCounter";
import Flashcards from "@/components/useful/flashcards";
import Calculator from "@/components/useful/Calculator";
import PeriodicTable from "@/components/useful/PeriodicTable";
import RevisionLinks from "@/components/useful/RevisionLinks";
import FocusMode from "@/components/FocusMode";

interface ToolDef {
  id: string;
  name: string;
  tag: string;
  icon: React.ComponentType<{ size?: number; className?: string }>;
  hoverAnim: string;
}

const TOOLS: ToolDef[] = [
  { id: "words", name: "WORD COUNTER", tag: "essay word + character count", icon: FileText, hoverAnim: "group-hover:scale-125 group-hover:-rotate-6 group-hover:text-cyan-300" },
  { id: "cards", name: "FLASHCARDS", tag: "make them, save them, test yourself", icon: BookOpenCheck, hoverAnim: "group-hover:scale-125 group-hover:rotate-6 group-hover:text-emerald-300" },
  { id: "calc", name: "CALCULATOR", tag: "scientific + quadratic solver", icon: CalcIcon, hoverAnim: "group-hover:scale-125 group-hover:-translate-y-0.5 group-hover:text-amber-300" },
  { id: "table", name: "PERIODIC TABLE", tag: "all 118, tap for details", icon: Atom, hoverAnim: "group-hover:rotate-90 group-hover:scale-125 group-hover:text-purple-400" },
  { id: "links", name: "REVISION SITES", tag: "seneca, corbettmaths & co.", icon: ExternalLink, hoverAnim: "group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:scale-125 group-hover:text-pink-400" },
  { id: "focus", name: "FOCUS MODE", tag: "pomodoro timer + streak coins", icon: Timer, hoverAnim: "group-hover:scale-125 group-hover:-rotate-12 group-hover:text-lime-300" },
];

export default function Useful({
  onLogin,
  sfx,
  active = true,
  requestedTool,
}: {
  onLogin: () => void;
  sfx?: any;
  active?: boolean;
  requestedTool?: { id: string; seq: number } | null;
}) {
  const [pick, setPick] = useState(() =>
    requestedTool?.id && TOOLS.some((t) => t.id === requestedTool.id) ? requestedTool.id : "words"
  );

  useEffect(() => {
    if (requestedTool?.id && TOOLS.some((t) => t.id === requestedTool.id)) {
      setPick(requestedTool.id);
    }
  }, [requestedTool]);

  return (
    <section className="eb-section" data-testid="section-useful">
      <h2 className="eb-h2">
        <GraduationCap size={22} /> STUFF THAT'S ACTUALLY USEFUL
      </h2>
      <p className="eb-section-sub">school survival kit. no fluff, all of it works.</p>
      <div className="eb-game-picker" data-testid="tool-picker">
        {TOOLS.map(({ id, name, tag, icon: Icon, hoverAnim }) => (
          <button
            key={id}
            className={`eb-pick group ${pick === id ? "on" : ""}`}
            onClick={() => setPick(id)}
            data-testid={`tool-${id}`}
          >
            <span className="eb-pick-name flex items-center gap-2">
              <Icon size={16} className={`shrink-0 transition-transform duration-200 ${hoverAnim}`} />
              <span>{name}</span>
            </span>
            <small>{tag}</small>
          </button>
        ))}
      </div>
      <div className="eb-game-stage">
        {pick === "words" && <WordCounter />}
        {pick === "cards" && <Flashcards onLogin={onLogin} />}
        {pick === "calc" && <Calculator />}
        {pick === "table" && <PeriodicTable />}
        {pick === "links" && <RevisionLinks />}
        <div hidden={pick !== "focus"}>
          <FocusMode embedded onLogin={onLogin} sfx={sfx} active={Boolean(active && pick === "focus")} />
        </div>
      </div>
    </section>
  );
}
