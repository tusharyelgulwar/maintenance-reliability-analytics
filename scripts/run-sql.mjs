import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DatabaseSync } from 'node:sqlite';

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const databasePath = path.join(projectRoot, 'outputs', 'maintenance_demo.sqlite');
const queryType = process.argv[2];
const queryFiles = {
  quality: '01_data_quality.sql',
  reconcile: '02_migration_reconciliation.sql',
};

if (!fs.existsSync(databasePath)) {
  console.error('Run setup first: npm run setup');
  process.exit(1);
}

const queryFile = queryFiles[queryType];
if (!queryFile) {
  console.error('Usage: node scripts/run-sql.mjs quality|reconcile');
  process.exit(2);
}

const queryPath = path.join(projectRoot, 'sql', queryFile);
const source = fs.readFileSync(queryPath, 'utf8');
const sql = source
  .split(/\r?\n/)
  .filter((line) => !line.trim().startsWith('--'))
  .join('\n');
const statements = sql.split(';').map((statement) => statement.trim()).filter(Boolean);
const database = new DatabaseSync(databasePath);

try {
  for (const statement of statements) {
    const query = database.prepare(statement);
    if (query.columns().length) {
      console.table(query.all());
    } else {
      query.run();
    }
  }
} finally {
  database.close();
}

