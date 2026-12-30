import { mapHexesToPaletteColors } from "@wardrobe/schemas";
import { eq } from "drizzle-orm";
import * as Crypto from "expo-crypto";
import { Directory, File, Paths } from "expo-file-system";
import { manipulateAsync, SaveFormat } from "expo-image-manipulator";
import { useCallback, useState } from "react";
import { processGarmentOnDevice } from "../../../modules/garment-vision";
import { db } from "../../db/client";
import { items } from "../../db/schema";

export interface ScanJobStatus {
  id: string;
  state: "processing" | "done" | "duplicate" | "error";
  label: string;
}

function makeId(): string {
  return `scan-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

/**
 * 100% On-Device Scan Pipeline (Zero servers, zero AI keys, works offline / Airplane Mode):
 * Resize <=1024px (upright, EXIF stripped) -> SHA-256 dedupe -> persist local JPEG ->
 * optimistic SQLite insert -> On-Device ML Kit (Android) / Apple Vision (iOS) cutout +
 * tight 640x640 auto-crop + perceptual 24-colour detection -> update local SQLite.
 */
export function useScanPipeline() {
  const [jobs, setJobs] = useState<ScanJobStatus[]>([]);

  const pushJob = useCallback((job: ScanJobStatus) => {
    setJobs((prev) => [job, ...prev.filter((j) => j.id !== job.id)].slice(0, 12));
  }, []);

  const ingestPhoto = useCallback(
    async (sourceUri: string) => {
      const id = makeId();
      pushJob({ id, state: "processing", label: "Isolating garment on device…" });

      try {
        // 1. Resize to <= 1024px JPEG q82 (normalizes EXIF orientation & strips GPS).
        const resized = await manipulateAsync(sourceUri, [{ resize: { width: 1024 } }], {
          compress: 0.82,
          format: SaveFormat.JPEG,
          base64: true,
        });
        if (!resized.base64) throw new Error("Could not encode photo");

        // 2. Dedupe by SHA-256 hash of resized bytes.
        const hash = await Crypto.digestStringAsync(
          Crypto.CryptoDigestAlgorithm.SHA256,
          resized.base64,
        );
        const dup = await db.select().from(items).where(eq(items.imageHash, hash)).limit(1);
        if (dup[0] && !dup[0].deletedAt) {
          pushJob({ id, state: "duplicate", label: `Already in closet: ${dup[0].name}` });
          return { duplicate: true, itemId: dup[0].id };
        }

        // 3. Persist local JPEG copy under documentDirectory/scans/
        const scansDir = new Directory(Paths.document, "scans");
        scansDir.create({ idempotent: true });
        const dest = new File(scansDir, `${id}.jpg`);
        new File(resized.uri).copy(dest);
        const now = new Date().toISOString();

        // 4. Optimistic local insert so the item appears immediately in My Wardrobe.
        await db.insert(items).values({
          id,
          status: "pending",
          imageHash: hash,
          imageCutoutUri: dest.uri,
          category: "top",
          subcategory: "other",
          colors: ["grey"],
          pattern: "solid",
          material: "unknown",
          warmth: 2,
          formality: 2,
          seasons: ["spring", "autumn"],
          metadata: { originalUri: dest.uri },
          name: "Processing item…",
          confidence: 0,
          updatedAt: now,
        });

        // 5. Run 100% on-device cutout + auto-crop + dominant colour extraction (0 servers, 0 tokens).
        const cutFile = new File(scansDir, `${id}-cutout.png`);
        const vision = await processGarmentOnDevice(dest.uri, cutFile.uri);
        const detectedColors = mapHexesToPaletteColors(vision.dominantHex);
        const finalColors = detectedColors.length ? detectedColors : ["grey"];
        const finalUri = vision.ok && cutFile.exists ? cutFile.uri : dest.uri;
        const cutoutUri = vision.ok && cutFile.exists ? cutFile.uri : undefined;

        await db
          .update(items)
          .set({
            imageCutoutUri: finalUri,
            status: "needs_review",
            colors: finalColors,
            metadata: {
              originalUri: dest.uri,
              cutoutUri,
              cutoutQuality: vision.quality,
            },
            name: "My scanned item (tap to tag)",
            confidence: vision.ok ? 0.8 : 0.5,
            updatedAt: new Date().toISOString(),
          })
          .where(eq(items.id, id));

        const statusLabel =
          vision.quality === "good"
            ? `Cut-out ready (${finalColors[0]}) · tap to pick category`
            : vision.quality === "skipped_cluttered"
              ? `Busy background — kept original (${finalColors[0]})`
              : vision.quality === "skipped_tiny"
                ? `Move closer — kept original (${finalColors[0]})`
                : `Saved locally (${finalColors[0]}) · tap to tag`;

        pushJob({ id, state: "done", label: statusLabel });
        return { duplicate: false, itemId: id };
      } catch (e) {
        const msg = e instanceof Error ? e.message : "Failed to save photo";
        pushJob({ id, state: "error", label: msg });
        return { duplicate: false, itemId: null };
      }
    },
    [pushJob],
  );

  const pendingCount = jobs.filter((j) => j.state === "processing").length;
  const doneCount = jobs.filter((j) => j.state === "done").length;

  return { jobs, ingestPhoto, pendingCount, doneCount };
}
