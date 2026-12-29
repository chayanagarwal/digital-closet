import { type ItemTags, NEEDS_REVIEW_THRESHOLD } from "@wardrobe/schemas";
import { MODEL_IDS } from "./models";
import {
  type AiProvider,
  BudgetExceededError,
  type BudgetStore,
  type JobLog,
  type TagCache,
  type TagRequest,
} from "./types";

export interface GatewayDeps {
  provider: AiProvider;
  cache: TagCache;
  budget: BudgetStore;
  jobs: JobLog;
  /** Daily token budget per user. */
  dailyTokenBudget: number;
  now?: () => Date;
}

/**
 * The only place model calls are allowed (AGENTS.md rule 3).
 * Responsibilities: hash cache, per-user budget, usage logging.
 */
export class AiGateway {
  constructor(private readonly d: GatewayDeps) {}

  private now() {
    return (this.d.now ?? (() => new Date()))();
  }

  async tagItem(userId: string, imageHash: string, req: TagRequest) {
    const day = this.now().toISOString().slice(0, 10);
    const t0 = Date.now();

    const cached = await this.d.cache.get(imageHash);
    if (cached) {
      await this.log(userId, "tagger", 0, 0, true, Date.now() - t0);
      return this.finish(cached);
    }

    if ((await this.d.budget.used(userId, day)) >= this.d.dailyTokenBudget) {
      throw new BudgetExceededError(userId);
    }

    const { tags, usage } = await this.d.provider.tagItem(req);
    await this.d.cache.set(imageHash, tags);
    await this.d.budget.add(userId, day, usage.inputTokens + usage.outputTokens);
    await this.log(userId, "tagger", usage.inputTokens, usage.outputTokens, false, Date.now() - t0);
    return this.finish(tags);
  }

  private finish(tags: ItemTags) {
    return {
      tags,
      status:
        tags.confidence < NEEDS_REVIEW_THRESHOLD ? ("needs_review" as const) : ("tagged" as const),
    };
  }

  private log(
    userId: string,
    kind: "tagger",
    inputTokens: number,
    outputTokens: number,
    cacheHit: boolean,
    latencyMs: number,
  ) {
    return this.d.jobs.record({
      userId,
      kind,
      model: MODEL_IDS[kind],
      provider: this.d.provider.name,
      inputTokens,
      outputTokens,
      cacheHit,
      latencyMs,
      at: this.now().toISOString(),
    });
  }
}
