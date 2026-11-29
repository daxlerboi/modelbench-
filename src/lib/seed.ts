import { f1Score } from "./metrics";
import type { AppState, Experiment } from "./types";

type RunSeed = Omit<Experiment, "metrics" | "source"> & { m: [number, number, number, number] };

const runs: RunSeed[] = [
  { id: "exp-001", name: "fraud-xgb-baseline", modelId: "mdl-fraud-xgb", datasetId: "ds-fraud", status: "completed", createdAt: "2026-10-04T09:12:00Z", m: [0.9958, 0.884, 0.781, 1.9], params: { max_depth: "6", learning_rate: "0.1", n_estimators: "400", scale_pos_weight: "50" }, notes: "First baseline on the v2.1 split. Threshold 0.5.", author: "Priya N.", durationMin: 14 },
  { id: "exp-002", name: "fraud-xgb-tuned-depth8", modelId: "mdl-fraud-xgb", datasetId: "ds-fraud", status: "completed", createdAt: "2026-10-19T14:40:00Z", m: [0.9967, 0.921, 0.812, 2.4], params: { max_depth: "8", learning_rate: "0.05", n_estimators: "900", scale_pos_weight: "60" }, notes: "Optuna sweep, 60 trials. Best trial promoted to v2.3.0.", author: "Priya N.", durationMin: 96 },
  { id: "exp-003", name: "fraud-mlp-v0.4", modelId: "mdl-fraud-mlp", datasetId: "ds-fraud", status: "completed", createdAt: "2026-11-02T11:05:00Z", m: [0.9961, 0.893, 0.826, 3.7], params: { hidden_layers: "256-128-64", dropout: "0.2", optimizer: "AdamW", lr: "3e-4", epochs: "25", batch_size: "2048" }, notes: "Higher recall than XGB but slower inference.", author: "Marco D.", durationMin: 41 },
  { id: "exp-004", name: "fraud-mlp-focal-loss", modelId: "mdl-fraud-mlp", datasetId: "ds-fraud", status: "failed", createdAt: "2026-11-21T16:30:00Z", m: [0.9944, 0.802, 0.774, 3.8], params: { loss: "focal(gamma=2)", lr: "3e-4", epochs: "25", batch_size: "4096" }, notes: "Run diverged at epoch 9 (OOM on batch 4096). Metrics are from the last saved checkpoint.", author: "Marco D.", durationMin: 22 },
  { id: "exp-005", name: "churn-lgbm-v1.0", modelId: "mdl-churn-lgbm", datasetId: "ds-churn", status: "completed", createdAt: "2026-10-08T10:00:00Z", m: [0.812, 0.684, 0.561, 0.6], params: { num_leaves: "31", learning_rate: "0.05", n_estimators: "500" }, notes: "Production baseline.", author: "Sam K.", durationMin: 3 },
  { id: "exp-006", name: "churn-lgbm-v1.1-smote", modelId: "mdl-churn-lgbm", datasetId: "ds-churn", status: "completed", createdAt: "2026-10-27T13:22:00Z", m: [0.806, 0.642, 0.688, 0.7], params: { num_leaves: "48", learning_rate: "0.03", n_estimators: "800", resampling: "SMOTE" }, notes: "SMOTE trades precision for recall; better for retention outreach.", author: "Sam K.", durationMin: 5 },
  { id: "exp-007", name: "intent-distilbert-base", modelId: "mdl-intent-bert", datasetId: "ds-intent", status: "completed", createdAt: "2026-10-14T08:45:00Z", m: [0.914, 0.903, 0.897, 18.4], params: { base_model: "distilbert-base-uncased", lr: "5e-5", epochs: "3", max_len: "128" }, notes: "Macro-averaged over 14 intents.", author: "Lena W.", durationMin: 58 },
  { id: "exp-008", name: "intent-distilbert-ft-lr3e5", modelId: "mdl-intent-bert", datasetId: "ds-intent", status: "completed", createdAt: "2026-11-12T15:10:00Z", m: [0.931, 0.925, 0.919, 18.9], params: { base_model: "distilbert-base-uncased", lr: "3e-5", epochs: "5", max_len: "128", warmup_ratio: "0.1" }, notes: "Longer schedule with warmup. Candidate for promotion.", author: "Lena W.", durationMin: 97 },
  { id: "exp-009", name: "credit-logreg-baseline", modelId: "mdl-credit-logreg", datasetId: "ds-loan", status: "completed", createdAt: "2026-09-28T12:00:00Z", m: [0.874, 0.611, 0.452, 0.3], params: { C: "1.0", penalty: "l2", class_weight: "balanced" }, notes: "Reference baseline; model archived.", author: "Sam K.", durationMin: 1 },
  { id: "exp-010", name: "fraud-xgb-v2.3-calibrated", modelId: "mdl-fraud-xgb", datasetId: "ds-fraud", status: "running", createdAt: "2026-11-25T09:30:00Z", m: [0.9966, 0.927, 0.806, 2.5], params: { max_depth: "8", learning_rate: "0.05", n_estimators: "900", calibration: "isotonic" }, notes: "Calibration in progress; metrics are from the partial evaluation.", author: "Priya N.", durationMin: 31 },
];

export const SEED_STATE: AppState = {
  version: 1,
  settings: { displayName: "User", workspace: "My Workspace", theme: "dark", density: "compact" },
  models: [],
  datasets: [],
  experiments: [],
};