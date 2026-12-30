import { eq } from "drizzle-orm";
import * as Crypto from "expo-crypto";
import { Directory, File, Paths } from "expo-file-system";
import { manipulateAsync, SaveFormat } from "expo-image-manipulator";
import { useCallback, useState } from "react";
import { db } from "../../db/client";
import { items } from "../../db/schema";
import { analyzeGarmentPhoto } from "../../lib/api";

export interface ScanJobStatus {
  id: string;
  state: "processing" | "done" | "duplicate" | "offline_saved" | "error";
  label: string;
}

function makeId(): string {
  return `scan-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

/**
 * Phase 1 Scan Pipeline (docs/specs/scan.md & docs/TRD.md §3):
 * Resize <=1024px (strips EXIF) -> SHA-256 dedupe -> persist local JPEG ->
 * optimistic SQLite insert -> async API tagging -> update local DB.
 */
export function useScanPipeline() {
  const [jobs, setJobs] = useState<ScanJobStatus[]>([]);

  const pushJob = useCallback((job: ScanJobStatus) => {
    setJobs((prev) => [job, ...prev.filter((j) => j.id !== job.id)].slice(0, 12));
  }, []);

  const ingestPhoto = useCallback(
    async (sourceUri: string) => {
      const id = makeId();
      pushJob({ id, state: "processing", label: "Preparing & analysing…" });

      try {
        // 1. Resize to <= 1024px JPEG q80 (strips EXIF/GPS & keeps tagging tokens low).
        const resized = await manipulateAsync(sourceUri, [{ resize: { width: 1024 } }], {
          compress: 0.8,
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
          name: "Analysing item…",
          confidence: 0,
          updatedAt: now,
        });

        // 5. Call Hono API: $0 local Apple Vision cut-out + dominant colour + optional Gemini tagging.
        try {
          const res = await analyzeGarmentPhoto(resized.base64, hash);
          let finalUri = dest.uri;
          let cutoutUri: string | undefined;
          if (res.cutoutBase64) {
            const cutFile = new File(scansDir, `${id}-cutout.png`);
            cutFile.write(res.cutoutBase64, { encoding: "base64" });
            finalUri = cutFile.uri;
            cutoutUri = cutFile.uri;
          }
          const baseMeta = {
            originalUri: dest.uri,
            cutoutUri,
            cutoutQuality: res.cutoutQuality,
          };

          if (res.provider === "gemini") {
            await db
              .update(items)
              .set({
                imageCutoutUri: finalUri,
                status: res.status,
                category: res.tags.category,
                subcategory: res.tags.subcategory,
                colors: res.tags.colors,
                pattern: res.tags.pattern,
                material: res.tags.material,
                warmth: res.tags.warmth,
                formality: res.tags.formality,
                seasons: res.tags.seasons,
                metadata: baseMeta,
                name: res.tags.name,
                confidence: res.tags.confidence,
                updatedAt: new Date().toISOString(),
              })
              .where(eq(items.id, id));
            pushJob({ id, state: "done", label: `${res.tags.name} (Gemini)` });
          } else {
            const detected = res.detectedColors?.length ? res.detectedColors : ["grey"];
            await db
              .update(items)
              .set({
                imageCutoutUri: finalUri,
                status: "needs_review",
                colors: detected,
                metadata: baseMeta,
                name: "My scanned item (tap to tag)",
                confidence: 0.5,
                updatedAt: new Date().toISOString(),
              })
              .where(eq(items.id, id));
            const statusLabel =
              res.cutoutQuality === "good"
                ? `Cut-out clean (${detected[0]}) · tap to pick category`
                : res.cutoutQuality === "skipped_cluttered"
                  ? "Busy background — kept original photo · tap to tag"
                  : res.cutoutQuality === "skipped_tiny"
                    ? "Move closer to item — kept original · tap to tag"
                    : "Photo saved · tap in Wardrobe to tag";
            pushJob({ id, state: "done", label: statusLabel });
          }
        } catch {
          await db
            .update(items)
            .set({
              status: "needs_review",
              name: "My scanned item (tap to tag)",
              confidence: 0.4,
              updatedAt: new Date().toISOString(),
            })
            .where(eq(items.id, id));
          pushJob({
            id,
            state: "offline_saved",
            label: "Saved offline · tap in Wardrobe to tag",
          });
        }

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
  const doneCount = jobs.filter((j) => j.state === "done" || j.state === "offline_saved").length;

  return { jobs, ingestPhoto, pendingCount, doneCount };
}
