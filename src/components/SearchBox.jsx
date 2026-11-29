import { useMemo, useRef, useState } from 'react';
import { Search } from 'lucide-react';
import useDismiss from '../hooks/useDismiss.js';
import { filterTransactions } from '../utils/transactions.js';
import { formatCurrency } from '../utils/format.js';
import StatusBadge from './StatusBadge.jsx';
import styles from '../styles/SearchBox.module.css';

const MAX_RESULTS = 6;

export default function SearchBox({ transactions, onSearch }) {
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const wrapRef = useRef(null);
  const inputRef = useRef(null);
  const close = () => setOpen(false);
  useDismiss(open, wrapRef, close, inputRef);

  const matches = useMemo(() => (query.trim() ? filterTransactions(transactions, { query }) : []), [transactions, query]);
  const showPanel = open && query.trim().length > 0;

  const submit = (event) => {
    event.preventDefault();
    if (!query.trim()) return;
    onSearch({ query: query.trim() });
    close();
  };

  const pick = (transaction) => {
    onSearch({ query: transaction.transaction_id });
    setQuery('');
    close();
  };

  return (
    <div className={styles.wrap} ref={wrapRef}>
      <form className={styles.form} role="search" onSubmit={submit}>
        <label className="sr-only" htmlFor="global-search">Search orders or products</label>
        <Search className={styles.icon} size={18} aria-hidden="true" />
        <input
          ref={inputRef}
          id="global-search"
          className={styles.input}
          type="search"
          placeholder="Search orders or products"
          autoComplete="off"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
        />
      </form>

      {showPanel && (
        <div className={styles.panel}>
          <p className={styles.status} role="status">
            {matches.length === 0 ? 'No matching orders' : `${matches.length} matching ${matches.length === 1 ? 'order' : 'orders'}`}
          </p>
          {matches.length > 0 && (
            <>
              <ul>
                {matches.slice(0, MAX_RESULTS).map((t) => (
                  <li key={t.transaction_id}>
                    <button type="button" className={styles.result} onClick={() => pick(t)}>
                      <span className={styles.resultMain}>
                        <span className={styles.resultId}>{t.transaction_id}</span>
                        <span className={styles.resultProduct}>{t.product_name}</span>
                      </span>
                      <span className={styles.resultMeta}>
                        <span>{formatCurrency(t.total_inr)}</span>
                        <StatusBadge status={t.status} />
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
              {matches.length > MAX_RESULTS && (
                <button type="button" className={styles.viewAll} onClick={submit}>
                  View all {matches.length} in Transactions
                </button>
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
}
