import type { ItemTags } from "@wardrobe/schemas";
import type { ModelRole } from "./models";

export interface Usage {
  inputTokens: number;
  outputTokens: number;
}

export interface TagRequest {
  /** Garment image, resized to <=1024px. */
  imageBase64: string;
  mimeType: "image/jpeg" | "image/png" | "image/webp";
  /** Hints computed on-device (dominant colours), to cut model work. */
  hints?: { dominantColors?: string[] };
}

export interface TryOnGarmentInput {
  slot: string;
  name: string;
  imageBase64?: string;
  /** Optional bundled sample key (e.g. `top-white-drape`) so the API can attach the exact pixels. */
  sampleKey?: string;
}

export interface TryOnRequest {
  /** Studio preset (e.g. `studio:classic_f`) for shy/Tier-0 users, or `user:self` (opt-in Tier 3). */
  modelId: string;
  /** Garment IDs being dressed onto the model (used for cache key). */
  itemIds: string[];
  /** Optional base64 full-body photo when user opts into Tier-3 try-on on themselves. */
  modelImageBase64?: string;
  /** Optional garment images & labels for live VTO rendering. */
  garments?: TryOnGarmentInput[];
  styleHint?: string;
}

export interface TryOnResult {
  imageUri: string;
  cacheHit: boolean;
  modelId: string;
}

/** A provider implements the raw model calls. Gateway wraps it with cache, budget and logging. */
export interface AiProvider {
  readonly name: string;
  tagItem(req: TagRequest): Promise<{ tags: ItemTags; usage: Usage }>;
  embed(text: string): Promise<{ vector: number[]; usage: Usage }>;
  tryOn(req: TryOnRequest): Promise<{ imageUri: string; usage: Usage }>;
}

export interface JobRecord {
  userId: string;
  kind: ModelRole;
  model: string;
  provider: string;
  inputTokens: number;
  outputTokens: number;
  cacheHit: boolean;
  latencyMs: number;
  at: string;
}

/** Persists `ai_jobs` rows. In prod this writes to Postgres; tests use the in-memory one. */
export interface JobLog {
  record(job: JobRecord): Promise<void>;
}

/** Tracks per-user daily token spend. */
export interface BudgetStore {
  used(userId: string, day: string): Promise<number>;
  add(userId: string, day: string, tokens: number): Promise<void>;
}

export interface TagCache {
  get(imageHash: string): Promise<ItemTags | undefined>;
  set(imageHash: string, tags: ItemTags): Promise<void>;
}

export interface TryOnCache {
  get(cacheKey: string): Promise<string | undefined>;
  set(cacheKey: string, imageUri: string): Promise<void>;
}

export class BudgetExceededError extends Error {
  constructor(public readonly userId: string) {
    super("Daily AI budget exceeded");
  }
}
