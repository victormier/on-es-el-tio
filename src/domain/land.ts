import type { Topology, GeometryCollection } from 'topojson-specification';
import type { MultiPolygon, Polygon, Position } from 'geojson';

export type LandIndex = {
  isLand(lat: number, lng: number): boolean;
  mayHaveLand(south: number, west: number, north: number, east: number): boolean;
};

type IndexedPolygon = {
  minLng: number;
  minLat: number;
  maxLng: number;
  maxLat: number;
  edgesByBand: Map<number, number[]>;
};

const BAND_DEG = 0.5;
const bandOf = (lat: number) => Math.floor(lat / BAND_DEG);

function indexPolygon(rings: Position[][]): IndexedPolygon {
  const polygon: IndexedPolygon = {
    minLng: Infinity,
    minLat: Infinity,
    maxLng: -Infinity,
    maxLat: -Infinity,
    edgesByBand: new Map(),
  };
  for (const ring of rings) {
    for (let i = 0; i < ring.length - 1; i++) {
      const [x1, y1] = ring[i] as [number, number];
      const [x2, y2] = ring[i + 1] as [number, number];
      polygon.minLng = Math.min(polygon.minLng, x1, x2);
      polygon.maxLng = Math.max(polygon.maxLng, x1, x2);
      polygon.minLat = Math.min(polygon.minLat, y1, y2);
      polygon.maxLat = Math.max(polygon.maxLat, y1, y2);
      for (let b = bandOf(Math.min(y1, y2)); b <= bandOf(Math.max(y1, y2)); b++) {
        let edges = polygon.edgesByBand.get(b);
        if (!edges) polygon.edgesByBand.set(b, (edges = []));
        edges.push(x1, y1, x2, y2);
      }
    }
  }
  return polygon;
}

function containsPoint(polygon: IndexedPolygon, lat: number, lng: number): boolean {
  if (lng < polygon.minLng || lng > polygon.maxLng || lat < polygon.minLat || lat > polygon.maxLat) {
    return false;
  }
  const edges = polygon.edgesByBand.get(bandOf(lat));
  if (!edges) return false;
  let inside = false;
  for (let i = 0; i < edges.length; i += 4) {
    const x1 = edges[i]!;
    const y1 = edges[i + 1]!;
    const x2 = edges[i + 2]!;
    const y2 = edges[i + 3]!;
    if (y1 > lat !== y2 > lat && lng < ((x2 - x1) * (lat - y1)) / (y2 - y1) + x1) {
      inside = !inside;
    }
  }
  return inside;
}

export function buildLandIndex(polygons: Position[][][]): LandIndex {
  const indexed = polygons.map(indexPolygon);
  return {
    isLand: (lat, lng) => indexed.some((p) => containsPoint(p, lat, lng)),
    mayHaveLand: (south, west, north, east) =>
      indexed.some((p) => p.minLng <= east && p.maxLng >= west && p.minLat <= north && p.maxLat >= south),
  };
}

let landPromise: Promise<LandIndex> | null = null;

export function loadLand(): Promise<LandIndex> {
  landPromise ??= Promise.all([
    import('topojson-client'),
    import('world-atlas/land-50m.json'),
  ]).then(([topojson, atlas]) => {
    const topology = (atlas.default ?? atlas) as unknown as Topology<{ land: GeometryCollection }>;
    const land = topojson.feature(topology, topology.objects.land);
    const geometries = land.features.map((f) => f.geometry as Polygon | MultiPolygon);
    const polygons = geometries.flatMap((g) =>
      g.type === 'Polygon' ? [g.coordinates] : g.coordinates,
    );
    return buildLandIndex(polygons);
  });
  landPromise.catch(() => {
    landPromise = null;
  });
  return landPromise;
}
