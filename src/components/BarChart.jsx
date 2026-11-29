import styles from '../styles/BarChart.module.css';

// Horizontal bar list. Bars are SVG rects sized with attributes (no inline CSS); every value is also
// written as text so the chart never depends on the graphic alone.
export default function BarChart({ title, note, items, formatValue }) {
  const max = Math.max(...items.map((i) => i.value), 1);
  const total = items.reduce((sum, i) => sum + i.value, 0);

  return (
    <section className={styles.panel} aria-label={title}>
      <h3 className={styles.title}>{title}</h3>
      {note && <p className={styles.note}>{note}</p>}
      <ul className={styles.list}>
        {items.map((item) => (
          <li key={item.label} className={styles.row}>
            <span className={styles.label}>{item.label}</span>
            <svg className={styles.bar} viewBox="0 0 100 10" preserveAspectRatio="none" aria-hidden="true" focusable="false">
              <rect className={styles.track} width="100" height="10" rx="3" />
              <rect className={styles.fill} width={(item.value / max) * 100} height="10" rx="3" />
            </svg>
            <span className={styles.value}>
              {formatValue(item.value)}
              <span className={styles.share}> {Math.round((item.value / total) * 100)}%</span>
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}
