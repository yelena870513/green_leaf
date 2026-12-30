#!/usr/bin/env python3
"""Create a local pull-request record for the checkout automation branch."""

from __future__ import annotations

import json
import os
import shutil
import subprocess
import sys
from pathlib import Path

BRANCH_NAME = "feature/checkout-happy-path"
PR_NUMBER = 1
PR_URL = "local://greenleaf-checkout/pull/1"
COMMIT_MESSAGE = "Automate guest checkout happy path"


def resolve_lab_root() -> Path:
    return Path(os.environ.get("LAB_ROOT", Path(__file__).resolve().parents[1]))


def run_git(cwd: Path, *args: str) -> subprocess.CompletedProcess[str]:
    return subprocess.run(["git", "-C", str(cwd), *args], capture_output=True, text=True, check=False)


def main() -> int:
    lab_root = resolve_lab_root()
    source_spec = lab_root / "tests" / "checkout.spec.js"
    project_dir = lab_root / "automation_project"
    target_spec = project_dir / "tests" / "checkout.spec.js"
    workflow_dir = lab_root / ".workflow"
    pr_dir = workflow_dir / "pull_requests"

    if not source_spec.is_file():
        print("FAIL: Learner Playwright file missing at tests/checkout.spec.js")
        return 1
    if not project_dir.is_dir():
        print("FAIL: Run tools/setup_local_workflow.py before creating a PR record.")
        return 1

    target_spec.parent.mkdir(parents=True, exist_ok=True)
    shutil.copy2(source_spec, target_spec)

    status = run_git(project_dir, "status", "--porcelain", "tests/checkout.spec.js")
    if status.stdout.strip():
        run_git(project_dir, "add", "tests/checkout.spec.js")
        commit = run_git(project_dir, "commit", "-m", COMMIT_MESSAGE)
        if commit.returncode != 0:
            print(f"FAIL: Could not commit automation script: {commit.stderr.strip()}")
            return 1

    checkout = run_git(project_dir, "checkout", BRANCH_NAME)
    if checkout.returncode != 0:
        print(f"FAIL: Branch {BRANCH_NAME} not found. Re-run setup_local_workflow.py.")
        return 1

    push = run_git(project_dir, "push", "-u", "origin", BRANCH_NAME)
    if push.returncode != 0:
        print(f"FAIL: Push failed: {push.stderr.strip() or push.stdout.strip()}")
        return 1

    pr_dir.mkdir(parents=True, exist_ok=True)
    record = {
        "number": PR_NUMBER,
        "url": PR_URL,
        "title": "Automate guest checkout happy path",
        "head": BRANCH_NAME,
        "base": "main",
        "status": "open",
        "files": ["tests/checkout.spec.js"],
    }
    (pr_dir / f"{PR_NUMBER}.json").write_text(json.dumps(record, indent=2) + "\n", encoding="utf-8")

    print("PASS: Local pull request record created.")
    print(f"  URL: {PR_URL}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
