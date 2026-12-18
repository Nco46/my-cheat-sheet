import { useEffect, useState } from 'react';

const readRoute = () => window.location.hash.replace(/^#\/?/, '').split(/[/?]/)[0];

/** Navigation par #/<vue> : fonctionne en file:// sans serveur ni routeur. */
export function useHashRoute(validIds: readonly string[], fallback: string): string {
  const [route, setRoute] = useState(readRoute);
  useEffect(() => {
    const onChange = () => setRoute(readRoute());
    window.addEventListener('hashchange', onChange);
    return () => window.removeEventListener('hashchange', onChange);
  }, []);
  return validIds.includes(route) ? route : fallback;
}
