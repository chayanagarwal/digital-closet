import { describe, expect, it } from "vitest";
import { mapHexesToPaletteColors, nearestPaletteColor } from "./colors";

describe("0-token garment dominant colour mapper", () => {
  it("maps real garment RGB hexes accurately to the 24-colour palette", () => {
    expect(nearestPaletteColor("#182542")).toBe("navy");
    expect(nearestPaletteColor("#F4F2EE")).toBe("white");
    expect(nearestPaletteColor("#151517")).toBe("black");
    expect(nearestPaletteColor("#732134")).toBe("burgundy");
    expect(nearestPaletteColor("#696F3F")).toBe("olive");
    expect(nearestPaletteColor("#C7A97C")).toBe("beige");
  });

  it("deduplicates similar hexes and ignores malformed inputs", () => {
    expect(mapHexesToPaletteColors(["#1A294B", "#1E2D50", "bad", "#EFE5D1"])).toEqual([
      "navy",
      "cream",
    ]);
  });
});
