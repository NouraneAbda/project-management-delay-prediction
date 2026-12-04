// Features known when a task was created. Must match ml/pipeline.py.
export type HistoryTask = {
  id: string;
  createdAt: Date | string;
  dueDate?: Date | string | null;
  completedAt?: Date | string | null;
  status?: string | null;
  priority?: string | null;
  titleLength: number;
  descriptionLength: number;
  assignee?: string | null;
};

export const FEATURE_NAMES = [
  "priority_score",
  "planned_days",
  "title_len",
  "desc_len",
  "has_assignee",
  "assignee_open_load",
  "assignee_past_count",
  "assignee_late_rate",
] as const;

const PRIORITY_SCORE: Record<string, number> = { LOW: 1, MEDIUM: 2, HIGH: 3 };
const DAY_MS = 24 * 60 * 60 * 1000;

const time = (value?: Date | string | null) =>
  value ? new Date(value).getTime() : null;

// Whether the task was late and when that became known; null if unknown.
export const outcome = (task: HistoryTask, now: number) => {
  const due = time(task.dueDate);
  if (due === null) return null;
  const deadline = due + DAY_MS;
  const done = time(task.completedAt);
  if (done !== null) {
    return { late: done > deadline ? 1 : 0, knownAt: Math.min(done, deadline) };
  }
  if (task.status === "DONE") return null;
  return now > deadline ? { late: 1, knownAt: deadline } : null;
};

export const buildTaskFeatures = (
  task: HistoryTask,
  history: HistoryTask[],
  now = Date.now()
) => {
  const created = time(task.createdAt)!;
  let openLoad = 0;
  let past = 0;
  let late = 0;
  for (const other of history) {
    if (!task.assignee || other.assignee !== task.assignee) continue;
    if (other.id === task.id || time(other.createdAt)! >= created) continue;
    const done = time(other.completedAt);
    if (done === null ? other.status !== "DONE" : done > created) openLoad++;
    const result = outcome(other, now);
    if (result && result.knownAt <= created) {
      past++;
      late += result.late;
    }
  }
  const plannedDays = (time(task.dueDate)! - created) / DAY_MS;

  return [
    PRIORITY_SCORE[task.priority || "MEDIUM"] ?? 2,
    Math.min(Math.max(plannedDays, 0), 365),
    task.titleLength,
    task.descriptionLength,
    task.assignee ? 1 : 0,
    openLoad,
    past,
    (late + 1) / (past + 2),
  ];
};

export const toHistoryTask = (task: any): HistoryTask => ({
  id: String(task._id),
  createdAt: task.createdAt,
  dueDate: task.dueDate,
  completedAt: task.completedAt,
  status: task.status,
  priority: task.priority,
  titleLength: (task.title || "").length,
  descriptionLength: (task.description || "").length,
  assignee: task.assignedTo
    ? String(task.assignedTo._id ?? task.assignedTo)
    : null,
});
