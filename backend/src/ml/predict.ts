import fs from "fs";
import path from "path";
import { buildTaskFeatures, FEATURE_NAMES, HistoryTask } from "./features";

const DAY_MS = 24 * 60 * 60 * 1000;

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

const score = (m: DelayModel, task: HistoryTask, history: HistoryTask[]) => {
  const contributions = buildTaskFeatures(task, history).map((value, i) => ({
    factor: FEATURE_TEXT[m.feature_names[i]],
    effect: (m.coef[i] * (value - m.scaler_mean[i])) / (m.scaler_scale[i] || 1),
  }));
  const z = contributions.reduce((sum, c) => sum + c.effect, m.intercept);
  const reasons = contributions
    .sort((a, b) => Math.abs(b.effect) - Math.abs(a.effect))
    .slice(0, 3)
    .map((c) => `${c.factor} ${c.effect > 0 ? "raises" : "lowers"} the risk`);
  return { z, reasons };
};

const isOpen = (task: HistoryTask) => !!task.dueDate && task.status !== "DONE";

// Same one-day grace period as the training label.
const isOverdue = (task: HistoryTask, now: number) =>
  now > new Date(task.dueDate!).getTime() + DAY_MS;

// Overdue tasks are a fact, so they are not predicted. The other open tasks are
// only ranked: the model was trained on another organisation's data, so its
// percentages do not carry over to this app.
export const createDelayScorer = (history: HistoryTask[], now = Date.now()) => {
  const ranked = model
    ? history
        .filter((t) => isOpen(t) && !isOverdue(t, now))
        .map((t) => ({ id: t.id, ...score(model, t, history) }))
        .sort((a, b) => b.z - a.z)
    : [];

  return (task: HistoryTask) => {
    if (!isOpen(task)) return null;
    if (isOverdue(task, now)) return { overdue: true as const };
    const index = ranked.findIndex((r) => r.id === task.id);
    if (index < 0) return null;
    return {
      overdue: false as const,
      rank: index + 1,
      outOf: ranked.length,
      reasons: ranked[index].reasons,
    };
  };
};
