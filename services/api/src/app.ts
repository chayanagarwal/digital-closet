import { Hono } from "hono";
import { AiGateway } from "./ai/gateway";
import { MemoryBudget, MemoryJobLog, MemoryTagCache, MemoryTryOnCache } from "./ai/memory";
import { MockProvider } from "./ai/mock";

export function createApp(gateway?: AiGateway) {
  const gw =
    gateway ??
    new AiGateway({
      provider: new MockProvider(), // real provider arrives with P1-05 after P0-07
      cache: new MemoryTagCache(),
      tryOnCache: new MemoryTryOnCache(),
      budget: new MemoryBudget(),
      jobs: new MemoryJobLog(),
      dailyTokenBudget: 200_000,
    });

  const app = new Hono();

  app.get("/health", (c) => c.json({ ok: true, aiMode: process.env.AI_MODE ?? "mock" }));

  // Dev-only smoke route to prove the gateway pipeline end-to-end. Replaced by POST /v1/items in P1-04.
  app.post("/v1/dev/tag", async (c) => {
    const body = (await c.req.json()) as { imageBase64?: string; imageHash?: string };
    if (!body.imageBase64 || !body.imageHash) {
      return c.json({ error: "imageBase64 and imageHash required" }, 400);
    }
    const result = await gw.tagItem("dev-user", body.imageHash, {
      imageBase64: body.imageBase64,
      mimeType: "image/jpeg",
    });
    return c.json(result);
  });

  // On-demand Photorealistic Try-On (docs/TRD.md §6). Cached by (modelId, sorted itemIds).
  app.post("/v1/try-on", async (c) => {
    const body = (await c.req.json()) as { modelId?: string; itemIds?: string[] };
    if (!body.modelId || !Array.isArray(body.itemIds) || body.itemIds.length === 0) {
      return c.json({ error: "modelId and non-empty itemIds required" }, 400);
    }
    const result = await gw.tryOn("dev-user", {
      modelId: body.modelId,
      itemIds: body.itemIds,
    });
    return c.json(result);
  });

  return app;
}
