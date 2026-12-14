import { useSyncExternalStore } from 'react';
import type { LatLng } from '../domain/geo';
import { formatHash, parseHash, type HashState, type MapView } from '../domain/hashState';

export type Route = 'home' | 'config' | 'map' | 'compass';

const HASHES: Record<Route, string> = {
  home: '#/',
  config: '#/configurar',
  map: '#/mapa',
  compass: '#/bruixola',
};

const NAVIGATE_EVENT = 'tio:navigate';

export function readHash(): HashState {
  return parseHash(window.location.hash);
}

export function replaceHash(update: (state: HashState) => HashState) {
  const next = formatHash(update(readHash()));
  if (next !== window.location.hash) window.history.replaceState(window.history.state, '', next);
}

export function initialView(fallback: MapView): MapView & { fromUrl: boolean } {
  const { view } = readHash();
  return { ...(view ?? fallback), fromUrl: view !== null };
}

export function takeSharedTios(): LatLng[] {
  const { tios } = readHash();
  if (tios.length > 0) replaceHash((state) => ({ ...state, tios: [] }));
  return tios;
}

export function shareUrl(tios: readonly LatLng[]): string {
  const { origin, pathname } = window.location;
  return `${origin}${pathname}${formatHash({ path: HASHES.map, view: null, tios: [...tios] })}`;
}

function currentRoute(): Route {
  const { path } = readHash();
  const match = (Object.keys(HASHES) as Route[]).find((route) => HASHES[route] === path);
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
