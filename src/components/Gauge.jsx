import shared from '../styles/shared.module.css';
import styles from '../styles/Gauge.module.css';

// Semicircle gauge drawn as SVG (pathLength=100 so the dash length equals the percentage).
export default function Gauge({ id, title, subtitle, value, caption, color }) {
  const pct = Math.max(0, Math.min(100, value));
  return (
    <section className={`${shared.card} ${styles.card}`} aria-labelledby={id}>
      <h2 id={id} className={shared.cardTitle}>{title}</h2>
      {subtitle && <p className={shared.cardSub}>{subtitle}</p>}
      <div className={styles.wrap}>
        <svg className={styles.svg} viewBox="0 0 120 70" role="img" aria-label={`${title}: ${pct.toFixed(1)} percent`}>
          <path className={styles.track} d="M10 60 A50 50 0 0 1 110 60" pathLength="100" />
          <path className={styles.fill} d="M10 60 A50 50 0 0 1 110 60" pathLength="100" stroke={color} strokeDasharray={`${pct} 100`} />
        </svg>
        <p className={styles.value}>{pct.toFixed(1)}%</p>
      </div>
      <p className={styles.caption}>{caption}</p>
    </section>
  );
}
