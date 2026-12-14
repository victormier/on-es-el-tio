import { wildTioName } from './names';

export type HiddenTio = {
  id: string;
  lat: number;
  lng: number;
  placedAt: number;
};

export type WildTio = {
  id: string;
  lat: number;
  lng: number;
  name: string;
};

export type TioRef = { kind: 'hidden'; tio: HiddenTio } | { kind: 'wild'; tio: WildTio };

export const HIDDEN_TIO_NAME = 'El nostre tió!';

export function tioName(ref: TioRef): string {
  return ref.kind === 'hidden' ? wildTioName(ref.tio.id) : ref.tio.name;
}
