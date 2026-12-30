#!/usr/bin/env python3
"""Render Phase 1 fallback HTML evidence pages for screenshot capture."""

from __future__ import annotations

import html
import json
import os
import shutil
import sys
from pathlib import Path

SCREENSHOTS = [
    "jira_board.png",
    "zephyr_testcase.png",
    "zephyr_testcase_edge.png",
    "bug_report_ui.png",
    "bug_report_api.png",
]


def resolve_lab_root() -> Path:
    return Path(os.environ.get("LAB_ROOT", Path(__file__).resolve().parents[1]))


def load_findings(lab_root: Path) -> dict:
    candidates = [
        lab_root / "supporting-files" / "phase1-handoff" / "phase1_findings.json",
        lab_root.parent / "supporting-files" / "phase1-handoff" / "phase1_findings.json",
    ]
    for path in candidates:
        if path.is_file():
            return json.loads(path.read_text(encoding="utf-8"))
    raise FileNotFoundError("phase1_findings.json not found under supporting-files/phase1-handoff/")


def page_shell(title: str, body: str) -> str:
    return f"""<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>{html.escape(title)}</title>
  <style>
    body {{ font-family: Segoe UI, Arial, sans-serif; margin: 24px; color: #1f2937; background: #f8fafc; }}
    .card {{ background: #fff; border: 1px solid #dbeafe; border-radius: 8px; padding: 20px; max-width: 960px; }}
    h1 {{ color: #14532d; margin-top: 0; }}
    table {{ width: 100%; border-collapse: collapse; margin-top: 12px; }}
    th, td {{ border: 1px solid #e5e7eb; padding: 8px; text-align: left; vertical-align: top; }}
    th {{ background: #ecfdf5; }}
    .badge {{ display: inline-block; padding: 2px 8px; border-radius: 999px; font-size: 12px; }}
    .critical {{ background: #fee2e2; color: #991b1b; }}
    .story {{ background: #dbeafe; color: #1e3a8a; }}
    pre {{ background: #111827; color: #f9fafb; padding: 12px; border-radius: 6px; overflow-x: auto; }}
    .note {{ color: #475569; font-size: 14px; }}
  </style>
</head>
<body>
  <div class="card">
    {body}
  </div>
</body>
</html>
"""


def render_jira_board(findings: dict) -> str:
    rows = []
    epic = findings["epic"]
    rows.append(
        f"<tr><td>Epic</td><td>{html.escape(epic['key'])}</td>"
        f"<td>{html.escape(epic['summary'])}</td><td>{html.escape(epic['priority'])}</td></tr>"
    )
    for story in findings["stories"]:
        rows.append(
            f"<tr><td>Story</td><td>{html.escape(story['key'])}</td>"
            f"<td>{html.escape(story['summary'])}</td><td>{html.escape(story['priority'])}</td></tr>"
        )
    body = (
        "<h1>GreenLeaf Jira Board — Checkout Overhaul</h1>"
        "<p class='note'>Local Phase 1 handoff page for portfolio screenshot capture.</p>"
        "<table><thead><tr><th>Type</th><th>Key</th><th>Summary</th><th>Priority</th></tr></thead>"
        f"<tbody>{''.join(rows)}</tbody></table>"
    )
    return page_shell("Jira Board", body)


def render_zephyr(findings: dict) -> str:
    case = findings["test_cases"][0]
    steps = "".join(f"<li>{html.escape(step)}</li>" for step in case["steps"])
    body = (
        f"<h1>Zephyr Test Case {html.escape(case['key'])}</h1>"
        f"<p><span class='badge story'>{html.escape(case['story_key'])}</span></p>"
        f"<h2>{html.escape(case['title'])}</h2>"
        f"<p><strong>Priority:</strong> {html.escape(case['priority'])}</p>"
        f"<h3>Steps</h3><ol>{steps}</ol>"
        f"<p><strong>Expected:</strong> {html.escape(case['expected'])}</p>"
    )
    return page_shell("Zephyr Test Case", body)

def render_zephyr_edge(findings: dict) -> str:
    case = findings["test_cases"][1]
    steps = "".join(f"<li>{html.escape(step)}</li>" for step in case["steps"])
    body = (
        f"<h1>Zephyr Test Case {html.escape(case['key'])}</h1>"
        f"<p><span class='badge story'>{html.escape(case['story_key'])}</span></p>"
        f"<h2>{html.escape(case['title'])}</h2>"
        f"<p><strong>Priority:</strong> {html.escape(case['priority'])}</p>"
        f"<h3>Steps</h3><ol>{steps}</ol>"
        f"<p><strong>Expected:</strong> {html.escape(case['expected'])}</p>"
    )
    return page_shell("Zephyr Test Case", body)


def render_bug_ui(findings: dict) -> str:
    bug = findings["defects"][0]
    steps = "".join(f"<li>{html.escape(step)}</li>" for step in bug["steps"])
    linked = bug.get("linked_story_key", "")
    link_line = (
        f"<p><strong>Linked story:</strong> {html.escape(linked)}</p>" if linked else ""
    )
    body = (
        f"<h1>{html.escape(bug['key'])} — {html.escape(bug['summary'])}</h1>"
        f"<p><span class='badge critical'>{html.escape(bug['severity'])}</span></p>"
        f"{link_line}"
        f"<p><strong>Environment:</strong> {html.escape(bug['environment'])}</p>"
        f"<h3>Steps to Reproduce</h3><ol>{steps}</ol>"
        f"<p><strong>Expected:</strong> {html.escape(bug['expected'])}</p>"
        f"<p><strong>Actual:</strong> {html.escape(bug['actual'])}</p>"
        "<h3>Evidence</h3><p>Mobile viewport screenshot attached (Apply Promo overlaps Submit Order).</p>"
    )
    return page_shell("Bug Report UI", body)


def render_bug_api(findings: dict) -> str:
    bug = findings["defects"][1]
    request_json = json.dumps(bug["request_body"], indent=2)
    linked = bug.get("linked_story_key", "")
    link_line = (
        f"<p><strong>Linked story:</strong> {html.escape(linked)}</p>" if linked else ""
    )
    body = (
        f"<h1>{html.escape(bug['key'])} — {html.escape(bug['summary'])}</h1>"
        f"<p><span class='badge critical'>{html.escape(bug['severity'])}</span></p>"
        f"{link_line}"
        f"<p><strong>Endpoint:</strong> <code>{html.escape(bug['endpoint'])}</code></p>"
        f"<h3>Request</h3><pre>{html.escape(request_json)}</pre>"
        f"<p><strong>Response status:</strong> HTTP {bug['response_status']}</p>"
        f"<p><strong>Expected:</strong> {html.escape(bug['expected'])}</p>"
        f"<p><strong>Actual:</strong> {html.escape(bug['actual'])}</p>"
    )
    return page_shell("Bug Report API", body)


def render_jira_pr_link(findings: dict) -> str:
    story_key = findings.get("guest_checkout_story_key", "GL-101")
    story_title = findings.get("guest_checkout_story_title", "Guest Checkout Without Account")
    body = (
        f"<h1>{html.escape(story_key)} — {html.escape(story_title)}</h1>"
        "<p><strong>Status:</strong> In Review</p>"
        "<p><strong>Linked pull request:</strong> "
        "<code>local://greenleaf-checkout/pull/1</code></p>"
        "<p class='note'>Local traceability substitute for a GitHub URL inside Jira.</p>"
    )
    return page_shell("Jira PR Link", body)


def main() -> int:
    lab_root = resolve_lab_root()
    findings = load_findings(lab_root)
    source_dir = lab_root / "supporting-files" / "phase1-handoff" / "html"
    target_dir = lab_root / "evidence" / "phase1-handoff"
    target_dir.mkdir(parents=True, exist_ok=True)

    pages = {
        "jira_board.html": render_jira_board(findings),
        "zephyr_testcase.html": render_zephyr(findings),
        "zephyr_testcase_edge.html": render_zephyr_edge(findings),
        "bug_report_ui.html": render_bug_ui(findings),
        "bug_report_api.html": render_bug_api(findings),
        "jira_pr_link.html": render_jira_pr_link(findings),
    }

    for name, content in pages.items():
        (target_dir / name).write_text(content, encoding="utf-8")
        (source_dir / name).write_text(content, encoding="utf-8")

    copied = 0
    for png_name in SCREENSHOTS:
        evidence_png = lab_root / "evidence" / png_name
        if evidence_png.exists() and evidence_png.stat().st_size > 0:
            continue
        placeholder = source_dir / png_name
        if placeholder.is_file() and placeholder.stat().st_size > 0:
            shutil.copy2(placeholder, evidence_png)
            copied += 1

    print("PASS: Phase 1 handoff pages rendered.")
    print(f"  HTML workspace: {target_dir}")
    print("  Open each page in Chrome and save screenshots to evidence/ if Module 1 PNGs are missing.")
    if copied:
        print(f"  Copied {copied} placeholder PNG(s) into evidence/.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
