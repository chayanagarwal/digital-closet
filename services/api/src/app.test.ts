import { describe, expect, it } from "vitest";
import { createApp } from "./app";

describe("api", () => {
  it("responds to /health", async () => {
    const res = await createApp().request("/health");
    expect(res.status).toBe(200);
    expect(await res.json()).toMatchObject({ ok: true });
  });

  it("tags via the dev route in mock mode", async () => {
    const res = await createApp().request("/v1/dev/tag", {
      method: "POST",
      body: JSON.stringify({ imageBase64: "xyz", imageHash: "h" }),
      headers: { "content-type": "application/json" },
    });
    expect(res.status).toBe(200);
    const json = (await res.json()) as { tags: { category: string } };
    expect(json.tags.category).toBeTruthy();
  });

  it("renders and caches /v1/try-on in mock mode", async () => {
    const app = createApp();
    const body = JSON.stringify({
      modelId: "studio:classic_f",
      itemIds: ["d-dress-1", "d-shoe-3"],
    });
    const r1 = await app.request("/v1/try-on", {
      method: "POST",
      body,
      headers: { "content-type": "application/json" },
    });
    expect(r1.status).toBe(200);
    expect(await r1.json()).toMatchObject({ cacheHit: false, imageUri: "tryon:dress-sage-heels" });

    const r2 = await app.request("/v1/try-on", {
      method: "POST",
      body,
      headers: { "content-type": "application/json" },
    });
    expect(await r2.json()).toMatchObject({ cacheHit: true, imageUri: "tryon:dress-sage-heels" });

    // Custom combos never return a fake/mismatched lookbook image in mock mode.
    const custom = await app.request("/v1/try-on", {
      method: "POST",
      body: JSON.stringify({ modelId: "studio:classic_f", itemIds: ["d-top-4", "d-bot-2"] }),
      headers: { "content-type": "application/json" },
    });
    expect(await custom.json()).toMatchObject({ imageUri: "" });
  });
});
