import type { ItemTags } from "@wardrobe/schemas";
import Constants from "expo-constants";
import * as Device from "expo-device";
import { Platform } from "react-native";

/**
 * Resolves the local Hono API URL automatically:
 * 1. EXPO_PUBLIC_API_URL if explicitly set
 * 2. The Metro LAN host IP from Expo Go (Wi-Fi)
 * 3. On a physical USB Android phone (adb reverse tcp:8787 tcp:8787) -> 127.0.0.1:8787
 * 4. On Android emulator -> 10.0.2.2:8787
 */
export function getApiBaseUrl(): string {
  const explicit = process.env.EXPO_PUBLIC_API_URL?.trim();
  if (explicit) return explicit.replace(/\/$/, "");

  const hostUri = Constants.expoConfig?.hostUri;
  if (hostUri) {
    const host = hostUri.split(":")[0];
    if (host && host !== "localhost" && host !== "127.0.0.1") {
      return `http://${host}:8787`;
    }
  }
  if (Platform.OS === "android" && !Device.isDevice) return "http://10.0.2.2:8787";
  return "http://127.0.0.1:8787";
}

export interface AnalyzeResponse {
  tags: ItemTags;
  status: "tagged" | "needs_review";
  provider: string;
}

export async function analyzeGarmentPhoto(
  imageBase64: string,
  imageHash: string,
): Promise<AnalyzeResponse> {
  const res = await fetch(`${getApiBaseUrl()}/v1/items/analyze`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ imageBase64, imageHash, mimeType: "image/jpeg" }),
  });
  if (!res.ok) {
    const txt = await res.text();
    throw new Error(`API ${res.status}: ${txt.slice(0, 120)}`);
  }
  return (await res.json()) as AnalyzeResponse;
}

export interface TryOnApiResponse {
  imageUri: string;
  cacheHit: boolean;
  modelId: string;
  provider: string;
}

export async function requestTryOn(payload: {
  modelId: string;
  itemIds: string[];
  modelImageBase64?: string;
  garments?: { slot: string; name: string; imageBase64?: string; sampleKey?: string }[];
}): Promise<TryOnApiResponse> {
  const res = await fetch(`${getApiBaseUrl()}/v1/try-on`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    const txt = await res.text();
    throw new Error(`Try-On API ${res.status}: ${txt.slice(0, 120)}`);
  }
  return (await res.json()) as TryOnApiResponse;
}
