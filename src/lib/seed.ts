import type { AppState } from "./types";

export const SEED_STATE: AppState = {
  version: 1,
  settings: { displayName: "User", workspace: "My Workspace", theme: "dark", density: "compact" },
  models: [],
  datasets: [],
  experiments: [],
};