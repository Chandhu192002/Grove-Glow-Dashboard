import { useMemo } from 'react';
import { Boxes, ClipboardCheck, IndianRupee, Wallet } from 'lucide-react';
import StatCard from './StatCard.jsx';
import HighlightBanner from './HighlightBanner.jsx';
import SalesChart from './SalesChart.jsx';
import DonutCard from './DonutCard.jsx';
import TopProducts from './TopProducts.jsx';
import BarChart from './BarChart.jsx';
import TransactionTable from './TransactionTable.jsx';
import { calculateMetrics, matchesReference } from '../utils/metrics.js';
import { KPI_METRICS, buildSeries, computeDelta, percent } from '../utils/analytics.js';
import { categoryColors, statusColor } from '../utils/chartColors.js';
import { summarizeProducts, countBy, sumBy } from '../utils/summaries.js';
import { formatCurrency, formatNumber } from '../utils/format.js';
import styles from '../styles/MainContent.module.css';

const CARDS = [
  { key: 'grossSales', title: 'Gross sales', Icon: IndianRupee, tone: 'green', series: 'revenue', color: 'primary', format: (v) => formatCurrency(v) },
  { key: 'completedOrders', title: 'Completed orders', Icon: ClipboardCheck, tone: 'amber', series: 'orders', color: 'amber', format: formatNumber },
  { key: 'averageOrderValue', title: 'Avg. order value', Icon: Wallet, tone: 'teal', series: 'aov', color: 'teal', format: (v) => formatCurrency(v, { decimals: true }) },
  { key: 'unitsSold', title: 'Units sold', Icon: Boxes, tone: 'coral', series: 'units', color: 'coral', format: formatNumber },
];

function validationNote(check) {
  if (check === null) return 'Calculated from transaction records';
  return check ? 'Validated from transaction records' : 'Differs from reference summary';
}

export default function MainContent({ status, allTransactions, transactions, reference, error, period, periodLabel, compact, showValidation, palette, request }) {
  const ready = status === 'ready';
  const metrics = useMemo(() => calculateMetrics(transactions), [transactions]);
  // The reference summary covers the whole dataset, so it only applies when no month is selected.
  const checks = useMemo(() => (period === 'all' ? matchesReference(metrics, reference) : null), [metrics, reference, period]);

  const insight = useMemo(() => {
    const byChannel = sumBy(transactions, (t) => t.channel);
    const total = byChannel.reduce((s, c) => s + c.value, 0);
    if (!byChannel.length || !total) return null;
    const [first, second] = byChannel;
    return {
      headline: `${first.label} is your strongest channel`,
      detail: `${Math.round(percent(first.value, total))}% of completed revenue in ${periodLabel}${second ? `, ahead of ${second.label} (${Math.round(percent(second.value, total))}%)` : ''}.`,
    };
  }, [transactions, periodLabel]);

  const products = useMemo(() => summarizeProducts(transactions), [transactions]);
  const donuts = useMemo(() => {
    const colors = categoryColors(palette);
    return {
      status: countBy(transactions, 'status').map((s) => ({ ...s, color: statusColor(palette, s.label) })),
      category: sumBy(transactions, (t) => t.category).map((c, i) => ({ ...c, color: colors[i % colors.length] })),
      region: sumBy(transactions, (t) => t.region),
    };
  }, [transactions, palette]);

  if (status === 'error') {
    return (
      <main id="main-content" className={styles.main}>
        <p className={styles.message} role="alert">Transactions could not be loaded ({error}). Please refresh the page.</p>
      </main>
    );
  }

  return (
    <main id="main-content" className={styles.main} aria-busy={!ready}>
      <section id="overview" className={styles.section} aria-labelledby="metrics-heading">
        <h2 id="metrics-heading" className="sr-only">Key metrics</h2>
        <div className={styles.kpis}>
          {ready
            ? CARDS.map((card) => (
                <StatCard
                  key={card.key}
                  title={card.title}
                  value={card.format(metrics[card.key])}
                  tone={card.tone}
                  Icon={card.Icon}
                  color={palette[card.color]}
                  series={buildSeries(transactions, 'week', card.series).map((p) => p.value)}
                  delta={computeDelta(allTransactions, period, KPI_METRICS[card.key])}
                  note={showValidation && period === 'all' ? validationNote(checks ? checks[card.key] : null) : null}
                />
              ))
            : CARDS.map((card) => <div key={card.key} className={styles.skeletonCard} aria-hidden="true" />)}
        </div>
      </section>

      {ready && insight && <HighlightBanner headline={insight.headline} detail={insight.detail} />}

      {ready ? (
        <>
          <div className={styles.rowMain}>
            <SalesChart transactions={transactions} period={period} palette={palette} />
            <DonutCard
              id="status-title"
              title="Order status"
              subtitle={`All transactions, ${periodLabel}`}
              data={donuts.status}
              centerValue={formatNumber(transactions.length)}
              centerLabel="Orders"
              formatValue={formatNumber}
            />
          </div>
          <div className={styles.rowThree}>
            <TopProducts products={products} />
            <DonutCard
              id="category-title"
              title="Revenue by category"
              subtitle="Completed orders"
              data={donuts.category}
              centerValue={formatCurrency(metrics.grossSales)}
              centerLabel="Gross sales"
              formatValue={(v) => formatCurrency(v)}
            />
            <BarChart title="Revenue by region" note="Completed orders" items={donuts.region} formatValue={(v) => formatCurrency(v)} />
          </div>
        </>
      ) : (
        <div className={styles.skeletonPanel} aria-hidden="true" />
      )}

      <section id="transactions" className={styles.section}>
        {ready ? (
          <TransactionTable transactions={transactions} compact={compact} request={request} />
        ) : (
          <p className={styles.message} role="status">Loading transactions…</p>
        )}
      </section>
    </main>
  );
}
