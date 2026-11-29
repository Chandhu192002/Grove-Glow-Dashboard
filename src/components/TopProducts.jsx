import { ArrowRight } from 'lucide-react';
import CategoryIcon from './CategoryIcon.jsx';
import { formatCurrency, formatNumber } from '../utils/format.js';
import shared from '../styles/shared.module.css';
import styles from '../styles/TopProducts.module.css';

export default function TopProducts({ products, limit = 5 }) {
  const top = [...products].sort((a, b) => b.revenue - a.revenue).slice(0, limit);
  const max = Math.max(...top.map((p) => p.revenue), 1);
  return (
    <section className={`${shared.card} ${styles.card}`} aria-labelledby="top-products-title">
      <div className={shared.cardHead}>
        <div>
          <h2 id="top-products-title" className={shared.cardTitle}>Top selling products</h2>
          <p className={shared.cardSub}>By revenue, Completed orders</p>
        </div>
        <a className={shared.link} href="#products">See all <ArrowRight size={14} aria-hidden="true" /></a>
      </div>
      <ol className={styles.list}>
        {top.map((p, index) => (
          <li key={p.sku} className={styles.row}>
            <span className={styles.rank} aria-hidden="true">{index + 1}</span>
            <CategoryIcon category={p.category} />
            <div className={styles.body}>
              <div className={styles.line}>
                <span className={styles.name}>{p.product_name}</span>
                <span className={styles.revenue}>{formatCurrency(p.revenue)}</span>
              </div>
              <svg className={styles.bar} viewBox="0 0 100 6" preserveAspectRatio="none" aria-hidden="true" focusable="false">
                <rect className={styles.track} width="100" height="6" rx="3" />
                <rect className={styles.fill} width={(p.revenue / max) * 100} height="6" rx="3" />
              </svg>
              <span className={styles.meta}>{p.category} · {formatNumber(p.units)} units sold</span>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}
