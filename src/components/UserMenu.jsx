import { useRef, useState } from 'react';
import { Moon, Settings, Sun } from 'lucide-react';
import useDismiss from '../hooks/useDismiss.js';
import styles from '../styles/Menu.module.css';

export default function UserMenu({ theme, onThemeChange }) {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef(null);
  const buttonRef = useRef(null);
  const close = () => setOpen(false);
  useDismiss(open, wrapRef, close, buttonRef);
  const dark = theme === 'dark';

  return (
    <div className={styles.wrap} ref={wrapRef}>
      <button
        ref={buttonRef}
        type="button"
        className={styles.avatar}
        aria-label="Account menu"
        aria-haspopup="true"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
      >
        GG
      </button>
      {open && (
        <div className={`${styles.panel} ${styles.narrow}`} role="region" aria-label="Account">
          <div className={styles.panelHead}>
            <div>
              <h2 className={styles.panelTitle}>Grove &amp; Glow</h2>
              <p className={styles.itemDetail}>Operations dashboard</p>
            </div>
          </div>
          <ul>
            <li>
              <a className={styles.item} href="#settings" onClick={close}>
                <span className={`${styles.tile} ${styles.green}`}><Settings size={18} aria-hidden="true" /></span>
                <span className={styles.itemTitle}>Settings</span>
              </a>
            </li>
            <li>
              <button type="button" className={styles.item} onClick={() => onThemeChange(dark ? 'light' : 'dark')}>
                <span className={`${styles.tile} ${styles.teal}`}>
                  {dark ? <Sun size={18} aria-hidden="true" /> : <Moon size={18} aria-hidden="true" />}
                </span>
                <span className={styles.itemTitle}>{dark ? 'Switch to light theme' : 'Switch to dark theme'}</span>
              </button>
            </li>
          </ul>
        </div>
      )}
    </div>
  );
}
