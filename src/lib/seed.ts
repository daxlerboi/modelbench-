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
  settings: { displayName: "Demo User", workspace: "Acme ML", theme: "dark", density: "compact" },
  models: [
    { id: "mdl-fraud-xgb", name: "fraud-xgb", framework: "XGBoost", task: "Binary classification", version: "2.3.0", status: "production", description: "Gradient-boosted fraud scorer for card transactions.", createdAt: "2026-08-12T10:00:00Z" },
    { id: "mdl-fraud-mlp", name: "fraud-mlp", framework: "PyTorch", task: "Binary classification", version: "0.4.1", status: "staging", description: "Feed-forward network challenger to fraud-xgb.", createdAt: "2026-09-20T10:00:00Z" },
    { id: "mdl-churn-lgbm", name: "churn-lgbm", framework: "LightGBM", task: "Binary classification", version: "1.1.0", status: "production", description: "Telco customer churn propensity.", createdAt: "2026-07-03T10:00:00Z" },
    { id: "mdl-intent-bert", name: "intent-distilbert", framework: "Hugging Face Transformers", task: "Text classification", version: "1.0.2", status: "staging", description: "Support ticket intent router (14 intents).", createdAt: "2026-09-30T10:00:00Z" },
    { id: "mdl-credit-logreg", name: "credit-logreg", framework: "scikit-learn", task: "Binary classification", version: "0.9.0", status: "archived", description: "Logistic regression credit default baseline.", createdAt: "2026-06-15T10:00:00Z" },
  ],
  datasets: [
    { id: "ds-fraud", name: "fraud-transactions", version: "2.1", rows: 284807, features: 30, task: "Binary classification", split: { train: 70, val: 15, test: 15 }, notes: "Highly imbalanced (~0.17% positive). PCA-anonymised features.", createdAt: "2026-08-01T10:00:00Z" },
    { id: "ds-churn", name: "churn-telco", version: "1.3", rows: 7043, features: 21, task: "Binary classification", split: { train: 80, val: 10, test: 10 }, notes: "Monthly snapshot; ~26% churn rate.", createdAt: "2026-06-20T10:00:00Z" },
    { id: "ds-intent", name: "support-tickets-intent", version: "3.0", rows: 48210, features: 1, task: "Text classification", split: { train: 80, val: 10, test: 10 }, notes: "Free-text tickets labelled with 14 intents. PII scrubbed.", createdAt: "2026-09-10T10:00:00Z" },
    { id: "ds-loan", name: "loan-default", version: "1.0", rows: 121500, features: 46, task: "Binary classification", split: { train: 70, val: 15, test: 15 }, notes: "Application-time features only to avoid leakage.", createdAt: "2026-05-30T10:00:00Z" },
  ],
  experiments: runs.map(({ m, ...r }) => ({
    ...r,
    source: "seed",
    metrics: { accuracy: m[0], precision: m[1], recall: m[2], f1: f1Score(m[1], m[2]), latencyMs: m[3] },
  })),
};