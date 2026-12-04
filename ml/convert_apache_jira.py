"""
Convert the Apache Jira Issue Tracking Dataset (zenodo.org/records/5665896,
CC BY 4.0) to the task format used by pipeline.py. No MongoDB needed.

    python convert_apache_jira.py path/to/issues.bson.gz --out data/apache.json

Only issues with a due date are kept. Names, titles and descriptions are not
written; assignees are hashed and text is reduced to its length.
"""

import argparse
import collections
import gzip
import hashlib
import json
import struct
from datetime import datetime, timedelta, timezone
from pathlib import Path

EPOCH = datetime(1970, 1, 1, tzinfo=timezone.utc)
PRIORITY = {"blocker": "HIGH", "critical": "HIGH", "urgent": "HIGH", "highest": "HIGH", "high": "HIGH",
            "major": "MEDIUM", "medium": "MEDIUM", "normal": "MEDIUM",
            "minor": "LOW", "trivial": "LOW", "low": "LOW", "lowest": "LOW"}
FIXED = {0x01: 8, 0x07: 12, 0x08: 1, 0x09: 8, 0x0A: 0, 0x10: 4, 0x11: 8, 0x12: 8, 0x13: 16, 0x06: 0}


def elements(doc):
    """(name, type, raw value bytes) for each element of one BSON document."""
    i, end = 4, len(doc) - 1
    while i < end:
        kind = doc[i]
        stop = doc.index(0, i + 1)
        name = doc[i + 1:stop].decode("utf-8", "replace")
        i = stop + 1
        if kind in FIXED:
            size = FIXED[kind]
        elif kind in (0x02, 0x0D):
            size = 4 + struct.unpack_from("<i", doc, i)[0]
        elif kind in (0x03, 0x04):
            size = struct.unpack_from("<i", doc, i)[0]
        elif kind == 0x05:
            size = 5 + struct.unpack_from("<i", doc, i)[0]
        else:
            raise ValueError(f"Unsupported BSON type {kind:#x}")
        yield name, kind, doc[i:i + size]
        i += size


def child(doc, *names):
    wanted = set(names)
    return {n: (k, v) for n, k, v in elements(doc) if n in wanted}


def text(item):
    return item[1][4:-1].decode("utf-8", "replace") if item and item[0] == 0x02 else None


def documents(path):
    with gzip.open(path, "rb") as stream:
        while header := stream.read(4):
            size = struct.unpack("<i", header)[0]
            body = stream.read(size - 4)
            if len(body) != size - 4:
                raise ValueError("The file is truncated")
            yield header + body


def timestamp(item):
    """A BSON datetime, or a Jira date string."""
    if item and item[0] == 0x09:
        # Not fromtimestamp: it fails on Windows for dates before 1970.
        try:
            d = EPOCH + timedelta(milliseconds=struct.unpack("<q", item[1])[0])
        except OverflowError:
            return None
        return d if 1990 <= d.year <= 2100 else None
    value = text(item)
    if not value:
        return None
    for pattern in ("%Y-%m-%dT%H:%M:%S.%f%z", "%Y-%m-%d"):
        try:
            d = datetime.strptime(value, pattern)
            return d if d.tzinfo else d.replace(tzinfo=timezone.utc)
        except ValueError:
            pass
    return None


def main():
    p = argparse.ArgumentParser()
    p.add_argument("source", type=Path)
    p.add_argument("--out", type=Path, default=Path("data/apache.json"))
    args = p.parse_args()
    count, tasks, latest = collections.Counter(), [], None
    for doc in documents(args.source):
        count["issues"] += 1
        # In this export the Jira fields are at the top level of each record.
        f = child(doc, "created", "duedate", "resolutiondate", "priority", "assignee",
                  "summary", "description")
        created = timestamp(f.get("created"))
        if not created:
            continue
        count["with_created"] += 1
        latest = max(latest or created, created)
        done = timestamp(f.get("resolutiondate"))
        due = timestamp(f.get("duedate"))
        count["resolved"] += done is not None
        if not due:
            continue
        count["with_due"] += 1
        count["with_due_and_resolved"] += done is not None
        if due.date() < created.date():
            count["dropped_due_before_creation"] += 1
            continue
        priority = who = None
        if f.get("assignee", (0,))[0] == 0x02:
            who = text(f["assignee"])
        if f.get("priority", (0,))[0] == 0x03:
            priority = text(child(f["priority"][1], "name").get("name"))
        if f.get("assignee", (0,))[0] == 0x03:
            a = child(f["assignee"][1], "key", "name")
            who = text(a.get("key")) or text(a.get("name"))
        tasks.append({
            "id": str(len(tasks)),
            "createdAt": created.isoformat(),
            "dueDate": due.isoformat(),
            "completedAt": done.isoformat() if done else None,
            "status": "DONE" if done else "TODO",
            "priority": PRIORITY.get((priority or "").lower(), "MEDIUM"),
            "titleLength": len(text(f.get("summary")) or ""),
            "descriptionLength": len(text(f.get("description")) or ""),
            "assignee": hashlib.sha256(who.encode()).hexdigest()[:12] if who else None,
        })
    args.out.parent.mkdir(parents=True, exist_ok=True)
    args.out.write_text(json.dumps(tasks), encoding="utf-8")
    print(json.dumps({**count, "written": len(tasks), "latest_creation": latest and latest.isoformat()}, indent=2))


if __name__ == "__main__":
    main()
