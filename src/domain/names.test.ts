import { describe, expect, it } from 'vitest';
import { FIRST_NAMES, wildTioName } from './names';

const IDS = Array.from({ length: 3000 }, (_, k) => `w:${k % 97}:${Math.floor(k / 97)}:${k % 5}`);

function parse(full: string) {
  const first = FIRST_NAMES.find((f) => full === `Tió ${f.name}` || full.startsWith(`Tió ${f.name} `));
  if (!first) throw new Error(`unknown first name in "${full}"`);
  const article = full.slice(`Tió ${first.name} `.length).split(' ')[0];
  return { gender: first.gender, article };
}

describe('wild tió names', () => {
  it('uses the article that matches the first name', () => {
    const articles = { f: new Set<string>(), m: new Set<string>() };
    for (const id of IDS) {
      const { gender, article } = parse(wildTioName(id));
      if (article === 'el' || article === 'la') articles[gender].add(article);
    }
    expect([...articles.f]).toEqual(['la']);
    expect([...articles.m]).toEqual(['el']);
  });

  it('agrees adjectives with the first name', () => {
    const names = IDS.map(wildTioName);
    expect(names).toContain('Tió Neus la Somiatruites');
    expect(names.some((n) => /^Tió (Pere|Pau|Biel) el Valent$/.test(n))).toBe(true);
    expect(names.some((n) => /^Tió (Rita|Neus|Montse|Quima) la Valenta$/.test(n))).toBe(true);
    expect(names.some((n) => / la (Valent|Rialler|Tremolós|Xiulador|Petit)$/.test(n))).toBe(false);
    expect(names.some((n) => / el (Valenta|Riallera|Tremolosa|Xiuladora|Petita)$/.test(n))).toBe(false);
  });

  it('gives an id the same name every time', () => {
    for (const id of IDS.slice(0, 50)) expect(wildTioName(id)).toBe(wildTioName(id));
  });
});
