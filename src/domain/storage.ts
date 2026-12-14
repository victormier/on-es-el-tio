import { useSyncExternalStore } from 'react';
import { distanceMeters, type LatLng } from './geo';
import type { HiddenTio, TioRef } from './tio';

const SAME_SPOT_METERS = 10;

export const STORAGE_KEYS = { hidden: 'tio:hidden', found: 'tio:found' } as const;

export type TioSnapshot = {
  hidden: readonly HiddenTio[];
  found: ReadonlySet<string>;
};

type KeyValueStorage = Pick<Storage, 'getItem' | 'setItem'>;

function parseJsonArray(raw: string | null): unknown[] {
  if (raw === null) return [];
  try {
    const value: unknown = JSON.parse(raw);
    return Array.isArray(value) ? value : [];
  } catch {
    return [];
  }
}

function isHiddenTio(value: unknown): value is HiddenTio {
  if (typeof value !== 'object' || value === null) return false;
  const v = value as Record<string, unknown>;
  return (
    typeof v.id === 'string' &&
    Number.isFinite(v.lat) &&
    Number.isFinite(v.lng) &&
    Number.isFinite(v.placedAt)
  );
}

export function parseHidden(raw: string | null): HiddenTio[] {
  return parseJsonArray(raw)
    .filter(isHiddenTio)
    .map(({ id, lat, lng, placedAt }) => ({ id, lat, lng, placedAt }));
}

export function parseFound(raw: string | null): Set<string> {
  return new Set(parseJsonArray(raw).filter((v): v is string => typeof v === 'string'));
}

function safeGet(storage: KeyValueStorage | null, key: string): string | null {
  try {
    return storage?.getItem(key) ?? null;
  } catch {
    return null;
  }
}

function safeSet(storage: KeyValueStorage | null, key: string, value: unknown): void {
  try {
    storage?.setItem(key, JSON.stringify(value));
  } catch {
    // Storage full or disabled: the in-memory snapshot still drives the UI.
  }
}

export function createTioStore(storage: KeyValueStorage | null) {
  const listeners = new Set<() => void>();
  let snapshot: TioSnapshot = read();

  function read(): TioSnapshot {
    return {
      hidden: parseHidden(safeGet(storage, STORAGE_KEYS.hidden)),
      found: parseFound(safeGet(storage, STORAGE_KEYS.found)),
    };
  }

  function commit(next: TioSnapshot) {
    if (next.hidden !== snapshot.hidden) safeSet(storage, STORAGE_KEYS.hidden, next.hidden);
    if (next.found !== snapshot.found) safeSet(storage, STORAGE_KEYS.found, [...next.found]);
    snapshot = next;
    listeners.forEach((listener) => listener());
  }

  return {
    getSnapshot: () => snapshot,
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    reload() {
      snapshot = read();
      listeners.forEach((listener) => listener());
    },
    addHidden(tio: HiddenTio) {
      commit({ ...snapshot, hidden: [...snapshot.hidden, tio] });
    },
    importHidden(positions: readonly LatLng[], now = Date.now()) {
      const hidden = [...snapshot.hidden];
      for (const { lat, lng } of positions) {
        if (hidden.some((t) => distanceMeters(t, { lat, lng }) < SAME_SPOT_METERS)) continue;
        hidden.push({ id: newHiddenTioId(), lat, lng, placedAt: now });
      }
      if (hidden.length > snapshot.hidden.length) commit({ ...snapshot, hidden });
    },
    removeHidden(id: string) {
      commit({ ...snapshot, hidden: snapshot.hidden.filter((t) => t.id !== id) });
    },
    markFound(ref: TioRef) {
      if (ref.kind === 'hidden') {
        commit({ ...snapshot, hidden: snapshot.hidden.filter((t) => t.id !== ref.tio.id) });
      } else {
        commit({ ...snapshot, found: new Set([...snapshot.found, ref.tio.id]) });
      }
    },
  };
}

function browserStorage(): Storage | null {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

export const tioStore = createTioStore(typeof window === 'undefined' ? null : browserStorage());

if (typeof window !== 'undefined') {
  window.addEventListener('storage', (event) => {
    if (event.key === STORAGE_KEYS.hidden || event.key === STORAGE_KEYS.found) tioStore.reload();
  });
}

export function useTioStore(): TioSnapshot {
  return useSyncExternalStore(tioStore.subscribe, tioStore.getSnapshot);
}

export function newHiddenTioId(): string {
  return `h:${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
}
