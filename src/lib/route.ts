import { useEffect, useState } from 'react';

export const VIEWS = ['home', 'talk', 'diary', 'exercises', 'read', 'therapists', 'community', 'moderate', 'help'] as const;
export type View = (typeof VIEWS)[number];

export interface Route {
  view: View;
  /** What follows the slash, such as an article name. */
  item: string;
}

export function parseRoute(hash: string): Route {
  const [name, item = ''] = hash.replace(/^#/, '').split('/');
  const view = VIEWS.find((candidate) => candidate === name);
  return view ? { view, item } : { view: 'home', item: '' };
}

export function useRoute(onChange: () => void): Route {
  const [route, setRoute] = useState(() => parseRoute(window.location.hash));
  useEffect(() => {
    const onHashChange = () => {
      setRoute(parseRoute(window.location.hash));
      onChange();
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, [onChange]);
  return route;
}
