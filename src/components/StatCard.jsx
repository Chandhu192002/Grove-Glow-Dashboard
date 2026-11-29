import { Line, LineChart, ResponsiveContainer } from 'recharts';
import { TrendingDown, TrendingUp } from 'lucide-react';
import styles from '../styles/StatCard.module.css';

function Delta({ delta }) {
  const up = delta.pct >= 0;
  const Icon = up ? TrendingUp : TrendingDown;
  const text = `${up ? '+' : '−'}${Math.abs(delta.pct).toFixed(1)}%`;
  return (
    <p className={styles.deltaRow}>
      <span className={`${styles.delta} ${up ? styles.up : styles.down}`}>
        <Icon size={14} aria-hidden="true" />
        <span aria-hidden="true">{text}</span>
        <span className="sr-only">{up ? 'Up' : 'Down'} {Math.abs(delta.pct).toFixed(1)} percent</span>
      </span>
      <span className={styles.deltaLabel}>{delta.label}</span>
    </p>
  );
}

export default function StatCard({ title, value, note, tone, Icon, delta, series, color }) {
  return (
    <article className={`${styles.card} ${styles[tone]}`}>
      <div className={styles.top}>
        <span className={styles.tile} aria-hidden="true"><Icon size={22} /></span>
        {series && series.length > 1 && (
          <div className={styles.spark} aria-hidden="true">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={series.map((v) => ({ v }))}>
                <Line type="monotone" dataKey="v" stroke={color} strokeWidth={2.5} dot={false} isAnimationActive={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>
      <h3 className={styles.title}>{title}</h3>
      <p className={styles.value}>{value}</p>
      {delta && <Delta delta={delta} />}
      {note && <p className={styles.note}>{note}</p>}
    </article>
  );
}
