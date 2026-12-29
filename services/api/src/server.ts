import { existsSync } from "node:fs";
import { serve } from "@hono/node-server";
import { createApp } from "./app";

// Load local services/api/.env if present (Node 22 built-in, no extra package needed).
if (existsSync(".env")) process.loadEnvFile(".env");

const port = Number(process.env.PORT ?? 8787);
const mode = process.env.AI_MODE !== "mock" && process.env.GEMINI_API_KEY ? "gemini" : "mock";
serve({ fetch: createApp().fetch, port, hostname: "0.0.0.0" });
console.log(`API listening on http://0.0.0.0:${port} (provider=${mode})`);
