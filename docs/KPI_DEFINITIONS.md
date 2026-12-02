# KPI definitions and calculation contract

**All data and results are simulated for demonstration.** These are example operational definitions and should be agreed with process owners before production use.

| KPI | Definition | Grain / filter | Notes |
|---|---|---|---|
| PM compliance | Scheduled PM occurrences completed on or before due date ÷ PM occurrences due in period | PM instance; due date | Missing completion is non-compliant. An occurrence completed early counts compliant. |
| Open work orders | Count of WOs not COMP or CAN, reported by the selected as-of date | Work order | The CSV is a 2025 snapshot extract, not a full status-history table. |
| Overdue open WOs | Open WOs whose target finish date is before the as-of date | Work order | Due today is not overdue. |
| Backlog aging | Open WOs grouped by days since reported date at as-of date | Work order | Buckets: 0–30, 31–60, 61–90, 90+ days. |
| Downtime hours | Sum of recorded event duration | Downtime event; event date | Planned and unplanned events are included; split them before using as an unplanned reliability metric. |
| Unplanned downtime hours | Sum of duration for events with a known reason other than `Planned` | Downtime event; event date | Blank reasons are excluded and reported as unclassified; do not silently treat unknown as unplanned. |
| Completed WOs | Count of WOs with COMP status and actual finish in period | Work order; actual finish date | Cancellation excluded. |
| Maintenance cost | Sum of actual_cost for completed WOs in period | Work order; actual finish date | Illustrative synthetic cost field, not a finance-approved measure. |
| Migration reconciliation | Compare source and target by work_order_id; classify missing keys and status/cost/asset differences | Work order key | Costs compare to a 0.005 tolerance. Agree rounding and accepted transformations before sign-off. |

## Model assumptions

- Work order, PM occurrence, downtime event, and asset files have distinct grains. Never join fact tables directly to one another; aggregate through shared dimensions.
- `asset_id` is the asset dimension key. It should be unique in `assets.csv`.
- Date filters in the report use a marked calendar table. Activate role-playing date relationships as needed (reported, due, actual finish, event).
- PM compliance is evaluated against the due-date month. Backlog/open counts are as-of snapshot metrics and should not be interpreted as historical status without status history.
- This dataset contains current work-order status only, not status-change history. The MBR generator reports backlog only for the Dec 31, 2025 snapshot. For other months it reports period activity but leaves historical backlog unavailable instead of guessing it.
- The HTML dashboard shows both total downtime and known unplanned downtime. The asset downtime chart uses known unplanned events only. Keep this definition aligned with any Power BI report being used alongside it.

