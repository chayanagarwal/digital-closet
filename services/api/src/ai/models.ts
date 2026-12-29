/**
 * Model roles → concrete model IDs (verified in docs/COSTS.md, P0-07).
 * Every ID is env-overridable. Never reference a raw model ID outside this file.
 */
export type ModelRole = "tagger" | "embedder" | "ranker" | "stylist" | "profiler" | "renderer";

export const MODEL_IDS: Record<ModelRole, string> = {
  tagger: process.env.MODEL_TAGGER ?? "gemini-2.5-flash",
  embedder: process.env.MODEL_EMBEDDER ?? "gemini-embedding-001",
  ranker: process.env.MODEL_RANKER ?? "gemini-2.5-flash",
  stylist: process.env.MODEL_STYLIST ?? "gemini-2.5-flash",
  profiler: process.env.MODEL_PROFILER ?? "gemini-2.5-flash",
  renderer: process.env.MODEL_RENDERER ?? "gemini-2.5-flash-image",
};

export const EMBEDDING_DIM = 768;
