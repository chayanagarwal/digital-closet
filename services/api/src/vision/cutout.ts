import { execFile } from "node:child_process";
import { randomUUID } from "node:crypto";
import { existsSync, readFileSync, unlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { resolve } from "node:path";
import { promisify } from "node:util";

const execFileAsync = promisify(execFile);
const CUTOUT_BIN = resolve(process.cwd(), "scripts/cutout-bin");

export interface CutoutResult {
  cutoutBase64: string;
  mimeType: "image/png";
}

/**
 * Runs local Apple Vision Neural Engine foreground mask (`scripts/cutout-bin`, $0, ~0.3s, 0 AI tokens)
 * to lift any real clothing photo cleanly off a bed, floor, chair, or hanger into a transparent PNG.
 */
export async function runLocalCutout(imageBase64: string): Promise<CutoutResult | null> {
  if (!existsSync(CUTOUT_BIN)) return null;
  const id = randomUUID();
  const inPath = resolve(tmpdir(), `wardrobe-in-${id}.jpg`);
  const outPath = resolve(tmpdir(), `wardrobe-out-${id}.png`);
  try {
    writeFileSync(inPath, Buffer.from(imageBase64, "base64"));
    await execFileAsync(CUTOUT_BIN, [inPath, outPath], { timeout: 15_000 });
    if (!existsSync(outPath)) return null;
    const png = readFileSync(outPath);
    return { cutoutBase64: png.toString("base64"), mimeType: "image/png" };
  } catch (err) {
    console.warn("[vision-cutout] skipped:", err instanceof Error ? err.message : err);
    return null;
  } finally {
    try {
      if (existsSync(inPath)) unlinkSync(inPath);
      if (existsSync(outPath)) unlinkSync(outPath);
    } catch {
      // ignore temp cleanup errors
    }
  }
}
