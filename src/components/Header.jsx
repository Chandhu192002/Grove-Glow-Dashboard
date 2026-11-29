import { Calendar, ChevronDown } from 'lucide-react';
import styles from '../styles/Header.module.css';

export default function Header({ title, subtitle, period }) {
  return (
    <div className={styles.header}>
      <div>
        <h1 className={styles.title} tabIndex={-1}>{title}</h1>
        <p className={styles.subtitle}>{subtitle}</p>
      </div>
      {period && (
        <div className={styles.period}>
          <label className="sr-only" htmlFor="period-select">Reporting period</label>
          <Calendar className={styles.leading} size={16} aria-hidden="true" />
          <select id="period-select" className={styles.select} value={period.value} onChange={(e) => period.onChange(e.target.value)}>
            {period.options.map((o) => (
              <option key={o.value} value={o.value}>{o.label}</option>
            ))}
          </select>
          <ChevronDown className={styles.trailing} size={16} aria-hidden="true" />
        </div>
      )}
    </div>
  );
}
