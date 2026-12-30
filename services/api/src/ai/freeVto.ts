import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { Client } from "@gradio/client";
import { MockProvider } from "./mock";
import type { AiProvider, TagRequest, TryOnRequest } from "./types";

const ASSETS_ROOT = resolve(process.cwd(), "../../apps/mobile/assets");
const SAMPLE_CLOTHES_DIR = resolve(ASSETS_ROOT, "sample-clothes");
const TRYON_DIR = resolve(ASSETS_ROOT, "tryon-previews");

function getHfToken(): `hf_${string}` | undefined {
  const t = process.env.HF_TOKEN?.trim();
  return t?.startsWith("hf_") ? (t as `hf_${string}`) : undefined;
}

function loadBaseModelBuffer(modelId: string, modelImageBase64?: string): Buffer {
  if (modelImageBase64) return Buffer.from(modelImageBase64, "base64");
  const candidate =
    modelId === "studio:menswear"
      ? existsSync(resolve(TRYON_DIR, "base-model-m.jpg"))
        ? resolve(TRYON_DIR, "base-model-m.jpg")
        : resolve(TRYON_DIR, "separates-shirt-cream.jpg")
      : existsSync(resolve(TRYON_DIR, "base-model-f.jpg"))
        ? resolve(TRYON_DIR, "base-model-f.jpg")
        : resolve(TRYON_DIR, "dress-sage-heels.jpg");
  return readFileSync(candidate);
}

function loadGarmentBuffer(g: { imageBase64?: string; sampleKey?: string }): Buffer | null {
  if (g.imageBase64) return Buffer.from(g.imageBase64, "base64");
  if (g.sampleKey && /^[a-z0-9-]+$/.test(g.sampleKey)) {
    const p = resolve(SAMPLE_CLOTHES_DIR, `${g.sampleKey}.jpg`);
    if (existsSync(p)) return readFileSync(p);
  }
  return null;
}

interface GradioImageOutput {
  image?: { url?: string };
}

async function runOotdPass(
  client: Client,
  personBuf: Buffer,
  garmentBuf: Buffer,
  category: "Upper-body" | "Lower-body" | "Dress",
): Promise<Buffer> {
  const res = await client.predict("/process_dc", {
    vton_img: new Blob([new Uint8Array(personBuf)], { type: "image/jpeg" }),
    garm_img: new Blob([new Uint8Array(garmentBuf)], { type: "image/jpeg" }),
    category,
    n_samples: 1,
    n_steps: 20,
    image_scale: 2,
    seed: 42,
  });

  const data = res.data as unknown[];
  const gallery = Array.isArray(data[0]) ? (data[0] as GradioImageOutput[]) : [];
  const url = gallery[0]?.image?.url;
  if (!url) throw new Error("Free VTO Space returned no image URL");

  const imgRes = await fetch(url);
  if (!imgRes.ok) throw new Error(`Failed to fetch VTO output (${imgRes.status})`);
  return Buffer.from(await imgRes.arrayBuffer());
}

async function runIdmVtonFallback(
  personBuf: Buffer,
  garmentBuf: Buffer,
  garmentDesc: string,
  hfToken?: `hf_${string}`,
): Promise<Buffer> {
  const client = await Client.connect("yisol/IDM-VTON", hfToken ? { token: hfToken } : undefined);
  const personBlob = new Blob([new Uint8Array(personBuf)], { type: "image/jpeg" });
  const res = await client.predict("/tryon", {
    dict: { background: personBlob, layers: [], composite: null },
    garm_img: new Blob([new Uint8Array(garmentBuf)], { type: "image/jpeg" }),
    garment_des: garmentDesc || "clothing item",
    is_checked: true,
    is_checked_crop: false,
    denoise_steps: 25,
    seed: 42,
  });
  const data = res.data as Array<{ url?: string } | undefined>;
  const url = data[0]?.url;
  if (!url) throw new Error("IDM-VTON returned no image URL");
  const imgRes = await fetch(url);
  if (!imgRes.ok) throw new Error(`Failed to fetch IDM-VTON output (${imgRes.status})`);
  return Buffer.from(await imgRes.arrayBuffer());
}

/**
 * Zero-API-Key Free Provider:
 * - Supports optional free HF_TOKEN (5x more ZeroGPU quota at huggingface.co/settings/tokens).
 * - Uses single fast pass without HF_TOKEN (conserves free anonymous GPU seconds) and full
 *   upper + lower 2-pass when HF_TOKEN is present.
 */
export class FreeVtoProvider implements AiProvider {
  readonly name = "free-vto";
  private readonly fallback = new MockProvider();

  tagItem(req: TagRequest) {
    return this.fallback.tagItem(req);
  }

  embed(text: string) {
    return this.fallback.embed(text);
  }

  async tryOn(req: TryOnRequest) {
    const garments = req.garments ?? [];
    const dress = garments.find((g) => g.slot === "dress");
    const layer = garments.find((g) => g.slot === "layer");
    const top = garments.find((g) => g.slot === "top");
    const bottom = garments.find((g) => g.slot === "bottom");

    const hfToken = getHfToken();
    let personBuf = loadBaseModelBuffer(req.modelId, req.modelImageBase64);
    let ranAny = false;

    console.log(
      `[free-vto] tryOn start model=${req.modelId} items=${req.itemIds.join(",")} hfToken=${Boolean(hfToken)}`,
    );
    try {
      const client = await Client.connect(
        "levihsu/OOTDiffusion",
        hfToken ? { token: hfToken } : undefined,
      );
      if (dress) {
        const gBuf = loadGarmentBuffer(dress);
        if (gBuf) {
          personBuf = await runOotdPass(client, personBuf, gBuf, "Dress");
          ranAny = true;
        }
      } else {
        const upper = layer ?? top;
        if (upper) {
          const uBuf = loadGarmentBuffer(upper);
          if (uBuf) {
            personBuf = await runOotdPass(client, personBuf, uBuf, "Upper-body");
            ranAny = true;
          }
        }
        // Only spend a second GPU pass for bottoms when authenticated with HF_TOKEN (avoids exhausting anon quota).
        if (bottom && (hfToken || !ranAny)) {
          const bBuf = loadGarmentBuffer(bottom);
          if (bBuf) {
            personBuf = await runOotdPass(client, personBuf, bBuf, "Lower-body");
            ranAny = true;
          }
        }
      }
    } catch (ootdErr) {
      const errStr = String(ootdErr);
      if (errStr.toLowerCase().includes("quota")) {
        throw new Error(
          "Daily anonymous free GPU quota reached. Add a free HF_TOKEN or free GEMINI_API_KEY in services/api/.env for higher free quota.",
        );
      }
      console.warn("[free-vto] OOTDiffusion failed, trying IDM-VTON fallback:", ootdErr);
      const primary = dress ?? layer ?? top ?? bottom;
      const gBuf = primary ? loadGarmentBuffer(primary) : null;
      if (!gBuf || !primary) throw ootdErr;
      personBuf = await runIdmVtonFallback(personBuf, gBuf, primary.name, hfToken);
      ranAny = true;
    }

    if (!ranAny) {
      return this.fallback.tryOn(req);
    }

    console.log(`[free-vto] tryOn success (${personBuf.byteLength} bytes)`);
    return {
      imageUri: `data:image/webp;base64,${personBuf.toString("base64")}`,
      usage: { inputTokens: 0, outputTokens: 0 },
    };
  }
}
