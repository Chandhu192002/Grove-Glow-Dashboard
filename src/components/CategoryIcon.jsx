import { Droplets, Leaf, ShoppingBag, Sparkles } from 'lucide-react';
import styles from '../styles/CategoryIcon.module.css';

const CATEGORIES = {
  Skincare: { Icon: Droplets, tone: 'teal' },
  Wellness: { Icon: Leaf, tone: 'green' },
  'Personal Care': { Icon: Sparkles, tone: 'amber' },
  Accessories: { Icon: ShoppingBag, tone: 'coral' },
};

// Product "thumbnail": a tinted tile with a category icon (the data has no product photos).
export default function CategoryIcon({ category, size = 'md' }) {
  const { Icon, tone } = CATEGORIES[category] ?? { Icon: Leaf, tone: 'green' };
  return (
    <span className={`${styles.tile} ${styles[tone]} ${styles[size]}`} aria-hidden="true">
      <Icon size={size === 'lg' ? 28 : 18} />
    </span>
  );
}
