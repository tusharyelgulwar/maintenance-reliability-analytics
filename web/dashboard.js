const $ = (id) => document.getElementById(id);
const months = Array.from({ length: 12 }, (_, index) => `2025-${String(index + 1).padStart(2, '0')}`);
const snapshotDate = '2025-12-31';

function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, (character) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  })[character]);
}

function addOptions(element, values, allLabel) {
  const options = values
    .map((value) => `<option value="${escapeHtml(value)}">${escapeHtml(value)}</option>`)
    .join('');
  element.innerHTML = `<option value="">${allLabel}</option>${options}`;
}

function monthEndExclusive(month) {
  const [year, number] = month.split('-').map(Number);
  return new Date(Date.UTC(year, number, 1)).toISOString().slice(0, 10);
}

function renderBars(elementId, rows, { suffix = '', color = '', maxValue = null } = {}) {
  const element = $(elementId);
  if (!rows.length) {
    element.innerHTML = '<div class="empty">No records for the selected filters.</div>';
    return;
  }

  const scale = maxValue ?? Math.max(1, ...rows.map(({ value }) => value));
  element.innerHTML = rows.map(({ label, value }) => `
    <div class="barrow">
      <span class="barlabel" title="${escapeHtml(label)}">${escapeHtml(label)}</span>
      <div class="track"><div class="fill ${color}" style="width:${Math.max(1, value / scale * 100)}%"></div></div>
      <span class="barvalue">${escapeHtml(value)}${escapeHtml(suffix)}</span>
    </div>
  `).join('');
}

function getFilteredRows() {
  const selectedSite = $('site').value;
  const selectedDepartment = $('department').value;
  const assets = D.assets.filter((asset) =>
    (!selectedSite || asset.site === selectedSite)
    && (!selectedDepartment || asset.department === selectedDepartment));
  const assetIds = new Set(assets.map(({ asset_id }) => asset_id));

  return {
    workOrders: D.workOrders.filter(({ asset_id }) => assetIds.has(asset_id)),
    pmSchedule: D.pmSchedule.filter(({ asset_id }) => assetIds.has(asset_id)),
    downtimeEvents: D.downtimeEvents.filter(({ asset_id }) => assetIds.has(asset_id)),
  };
}

function renderCards({ month, workOrders, pmSchedule, downtimeEvents }) {
  const periodStart = `${month}-01`;
  const periodEnd = monthEndExclusive(month);
  const duePm = pmSchedule.filter(({ due_date }) => due_date >= periodStart && due_date < periodEnd);
  const onTimePm = duePm.filter(({ completed_date, due_date }) => completed_date && completed_date <= due_date);
  const openOrders = workOrders.filter(({ status, reported_date }) =>
    !['COMP', 'CAN'].includes(status) && reported_date <= snapshotDate);
  const overdueOrders = openOrders.filter(({ target_finish_date }) =>
    target_finish_date && target_finish_date < snapshotDate);
  const completedOrders = workOrders.filter(({ status, actual_finish_date }) =>
    status === 'COMP' && actual_finish_date >= periodStart && actual_finish_date < periodEnd);
  const periodDowntime = downtimeEvents.filter(({ event_date }) =>
    event_date >= periodStart && event_date < periodEnd);
  const unplannedDowntime = periodDowntime.filter(({ reason }) => reason && reason !== 'Planned');
  const totalHours = periodDowntime.reduce((sum, row) => sum + Number(row.downtime_hours), 0);
  const unplannedHours = unplannedDowntime.reduce((sum, row) => sum + Number(row.downtime_hours), 0);
  const compliance = duePm.length ? `${(onTimePm.length / duePm.length * 100).toFixed(1)}%` : '—';

  const cards = [
    ['PM compliance', compliance, `${onTimePm.length} of ${duePm.length} due PMs on time`, 'good'],
    ['Open work orders', openOrders.length, 'Dec 31 snapshot', 'warn'],
    ['Overdue work orders', overdueOrders.length, 'Dec 31 snapshot', 'risk'],
    ['Total downtime', `${totalHours.toFixed(1)} h`, `${month} · planned + unplanned`, 'warn'],
    ['Unplanned downtime', `${unplannedHours.toFixed(1)} h`, `${month} · known non-planned reason`, 'risk'],
    ['Work orders completed', completedOrders.length, `${month} completion date`, 'good'],
  ];

  $('cards').innerHTML = cards.map(([label, value, note, tone]) => `
    <article class="card ${tone}">
      <div class="label">${label}</div>
      <div class="value">${value}</div>
      <div class="sub">${note}</div>
    </article>
  `).join('');

  return { periodStart, periodEnd, duePm, onTimePm, openOrders, overdueOrders, periodDowntime, unplannedDowntime };
}

function renderPmTrend(pmSchedule) {
  const trend = months.map((month) => {
    const start = `${month}-01`;
    const end = monthEndExclusive(month);
    const due = pmSchedule.filter(({ due_date }) => due_date >= start && due_date < end);
    const onTime = due.filter(({ completed_date, due_date }) => completed_date && completed_date <= due_date);
    return { label: month.slice(5), value: due.length ? Math.round(onTime.length / due.length * 100) : 0 };
  });
  renderBars('pmBars', trend, { suffix: '%', color: 'teal', maxValue: 100 });
}

function renderBacklog(openOrders) {
  const aging = { '0–30': 0, '31–60': 0, '61–90': 0, '90+': 0 };
  const byDepartment = {};

  for (const order of openOrders) {
    const ageDays = Math.floor((Date.parse(snapshotDate) - Date.parse(order.reported_date)) / 86400000);
    const bucket = ageDays <= 30 ? '0–30' : ageDays <= 60 ? '31–60' : ageDays <= 90 ? '61–90' : '90+';
    aging[bucket] += 1;
    byDepartment[order.department] = (byDepartment[order.department] ?? 0) + 1;
  }

  renderBars('agingBars', Object.entries(aging).map(([label, value]) => ({ label, value })), { color: 'amber' });
  renderBars(
    'deptBars',
    Object.entries(byDepartment)
      .sort((left, right) => right[1] - left[1])
      .map(([label, value]) => ({ label, value })),
    { color: 'red' },
  );
}

function renderDowntime(events) {
  const hoursByAsset = {};
  for (const event of events) {
    hoursByAsset[event.asset_id] = (hoursByAsset[event.asset_id] ?? 0) + Number(event.downtime_hours);
  }

  const rows = Object.entries(hoursByAsset)
    .sort((left, right) => right[1] - left[1])
    .slice(0, 8)
    .map(([label, value]) => ({ label, value: Number(value.toFixed(1)) }));
  renderBars('downBars', rows, { suffix: ' h', color: 'teal' });
}

function renderOverdueTable(overdueOrders) {
  const rows = overdueOrders
    .sort((left, right) => Number(left.priority) - Number(right.priority)
      || left.target_finish_date.localeCompare(right.target_finish_date))
    .slice(0, 15);

  $('overdueRows').innerHTML = rows.length
    ? rows.map((order) => {
      const age = Math.floor((Date.parse(snapshotDate) - Date.parse(order.reported_date)) / 86400000);
      return `<tr>
        <td>${escapeHtml(order.work_order_id)}</td>
        <td>${escapeHtml(order.asset_id)}</td>
        <td>${escapeHtml(order.department)}</td>
        <td><span class="pill">P${escapeHtml(order.priority)}</span></td>
        <td>${age} d</td>
        <td>${escapeHtml(order.target_finish_date)}</td>
        <td>${escapeHtml(order.status)}</td>
      </tr>`;
    }).join('')
    : '<tr><td colspan="7">No overdue work orders for these filters.</td></tr>';
}

function render() {
  const month = $('month').value || '2025-12';
  const filtered = getFilteredRows();
  const summary = renderCards({ month, ...filtered });
  renderPmTrend(filtered.pmSchedule);
  renderBacklog(summary.openOrders);
  renderDowntime(summary.unplannedDowntime);
  renderOverdueTable(summary.overdueOrders);
}

addOptions($('site'), [...new Set(D.assets.map(({ site }) => site))].sort(), 'All sites');
addOptions($('department'), [...new Set(D.assets.map(({ department }) => department))].sort(), 'All departments');
addOptions($('month'), months, 'Select month');
$('month').value = '2025-12';

for (const filterId of ['site', 'department', 'month']) {
  $(filterId).addEventListener('change', render);
}

render();

