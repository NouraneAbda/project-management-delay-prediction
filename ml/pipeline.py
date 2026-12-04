"""
Train and evaluate the task-delay model on real task history.

    npm run export-tasks            (in backend/, writes ml/data/tasks.json)
    python pipeline.py              (in ml/)

Rules that keep the evaluation honest:
  * features use only what was known when the task was created
  * the split is by time: train on older tasks, test on newer ones
  * a label is used for training only if it was known before the next period began
  * the model is compared with two simple baselines
  * nothing is exported unless it beats the base rate on the validation period

Known limitation: priority, assignee, due date and text lengths are read as they
are now; the app keeps no history of edits.
"""

from __future__ import annotations

import argparse
import functools
import json
from datetime import datetime, timedelta, timezone
from pathlib import Path

import numpy as np
from sklearn.ensemble import HistGradientBoostingClassifier
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import average_precision_score, brier_score_loss, roc_auc_score
from sklearn.preprocessing import StandardScaler

ROOT = Path(__file__).resolve().parent
DATA = ROOT / "data" / "tasks.json"
ARTIFACT = ROOT.parent / "backend" / "src" / "ml" / "artifacts" / "model_task.json"
REPORT = ROOT / "report.json"

# Must match backend/src/ml/features.ts
FEATURES = ["priority_score", "planned_days", "title_len", "desc_len", "has_assignee",
            "assignee_open_load", "assignee_past_count", "assignee_late_rate"]
PRIORITY = {"LOW": 1, "MEDIUM": 2, "HIGH": 3}
GRACE = timedelta(days=1)
MIN_TASKS, MIN_PER_CLASS = 200, 30


@functools.lru_cache(maxsize=None)
def parse(value):
    return datetime.fromisoformat(value.replace("Z", "+00:00")) if value else None


def outcome(task, now):
    """(is_late, time the answer became known), or None if unknown."""
    due, done = parse(task.get("dueDate")), parse(task.get("completedAt"))
    if due is None:
        return None
    deadline = due + GRACE
    if done is not None:
        return (int(done > deadline), min(done, deadline))
    if task.get("status") == "DONE":
        return None  # finished, but the finish date was never recorded
    return (1, deadline) if now > deadline else None


def features(task, tasks, now):
    created, due = parse(task["createdAt"]), parse(task.get("dueDate"))
    who = task.get("assignee")
    open_load = past = late = 0
    for other in tasks:
        if not who or other.get("assignee") != who or other["id"] == task["id"]:
            continue
        if parse(other["createdAt"]) >= created:
            continue
        done = parse(other.get("completedAt"))
        if (done is None and other.get("status") != "DONE") or (done is not None and done > created):
            open_load += 1
        result = outcome(other, now)
        if result and result[1] <= created:
            past += 1
            late += result[0]
    return [
        PRIORITY.get(task.get("priority"), 2),
        min(max((due - created).total_seconds() / 86400, 0.0), 365.0),
        task.get("titleLength", 0),
        task.get("descriptionLength", 0),
        1 if who else 0,
        open_load,
        past,
        (late + 1) / (past + 2),
    ]


def scores(y, p):
    both = len(set(y)) == 2
    return {
        "n": int(len(y)),
        "late_rate": round(float(np.mean(y)), 4),
        "brier": round(float(brier_score_loss(y, p)), 4),
        "auc": round(float(roc_auc_score(y, p)), 4) if both else None,
        "average_precision": round(float(average_precision_score(y, p)), 4) if both else None,
    }


def auc_interval(y, p, rounds=2000, seed=0):
    rng, values = np.random.default_rng(seed), []
    for _ in range(rounds):
        i = rng.integers(0, len(y), len(y))
        if len(set(y[i])) == 2:
            values.append(roc_auc_score(y[i], p[i]))
    return [round(float(v), 4) for v in np.percentile(values, [2.5, 97.5])] if values else None


def fit_predict(Xtr, ytr, Xev):
    """Probabilities of each candidate on Xev, plus the fitted logistic model."""
    scaler = StandardScaler().fit(Xtr)
    logistic = LogisticRegression(max_iter=1000).fit(scaler.transform(Xtr), ytr)
    boosted = HistGradientBoostingClassifier(
        max_depth=3, learning_rate=0.05, max_iter=150, random_state=0).fit(Xtr, ytr)
    return {
        "base_rate": np.full(len(Xev), ytr.mean()),
        "assignee_history": Xev[:, FEATURES.index("assignee_late_rate")],
        "logistic_regression": logistic.predict_proba(scaler.transform(Xev))[:, 1],
        "gradient_boosting": boosted.predict_proba(Xev)[:, 1],
    }, scaler, logistic


def run(tasks, now):
    rows, by_assignee = [], {}
    for task in tasks:
        by_assignee.setdefault(task.get("assignee"), []).append(task)
    for task in sorted(tasks, key=lambda t: parse(t["createdAt"])):
        result = outcome(task, now)
        if result:
            rows.append((parse(task["createdAt"]), result[1], result[0], features(task, by_assignee[task.get("assignee")], now)))
    y = np.array([r[2] for r in rows])
    if len(rows) < MIN_TASKS or min(y.sum(), len(y) - y.sum()) < MIN_PER_CLASS:
        raise ValueError(
            f"Not enough data: {len(rows)} labelled tasks, {int(y.sum())} late. "
            f"Need at least {MIN_TASKS} tasks and {MIN_PER_CLASS} of each outcome.")
    X = np.array([r[3] for r in rows], dtype=float)
    created = [r[0] for r in rows]
    val_start, test_start = created[int(len(rows) * 0.6)], created[int(len(rows) * 0.8)]

    def pick(low, high, known_before=None):
        return np.array([(low is None or c >= low) and (high is None or c < high)
                         and (known_before is None or r[1] < known_before)
                         for c, r in zip(created, rows)])

    train, val = pick(None, val_start, val_start), pick(val_start, test_start, test_start)
    dev, test = pick(None, test_start, test_start), pick(test_start, None)
    for name, mask in (("train", train), ("validation", val), ("final training", dev), ("test", test)):
        if mask.sum() < 20 or len(set(y[mask])) < 2:
            raise ValueError(f"The {name} period has too few tasks or only one outcome.")

    val_pred, _, _ = fit_predict(X[train], y[train], X[val])
    validation = {k: scores(y[val], p) for k, p in val_pred.items()}
    useful = validation["logistic_regression"]["brier"] < validation["base_rate"]["brier"]

    test_pred, scaler, model = fit_predict(X[dev], y[dev], X[test])
    testing = {k: scores(y[test], p) for k, p in test_pred.items()}
    for k, p in test_pred.items():
        testing[k]["auc_95ci"] = auc_interval(y[test], p)

    report = {
        "trained_at": now.isoformat(),
        "labelled_tasks": len(rows),
        "split": {"validation_from": val_start.isoformat(), "test_from": test_start.isoformat(),
                  "train": int(train.sum()), "validation": int(val.sum()),
                  "final_training": int(dev.sum()), "test": int(test.sum())},
        "validation": validation,
        "test": testing,
        "exported": bool(useful),
    }
    artifact = None
    if useful:
        artifact = {
            "name": "task_delay",
            "feature_names": FEATURES,
            "coef": model.coef_[0].tolist(),
            "intercept": float(model.intercept_[0]),
            "scaler_mean": scaler.mean_.tolist(),
            "scaler_scale": scaler.scale_.tolist(),
            "metrics": testing["logistic_regression"],
            "trained_at": report["trained_at"],
        }
    return report, artifact


def main():
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument("--data", type=Path, default=DATA)
    p.add_argument("--artifact", type=Path, default=ARTIFACT)
    p.add_argument("--report", type=Path, default=REPORT)
    p.add_argument("--as-of", help="Date the data was collected (ISO format). Default: now.")
    args = p.parse_args()
    now = parse(args.as_of) if args.as_of else datetime.now(timezone.utc)
    if now.tzinfo is None:
        now = now.replace(tzinfo=timezone.utc)
    try:
        report, artifact = run(json.loads(args.data.read_text(encoding="utf-8")), now)
    except (ValueError, FileNotFoundError) as error:
        raise SystemExit(str(error))
    args.report.write_text(json.dumps(report, indent=2), encoding="utf-8")
    if artifact:
        args.artifact.parent.mkdir(parents=True, exist_ok=True)
        args.artifact.write_text(json.dumps(artifact, indent=2), encoding="utf-8")
    elif args.artifact.exists():
        args.artifact.unlink()
    print(json.dumps(report, indent=2))


if __name__ == "__main__":
    main()
