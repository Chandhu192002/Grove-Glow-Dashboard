import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';
import ChartTooltip from './ChartTooltip.jsx';
import shared from '../styles/shared.module.css';
import styles from '../styles/DonutCard.module.css';

// Donut + legend. Every value is also written out in the legend, so the chart never relies on colour alone.
export default function DonutCard({ id, title, subtitle, data, centerValue, centerLabel, formatValue }) {
  const total = data.reduce((sum, d) => sum + d.value, 0);
  return (
    <section className={`${shared.card} ${styles.card}`} aria-labelledby={id}>
      <div className={shared.cardHead}>
        <div>
          <h2 id={id} className={shared.cardTitle}>{title}</h2>
          {subtitle && <p className={shared.cardSub}>{subtitle}</p>}
        </div>
      </div>
      <div className={styles.chart}>
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie data={data} dataKey="value" nameKey="label" innerRadius="64%" outerRadius="92%" paddingAngle={data.length > 1 ? 2 : 0} stroke="none" isAnimationActive={false}>
              {data.map((d) => (
                <Cell key={d.label} fill={d.color} />
              ))}
            </Pie>
            <Tooltip content={<ChartTooltip formatValue={formatValue} />} />
          </PieChart>
        </ResponsiveContainer>
        <div className={styles.center} aria-hidden="true">
          <span className={styles.centerValue}>{centerValue}</span>
          <span className={styles.centerLabel}>{centerLabel}</span>
        </div>
      </div>
      <ul className={styles.legend}>
        {data.map((d) => (
          <li key={d.label} className={styles.item}>
            <svg className={styles.dot} width="10" height="10" viewBox="0 0 10 10" aria-hidden="true"><circle cx="5" cy="5" r="5" fill={d.color} /></svg>
            <span className={styles.name}>{d.label}</span>
            <span className={styles.amount}>{formatValue(d.value)}</span>
            <span className={styles.share}>{total ? Math.round((d.value / total) * 100) : 0}%</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
