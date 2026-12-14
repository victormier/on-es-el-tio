import { describe, expect, it } from 'vitest';
import { isWaterAt, waterPixels } from './waterMask';

const SIZE = 256;

function tile(hex: string): Uint8ClampedArray {
  const rgb = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  const rgba = new Uint8ClampedArray(SIZE * SIZE * 4);
  for (let i = 0; i < SIZE * SIZE; i++) rgba.set([...rgb, 255], i * 4);
  return rgba;
}

describe('water colour classifier', () => {
  it('recognises the OSM sea colour, at the centre and at the tile corners', () => {
    const water = waterPixels(tile('#AAD3DF'));
    for (const [x, y] of [[128, 128], [0, 0], [255, 255]] as const) expect(isWaterAt(water, x, y)).toBe(true);
  });

  it.each(['#F2EFE9', '#ADD19E', '#E0DFDF'])('reads %s as land', (hex) => {
    expect(isWaterAt(waterPixels(tile(hex)), 128, 128)).toBe(false);
  });

  it('is not flipped by one dark label pixel over the sea', () => {
    const rgba = tile('#AAD3DF');
    rgba.set([40, 40, 60, 255], (100 * SIZE + 100) * 4);
    expect(isWaterAt(waterPixels(rgba), 100, 100)).toBe(true);
  });

  it('is not flipped by one stray sea-coloured pixel on land', () => {
    const rgba = tile('#F2EFE9');
    rgba.set([170, 211, 223, 255], (100 * SIZE + 100) * 4);
    expect(isWaterAt(waterPixels(rgba), 100, 100)).toBe(false);
  });
});
