import type { ItemTags } from "@wardrobe/schemas";
import type { BudgetStore, JobLog, JobRecord, TagCache, TryOnCache } from "./types";

export class MemoryTagCache implements TagCache {
  private m = new Map<string, ItemTags>();
  async get(h: string) {
    return this.m.get(h);
  }
  async set(h: string, t: ItemTags) {
    this.m.set(h, t);
  }
}

export class MemoryTryOnCache implements TryOnCache {
  private m = new Map<string, string>();
  async get(k: string) {
    return this.m.get(k);
  }
  async set(k: string, uri: string) {
    this.m.set(k, uri);
  }
}

export class MemoryBudget implements BudgetStore {
  private m = new Map<string, number>();
  async used(u: string, d: string) {
    return this.m.get(`${u}:${d}`) ?? 0;
  }
  async add(u: string, d: string, n: number) {
    this.m.set(`${u}:${d}`, (await this.used(u, d)) + n);
  }
}

export class MemoryJobLog implements JobLog {
  readonly rows: JobRecord[] = [];
  async record(j: JobRecord) {
    this.rows.push(j);
  }
}
