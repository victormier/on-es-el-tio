import { describe, expect, it } from 'vitest';
import { nominatimUrl, parseCoordinates, parsePlaces } from './places';

describe('parseCoordinates', () => {
  it('reads latitude and longitude separated by a comma or a space', () => {
    expect(parseCoordinates('41.38, 2.17')).toEqual({ lat: 41.38, lng: 2.17 });
    expect(parseCoordinates('41.38 2.17')).toEqual({ lat: 41.38, lng: 2.17 });
    expect(parseCoordinates(' 41.4036,2.1744 ')).toEqual({ lat: 41.4036, lng: 2.1744 });
    expect(parseCoordinates('-33.8688 151.2093')).toEqual({ lat: -33.8688, lng: 151.2093 });
    expect(parseCoordinates('64, -22')).toEqual({ lat: 64, lng: -22 });
  });

  it('treats anything else as a place name', () => {
    for (const text of ['Sagrada Família', 'Carrer de Mallorca 401', '41.38', '41.38, 2.17, 3', '', '41.38,, 2.17', '1e3 2'])
      expect(parseCoordinates(text), text).toBeNull();
  });

  it('rejects values outside the globe', () => {
    expect(parseCoordinates('91, 2')).toBeNull();
    expect(parseCoordinates('41, 181')).toBeNull();
  });
});

describe('Nominatim', () => {
  it('asks for five Catalan results as JSON', () => {
    const url = new URL(nominatimUrl('Sagrada Família'));
    expect(url.origin + url.pathname).toBe('https://nominatim.openstreetmap.org/search');
    expect(Object.fromEntries(url.searchParams)).toEqual({
      format: 'jsonv2',
      limit: '5',
      'accept-language': 'ca',
      q: 'Sagrada Família',
    });
  });

  it('turns results into places and drops malformed ones', () => {
    const places = parsePlaces([
      { lat: '41.4036299', lon: '2.1743558', name: 'Sagrada Família', display_name: 'Sagrada Família, 401, Carrer de Mallorca, Barcelona' },
      { lat: 'north', lon: '2', display_name: 'Nowhere' },
      { lat: '41.5', lon: '2.1', display_name: '' },
      null,
      { lat: '41.39', lon: '2.16', name: '', display_name: 'Carrer de Mallorca, Eixample, Barcelona' },
    ]);
    expect(places).toEqual([
      { lat: 41.4036299, lng: 2.1743558, name: 'Sagrada Família', detail: '401, Carrer de Mallorca, Barcelona' },
      { lat: 41.39, lng: 2.16, name: 'Carrer de Mallorca', detail: 'Eixample, Barcelona' },
    ]);
    expect(parsePlaces({ error: 'nope' })).toEqual([]);
  });

  it('keeps at most five places', () => {
    const many = Array.from({ length: 8 }, (_, k) => ({ lat: '41', lon: String(k), display_name: `Lloc ${k}` }));
    expect(parsePlaces(many)).toHaveLength(5);
  });
});
