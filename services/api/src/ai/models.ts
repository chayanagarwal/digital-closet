/**
 * Model roles → concrete model IDs. Pin exact IDs via env after task P0-07 verifies
 * current models, prices and terms. Never reference a model ID outside this file.
 */
export type ModelRole = "tagger" | "embedder" | "ranker" | "stylist" | "profiler" | "renderer";

export const MODEL_IDS: Record<ModelRole, string> = {
  tagger: process.env.MODEL_TAGGER ?? "TBD-P0-07",
  embedder: process.env.MODEL_EMBEDDER ?? "TBD-P0-07",
  ranker: process.env.MODEL_RANKER ?? "TBD-P0-07",
  stylist: process.env.MODEL_STYLIST ?? "TBD-P0-07",
  profiler: process.env.MODEL_PROFILER ?? "TBD-P0-07",
  renderer: process.env.MODEL_RENDERER ?? "TBD-P0-07",
};

export const EMBEDDING_DIM = 768;
