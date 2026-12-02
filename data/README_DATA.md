# Simulated data guide

**Every record in this portfolio is synthetic and simulated.** Names, sites, assets, costs, and activities are fictional and do not describe any real organization or work performed by the portfolio author. Maximo-style column names are used only to make the demo familiar.

Snapshot window: Jan 1–Dec 31, 2025. CSVs are UTF-8 with headers. Blank dates mean no completion. The migration source/target pair is a controlled teaching fixture with seeded row and field differences; it is not a production migration extract.

| File | Grain | Rows (excluding header) |
|---|---|---:|
| assets.csv | Asset | 40 |
| work_orders.csv | Work order | 650 |
| pm_schedule.csv | Scheduled PM occurrence | 240 |
| downtime_events.csv | Downtime event | 180 |
| migration_source_work_orders.csv | Source work order snapshot | 180 |
| migration_target_work_orders.csv | Target work order snapshot | 180 |

`scenario_assumptions.json` contains synthetic cost-per-hour, criticality multipliers, budget, action costs, potential reduction, and realization-factor assumptions for the decision-scenario module. These are intentionally visible inputs, not operational values.

