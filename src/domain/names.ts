import { hashString, mulberry32, pick } from './random';

export type Gender = 'f' | 'm';
export type FirstName = { name: string; gender: Gender };
type Epithet = Record<Gender, string>;

const named = (gender: Gender, names: readonly string[]): FirstName[] => names.map((name) => ({ name, gender }));

export const FIRST_NAMES: readonly FirstName[] = [
  ...named('m', [
    'Pepet', 'Ramonet', 'Quimet', 'Pancracio', 'Jaumet', 'Tonet', 'Xicu', 'Biel', 'Cesc',
    'Pere', 'Llorenç', 'Bernat', 'Ton', 'Pau', 'Martí', 'Fermí', 'Nicolau', 'Ernest',
  ]),
  ...named('f', ['Rita', 'Montse', 'Neus', 'Carmeta', 'Pepeta', 'Lluïsa', 'Roseta', 'Quima', 'Mercè']),
];

const titled = (m: string, f = m): Epithet => ({ m: `el ${m}`, f: `la ${f}` });
const plain = (text: string): Epithet => ({ m: text, f: text });

const EPITHETS: readonly Epithet[] = [
  titled('Golafre'), plain('Bufanúvols'), plain('de les Avellanes'), titled('Dormilega'), plain('Panxacontenta'),
  plain('del Torró'), titled('Rialler', 'Riallera'), plain('de la Molsa'), plain('Peu Lleuger'),
  titled('Valent', 'Valenta'), plain('de la Muntanya'), plain('Nas de Pinya'), plain('Barretina Torta'),
  titled('Somiatruites'), plain('de les Neules'), plain('Caganeules'), titled('Tremolós', 'Tremolosa'),
  plain('de la Fageda'), plain('Galta Rodona'), titled('Xiulador', 'Xiuladora'), titled('Petit', 'Petita'),
];

export function wildTioName(id: string): string {
  const random = mulberry32(hashString(id));
  const first = pick(random, FIRST_NAMES);
  return random() < 0.7 ? `Tió ${first.name} ${pick(random, EPITHETS)[first.gender]}` : `Tió ${first.name}`;
}
