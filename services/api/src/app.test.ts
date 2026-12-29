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
});
