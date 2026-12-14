type LatLngTuple = readonly [lat: number, lng: number];

import type { Random } from './random';

export type DensityRegion = { region: string; polygon: readonly LatLngTuple[]; expectedPerCell: number };

export const DEFAULT_EXPECTED_PER_CELL = 0.03;

export const DENSITY_REGIONS: readonly DensityRegion[] = [
  {
    region: 'catalunya',
    expectedPerCell: 1,
    polygon: [
      [42.43, 3.2], [42.47, 2.87], [42.42, 2.5], [42.47, 1.98], [42.5, 1.72], [42.45, 1.44],
      [42.66, 1.42], [42.76, 1.12], [42.86, 0.86], [42.7, 0.64], [42.4, 0.72], [42.1, 0.63],
      [41.75, 0.36], [41.4, 0.33], [41.15, 0.2], [40.75, 0.25], [40.52, 0.5], [40.55, 0.95],
      [40.95, 1.1], [41.18, 1.6], [41.33, 2.25], [41.6, 2.7], [41.85, 3.25], [42.32, 3.4],
    ],
  },
  {
    region: 'espanya',
    expectedPerCell: 0.3,
    polygon: [
      [42.5, 3.4], [42.75, 0.7], [42.9, -0.05], [42.8, -0.6], [43.1, -1.4], [43.4, -1.8],
      [43.6, -3.2], [43.65, -5.2], [43.85, -7.8], [43.4, -9.4], [42.85, -9.4], [41.86, -8.95],
      [42.12, -8.2], [41.95, -7.2], [41.98, -6.55], [41.6, -6.15], [41.0, -6.88], [40.25, -6.85],
      [39.65, -7.55], [39.0, -7.05], [38.2, -7.15], [37.6, -7.55], [37.15, -7.45], [36.7, -6.5],
      [35.95, -5.65], [36.5, -4.6], [36.6, -2.25], [37.5, -0.6], [38.6, 0.35], [38.55, 1.15],
      [38.6, 1.75], [39.15, 3.3], [39.6, 4.5], [40.2, 4.45], [41.5, 3.6],
    ],
  },
];

function contains(polygon: readonly LatLngTuple[], lat: number, lng: number): boolean {
  let inside = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const [yi, xi] = polygon[i]!;
    const [yj, xj] = polygon[j]!;
    if (yi > lat !== yj > lat && lng < ((xj - xi) * (lat - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

export function expectedPerCellAt(lat: number, lng: number): number {
  return DENSITY_REGIONS.find((r) => contains(r.polygon, lat, lng))?.expectedPerCell ?? DEFAULT_EXPECTED_PER_CELL;
}

// Stochastic rounding of a uniform draw in [0, 2λ]: the mean stays exactly λ, so a cell with
// λ = 1 holds 0, 1 or 2 tiós and one with λ = 0.03 holds one about every 33 cells.
export function sampleCount(expected: number, random: Random): number {
  return Math.floor(2 * expected * random() + random());
}
