import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseCsvObjects } from './lib/csv.mjs';

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dataDirectory = path.join(projectRoot, 'data');
const outputDirectory = path.join(projectRoot, 'outputs');

function readCsv(filename) {
  return parseCsvObjects(fs.readFileSync(path.join(dataDirectory, filename), 'utf8'));
}

function reportMonthFromArgs(args) {
  const monthIndex = args.indexOf('--month');
  const month = monthIndex === -1 ? '2025-12' : args[monthIndex + 1];
  if (!month || !/^2025-(0[1-9]|1[0-2])$/.test(month)) {
    throw new Error('Use --month YYYY-MM for a month in 2025.');
  }
  return month;
}

function monthEndExclusive(month) {
  const [year, monthNumber] = month.split('-').map(Number);
  return new Date(Date.UTC(year, monthNumber, 1)).toISOString().slice(0, 10);
}

function round(value, places = 1) {
  const factor = 10 ** places;
  return Math.round(value * factor) / factor;
}

const month = reportMonthFromArgs(process.argv.slice(2));
const startDate = `${month}-01`;
const endDate = monthEndExclusive(month);
const snapshotDate = '2025-12-31';
const hasBacklogSnapshot = month === '2025-12';

const workOrders = readCsv('work_orders.csv');
const pmSchedule = readCsv('pm_schedule.csv');
const downtimeEvents = readCsv('downtime_events.csv');

const completedOrders = workOrders.filter((row) =>
  row.status === 'COMP' && row.actual_finish_date >= startDate && row.actual_finish_date < endDate);
const duePm = pmSchedule.filter((row) => row.due_date >= startDate && row.due_date < endDate);
const onTimePm = duePm.filter((row) => row.completed_date && row.completed_date <= row.due_date);
const periodDowntime = downtimeEvents.filter((row) =>
  row.event_date >= startDate && row.event_date < endDate);
const unplannedDowntime = periodDowntime.filter((row) => row.reason && row.reason !== 'Planned');
const unclassifiedDowntime = periodDowntime.filter((row) => !row.reason);

const openOrders = hasBacklogSnapshot
  ? workOrders.filter((row) => !['COMP', 'CAN'].includes(row.status) && row.reported_date <= snapshotDate)
  : [];
const overdueOrders = openOrders.filter((row) =>
  row.target_finish_date && row.target_finish_date < snapshotDate);
const backlogByDepartment = {};
const backlogAging = {};

for (const order of openOrders) {
  backlogByDepartment[order.department] = (backlogByDepartment[order.department] ?? 0) + 1;

  const ageDays = Math.floor((Date.parse(snapshotDate) - Date.parse(order.reported_date)) / 86400000);
  const bucket = ageDays <= 30 ? '0-30' : ageDays <= 60 ? '31-60' : ageDays <= 90 ? '61-90' : '90+';
  backlogAging[bucket] = (backlogAging[bucket] ?? 0) + 1;
}

const totalDowntimeHours = periodDowntime.reduce(
  (sum, row) => sum + Number(row.downtime_hours),
  0,
);
const unplannedDowntimeHours = unplannedDowntime.reduce(
  (sum, row) => sum + Number(row.downtime_hours),
  0,
);
const maintenanceCost = completedOrders.reduce((sum, row) => sum + Number(row.actual_cost), 0);

const metrics = {
  report_month: month,
  simulated_data: true,
  work_orders_completed: completedOrders.length,
  backlog_snapshot_date: hasBacklogSnapshot ? snapshotDate : null,
  open_work_orders: hasBacklogSnapshot ? openOrders.length : null,
  overdue_open_work_orders: hasBacklogSnapshot ? overdueOrders.length : null,
  pm_due: duePm.length,
  pm_completed_on_time: onTimePm.length,
  pm_compliance_pct: duePm.length ? round(onTimePm.length / duePm.length * 100, 1) : 0,
  total_downtime_hours: round(totalDowntimeHours),
  unplanned_downtime_hours: round(unplannedDowntimeHours),
  unclassified_downtime_events: unclassifiedDowntime.length,
  maintenance_cost: round(maintenanceCost, 2),
  backlog_by_department: hasBacklogSnapshot ? Object.fromEntries(Object.entries(backlogByDepartment).sort()) : null,
  backlog_aging: hasBacklogSnapshot ? backlogAging : null,
};

const lines = [
  `# Monthly Business Review — ${month}`,
  '',
  '**SIMULATED DATA — personal project.**',
  '',
  `- Work orders completed: **${metrics.work_orders_completed}**`,
  `- PM compliance: **${metrics.pm_compliance_pct.toFixed(1)}%** (${metrics.pm_completed_on_time}/${metrics.pm_due} due PMs completed on or before due date)`,
  `- Total downtime (planned and unplanned): **${metrics.total_downtime_hours.toFixed(1)} hours**`,
  `- Unplanned downtime (known reason only): **${metrics.unplanned_downtime_hours.toFixed(1)} hours**`,
  `- Events with unknown downtime reason: **${metrics.unclassified_downtime_events}**`,
  `- Maintenance cost for completed work orders: **$${metrics.maintenance_cost.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}**`,
  '',
];

if (hasBacklogSnapshot) {
  lines.push(
    `- Open work orders as of ${snapshotDate}: **${metrics.open_work_orders}**`,
    `- Overdue open work orders as of ${snapshotDate}: **${metrics.overdue_open_work_orders}**`,
    '',
    '## Backlog by department',
    '',
    '| Department | Open work orders |',
    '|---|---:|',
    ...Object.entries(backlogByDepartment)
      .sort(([left], [right]) => left.localeCompare(right))
      .map(([department, count]) => `| ${department} | ${count} |`),
    '',
    '## Backlog aging at Dec 31, 2025',
    '',
    '| Age | Open work orders |',
    '|---|---:|',
    ...Object.entries(backlogAging).map(([bucket, count]) => `| ${bucket} days | ${count} |`),
  );
} else {
  lines.push(
    '## Backlog note',
    '',
    'Historical month-end backlog is not reported. The work-order file contains only a Dec 31, 2025 status snapshot; status history is not available to reconstruct an earlier month-end.',
  );
}

fs.mkdirSync(outputDirectory, { recursive: true });
const outputPrefix = path.join(outputDirectory, `mbr_${month}`);
fs.writeFileSync(`${outputPrefix}.json`, `${JSON.stringify(metrics, null, 2)}\n`);
fs.writeFileSync(`${outputPrefix}.md`, `${lines.join('\n')}\n`);
console.log(`Wrote ${outputPrefix}.md and ${outputPrefix}.json`);

