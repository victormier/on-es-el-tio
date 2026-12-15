import { useSyncExternalStore } from 'react';
import type { MapStyle } from '../domain/map';

const STORAGE_KEY = 'tio:map-style';

const listeners = new Set<() => void>();
let style: MapStyle = read();

function read(): MapStyle {
  try {
    return window.localStorage.getItem(STORAGE_KEY) === 'satellite' ? 'satellite' : 'street';
  } catch {
    return 'street';
  }
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function setMapStyle(next: MapStyle) {
  style = next;
  try {
    window.localStorage.setItem(STORAGE_KEY, next);
  } catch {
    // Storage full or disabled: the choice still holds until the page closes.
  }
  listeners.forEach((listener) => listener());
}

export function useMapStyle(): MapStyle {
  return useSyncExternalStore(subscribe, () => style);
}
