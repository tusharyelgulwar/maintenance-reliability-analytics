# Project scope and design choices

**This is a personal learning project built entirely with simulated data.** The design question is: what should an analyst verify before sharing a monthly maintenance view?

## Included work

- A local CSV dataset with separate asset, work-order, preventive-maintenance, and downtime-event grains.
- SQL checks and a controlled source-to-target migration fixture.
- A browser dashboard, a saved Power BI report, and a monthly report in Markdown and JSON.
- An optional scenario calculation with editable assumptions.

## Decisions that shape the result

- Keep each event type at its own grain to avoid inflating counts and hours in joins.
- Define KPI dates and exclusions in `KPI_DEFINITIONS.md` before comparing report outputs.
- Treat work-order status as a Dec 31, 2025 snapshot; do not infer earlier backlog without history.
- Keep the operational sample clean for KPI examples, and put known source/target differences in a separate migration fixture so exception logic can be seen.
- Keep scenario inputs visible and describe outputs as proxies, not savings or forecasts.

No stakeholder research, production deployment, regulated validation, or MAS 9 connection is represented here. The Power BI file opens with saved model data; refresh from the CSV folder is a separate manual step described in `POWER_BI_BUILD_SPEC.md`.

