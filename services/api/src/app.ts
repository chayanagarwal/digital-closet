import { type Context, Hono } from "hono";
import { cors } from "hono/cors";
import { FreeVtoProvider } from "./ai/freeVto";
import { AiGateway } from "./ai/gateway";
import { GeminiProvider } from "./ai/gemini";
import { MemoryBudget, MemoryJobLog, MemoryTagCache, MemoryTryOnCache } from "./ai/memory";
import { MockProvider } from "./ai/mock";
import { MODEL_IDS } from "./ai/models";
import { BudgetExceededError, type TryOnGarmentInput } from "./ai/types";
import { runLocalCutout } from "./vision/cutout";

function defaultProvider() {
  const mode = process.env.AI_MODE;
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (mode === "mock" || process.env.VITEST) return new MockProvider();
  if (apiKey) return new GeminiProvider(apiKey);
  // Default when no API key is configured: Free HuggingFace OOTDiffusion Virtual Try-On ($0, no key!).
  return new FreeVtoProvider();
}

export function createApp(gateway?: AiGateway) {
  const provider = defaultProvider();
  const gw =
    gateway ??
    new AiGateway({
      provider,
      cache: new MemoryTagCache(),
      tryOnCache: new MemoryTryOnCache(),
      budget: new MemoryBudget(),
      jobs: new MemoryJobLog(),
      dailyTokenBudget: 500_000,
    });

  const app = new Hono();
  app.use("*", cors());

  app.get("/health", (c) =>
    c.json({
      ok: true,
      aiMode: provider.name,
      models: MODEL_IDS,
    }),
  );

  // Phase 1 garment analysis route: hash-cached structured tagging.
  const handleAnalyze = async (c: Context) => {
    const body = (await c.req.json()) as {
      imageBase64?: string;
      imageHash?: string;
      mimeType?: "image/jpeg" | "image/png" | "image/webp";
    };
    if (!body.imageBase64 || !body.imageHash) {
      return c.json({ error: "imageBase64 and imageHash required" }, 400);
    }
    try {
      // Run $0 local Apple Vision foreground cut-out + dominant colour detection (skipped in unit tests).
      const cutout = process.env.VITEST ? null : await runLocalCutout(body.imageBase64);
      const result = await gw.tagItem("dev-user", body.imageHash, {
        imageBase64: body.imageBase64,
        mimeType: body.mimeType ?? "image/jpeg",
      });
      return c.json({
        ...result,
        cutoutBase64: cutout?.cutoutBase64 ?? null,
        cutoutQuality: cutout?.quality ?? "unavailable",
        detectedColors: cutout?.detectedColors ?? [],
        provider: provider.name,
      });
    } catch (err) {
      if (err instanceof BudgetExceededError) return c.json({ error: err.message }, 429);
      const msg = err instanceof Error ? err.message : "Tagging failed";
      return c.json({ error: msg }, 502);
    }
  };

  app.post("/v1/dev/tag", handleAnalyze);
  app.post("/v1/items/analyze", handleAnalyze);

  // On-demand Photorealistic Try-On (docs/TRD.md §6). Cached by (modelId, sorted itemIds).
  app.post("/v1/try-on", async (c) => {
    const body = (await c.req.json()) as {
      modelId?: string;
      itemIds?: string[];
      modelImageBase64?: string;
      garments?: TryOnGarmentInput[];
    };
    if (!body.modelId || !Array.isArray(body.itemIds) || body.itemIds.length === 0) {
      return c.json({ error: "modelId and non-empty itemIds required" }, 400);
    }
    try {
      const result = await gw.tryOn("dev-user", {
        modelId: body.modelId,
        itemIds: body.itemIds,
        modelImageBase64: body.modelImageBase64,
        garments: body.garments,
      });
      return c.json({ ...result, provider: provider.name });
    } catch (err) {
      if (err instanceof BudgetExceededError) return c.json({ error: err.message }, 429);
      const msg = err instanceof Error ? err.message : "Try-on failed";
      return c.json({ error: msg }, 502);
    }
  });

  return app;
}
