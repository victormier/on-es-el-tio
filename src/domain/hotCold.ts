export type Temperature = 'molt-fred' | 'fred' | 'tebi' | 'calent' | 'cremant';

type Band = { below: number; temperature: Temperature; label: string };

const BANDS: readonly Band[] = [
  { below: 15, temperature: 'cremant', label: 'Cremant! Ja gairebé hi sou! 🎉' },
  { below: 50, temperature: 'calent', label: 'Calent 🔥' },
  { below: 200, temperature: 'tebi', label: 'Tebi 🙂' },
  { below: 500, temperature: 'fred', label: 'Fred ❄️' },
  { below: Infinity, temperature: 'molt-fred', label: 'Molt fred 🥶' },
];

export function hotCold(meters: number): Band {
  return BANDS.find((band) => meters < band.below) ?? BANDS[BANDS.length - 1]!;
}
