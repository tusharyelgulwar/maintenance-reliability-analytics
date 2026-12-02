# Verification and test plan

**Test data is synthetic.** These checks verify prototype behavior and do not constitute regulated-system validation, user acceptance, or proof of production readiness.

## Test approach

Run `.\run_demo.ps1 -Demo verify -Month 2025-12` from the project directory. The runner rebuilds local outputs, runs the SQL quality/reconciliation queries, then executes `scripts/verify.mjs`. It prints each PASS/FAIL and exits with a non-zero status if a check fails.

## Implemented checks

| ID | Check | Expected result |
|---|---|---|
| T-01 | Expected SQLite table row counts | Assets 40; work orders 650; PM 240; downtime 180; migration source 180; target 180 |
| T-02 | Duplicate work-order IDs | 0 |
| T-03 | Work orders referencing unknown assets | 0 |
| T-04 | Actual finish before report date | 0 |
| T-05 | PM rows referencing unknown assets | 0 |
| T-06 | Downtime events referencing unknown work orders | 0 |
| T-07 | Migration key control totals | Source 180; target 180; source-only 1; target-only 1; matched keys 179 |
| T-08 | Duplicate source migration IDs | 0 |
| T-09 | Duplicate target migration IDs | 0 |
| T-10 | Migration field differences | Two status, four cost, zero asset mismatches; six matched exception rows |
| T-11 | Dashboard simulated-data and unplanned-downtime labels | Both present |
| T-12 | MBR snapshot behavior | Dec report identifies `2025-12-31`; other months have null backlog fields |
| T-13 | MBR total/unplanned/unknown-reason downtime arithmetic | Matches independently aggregated SQLite results |
| T-14 | Scenario result and sensitivity order | Three simulated options; low ≤ central ≤ high |
| T-15 | Scenario budget flags | Each flag equals whether assumed cost is within assumed budget |
| T-16 | Shared CSV parser edge cases | Handles UTF-8 BOM, CRLF, commas, escaped quotes, and quoted newlines |

The row-level migration fixture should show eight differences: four cost mismatches, two status mismatches, one source-only key, and one target-only key.

## Additional manual test cases

| ID | Action | Expected result | State |
|---|---|---|---|
| M-01 | Generate and verify MBR for a month other than Dec 2025. | Period activity is calculated; historical backlog fields are null and the report explains why. | Supported by `-Demo verify -Month YYYY-MM` |
| M-02 | Open HTML dashboard and change site, department, and month filters. | Cards/charts/table rerender; snapshot backlog remains identified as Dec 31. | Browser review |
| M-03 | Check the Power BI source settings and refresh from a copy of the CSVs. | Source paths, data types, relationships, and KPI totals are recorded. | Not verified in this repository |
| M-04 | Compare the saved Power BI report and HTML dashboard. | December snapshot totals and KPI definitions agree, or the differences are documented. | Manual review; the PBIX does not refresh through the launcher |
| M-05 | Review exception rows and decide whether differences are expected transformations or defects. | Each exception has a disposition and owner. | Simulated fixture only |

## Result record

Record the date, Node version, command, pass/fail totals, failed check IDs, and output folder after each verification run. The deterministic fixture should keep the control totals above. Any changed data should trigger review of row-count expectations and KPI results rather than silently updating the expected values.

## Limits

The verifier does not test a live MAS 9 API, Power BI refresh, access controls, performance at enterprise scale, financial approval, or regulatory controls. Those require an authorized environment and appropriate business/technical reviewers.

