import { useEffect, useLayoutEffect, useMemo, useRef, useState, useCallback } from 'react';
import Sidebar from './components/Sidebar.jsx';
import Topbar from './components/Topbar.jsx';
import Header from './components/Header.jsx';
import MainContent from './components/MainContent.jsx';
import ProductsView from './components/ProductsView.jsx';
import InsightsView from './components/InsightsView.jsx';
import SettingsView from './components/SettingsView.jsx';
import useTransactions from './hooks/useTransactions.js';
import useHashRoute from './hooks/useHashRoute.js';
import useSettings from './hooks/useSettings.js';
import { filterByPeriod, getPeriodOptions } from './utils/analytics.js';
import { PALETTES } from './utils/chartColors.js';
import { calculateMetrics, matchesReference } from './utils/metrics.js';
import { formatCurrency, formatRange, getDateRange } from './utils/format.js';
import styles from './styles/App.module.css';

const DASHBOARD_ROUTES = ['overview', 'transactions'];

const VIEWS = {
  overview: { title: 'Sales overview', crumb: 'Dashboard' },
  transactions: { title: 'Sales overview', crumb: 'Dashboard' },
  products: { title: 'Products', crumb: 'Products' },
  insights: { title: 'Insights', crumb: 'Insights' },
  settings: { title: 'Settings', crumb: 'Settings' },
};

export default function App() {
  const route = useHashRoute();
  const { status, transactions, reference, error } = useTransactions();
  const { settings, update, reset } = useSettings();
  const [period, setPeriod] = useState('all');
  const [request, setRequest] = useState(null);
  const firstRender = useRef(true);

  const ready = status === 'ready';
  const view = VIEWS[route];
  const isDashboard = DASHBOARD_ROUTES.includes(route);
  const palette = PALETTES[settings.theme] ?? PALETTES.light;

  const periodOptions = useMemo(() => getPeriodOptions(transactions), [transactions]);
  const periodLabel = periodOptions.find((o) => o.value === period)?.label ?? 'All time';
  const scoped = useMemo(() => filterByPeriod(transactions, period), [transactions, period]);
  const range = ready ? getDateRange(scoped) : null;

  // Alerts for the notification bell, derived from the data in the selected period.
  const alerts = useMemo(() => {
    if (!ready) return [];
    const pending = scoped.filter((t) => t.status === 'Pending');
    const refunded = scoped.filter((t) => t.status === 'Refunded');
    const sum = (rows) => rows.reduce((s, t) => s + t.total_inr, 0);
    const list = [];
    if (pending.length) list.push({ id: 'pending', kind: 'pending', tone: 'amber', title: `${pending.length} orders pending`, detail: `${formatCurrency(sum(pending))} awaiting completion`, action: { status: 'Pending' } });
    if (refunded.length) list.push({ id: 'refunded', kind: 'refunded', tone: 'coral', title: `${refunded.length} orders refunded`, detail: `${formatCurrency(sum(refunded))} returned to customers`, action: { status: 'Refunded' } });
    if (period === 'all') {
      const checks = matchesReference(calculateMetrics(transactions), reference);
      if (checks && Object.values(checks).every(Boolean)) list.push({ id: 'validated', kind: 'info', tone: 'green', title: 'Metrics validated', detail: 'Totals match the reference summary' });
    }
    return list;
  }, [ready, scoped, transactions, reference, period]);

  useLayoutEffect(() => {
    document.documentElement.dataset.theme = settings.theme;
  }, [settings.theme]);

  useEffect(() => {
    document.title = `${view.title} | Grove & Glow`;
  }, [view.title]);

  useEffect(() => {
    // Overview (and every other page) starts at the top; Transactions jumps to its section.
    if (route === 'transactions') {
      document.getElementById('transactions')?.scrollIntoView();
    } else {
      window.scrollTo(0, 0);
    }
  }, [route, ready]);

  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    document.querySelector('h1')?.focus({ preventScroll: true });
  }, [route]);

  // Opens the Transactions table with a pre-set search/status (used by search, notifications, product cards).
  const openTransactions = useCallback((preset) => {
    setRequest({ ...preset });
    if (window.location.hash === '#transactions') {
      document.getElementById('transactions')?.scrollIntoView();
    } else {
      window.location.hash = '#transactions';
    }
  }, []);

  const base = `Operations / ${view.crumb}`;
  const subtitle = ready && route !== 'settings' && range ? `${base} · ${formatRange(range, 'long')}` : base;

  const loadMessage = !ready && !isDashboard && route !== 'settings' && (
    status === 'error' ? (
      <p className={styles.message} role="alert">Data could not be loaded ({error}). Please refresh the page.</p>
    ) : (
      <p className={styles.message} role="status">Loading data…</p>
    )
  );

  return (
    <div className={styles.shell} data-collapsed={settings.sidebarCollapsed}>
      <a className={styles.skipLink} href="#main-content">Skip to main content</a>
      <Sidebar
        active={route}
        collapsed={settings.sidebarCollapsed}
        onToggleCollapsed={() => update('sidebarCollapsed', !settings.sidebarCollapsed)}
        theme={settings.theme}
        onThemeChange={(theme) => update('theme', theme)}
      />
      <div className={styles.work}>
        <Topbar
          transactions={scoped}
          alerts={alerts}
          theme={settings.theme}
          onThemeChange={(theme) => update('theme', theme)}
          onOpenTransactions={openTransactions}
        />
        <div className={styles.content}>
          <Header
            title={view.title}
            subtitle={subtitle}
            period={route !== 'settings' && ready ? { value: period, options: periodOptions, onChange: setPeriod } : null}
          />
          {isDashboard ? (
            <MainContent
              status={status}
              allTransactions={transactions}
              transactions={scoped}
              reference={reference}
              error={error}
              period={period}
              periodLabel={periodLabel}
              compact={settings.compactTables}
              showValidation={settings.showValidation}
              palette={palette}
              request={request}
            />
          ) : (
            <main id="main-content" className={styles.main}>
              <section id={route} className={styles.section} aria-label={view.title}>
                {loadMessage}
                {ready && route === 'products' && <ProductsView transactions={scoped} compact={settings.compactTables} onViewOrders={openTransactions} />}
                {ready && route === 'insights' && <InsightsView transactions={scoped} palette={palette} />}
                {route === 'settings' && (
                  <SettingsView settings={settings} onChange={update} onReset={reset} transactions={transactions} ready={ready} />
                )}
              </section>
            </main>
          )}
        </div>
      </div>
    </div>
  );
}
