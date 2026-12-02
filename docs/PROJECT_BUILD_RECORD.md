# Implementation record

This file records how the current local prototype is assembled. It is a technical record, not a claim of production or organizational use. See `README.md` for launch instructions and `DEMO_FLOW.md` for the walkthrough.

## Data and model

The six UTF-8 CSVs in `data/` use separate grains: 40 assets, 650 work orders, 240 preventive-maintenance occurrences, 180 downtime events, and 180 rows in each migration side. The four operational tables form the analytics sample. The two migration files form a separate teaching fixture with one missing key on each side, four cost differences, and two status differences.

`data/README_DATA.md` lists the fields and boundaries. All records are synthetic. The work-order file stores a Dec 31, 2025 status snapshot; it does not contain status history.

## Processing flow

1. `scripts/lib/csv.mjs` reads CSV headers and quoted fields. `scripts/setup.mjs` validates row widths and loads the files into `outputs/maintenance_demo.sqlite`.
2. `sql/01_data_quality.sql` checks IDs, dates, and relationships. `sql/02_migration_reconciliation.sql` compares source and target by work-order ID and emits independent status, cost, and asset mismatch flags. `scripts/run-sql.mjs` runs these queries.
3. `scripts/dashboard.mjs` reads the operational CSVs and writes a self-contained HTML report. Its template, styles, and browser calculations live separately in `web/` for easier editing.
4. `scripts/mbr.mjs` writes a monthly Markdown summary and JSON data file. `python/monthly_mbr.py` implements the same reporting contract in Python, an explicit second-language version of the requested automation module.
5. `scripts/scenario.mjs` combines the asset and downtime data with visible assumptions in `data/scenario_assumptions.json`. Its outputs are illustrative sensitivity comparisons.
6. `powerbi/Maintenance_Reliability_Dashboard.pbix` is the saved Power BI report. Its model data is stored in the file; the project scripts do not refresh it. Rebinding the report to the local CSV directory is a manual Power BI step.

## Run and output

The PowerShell launchers call the matching Node.js scripts and write generated files to `outputs/`. The primary flow needs Node.js 22 or newer and no npm packages. The Python MBR needs Python 3.10 or newer. See `OPERATIONS_RUNBOOK.md` for the commands and output names.

## Data interpretation

- PM compliance counts occurrences completed on or before their due date divided by occurrences due in the period.
- Downtime with a known non-planned reason is counted as unplanned; blank reasons remain unclassified.
- Historical backlog is withheld for months before Dec 2025 because the source has no status history.
- Cost and scenario inputs are illustrative. They are not approved financial measures, savings, forecasts, or recommendations.
- The migration exceptions are deliberately seeded into the fixture, not discovered in real source systems.

## Evidence and limits

The saved Power BI pages show the same December snapshot totals as the sample dashboard, but its source binding has not been confirmed from the report package. Before refreshing it, select the CSV files from this project's `data/` folder and compare totals. There is no live MAS 9 tenant, security configuration, production refresh, or stakeholder sign-off in this project.

