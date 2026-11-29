import styles from '../styles/ChartTooltip.module.css';

// Shared tooltip body for Recharts: a heading plus one row per series.
export default function ChartTooltip({ active, payload, label, formatValue }) {
  if (!active || !payload?.length) return null;
  const heading = payload[0].payload?.fullLabel ?? label;
  return (
    <div className={styles.tip}>
      <p className={styles.heading}>{heading}</p>
      {payload.map((item) => (
        <p key={item.dataKey ?? item.name} className={styles.row}>
          <span>{item.name === 'value' ? '' : item.name}</span>
          <strong>{formatValue(item.value, item)}</strong>
        </p>
      ))}
    </div>
  );
}
