import "dotenv/config";
import http from "http";
import path from "path";
import express from "express";
import { createServer as createViteServer } from "vite";
import { seedInitialData } from "./server/store.ts";
import { apiRouter } from "./server/routes.ts";
import { attachVersusWs } from "./server/versus.ts";
import { attachRouletteWs } from "./server/rouletteWs.ts";
import { attachRoyaleWs } from "./server/royale.ts";
import { attachEventsWs } from "./server/eventsWs.ts";
import { attachStumblWs } from "./server/stumbl.ts";

function parseAllowedOrigins(raw: string | undefined): string[] {
  const value =
    raw && raw.trim().length > 0
      ? raw
      : "http://localhost:3000,http://localhost:5173,https://*.pages.dev";
  return value
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
}

function isOriginAllowed(origin: string, patterns: string[]): boolean {
  for (const pat of patterns) {
    if (pat === "*") return true;
    if (pat === origin) return true;
    if (pat.includes("*")) {
      const escaped = pat
        .replace(/[.+?^${}()|[\]\\]/g, "\\$&")
        .replace(/\*/g, ".*");
      const re = new RegExp(`^${escaped}$`, "i");
      if (re.test(origin)) return true;
    }
  }
  return false;
}

async function start() {
  seedInitialData();

  const allowedOrigins = parseAllowedOrigins(process.env.ALLOWED_ORIGINS);
  const app = express();
  app.set("trust proxy", 1);

  app.use((req, res, next) => {
    const origin = req.headers.origin;
    if (origin && isOriginAllowed(origin, allowedOrigins)) {
      res.setHeader("Access-Control-Allow-Origin", origin);
      res.setHeader("Vary", "Origin");
      res.setHeader("Access-Control-Allow-Credentials", "true");
    } else if (allowedOrigins.includes("*")) {
      res.setHeader("Access-Control-Allow-Origin", "*");
    }
    res.setHeader("Access-Control-Allow-Methods", "GET, POST, PUT, PATCH, DELETE, OPTIONS");
    res.setHeader(
      "Access-Control-Allow-Headers",
      (req.headers["access-control-request-headers"] as string) || "Content-Type, Authorization"
    );
    if (req.method === "OPTIONS") {
      return res.sendStatus(204);
    }
    next();
  });

  app.get("/health", (_req, res) => {
    res.json({ status: "ok" });
  });

  app.use(express.json({ limit: "2mb" }));
  app.use("/api", apiRouter);

  const isProd = process.env.NODE_ENV === "production";
  if (isProd) {
    const distDir = path.resolve(process.cwd(), "dist");
    app.use(express.static(distDir));
    app.get("*", (_req, res) => {
      res.sendFile(path.join(distDir, "index.html"));
    });
  } else {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  }

  const server = http.createServer(app);
  attachVersusWs(server);
  attachRouletteWs(server);
  attachRoyaleWs(server);
  attachEventsWs(server);
  attachStumblWs(server);

  const port = Number(process.env.PORT) || 3000;
  server.listen(port, "0.0.0.0", () => {
    console.log(`Edward's Playground running on http://0.0.0.0:${port}`);
  });
}

start();
