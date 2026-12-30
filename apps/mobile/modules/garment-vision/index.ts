import { requireOptionalNativeModule } from "expo";

export type OnDeviceCutoutQuality = "good" | "skipped_cluttered" | "skipped_tiny" | "unavailable";

export interface OnDeviceVisionResult {
  ok: boolean;
  quality: OnDeviceCutoutQuality;
  coverage: number;
  dominantHex: string[];
}

interface GarmentVisionNative {
  processGarment(inputUri: string, outputUri: string): Promise<OnDeviceVisionResult>;
}

const native = requireOptionalNativeModule<GarmentVisionNative>("GarmentVision");

/**
 * 100% on-device garment foreground segmentation, auto-crop/centering (640x640 PNG),
 * quality gating, and dominant colour extraction:
 * - Android: Google ML Kit Subject Segmentation (on-device NPU/GPU)
 * - iOS: Apple Vision VNGenerateForegroundInstanceMaskRequest
 * Zero servers, zero API keys, works offline.
 */
export async function processGarmentOnDevice(
  inputUri: string,
  outputUri: string,
): Promise<OnDeviceVisionResult> {
  if (!native) {
    return { ok: false, quality: "unavailable", coverage: 0, dominantHex: [] };
  }
  try {
    return await native.processGarment(inputUri, outputUri);
  } catch {
    return { ok: false, quality: "unavailable", coverage: 0, dominantHex: [] };
  }
}
