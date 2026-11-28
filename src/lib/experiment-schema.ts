import { z } from "zod";

const requiredRatio = (label: string) =>
  z
    .string()
    .trim()
    .min(1, `${label} is required`)
    .pipe(
      z.coerce
        .number({ message: `${label} must be a number` })
        .finite(`${label} must be a finite number`)
        .min(0, `${label} must be between 0 and 1`)
        .max(1, `${label} must be between 0 and 1`),
    );

export const experimentSchema = z.object({
  name: z.string().trim().min(3, "Name must be at least 3 characters").max(80),
  modelId: z.string().min(1, "Choose a model"),
  datasetId: z.string().min(1, "Choose a dataset"),
  status: z.enum(["queued", "running", "completed", "failed"]),
  author: z.string().trim().min(1, "Enter who ran the evaluation").max(60),
  accuracy: requiredRatio("Accuracy"),
  precision: requiredRatio("Precision"),
  recall: requiredRatio("Recall"),
  latencyMs: z.coerce.number({ message: "Latency must be a number" }).finite().positive("Latency must be greater than 0").max(100000),
  durationMin: z.coerce.number({ message: "Duration must be a number" }).finite().min(0).max(100000),
  notes: z.string().max(2000),
});
