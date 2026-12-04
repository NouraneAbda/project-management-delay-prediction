import fs from "fs";
import path from "path";
import { buildTaskFeatures, FEATURE_NAMES, HistoryTask } from "./features";

type DelayModel = {
  feature_names: string[];
  coef: number[];
  intercept: number;
  scaler_mean: number[];
  scaler_scale: number[];
  metrics?: { auc?: number | null; brier?: number; n?: number };
};

const FEATURE_TEXT: Record<string, string> = {
  priority_score: "priority",
  planned_days: "time allowed",
  title_len: "title length",
  desc_len: "description length",
  has_assignee: "assignment",
  assignee_open_load: "assignee's open tasks",
  assignee_past_count: "assignee's past tasks",
  assignee_late_rate: "assignee's past late rate",
};

// Resolves to backend/src/ml/artifacts from both src/ml and dist/ml.
const MODEL_PATH = path.resolve(__dirname, "../../src/ml/artifacts/model_task.json");

const loadModel = (): DelayModel | null => {
  if (!fs.existsSync(MODEL_PATH)) {
    console.warn("No delay model yet: export tasks, then run ml/pipeline.py");
    return null;
  }
  const model = JSON.parse(fs.readFileSync(MODEL_PATH, "utf-8")) as DelayModel;
  if (model.feature_names.join() !== FEATURE_NAMES.join()) {
    console.warn("Delay model ignored: its features do not match this code");
    return null;
  }
  return model;
};

const model = loadModel();

export const predictTaskDelay = (task: HistoryTask, history: HistoryTask[]) => {
  // No prediction for finished tasks or tasks without a due date.
  if (!model || !task.dueDate || task.status === "DONE") return null;
  const contributions = buildTaskFeatures(task, history).map((value, i) => ({
    factor: FEATURE_TEXT[model.feature_names[i]],
    effect:
      (model.coef[i] * (value - model.scaler_mean[i])) /
      (model.scaler_scale[i] || 1),
  }));
  const z = contributions.reduce((sum, c) => sum + c.effect, model.intercept);
  const probability = 1 / (1 + Math.exp(-z));

  return {
    probability: Number(probability.toFixed(4)),
    label: probability >= 0.7 ? "HIGH" : probability >= 0.4 ? "MEDIUM" : "LOW",
    reasons: contributions
      .sort((a, b) => Math.abs(b.effect) - Math.abs(a.effect))
      .slice(0, 3)
      .map((c) => `${c.factor} ${c.effect > 0 ? "raises" : "lowers"} the risk`),
    metrics: model.metrics,
  };
};
