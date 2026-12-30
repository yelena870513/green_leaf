#!/usr/bin/env python3
"""Execute the learner SQL validation query against the GreenLeaf SQLite database."""

from __future__ import annotations

import argparse
import os
import re
import sqlite3
import sys
from pathlib import Path

DEFAULT_QUERY = Path("queries/order_validation.sql")
DEFAULT_OUTPUT = Path("evidence/sql_result.txt")


def resolve_lab_root() -> Path:
    return Path(os.environ.get("LAB_ROOT", Path(__file__).resolve().parents[1]))


def expected_db_path(lab_root: Path) -> Path:
    return lab_root / "apps" / "greenleaf" / "backend" / "database" / "greenleaf.db"


def resolve_db_path(lab_root: Path) -> Path:
    env_path = os.environ.get("GREENLEAF_DB")
    if env_path:
        return Path(env_path)
    primary = expected_db_path(lab_root)
    if primary.is_file():
        return primary
    return primary


def load_query(query_path: Path) -> str:
    if not query_path.is_file():
        print(f"FAIL: SQL file not found: {query_path}")
        sys.exit(1)
    text = query_path.read_text(encoding="utf-8")
    lines = []
    for line in text.splitlines():
        stripped = line.strip()
        if stripped.startswith("--") or not stripped:
            continue
        lines.append(line)
    return "\n".join(lines).strip()


def validate_single_select(sql: str) -> None:
    if "TODO" in sql.upper():
        print("FAIL: Complete the TODO in your SQL query before running validation.")
        sys.exit(1)
    statements = [part.strip() for part in sql.split(";") if part.strip()]
    if len(statements) != 1:
        print("FAIL: Provide exactly one SELECT statement.")
        sys.exit(1)
    if not re.match(r"(?is)^select\b", statements[0]):
        print("FAIL: Only SELECT queries are allowed.")
        sys.exit(1)


def format_row(headers: list[str], row: tuple[object, ...]) -> str:
    lines = [" | ".join(headers), "-" * max(20, len(" | ".join(headers)))]
    lines.append(" | ".join("" if value is None else str(value) for value in row))
    return "\n".join(lines)


def main() -> int:
    parser = argparse.ArgumentParser(description="Run the order validation SQL query.")
    parser.add_argument("--query", type=Path, default=DEFAULT_QUERY)
    parser.add_argument("--db", type=Path, default=None)
    parser.add_argument("--output", type=Path, default=DEFAULT_OUTPUT)
    args = parser.parse_args()

    lab_root = resolve_lab_root()
    query_path = args.query if args.query.is_absolute() else lab_root / args.query
    output_path = args.output if args.output.is_absolute() else lab_root / args.output
    db_path = args.db if args.db else resolve_db_path(lab_root)
    expected = expected_db_path(lab_root)

    sql = load_query(query_path)
    validate_single_select(sql)

    if not db_path.is_file():
        print(f"FAIL: SQLite database not found: {expected}")
        print("Start the GreenLeaf server and complete a checkout first — the database file is created on first boot.")
        return 1

    connection = sqlite3.connect(db_path)
    try:
        cursor = connection.execute(sql)
        row = cursor.fetchone()
        if row is None:
            print("FAIL: Query returned no rows. Confirm your Playwright script used capstone.guest@example.test.")
            return 1
        headers = [description[0] for description in cursor.description or []]
    finally:
        connection.close()

    rendered = format_row(headers, row)
    print(rendered)

    output_path.parent.mkdir(parents=True, exist_ok=True)
    output_path.write_text(rendered + "\n", encoding="utf-8")
    print(f"Wrote {output_path}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
