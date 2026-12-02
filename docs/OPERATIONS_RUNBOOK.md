# Local operations runbook

This runbook is for the synthetic local prototype only. It does not describe production MAS 9 operations.

## Prerequisites

- Windows PowerShell.
- Node.js 22 or newer (the current project scripts use Node's built-in SQLite API).
- A browser to view the HTML dashboard.
- Optional: Python 3.10 or newer to run `python/monthly_mbr.py`.
- No npm packages or separate SQLite install are required for the primary flow.

## Start from a clean run

1. Open PowerShell in the `Code project` folder.
2. Run `.\run_demo.ps1 -Demo verify -Month 2025-12`.
3. Confirm the process ends with “All portfolio verification checks passed.”
4. Open `outputs\maintenance_dashboard.html` in a browser.
5. Open `outputs\mbr_2025-12.md` for the human-readable report; use its JSON companion for downstream processing.
6. Review the printed reconciliation exceptions and totals in the PowerShell output.

## Individual runs

- Dashboard: `.\run_dashboard.ps1`
- SQL validation + migration comparison: `.\run_migration.ps1`
- Monthly report: `.\run_mbr.ps1 -Month 2025-12`
- Scenario comparison: `.\run_scenario.ps1`
- Full build: `.\run_demo.ps1 -Demo all -Month 2025-12`
- Full build with verification: `.\run_demo.ps1 -Demo verify -Month 2025-12`

Period activity reports accept `YYYY-MM` for 2025. Historical open-backlog measures are withheld outside Dec 2025 because the synthetic work-order data has no status history.

## Outputs and refresh behavior

- `outputs\maintenance_demo.sqlite` is recreated from the CSVs during setup.
- `outputs\maintenance_dashboard.html` is regenerated from the asset, work-order, PM, and downtime CSVs.
- `outputs\mbr_YYYY-MM.md` and `.json` are regenerated for the selected month.
- `outputs\scenario_analysis.md` and `.json` are regenerated from `data\scenario_assumptions.json` and the asset/downtime CSVs.
- Migration comparison result sets print to the terminal; the seeded source/target CSVs remain in `data\`.

Do not edit generated outputs as the source of truth. Change the CSVs or scripts, rerun the build, and review the verification results.

## Troubleshooting

- **Node not found or too old:** install/update Node.js 22+ from its official source, reopen PowerShell, and retry.
- **Database missing when running a SQL script directly:** first run `.\run_demo.ps1 -Demo setup` or use the migration/full-run launcher.
- **Dashboard is stale:** run `.\run_dashboard.ps1`, then reopen/refresh the HTML file.
- **Verification fails:** stop and inspect the first FAIL line. Check the corresponding CSV, SQL, script, or output. Do not change expected control totals just to turn a failure green.
- **Power BI refresh prompt/path error:** use Power Query's data source settings to point the four queries at this project's `data/` folder. The saved PBIX model opens without a refresh, but the launcher flow does not update it or connect it to SQLite.

## Change/release checklist

For any change, record the reason, files affected, expected KPI impact, checks run, outputs regenerated, reviewer/approval status if applicable, and rollback copy. This local demo has no deployment pipeline or formal approval workflow.

