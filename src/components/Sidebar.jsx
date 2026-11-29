import { ChartColumn, ChevronLeft, ChevronRight, LayoutDashboard, Moon, Package, Receipt, Settings, Sun } from 'lucide-react';
import logoMark from '../assets/logo-mark.svg';
import styles from '../styles/Sidebar.module.css';

const GROUPS = [
  {
    label: 'Menu',
    items: [
      { id: 'overview', label: 'Overview', Icon: LayoutDashboard },
      { id: 'transactions', label: 'Transactions', Icon: Receipt },
      { id: 'products', label: 'Products', Icon: Package },
      { id: 'insights', label: 'Insights', Icon: ChartColumn },
    ],
  },
  { label: 'Tools', items: [{ id: 'settings', label: 'Settings', Icon: Settings }] },
];

export default function Sidebar({ active, collapsed, onToggleCollapsed, theme, onThemeChange }) {
  const dark = theme === 'dark';
  return (
    <aside className={`${styles.sidebar} ${collapsed ? styles.collapsed : ''}`} aria-label="Operations navigation">
      <div className={styles.brand}>
        <img className={styles.logo} src={logoMark} width="36" height="36" alt="" />
        <span className={styles.brandName}>Grove &amp; Glow</span>
        <button
          type="button"
          className={styles.collapse}
          onClick={onToggleCollapsed}
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          aria-expanded={!collapsed}
        >
          {collapsed ? <ChevronRight size={18} aria-hidden="true" /> : <ChevronLeft size={18} aria-hidden="true" />}
        </button>
      </div>

      <nav className={styles.nav} aria-label="Primary">
        {GROUPS.map((group) => (
          <div key={group.label} className={styles.group}>
            <p className={styles.groupLabel}>{group.label}</p>
            <ul className={styles.list}>
              {group.items.map(({ id, label, Icon }) => (
                <li key={id}>
                  <a
                    className={`${styles.link} ${active === id ? styles.active : ''}`}
                    href={`#${id}`}
                    title={label}
                    aria-current={active === id ? 'page' : undefined}
                  >
                    <Icon className={styles.icon} size={20} aria-hidden="true" />
                    <span className={styles.label}>{label}</span>
                  </a>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </nav>

      <div className={styles.footer}>
        <div className={styles.themePill} role="group" aria-label="Colour theme">
          <button type="button" className={styles.themeOption} aria-pressed={!dark} onClick={() => onThemeChange('light')}>
            <Sun size={16} aria-hidden="true" /> Light
          </button>
          <button type="button" className={styles.themeOption} aria-pressed={dark} onClick={() => onThemeChange('dark')}>
            <Moon size={16} aria-hidden="true" /> Dark
          </button>
        </div>
        <button
          type="button"
          className={styles.themeIcon}
          onClick={() => onThemeChange(dark ? 'light' : 'dark')}
          aria-label={dark ? 'Switch to light theme' : 'Switch to dark theme'}
        >
          {dark ? <Sun size={20} aria-hidden="true" /> : <Moon size={20} aria-hidden="true" />}
        </button>
      </div>
    </aside>
  );
}
