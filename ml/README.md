# Task delay prediction

Will a task be finished more than one day after its due date? The model uses
only task fields and the assignee's past record (see `pipeline.py`).

## Evaluation on public data

Data: [Apache Jira Issue Tracking Dataset](https://zenodo.org/records/5665896),
version 1.0, CC BY 4.0. Of 1,013,964 issues, 7,367 have a due date; 282 with a
due date before creation were dropped, and 7,066 have a known outcome.

The split is by time. Final training: 5,616 tasks. Test: 1,414 tasks created
from 2018-05-24 onwards. Full numbers are in `results_apache.json`.

| Test period | AUC [95% CI] | Average precision | Brier (lower is better) |
| :-- | :--: | :--: | :--: |
| Base rate | 0.500 | 0.765 | 0.188 |
| Assignee past late rate | 0.537 [0.501, 0.573] | 0.804 | 0.235 |
| Logistic regression (exportable) | 0.665 [0.635, 0.695] | 0.862 | 0.195 |
| Gradient boosting | 0.706 [0.675, 0.735] | 0.882 | 0.175 |

- Logistic regression ranks tasks better than both baselines, but its
  probabilities are slightly worse than the base rate on the test period
  (Brier 0.195 vs 0.188), although they were better on the validation period
  (0.205 vs 0.256).
- The share of late tasks rose from 58% (validation) to 77% (test), so the
  data drifts over time.
- Gradient boosting scores higher on the test period but is not exported to
  the app.

## Limitations

- Fewer than 1% of issues have a due date; they may not represent the rest.
- Priority, assignee, due date and text lengths are final values, not the
  values at creation.
- Assignee history and workload count only tasks that have a due date.
- Unresolved issues past their due date count as late, including abandoned ones.
- Apache contributors are not the users of this app. The model is not
  validated for them.

## Reproduce

    python convert_apache_jira.py path/to/issues.bson.gz --out data/apache.json
    python pipeline.py --data data/apache.json --as-of 2021-07-29T19:05:44+00:00 --artifact data/model_apache.json --report results_apache.json

## Train on the app's own tasks

    cd ../backend && npm run export-tasks
    cd ../ml && python pipeline.py

The model is saved to `backend/src/ml/artifacts/`. Restart the backend afterwards.
