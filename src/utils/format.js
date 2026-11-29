// Display formatting helpers. All amounts are INR and use Indian digit grouping.

const currencyWhole = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
});

const currencyDecimal = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const integer = new Intl.NumberFormat('en-IN');

export function formatCurrency(value, { decimals = false } = {}) {
  return (decimals ? currencyDecimal : currencyWhole).format(value);
}

export function formatNumber(value) {
  return integer.format(value);
}

// Dates are ISO (YYYY-MM-DD). Parse and format in UTC so the displayed day
// never shifts with the viewer's time zone.
function toUtcDate(iso) {
  return new Date(`${iso}T00:00:00Z`);
}

// Month names come from en-US so September is "Sep" (en-IN/en-GB print "Sept").
const monthFormats = {
  short: new Intl.DateTimeFormat('en-US', { month: 'short', timeZone: 'UTC' }),
  long: new Intl.DateTimeFormat('en-US', { month: 'long', timeZone: 'UTC' }),
};

export function formatDate(iso) {
  const d = toUtcDate(iso);
  return `${d.getUTCDate()} ${monthFormats.short.format(d)} ${d.getUTCFullYear()}`;
}

function monthYear(iso, month) {
  const d = toUtcDate(iso);
  return {
    month: monthFormats[month].format(d),
    year: d.getUTCFullYear(),
  };
}

// Returns the earliest and latest order_date in the data, or null when empty.
export function getDateRange(transactions) {
  if (!transactions.length) return null;
  const dates = transactions.map((t) => t.order_date).sort();
  return { start: dates[0], end: dates[dates.length - 1] };
}

// style "long"  -> "August — November 2026"
// style "short" -> "Aug - Nov 2026"
export function formatRange(range, style = 'long') {
  if (!range) return '';
  const month = style === 'long' ? 'long' : 'short';
  const from = monthYear(range.start, month);
  const to = monthYear(range.end, month);
  const separator = style === 'long' ? ' — ' : ' - ';
  if (from.year === to.year) {
    return from.month === to.month
      ? `${from.month} ${from.year}`
      : `${from.month}${separator}${to.month} ${to.year}`;
  }
  return `${from.month} ${from.year}${separator}${to.month} ${to.year}`;
}
