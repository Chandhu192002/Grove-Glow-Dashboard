import { ArrowRight, Sprout } from 'lucide-react';
import styles from '../styles/HighlightBanner.module.css';

export default function HighlightBanner({ headline, detail }) {
  return (
    <section className={styles.banner} aria-label="Highlight">
      <span className={styles.badge} aria-hidden="true"><Sprout size={28} /></span>
      <div className={styles.text}>
        <h2 className={styles.headline}>{headline}</h2>
        <p className={styles.detail}>{detail}</p>
      </div>
      <a className={styles.cta} href="#insights">View insights <ArrowRight size={16} aria-hidden="true" /></a>
    </section>
  );
}
