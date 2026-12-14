import React, { useEffect, useRef, useState } from "react";
import { Maximize2, Minimize2 } from "lucide-react";

export default function FullscreenStage({
  children,
  testid = "stage",
}: {
  children: React.ReactNode;
  testid?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [full, setFull] = useState(false);

  useEffect(() => {
    const onChange = () => setFull(document.fullscreenElement === ref.current);
    document.addEventListener("fullscreenchange", onChange);
    return () => document.removeEventListener("fullscreenchange", onChange);
  }, []);

  const toggle = () => {
    if (document.fullscreenElement) document.exitFullscreen();
    else ref.current?.requestFullscreen?.();
  };

  return (
    <div
      className={`eb-stage-wrap ${full ? "full" : ""}`}
      ref={ref}
      data-testid={`${testid}-wrap`}
    >
      <button
        className="eb-toggle eb-fullscreen-btn"
        onClick={toggle}
        data-testid={`${testid}-fullscreen`}
      >
        {full ? <Minimize2 size={13} /> : <Maximize2 size={13} />}{" "}
        {full ? "EXIT FULLSCREEN" : "FULLSCREEN"}
      </button>
      {children}
    </div>
  );
}
