import type { LatLng } from './geo';
import { parseCoordinates, parseLatLng } from './places';

export type MapView = { center: LatLng; zoom: number };

export type HashState = { path: string; view: MapView | null; tios: LatLng[] };

const MIN_ZOOM = 0;
const MAX_ZOOM = 22;

const fixed = (n: number) => n.toFixed(5);

function parseZoom(raw: string | null): number | null {
  const zoom = Number(raw);
  return raw !== null && raw !== '' && Number.isFinite(zoom) && zoom >= MIN_ZOOM && zoom <= MAX_ZOOM ? zoom : null;
}

export function parseHash(hash: string): HashState {
  const mark = hash.indexOf('?');
  const path = mark < 0 ? hash : hash.slice(0, mark);
  const params = new URLSearchParams(mark < 0 ? '' : hash.slice(mark + 1));
  const center = parseLatLng(params.get('lat'), params.get('lng'));
  const zoom = parseZoom(params.get('z'));
  const tios = params
    .getAll('tio')
    .flatMap((value) => value.split(';'))
    .map(parseCoordinates)
    .filter((p): p is LatLng => p !== null);
  return { path, view: center && zoom !== null ? { center, zoom } : null, tios };
}

export function formatHash({ path, view, tios }: HashState): string {
  const parts: string[] = [];
  if (view) parts.push(`lat=${fixed(view.center.lat)}`, `lng=${fixed(view.center.lng)}`, `z=${Math.round(view.zoom * 100) / 100}`);
  if (tios.length > 0) parts.push(`tio=${tios.map((t) => `${fixed(t.lat)},${fixed(t.lng)}`).join(';')}`);
  return parts.length > 0 ? `${path}?${parts.join('&')}` : path;
}
