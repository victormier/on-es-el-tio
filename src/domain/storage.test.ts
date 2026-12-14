import { describe, expect, it } from 'vitest';
import { createTioStore, parseFound, parseHidden, STORAGE_KEYS } from './storage';

function memoryStorage(initial: Record<string, string> = {}) {
  const data = new Map(Object.entries(initial));
  return {
    data,
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => void data.set(key, value),
  };
}

const tio = { id: 'h:1', lat: 41.39, lng: 2.17, placedAt: 1 };

describe('storage parsing', () => {
  it('tolerates corrupt JSON', () => {
    expect(parseHidden('{not json')).toEqual([]);
    expect(parseFound('[oops')).toEqual(new Set());
    expect(parseHidden('{"id":"x"}')).toEqual([]);
  });

  it('keeps only well-formed entries', () => {
    const raw = JSON.stringify([tio, { id: 2 }, null, { ...tio, id: 'h:2', lat: 'a' }]);
    expect(parseHidden(raw)).toEqual([tio]);
    expect(parseFound(JSON.stringify(['w:1:2:0', 7, null]))).toEqual(new Set(['w:1:2:0']));
  });
});

describe('tió store', () => {
  it('starts empty from corrupt storage and persists changes', () => {
    const storage = memoryStorage({ [STORAGE_KEYS.hidden]: 'garbage', [STORAGE_KEYS.found]: '{' });
    const store = createTioStore(storage);
    expect(store.getSnapshot().hidden).toEqual([]);
    store.addHidden(tio);
    expect(JSON.parse(storage.data.get(STORAGE_KEYS.hidden)!)).toEqual([tio]);
    expect(createTioStore(storage).getSnapshot().hidden).toEqual([tio]);
  });

  it('marks hidden tiós found by removing them and wild ones by remembering the id', () => {
    const storage = memoryStorage();
    const store = createTioStore(storage);
    let notified = 0;
    store.subscribe(() => notified++);
    store.addHidden(tio);
    store.markFound({ kind: 'hidden', tio });
    store.markFound({ kind: 'wild', tio: { id: 'w:1:1:0', lat: 0, lng: 0, name: 'Tió Pepet' } });
    expect(store.getSnapshot().hidden).toEqual([]);
    expect(createTioStore(storage).getSnapshot().found).toEqual(new Set(['w:1:1:0']));
    expect(notified).toBe(3);
  });

  it('imports shared tiós once, skipping any within 10 m of one already hidden', () => {
    const storage = memoryStorage();
    const store = createTioStore(storage);
    store.addHidden(tio);
    let notified = 0;
    store.subscribe(() => notified++);
    const nearby = { lat: tio.lat + 0.00005, lng: tio.lng };
    const elsewhere = { lat: 41.4, lng: 2.18 };
    store.importHidden([nearby, elsewhere, elsewhere], 99);
    const hidden = createTioStore(storage).getSnapshot().hidden;
    expect(hidden.map(({ lat, lng, placedAt }) => ({ lat, lng, placedAt }))).toEqual([
      { lat: tio.lat, lng: tio.lng, placedAt: 1 },
      { ...elsewhere, placedAt: 99 },
    ]);
    store.importHidden([elsewhere, nearby]);
    expect(store.getSnapshot().hidden).toHaveLength(2);
    expect(notified).toBe(1);
  });

  it('keeps working in memory when storage throws', () => {
    const store = createTioStore({
      getItem: () => {
        throw new Error('denied');
      },
      setItem: () => {
        throw new Error('quota');
      },
    });
    store.addHidden(tio);
    expect(store.getSnapshot().hidden).toEqual([tio]);
  });
});
