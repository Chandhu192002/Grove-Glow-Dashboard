import { useMemo, useState } from 'react';
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import ChartTooltip from './ChartTooltip.jsx';
import { METRICS, buildSeries } from '../utils/analytics.js';
import { formatCompact } from '../utils/chartColors.js';
import { formatCurrency, formatNumber } from '../utils/format.js';
import shared from '../styles/shared.module.css';
import styles from '../styles/SalesChart.module.css';

const isMoney = (metric) => metric === 'revenue' || metric === 'aov';

export default function SalesChart({ transactions, period, palette }) {
  const [metric, setMetric] = useState('revenue');
  const [granularity, setGranularity] = useState('week');
  const monthly = period === 'all';
  const effective = monthly ? granularity : 'week'; // a single month has nothing to compare by month

  const data = useMemo(() => buildSeries(transactions, effective, metric), [transactions, effective, metric]);
  const format = (v) => (isMoney(metric) ? formatCurrency(v) : formatNumber(v));
  const peak = data.reduce((best, d) => (d.value > best.value ? d : best), data[0] ?? { value: 0, fullLabel: '' });

  return (
    <section className={`${shared.card} ${styles.card}`} aria-labelledby="sales-chart-title">
      <div className={shared.cardHead}>
        <div>
          <h2 id="sales-chart-title" className={shared.cardTitle}>Sales analytics</h2>
          <p className={shared.cardSub}>{METRICS[metric]} from Completed orders, by {effective}</p>
        </div>
        <div className={styles.controls}>
          <div>
            <label className="sr-only" htmlFor="sales-metric">Metric</label>
            <select id="sales-metric" className={`${shared.control} ${styles.select}`} value={metric} onChange={(e) => setMetric(e.target.value)}>
              {Object.entries(METRICS).map(([key, label]) => (
                <option key={key} value={key}>{label}</option>
              ))}
            </select>
          </div>
          <div className={shared.segmented} role="group" aria-label="Group by">
            <button type="button" className={shared.segment} aria-pressed={effective === 'week'} onClick={() => setGranularity('week')}>Week</button>
            <button type="button" className={shared.segment} aria-pressed={effective === 'month'} disabled={!monthly} onClick={() => setGranularity('month')}>Month</button>
          </div>
        </div>
      </div>

      <div className={styles.chart}>
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
            <defs>
              <linearGradient id="salesFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={palette.primary} stopOpacity={0.28} />
                <stop offset="100%" stopColor={palette.primary} stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={palette.grid} />
            <XAxis dataKey="label" tickLine={false} axisLine={false} tick={{ fill: palette.axis, fontSize: 12 }} interval="preserveStartEnd" minTickGap={16} />
            <YAxis tickLine={false} axisLine={false} width={52} tick={{ fill: palette.axis, fontSize: 12 }} tickFormatter={(v) => `${isMoney(metric) ? '₹' : ''}${formatCompact(v)}`} />
            <Tooltip content={<ChartTooltip formatValue={format} />} cursor={{ stroke: palette.primary, strokeDasharray: '4 4' }} />
            <Area type="monotone" dataKey="value" name="value" stroke={palette.primary} strokeWidth={2.5} fill="url(#salesFill)" dot={false} activeDot={{ r: 5 }} isAnimationActive={false} />
          </AreaChart>
        </ResponsiveContainer>
      </div>

      <p className="sr-only">
        {METRICS[metric]} by {effective}. Highest: {peak.fullLabel}, {format(peak.value)}.
      </p>
      <div className="sr-only">
<table>
        <caption>{METRICS[metric]} by {effective}</caption>
        <thead><tr><th scope="col">Period</th><th scope="col">{METRICS[metric]}</th></tr></thead>
        <tbody>
          {data.map((d) => (
            <tr key={d.key}><th scope="row">{d.fullLabel}</th><td>{format(d.value)}</td></tr>
          ))}
        </tbody>
      </table>
      </div>
    </section>
  );
}
