#!/usr/bin/env python3
"""Deterministic local report-generation sandbox for the Test Summary Report."""

from __future__ import annotations

import json
import os
import re
import sys
from pathlib import Path

REQUIRED_SECTIONS = [
    "Role",
    "Audience",
    "Scope",
    "Defect 1",
    "Defect 2",
    "Automation and backend validation status",
    "Release recommendation",
]
EXPECTED_EMAIL = "capstone.guest@example.test"


def resolve_lab_root() -> Path:
    return Path(os.environ.get("LAB_ROOT", Path(__file__).resolve().parents[1]))


def load_findings(lab_root: Path) -> dict:
    candidates = [
        lab_root / "supporting-files" / "phase1-handoff" / "phase1_findings.json",
        lab_root / "phase1_findings.json",
    ]
    for path in candidates:
        if path.is_file():
            return json.loads(path.read_text(encoding="utf-8"))
    raise FileNotFoundError("phase1_findings.json not found")


def parse_prompt(prompt_path: Path) -> dict[str, str]:
    if not prompt_path.is_file():
        raise FileNotFoundError("report_prompt.txt not found")
    text = prompt_path.read_text(encoding="utf-8")
    sections: dict[str, str] = {}
    current = None
    buffer: list[str] = []
    for line in text.splitlines():
        if line.startswith("## "):
            if current:
                sections[current] = "\n".join(buffer).strip()
            current = line[3:].strip()
            buffer = []
            continue
        if current is not None:
            buffer.append(line)
    if current:
        sections[current] = "\n".join(buffer).strip()
    return sections


def section_body(sections: dict[str, str], label: str) -> str:
    if label in sections:
        return sections[label]
    for key, value in sections.items():
        if key == label or key.startswith(f"{label} ") or key.startswith(f"{label}—") or key.startswith(f"{label} —"):
            return value
    return ""


def prompt_complete(sections: dict[str, str]) -> tuple[bool, list[str]]:
    missing = []
    for label in REQUIRED_SECTIONS:
        body = section_body(sections, label)
        if not body or "TODO" in body:
            missing.append(label)
    return len(missing) == 0, missing


def automation_status(lab_root: Path) -> tuple[str, str]:
    sql_evidence = lab_root / "evidence" / "sql_result.txt"
    spec_path = lab_root / "tests" / "checkout.spec.js"
    playwright_note = "Playwright happy-path script present"
    if spec_path.is_file():
        spec = spec_path.read_text(encoding="utf-8")
        if "TODO" in spec or "toHaveURL(/\\//)" in spec.replace(" ", ""):
            playwright_note = "Playwright script still contains starter TODOs"
        elif EXPECTED_EMAIL not in spec:
            playwright_note = f"Playwright script must use {EXPECTED_EMAIL}"
        else:
            playwright_note = "Playwright guest checkout happy-path script completed"
    sql_note = "SQL validation evidence missing"
    if sql_evidence.is_file():
        body = sql_evidence.read_text(encoding="utf-8")
        if EXPECTED_EMAIL in body:
            sql_note = f"SQL validation confirmed an order row for {EXPECTED_EMAIL}"
        else:
            sql_note = "SQL evidence file exists but does not reference the expected guest email"
    return playwright_note, sql_note


def defect_lines(findings: dict) -> list[str]:
    lines = []
    for defect in findings.get("defects", []):
        key = defect.get("key", "DEF")
        summary = defect.get("summary", "Unnamed defect")
        severity = defect.get("severity", "Unknown")
        lines.append(f"- **{key} ({severity})**: {summary}")
        if defect.get("endpoint"):
            lines.append(
                f"  - Endpoint: `{defect['endpoint']}`"
                + (
                    f" returned HTTP {defect['response_status']}"
                    if defect.get("response_status")
                    else ""
                )
            )
    return lines


def build_report(lab_root: Path) -> str:
    findings = load_findings(lab_root)
    sections = parse_prompt(lab_root / "report_prompt.txt")
    complete, missing = prompt_complete(sections)
    if not complete:
        raise ValueError("Incomplete prompt sections: " + ", ".join(missing))

    playwright_note, sql_note = automation_status(lab_root)
    open_critical = findings.get("open_critical_defect_count")
    if open_critical is None:
        open_critical = sum(
            1 for d in findings.get("defects", []) if str(d.get("severity", "")).lower() == "critical"
        )

    lines = [
        "# Test Summary Report — GreenLeaf Checkout Overhaul",
        "",
        "## Executive Summary",
        section_body(sections, "Scope"),
        f"{open_critical} critical defect(s) remain open. "
        f"{playwright_note}. {sql_note}. "
        "Release recommendation: **No-Go** until critical defects are fixed and verified.",
        "",
        "## Audience",
        section_body(sections, "Audience"),
        "",
        "## Scope Tested",
        section_body(sections, "Scope"),
        "",
        "## Critical Defects",
        section_body(sections, "Defect 1"),
        "",
        section_body(sections, "Defect 2"),
        "",
        "## Derived Defect Register",
        *defect_lines(findings),
        "",
        "## Automation and Backend Validation",
        section_body(sections, "Automation and backend validation status"),
        "",
        f"- {playwright_note}",
        f"- {sql_note}",
        "",
        "## Release Recommendation",
        section_body(sections, "Release recommendation"),
        "",
        "Recommendation: **No-Go** for production until GL-B01 (mobile overlap) and GL-B02 (EXPIRED20 HTTP 500) are resolved.",
        "",
        "## Author Role",
        section_body(sections, "Role"),
    ]
    return "\n".join(lines) + "\n"


def main() -> int:
    lab_root = resolve_lab_root()
    output = lab_root / "evidence" / "Test_Summary_Report.md"
    try:
        report = build_report(lab_root)
    except (FileNotFoundError, ValueError) as exc:
        print(f"FAIL: {exc}")
        return 1

    output.parent.mkdir(parents=True, exist_ok=True)
    output.write_text(report, encoding="utf-8")
    print(f"PASS: Wrote {output}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
