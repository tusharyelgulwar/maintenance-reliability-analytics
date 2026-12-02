import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DatabaseSync } from 'node:sqlite';
import { parseCsvObjects } from './lib/csv.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dbPath = path.join(root, 'outputs', 'maintenance_demo.sqlite');
const month = process.argv[2] ?? '2025-12';
if (!/^2025-(0[1-9]|1[0-2])$/.test(month)) throw new Error('Usage: node scripts/verify.mjs YYYY-MM (month must be in 2025)');
const failures = [];
const pass = label => console.log(`PASS  ${label}`);
const check = (condition, label) => condition ? pass(label) : failures.push(label);

const csvEdgeRows = parseCsvObjects('\uFEFFid,description\r\n1,"pump, A"\r\n2,"seal ""O-ring"""\r\n3,"line one\nline two"\r\n');
check(csvEdgeRows.length === 3 && csvEdgeRows[0].description === 'pump, A' && csvEdgeRows[1].description === 'seal "O-ring"' && csvEdgeRows[2].description === 'line one\nline two',
  'Shared CSV reader handles BOM, CRLF, escaped quotes, commas, and quoted newlines');

for (const relative of [
  'outputs/maintenance_demo.sqlite',
  'outputs/maintenance_dashboard.html',
  `outputs/mbr_${month}.md`,
  `outputs/mbr_${month}.json`,
  'outputs/scenario_analysis.md',
  'outputs/scenario_analysis.json',
]) check(fs.existsSync(path.join(root, relative)), `Output exists: ${relative}`);

if (!fs.existsSync(dbPath)) {
  console.error('Cannot continue verification: database is missing. Run run_demo.ps1 -Demo verify.');
  process.exit(1);
}

const db = new DatabaseSync(dbPath);
const expectedCounts = {
  assets: 40,
  work_orders: 650,
  pm_schedule: 240,
  downtime_events: 180,
  migration_source_work_orders: 180,
  migration_target_work_orders: 180,
};
for (const [table, expected] of Object.entries(expectedCounts)) {
  const actual = db.prepare(`SELECT COUNT(*) AS n FROM "${table}"`).get().n;
  check(actual === expected, `${table} row count is ${expected} (found ${actual})`);
}

const qualitySql = [
  ['duplicate work-order IDs', `SELECT COUNT(*) AS n FROM (SELECT work_order_id FROM work_orders GROUP BY work_order_id HAVING COUNT(*) > 1)`],
  ['work orders with missing assets', `SELECT COUNT(*) AS n FROM work_orders w LEFT JOIN assets a USING(asset_id) WHERE a.asset_id IS NULL`],
  ['work-order finish dates before report dates', `SELECT COUNT(*) AS n FROM work_orders WHERE actual_finish_date <> '' AND actual_finish_date < reported_date`],
  ['PM rows with missing assets', `SELECT COUNT(*) AS n FROM pm_schedule p LEFT JOIN assets a USING(asset_id) WHERE a.asset_id IS NULL`],
  ['downtime events with missing work orders', `SELECT COUNT(*) AS n FROM downtime_events d LEFT JOIN work_orders w USING(work_order_id) WHERE w.work_order_id IS NULL`],
  ['duplicate source migration IDs', `SELECT COUNT(*) AS n FROM (SELECT work_order_id FROM migration_source_work_orders GROUP BY work_order_id HAVING COUNT(*) > 1)`],
  ['duplicate target migration IDs', `SELECT COUNT(*) AS n FROM (SELECT work_order_id FROM migration_target_work_orders GROUP BY work_order_id HAVING COUNT(*) > 1)`],
];
for (const [label, sql] of qualitySql) {
  const count = db.prepare(sql).get().n;
  check(count === 0, `${label}: ${count} exceptions`);
}

const recon = db.prepare(`
  SELECT
    (SELECT COUNT(*) FROM migration_source_work_orders) AS source_rows,
    (SELECT COUNT(*) FROM migration_target_work_orders) AS target_rows,
    (SELECT COUNT(*) FROM migration_source_work_orders s LEFT JOIN migration_target_work_orders t USING(work_order_id) WHERE t.work_order_id IS NULL) AS source_only,
    (SELECT COUNT(*) FROM migration_target_work_orders t LEFT JOIN migration_source_work_orders s USING(work_order_id) WHERE s.work_order_id IS NULL) AS target_only,
    (SELECT COUNT(*) FROM migration_source_work_orders s JOIN migration_target_work_orders t USING(work_order_id)) AS matched_keys
`).get();
check(recon.source_rows === 180 && recon.target_rows === 180 && recon.source_only === 1 && recon.target_only === 1 && recon.matched_keys === 179,
  `Migration key totals match the teaching fixture (${recon.source_rows}/${recon.target_rows}; ${recon.source_only} source-only; ${recon.target_only} target-only; ${recon.matched_keys} matched)`);
const fieldDiffs = db.prepare(`
  SELECT
    SUM(CASE WHEN COALESCE(s.status,'')<>COALESCE(t.status,'') THEN 1 ELSE 0 END) AS status_mismatches,
    SUM(CASE WHEN ABS(CAST(s.actual_cost AS REAL)-CAST(t.actual_cost AS REAL))>0.005 THEN 1 ELSE 0 END) AS cost_mismatches,
    SUM(CASE WHEN COALESCE(s.asset_id,'')<>COALESCE(t.asset_id,'') THEN 1 ELSE 0 END) AS asset_mismatches,
    SUM(CASE WHEN COALESCE(s.status,'')<>COALESCE(t.status,'') OR ABS(CAST(s.actual_cost AS REAL)-CAST(t.actual_cost AS REAL))>0.005 OR COALESCE(s.asset_id,'')<>COALESCE(t.asset_id,'') THEN 1 ELSE 0 END) AS exception_rows
  FROM migration_source_work_orders s JOIN migration_target_work_orders t USING(work_order_id)
`).get();
check(fieldDiffs.status_mismatches === 2 && fieldDiffs.cost_mismatches === 4 && fieldDiffs.asset_mismatches === 0 && fieldDiffs.exception_rows === 6,
  `Migration field differences match fixture (status ${fieldDiffs.status_mismatches}, cost ${fieldDiffs.cost_mismatches}, asset ${fieldDiffs.asset_mismatches}, rows ${fieldDiffs.exception_rows})`);

const dashboard = fs.readFileSync(path.join(root, 'outputs', 'maintenance_dashboard.html'), 'utf8');
check(dashboard.includes('SIMULATED DATA · PERSONAL PROJECT'), 'Dashboard carries simulated-data label');
check(dashboard.includes('Unplanned downtime by asset'), 'Dashboard labels its unplanned downtime visual');

const mbr = JSON.parse(fs.readFileSync(path.join(root, 'outputs', `mbr_${month}.json`), 'utf8'));
const monthStart = `${month}-01`;
const nextMonth = new Date(Date.UTC(2025, Number(month.slice(5, 7)), 1)).toISOString().slice(0, 10);
const actualDowntime = db.prepare(`SELECT ROUND(SUM(CAST(downtime_hours AS REAL)),1) AS total,
  ROUND(SUM(CASE WHEN reason <> 'Planned' AND reason <> '' THEN CAST(downtime_hours AS REAL) ELSE 0 END),1) AS unplanned,
  SUM(CASE WHEN reason = '' THEN 1 ELSE 0 END) AS unclassified
  FROM downtime_events WHERE event_date >= ? AND event_date < ?`).get(monthStart, nextMonth);
check(mbr.simulated_data === true, 'MBR labels the data as simulated');
if (month === '2025-12') {
  check(mbr.backlog_snapshot_date === '2025-12-31', 'December MBR identifies the backlog snapshot date');
} else {
  check(mbr.backlog_snapshot_date === null && mbr.open_work_orders === null && mbr.overdue_open_work_orders === null,
    'Historical backlog is withheld when there is no status history');
}
check(mbr.total_downtime_hours === actualDowntime.total && mbr.unplanned_downtime_hours === actualDowntime.unplanned && mbr.unclassified_downtime_events === actualDowntime.unclassified,
  'MBR downtime totals agree with the database definitions');

const scenario = JSON.parse(fs.readFileSync(path.join(root, 'outputs', 'scenario_analysis.json'), 'utf8'));
check(scenario.simulated_data === true && scenario.scenarios.length === 3, 'Scenario output contains three clearly simulated options');
check(scenario.scenarios.every(option => option.central_modeled_avoidance >= 0 && option.low_modeled_avoidance <= option.central_modeled_avoidance && option.central_modeled_avoidance <= option.high_modeled_avoidance),
  'Scenario sensitivity values are ordered low ≤ central ≤ high');
check(scenario.scenarios.every(option => option.within_budget === (option.investment_cost <= scenario.available_budget)),
  'Scenario budget flags match cost and assumed budget');

db.close();
if (failures.length) {
  console.error('\nFAILED checks:');
  for (const failure of failures) console.error(`FAIL  ${failure}`);
  process.exit(1);
}
console.log('\nAll portfolio verification checks passed. These checks validate the synthetic demo only; they do not establish production readiness.');

