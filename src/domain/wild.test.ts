import { beforeAll, describe, expect, it } from 'vitest';
import { distanceMeters, type LatLng } from './geo';
import { loadLand, type LandIndex } from './land';
import { cellOf, createWildWorld, type WildWorld } from './wild';

let land: LandIndex;
let world: WildWorld;

beforeAll(async () => {
  land = await loadLand();
  world = createWildWorld(land);
});

const NONE = new Set<string>();

function meanCountAround(lat: number, lng: number, radius = 3): number {
  const { ix, iy } = cellOf(lat, lng);
  let total = 0;
  let cells = 0;
  for (let dx = -radius; dx <= radius; dx++) {
    for (let dy = -radius; dy <= radius; dy++) {
      total += world.cellTios(ix + dx, iy + dy).length;
      cells++;
    }
  }
  return total / cells;
}

describe('land index', () => {
  it('knows land from sea', () => {
    expect(land.isLand(41.3874, 2.1686)).toBe(true);
    expect(land.isLand(40.4168, -3.7038)).toBe(true);
    expect(land.isLand(40.0, 4.0 + 1.5)).toBe(false);
    expect(land.isLand(35, -40)).toBe(false);
  });
});

describe('wild tió generator', () => {
  it('is deterministic per cell', () => {
    const { ix, iy } = cellOf(41.3874, 2.1686);
    const fresh = createWildWorld(land);
    expect(fresh.cellTios(ix, iy)).toEqual(world.cellTios(ix, iy));
    expect(world.cellTios(ix, iy).map((t) => t.id)).toEqual(
      world.cellTios(ix, iy).map((_, k) => `w:${ix}:${iy}:${k}`),
    );
  });

  it('places every tió on land', () => {
    const inland = [
      [41.3874, 2.1686],
      [41.98, 2.82],
      [40.4168, -3.7038],
      [45.764, 4.8357],
      [48.8566, 2.3522],
      [-33.8688, 151.2093],
      [64.1466, -21.9426],
    ] as const;
    for (const [lat, lng] of inland) {
      const { ix, iy } = cellOf(lat, lng);
      for (let dx = -5; dx <= 5; dx++) {
        for (let dy = -5; dy <= 5; dy++) {
          for (const tio of world.cellTios(ix + dx, iy + dy)) expect(land.isLand(tio.lat, tio.lng), tio.id).toBe(true);
        }
      }
    }
  });

  it('never places tiós in the open sea', () => {
    const { ix, iy } = cellOf(35, -40);
    expect(world.cellTios(ix, iy)).toEqual([]);
    expect(world.wildTiosInBounds({ south: 34.9, north: 35.1, west: -40.1, east: -39.9 }, NONE)).toEqual([]);
  });

  it('expects about 1 tió per cell in Catalonia, 0.3 in Spain and 0.03 elsewhere', () => {
    const catalonia = meanCountAround(41.8, 1.6, 20);
    const madrid = meanCountAround(40.4168, -3.7038, 20);
    const lyon = meanCountAround(45.764, 4.8357, 20);
    expect(catalonia).toBeGreaterThan(0.85);
    expect(catalonia).toBeLessThan(1.15);
    expect(madrid).toBeGreaterThan(0.24);
    expect(madrid).toBeLessThan(0.36);
    expect(lyon).toBeGreaterThan(0.015);
    expect(lyon).toBeLessThan(0.05);
    expect(catalonia / madrid).toBeGreaterThan(2.5);
    expect(madrid / lyon).toBeGreaterThan(6);
  });

  it('leaves most cells outside Spain empty', () => {
    const { ix, iy } = cellOf(45.764, 4.8357);
    const counts = Array.from({ length: 200 }, (_, k) => world.cellTios(ix + k, iy).length);
    expect(counts.filter((n) => n === 0).length).toBeGreaterThan(170);
  });

  it('finds a wild tió from the French countryside, where they are sparse', async () => {
    const origin = { lat: 45.2, lng: 3.0 };
    const started = performance.now();
    const nearest = await world.nearestWildTio(origin.lat, origin.lng, NONE);
    expect(nearest).not.toBeNull();
    expect(land.isLand(nearest!.lat, nearest!.lng)).toBe(true);
    expect(distanceMeters(origin, nearest!)).toBeLessThan(40_000);
    expect(performance.now() - started).toBeLessThan(500);
  });

  it('finds a nearby wild tió from Barcelona', async () => {
    const origin = { lat: 41.3874, lng: 2.1686 };
    const nearest = await world.nearestWildTio(origin.lat, origin.lng, NONE);
    expect(nearest).not.toBeNull();
    expect(distanceMeters(origin, nearest!)).toBeLessThan(2500);
  });

  it('skips found tiós when searching for the nearest one', async () => {
    const origin = { lat: 41.3874, lng: 2.1686 };
    const first = (await world.nearestWildTio(origin.lat, origin.lng, NONE))!;
    const second = await world.nearestWildTio(origin.lat, origin.lng, new Set([first.id]));
    expect(second).not.toBeNull();
    expect(second!.id).not.toBe(first.id);
  });

  it('excludes found tiós from the visible set', () => {
    const bounds = { south: 41.38, north: 41.4, west: 2.16, east: 2.18 };
    const all = world.wildTiosInBounds(bounds, NONE);
    expect(all.length).toBeGreaterThan(0);
    const without = world.wildTiosInBounds(bounds, new Set([all[0]!.id]));
    expect(without.map((t) => t.id)).not.toContain(all[0]!.id);
    expect(without).toHaveLength(all.length - 1);
  });

  it('aggregates zoomed-out views into bubbles weighted toward Catalonia', () => {
    const europe = { south: 36, north: 50, west: -10, east: 10 };
    const clusters = world.clustersInBounds(europe, 5);
    expect(clusters.length).toBeGreaterThan(5);
    expect(clusters.length).toBeLessThanOrEqual(90);
    for (const c of clusters) expect(c.count).toBeGreaterThan(0);
    const near = (lat: number, lng: number) =>
      clusters.reduce((best, c) =>
        distanceMeters({ lat, lng }, c) < distanceMeters({ lat, lng }, best) ? c : best,
      );
    expect(near(41.8, 1.8).count).toBeGreaterThan(near(46.5, 2.5).count);
  });

  it('gives different cells different names and positions', () => {
    const a = world.cellTios(...Object.values(cellOf(41.39, 2.17)) as [number, number]);
    const b = world.cellTios(...Object.values(cellOf(41.45, 2.25)) as [number, number]);
    expect(a[0]).not.toEqual(b[0]);
    for (const tio of [...a, ...b]) expect(tio.name).toMatch(/^Tió /);
  });

  describe('with a precise water mask', () => {
    const { ix, iy } = cellOf(41.3874, 2.1686);
    const midLng = (ix + 0.5) * 0.02;
    const eastIsWater = (p: LatLng) => p.lng > midLng;

    it('keeps tiós out of the water without renaming the ones on land', () => {
      const coarse = new Map(world.cellTios(ix, iy).map((t) => [t.id, t]));
      const masked = world.cellTios(ix, iy, eastIsWater);
      expect(masked.length).toBeGreaterThanOrEqual(1);
      for (const tio of masked) {
        expect(eastIsWater(tio), tio.id).toBe(false);
        expect(tio.id).toMatch(new RegExp(`^w:${ix}:${iy}:\\d+$`));
        if (coarse.has(tio.id)) expect(tio).toEqual(coarse.get(tio.id));
      }
      expect(createWildWorld(land).cellTios(ix, iy, eastIsWater)).toEqual(masked);
      expect(world.cellTios(ix, iy, eastIsWater)).toEqual(masked);
    });

    it('still fills a cell whose first candidates are in the water', () => {
      const first = world.cellTios(ix, iy);
      const firstAreWater = (p: LatLng) => first.some((t) => t.lat === p.lat && t.lng === p.lng);
      const masked = world.cellTios(ix, iy, firstAreWater);
      expect(masked.length).toBeGreaterThanOrEqual(1);
      for (const tio of masked) expect(first.map((t) => t.id)).not.toContain(tio.id);
    });

    it('leaves a cell empty when the map shows only water or is not known yet', () => {
      expect(world.cellTios(ix, iy, () => true)).toEqual([]);
      expect(world.cellTios(ix, iy, () => undefined)).toEqual([]);
    });

    it('filters the visible set', () => {
      const bounds = { south: 41.36, north: 41.42, west: 2.14, east: 2.2 };
      const visible = world.wildTiosInBounds(bounds, NONE, eastIsWater);
      expect(visible.length).toBeGreaterThan(0);
      expect(visible.filter(eastIsWater)).toEqual([]);
    });

    it('never sends the compass to a tió in the water', async () => {
      const origin = { lat: 41.3874, lng: 2.1686 };
      const nearIsWater = async (p: LatLng) => distanceMeters(origin, p) < 1500;
      const nearest = await world.nearestWildTio(origin.lat, origin.lng, NONE, nearIsWater);
      expect(nearest).not.toBeNull();
      expect(distanceMeters(origin, nearest!)).toBeGreaterThanOrEqual(1500);
      expect(distanceMeters(origin, nearest!)).toBeLessThan(4000);
    });
  });
});
