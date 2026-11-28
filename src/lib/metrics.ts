import type { Experiment, Metrics } from "./types";

export type MetricKey = keyof Metrics;

export const METRICS: { key: MetricKey; label: string; lowerIsBetter: boolean }[] = [
  { key: "accuracy", label: "Accuracy", lowerIsBetter: false },
  { key: "precision", label: "Precision", lowerIsBetter: false },
  { key: "recall", label: "Recall", lowerIsBetter: false },
  { key: "f1", label: "F1", lowerIsBetter: false },
  { key: "latencyMs", label: "Latency (ms)", lowerIsBetter: true },
];

/** Harmonic mean of precision and recall, rounded to 4 decimals. */
export function f1Score(precision: number, recall: number): number {
  if (precision + recall <= 0) return 0;
  return Math.round(((2 * precision * recall) / (precision + recall)) * 10000) / 10000;
}

export function formatMetric(key: MetricKey, v: number): string {
  return key === "latencyMs" ? `${v.toFixed(1)} ms` : v.toFixed(3);
}

/**
 * Illustrative 2x2 confusion matrix reconstructed from accuracy, precision and recall
 * for a test set of size n. Not a real evaluation output.
 */
export function deriveConfusion(m: Pick<Metrics, "accuracy" | "precision" | "recall">, n: number) {
  const { accuracy: A, precision: P, recall: R } = m;
  const denom = P > 0 ? 1 - 2 * R + R / P : 0;
  let pos = denom > 0 ? (n * (1 - A)) / denom : n / 2;
  if (!Number.isFinite(pos) || pos <= 0 || pos > n) pos = n / 2;
  const tp = Math.round(R * pos);
  const fn = Math.round(pos) - tp;
  const fp = P > 0 ? Math.round((tp * (1 - P)) / P) : 0;
  const tn = Math.max(0, n - tp - fn - fp);
  return { tp, fn, fp, tn };
}

/** For each metric, the ids of the best run(s) among the given runs. */
export function winners(runs: Experiment[]): Record<MetricKey, string[]> {
  const out = {} as Record<MetricKey, string[]>;
  for (const { key, lowerIsBetter } of METRICS) {
    if (runs.length < 2) {
      out[key] = [];
      continue;
    }
    const values = runs.map((r) => r.metrics[key]);
    const best = lowerIsBetter ? Math.min(...values) : Math.max(...values);
    out[key] = runs.filter((r) => r.metrics[key] === best).map((r) => r.id);
  }
  return out;
}

export function bestF1(runs: Experiment[]): Experiment | undefined {
  return runs
    .filter((r) => r.status === "completed")
    .reduce<Experiment | undefined>((b, r) => (!b || r.metrics.f1 > b.metrics.f1 ? r : b), undefined);
}