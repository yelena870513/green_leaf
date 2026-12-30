#!/usr/bin/env python3
"""Build the End-to-End Release Portfolio HTML from lab evidence artifacts."""

from __future__ import annotations

import base64
import html
import os
import sys
from pathlib import Path

REQUIRED_SCREENSHOTS = [
    ("jira_board.png", "Test Strategy — Jira Board"),
    ("zephyr_testcase.png", "Test Design — Zephyr Test Case"),
    ("zephyr_testcase_edge.png", "Test Design — Zephyr Test Case (Edge)"),
    ("bug_report_ui.png", "Defect Report 1 — Mobile UI Bug"),
    ("bug_report_api.png", "Defect Report 2 — Promo API Bug"),
    ("playwright_pass.png", "Automation — Playwright Pass"),
    ("sql_validation.png", "Backend Validation — SQL SELECT"),
    ("jira_pr_link.png", "Version Control — Jira PR Link"),
]


def resolve_lab_root() -> Path:
    return Path(os.environ.get("LAB_ROOT", Path(__file__).resolve().parents[1]))


def embed_png(path: Path) -> str | None:
    if not path.is_file() or path.stat().st_size == 0:
        return None
    encoded = base64.b64encode(path.read_bytes()).decode("ascii")
    return f"data:image/png;base64,{encoded}"


def markdown_to_html(text: str) -> str:
    lines = text.splitlines()
    chunks: list[str] = []
    in_list = False
    for line in lines:
        if line.startswith("# "):
            if in_list:
                chunks.append("</ul>")
                in_list = False
            chunks.append(f"<h2>{html.escape(line[2:].strip())}</h2>")
        elif line.startswith("## "):
            if in_list:
                chunks.append("</ul>")
                in_list = False
            chunks.append(f"<h3>{html.escape(line[3:].strip())}</h3>")
        elif line.startswith("- "):
            if not in_list:
                chunks.append("<ul>")
                in_list = True
            chunks.append(f"<li>{html.escape(line[2:].strip())}</li>")
        elif line.strip() == "":
            if in_list:
                chunks.append("</ul>")
                in_list = False
            chunks.append("")
        else:
            if in_list:
                chunks.append("</ul>")
                in_list = False
            chunks.append(f"<p>{html.escape(line.strip())}</p>")
    if in_list:
        chunks.append("</ul>")
    return "\n".join(chunks)


def main() -> int:
    lab_root = resolve_lab_root()
    evidence = lab_root / "evidence"
    report_path = evidence / "Test_Summary_Report.md"
    output_path = evidence / "End-to-End_Portfolio.html"
    warnings: list[str] = []

    sections: list[str] = [
        "<!DOCTYPE html>",
        '<html lang="en">',
        "<head>",
        '<meta charset="utf-8">',
        '<meta name="viewport" content="width=device-width, initial-scale=1">',
        "<title>End-to-End Release Portfolio: GreenLeaf Grocers</title>",
        "<style>",
        "body { font-family: Georgia, 'Times New Roman', serif; margin: 40px; color: #111827; }",
        "header { text-align: center; margin-bottom: 48px; }",
        "section { page-break-inside: avoid; margin-bottom: 36px; }",
        "h1 { font-size: 32px; color: #14532d; }",
        "h2 { font-size: 22px; border-bottom: 2px solid #bbf7d0; padding-bottom: 6px; }",
        ".warn { color: #92400e; background: #fef3c7; padding: 8px 12px; border-radius: 6px; }",
        "figure { margin: 16px 0; }",
        "figcaption { font-size: 14px; color: #475569; margin-top: 6px; }",
        "img { max-width: 100%; border: 1px solid #d1d5db; }",
        ".summary { background: #f8fafc; padding: 16px; border-left: 4px solid #059669; }",
        "</style>",
        "</head>",
        "<body>",
        "<header>",
        "<h1>End-to-End Release Portfolio: GreenLeaf Grocers</h1>",
        "<p>GreenLeaf Checkout Overhaul — Capstone Module 2</p>",
        "</header>",
    ]

    for filename, title in REQUIRED_SCREENSHOTS:
        uri = embed_png(evidence / filename)
        sections.append("<section>")
        sections.append(f"<h2>{html.escape(title)}</h2>")
        if uri:
            sections.append("<figure>")
            sections.append(f'<img src="{uri}" alt="{html.escape(title)}">')
            sections.append(f"<figcaption>Artifact: {html.escape(filename)}</figcaption>")
            sections.append("</figure>")
        else:
            warnings.append(f"Missing screenshot: {filename}")
            sections.append(
                f'<p class="warn">Screenshot not found: {html.escape(filename)}. '
                "Capture this artifact before printing to PDF.</p>"
            )
        sections.append("</section>")

    sections.append("<section>")
    sections.append("<h2>Test Summary Report</h2>")
    if report_path.is_file() and report_path.stat().st_size > 0:
        sections.append('<div class="summary">')
        sections.append(markdown_to_html(report_path.read_text(encoding="utf-8")))
        sections.append("</div>")
    else:
        warnings.append("Missing Test_Summary_Report.md")
        sections.append(
            '<p class="warn">Test Summary Report not found. Run tools/generate_test_summary.py first.</p>'
        )
    sections.append("</section>")

    if warnings:
        sections.insert(
            8,
            "<section><h2>Portfolio Status</h2><ul>"
            + "".join(f"<li class='warn'>{html.escape(item)}</li>" for item in warnings)
            + "</ul><p class='warn'>Portfolio incomplete — resolve warnings before submission.</p></section>",
        )
    else:
        sections.insert(
            8,
            "<section><h2>Portfolio Status</h2><p>All required artifacts referenced.</p></section>",
        )

    sections.extend(["</body>", "</html>"])
    evidence.mkdir(parents=True, exist_ok=True)
    output_path.write_text("\n".join(sections) + "\n", encoding="utf-8")

    print(f"Wrote {output_path}")
    for warning in warnings:
        print(f"WARN: {warning}")
    return 0 if not warnings else 2


if __name__ == "__main__":
    sys.exit(main())
