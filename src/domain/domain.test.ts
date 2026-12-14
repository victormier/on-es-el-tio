import { describe, expect, it } from 'vitest';
import { bearingDegrees, shortestAngleDelta } from './geo';
import { formatCount, formatDistance } from './format';
import { hotCold } from './hotCold';

describe('geo', () => {
  it('computes great-circle bearings', () => {
    expect(bearingDegrees({ lat: 0, lng: 0 }, { lat: 1, lng: 0 })).toBeCloseTo(0);
    expect(bearingDegrees({ lat: 0, lng: 0 }, { lat: 0, lng: 1 })).toBeCloseTo(90);
    expect(bearingDegrees({ lat: 0, lng: 0 }, { lat: -1, lng: 0 })).toBeCloseTo(180);
    expect(bearingDegrees({ lat: 0, lng: 0 }, { lat: 0, lng: -1 })).toBeCloseTo(270);
  });

  it('turns the short way round', () => {
    expect(shortestAngleDelta(350, 10)).toBe(20);
    expect(shortestAngleDelta(10, 350)).toBe(-20);
    expect(shortestAngleDelta(0, 180)).toBe(-180);
  });
});

describe('format', () => {
  it('formats counts the Catalan way', () => {
    expect(formatCount(7)).toBe('7');
    expect(formatCount(1234)).toBe('1.234');
    expect(formatCount(987654)).toBe('987.654');
    expect(formatCount(2_345_678)).toBe('2,3 M');
  });

  it('formats distances', () => {
    expect(formatDistance(42.4)).toBe('42 m');
    expect(formatDistance(1530)).toBe('1,5 km');
    expect(formatDistance(250_000)).toBe('250 km');
  });
});

describe('hot and cold', () => {
  it.each([
    [5, 'Cremant! Ja gairebé hi sou! 🎉'],
    [15, 'Calent 🔥'],
    [120, 'Tebi 🙂'],
    [499, 'Fred ❄️'],
    [500, 'Molt fred 🥶'],
  ])('%d m is %s', (meters, label) => {
    expect(hotCold(meters).label).toBe(label);
  });
});
