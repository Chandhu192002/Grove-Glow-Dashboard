import { Moon, Sun } from 'lucide-react';
import { DEFAULT_SETTINGS } from '../hooks/useSettings.js';
import { formatRange, getDateRange } from '../utils/format.js';
import shared from '../styles/shared.module.css';
import styles from '../styles/SettingsView.module.css';

const OPTIONS = [
  { key: 'compactTables', label: 'Compact table rows', help: 'Reduces row height in the Transactions and Products tables.' },
  { key: 'showValidation', label: 'Show validation notes on metric cards', help: 'Displays the “Validated from transaction records” line under each metric (all-time view).' },
  { key: 'sidebarCollapsed', label: 'Collapse the sidebar', help: 'Shows icons only on desktop. Also available with the arrow button in the sidebar.' },
];

export default function SettingsView({ settings, onChange, onReset, transactions, ready }) {
  const range = ready ? getDateRange(transactions) : null;
  const isDefault = Object.keys(DEFAULT_SETTINGS).every((k) => settings[k] === DEFAULT_SETTINGS[k]);

  return (
    <div className={styles.stack}>
      <section className={shared.card} aria-labelledby="display-heading">
        <h2 id="display-heading" className={shared.cardTitle}>Display preferences</h2>
        <p className={shared.cardSub}>Saved in this browser only.</p>

        <div className={styles.themeRow}>
          <div>
            <p className={styles.optionLabel}>Theme</p>
            <p className={styles.optionHelp}>Light or dark colour scheme.</p>
          </div>
          <div className={shared.segmented} role="group" aria-label="Theme">
            <button type="button" className={`${shared.segment} ${styles.theme}`} aria-pressed={settings.theme === 'light'} onClick={() => onChange('theme', 'light')}>
              <Sun size={16} aria-hidden="true" /> Light
            </button>
            <button type="button" className={`${shared.segment} ${styles.theme}`} aria-pressed={settings.theme === 'dark'} onClick={() => onChange('theme', 'dark')}>
              <Moon size={16} aria-hidden="true" /> Dark
            </button>
          </div>
        </div>

        <ul className={styles.list}>
          {OPTIONS.map((opt) => (
            <li key={opt.key} className={styles.option}>
              <input
                id={`setting-${opt.key}`}
                className={styles.checkbox}
                type="checkbox"
                checked={settings[opt.key]}
                onChange={(e) => onChange(opt.key, e.target.checked)}
                aria-describedby={`setting-${opt.key}-help`}
              />
              <label className={styles.optionLabel} htmlFor={`setting-${opt.key}`}>{opt.label}</label>
              <p id={`setting-${opt.key}-help`} className={styles.optionHelp}>{opt.help}</p>
            </li>
          ))}
        </ul>
        <button type="button" className={shared.button} onClick={onReset} disabled={isDefault}>
          Reset to defaults
        </button>
      </section>

      <section className={shared.card} aria-labelledby="data-heading">
        <h2 id="data-heading" className={shared.cardTitle}>Data source</h2>
        <dl className={styles.facts}>
          <dt>Records loaded</dt>
          <dd>{ready ? transactions.length : 'Loading…'}</dd>
          <dt>Reporting period</dt>
          <dd>{range ? formatRange(range, 'long') : '—'}</dd>
          <dt>Files</dt>
          <dd>transactions.json, summary_reference.json</dd>
          <dt>Currency</dt>
          <dd>Indian rupees (₹), Indian digit grouping</dd>
        </dl>
      </section>
    </div>
  );
}
