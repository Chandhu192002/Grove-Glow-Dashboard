import { ALL } from './transactions.js';

// Per-product roll-up. Orders/units/revenue count Completed rows only (same basis as the metric cards);
// `allOrders` counts every row so Pending and Refunded activity stays visible.
export function summarizeProducts(transactions) {
  const bySku = new Map();
  for (const t of transactions) {
    if (!bySku.has(t.sku)) {
      bySku.set(t.sku, {
        sku: t.sku,
        product_name: t.product_name,
        category: t.category,
        unit_price_inr: t.unit_price_inr,
        allOrders: 0,
        refunded: 0,
        pending: 0,
        orders: 0,
        units: 0,
        revenue: 0,
      });
    }
    const row = bySku.get(t.sku);
    row.allOrders += 1;
    if (t.status === 'Refunded') row.refunded += 1;
    if (t.status === 'Pending') row.pending += 1;
    if (t.status === 'Completed') {
      row.orders += 1;
      row.units += t.quantity;
      row.revenue += t.total_inr;
    }
  }
  return [...bySku.values()];
}

// Sums a numeric field of Completed rows grouped by `keyFn`, largest first.
export function sumBy(transactions, keyFn, field = 'total_inr') {
  const totals = new Map();
  for (const t of transactions) {
    if (t.status !== 'Completed') continue;
    const key = keyFn(t);
    totals.set(key, (totals.get(key) || 0) + t[field]);
  }
  return [...totals.entries()].map(([label, value]) => ({ label, value })).sort((a, b) => b.value - a.value);
}

// Counts every row grouped by status, in order of first appearance.
export function countBy(transactions, key) {
  const counts = new Map();
  for (const t of transactions) counts.set(t[key], (counts.get(t[key]) || 0) + 1);
  return [...counts.entries()].map(([label, value]) => ({ label, value }));
}

export function filterByCategory(rows, category) {
  return category === ALL ? rows : rows.filter((r) => r.category === category);
}
