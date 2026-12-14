import type { Server } from "http";
import { WebSocketServer, WebSocket } from "ws";
import { db, pruneExpiredAbuse } from "./store.ts";

const clients = new Set<WebSocket>();

export function buildAbuseSnapshot() {
  pruneExpiredAbuse();
  return {
    effects: db.admin_abuse.effects,
    popups: db.admin_abuse.popups,
    global_discount_pct: db.admin_abuse.global_discount_pct,
    global_discount_label: db.admin_abuse.global_discount_label,
    global_discount_expires_at: db.admin_abuse.global_discount_expires_at,
    item_discounts: db.admin_abuse.item_discounts,
  };
}

export function broadcastAbuseEvent(type: string, extra?: Record<string, unknown>) {
  const payload = JSON.stringify({
    type,
    state: buildAbuseSnapshot(),
    ...extra,
  });
  for (const ws of clients) {
    if (ws.readyState === WebSocket.OPEN) {
      try {
        ws.send(payload);
      } catch {
        // ignore closed sockets
      }
    }
  }
}

export function attachEventsWs(server: Server) {
  const wss = new WebSocketServer({ noServer: true });

  server.on("upgrade", (req, socket, head) => {
    const url = new URL(req.url || "/", "http://localhost");
    if (url.pathname !== "/api/ws/events") return;
    wss.handleUpgrade(req, socket, head, (ws) => {
      wss.emit("connection", ws, req);
    });
  });

  wss.on("connection", (ws) => {
    clients.add(ws);
    try {
      ws.send(JSON.stringify({ type: "abuse_sync", state: buildAbuseSnapshot() }));
    } catch {
      // ignore
    }

    ws.on("message", (raw) => {
      try {
        const msg = JSON.parse(String(raw));
        if (msg.type === "ping") {
          ws.send(JSON.stringify({ type: "pong" }));
        }
      } catch {
        // ignore
      }
    });

    ws.on("close", () => {
      clients.delete(ws);
    });
    ws.on("error", () => {
      clients.delete(ws);
    });
  });
}
