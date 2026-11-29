// Recharts needs concrete colours, so the two themes are mirrored here (keep in sync with base.css).
export const PALETTES = {
  light: { primary: '#1c6b58', sage: '#b9de82', amber: '#e9b86a', coral: '#d9826b', teal: '#3e8e9e', grid: '#dae6dc', axis: '#5b6c64', track: '#e9f0e5', tooltipBg: '#ffffff', tooltipText: '#21352e' },
  dark: { primary: '#5bc59a', sage: '#b9de82', amber: '#e9b86a', coral: '#e58f7a', teal: '#6fb7c6', grid: '#2a4238', axis: '#9fb3a8', track: '#223a31', tooltipBg: '#1a2d26', tooltipText: '#e3eee8' },
};

export const statusColor = (palette, status) =>
  ({ Completed: palette.primary, Pending: palette.amber, Refunded: palette.coral })[status] ?? palette.teal;

export const categoryColors = (palette) => [palette.primary, palette.teal, palette.amber, palette.coral, palette.sage];

const compact = new Intl.NumberFormat('en-IN', { notation: 'compact', maximumFractionDigits: 1 });
export const formatCompact = (value) => compact.format(value);
