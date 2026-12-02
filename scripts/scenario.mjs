import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseCsvObjects } from './lib/csv.mjs';

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dataDirectory = path.join(projectRoot, 'data');
const outputDirectory = path.join(projectRoot, 'outputs');
fs.mkdirSync(outputDirectory, { recursive: true });

function readJson(filename) {
  return JSON.parse(fs.readFileSync(path.join(dataDirectory, filename), 'utf8'));
}

function readCsv(filename) {
  return parseCsvObjects(fs.readFileSync(path.join(dataDirectory, filename), 'utf8'));
}

function roundCurrency(value) {
  return Math.round(value * 100) / 100;
}

const assumptions = readJson('scenario_assumptions.json');
if (assumptions.simulated_data !== true) {
  throw new Error('Scenario assumptions must be labeled simulated.');
}

const assets = readCsv('assets.csv');
const downtimeEvents = readCsv('downtime_events.csv');
const assetById = new Map(assets.map((asset) => [asset.asset_id, asset]));
const eventsThroughAsOfDate = downtimeEvents.filter(
  (event) => event.event_date <= assumptions.as_of_date,
);
const qualifyingEvents = eventsThroughAsOfDate.filter(
  (event) => event.reason && event.reason !== 'Planned',
);
const unknownAssets = qualifyingEvents.filter((event) => !assetById.has(event.asset_id));

if (unknownAssets.length) {
  throw new Error(`Scenario has ${unknownAssets.length} downtime events with unknown assets.`);
}

const hoursByCriticality = { A: 0, B: 0, C: 0 };
for (const event of qualifyingEvents) {
  const criticality = assetById.get(event.asset_id).criticality;
  if (!(criticality in hoursByCriticality)) {
    throw new Error(`Unexpected criticality '${criticality}' for ${event.asset_id}.`);
  }
  hoursByCriticality[criticality] += Number(event.downtime_hours);
}

const exposureByCriticality = Object.fromEntries(
  Object.entries(hoursByCriticality).map(([level, hours]) => [
    level,
    roundCurrency(
      hours
      * assumptions.criticality_multiplier[level]
      * assumptions.assumed_cost_per_downtime_hour,
    ),
  ]),
);
const baselineExposure = Object.values(exposureByCriticality)
  .reduce((sum, value) => sum + value, 0);

const scenarios = assumptions.actions.map((action) => {
  const modeledAvoidance = baselineExposure
    * action.assumed_exposure_reduction_pct
    * action.assumed_realization_factor;

  return {
    id: action.id,
    name: action.name,
    investment_cost: action.investment_cost,
    within_budget: action.investment_cost <= assumptions.available_budget,
    assumed_exposure_reduction_pct: action.assumed_exposure_reduction_pct,
    assumed_realization_factor: action.assumed_realization_factor,
    low_modeled_avoidance: roundCurrency(
      modeledAvoidance * assumptions.sensitivity_factors.low,
    ),
    central_modeled_avoidance: roundCurrency(modeledAvoidance),
    high_modeled_avoidance: roundCurrency(
      modeledAvoidance * assumptions.sensitivity_factors.high,
    ),
    central_net_proxy_after_cost: roundCurrency(modeledAvoidance - action.investment_cost),
  };
}).sort((left, right) => right.central_net_proxy_after_cost - left.central_net_proxy_after_cost);

const result = {
  simulated_data: true,
  interpretation: 'Illustrative decision proxy only. Not realized savings, a forecast, a business case, or an approved financial measure.',
  as_of_date: assumptions.as_of_date,
  currency: assumptions.currency,
  qualifying_unplanned_events: qualifyingEvents.length,
  unclassified_events_excluded: eventsThroughAsOfDate.filter((event) => !event.reason).length,
  planned_events_excluded: eventsThroughAsOfDate.filter((event) => event.reason === 'Planned').length,
  assumed_cost_per_downtime_hour: assumptions.assumed_cost_per_downtime_hour,
  criticality_multiplier: assumptions.criticality_multiplier,
  available_budget: assumptions.available_budget,
  unplanned_hours_by_criticality: Object.fromEntries(
    Object.entries(hoursByCriticality).map(([level, hours]) => [level, Math.round(hours * 10) / 10]),
  ),
  weighted_exposure_proxy_by_criticality: exposureByCriticality,
  baseline_weighted_exposure_proxy: roundCurrency(baselineExposure),
  sensitivity_factors: assumptions.sensitivity_factors,
  scenarios,
};

function money(value) {
  return `${assumptions.currency} ${value.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

const reportLines = [
  '# Maintenance action scenario comparison',
  '',
  '**SIMULATED ASSUMPTIONS — personal project.**',
  '',
  '> Illustrative decision proxy only. Not realized savings, a forecast, an approved business case, or a spending recommendation.',
  '',
  `As-of date: ${assumptions.as_of_date}. The baseline uses known non-planned downtime only; ${result.unclassified_events_excluded} events with blank reasons and ${result.planned_events_excluded} planned events are excluded.`,
  '',
  `Assumed cost per downtime hour: ${money(assumptions.assumed_cost_per_downtime_hour)}. Available budget assumption: ${money(assumptions.available_budget)}.`,
  '',
  `Criticality-weighted baseline exposure proxy: ${money(result.baseline_weighted_exposure_proxy)}. This is a modeled exposure value, not a booked loss.`,
  '',
  'The calculation applies the visible cost-per-hour and criticality assumptions to simulated unplanned downtime. Reduction and realization factors are assumptions, not measured intervention performance.',
  '',
  '| Action scenario | Cost | Within budget | Assumed reduction | Assumed realization | Low proxy | Central proxy | High proxy | Central net proxy after cost |',
  '|---|---:|:---:|---:|---:|---:|---:|---:|---:|',
  ...scenarios.map((scenario) =>
    `| ${scenario.name} | ${money(scenario.investment_cost)} | ${scenario.within_budget ? 'Yes' : 'No'} | ${(scenario.assumed_exposure_reduction_pct * 100).toFixed(0)}% | ${(scenario.assumed_realization_factor * 100).toFixed(0)}% | ${money(scenario.low_modeled_avoidance)} | ${money(scenario.central_modeled_avoidance)} | ${money(scenario.high_modeled_avoidance)} | ${money(scenario.central_net_proxy_after_cost)} |`),
  '',
  '## Assumptions to validate before using this approach',
  '',
  '- Confirm downtime classification, cost per hour, criticality weights, intervention costs, reduction, realization, budget, and time horizon with accountable owners.',
  '- Replace the sample with an approved source and validate the baseline period.',
  '- Treat sensitivity ranges as scenario bounds, not statistical confidence intervals.',
  '- Do not report the proxy as realized or forecast savings.',
];

const markdownPath = path.join(outputDirectory, 'scenario_analysis.md');
const jsonPath = path.join(outputDirectory, 'scenario_analysis.json');
fs.writeFileSync(jsonPath, `${JSON.stringify(result, null, 2)}\n`);
fs.writeFileSync(markdownPath, `${reportLines.join('\n')}\n`);
console.log(`Wrote ${markdownPath} and ${jsonPath}`);

