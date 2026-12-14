import { useSyncExternalStore } from 'react';

export type Route = 'home' | 'config' | 'map' | 'compass';

const HASHES: Record<Route, string> = {
  home: '#/',
  config: '#/configurar',
  map: '#/mapa',
  compass: '#/bruixola',
};

const NAVIGATE_EVENT = 'tio:navigate';

function currentRoute(): Route {
  const hash = window.location.hash;
  const match = (Object.keys(HASHES) as Route[]).find((route) => HASHES[route] === hash);
  return match ?? 'home';
}

function subscribe(onChange: () => void) {
  const events = ['hashchange', 'popstate', NAVIGATE_EVENT];
  events.forEach((e) => window.addEventListener(e, onChange));
  return () => events.forEach((e) => window.removeEventListener(e, onChange));
}

export function useRoute(): Route {
  return useSyncExternalStore(subscribe, currentRoute);
}

export function navigate(route: Route) {
  window.history.pushState({ inApp: true }, '', HASHES[route]);
  window.dispatchEvent(new Event(NAVIGATE_EVENT));
}

export function goHome() {
  if ((window.history.state as { inApp?: boolean } | null)?.inApp) {
    window.history.back();
    return;
  }
  window.history.replaceState(null, '', HASHES.home);
  window.dispatchEvent(new Event(NAVIGATE_EVENT));
}
