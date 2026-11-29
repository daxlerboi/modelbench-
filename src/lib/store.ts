import { useSyncExternalStore } from "react";
import { SEED_STATE } from "./seed";
import type { AppState, Dataset, Experiment, Model, Settings } from "./types";

const KEY = "modelbench:v1";
type Snapshot = { state: AppState; ready: boolean };

const serverSnap: Snapshot = { state: SEED_STATE, ready: false };
let snap: Snapshot = serverSnap;
const listeners = new Set<() => void>();

function set(next: AppState) {
  snap = { state: next, ready: true };
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    /* storage full or disabled: keep in memory */
  }
  listeners.forEach((l) => l());
}

export function initStore() {
  if (snap.ready) return;
  let state: AppState = SEED_STATE;
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as AppState;
      if (parsed.version === 1) {
        // Remove the old bundled demo records while preserving user-created
        // models, datasets, experiments and Hugging Face imports.
        const seedModelIds = new Set(["mdl-fraud-xgb", "mdl-fraud-mlp", "mdl-churn-lgbm", "mdl-intent-bert", "mdl-credit-logreg"]);
        const seedDatasetIds = new Set(["ds-fraud", "ds-churn", "ds-intent", "ds-loan"]);
        state = {
          ...parsed,
          models: parsed.models.filter((m) => !seedModelIds.has(m.id)),
          datasets: parsed.datasets.filter((d) => !seedDatasetIds.has(d.id)),
          experiments: parsed.experiments.filter((e) => e.source !== "seed"),
        };
        localStorage.setItem(KEY, JSON.stringify(state));
      }
    }
  } catch {
    /* corrupt data: start with an empty workspace */
  }
  snap = { state, ready: true };
  listeners.forEach((l) => l());
}

function subscribe(l: () => void) {
  listeners.add(l);
  return () => listeners.delete(l);
}

export function useStore(): Snapshot {
  return useSyncExternalStore(subscribe, () => snap, () => serverSnap);
}

const s = () => snap.state;
export const newId = (p: string) => `${p}-${crypto.randomUUID().slice(0, 8)}`;

export const actions = {
  saveModel(m: Model) {
    const exists = s().models.some((x) => x.id === m.id);
    set({ ...s(), models: exists ? s().models.map((x) => (x.id === m.id ? m : x)) : [m, ...s().models] });
  },
  deleteModel(id: string) {
    set({ ...s(), models: s().models.filter((x) => x.id !== id) });
  },
  saveDataset(d: Dataset) {
    const exists = s().datasets.some((x) => x.id === d.id);
    set({ ...s(), datasets: exists ? s().datasets.map((x) => (x.id === d.id ? d : x)) : [d, ...s().datasets] });
  },
  deleteDataset(id: string) {
    set({ ...s(), datasets: s().datasets.filter((x) => x.id !== id) });
  },
  saveExperiment(e: Experiment) {
    const exists = s().experiments.some((x) => x.id === e.id);
    set({ ...s(), experiments: exists ? s().experiments.map((x) => (x.id === e.id ? e : x)) : [e, ...s().experiments] });
  },
  deleteExperiment(id: string) {
    set({ ...s(), experiments: s().experiments.filter((x) => x.id !== id) });
  },
  updateSettings(patch: Partial<Settings>) {
    set({ ...s(), settings: { ...s().settings, ...patch } });
  },
  resetDemo() {
    set({ ...SEED_STATE, settings: s().settings });
  },
};