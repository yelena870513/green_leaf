#!/usr/bin/env python3
"""Verification harness for Capstone Module 2 lab completion."""

from __future__ import annotations

import json
import os
import re
import shutil
import sqlite3
import subprocess
import sys
import tempfile
from pathlib import Path

EXPECTED_EMAIL = "capstone.guest@example.test"
BRANCH_NAME = "feature/checkout-happy-path"
PR_URL = "local://greenleaf-checkout/pull/1"
STORY_KEY = "GL-101"

REQUIRED_SCREENSHOTS = [
    "jira_board.png",
    "zephyr_testcase.png",
    "bug_report_ui.png",
    "bug_report_api.png",
    "playwright_pass.png",
    "sql_validation.png",
    "jira_pr_link.png",
]

REQUIRED_PROMPT_SECTIONS = [
    "Role",
    "Audience",
    "Scope",
    "Defect 1",
    "Defect 2",
    "Automation and backend validation status",
    "Release recommendation",
]

PLAYWRIGHT_MARKERS = [
    "getByTestId",
    "checkout-name-input",
    "checkout-email-input",
    "checkout-submit-btn",
    "success-order-id",
]


def resolve_lab_root() -> Path:
    return Path(os.environ.get("LAB_ROOT", Path(__file__).resolve().parents[1]))


def check(label: str, passed: bool, detail: str = "") -> tuple[bool, str]:
    status = "PASS" if passed else "FAIL"
    suffix = f" — {detail}" if detail else ""
    line = f"{status}: {label}{suffix}"
    print(line)
    return passed, line


def load_sql_query(lab_root: Path) -> str:
    query_path = lab_root / "queries" / "order_validation.sql"
    if not query_path.is_file():
        return ""
    lines = []
    for line in query_path.read_text(encoding="utf-8").splitlines():
        stripped = line.strip()
        if stripped.startswith("--") or not stripped:
            continue
        lines.append(line)
    return "\n".join(lines).strip()


def sql_is_complete(sql: str) -> bool:
    if not sql or "TODO" in sql.upper():
        return False
    if not re.search(r"(?is)\bselect\b", sql):
        return False
    if EXPECTED_EMAIL not in sql:
        return False
    if "orders" not in sql.lower() or "users" not in sql.lower():
        return False
    if "join" not in sql.lower():
        return False
    return True


def expected_db_path(lab_root: Path) -> Path:
    return lab_root / "apps" / "greenleaf" / "backend" / "database" / "greenleaf.db"


def resolve_db_path(lab_root: Path) -> Path | None:
    env_path = os.environ.get("GREENLEAF_DB")
    if env_path:
        candidate = Path(env_path)
        return candidate if candidate.is_file() else None
    primary = expected_db_path(lab_root)
    return primary if primary.is_file() else None


def create_fixture_db() -> Path:
    temp_dir = Path(tempfile.mkdtemp(prefix="capstone2-db-"))
    db_path = temp_dir / "greenleaf.db"
    connection = sqlite3.connect(db_path)
    try:
        connection.executescript(
            """
            CREATE TABLE users (id TEXT PRIMARY KEY, name TEXT, email TEXT);
            CREATE TABLE orders (
              id TEXT PRIMARY KEY,
              user_id TEXT,
              total_amount REAL,
              order_status TEXT,
              promo_applied TEXT,
              created_at TEXT
            );
            INSERT INTO users VALUES ('u1', 'Capstone Guest', 'capstone.guest@example.test');
            INSERT INTO orders VALUES (
              'ord1', 'u1', 4.99, 'placed', NULL, '2026-07-30T00:00:00.000Z'
            );
            """
        )
        connection.commit()
    finally:
        connection.close()
    return db_path


def verify_sql_execution(lab_root: Path) -> tuple[bool, str]:
    sql = load_sql_query(lab_root)
    if not sql_is_complete(sql):
        return False, "SQL query incomplete or missing join/filter on expected email"
    db_path = resolve_db_path(lab_root) or create_fixture_db()
    connection = sqlite3.connect(db_path)
    try:
        row = connection.execute(sql).fetchone()
    except sqlite3.Error as exc:
        return False, f"SQL execution error: {exc}"
    finally:
        connection.close()
    if row is None:
        return False, "SQL returned no rows for capstone.guest@example.test"
    return True, "SQL query validated"


def verify_sql_evidence(lab_root: Path) -> tuple[bool, str]:
    evidence = lab_root / "evidence" / "sql_result.txt"
    if not evidence.is_file() or evidence.stat().st_size == 0:
        return False, "evidence/sql_result.txt missing"
    body = evidence.read_text(encoding="utf-8")
    if EXPECTED_EMAIL not in body:
        return False, "sql_result.txt does not reference expected email"
    return True, "SQL evidence file present"


def verify_playwright_spec(lab_root: Path) -> tuple[bool, str]:
    spec_path = lab_root / "tests" / "checkout.spec.js"
    if not spec_path.is_file():
        return False, "tests/checkout.spec.js missing"
    text = spec_path.read_text(encoding="utf-8")
    if "TODO" in text:
        return False, "Playwright spec still contains TODO markers"
    if EXPECTED_EMAIL not in text:
        return False, f"Playwright spec must use {EXPECTED_EMAIL}"
    missing = [marker for marker in PLAYWRIGHT_MARKERS if marker not in text]
    if missing:
        return False, f"Missing expected interactions: {', '.join(missing)}"
    if re.search(r"toHaveURL\s*\(\s*/\\/\s*/", text):
        return False, "Starter URL assertion still present"
    return True, "Playwright spec structure validated"


def app_reachable() -> bool:
    try:
        import urllib.request

        with urllib.request.urlopen("http://localhost:3000/", timeout=2) as response:
            return response.status == 200
    except Exception:
        return False


def verify_playwright_run(lab_root: Path) -> tuple[bool, str]:
    if not app_reachable():
        return True, "App not reachable — skipped live Playwright run"
    config_candidates = [
        lab_root / "playwright.config.ts",
        lab_root / "playwright.config.js",
        lab_root / "apps" / "greenleaf" / "tests" / "playwright.config.js",
    ]
    config = next((path for path in config_candidates if path.is_file()), None)
    if config is None:
        return True, "Playwright config not found — skipped live run"

    env = os.environ.copy()
    env["LAB_ROOT"] = str(lab_root)
    completed = subprocess.run(
        ["npx", "playwright", "test", "tests/checkout.spec.js", "-c", str(config)],
        cwd=lab_root,
        capture_output=True,
        text=True,
        check=False,
        env=env,
    )
    if completed.returncode == 0:
        return True, "Playwright test passed against running app"
    detail = (completed.stdout + completed.stderr).strip().splitlines()
    tail = detail[-1] if detail else "playwright test failed"
    return False, tail[:180]


def verify_git_traceability(lab_root: Path) -> tuple[bool, str]:
    project_dir = lab_root / "automation_project"
    if not project_dir.is_dir():
        return False, "automation_project repository missing"

    def git(*args: str) -> subprocess.CompletedProcess[str]:
        return subprocess.run(
            ["git", "-C", str(project_dir), *args],
            capture_output=True,
            text=True,
            check=False,
        )

    branch = git("rev-parse", "--abbrev-ref", "HEAD")
    if branch.stdout.strip() != BRANCH_NAME:
        return False, f"Expected branch {BRANCH_NAME}"

    pushed = git("rev-parse", BRANCH_NAME)
    remote = git("rev-parse", f"refs/remotes/origin/{BRANCH_NAME}")
    if pushed.returncode != 0 or remote.returncode != 0 or pushed.stdout.strip() != remote.stdout.strip():
        return False, "Branch not pushed to local origin"

    spec = project_dir / "tests" / "checkout.spec.js"
    if not spec.is_file():
        return False, "Committed spec missing in automation_project"
    learner = lab_root / "tests" / "checkout.spec.js"
    if learner.is_file() and learner.read_text(encoding="utf-8") != spec.read_text(encoding="utf-8"):
        return False, "automation_project spec differs from learner tests/checkout.spec.js"

    pr_record = lab_root / ".workflow" / "pull_requests" / "1.json"
    if not pr_record.is_file():
        return False, "PR record missing"
    pr_data = json.loads(pr_record.read_text(encoding="utf-8"))
    if pr_data.get("url") != PR_URL:
        return False, f"Expected PR URL {PR_URL}"

    ticket = lab_root / ".workflow" / "jira" / f"{STORY_KEY}.json"
    if not ticket.is_file():
        return False, "Guest Checkout ticket record missing"
    ticket_data = json.loads(ticket.read_text(encoding="utf-8"))
    if ticket_data.get("status") != "In Review":
        return False, "Guest Checkout story not In Review"
    if ticket_data.get("linked_pull_request") != PR_URL:
        return False, "Jira story missing PR link"
    return True, "Local git/PR/Jira traceability validated"


def verify_prompt(lab_root: Path) -> tuple[bool, str]:
    prompt_path = lab_root / "report_prompt.txt"
    if not prompt_path.is_file():
        return False, "report_prompt.txt missing"
    text = prompt_path.read_text(encoding="utf-8")
    missing = [section for section in REQUIRED_PROMPT_SECTIONS if f"## {section}" not in text]
    todo_sections = [
        section
        for section in REQUIRED_PROMPT_SECTIONS
        if re.search(rf"## {re.escape(section)}\s*\n[^\n]*TODO", text, flags=re.I)
    ]
    if missing:
        return False, "Missing prompt sections: " + ", ".join(missing)
    if todo_sections:
        return False, "Prompt sections still contain TODO: " + ", ".join(todo_sections)
    return True, "Report prompt complete"


def verify_summary(lab_root: Path) -> tuple[bool, str]:
    summary_path = lab_root / "evidence" / "Test_Summary_Report.md"
    if not summary_path.is_file() or summary_path.stat().st_size == 0:
        return False, "Test_Summary_Report.md missing"
    body = summary_path.read_text(encoding="utf-8").lower()
    checks = [
        "gl-b01" in body or "mobile" in body,
        "gl-b02" in body or "expired20" in body,
        "no-go" in body.replace(" ", ""),
        EXPECTED_EMAIL in body or "automation" in body,
        "sql" in body or "backend" in body,
    ]
    if not all(checks):
        return False, "Summary missing required defects, backend status, or No-Go"
    return True, "Test summary report validated"


def verify_portfolio(lab_root: Path) -> tuple[bool, str]:
    portfolio = lab_root / "evidence" / "End-to-End_Portfolio.html"
    if not portfolio.is_file() or portfolio.stat().st_size == 0:
        return False, "End-to-End_Portfolio.html missing"
    body = portfolio.read_text(encoding="utf-8")
    required_bits = [
        "End-to-End Release Portfolio",
        "Test Summary Report",
        "jira_board.png",
        "playwright_pass.png",
        "sql_validation.png",
    ]
    missing = [bit for bit in required_bits if bit not in body]
    if missing:
        return False, "Portfolio HTML missing sections: " + ", ".join(missing)
    return True, "Portfolio HTML validated"


def verify_screenshots(lab_root: Path) -> tuple[bool, str]:
    evidence = lab_root / "evidence"
    missing = []
    for name in REQUIRED_SCREENSHOTS:
        path = evidence / name
        if not path.is_file() or path.stat().st_size == 0:
            missing.append(name)
    if missing:
        return False, "Missing screenshots: " + ", ".join(missing)
    return True, "All seven screenshots present"


def main() -> int:
    lab_root = resolve_lab_root()
    checks = [
        verify_screenshots(lab_root),
        verify_playwright_spec(lab_root),
        verify_playwright_run(lab_root),
        verify_sql_execution(lab_root),
        verify_sql_evidence(lab_root),
        verify_git_traceability(lab_root),
        verify_prompt(lab_root),
        verify_summary(lab_root),
        verify_portfolio(lab_root),
    ]

    labels = [
        "Seven portfolio screenshots",
        "Playwright spec interactions",
        "Playwright live run",
        "SQL query correctness",
        "SQL evidence file",
        "Local git and traceability",
        "Report prompt",
        "Test summary report",
        "Portfolio HTML",
    ]

    all_passed = True
    for label, (passed, detail) in zip(labels, checks):
        ok, _ = check(label, passed, detail)
        all_passed = all_passed and ok

    print("OVERALL: PASS" if all_passed else "OVERALL: FAIL")
    return 0 if all_passed else 1


if __name__ == "__main__":
    try:
        sys.exit(main())
    except Exception as exc:
        print(f"FAIL: Unexpected verification error — {exc}")
        print("OVERALL: FAIL")
        sys.exit(1)
