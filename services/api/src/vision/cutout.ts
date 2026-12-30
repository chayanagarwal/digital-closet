import { execFile } from "node:child_process";
import { randomUUID } from "node:crypto";
import { existsSync, readFileSync, unlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { resolve } from "node:path";
import { promisify } from "node:util";
import type { ColorName } from "@wardrobe/schemas";
import { mapHexesToPaletteColors } from "./colors";

const execFileAsync = promisify(execFile);
const CUTOUT_BIN = resolve(process.cwd(), "scripts/cutout-bin");

export type CutoutQuality = "good" | "skipped_cluttered" | "skipped_tiny" | "unavailable";

export interface CutoutResult {
  cutoutBase64: string | null;
  mimeType: "image/png";
  quality: CutoutQuality;
  coverage: number;
  detectedColors: ColorName[];
}

interface SwiftOutput {
  ok: boolean;
  reason?: string | null;
  coverage?: number;
  aspectRatio?: number;
  dominantHex?: string[];
}

/**
 * Runs local Apple Vision Neural Engine foreground mask (`scripts/cutout-bin`, $0, ~0.3s, 0 AI tokens):
 * - Normalizes EXIF orientation
 * - Rejects broken masks (<3% subject or >92% cluttered background) instead of saving garbage
 * - Auto-crops tightly & centers garment into a clean 640x640 transparent PNG
 * - Extracts true foreground dominant colours mapped to our 24-colour palette (0 AI tokens)
 */
export async function runLocalCutout(imageBase64: string): Promise<CutoutResult> {
  if (!existsSync(CUTOUT_BIN)) {
    return {
      cutoutBase64: null,
      mimeType: "image/png",
      quality: "unavailable",
      coverage: 0,
      detectedColors: [],
    };
  }
  const id = randomUUID();
  const inPath = resolve(tmpdir(), `wardrobe-in-${id}.jpg`);
  const outPath = resolve(tmpdir(), `wardrobe-out-${id}.png`);
  try {
    writeFileSync(inPath, Buffer.from(imageBase64, "base64"));
    const { stdout } = await execFileAsync(CUTOUT_BIN, [inPath, outPath], { timeout: 15_000 });
    const parsed = parseSwiftOutput(stdout);
    const detectedColors = mapHexesToPaletteColors(parsed?.dominantHex ?? []);
    const coverage = parsed?.coverage ?? 0;

    if (!parsed?.ok || !existsSync(outPath)) {
      const quality: CutoutQuality =
        parsed?.reason === "background_not_removed"
          ? "skipped_cluttered"
          : parsed?.reason === "too_small" || parsed?.reason === "no_subject"
            ? "skipped_tiny"
            : "unavailable";
      return { cutoutBase64: null, mimeType: "image/png", quality, coverage, detectedColors };
    }

    const png = readFileSync(outPath);
    return {
      cutoutBase64: png.toString("base64"),
      mimeType: "image/png",
      quality: "good",
      coverage,
      detectedColors,
    };
  } catch (err) {
    console.warn("[vision-cutout] skipped:", err instanceof Error ? err.message : err);
    return {
      cutoutBase64: null,
      mimeType: "image/png",
      quality: "unavailable",
      coverage: 0,
      detectedColors: [],
    };
  } finally {
    try {
      if (existsSync(inPath)) unlinkSync(inPath);
      if (existsSync(outPath)) unlinkSync(outPath);
    } catch {
      // ignore temp cleanup errors
    }
  }
}

function parseSwiftOutput(stdout: string): SwiftOutput | null {
  const line = stdout.trim().split("\n").pop()?.trim();
  if (!line) return null;
  try {
    return JSON.parse(line) as SwiftOutput;
  } catch {
    return null;
  }
}
