import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DatabaseSync } from 'node:sqlite';
import { parseCsvRows } from './lib/csv.mjs';

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dataDirectory = path.join(projectRoot, 'data');
const outputDirectory = path.join(projectRoot, 'outputs');
const databasePath = path.join(outputDirectory, 'maintenance_demo.sqlite');

const tables = {
  assets: 'assets.csv',
  work_orders: 'work_orders.csv',
  pm_schedule: 'pm_schedule.csv',
  downtime_events: 'downtime_events.csv',
  migration_source_work_orders: 'migration_source_work_orders.csv',
  migration_target_work_orders: 'migration_target_work_orders.csv',
};

fs.mkdirSync(outputDirectory, { recursive: true });
const database = new DatabaseSync(databasePath);

try {
  for (const [tableName, filename] of Object.entries(tables)) {
    const filePath = path.join(dataDirectory, filename);
    const rows = parseCsvRows(fs.readFileSync(filePath, 'utf8'));
    const headers = rows[0];

    if (!headers?.length) {
      throw new Error(`${filename} is empty or has no header row.`);
    }

    const quotedHeaders = headers.map((header) => `"${header.replaceAll('"', '""')}"`);
    database.exec(`
      DROP TABLE IF EXISTS "${tableName}";
      CREATE TABLE "${tableName}" (${quotedHeaders.map((header) => `${header} TEXT`).join(', ')});
    `);

    const placeholders = headers.map(() => '?').join(', ');
    const insert = database.prepare(`INSERT INTO "${tableName}" VALUES (${placeholders})`);

    for (const [index, row] of rows.slice(1).entries()) {
      if (row.length !== headers.length) {
        throw new Error(
          `${filename} row ${index + 2} has ${row.length} values; expected ${headers.length}.`,
        );
      }
      insert.run(...row);
    }

    console.log(`${tableName}: ${rows.length - 1} rows`);
  }

  database.exec(`
    CREATE INDEX IF NOT EXISTS ix_wo_asset ON work_orders(asset_id);
    CREATE INDEX IF NOT EXISTS ix_pm_asset ON pm_schedule(asset_id);
    CREATE INDEX IF NOT EXISTS ix_dt_asset ON downtime_events(asset_id);
    CREATE INDEX IF NOT EXISTS ix_src_key ON migration_source_work_orders(work_order_id);
    CREATE INDEX IF NOT EXISTS ix_tgt_key ON migration_target_work_orders(work_order_id);
  `);
} finally {
  database.close();
}

console.log(`Database ready: ${databasePath}`);

