#!/usr/bin/env python3
"""Initialize the nested local Git workflow for Capstone Module 2."""

from __future__ import annotations

import json
import os
import shutil
import subprocess
import sys
from pathlib import Path

BRANCH_NAME = "feature/checkout-happy-path"
BARE_REMOTE_NAME = "origin"
LOCAL_IDENTITY = {
    "user.name": "GreenLeaf QA Learner",
    "user.email": "learner@greenleaf.local",
}


def resolve_lab_root() -> Path:
    return Path(os.environ.get("LAB_ROOT", Path(__file__).resolve().parents[1]))


def run_git(cwd: Path, *args: str, check: bool = True) -> subprocess.CompletedProcess[str]:
    command = ["git", "-C", str(cwd), *args]
    completed = subprocess.run(command, capture_output=True, text=True, check=False)
    if check and completed.returncode != 0:
        message = completed.stderr.strip() or completed.stdout.strip() or "git command failed"
        raise RuntimeError(message)
    return completed


def configure_local_identity(repo: Path) -> None:
    for key, value in LOCAL_IDENTITY.items():
        run_git(repo, "config", key, value)


def main() -> int:
    lab_root = resolve_lab_root()
    source_spec = lab_root / "tests" / "checkout.spec.js"
    project_dir = lab_root / "automation_project"
    bare_dir = lab_root / ".workflow" / "bare-origin"
    bare_repo = bare_dir / "greenleaf-checkout.git"
    workflow_dir = lab_root / ".workflow"

    if not source_spec.is_file():
        print("FAIL: Expected learner Playwright file at tests/checkout.spec.js")
        return 1

    workflow_dir.mkdir(parents=True, exist_ok=True)
    bare_dir.mkdir(parents=True, exist_ok=True)

    if project_dir.exists():
        shutil.rmtree(project_dir)
    project_dir.mkdir(parents=True)
    (project_dir / "tests").mkdir(parents=True)

    target_spec = project_dir / "tests" / "checkout.spec.js"
    shutil.copy2(source_spec, target_spec)

    if bare_repo.exists():
        shutil.rmtree(bare_repo)

    subprocess.run(["git", "init", "-b", "main"], cwd=project_dir, check=True, capture_output=True, text=True)
    configure_local_identity(project_dir)

    subprocess.run(
        ["git", "init", "--bare", str(bare_repo)],
        check=True,
        capture_output=True,
        text=True,
    )
    run_git(project_dir, "remote", "add", BARE_REMOTE_NAME, str(bare_repo))
    run_git(project_dir, "add", "tests/checkout.spec.js")
    run_git(project_dir, "commit", "-m", "Add guest checkout Playwright starter")
    run_git(project_dir, "checkout", "-b", BRANCH_NAME)
    run_git(project_dir, "push", "-u", BARE_REMOTE_NAME, BRANCH_NAME)

    metadata = {
        "branch": BRANCH_NAME,
        "source_spec": str(source_spec),
        "committed_spec": str(target_spec),
        "remote": str(bare_repo),
    }
    (workflow_dir / "setup.json").write_text(json.dumps(metadata, indent=2) + "\n", encoding="utf-8")

    print("PASS: Local automation_project repository initialized.")
    print(f"  Learner spec source: {source_spec}")
    print(f"  Nested repo path:    {project_dir}")
    print(f"  Active branch:       {BRANCH_NAME}")
    print("Next: update tests/checkout.spec.js, re-run setup or commit from automation_project.")
    return 0


if __name__ == "__main__":
    try:
        sys.exit(main())
    except RuntimeError as exc:
        print(f"FAIL: {exc}")
        sys.exit(1)
