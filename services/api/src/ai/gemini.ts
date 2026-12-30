import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { GoogleGenAI, Type } from "@google/genai";
import { CATEGORIES, COLOR_NAMES, ItemTags } from "@wardrobe/schemas";
import { EMBEDDING_DIM, MODEL_IDS } from "./models";
import type { AiProvider, TagRequest, TryOnRequest, Usage } from "./types";

/**
 * Static system prompt kept invariant so Gemini prompt caching applies (docs/AI-DESIGN.md §3).
 */
const TAGGER_PROMPT = `You are a fashion wardrobe cataloging assistant.
Analyze the primary clothing item or accessory in the photo and return ONLY JSON matching the schema.
Rules:
- Pick category from: ${CATEGORIES.join(", ")}.
- Pick 1 to 3 colors strictly from: ${COLOR_NAMES.join(", ")}.
- photoType: flat_lay | hanger | folded | worn_selfie | store_screenshot | other.
- warmth: 1 (very light/summer) to 5 (heavy winter).
- formality: 1 (loungewear/sport) to 5 (black tie/evening).
- name: concise <= 5 word human label, e.g. "Navy linen button-up shirt".
- confidence: 0..1 (set < 0.6 if blurry, heavily folded, or multiple garments compete).`;

const STUDIO_MODEL_DESCRIPTIONS: Record<string, string> = {
  "studio:classic_f":
    "a realistic young woman fashion model with an average build, relaxed natural standing pose, soft editorial lighting, against a clean seamless warm off-white (#F6EFEC) studio backdrop",
  "studio:menswear":
    "a realistic young man fashion model with an average build, relaxed natural standing pose, soft editorial lighting, against a clean seamless warm off-white (#F6EFEC) studio backdrop",
};

const SAMPLE_CLOTHES_DIR = resolve(process.cwd(), "../../apps/mobile/assets/sample-clothes");

function loadSampleGarmentBase64(sampleKey?: string): string | undefined {
  if (!sampleKey || !/^[a-z0-9-]+$/.test(sampleKey)) return undefined;
  const p = resolve(SAMPLE_CLOTHES_DIR, `${sampleKey}.jpg`);
  return existsSync(p) ? readFileSync(p).toString("base64") : undefined;
}

function extractUsage(meta?: { promptTokenCount?: number; candidatesTokenCount?: number }): Usage {
  return {
    inputTokens: meta?.promptTokenCount ?? 0,
    outputTokens: meta?.candidatesTokenCount ?? 0,
  };
}

/**
 * Live Gemini API provider (tagger, embeddings, and photorealistic Virtual Try-On).
 * Requires GEMINI_API_KEY in environment.
 */
export class GeminiProvider implements AiProvider {
  readonly name = "gemini";
  private readonly ai: GoogleGenAI;

  constructor(apiKey: string) {
    this.ai = new GoogleGenAI({ apiKey });
  }

  async tagItem(req: TagRequest) {
    const hints = req.hints?.dominantColors?.length
      ? `\nOn-device colour hint: ${req.hints.dominantColors.join(", ")}.`
      : "";

    const response = await this.ai.models.generateContent({
      model: MODEL_IDS.tagger,
      contents: [
        { inlineData: { mimeType: req.mimeType, data: req.imageBase64 } },
        { text: TAGGER_PROMPT + hints },
      ],
      config: {
        temperature: 0.1,
        maxOutputTokens: 300,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            category: { type: Type.STRING, enum: [...CATEGORIES] },
            subcategory: { type: Type.STRING },
            colors: {
              type: Type.ARRAY,
              items: { type: Type.STRING, enum: [...COLOR_NAMES] },
            },
            pattern: {
              type: Type.STRING,
              enum: [
                "solid",
                "stripe",
                "check",
                "floral",
                "graphic",
                "animal",
                "embroidered",
                "other",
              ],
            },
            material: {
              type: Type.STRING,
              enum: [
                "cotton",
                "denim",
                "wool",
                "knit",
                "leather",
                "silk",
                "linen",
                "chiffon",
                "synthetic",
                "unknown",
              ],
            },
            warmth: { type: Type.INTEGER },
            formality: { type: Type.INTEGER },
            seasons: {
              type: Type.ARRAY,
              items: { type: Type.STRING, enum: ["spring", "summer", "autumn", "winter"] },
            },
            fit: {
              type: Type.STRING,
              enum: ["slim", "regular", "relaxed", "oversized", "tailored", "unknown"],
            },
            photoType: {
              type: Type.STRING,
              enum: ["flat_lay", "hanger", "folded", "worn_selfie", "store_screenshot", "other"],
            },
            name: { type: Type.STRING },
            confidence: { type: Type.NUMBER },
          },
          required: [
            "category",
            "subcategory",
            "colors",
            "pattern",
            "material",
            "warmth",
            "formality",
            "seasons",
            "fit",
            "photoType",
            "name",
            "confidence",
          ],
        },
      },
    });

    const raw = JSON.parse(response.text ?? "{}") as unknown;
    const tags = ItemTags.parse(raw);
    return { tags, usage: extractUsage(response.usageMetadata) };
  }

  async embed(text: string) {
    const res = await this.ai.models.embedContent({
      model: MODEL_IDS.embedder,
      contents: text,
      config: { outputDimensionality: EMBEDDING_DIM },
    });
    const vector = res.embeddings?.[0]?.values ?? [];
    return { vector, usage: { inputTokens: Math.ceil(text.length / 4), outputTokens: 0 } };
  }

  async tryOn(req: TryOnRequest) {
    const parts: Array<{ inlineData: { mimeType: string; data: string } } | { text: string }> = [];

    if (req.modelImageBase64) {
      parts.push({ inlineData: { mimeType: "image/jpeg", data: req.modelImageBase64 } });
    }

    const garmentLines: string[] = [];
    for (const [idx, g] of (req.garments ?? []).entries()) {
      const imgData = g.imageBase64 ?? loadSampleGarmentBase64(g.sampleKey);
      garmentLines.push(`- Garment ${idx + 1} (${g.slot.toUpperCase()}): ${g.name}`);
      if (imgData) {
        parts.push({ inlineData: { mimeType: "image/jpeg", data: imgData } });
      }
    }

    const subject = req.modelImageBase64
      ? "the exact person shown in the first reference photo (preserving their face, hair, skin tone, body proportions, and natural pose)"
      : (STUDIO_MODEL_DESCRIPTIONS[req.modelId] ?? STUDIO_MODEL_DESCRIPTIONS["studio:classic_f"]);

    parts.push({
      text: [
        `Generate a single photorealistic full-body head-to-toe editorial fashion try-on photograph of ${subject}.`,
        "STRICT FAITHFULNESS RULES:",
        "1. Dress the person in ONLY and EXACTLY the attached garment images listed below — copy every garment's exact colour, pattern, fabric, silhouette, and footwear faithfully.",
        "2. Do NOT add any jacket, bag, hat, or accessory that is not listed below, and do NOT substitute colours or styles.",
        garmentLines.join("\n") || `- Outfit item IDs: ${req.itemIds.join(", ")}`,
        "3. Render realistic fabric drape, natural shadows, full body head-to-toe with shoes clearly visible, on a seamless warm off-white (#F6EFEC) studio backdrop. No text, no collage, no split frames.",
      ].join("\n"),
    });

    const response = await this.ai.models.generateContent({
      model: MODEL_IDS.renderer,
      contents: parts,
      config: { responseModalities: ["IMAGE", "TEXT"] },
    });

    for (const cand of response.candidates ?? []) {
      for (const part of cand.content?.parts ?? []) {
        if (part.inlineData?.data) {
          const mime = part.inlineData.mimeType || "image/jpeg";
          return {
            imageUri: `data:${mime};base64,${part.inlineData.data}`,
            usage: extractUsage(response.usageMetadata),
          };
        }
      }
    }

    throw new Error("Gemini try-on returned no image payload");
  }
}
