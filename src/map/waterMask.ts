import type { Bounds, LatLng } from '../domain/geo';
import { TILE_LAYER } from '../domain/map';

const ZOOM = 13;
const SIZE = 256;
const CACHED_TILES = 256;
const TILES_PER_VIEW = 96;
const RETRY_FAILED_MS = 30_000;
const WATER_RGB = [170, 211, 223] as const;
const TOLERANCE = 12;
const CROSS = [[0, 0], [-3, 0], [3, 0], [0, -3], [0, 3]] as const;

export function waterPixels(rgba: ArrayLike<number>): Uint8Array {
  const water = new Uint8Array(rgba.length / 4);
  for (let i = 0; i < water.length; i++) {
    water[i] = WATER_RGB.every((channel, c) => Math.abs(rgba[i * 4 + c]! - channel) <= TOLERANCE) ? 1 : 0;
  }
  return water;
}

// Labels and ferry lines are drawn over the sea, so one pixel is not enough to decide.
export function isWaterAt(water: Uint8Array, x: number, y: number): boolean {
  const clamp = (n: number) => Math.min(SIZE - 1, Math.max(0, n));
  const votes = CROSS.reduce((sum, [dx, dy]) => sum + water[clamp(y + dy) * SIZE + clamp(x + dx)]!, 0);
  return votes * 2 > CROSS.length;
}

type Tile = { water: Uint8Array | null; loadedAt: number };

const tiles = new Map<string, Tile>();
const pending = new Map<string, Promise<void>>();
let context: CanvasRenderingContext2D | null = null;

function project(lat: number, lng: number): { fx: number; fy: number } {
  const n = 2 ** ZOOM;
  const sin = Math.sin((Math.max(-85, Math.min(85, lat)) * Math.PI) / 180);
  return {
    fx: ((((lng + 180) / 360) % 1) + 1) % 1 * n,
    fy: (0.5 - Math.log((1 + sin) / (1 - sin)) / (4 * Math.PI)) * n,
  };
}

function fetchWater(x: number, y: number): Promise<Uint8Array> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.crossOrigin = 'anonymous';
    image.onload = () => {
      try {
        if (!context) {
          const canvas = document.createElement('canvas');
          canvas.width = canvas.height = SIZE;
          context = canvas.getContext('2d', { willReadFrequently: true });
        }
        context!.drawImage(image, 0, 0, SIZE, SIZE);
        resolve(waterPixels(context!.getImageData(0, 0, SIZE, SIZE).data));
      } catch (error) {
        reject(error);
      }
    };
    image.onerror = reject;
    image.src = TILE_LAYER.url.replace('{z}', String(ZOOM)).replace('{x}', String(x)).replace('{y}', String(y));
  });
}

function load(x: number, y: number): Promise<void> {
  const key = `${x}/${y}`;
  const tile = tiles.get(key);
  if (tile && (tile.water || Date.now() - tile.loadedAt < RETRY_FAILED_MS)) {
    tiles.delete(key);
    tiles.set(key, tile);
    return Promise.resolve();
  }
  let loading = pending.get(key);
  if (!loading) {
    loading = fetchWater(x, y)
      .catch(() => null)
      .then((water) => {
        pending.delete(key);
        tiles.delete(key);
        tiles.set(key, { water, loadedAt: Date.now() });
        for (const oldest of tiles.keys()) {
          if (tiles.size <= CACHED_TILES) break;
          tiles.delete(oldest);
        }
      });
    pending.set(key, loading);
  }
  return loading;
}

// A tile that failed to load reads as land, which falls back to the coarse land mask.
export function peekWater(p: LatLng): boolean | undefined {
  const { fx, fy } = project(p.lat, p.lng);
  const x = Math.floor(fx);
  const y = Math.floor(fy);
  const tile = tiles.get(`${x}/${y}`);
  if (!tile) return undefined;
  return tile.water ? isWaterAt(tile.water, Math.floor((fx - x) * SIZE), Math.floor((fy - y) * SIZE)) : false;
}

export async function waterAt(p: LatLng): Promise<boolean> {
  const { fx, fy } = project(p.lat, p.lng);
  await load(Math.floor(fx), Math.floor(fy));
  return peekWater(p) ?? false;
}

export async function ensureWater(bounds: Bounds): Promise<void> {
  const min = project(bounds.north, bounds.west);
  const max = project(bounds.south, bounds.east);
  const centerX = (min.fx + max.fx) / 2 - 0.5;
  const centerY = (min.fy + max.fy) / 2 - 0.5;
  const wanted: { x: number; y: number }[] = [];
  for (let x = Math.floor(min.fx); x <= Math.floor(max.fx); x++) {
    for (let y = Math.floor(min.fy); y <= Math.floor(max.fy); y++) wanted.push({ x, y });
  }
  wanted.sort((a, b) => Math.hypot(a.x - centerX, a.y - centerY) - Math.hypot(b.x - centerX, b.y - centerY));
  await Promise.all(wanted.slice(0, TILES_PER_VIEW).map(({ x, y }) => load(x, y)));
}
