import logoMark from '../assets/logo-mark.svg';
import SearchBox from './SearchBox.jsx';
import NotificationMenu from './NotificationMenu.jsx';
import UserMenu from './UserMenu.jsx';
import styles from '../styles/Topbar.module.css';

export default function Topbar({ transactions, alerts, theme, onThemeChange, onOpenTransactions }) {
  return (
    <header className={styles.topbar}>
      <a className={styles.brand} href="#overview" aria-label="Grove & Glow, go to overview">
        <img src={logoMark} width="32" height="32" alt="" />
      </a>
      <SearchBox transactions={transactions} onSearch={onOpenTransactions} />
      <div className={styles.actions}>
        <NotificationMenu alerts={alerts} onSelect={onOpenTransactions} />
        <UserMenu theme={theme} onThemeChange={onThemeChange} />
      </div>
    </header>
  );
}
