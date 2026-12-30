import type { ItemTags } from "@wardrobe/schemas";
import Constants from "expo-constants";
import * as Device from "expo-device";
import { Platform } from "react-native";

/**
 * Builds candidate API base URLs in priority order:
 * 1. Explicit EXPO_PUBLIC_API_URL
 * 2. Physical USB Android (`127.0.0.1:8787` via `adb reverse`) — zero Wi-Fi/firewall issues!
 * 3. Android emulator (`10.0.2.2:8787`)
 * 4. Metro LAN IP (`http://<mac-ip>:8787`) for Wi-Fi-only connections
 */
export function getApiCandidateUrls(): string[] {
  const urls: string[] = [];
  const explicit = process.env.EXPO_PUBLIC_API_URL?.trim();
  if (explicit) urls.push(explicit.replace(/\/$/, ""));

  if (Platform.OS === "android" && !Device.isDevice) {
    urls.push("http://10.0.2.2:8787");
  } else {
    urls.push("http://127.0.0.1:8787");
  }

  const hostUri = Constants.expoConfig?.hostUri;
  if (hostUri) {
    const host = hostUri.split(":")[0];
    if (host && host !== "localhost" && host !== "127.0.0.1") {
      urls.push(`http://${host}:8787`);
    }
  }
  return [...new Set(urls)];
}

async function postJson<T>(path: string, body: unknown, timeoutMs = 90_000): Promise<T> {
  const candidates = getApiCandidateUrls();
  let lastErr: Error = new Error("API unreachable");

  for (const base of candidates) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const res = await fetch(`${base}${path}`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(body),
        signal: controller.signal,
      });
      clearTimeout(timer);
      if (!res.ok) {
        const txt = await res.text();
        throw new Error(`HTTP ${res.status}: ${txt.slice(0, 120)}`);
      }
      return (await res.json()) as T;
    } catch (e) {
      clearTimeout(timer);
      lastErr = e instanceof Error ? e : new Error(String(e));
      // If we got an HTTP 4xx/5xx from the server, don't retry other interfaces.
      if (lastErr.message.startsWith("HTTP ")) throw lastErr;
    }
  }
  throw lastErr;
}

export interface AnalyzeResponse {
  tags: ItemTags;
  status: "tagged" | "needs_review";
  cutoutBase64?: string | null;
  cutoutQuality?: "good" | "skipped_cluttered" | "skipped_tiny" | "unavailable";
  detectedColors?: string[];
  provider: string;
}

export function analyzeGarmentPhoto(
  imageBase64: string,
  imageHash: string,
): Promise<AnalyzeResponse> {
  return postJson<AnalyzeResponse>(
    "/v1/items/analyze",
    { imageBase64, imageHash, mimeType: "image/jpeg" },
    30_000,
  );
}

export interface TryOnApiResponse {
  imageUri: string;
  cacheHit: boolean;
  modelId: string;
  provider: string;
}

export function requestTryOn(payload: {
  modelId: string;
  itemIds: string[];
  modelImageBase64?: string;
  garments?: { slot: string; name: string; imageBase64?: string; sampleKey?: string }[];
}): Promise<TryOnApiResponse> {
  return postJson<TryOnApiResponse>("/v1/try-on", payload, 120_000);
}
