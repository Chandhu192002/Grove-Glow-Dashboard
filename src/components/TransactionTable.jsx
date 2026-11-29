import { useEffect, useMemo, useState } from 'react';
import { Download } from 'lucide-react';
import StatusBadge from './StatusBadge.jsx';
import CategoryIcon from './CategoryIcon.jsx';
import { ALL, filterTransactions, getUniqueValues, sortTransactions } from '../utils/transactions.js';
import { formatCurrency, formatDate } from '../utils/format.js';
import { downloadCsv, toCsv } from '../utils/csv.js';
import styles from '../styles/TransactionTable.module.css';

// `hide` names the breakpoint class that collapses a column on narrower screens.
// `directions` are the labels for [ascending, descending] in the mobile sort select.
const COLUMNS = [
  { key: 'transaction_id', label: 'Order ID', sortable: true, directions: ['Order ID, A to Z', 'Order ID, Z to A'] },
  { key: 'order_date', label: 'Date', sortable: true, hide: 'hideMobile', directions: ['Date, oldest first', 'Date, newest first'] },
  { key: 'product_name', label: 'Product', hide: 'hideTablet' },
  { key: 'channel', label: 'Channel', hide: 'hideTablet' },
  { key: 'region', label: 'Region', hide: 'hideLaptop' },
  { key: 'quantity', label: 'Qty', hide: 'hideLaptop' },
  { key: 'total_inr', label: 'Amount', sortable: true, directions: ['Amount, low to high', 'Amount, high to low'] },
  { key: 'status', label: 'Status', sortable: true, directions: ['Status, A to Z', 'Status, Z to A'] },
];

const SORT_OPTIONS = COLUMNS.filter((c) => c.sortable).flatMap((c) => [
  { value: `${c.key}:asc`, label: c.directions[0] },
  { value: `${c.key}:desc`, label: c.directions[1] },
]);

const CSV_COLUMNS = [
  { key: 'transaction_id', label: 'Order ID' },
  { key: 'order_date', label: 'Date' },
  { key: 'product_name', label: 'Product' },
  { key: 'sku', label: 'SKU' },
  { key: 'category', label: 'Category' },
  { key: 'channel', label: 'Channel' },
  { key: 'region', label: 'Region' },
  { key: 'quantity', label: 'Quantity' },
  { key: 'unit_price_inr', label: 'Unit price (INR)' },
  { key: 'total_inr', label: 'Total (INR)' },
  { key: 'status', label: 'Status' },
];

const INITIAL_FILTERS = { query: '', status: ALL, channel: ALL, region: ALL };
const INITIAL_SORT = { key: 'transaction_id', direction: 'asc' };

function FilterSelect({ id, label, value, options, onChange }) {
  return (
    <div className={styles.field}>
      <label className={styles.fieldLabel} htmlFor={id}>{label}</label>
      <select id={id} className={styles.control} value={value} onChange={(e) => onChange(e.target.value)}>
        <option value={ALL}>All</option>
        {options.map((option) => (
          <option key={option} value={option}>{option}</option>
        ))}
      </select>
    </div>
  );
}

// `request` ({ status?, query? }) lets other parts of the app (search, notifications) pre-set the filters.
export default function TransactionTable({ transactions, compact = false, request = null }) {
  const [filters, setFilters] = useState(INITIAL_FILTERS);
  const [sort, setSort] = useState(INITIAL_SORT);

  useEffect(() => {
    if (!request) return;
    setFilters({ ...INITIAL_FILTERS, status: request.status ?? ALL, query: request.query ?? '' });
  }, [request]);

  const options = useMemo(
    () => ({
      status: getUniqueValues(transactions, 'status'),
      channel: getUniqueValues(transactions, 'channel'),
      region: getUniqueValues(transactions, 'region'),
    }),
    [transactions],
  );

  const rows = useMemo(
    () => sortTransactions(filterTransactions(transactions, filters), sort),
    [transactions, filters, sort],
  );

  const filtersActive = Object.keys(INITIAL_FILTERS).some((k) => filters[k] !== INITIAL_FILTERS[k]);

  const setFilter = (key) => (value) => setFilters((current) => ({ ...current, [key]: value }));
  const clearFilters = () => setFilters(INITIAL_FILTERS);
  const toggleSort = (key) =>
    setSort((current) =>
      current.key === key
        ? { key, direction: current.direction === 'asc' ? 'desc' : 'asc' }
        : { key, direction: 'asc' },
    );
  const setSortFromSelect = (value) => {
    const [key, direction] = value.split(':');
    setSort({ key, direction });
  };
  const exportCsv = () => downloadCsv('grove-glow-transactions.csv', toCsv(rows, CSV_COLUMNS));

  return (
    <div className={`${styles.card} ${compact ? styles.compact : ''}`}>
      <div className={styles.top}>
        <div>
          <h2 className={styles.title}>Transactions</h2>
          <p className={styles.count} role="status" aria-live="polite">
            Showing {rows.length} of {transactions.length} transactions
          </p>
        </div>
        <form className={styles.controls} role="search" aria-label="Filter transactions" onSubmit={(e) => e.preventDefault()}>
          <div className={`${styles.field} ${styles.search}`}>
            <label className={styles.fieldLabel} htmlFor="tx-search">Search orders</label>
            <input
              id="tx-search"
              type="search"
              className={styles.control}
              placeholder="Order ID or product"
              value={filters.query}
              onChange={(e) => setFilter('query')(e.target.value)}
            />
          </div>
          <FilterSelect id="tx-status" label="Status" value={filters.status} options={options.status} onChange={setFilter('status')} />
          <FilterSelect id="tx-channel" label="Channel" value={filters.channel} options={options.channel} onChange={setFilter('channel')} />
          <FilterSelect id="tx-region" label="Region" value={filters.region} options={options.region} onChange={setFilter('region')} />
          <div className={`${styles.field} ${styles.mobileSort}`}>
            <label className={styles.fieldLabel} htmlFor="tx-sort">Sort by</label>
            <select id="tx-sort" className={styles.control} value={`${sort.key}:${sort.direction}`} onChange={(e) => setSortFromSelect(e.target.value)}>
              {SORT_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>{o.label}</option>
              ))}
            </select>
          </div>
          <button type="button" className={styles.button} onClick={clearFilters} disabled={!filtersActive}>
            Clear filters
          </button>
          <button type="button" className={styles.button} onClick={exportCsv} disabled={rows.length === 0}>
            <Download size={16} aria-hidden="true" /> Export CSV
          </button>
        </form>
      </div>

      {rows.length === 0 ? (
        <div className={styles.empty}>
          <p className={styles.emptyTitle}>No transactions match these filters.</p>
          <p className={styles.emptyText}>Try a different search or remove a filter.</p>
          <button type="button" className={styles.button} onClick={clearFilters}>
            Clear filters
          </button>
        </div>
      ) : (
        <div className={styles.scroll} role="region" aria-label="Transactions table" tabIndex={0}>
          <table className={styles.table}>
            <caption className="sr-only">
              Sales transactions, sorted by {COLUMNS.find((c) => c.key === sort.key).label}{' '}
              {sort.direction === 'asc' ? 'ascending' : 'descending'}
            </caption>
            <thead>
              <tr>
                {COLUMNS.map((col) => {
                  const sorted = sort.key === col.key;
                  return (
                    <th
                      key={col.key}
                      scope="col"
                      className={col.hide ? styles[col.hide] : undefined}
                      aria-sort={col.sortable ? (sorted ? (sort.direction === 'asc' ? 'ascending' : 'descending') : 'none') : undefined}
                    >
                      {col.sortable ? (
                        <button type="button" className={styles.sortButton} onClick={() => toggleSort(col.key)}>
                          {col.label}
                          <span className={styles.arrow} aria-hidden="true">
                            {sorted ? (sort.direction === 'asc' ? '▲' : '▼') : '↕'}
                          </span>
                        </button>
                      ) : (
                        col.label
                      )}
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody>
              {rows.map((t) => (
                <tr key={t.transaction_id}>
                  <th scope="row" className={styles.rowHeader}>
                    {t.transaction_id}
                    <span className={styles.subline}>{t.product_name}</span>
                    <span className={styles.subdate}>{formatDate(t.order_date)}</span>
                  </th>
                  <td className={`${styles.nowrap} ${styles.hideMobile}`}>{formatDate(t.order_date)}</td>
                  <td className={styles.hideTablet}>
                    <span className={styles.product}>
                      <CategoryIcon category={t.category} />
                      {t.product_name}
                    </span>
                  </td>
                  <td className={styles.hideTablet}>{t.channel}</td>
                  <td className={styles.hideLaptop}>{t.region}</td>
                  <td className={styles.hideLaptop}>{t.quantity}</td>
                  <td className={styles.nowrap}>{formatCurrency(t.total_inr)}</td>
                  <td><StatusBadge status={t.status} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
