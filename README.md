# Maintenance reliability project

This personal learning project explores one practical question: how can maintenance data be checked and turned into a dependable monthly view? All records and results are simulated. There is no live MAS 9 connection, and this project is not a record of work performed for an organization.

The three main modules share the CSV files in `data/`: a maintenance dashboard, SQL validation and migration reconciliation, and a monthly report. Node.js 22 or newer runs the primary flow without third-party packages. The Python MBR implementation is included to demonstrate the same reporting logic in Python; it writes the same output filenames and is an alternate run path. The action scenario is an optional extension.

The native Power BI report is included at `powerbi/Maintenance_Reliability_Dashboard.pbix` and opens with saved model data. Its refresh is separate from the local scripts: the launchers do not update it, and it does not connect to SQLite. Its visible December KPI totals align with this sample. If the report has CSV queries, update their source paths to this folder's `data/` directory; if it has no queries, import the CSVs through **Get Data → Text/CSV**. Confirm fields and totals after either change. The browser dashboard is rebuilt directly from those CSVs.

## Run each demo

Open PowerShell in this folder and run the matching launcher:

### 1. Maintenance & Reliability Dashboard

```powershell
.\run_dashboard.ps1
```

This builds a self-contained interactive HTML dashboard from the CSVs. Open `outputs/maintenance_dashboard.html` in a browser and use the site, department, and month filters. The build also refreshes the root `index.html`, the static-site entry page. The HTML generator, layout, styles, and browser calculations are maintained in `scripts/dashboard.mjs` and `web/`. Power BI page and measure notes are in `docs/POWER_BI_BUILD_SPEC.md`.

### 2. SQL Data Validation & Migration Reconciliation

```powershell
.\run_migration.ps1
```

This loads the shared CSVs into `outputs/maintenance_demo.sqlite`, runs seven data-quality checks, and prints the row-level source/target migration exceptions plus key totals.

### 3. Automated Monthly Business Review

```powershell
.\run_mbr.ps1 -Month 2025-12
```

This creates `outputs/mbr_2025-12.md` and `outputs/mbr_2025-12.json`. Choose any 2025 month in `YYYY-MM` format. Period activity is available for any month; backlog is reported only for December because the source has no historical status log. To run the Python version, use `python python/monthly_mbr.py --month 2025-12` with Python 3.10 or newer.

### 4. Maintenance action scenario

```powershell
.\run_scenario.ps1
```

This compares three illustrative actions using the assumed inputs in `data/scenario_assumptions.json`. It writes Markdown and JSON outputs. Results are sensitivity proxies, not realized or forecast savings, approved budgets, or spending recommendations.

## Run the full case study

```powershell
.\run_demo.ps1 -Demo all -Month 2025-12
.\run_demo.ps1 -Demo verify -Month 2025-12
```

This rebuilds the SQLite database, dashboard HTML, selected-month MBR, scenario comparison, and runs the data-quality and reconciliation queries. The combined launcher does not open the dashboard; run `run_dashboard.ps1` when you want to view it. `verify` runs the same flow and adds explicit PASS/FAIL checks.

## Requirements and installation

- Node.js 22 or newer. There are no external Node packages, no `npm install`, and no separate SQLite installation for the primary flow.
- A browser for the HTML dashboard.
- Power BI Desktop to open the included `.pbix` report.
- Python 3.10 or newer only if you want to run the alternate Python MBR.

## Expected validation results

- All seven SQL data-quality checks return zero exceptions.
- Migration reconciliation finds 180 source rows and 180 target rows: 179 matching keys, one source-only key, and one target-only key.
- The fixture includes four cost mismatches and two status mismatches so field-level exception logic can be demonstrated.
- A sample MBR and SQLite database are generated under `outputs/`.
- `run_demo.ps1 -Demo verify` checks output existence, row counts, seven SQL quality rules, seeded reconciliation totals, dashboard labeling, MBR downtime arithmetic, and scenario assumptions.
- The scenario input values are explicitly stored in a JSON assumptions file; the calculator labels scenario outputs as proxies and includes low/central/high sensitivity values.

## Repo guide

- `data/` — simulated CSVs and data notes.
- `scripts/` and `web/` — dashboard generation, database setup, monthly report generation, and the readable HTML/CSS/browser code.
- `python/` — alternate Python implementation of the monthly report.
- `powerbi/` — saved Power BI report.
- `sql/` — data quality and migration reconciliation queries.
- `docs/` — case study charter, requirements traceability, KPI contract, Power BI build spec, testing plan, operations runbook, leadership brief, and demo walkthrough.
- `outputs/` — generated dashboard HTML, SQLite database, and monthly reports.

## Metric notes

Read `data/README_DATA.md` and `docs/KPI_DEFINITIONS.md` before presenting. The dataset spans 2025. Work-order status is a point-in-time synthetic extract, so historical month-end backlog cannot be reconstructed; only the Dec 31 snapshot is reported. Total downtime and known unplanned downtime are labeled separately; blank-reason events are counted as unclassified rather than assumed unplanned. Cost is illustrative. These measures require business-owner sign-off before production use.

Follow `docs/DEMO_FLOW.md` for a concise walkthrough and accurate framing of the synthetic personal project.


