import type { Bounds, LatLng } from './geo';
import { distanceMeters } from './geo';
import type { LandIndex } from './land';
import { perCellAt } from './density';
import { wildTioName } from './names';
import { hashInts, mulberry32 } from './random';
import type { WildTio } from './tio';

export const CELL_DEG = 0.02;
export const INDIVIDUAL_MIN_ZOOM = 13;

const MAX_INDIVIDUAL_TIOS = 400;
const MAX_INDIVIDUAL_CELLS = 2500;
const CELL_SAMPLE_GRID = 5;
const CLUSTER_SAMPLE_GRID = 8;
const BUBBLE_SPACING_PX = 120;
const MAX_BUBBLES = 90;
const EXACT_CLUSTER_MAX_LEVEL = 2;
const NEAREST_MAX_RINGS = 30;
const CANDIDATE_FACTOR = 4;

// undefined means "not known yet": selection stops there so a tió never appears and then moves.
export type WaterProbe = (p: LatLng, index: number) => boolean | undefined;
export type AsyncWaterProbe = (p: LatLng) => Promise<boolean>;

const COARSE_ONLY: WaterProbe = () => false;

type Cell = { count: number; candidates: readonly WildTio[] };
const EMPTY_CELL: Cell = { count: 0, candidates: [] };

export type Cluster = { id: string; lat: number; lng: number; count: number };

export type WildWorld = {
  cellTios(ix: number, iy: number, isWater?: WaterProbe): readonly WildTio[];
  wildTiosInBounds(bounds: Bounds, found: ReadonlySet<string>, isWater?: WaterProbe): WildTio[];
  clustersInBounds(bounds: Bounds, zoom: number): Cluster[];
  nearestWildTio(
    lat: number,
    lng: number,
    found: ReadonlySet<string>,
    isWater?: AsyncWaterProbe,
  ): Promise<WildTio | null>;
};

export function cellOf(lat: number, lng: number): { ix: number; iy: number } {
  return { ix: Math.floor(lng / CELL_DEG), iy: Math.floor(lat / CELL_DEG) };
}

const round6 = (n: number) => Math.round(n * 1e6) / 1e6;

function clampBounds(b: Bounds): Bounds {
  return {
    south: Math.max(-85, b.south),
    north: Math.min(85, b.north),
    west: Math.max(-180, b.west),
    east: Math.min(180 - 1e-9, b.east),
  };
}

function landSamples(land: LandIndex, south: number, west: number, size: number, grid: number): LatLng[] {
  if (!land.mayHaveLand(south, west, south + size, west + size)) return [];
  const points: LatLng[] = [];
  for (let i = 0; i < grid; i++) {
    for (let j = 0; j < grid; j++) {
      const lat = south + ((i + 0.5) / grid) * size;
      const lng = west + ((j + 0.5) / grid) * size;
      if (land.isLand(lat, lng)) points.push({ lat, lng });
    }
  }
  return points;
}

function generateCell(land: LandIndex, ix: number, iy: number): Cell {
  const south = iy * CELL_DEG;
  const west = ix * CELL_DEG;
  if (!land.mayHaveLand(south, west, south + CELL_DEG, west + CELL_DEG)) return EMPTY_CELL;

  const random = mulberry32(hashInts(ix, iy));
  const perCell = perCellAt(south + CELL_DEG / 2, west + CELL_DEG / 2);
  const spread = Math.floor(perCell / 2);
  let count = perCell - spread + Math.floor(random() * (2 * spread + 1));

  const wanted = count * CANDIDATE_FACTOR;
  let points: LatLng[] = [];
  for (let attempt = 0; attempt < wanted * 6 && points.length < wanted; attempt++) {
    // Open-sea cells inside a continent's bounding box must stay cheap for the nearest search.
    if (points.length === 0 && attempt >= count * 6) break;
    const lat = south + random() * CELL_DEG;
    const lng = west + random() * CELL_DEG;
    if (land.isLand(lat, lng)) points.push({ lat, lng });
  }
  if (points.length === 0) {
    points = landSamples(land, south, west, CELL_DEG, CELL_SAMPLE_GRID);
    count = 1;
  }

  const candidates = points.map((p, k) => {
    const id = `w:${ix}:${iy}:${k}`;
    return { id, lat: round6(p.lat), lng: round6(p.lng), name: wildTioName(id) };
  });
  return { count, candidates };
}

function selectTios(cell: Cell, isWater: WaterProbe): WildTio[] {
  const tios: WildTio[] = [];
  for (let k = 0; k < cell.candidates.length && tios.length < cell.count; k++) {
    const candidate = cell.candidates[k]!;
    const water = isWater(candidate, k);
    if (water === undefined) break;
    if (!water) tios.push(candidate);
  }
  return tios;
}

function clusterLevel(bounds: Bounds, zoom: number): number {
  const spacingDeg = (BUBBLE_SPACING_PX * 360) / (256 * 2 ** zoom);
  let level = Math.max(0, Math.round(Math.log2(spacingDeg / CELL_DEG)));
  const bubbleCount = (size: number) =>
    (Math.floor(bounds.east / size) - Math.floor(bounds.west / size) + 1) *
    (Math.floor(bounds.north / size) - Math.floor(bounds.south / size) + 1);
  while (bubbleCount(CELL_DEG * 2 ** level) > MAX_BUBBLES) level++;
  return level;
}

export function createWildWorld(land: LandIndex): WildWorld {
  const cellCache = new Map<string, Cell>();
  const clusterCache = new Map<string, Cluster | null>();

  function cellAt(ix: number, iy: number): Cell {
    const key = `${ix}:${iy}`;
    let cell = cellCache.get(key);
    if (!cell) cellCache.set(key, (cell = generateCell(land, ix, iy)));
    return cell;
  }

  function cellTios(ix: number, iy: number, isWater: WaterProbe = COARSE_ONLY): WildTio[] {
    return selectTios(cellAt(ix, iy), isWater);
  }

  async function cellTiosAsync(ix: number, iy: number, isWater: AsyncWaterProbe): Promise<WildTio[]> {
    const cell = cellAt(ix, iy);
    const water = await Promise.all(cell.candidates.map(isWater));
    return selectTios(cell, (_, k) => water[k]);
  }

  function exactCluster(id: string, level: number, sx: number, sy: number): Cluster | null {
    const span = 2 ** level;
    const tios: WildTio[] = [];
    for (let dx = 0; dx < span; dx++) {
      for (let dy = 0; dy < span; dy++) tios.push(...cellTios(sx * span + dx, sy * span + dy));
    }
    if (tios.length === 0) return null;
    const lat = tios.reduce((sum, t) => sum + t.lat, 0) / tios.length;
    const lng = tios.reduce((sum, t) => sum + t.lng, 0) / tios.length;
    return { id, lat, lng, count: tios.length };
  }

  function estimatedCluster(id: string, level: number, sx: number, sy: number): Cluster | null {
    const size = CELL_DEG * 2 ** level;
    const samples = landSamples(land, sy * size, sx * size, size, CLUSTER_SAMPLE_GRID);
    if (samples.length === 0) return null;
    const perCellSum = samples.reduce((sum, p) => sum + perCellAt(p.lat, p.lng), 0);
    const estimate = (perCellSum / CLUSTER_SAMPLE_GRID ** 2) * 4 ** level;
    // Sampling makes estimates land on suspiciously round fractions; a stable wobble reads as a real census.
    const wobble = 0.92 + mulberry32(hashInts(level, sx, sy))() * 0.16;
    const centroidLat = samples.reduce((sum, p) => sum + p.lat, 0) / samples.length;
    const centroidLng = samples.reduce((sum, p) => sum + p.lng, 0) / samples.length;
    // Halfway between land centroid and cell centre: mostly over land, rarely colliding with neighbours.
    return {
      id,
      lat: (centroidLat + (sy + 0.5) * size) / 2,
      lng: (centroidLng + (sx + 0.5) * size) / 2,
      count: Math.max(1, Math.round(estimate * wobble)),
    };
  }

  function cluster(level: number, sx: number, sy: number): Cluster | null {
    const id = `c:${level}:${sx}:${sy}`;
    if (!clusterCache.has(id)) {
      const build = level <= EXACT_CLUSTER_MAX_LEVEL ? exactCluster : estimatedCluster;
      clusterCache.set(id, build(id, level, sx, sy));
    }
    return clusterCache.get(id) ?? null;
  }

  return {
    cellTios,

    wildTiosInBounds(rawBounds, found, isWater) {
      const b = clampBounds(rawBounds);
      const min = cellOf(b.south, b.west);
      const max = cellOf(b.north, b.east);
      if ((max.ix - min.ix + 1) * (max.iy - min.iy + 1) > MAX_INDIVIDUAL_CELLS) return [];
      const center = cellOf((b.south + b.north) / 2, (b.west + b.east) / 2);
      const cells: { ix: number; iy: number }[] = [];
      for (let ix = min.ix; ix <= max.ix; ix++) {
        for (let iy = min.iy; iy <= max.iy; iy++) cells.push({ ix, iy });
      }
      cells.sort(
        (a, c) =>
          Math.hypot(a.ix - center.ix, a.iy - center.iy) - Math.hypot(c.ix - center.ix, c.iy - center.iy),
      );
      const result: WildTio[] = [];
      for (const { ix, iy } of cells) {
        for (const tio of cellTios(ix, iy, isWater)) {
          if (found.has(tio.id)) continue;
          if (result.length >= MAX_INDIVIDUAL_TIOS) return result;
          result.push(tio);
        }
      }
      return result;
    },

    clustersInBounds(rawBounds, zoom) {
      const b = clampBounds(rawBounds);
      const level = clusterLevel(b, zoom);
      const size = CELL_DEG * 2 ** level;
      const clusters: Cluster[] = [];
      for (let sx = Math.floor(b.west / size); sx <= Math.floor(b.east / size); sx++) {
        for (let sy = Math.floor(b.south / size); sy <= Math.floor(b.north / size); sy++) {
          const c = cluster(level, sx, sy);
          if (c) clusters.push(c);
        }
      }
      return clusters;
    },

    async nearestWildTio(lat, lng, found, isWater = async () => false) {
      const origin = { lat, lng };
      const { ix: cx, iy: cy } = cellOf(lat, lng);
      const minCellMeters = 111_320 * CELL_DEG * Math.max(0.05, Math.cos((lat * Math.PI) / 180));
      let best: WildTio | null = null;
      let bestDistance = Infinity;
      for (let r = 0; r <= NEAREST_MAX_RINGS; r++) {
        if (best && (r - 1) * minCellMeters > bestDistance) break;
        const ring: Promise<WildTio[]>[] = [];
        for (let dx = -r; dx <= r; dx++) {
          for (let dy = -r; dy <= r; dy++) {
            if (Math.max(Math.abs(dx), Math.abs(dy)) === r) ring.push(cellTiosAsync(cx + dx, cy + dy, isWater));
          }
        }
        for (const tio of (await Promise.all(ring)).flat()) {
          if (found.has(tio.id)) continue;
          const d = distanceMeters(origin, tio);
          if (d < bestDistance) {
            best = tio;
            bestDistance = d;
          }
        }
      }
      return best;
    },
  };
}
