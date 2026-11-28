export type ModelStatus = "development" | "staging" | "production" | "archived";
export type RunStatus = "queued" | "running" | "completed" | "failed";
export type RecordSource = "seed" | "manual";

export interface Model {
  id: string;
  name: string;
  framework: string;
  task: string;
  version: string;
  status: ModelStatus;
  description: string;
  createdAt: string;
}

export interface Split {
  train: number;
  val: number;
  test: number;
}

export interface Dataset {
  id: string;
  name: string;
  version: string;
  rows: number;
  features: number;
  task: string;
  split: Split;
  notes: string;
  createdAt: string;
}

export interface Metrics {
  accuracy: number;
  precision: number;
  recall: number;
  f1: number;
  latencyMs: number;
}

export interface Experiment {
  id: string;
  name: string;
  modelId: string;
  datasetId: string;
  status: RunStatus;
  createdAt: string;
  metrics: Metrics;
  params: Record<string, string>;
  notes: string;
  author: string;
  durationMin: number;
  source: RecordSource;
}

export interface Settings {
  displayName: string;
  workspace: string;
  theme: "dark" | "light";
  density: "compact" | "comfortable";
}

export interface AppState {
  version: 1;
  models: Model[];
  datasets: Dataset[];
  experiments: Experiment[];
  settings: Settings;
}

export const FRAMEWORKS = ["PyTorch", "TensorFlow", "JAX", "scikit-learn", "XGBoost", "LightGBM", "Hugging Face Transformers"];
export const TASKS = ["Binary classification", "Multiclass classification", "Text classification"];
export const MODEL_STATUSES: ModelStatus[] = ["development", "staging", "production", "archived"];
export const RUN_STATUSES: RunStatus[] = ["queued", "running", "completed", "failed"];