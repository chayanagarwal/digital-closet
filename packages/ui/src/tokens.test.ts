import { describe, expect, it } from "vitest";
import { colors } from "./tokens";

function luminance(hex: string) {
  const n = Number.parseInt(hex.slice(1), 16);
  const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  }) as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
const contrast = (a: string, b: string) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];
  return (hi + 0.05) / (lo + 0.05);
};

describe("token contrast (WCAG AA 4.5:1)", () => {
  it("ink on bg", () => expect(contrast(colors.ink, colors.bg)).toBeGreaterThanOrEqual(4.5));
  it("onAccent on accent", () =>
    expect(contrast(colors.onAccent, colors.accent)).toBeGreaterThanOrEqual(4.5));
  it("inkMuted on bg", () =>
    expect(contrast(colors.inkMuted, colors.bg)).toBeGreaterThanOrEqual(4.5));
});
