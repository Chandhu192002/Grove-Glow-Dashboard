import { useEffect, useState } from 'react';

const base = import.meta.env.BASE_URL;

async function loadJson(file, signal) {
  const response = await fetch(`${base}${file}`, { signal });
  if (!response.ok) throw new Error(`${file}: HTTP ${response.status}`);
  return response.json();
}

// Loads the transaction fixture (required) and the reference summary (optional,
// only used to cross-check the calculated metrics).
export default function useTransactions() {
  const [state, setState] = useState({ status: 'loading', transactions: [], reference: null, error: null });

  useEffect(() => {
    const controller = new AbortController();

    async function load() {
      try {
        const transactions = await loadJson('transactions.json', controller.signal);
        if (!Array.isArray(transactions)) throw new Error('transactions.json is not an array');
        const reference = await loadJson('summary_reference.json', controller.signal).catch((err) => {
          if (err.name === 'AbortError') throw err;
          return null;
        });
        setState({ status: 'ready', transactions, reference, error: null });
      } catch (err) {
        if (err.name === 'AbortError') return;
        setState({ status: 'error', transactions: [], reference: null, error: err.message });
      }
    }

    load();
    return () => controller.abort();
  }, []);

  return state;
}
