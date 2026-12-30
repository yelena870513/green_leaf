# Capstone Module 2 — Automation, Validation, and Final Sign-Off

GreenLeaf Grocers capstone lab package. Everything runs inside the preloaded Linux VM.

## What is included

- `tests/checkout.spec.js` — Playwright starter you complete
- `queries/order_validation.sql` — SQL starter you complete
- `report_prompt.txt` — structured prompt for the local report-generation sandbox
- `tools/` — SQL runner, local Git workflow helpers, report generator, portfolio builder
- `supporting-files/phase1-handoff/` — fallback Phase 1 evidence if your Module 1 VM state was reset
- `evidence/` — save all seven portfolio screenshots and generated reports here

## Prerequisites (already in the VM)

- GreenLeaf app running at `http://localhost:3000` with `LAB_ID=capstone_module_2`
- VS Code, integrated terminal, and Chrome
- Playwright test runner (provided by the lab platform — no install step)
- Python 3 (stdlib only for lab tools)
- SQLite database at `apps/greenleaf/backend/database/greenleaf.db` after the GreenLeaf server boots (created on first startup)

No downloads, cloud accounts, GitHub sign-in, Jira sign-in, or internet access are required.

## Local substitutions

| Atlas activity | VM substitution |
|---|---|
| Jira board / bug tickets | Local HTML handoff pages + `.workflow/jira/` JSON records |
| Zephyr test cases | Handoff JSON + HTML testcase page |
| BrowserStack mobile testing | Chrome device toolbar at 375px width |
| Postman API testing | `curl` against `http://localhost:3000/api/promo/validate` |
| GitHub push / PR | Nested `automation_project/` repo with local bare origin |
| Atlas report drafting | `tools/generate_test_summary.py` local report-generation sandbox |

## Quick workflow

1. Read `Lab_Walkthrough.md` in the lab root.
2. Confirm Phase 1 screenshots or run `python3 tools/prepare_phase1_handoff.py`.
3. Complete `tests/checkout.spec.js` and run Playwright from `/app/lab`.
4. Complete `queries/order_validation.sql` and run `python3 tools/run_sql.py`.
5. Run `python3 tools/setup_local_workflow.py`, then `create_pr_record.py`, then `link_ticket.py`.
6. Complete `report_prompt.txt` and run `python3 tools/generate_test_summary.py`.
7. Run `python3 tools/build_portfolio.py`, open `evidence/End-to-End_Portfolio.html` in Chrome, print to PDF.

## Verification

From the lab root:

```bash
python3 tools/verify_lab.py
```

Expect `OVERALL: FAIL` on the starter package and `OVERALL: PASS` when all artifacts are complete.
