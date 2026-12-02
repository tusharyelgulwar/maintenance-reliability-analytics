import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseCsvObjects } from './lib/csv.mjs';

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dataDirectory = path.join(projectRoot, 'data');
const outputDirectory = path.join(projectRoot, 'outputs');
const webDirectory = path.join(projectRoot, 'web');

fs.mkdirSync(outputDirectory, { recursive: true });

function readCsv(filename) {
  const file = path.join(dataDirectory, filename);
  return parseCsvObjects(fs.readFileSync(file, 'utf8'));
}

const dashboardData = {
  assets: readCsv('assets.csv'),
  workOrders: readCsv('work_orders.csv'),
  pmSchedule: readCsv('pm_schedule.csv'),
  downtimeEvents: readCsv('downtime_events.csv'),
};

// Escape '<' so a data value cannot accidentally close the inline script tag.
const embeddedData = JSON.stringify(dashboardData).replace(/</g, '\\u003c');
const template = fs.readFileSync(path.join(webDirectory, 'dashboard-template.html'), 'utf8');
const stylesheet = fs.readFileSync(path.join(webDirectory, 'dashboard.css'), 'utf8');
const dashboardApp = fs.readFileSync(path.join(webDirectory, 'dashboard.js'), 'utf8');

const html = template
  .replace('<!-- STYLESHEET -->', `<style>\n${stylesheet}\n</style>`)
  .replace('/* DASHBOARD_DATA */', `const D = ${embeddedData};`)
  .replace('/* DASHBOARD_APP */', dashboardApp);

const outputFile = path.join(outputDirectory, 'maintenance_dashboard.html');
fs.writeFileSync(outputFile, html, 'utf8');

// Keep a root entry page for static hosting on GitHub Pages.
const siteEntryFile = path.join(projectRoot, 'index.html');
fs.copyFileSync(outputFile, siteEntryFile);

console.log(`Wrote ${outputFile} and ${siteEntryFile} (${fs.statSync(outputFile).size} bytes)`);

