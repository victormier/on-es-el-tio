import { hashString, mulberry32, pick } from './random';

const FIRST_NAMES = [
  'Pepet', 'Ramonet', 'Quimet', 'Pancracio', 'Jaumet', 'Tonet', 'Xicu', 'Biel', 'Cesc',
  'Pere', 'Llorenç', 'Bernat', 'Ton', 'Pau', 'Martí', 'Fermí', 'Nicolau', 'Ernest',
  'Rita', 'Montse', 'Neus', 'Carmeta', 'Pepeta', 'Lluïsa', 'Roseta', 'Quima', 'Mercè',
];

const SUFFIXES = [
  'el Golafre', 'Bufanúvols', 'de les Avellanes', 'el Dormilega', 'Panxacontenta',
  'del Torró', 'el Rialler', 'de la Molsa', 'Peu Lleuger', 'el Valent', 'de la Muntanya',
  'Nas de Pinya', 'Barretina Torta', 'el Somiatruites', 'de les Neules', 'Caganeules',
  'el Tremolós', 'de la Fageda', 'Galta Rodona', 'el Xiulador',
];

export function wildTioName(id: string): string {
  const random = mulberry32(hashString(id));
  const first = pick(random, FIRST_NAMES);
  return random() < 0.7 ? `Tió ${first} ${pick(random, SUFFIXES)}` : `Tió ${first}`;
}
