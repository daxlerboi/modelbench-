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

import { experimentSchema } from "@/lib/experiment-schema";

describe("experiment form validation", () => {
  const validForm = {
    name: "baseline-run",
    modelId: "model-1",
    datasetId: "dataset-1",
    status: "completed",
    author: "Test user",
    accuracy: "0.9",
    precision: "0.8",
    recall: "0.7",
    latencyMs: "12",
    durationMin: "2",
    notes: "",
  };

  it("rejects blank accuracy, precision and recall instead of coercing them to zero", () => {
    for (const field of ["accuracy", "precision", "recall"] as const) {
      const result = experimentSchema.safeParse({ ...validForm, [field]: "" });
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.issues.some((issue) => issue.path[0] === field)).toBe(true);
      }
    }
  });

  it("accepts valid zero-valued ratios", () => {
    const result = experimentSchema.safeParse({ ...validForm, accuracy: "0", precision: "0", recall: "0" });
    expect(result.success).toBe(true);
  });

  it("rejects ratios outside the zero-to-one range", () => {
    expect(experimentSchema.safeParse({ ...validForm, accuracy: "1.01" }).success).toBe(false);
    expect(experimentSchema.safeParse({ ...validForm, recall: "-0.01" }).success).toBe(false);
  });
});
