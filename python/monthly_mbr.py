"""Create the monthly report from the shared simulated CSV data."""

import argparse
import csv
import json
import re
from collections import Counter
from datetime import date
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / "data"
OUT = ROOT / "outputs"
SNAPSHOT_DATE = date(2025, 12, 31)


def read(name):
    with (DATA / name).open(newline="", encoding="utf-8-sig") as f:
        return list(csv.DictReader(f))


def month_bounds(month):
    year, number = map(int, month.split("-"))
    end = date(year + (number == 12), 1 if number == 12 else number + 1, 1).isoformat()
    return f"{month}-01", end


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--month", default="2025-12", help="Report month YYYY-MM")
    args = parser.parse_args()
    if not re.fullmatch(r"2025-(0[1-9]|1[0-2])", args.month):
        parser.error("month must be in YYYY-MM format for a month in 2025")
    start, end = month_bounds(args.month)
    has_snapshot = args.month == "2025-12"

    work_orders = read("work_orders.csv")
    pm_rows = read("pm_schedule.csv")
    downtime_rows = read("downtime_events.csv")
    completed = [
        row for row in work_orders
        if row["status"] == "COMP" and start <= row["actual_finish_date"] < end
    ]
    due_pm = [r for r in pm_rows if start <= r["due_date"] < end]
    on_time = [r for r in due_pm if r["completed_date"] and r["completed_date"] <= r["due_date"]]
    downtime = [r for r in downtime_rows if start <= r["event_date"] < end]
    unplanned = [r for r in downtime if r["reason"] and r["reason"] != "Planned"]
    unclassified = [r for r in downtime if not r["reason"]]

    open_orders = (
        [
            row for row in work_orders
            if row["status"] not in ("COMP", "CAN")
            and row["reported_date"] <= SNAPSHOT_DATE.isoformat()
        ]
        if has_snapshot else []
    )
    overdue = [
        row for row in open_orders
        if row["target_finish_date"]
        and row["target_finish_date"] < SNAPSHOT_DATE.isoformat()
    ]
    department_counts = Counter(r["department"] for r in open_orders)
    aging = Counter()
    for row in open_orders:
        age = (SNAPSHOT_DATE - date.fromisoformat(row["reported_date"])).days
        bucket = "0-30" if age <= 30 else "31-60" if age <= 60 else "61-90" if age <= 90 else "90+"
        aging[bucket] += 1

    metrics = {
        "report_month": args.month,
        "simulated_data": True,
        "work_orders_completed": len(completed),
        "backlog_snapshot_date": SNAPSHOT_DATE.isoformat() if has_snapshot else None,
        "open_work_orders": len(open_orders) if has_snapshot else None,
        "overdue_open_work_orders": len(overdue) if has_snapshot else None,
        "pm_due": len(due_pm),
        "pm_completed_on_time": len(on_time),
        "pm_compliance_pct": (
            round(len(on_time) / len(due_pm) * 100, 1) if due_pm else 0
        ),
        "total_downtime_hours": round(
            sum(float(row["downtime_hours"]) for row in downtime), 1
        ),
        "unplanned_downtime_hours": round(
            sum(float(row["downtime_hours"]) for row in unplanned), 1
        ),
        "unclassified_downtime_events": len(unclassified),
        "maintenance_cost": round(
            sum(float(row["actual_cost"]) for row in completed), 2
        ),
        "backlog_by_department": dict(sorted(department_counts.items())) if has_snapshot else None,
        "backlog_aging": dict(aging) if has_snapshot else None,
    }

    lines = [
        f"# Monthly Business Review — {args.month}",
        "",
        "**SIMULATED DATA — personal project.**",
        "",
        f"- Work orders completed: **{metrics['work_orders_completed']}**",
        f"- PM compliance: **{metrics['pm_compliance_pct']:.1f}%** ({len(on_time)}/{len(due_pm)} due PMs completed on or before due date)",
        f"- Total downtime (planned and unplanned): **{metrics['total_downtime_hours']:.1f} hours**",
        f"- Unplanned downtime (known reason only): **{metrics['unplanned_downtime_hours']:.1f} hours**",
        f"- Events with unknown downtime reason: **{metrics['unclassified_downtime_events']}**",
        f"- Maintenance cost for completed work orders: **${metrics['maintenance_cost']:,.2f}**",
        "",
    ]
    if has_snapshot:
        lines += [
            f"- Open work orders as of {SNAPSHOT_DATE.isoformat()}: **{len(open_orders)}**",
            f"- Overdue open work orders as of {SNAPSHOT_DATE.isoformat()}: **{len(overdue)}**",
            "",
            "## Backlog by department",
            "",
            "| Department | Open work orders |",
            "|---|---:|",
            *[f"| {name} | {count} |" for name, count in sorted(department_counts.items())],
            "",
            "## Backlog aging at Dec 31, 2025",
            "",
            "| Age | Open work orders |",
            "|---|---:|",
            *[f"| {bucket} days | {count} |" for bucket, count in aging.items()],
        ]
    else:
        lines += [
            "## Backlog note",
            "",
            "Historical month-end backlog is not reported. The work-order file contains only a Dec 31, 2025 status snapshot; status history is not available to reconstruct an earlier month-end.",
        ]

    OUT.mkdir(exist_ok=True)
    (OUT / f"mbr_{args.month}.json").write_text(json.dumps(metrics, indent=2) + "\n", encoding="utf-8")
    report_path = OUT / f"mbr_{args.month}.md"
    report_path.write_text("\n".join(lines) + "\n", encoding="utf-8")
    print(f"Wrote {report_path} and JSON companion")


if __name__ == "__main__":
    main()

