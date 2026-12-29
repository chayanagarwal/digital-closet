import { readFileSync } from "node:fs";
import { type Label, type Prediction, scoreTagging } from "./score";

/**
 * `pnpm eval` — baseline runner (P0-08). Right now it scores labels against themselves
 * to prove the harness; P1-05 plugs in the real tagger and the 150-photo set.
 */
const labels: { file: string; label: Label }[] = JSON.parse(
  readFileSync(new URL("../fixtures/tagging.labels.json", import.meta.url), "utf8"),
);
const predictions: Prediction[] = labels.map((l) => ({ file: l.file, ...l.label }));
const report = scoreTagging(labels, predictions);
console.log(JSON.stringify(report, null, 2));
