# Project coverage

These are the design goals for this simulated project, not requirements from an external stakeholder.

| Goal | Project evidence | Boundary |
|---|---|---|
| Make maintenance measures interpretable | `docs/KPI_DEFINITIONS.md`; HTML and Power BI reports | KPI definitions need owner review before operational use. |
| Find basic data and migration issues | `sql/01_data_quality.sql`; `sql/02_migration_reconciliation.sql` | The source/target differences are intentionally seeded. |
| Produce a repeatable monthly summary | `scripts/mbr.mjs`; `python/monthly_mbr.py` | Earlier backlog is unavailable without status history. |
| Make the work reproducible locally | CSVs, scripts, SQL, launchers, and runbook | Power BI refresh is separate from the launcher flow. |
| Compare actions transparently | `scripts/scenario.mjs`; `data/scenario_assumptions.json` | Scenario values are proxies, not financial outcomes. |

## Flow

```text
Simulated CSVs → local SQLite → SQL checks and source/target comparison
       ├──→ HTML dashboard
       ├──→ Monthly report (Node.js or Python)
       └──→ Optional action scenario

Same sample design → Power BI report (saved model; refresh configured separately)
```

No live MAS 9 integration, production deployment, stakeholder approval, or real operating result is demonstrated.

