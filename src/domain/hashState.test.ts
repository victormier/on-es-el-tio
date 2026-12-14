import { describe, expect, it } from 'vitest';
import { formatHash, parseHash } from './hashState';

describe('hash state', () => {
  it('reads the route, the map view and shared tiós', () => {
    expect(parseHash('#/mapa?lat=41.38740&lng=2.16860&z=15&tio=41.3851,2.1734;41.4,2.2&tio=42,3')).toEqual({
      path: '#/mapa',
      view: { center: { lat: 41.3874, lng: 2.1686 }, zoom: 15 },
      tios: [
        { lat: 41.3851, lng: 2.1734 },
        { lat: 41.4, lng: 2.2 },
        { lat: 42, lng: 3 },
      ],
    });
    expect(parseHash('#/mapa')).toEqual({ path: '#/mapa', view: null, tios: [] });
    expect(parseHash('')).toEqual({ path: '', view: null, tios: [] });
  });

  it('writes the view with five decimals and shared tiós in a readable form', () => {
    const hash = formatHash({
      path: '#/mapa',
      view: { center: { lat: 41.387401234, lng: 2.168604321 }, zoom: 15 },
      tios: [{ lat: 41.3851, lng: 2.1734 }, { lat: -33.8688, lng: 151.2093 }],
    });
    expect(hash).toBe('#/mapa?lat=41.38740&lng=2.16860&z=15&tio=41.38510,2.17340;-33.86880,151.20930');
    expect(formatHash({ path: '#/configurar', view: null, tios: [] })).toBe('#/configurar');
  });

  it('round-trips through the URL', () => {
    const state = {
      path: '#/configurar',
      view: { center: { lat: 41.40363, lng: 2.17441 }, zoom: 17 },
      tios: [{ lat: 41.3851, lng: 2.1734 }],
    };
    expect(parseHash(formatHash(state))).toEqual(state);
    const fromBrowser = new URL(`https://example.org/${formatHash(state)}`).hash;
    expect(parseHash(fromBrowser)).toEqual(state);
  });

  it('accepts URL-encoded separators', () => {
    expect(parseHash('#/mapa?tio=41.3851%2C2.1734%3B41.4%2C2.2').tios).toEqual([
      { lat: 41.3851, lng: 2.1734 },
      { lat: 41.4, lng: 2.2 },
    ]);
  });

  it('ignores malformed values', () => {
    expect(parseHash('#/mapa?lat=abc&lng=2&z=15').view).toBeNull();
    expect(parseHash('#/mapa?lat=41&lng=2').view).toBeNull();
    expect(parseHash('#/mapa?lat=41&lng=2&z=').view).toBeNull();
    expect(parseHash('#/mapa?lat=95&lng=2&z=15').view).toBeNull();
    expect(parseHash('#/mapa?lat=41&lng=2&z=99').view).toBeNull();
    expect(parseHash('#/mapa?tio=41.38;nope,2;91,2;;41.38,2.17,9;41.39,2.18').tios).toEqual([{ lat: 41.39, lng: 2.18 }]);
  });
});
