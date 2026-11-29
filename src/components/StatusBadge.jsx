import styles from '../styles/StatusBadge.module.css';

const VARIANTS = {
  Completed: styles.completed,
  Pending: styles.pending,
  Refunded: styles.refunded,
};

// The status is always written out as text, so it never relies on colour alone.
export default function StatusBadge({ status }) {
  return <span className={`${styles.badge} ${VARIANTS[status] ?? ''}`}>{status}</span>;
}
