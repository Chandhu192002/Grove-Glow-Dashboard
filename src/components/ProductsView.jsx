import { useMemo, useState } from 'react';
import { LayoutGrid, List } from 'lucide-react';
import CategoryIcon from './CategoryIcon.jsx';
import { ALL, getUniqueValues, sortTransactions } from '../utils/transactions.js';
import { filterByCategory, summarizeProducts } from '../utils/summaries.js';
import { formatCurrency, formatNumber } from '../utils/format.js';
import table from '../styles/TransactionTable.module.css';
import shared from '../styles/shared.module.css';
import styles from '../styles/ProductsView.module.css';

const COLUMNS = [
  { key: 'product_name', label: 'Product' },
  { key: 'category', label: 'Category', hide: 'hideTablet' },
  { key: 'unit_price_inr', label: 'Unit price', hide: 'hideLaptop' },
  { key: 'orders', label: 'Orders', hide: 'hideMobile' },
  { key: 'units', label: 'Units sold' },
  { key: 'revenue', label: 'Revenue' },
];

const SORT_OPTIONS = [
  { value: 'revenue:desc', label: 'Revenue, high to low' },
  { value: 'revenue:asc', label: 'Revenue, low to high' },
  { value: 'units:desc', label: 'Units sold, high to low' },
  { value: 'units:asc', label: 'Units sold, low to high' },
  { value: 'unit_price_inr:desc', label: 'Price, high to low' },
  { value: 'unit_price_inr:asc', label: 'Price, low to high' },
  { value: 'product_name:asc', label: 'Name, A to Z' },
  { value: 'product_name:desc', label: 'Name, Z to A' },
];

// Badges are derived from the data (the highest value in each measure), never hard-coded per product.
function badgesFor(products) {
  const best = (key) => {
    const top = products.reduce((a, b) => (b[key] > a[key] ? b : a), products[0]);
    return top && top[key] > 0 ? top.sku : null;
  };
  const map = new Map();
  const add = (sku, text) => sku && map.set(sku, [...(map.get(sku) ?? []), text]);
  add(best('units'), 'Bestseller');
  add(best('revenue'), 'Top revenue');
  add(best('refunded'), 'Most refunds');
  return map;
}

export default function ProductsView({ transactions, compact, onViewOrders }) {
  const [category, setCategory] = useState(ALL);
  const [sort, setSort] = useState({ key: 'revenue', direction: 'desc' });
  const [view, setView] = useState('grid');

  const products = useMemo(() => summarizeProducts(transactions), [transactions]);
  const badges = useMemo(() => badgesFor(products), [products]);
  const categories = useMemo(() => getUniqueValues(products, 'category'), [products]);
  const rows = useMemo(() => sortTransactions(filterByCategory(products, category), sort), [products, category, sort]);
  const maxRevenue = Math.max(...rows.map((p) => p.revenue), 1);

  const toggleSort = (key) =>
    setSort((cur) =>
      cur.key === key
        ? { key, direction: cur.direction === 'asc' ? 'desc' : 'asc' }
        : { key, direction: key === 'product_name' || key === 'category' ? 'asc' : 'desc' },
    );

  return (
    <div className={`${shared.card} ${compact ? table.compact : ''}`}>
      <div className={styles.top}>
        <div>
          <h2 className={shared.cardTitle}>Products</h2>
          <p className={table.count} role="status" aria-live="polite">
            Showing {rows.length} of {products.length} products · sales figures count Completed orders only
          </p>
        </div>
        <div className={styles.controls}>
          <div className={table.field}>
            <label className={table.fieldLabel} htmlFor="product-category">Category</label>
            <select id="product-category" className={table.control} value={category} onChange={(e) => setCategory(e.target.value)}>
              <option value={ALL}>All</option>
              {categories.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>
          <div className={table.field}>
            <label className={table.fieldLabel} htmlFor="product-sort">Sort by</label>
            <select
              id="product-sort"
              className={table.control}
              value={`${sort.key}:${sort.direction}`}
              onChange={(e) => {
                const [key, direction] = e.target.value.split(':');
                setSort({ key, direction });
              }}
            >
              {!SORT_OPTIONS.some((o) => o.value === `${sort.key}:${sort.direction}`) && <option value={`${sort.key}:${sort.direction}`}>Custom</option>}
              {SORT_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>{o.label}</option>
              ))}
            </select>
          </div>
          <button type="button" className={table.button} onClick={() => setCategory(ALL)} disabled={category === ALL}>Clear filters</button>
          <div className={shared.segmented} role="group" aria-label="View">
            <button type="button" className={`${shared.segment} ${styles.viewButton}`} aria-pressed={view === 'grid'} onClick={() => setView('grid')}>
              <LayoutGrid size={16} aria-hidden="true" /> Grid
            </button>
            <button type="button" className={`${shared.segment} ${styles.viewButton}`} aria-pressed={view === 'table'} onClick={() => setView('table')}>
              <List size={16} aria-hidden="true" /> Table
            </button>
          </div>
        </div>
      </div>

      {view === 'grid' ? (
        <ul className={styles.grid}>
          {rows.map((p) => (
            <li key={p.sku}>
              <article className={styles.product}>
                <div className={styles.productTop}>
                  <CategoryIcon category={p.category} size="lg" />
                  <div className={styles.badges}>
                    {(badges.get(p.sku) ?? []).map((b) => (
                      <span key={b} className={styles.badge}>{b}</span>
                    ))}
                  </div>
                </div>
                <h3 className={styles.name}>{p.product_name}</h3>
                <p className={styles.meta}>{p.category} · {p.sku}</p>
                <p className={styles.price}>{formatCurrency(p.unit_price_inr)} <span>per unit</span></p>
                <dl className={styles.stats}>
                  <div><dt>Units sold</dt><dd>{formatNumber(p.units)}</dd></div>
                  <div><dt>Revenue</dt><dd>{formatCurrency(p.revenue)}</dd></div>
                </dl>
                <svg className={styles.bar} viewBox="0 0 100 6" preserveAspectRatio="none" role="img" aria-label={`${Math.round((p.revenue / maxRevenue) * 100)}% of the top product's revenue`}>
                  <rect className={styles.track} width="100" height="6" rx="3" />
                  <rect className={styles.fill} width={(p.revenue / maxRevenue) * 100} height="6" rx="3" />
                </svg>
                <p className={styles.foot}>{p.orders} completed · {p.pending} pending · {p.refunded} refunded</p>
                <button type="button" className={`${table.button} ${styles.viewOrders}`} onClick={() => onViewOrders({ query: p.product_name })}>
                  View orders
                </button>
              </article>
            </li>
          ))}
        </ul>
      ) : (
        <div className={table.scroll} role="region" aria-label="Products table" tabIndex={0}>
          <table className={table.table}>
            <caption className="sr-only">Product sales summary</caption>
            <thead>
              <tr>
                {COLUMNS.map((col) => {
                  const sorted = sort.key === col.key;
                  return (
                    <th key={col.key} scope="col" className={col.hide ? table[col.hide] : undefined} aria-sort={sorted ? (sort.direction === 'asc' ? 'ascending' : 'descending') : 'none'}>
                      <button type="button" className={table.sortButton} onClick={() => toggleSort(col.key)}>
                        {col.label}
                        <span className={table.arrow} aria-hidden="true">{sorted ? (sort.direction === 'asc' ? '▲' : '▼') : '↕'}</span>
                      </button>
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody>
              {rows.map((p) => (
                <tr key={p.sku}>
                  <th scope="row" className={table.rowHeader}>
                    <span className={table.product}>
                      <CategoryIcon category={p.category} />
                      <span>
                        {p.product_name}
                        <span className={table.subline}>{p.category}</span>
                        <span className={table.subdate}>{p.sku}</span>
                      </span>
                    </span>
                  </th>
                  <td className={table.hideTablet}>{p.category}</td>
                  <td className={table.hideLaptop}>{formatCurrency(p.unit_price_inr)}</td>
                  <td className={table.hideMobile}>{formatNumber(p.orders)}</td>
                  <td>{formatNumber(p.units)}</td>
                  <td className={table.nowrap}>{formatCurrency(p.revenue)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
