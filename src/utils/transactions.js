export const ALL = 'All';

// Unique values of a field in order of first appearance (used to build filter options from data).
export function getUniqueValues(transactions, key) {
  return [...new Set(transactions.map((t) => t[key]))];
}

// Filters combine by intersection (AND). `query` matches order id, product or SKU.
export function filterTransactions(transactions, { status = ALL, channel = ALL, region = ALL, query = '' }) {
  const q = query.trim().toLowerCase();
  return transactions.filter((t) => {
    if (status !== ALL && t.status !== status) return false;
    if (channel !== ALL && t.channel !== channel) return false;
    if (region !== ALL && t.region !== region) return false;
    if (q) {
      const haystack = `${t.transaction_id} ${t.product_name} ${t.sku}`.toLowerCase();
      if (!haystack.includes(q)) return false;
    }
    return true;
  });
}

function compareValues(a, b) {
  if (typeof a === 'number' && typeof b === 'number') return a - b;
  // ISO dates and fixed-width ids sort correctly as strings.
  return String(a).localeCompare(String(b), 'en');
}

// Stable sort: rows that tie keep their original (source) order in both directions.
export function sortTransactions(transactions, { key, direction = 'asc' }) {
  const sign = direction === 'desc' ? -1 : 1;
  return transactions
    .map((row, index) => ({ row, index }))
    .sort((x, y) => compareValues(x.row[key], y.row[key]) * sign || x.index - y.index)
    .map(({ row }) => row);
}
