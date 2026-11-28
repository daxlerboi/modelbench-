import { describe, expect, it } from "vitest";
import { deriveConfusion, f1Score, winners } from "@/lib/metrics";
import { SEED_STATE } from "@/lib/seed";

describe("metrics", () => {
  it("F1 is the harmonic mean of precision and recall", () => {
    expect(f1Score(0.9, 0.8)).toBeCloseTo(0.8471, 4);
    expect(f1Score(0, 0)).toBe(0);
  });
  it("lower latency wins, higher F1 wins", () => {
    const [a, b] = SEED_STATE.experiments;
    const w = winners([a!, b!]);
    expect(w.latencyMs).toEqual([a!.id]);
    expect(w.f1).toEqual([b!.id]);
  });
  it("confusion matrix cells sum to the test size", () => {
    const c = deriveConfusion({ accuracy: 0.92, precision: 0.9, recall: 0.88 }, 1000);
    expect(c.tp + c.fn + c.fp + c.tn).toBe(1000);
  });
});