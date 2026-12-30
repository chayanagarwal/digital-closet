import { describe, expect, it } from "vitest";
import { AiGateway } from "./gateway";
import { MemoryBudget, MemoryJobLog, MemoryTagCache, MemoryTryOnCache } from "./memory";
import { MockProvider } from "./mock";
import { type AiProvider, BudgetExceededError } from "./types";

const req = { imageBase64: "abc123", mimeType: "image/jpeg" as const };

function setup(provider: AiProvider = new MockProvider(), dailyTokenBudget = 1000) {
  const jobs = new MemoryJobLog();
  const budget = new MemoryBudget();
  const gw = new AiGateway({
    provider,
    cache: new MemoryTagCache(),
    tryOnCache: new MemoryTryOnCache(),
    budget,
    jobs,
    dailyTokenBudget,
  });
  return { gw, jobs, budget };
}

describe("AiGateway", () => {
  it("tags via the mock provider and logs the job", async () => {
    const { gw, jobs } = setup();
    const r = await gw.tagItem("u1", "hash1", req);
    expect(r.tags.category).toBeTruthy();
    expect(jobs.rows).toHaveLength(1);
    expect(jobs.rows[0]?.cacheHit).toBe(false);
  });

  it("serves the second identical image from cache with zero tokens", async () => {
    const { gw, jobs } = setup();
    await gw.tagItem("u1", "hash1", req);
    await gw.tagItem("u1", "hash1", req);
    expect(jobs.rows[1]?.cacheHit).toBe(true);
    expect(jobs.rows[1]?.inputTokens).toBe(0);
  });

  it("caches virtual try-on renders regardless of itemIds order", async () => {
    const { gw, jobs } = setup();
    const first = await gw.tryOn("u1", {
      modelId: "studio:classic_f",
      itemIds: ["d-shoe-3", "d-dress-1"],
    });
    const second = await gw.tryOn("u1", {
      modelId: "studio:classic_f",
      itemIds: ["d-dress-1", "d-shoe-3"],
    });
    expect(first.cacheHit).toBe(false);
    expect(second.cacheHit).toBe(true);
    expect(second.imageUri).toBe(first.imageUri);
    expect(jobs.rows[1]?.kind).toBe("renderer");
  });

  it("flags low-confidence items for review", async () => {
    const mock = new MockProvider();
    const low: AiProvider = {
      name: "low",
      async tagItem(r) {
        const { tags, usage } = await mock.tagItem(r);
        return { tags: { ...tags, confidence: 0.3 }, usage };
      },
      embed: (t) => mock.embed(t),
      tryOn: (r) => mock.tryOn(r),
    };
    const { gw } = setup(low);
    expect((await gw.tagItem("u1", "h2", req)).status).toBe("needs_review");
  });

  it("blocks users who exhausted their daily budget", async () => {
    const mock = new MockProvider();
    const heavy: AiProvider = {
      name: "heavy",
      async tagItem(r) {
        const { tags } = await mock.tagItem(r);
        return { tags, usage: { inputTokens: 2000, outputTokens: 0 } };
      },
      embed: (t) => mock.embed(t),
      tryOn: (r) => mock.tryOn(r),
    };
    const { gw } = setup(heavy, 1000);
    await gw.tagItem("u1", "h1", req);
    await expect(gw.tagItem("u1", "h2", req)).rejects.toBeInstanceOf(BudgetExceededError);
  });

  it("mock embeddings are deterministic and 768-dim", async () => {
    const p = new MockProvider();
    const a = await p.embed("white tee");
    const b = await p.embed("white tee");
    expect(a.vector).toHaveLength(768);
    expect(a.vector).toEqual(b.vector);
  });
});
