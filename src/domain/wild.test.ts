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

function meanCountAround(lat: number, lng: number): number {
  const { ix, iy } = cellOf(lat, lng);
  let total = 0;
  let cells = 0;
  for (let dx = -3; dx <= 3; dx++) {
    for (let dy = -3; dy <= 3; dy++) {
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

  it('puts at least one tió in every land cell, all on land', () => {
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
      const tios = world.cellTios(ix, iy);
      expect(tios.length, `${lat},${lng}`).toBeGreaterThanOrEqual(1);
      for (const tio of tios) expect(land.isLand(tio.lat, tio.lng)).toBe(true);
    }
  });

  it('never places tiós in the open sea', () => {
    const { ix, iy } = cellOf(35, -40);
    expect(world.cellTios(ix, iy)).toEqual([]);
    expect(world.wildTiosInBounds({ south: 34.9, north: 35.1, west: -40.1, east: -39.9 }, NONE)).toEqual([]);
  });

  it('is denser in Catalonia than in Spain, and in Spain than in France', () => {
    const catalonia = meanCountAround(41.6, 1.85);
    const madrid = meanCountAround(40.4168, -3.7038);
    const lyon = meanCountAround(45.764, 4.8357);
    expect(catalonia).toBeGreaterThan(madrid);
    expect(madrid).toBeGreaterThan(lyon);
    expect(lyon).toBe(1);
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
