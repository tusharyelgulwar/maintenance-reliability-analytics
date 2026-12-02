# Power BI report notes

**The data is simulated.** Open `../powerbi/Maintenance_Reliability_Dashboard.pbix` in Power BI Desktop to view the saved report. It contains its saved model data and four pages. The launchers do not refresh it or connect it to SQLite. Its December KPI totals visually match the project sample; its original CSV source location is not confirmed.

If CSV queries exist, refresh them with **Transform data → Data source settings → Change Source**, pointing to this project's `data/` directory. If there are no queries, use **Get Data → Text/CSV** to import the four operational CSVs and rebuild the model. Compare KPI totals with the HTML dashboard and review field types and date relationships below. Do not rely on an old file path being valid on another computer.

## Load and model

1. Get Data → Text/CSV; import `assets.csv`, `work_orders.csv`, `pm_schedule.csv`, and `downtime_events.csv` from `data/`.
2. Set date columns to Date, numeric columns to Whole/Decimal Number, and IDs/statuses to Text. Convert empty completion dates to null.
3. Create `DimDate` using the DAX below, mark it as the date table.
4. Create one-to-many, single-direction relationships: `assets[asset_id]` → each fact's `asset_id`. Keep fact tables disconnected from each other. Use `DimDate` with active relationship to `pm_schedule[due_date]`; add inactive relationships to work order actual finish, work order report date, and downtime event date and activate with `USERELATIONSHIP` in measures.
5. Add the `Backlog Age Days` and `Backlog Age Bucket` calculated columns below for open-order analysis. For reliable open backlog as-of reporting, add a disconnected date selector called `AsOfDate` or use the fixed Dec 31, 2025 snapshot. The included DAX uses the fixed snapshot date and reflects the snapshot scope.
6. Hide technical keys from report view. Add slicers for site, department, criticality, and date.

## DAX measures

```DAX
DimDate =
ADDCOLUMNS(
    CALENDAR(DATE(2025,1,1), DATE(2025,12,31)),
    "Year", YEAR([Date]),
    "Month", FORMAT([Date], "MMM"),
    "Month Number", MONTH([Date]),
    "Year Month", FORMAT([Date], "YYYY-MM")
)

Work Orders Completed =
CALCULATE(COUNTROWS(work_orders), work_orders[status] = "COMP",
    USERELATIONSHIP(DimDate[Date], work_orders[actual_finish_date]))

Open Work Orders (Snapshot) =
CALCULATE(COUNTROWS(work_orders), work_orders[status] <> "COMP",
    work_orders[status] <> "CAN")

Overdue Open Work Orders (Snapshot) =
CALCULATE(COUNTROWS(work_orders), work_orders[status] <> "COMP",
    work_orders[status] <> "CAN", work_orders[target_finish_date] < DATE(2025,12,31))

PM Due = COUNTROWS(pm_schedule)

PM Completed On Time =
CALCULATE(COUNTROWS(pm_schedule), FILTER(pm_schedule,
    NOT ISBLANK(pm_schedule[completed_date]) &&
    pm_schedule[completed_date] <= pm_schedule[due_date]))

PM Compliance % = DIVIDE([PM Completed On Time], [PM Due], 0)

Downtime Hours =
CALCULATE(SUM(downtime_events[downtime_hours]),
    USERELATIONSHIP(DimDate[Date], downtime_events[event_date]))

Unplanned Downtime Hours =
CALCULATE(SUM(downtime_events[downtime_hours]),
    downtime_events[reason] <> "Planned",
    NOT ISBLANK(downtime_events[reason]),
    USERELATIONSHIP(DimDate[Date], downtime_events[event_date]))

Unclassified Downtime Events =
CALCULATE(COUNTROWS(downtime_events), ISBLANK(downtime_events[reason]))

Maintenance Cost =
CALCULATE(SUM(work_orders[actual_cost]), work_orders[status] = "COMP",
    USERELATIONSHIP(DimDate[Date], work_orders[actual_finish_date]))

Backlog Age Days = DATEDIFF(work_orders[reported_date], DATE(2025,12,31), DAY)

Backlog Age Bucket =
SWITCH(TRUE(), work_orders[Backlog Age Days] <= 30, "0–30",
    work_orders[Backlog Age Days] <= 60, "31–60",
    work_orders[Backlog Age Days] <= 90, "61–90", "90+")
```

Format PM Compliance as percentage and cost/downtime appropriately. The backlog cards are explicitly labeled “Snapshot” because this dataset has no status history. For a production implementation, use a selectable as-of date backed by periodic backlog snapshots and a status-history fact.

## Page layout

### 1 — Page 1 / overview
- The saved report shows open and overdue work-order snapshots, unplanned downtime, maintenance cost, and PM compliance.
- It includes an area summary and a map visual. Some Power BI installations disable map visuals in Options → Security; if it is unavailable, replace it with a bar chart or table by area.
- Keep the Dec 31, 2025 snapshot date visible and label period-based measures separately.

### 2 — Work Order Execution
- Use the work-order detail table to review asset, priority, status, target finish date, ID, and work type.
- Add snapshot labels to open/overdue counts. If the page includes historical month selection, use it only for activity measures, not backlog.

### 3 — Asset Reliability
- Review area, asset, criticality, and the criticality-weighted downtime fields together.
- Use known unplanned downtime for reliability comparisons; keep unclassified events separate.

### 4 — Assumptions & Source Quality
- Keep the page's snapshot date, exclusions, cost assumptions, and synthetic-data note visible.
- Explain that no live MAS 9 tenant is connected and the migration exceptions are seeded examples.
- The SQL scripts are the source of truth for the quality and migration results; the Power BI page is explanatory, not an automatically refreshed SQL view.

## Optional decision-scenario extension

- Import `outputs/scenario_analysis.json` after generating it with `run_scenario.ps1`; in Power Query, expand the `scenarios` array to one row per action.
- Show the synthetic baseline weighted exposure proxy and assumed budget as cards.
- Compare each action's investment cost, within-budget flag, central modeled avoidance, and low/high sensitivity range.
- Keep a persistent label: “Illustrative assumptions — not realized savings, a forecast, or an approved spending recommendation.”
- Use `data/scenario_assumptions.json` as the input for this prototype. Do not silently tune assumptions to make one option look preferable.

## Visual conventions

Use one restrained palette: dark navy for structure, teal for favorable performance, amber for attention, red for overdue. Keep labels plain-language, show units and period, and maintain a visible “SIMULATED DATA” ribbon on every page.



