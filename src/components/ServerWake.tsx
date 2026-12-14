import React, { useEffect, useState } from "react";
import { AlertTriangle, X } from "lucide-react";
import { apiUrl } from "@/lib/api";

export default function ServerWake() {
  const [state, setState] = useState<"checking" | "slow" | "ok">("checking");
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    let done = false;
    const started = Date.now();
    const slowTimer = setTimeout(() => {
      if (!done) setState("slow");
    }, 2500);

    const ping = () =>
      fetch(apiUrl("/api/"), { cache: "no-store" })
        .then((r) => r.json())
        .then(() => {
          done = true;
          clearTimeout(slowTimer);
          setState("ok");
          window.dispatchEvent(new CustomEvent("eb:server-awake"));
        })
        .catch(() => {
          if (Date.now() - started < 20000) setTimeout(ping, 2000);
          else setState("slow");
        });

    ping();
    return () => clearTimeout(slowTimer);
  }, []);

  if (state !== "slow" || dismissed) return null;

  return (
    <div className="eb-wake" data-testid="server-wake">
      <AlertTriangle size={15} />
      <span>
        heads up — the servers may be asleep. give it ~20s to wake up, then refresh. hang tight!
      </span>
      <button
        className="eb-icon"
        onClick={() => setDismissed(true)}
        data-testid="wake-dismiss"
      >
        <X size={14} />
      </button>
    </div>
  );
}
