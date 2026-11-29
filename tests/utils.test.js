import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { calculateMetrics, matchesReference } from '../src/utils/metrics.js';
import { ALL, filterTransactions, getUniqueValues, sortTransactions } from '../src/utils/transactions.js';
import { formatCurrency, formatDate, formatRange, getDateRange } from '../src/utils/format.js';

const read = (f) => JSON.parse(readFileSync(new URL(`../public/${f}`, import.meta.url), 'utf8'));
const data = read('transactions.json');
const reference = read('summary_reference.json');

test('source has 96 unique transaction ids', () => {
  assert.equal(data.length, 96);
  assert.equal(new Set(data.map((t) => t.transaction_id)).size, 96);
});

test('every row satisfies total_inr = quantity x unit_price_inr', () => {
  assert.ok(data.every((t) => t.total_inr === t.quantity * t.unit_price_inr));
});

test('metrics are calculated from Completed rows only and match the reference summary', () => {
  const m = calculateMetrics(data);
  assert.equal(m.grossSales, 67006);
  assert.equal(m.completedOrders, 67);
  assert.equal(m.unitsSold, 134);
  assert.equal(Math.round(m.averageOrderValue * 100) / 100, 1000.09);
  assert.deepEqual(matchesReference(m, reference), {
    grossSales: true, completedOrders: true, averageOrderValue: true, unitsSold: true,
  });
});

test('metrics handle empty input without dividing by zero', () => {
  assert.deepEqual(calculateMetrics([]), { grossSales: 0, completedOrders: 0, averageOrderValue: 0, unitsSold: 0 });
});

test('status and channel filters match the reference counts', () => {
  assert.equal(filterTransactions(data, { status: 'Completed' }).length, reference.completed_orders);
  assert.equal(filterTransactions(data, { status: 'Pending' }).length, reference.pending_orders);
  assert.equal(filterTransactions(data, { status: 'Refunded' }).length, reference.refunded_orders);
  for (const channel of getUniqueValues(data, 'channel')) {
    assert.equal(filterTransactions(data, { channel }).length, data.filter((t) => t.channel === channel).length);
  }
});

test('filters combine by intersection and can return an empty result', () => {
  const both = filterTransactions(data, { status: 'Completed', channel: 'Retail' });
  assert.ok(both.every((t) => t.status === 'Completed' && t.channel === 'Retail'));
  assert.equal(filterTransactions(data, { query: 'no-such-product' }).length, 0);
  assert.equal(filterTransactions(data, { status: ALL }).length, 96);
});

test('amount sort is numeric in both directions', () => {
  const asc = sortTransactions(data, { key: 'total_inr', direction: 'asc' }).map((t) => t.total_inr);
  const desc = sortTransactions(data, { key: 'total_inr', direction: 'desc' }).map((t) => t.total_inr);
  assert.deepEqual(asc, [...asc].sort((a, b) => a - b));
  assert.deepEqual(desc, [...desc].sort((a, b) => b - a));
});

test('date sort works in both directions and is stable for ties', () => {
  const asc = sortTransactions(data, { key: 'order_date', direction: 'asc' });
  const desc = sortTransactions(data, { key: 'order_date', direction: 'desc' });
  assert.ok(asc.every((t, i) => i === 0 || asc[i - 1].order_date <= t.order_date));
  assert.ok(desc.every((t, i) => i === 0 || desc[i - 1].order_date >= t.order_date));
  // ties keep source order in either direction
  for (const sorted of [asc, desc]) {
    for (let i = 1; i < sorted.length; i++) {
      if (sorted[i - 1].order_date === sorted[i].order_date) {
        assert.ok(data.indexOf(sorted[i - 1]) < data.indexOf(sorted[i]));
      }
    }
  }
});

test('sorting does not mutate its input', () => {
  const copy = [...data];
  sortTransactions(data, { key: 'total_inr', direction: 'desc' });
  assert.deepEqual(data, copy);
});

test('currency uses Indian grouping and the rupee sign', () => {
  assert.equal(formatCurrency(67006), '₹67,006');
  assert.equal(formatCurrency(1000.0895522388059, { decimals: true }), '₹1,000.09');
  assert.equal(formatCurrency(1234567), '₹12,34,567');
});

test('date range and labels derive from the data', () => {
  const range = getDateRange(data);
  assert.deepEqual(range, { start: '2026-08-01', end: '2026-11-18' });
  assert.equal(formatRange(range, 'long'), 'August — November 2026');
  assert.equal(formatRange(range, 'short'), 'Aug - Nov 2026');
  assert.equal(formatDate('2026-08-01'), '1 Aug 2026');
});

test('September is abbreviated "Sep" like the other months', () => {
  assert.equal(formatDate('2026-09-01'), '1 Sep 2026');
});

import { summarizeProducts, sumBy, countBy, filterByCategory } from '../src/utils/summaries.js';

test('product summary: 8 SKUs, Completed-only totals reconcile with the metric totals', () => {
  const products = summarizeProducts(data);
  assert.equal(products.length, 8);
  assert.equal(products.reduce((s, p) => s + p.revenue, 0), 67006);
  assert.equal(products.reduce((s, p) => s + p.units, 0), 134);
  assert.equal(products.reduce((s, p) => s + p.orders, 0), 67);
  assert.equal(products.reduce((s, p) => s + p.allOrders, 0), 96);
});

test('grouped revenue (channel/region/category/month) reconciles with gross sales and is sorted', () => {
  for (const keyFn of [(t) => t.channel, (t) => t.region, (t) => t.category, (t) => t.order_date.slice(0, 7)]) {
    const groups = sumBy(data, keyFn);
    assert.equal(groups.reduce((s, g) => s + g.value, 0), 67006);
    assert.ok(groups.every((g, i) => i === 0 || groups[i - 1].value >= g.value));
  }
  assert.equal(sumBy(data, (t) => t.sku, 'quantity').reduce((s, g) => s + g.value, 0), 134);
});

test('status counts cover all 96 rows; category filter works', () => {
  const status = Object.fromEntries(countBy(data, 'status').map((s) => [s.label, s.value]));
  assert.deepEqual(status, { Completed: 67, Pending: 20, Refunded: 9 });
  const products = summarizeProducts(data);
  assert.ok(filterByCategory(products, 'Skincare').every((p) => p.category === 'Skincare'));
  assert.equal(filterByCategory(products, 'All').length, 8);
});

import { buildSeries, computeDelta, filterByPeriod, getPeriodOptions, KPI_METRICS, valueByStatusPerMonth, monthLabel } from '../src/utils/analytics.js';
import { toCsv } from '../src/utils/csv.js';

test('period options come from the data and month filters partition the rows', () => {
  const options = getPeriodOptions(data);
  assert.deepEqual(options.map((o) => o.value), ['all', '2026-08', '2026-09', '2026-10', '2026-11']);
  assert.equal(options[0].label, 'Aug - Nov 2026');
  const months = options.slice(1).map((o) => filterByPeriod(data, o.value));
  assert.equal(months.reduce((n, rows) => n + rows.length, 0), 96);
  assert.equal(filterByPeriod(data, 'all').length, 96);
  assert.equal(calculateMetrics(filterByPeriod(data, '2026-10')).grossSales, 16547);
});

test('weekly and monthly series reconcile with the metric totals for every metric', () => {
  for (const granularity of ['week', 'month']) {
    assert.equal(buildSeries(data, granularity, 'revenue').reduce((s, p) => s + p.value, 0), 67006);
    assert.equal(buildSeries(data, granularity, 'orders').reduce((s, p) => s + p.value, 0), 67);
    assert.equal(buildSeries(data, granularity, 'units').reduce((s, p) => s + p.value, 0), 134);
  }
  const months = buildSeries(data, 'month', 'revenue');
  assert.deepEqual(months.map((m) => m.label), ['Aug', 'Sep', 'Oct', 'Nov']);
  assert.ok(buildSeries(data, 'week', 'revenue').every((p, i, a) => i === 0 || a[i - 1].key < p.key));
});

test('status value per month covers every order value', () => {
  const rows = valueByStatusPerMonth(data);
  assert.equal(rows.reduce((s, m) => s + m.Completed + m.Pending + m.Refunded, 0), data.reduce((s, t) => s + t.total_inr, 0));
  assert.equal(rows.reduce((s, m) => s + m.Completed, 0), 67006);
});

test('period-over-period delta: all = last full month vs previous; partial month uses the same days', () => {
  const all = computeDelta(data, 'all', KPI_METRICS.grossSales);
  assert.equal(all.label, 'Oct vs Sep');
  const sep = calculateMetrics(filterByPeriod(data, '2026-09')).grossSales;
  assert.ok(Math.abs(all.pct - ((16547 - sep) / sep) * 100) < 1e-9);

  const nov = computeDelta(data, '2026-11', KPI_METRICS.grossSales);
  assert.match(nov.label, /vs Oct \(days 1–18\)/);
  const octSameDays = data.filter((t) => t.order_date.startsWith('2026-10') && Number(t.order_date.slice(8)) <= 18);
  const base = calculateMetrics(octSameDays).grossSales;
  assert.ok(Math.abs(nov.pct - ((7793 - base) / base) * 100) < 1e-9);

  assert.equal(computeDelta(data, '2026-08', KPI_METRICS.grossSales), null); // no earlier month in the data
  assert.equal(computeDelta([], 'all', KPI_METRICS.grossSales), null);
});

test('month labels', () => {
  assert.equal(monthLabel('2026-09'), 'September 2026');
  assert.equal(monthLabel('2026-09', 'short'), 'Sep');
});

test('CSV output quotes commas, quotes and newlines and uses CRLF rows', () => {
  const csv = toCsv([{ a: 'x,y', b: 'say "hi"', c: 'line\nbreak', d: 5 }], [
    { key: 'a', label: 'A' }, { key: 'b', label: 'B' }, { key: 'c', label: 'C' }, { key: 'd', label: 'D' },
  ]);
  assert.equal(csv, 'A,B,C,D\r\n"x,y","say ""hi""","line\nbreak",5');
});

test('CSV export of the real data has one row per transaction plus a header', () => {
  const csv = toCsv(data, [{ key: 'transaction_id', label: 'Order ID' }, { key: 'total_inr', label: 'Total' }]);
  assert.equal(csv.split('\r\n').length, 97);
});
