"""Tests with generated tasks. They check the code, not how good the model is.

    python -m unittest test_pipeline -v
"""

import random
import unittest
from datetime import datetime, timedelta, timezone

import pipeline as P

START = datetime(2025, 1, 1, tzinfo=timezone.utc)
NOW = START + timedelta(days=500)


def task(i, day, due, done=None, who="u1", status=None):
    iso = lambda d: None if d is None else (START + timedelta(days=d)).isoformat()
    return {"id": str(i), "createdAt": iso(day), "dueDate": iso(due), "completedAt": iso(done),
            "status": status or ("DONE" if done is not None else "TODO"), "priority": "MEDIUM",
            "titleLength": 10, "descriptionLength": 0, "assignee": who}


def generated(n=600, signal=True):
    rng, out = random.Random(1), []
    for i in range(n):
        who = f"u{rng.randrange(6)}"
        late = rng.random() < ((0.8 if who in ("u0", "u1") else 0.15) if signal else 0.4)
        out.append(task(i, i * 0.6, i * 0.6 + 10, i * 0.6 + (15 if late else 5), who))
    return out


class PipelineTests(unittest.TestCase):
    def test_outcomes(self):
        self.assertEqual(P.outcome(task(1, 0, 5, 4), NOW)[0], 0)
        self.assertEqual(P.outcome(task(1, 0, 5, 9), NOW)[0], 1)
        self.assertEqual(P.outcome(task(1, 0, 5), NOW)[0], 1)
        self.assertIsNone(P.outcome(task(1, 0, 900), NOW))
        self.assertIsNone(P.outcome(task(1, 0, 5, status="DONE"), NOW))

    def test_features_ignore_the_future(self):
        target = task("t", 10, 20)
        earlier = task("a", 0, 5, 30)          # open when t was created, already overdue
        later = task("b", 11, 12, 40)          # created after t
        alone = P.features(target, [target, earlier], NOW)
        self.assertEqual(alone, P.features(target, [target, earlier, later], NOW))
        self.assertEqual(P.features(dict(target, completedAt=task(0, 0, 0, 99)["completedAt"],
                                         status="DONE"), [earlier], NOW), alone)
        self.assertEqual(alone[P.FEATURES.index("assignee_open_load")], 1)
        self.assertEqual(alone[P.FEATURES.index("assignee_past_count")], 1)

    def test_refuses_small_data(self):
        with self.assertRaises(ValueError):
            P.run(generated(50), NOW)

    def test_learns_a_planted_pattern(self):
        report, artifact = P.run(generated(), NOW)
        self.assertTrue(report["exported"])
        self.assertGreater(artifact["metrics"]["auc"], 0.7)

    def test_training_labels_precede_the_test_period(self):
        report, _ = P.run(generated(), NOW)
        s = report["split"]
        self.assertLess(s["final_training"] + s["test"], report["labelled_tasks"])


if __name__ == "__main__":
    unittest.main()
