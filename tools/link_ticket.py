#!/usr/bin/env python3
"""Link the local PR URL to the Guest Checkout Jira-style story record."""

from __future__ import annotations

import json
import os
import sys
from pathlib import Path

PR_URL = "local://greenleaf-checkout/pull/1"
STORY_KEY = "GL-101"
STORY_TITLE = "Guest Checkout Without Account"


def resolve_lab_root() -> Path:
    return Path(os.environ.get("LAB_ROOT", Path(__file__).resolve().parents[1]))


def load_findings(lab_root: Path) -> dict:
    handoff = lab_root / "supporting-files" / "phase1-handoff" / "phase1_findings.json"
    if handoff.is_file():
        return json.loads(handoff.read_text(encoding="utf-8"))
    return {"guest_checkout_story_key": STORY_KEY, "guest_checkout_story_title": STORY_TITLE}


def main() -> int:
    lab_root = resolve_lab_root()
    pr_record = lab_root / ".workflow" / "pull_requests" / "1.json"
    if not pr_record.is_file():
        print("FAIL: Create the PR record first with tools/create_pr_record.py")
        return 1

    pr_data = json.loads(pr_record.read_text(encoding="utf-8"))
    if pr_data.get("url") != PR_URL:
        print(f"FAIL: Expected PR URL {PR_URL}")
        return 1

    findings = load_findings(lab_root)
    story_key = findings.get("guest_checkout_story_key", STORY_KEY)
    story_title = findings.get("guest_checkout_story_title", STORY_TITLE)

    jira_dir = lab_root / ".workflow" / "jira"
    jira_dir.mkdir(parents=True, exist_ok=True)
    ticket = {
        "key": story_key,
        "type": "Story",
        "summary": story_title,
        "status": "In Review",
        "linked_pull_request": PR_URL,
    }
    (jira_dir / f"{story_key}.json").write_text(json.dumps(ticket, indent=2) + "\n", encoding="utf-8")

    print("PASS: Guest Checkout story moved to In Review with linked PR.")
    print(f"  Story: {story_key} — {story_title}")
    print(f"  PR:    {PR_URL}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
