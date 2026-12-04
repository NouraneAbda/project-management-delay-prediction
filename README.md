# Project management platform with task-delay prediction

A web application for workspaces, projects and tasks, with role-based access,
a platform-wide dashboard for the super admin with project and budget charts,
and an experimental indicator of which tasks risk being late.

## Super admin (platform owner) dashboard

Only the platform owner can see it; the server refuses other users.

- All workspaces, projects and users, with deletion of projects and users
- Project progress: time elapsed compared with status
- Project status distribution
- Budget per project (TND)
- Client segmentation
- Experimental workload forecast for the next four weeks, comparing five methods
  (not shown below; not validated on real usage)

![Super admin charts: progress, status, budgets and client segments](docs/screenshots/owner-charts.png)

![Super admin list of all projects](docs/screenshots/owner-projects.png)

The data in these two images is fictitious. The forecast section is cropped out
of the charts image.

To create the owner account, set `ALLOW_ADMIN_SIGNUP=true` in `backend/.env`,
send `POST /api/auth/register` with `"isAdminApp": true`, then set it back to
`false`.

## Screenshots

Fictitious data on a local test database.

![Workspace dashboard](docs/screenshots/dashboard.png)

![Task list with the delay ranking column](docs/screenshots/tasks-delay-risk.png)

Tasks past their due date are marked overdue. The other open tasks are ranked by
delay risk (1 = most likely to be late). No percentage is shown: the model was
trained on Apache data and is not calibrated for this app.

## How the delay model is built

    task history -> features -> time-based split -> compare with baselines
                 -> export logistic regression (JSON) -> scored in the backend

Training is in Python (`ml/pipeline.py`). The backend recomputes the same
features in TypeScript (`backend/src/ml/`).

## Features

- Workspaces, members, roles and permissions
- One project per workspace, with tasks, file and contract uploads
- Priority suggestion from a task's text (Naive Bayes)
- Ranking of upcoming tasks by delay risk, with the three main factors
  (logistic regression); overdue tasks are flagged directly
- Weekly activity forecast for the platform owner, choosing among five methods
  by rolling backtest

**Stack:** React, TypeScript, Vite, Express, MongoDB; Python and scikit-learn for
model training.

## Delay model: results and limits

Evaluated on public Apache Jira data, split by time, on 1,414 later tasks.

| Method | AUC [95% CI] | Brier (lower is better) |
| :-- | :--: | :--: |
| Base rate | 0.500 | 0.188 |
| Assignee past late rate | 0.537 [0.501, 0.573] | 0.235 |
| Logistic regression (used in the app) | 0.665 [0.635, 0.695] | 0.195 |
| Gradient boosting | 0.706 [0.675, 0.735] | 0.175 |

AUC measures how well tasks are ranked (0.5 is random). Gradient boosting scores
higher but is not exported to the app. Details: [ml/README.md](ml/README.md).

The probabilities are not reliable. An exploratory recalibration on recent tasks
lowered the Brier error from 0.213 to 0.191 for a model fitted on the older
part of the data (`ml/calibrate.py`, `ml/results_calibration.json`). That is
still no better than the 0.188 of the original base rate, so it is not used in
the app. The model has not been validated on this app's own users.

The forecast and priority suggestion have not been validated on real usage.

## Run locally

MongoDB must run as a replica set, because the app uses transactions.

    cd backend
    cp .env.example .env        # then fill in your values
    npm install
    npm run seed                # creates the roles
    npm run dev

    cd client
    cp .env.example .env
    npm install
    npm run dev

If the database was used with an earlier version, remove an obsolete index once
(in `mongosh`): `db.projects.dropIndex("taskCode_1")`. It allowed only one
project in the whole database.

## Password reset email

Set `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS` and `MAIL_FROM` in
`backend/.env`, and `FRONTEND_ORIGIN` to the address of the interface. Without
`SMTP_HOST` and `MAIL_FROM`, reset stays unavailable. It has been tested with a
local fake mail server, not with a real email provider.

## Tests

    cd ml && python -m unittest test_pipeline      # training pipeline
    cd backend && npm run test:security            # needs a local server on a test database
    cd backend && npm run test:reset        # also needs the settings at the top of the test file

## Security status

Password reset sends an emailed link that works once and expires after 30 minutes;
changing the password ends earlier sessions. Requests are limited to one email per
account per minute, with no limit per network address. Public sign-up cannot
create platform owners. The project has not had a full security
review and is not ready for production.

## Data credit

[Apache Jira Issue Tracking Dataset](https://zenodo.org/records/5665896),
version 1.0, CC BY 4.0.
