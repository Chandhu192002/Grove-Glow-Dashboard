import { useRef, useState } from 'react';
import { Bell, Clock, Info, RotateCcw } from 'lucide-react';
import useDismiss from '../hooks/useDismiss.js';
import styles from '../styles/Menu.module.css';

const ICONS = { pending: Clock, refunded: RotateCcw, info: Info };

export default function NotificationMenu({ alerts, onSelect }) {
  const [open, setOpen] = useState(false);
  const [read, setRead] = useState(false);
  const wrapRef = useRef(null);
  const buttonRef = useRef(null);
  useDismiss(open, wrapRef, () => setOpen(false), buttonRef);

  const unread = read ? 0 : alerts.filter((a) => a.action).length;

  return (
    <div className={styles.wrap} ref={wrapRef}>
      <button
        ref={buttonRef}
        type="button"
        className={styles.iconButton}
        aria-label={unread ? `Notifications, ${unread} unread` : 'Notifications'}
        aria-haspopup="true"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
      >
        <Bell size={20} aria-hidden="true" />
        {unread > 0 && <span className={styles.badge} aria-hidden="true">{unread}</span>}
      </button>

      {open && (
        <div className={styles.panel} role="region" aria-label="Notifications">
          <div className={styles.panelHead}>
            <h2 className={styles.panelTitle}>Notifications</h2>
            <button type="button" className={styles.textButton} onClick={() => setRead(true)} disabled={read || unread === 0}>
              Mark all as read
            </button>
          </div>
          {alerts.length === 0 ? (
            <p className={styles.empty}>You&apos;re all caught up.</p>
          ) : (
            <ul>
              {alerts.map((alert) => {
                const Icon = ICONS[alert.kind] ?? Info;
                const content = (
                  <>
                    <span className={`${styles.tile} ${styles[alert.tone]}`}><Icon size={18} aria-hidden="true" /></span>
                    <span className={styles.itemText}>
                      <span className={styles.itemTitle}>{alert.title}</span>
                      <span className={styles.itemDetail}>{alert.detail}</span>
                    </span>
                  </>
                );
                return (
                  <li key={alert.id}>
                    {alert.action ? (
                      <button
                        type="button"
                        className={styles.item}
                        onClick={() => {
                          setOpen(false);
                          setRead(true);
                          onSelect(alert.action);
                        }}
                      >
                        {content}
                      </button>
                    ) : (
                      <div className={styles.item}>{content}</div>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
