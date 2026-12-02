# Walkthrough

All screens and examples use simulated data. A 10-minute walkthrough can follow the data through these steps:

1. **Start with the dashboard.** Open `powerbi/Maintenance_Reliability_Dashboard.pbix` in Power BI Desktop, or open `outputs/maintenance_dashboard.html` in a browser. Use the site, department, and month filters. Explain which measures use the December snapshot and which use the selected month.
2. **Look at the data checks.** Run `run_migration.ps1`. Show that the core operational tables pass their configured checks, then point to the migration fixture's source-only key, target-only key, and field mismatches. Explain why row-level checks catch issues that totals can miss.
3. **Create a monthly report.** Run `run_mbr.ps1 -Month 2025-12`. Open the Markdown report, then its JSON companion. Use `python python/monthly_mbr.py --month 2025-12` to see the same report logic in Python.
4. **Review the optional scenario.** Run `run_scenario.ps1` and open `outputs/scenario_analysis.md`. Identify the editable assumptions and sensitivity range. Treat the result as a comparison aid, not a benefit claim.
5. **Close on limitations.** The sample has one year of activity and a single status snapshot. It cannot answer earlier month-end backlog questions or prove how a live MAS 9 environment behaves.

## Points to explain

- The CSVs are the input for the runnable Node.js dashboard, SQLite load, SQL queries, and monthly report.
- SQL reconciliation is a separate source-to-target exercise using its own controlled fixture.
- The HTML dashboard is generated from CSVs. The `.pbix` opens with saved data; the project launchers do not refresh it or connect it to SQLite.
- The Python MBR is included because Python reporting is part of this project. Node.js remains the one-command portfolio runner.
- Every project result is simulated; do not describe it as work performed for a real organization.

