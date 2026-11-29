import { useEffect, useState } from 'react';

export const ROUTES = ['overview', 'transactions', 'products', 'insights', 'settings'];

function readRoute() {
  const hash = window.location.hash.replace('#', '');
  return ROUTES.includes(hash) ? hash : 'overview';
}

// Tiny hash router: #overview, #transactions, #products, #insights, #settings.
export default function useHashRoute() {
  const [route, setRoute] = useState(readRoute);

  useEffect(() => {
    const onHashChange = () => setRoute(readRoute());
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  return route;
}
