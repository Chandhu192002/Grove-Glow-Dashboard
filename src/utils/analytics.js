// Period filtering, time series and period-over-period deltas. Revenue/orders/units always count
// Completed rows only (same basis as the metric cards).
import { calculateMetrics } from './metrics.js';
import { formatRange, getDateRange } from './format.js';

const MONTHS_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const MONTHS_LONG = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

export const monthKey = (iso) => iso.slice(0, 7);

export function monthLabel(key, style = 'long') {
  const [year, month] = key.split('-').map(Number);
  return style === 'long' ? `${MONTHS_LONG[month - 1]} ${year}` : MONTHS_SHORT[month - 1];
}

export function getPeriodOptions(transactions) {
  const range = getDateRange(transactions);
  if (!range) return [{ value: 'all', label: 'All time' }];
  const months = [...new Set(transactions.map((t) => monthKey(t.order_date)))].sort();
  return [
    { value: 'all', label: formatRange(range, 'short') },
    ...months.map((m) => ({ value: m, label: monthLabel(m) })),
  ];
}

export function filterByPeriod(transactions, period) {
  return period === 'all' ? transactions : transactions.filter((t) => monthKey(t.order_date) === period);
}

function weekStart(iso) {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7)); // back to Monday
  return d.toISOString().slice(0, 10);
}

const weekLabel = (iso) => `${Number(iso.slice(8, 10))} ${MONTHS_SHORT[Number(iso.slice(5, 7)) - 1]}`;

export const METRICS = {
  revenue: 'Revenue',
  orders: 'Completed orders',
  units: 'Units sold',
  aov: 'Avg. order value',
};

function bucketTotals(transactions, keyFn) {
  const buckets = new Map();
  for (const t of transactions) {
    const key = keyFn(t);
    if (!buckets.has(key)) buckets.set(key, { revenue: 0, orders: 0, units: 0 });
    if (t.status === 'Completed') {
      const b = buckets.get(key);
      b.revenue += t.total_inr;
      b.orders += 1;
      b.units += t.quantity;
    }
  }
  return [...buckets.entries()].sort(([a], [b]) => a.localeCompare(b));
}

// granularity: 'week' (Monday-start) or 'month'. Empty buckets inside the data range stay as zeros.
export function buildSeries(transactions, granularity, metric) {
  const keyFn = granularity === 'week' ? (t) => weekStart(t.order_date) : (t) => monthKey(t.order_date);
  return bucketTotals(transactions, keyFn).map(([key, b]) => ({
    key,
    label: granularity === 'week' ? weekLabel(key) : monthLabel(key, 'short'),
    fullLabel: granularity === 'week' ? `Week of ${weekLabel(key)}` : monthLabel(key),
    value: metric === 'aov' ? (b.orders ? b.revenue / b.orders : 0) : b[metric],
  }));
}

// Order value by status per month (all statuses), for the stacked chart.
export function valueByStatusPerMonth(transactions) {
  const months = new Map();
  for (const t of transactions) {
    const key = monthKey(t.order_date);
    if (!months.has(key)) months.set(key, { Completed: 0, Pending: 0, Refunded: 0 });
    months.get(key)[t.status] += t.total_inr;
  }
  return [...months.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([key, v]) => ({ key, label: monthLabel(key, 'short'), fullLabel: monthLabel(key), ...v }));
}

function addMonths(key, n) {
  const [y, m] = key.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1 + n, 1)).toISOString().slice(0, 7);
}

function daysInMonth(key) {
  const [y, m] = key.split('-').map(Number);
  return new Date(Date.UTC(y, m, 0)).getUTCDate();
}

// Percent change of `metric(rows)` against the previous month.
//  - a single month selected: that month vs the month before (a partial latest month is compared with the
//    same days of the previous month);
//  - "all": the latest full month vs the month before it.
// Returns null when there is no comparable previous month.
export function computeDelta(all, period, metric) {
  if (!all.length) return null;
  const months = [...new Set(all.map((t) => monthKey(t.order_date)))].sort();
  const lastDate = all.reduce((max, t) => (t.order_date > max ? t.order_date : max), '');
  const lastKey = monthKey(lastDate);
  const lastDay = Number(lastDate.slice(8, 10));
  const isPartial = (key) => key === lastKey && lastDay < daysInMonth(key);

  const target = period === 'all' ? [...months].reverse().find((k) => !isPartial(k)) : period;
  if (!target) return null;
  const previous = addMonths(target, -1);
  if (!months.includes(previous)) return null;

  const cutoff = isPartial(target) ? lastDay : 31;
  const current = all.filter((t) => monthKey(t.order_date) === target);
  const baseline = all.filter((t) => monthKey(t.order_date) === previous && Number(t.order_date.slice(8, 10)) <= cutoff);
  const before = metric(baseline);
  if (!before) return null;

  const suffix = isPartial(target) ? ` (days 1–${lastDay})` : '';
  return {
    pct: ((metric(current) - before) / before) * 100,
    label: period === 'all'
      ? `${monthLabel(target, 'short')} vs ${monthLabel(previous, 'short')}`
      : `vs ${monthLabel(previous, 'short')}${suffix}`,
  };
}

export const KPI_METRICS = {
  grossSales: (rows) => calculateMetrics(rows).grossSales,
  completedOrders: (rows) => calculateMetrics(rows).completedOrders,
  averageOrderValue: (rows) => calculateMetrics(rows).averageOrderValue,
  unitsSold: (rows) => calculateMetrics(rows).unitsSold,
};

// Share (0-100) helpers for gauges and banner copy.
export const percent = (part, whole) => (whole ? (part / whole) * 100 : 0);
