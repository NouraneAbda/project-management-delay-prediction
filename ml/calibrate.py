"""
Does recalibrating on recent tasks make the delay probabilities more reliable?

    python calibrate.py --data data/apache.json --as-of 2021-07-29T19:05:44+00:00

The data before the test period is cut in two by time: the older part fits the
logistic regression, the newer part fits a two-number correction (Platt
scaling). The test period is the same as in pipeline.py.

Note: this experiment was designed after the uncalibrated test results had been
seen, so treat it as exploratory.
"""

import argparse
import json
from pathlib import Path

import numpy as np
from sklearn.linear_model import LogisticRegression
from sklearn.preprocessing import StandardScaler

import pipeline as P


def run(tasks, now, recent_fraction=0.25):
    by_assignee = {}
    for t in tasks:
        by_assignee.setdefault(t.get("assignee"), []).append(t)
    rows = []
    for t in sorted(tasks, key=lambda t: P.parse(t["createdAt"])):
        result = P.outcome(t, now)
        if result:
            rows.append((P.parse(t["createdAt"]), result[1], result[0],
                         P.features(t, by_assignee[t.get("assignee")], now)))
    created = [r[0] for r in rows]
    y = np.array([r[2] for r in rows])
    X = np.array([r[3] for r in rows], dtype=float)
    test_start = created[int(len(rows) * 0.8)]
    dev = [i for i, r in enumerate(rows) if r[0] < test_start and r[1] < test_start]
    cut = created[dev[int(len(dev) * (1 - recent_fraction))]]
    fit = [i for i in dev if rows[i][0] < cut and rows[i][1] < cut]
    recent = [i for i in dev if rows[i][0] >= cut]
    test = [i for i, c in enumerate(created) if c >= test_start]

    scaler = StandardScaler().fit(X[fit])
    model = LogisticRegression(max_iter=1000).fit(scaler.transform(X[fit]), y[fit])
    score = lambda idx: model.decision_function(scaler.transform(X[idx]))
    platt = LogisticRegression(C=1e6, max_iter=1000).fit(score(recent)[:, None], y[recent])
    raw = 1 / (1 + np.exp(-score(test)))
    corrected = platt.predict_proba(score(test)[:, None])[:, 1]
    base = np.full(len(test), y[recent].mean())

    def summary(p):
        return {**P.scores(y[test], p), "mean_predicted": round(float(p.mean()), 4)}

    return {
        "fit": len(fit), "recent": len(recent), "test": len(test),
        "late_rate_fit": round(float(y[fit].mean()), 4),
        "late_rate_recent": round(float(y[recent].mean()), 4),
        "platt_slope": round(float(platt.coef_[0][0]), 4),
        "platt_intercept": round(float(platt.intercept_[0]), 4),
        "recent_base_rate": summary(base),
        "uncalibrated": summary(raw),
        "recalibrated": summary(corrected),
    }


if __name__ == "__main__":
    p = argparse.ArgumentParser()
    p.add_argument("--data", type=Path, required=True)
    p.add_argument("--as-of", required=True)
    p.add_argument("--report", type=Path, default=Path("results_calibration.json"))
    a = p.parse_args()
    report = run(json.loads(a.data.read_text(encoding="utf-8")), P.parse(a.as_of))
    a.report.write_text(json.dumps(report, indent=2), encoding="utf-8")
    print(json.dumps(report, indent=2))
