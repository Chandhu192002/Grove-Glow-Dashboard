import { useMemo } from 'react';
import { Bar, BarChart as RBarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import BarChart from './BarChart.jsx';
import Gauge from './Gauge.jsx';
import ChartTooltip from './ChartTooltip.jsx';
import { percent, valueByStatusPerMonth } from '../utils/analytics.js';
import { formatCompact, statusColor } from '../utils/chartColors.js';
import { countBy, sumBy } from '../utils/summaries.js';
import { formatCurrency, formatNumber } from '../utils/format.js';
import shared from '../styles/shared.module.css';
import styles from '../styles/InsightsView.module.css';

export default function InsightsView({ transactions, palette }) {
  const data = useMemo(() => {
    const orders = transactions.length;
    const count = (status) => transactions.filter((t) => t.status === status).length;
    const value = (status) => transactions.filter((t) => t.status === status).reduce((s, t) => s + t.total_inr, 0);
    const totalValue = transactions.reduce((s, t) => s + t.total_inr, 0);
    return {
      completion: percent(count('Completed'), orders),
      realised: percent(value('Completed'), totalValue),
      refundRate: percent(count('Refunded'), orders),
      counts: { completed: count('Completed'), refunded: count('Refunded'), orders },
      byMonth: valueByStatusPerMonth(transactions),
      channel: sumBy(transactions, (t) => t.channel),
      region: sumBy(transactions, (t) => t.region),
      category: sumBy(transactions, (t) => t.category),
      products: sumBy(transactions, (t) => t.product_name, 'quantity'),
      status: countBy(transactions, 'status'),
    };
  }, [transactions]);

  return (
    <div className={styles.stack}>
      <div className={styles.gauges}>
        <Gauge id="gauge-completion" title="Completion rate" subtitle="Completed orders / all orders" value={data.completion} color={palette.primary} caption={`${data.counts.completed} of ${data.counts.orders} orders completed`} />
        <Gauge id="gauge-realised" title="Value realised" subtitle="Completed order value / all order value" value={data.realised} color={palette.teal} caption="Share of ordered value that is Completed" />
        <Gauge id="gauge-refund" title="Refund rate" subtitle="Refunded orders / all orders" value={data.refundRate} color={palette.coral} caption={`${data.counts.refunded} refunded orders`} />
      </div>

      <section className={shared.card} aria-labelledby="stack-title">
        <div className={shared.cardHead}>
          <div>
            <h2 id="stack-title" className={shared.cardTitle}>Order value by status</h2>
            <p className={shared.cardSub}>All transactions, by month. The latest month may be partial.</p>
          </div>
        </div>
        <div className={styles.stackChart}>
          <ResponsiveContainer width="100%" height="100%">
            <RBarChart data={data.byMonth} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={palette.grid} />
              <XAxis dataKey="label" tickLine={false} axisLine={false} tick={{ fill: palette.axis, fontSize: 12 }} />
              <YAxis tickLine={false} axisLine={false} width={52} tick={{ fill: palette.axis, fontSize: 12 }} tickFormatter={(v) => `₹${formatCompact(v)}`} />
              <Tooltip content={<ChartTooltip formatValue={(v) => formatCurrency(v)} />} cursor={{ fill: palette.grid, opacity: 0.35 }} />
              <Legend iconType="circle" formatter={(value) => <span className={styles.legendText}>{value}</span>} />
              {['Completed', 'Pending', 'Refunded'].map((status) => (
                <Bar key={status} dataKey={status} name={status} stackId="value" fill={statusColor(palette, status)} maxBarSize={56} isAnimationActive={false} />
              ))}
            </RBarChart>
          </ResponsiveContainer>
        </div>
        <div className="sr-only">
<table>
          <caption>Order value by status and month</caption>
          <thead><tr><th scope="col">Month</th><th scope="col">Completed</th><th scope="col">Pending</th><th scope="col">Refunded</th></tr></thead>
          <tbody>
            {data.byMonth.map((m) => (
              <tr key={m.key}><th scope="row">{m.fullLabel}</th><td>{formatCurrency(m.Completed)}</td><td>{formatCurrency(m.Pending)}</td><td>{formatCurrency(m.Refunded)}</td></tr>
            ))}
          </tbody>
        </table>
        </div>
      </section>

      <div className={styles.grid}>
        <BarChart title="Revenue by channel" note="Completed orders" items={data.channel} formatValue={(v) => formatCurrency(v)} />
        <BarChart title="Revenue by region" note="Completed orders" items={data.region} formatValue={(v) => formatCurrency(v)} />
        <BarChart title="Revenue by category" note="Completed orders" items={data.category} formatValue={(v) => formatCurrency(v)} />
        <BarChart title="Units sold by product" note="Completed orders" items={data.products} formatValue={formatNumber} />
      </div>
    </div>
  );
}
