import { useCallback, useEffect, useState } from 'react';

export const DEFAULT_SETTINGS = { theme: 'light', compactTables: false, showValidation: true, sidebarCollapsed: false };
const STORAGE_KEY = 'grove-glow-settings';

function load() {
  try {
    const saved = JSON.parse(window.localStorage.getItem(STORAGE_KEY));
    if (saved && typeof saved === 'object') return { ...DEFAULT_SETTINGS, ...saved };
  } catch {
    /* storage unavailable or corrupt: use defaults */
  }
  const prefersDark = window.matchMedia?.('(prefers-color-scheme: dark)').matches;
  return { ...DEFAULT_SETTINGS, theme: prefersDark ? 'dark' : 'light' };
}

// Display preferences, persisted in this browser only.
export default function useSettings() {
  const [settings, setSettings] = useState(load);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
    } catch {
      /* preferences just won't persist */
    }
  }, [settings]);

  const update = useCallback((key, value) => setSettings((s) => ({ ...s, [key]: value })), []);
  const reset = useCallback(() => setSettings(DEFAULT_SETTINGS), []);
  return { settings, update, reset };
}
