import type { LatLng } from './geo';

export type Place = LatLng & { name: string; detail: string };

export const MAX_PLACES = 5;

const COORDINATES = /^\s*([+-]?\d+(?:\.\d+)?)\s*(?:,\s*|\s+)([+-]?\d+(?:\.\d+)?)\s*$/;

export function parseCoordinates(text: string): LatLng | null {
  const match = COORDINATES.exec(text);
  if (!match) return null;
  const lat = Number(match[1]);
  const lng = Number(match[2]);
  return Math.abs(lat) <= 90 && Math.abs(lng) <= 180 ? { lat, lng } : null;
}

export function nominatimUrl(query: string): string {
  const params = new URLSearchParams({ format: 'jsonv2', limit: String(MAX_PLACES), 'accept-language': 'ca', q: query });
  return `https://nominatim.openstreetmap.org/search?${params}`;
}

function toPlace(item: unknown): Place | null {
  if (typeof item !== 'object' || item === null) return null;
  const { lat, lon, name, display_name: label } = item as Record<string, unknown>;
  const position = parseCoordinates(`${lat} ${lon}`);
  if (!position || typeof label !== 'string' || label === '') return null;
  const title = typeof name === 'string' && name !== '' ? name : label.split(',')[0]!.trim();
  const detail = label.startsWith(title) ? label.slice(title.length).replace(/^[\s,]+/, '') : label;
  return { ...position, name: title, detail };
}

export function parsePlaces(json: unknown): Place[] {
  if (!Array.isArray(json)) return [];
  return json
    .map(toPlace)
    .filter((p): p is Place => p !== null)
    .slice(0, MAX_PLACES);
}
