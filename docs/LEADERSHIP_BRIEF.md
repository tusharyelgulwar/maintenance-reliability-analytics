# Project summary

**Personal learning project using simulated maintenance records.** The project joins three useful analyst tasks: explain maintenance KPIs, validate source data, and produce a repeatable monthly report.

## What is included

- A Power BI report and a standalone browser dashboard for operational summaries.
- SQLite staging with SQL data checks and a row-level migration comparison.
- Monthly Business Review output in Markdown and JSON, with a Python implementation of the same calculations.
- An optional action comparison whose inputs and sensitivity range are visible.

## How to interpret it

The core CSV tables are a clean synthetic sample; the migration pair contains deliberate mismatches to show exception handling. Work-order status is available only as a Dec 31, 2025 snapshot. Historical backlog, approved cost definitions, and actual business benefits cannot be inferred from this dataset.

For the report's KPI formulas and caveats, see `KPI_DEFINITIONS.md`. For file locations and refresh behavior, see `README.md`.

