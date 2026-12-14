import L from 'leaflet';
import { tioSvg } from '../components/tioSvg';
import { formatCount } from '../domain/format';
import { HIDDEN_TIO_NAME } from '../domain/tio';

const TIO = tioSvg();

export const wildIcon = L.divIcon({
  className: 'marker marker--wild',
  html: `<span class="marker__hit">${TIO}</span>`,
  iconSize: [54, 48],
  iconAnchor: [27, 44],
});

export const hiddenIcon = L.divIcon({
  className: 'marker marker--hidden',
  html: `<div class="marker__glow"></div>
<span class="sparkle sparkle--1">✦</span><span class="sparkle sparkle--2">✦</span><span class="sparkle sparkle--3">✦</span>
<span class="marker__hit">${TIO}</span>
<span class="marker__label">${HIDDEN_TIO_NAME}</span>`,
  iconSize: [92, 82],
  iconAnchor: [46, 76],
});

const PIN = `<svg viewBox="0 0 44 56" aria-hidden="true">
<path d="M22 54 C22 54 5 34 5 21 A17 17 0 1 1 39 21 C39 34 22 54 22 54 Z" fill="#E63946" stroke="#3D2B1F" stroke-width="3" stroke-linejoin="round"/>
<circle cx="22" cy="21" r="6.5" fill="#FFF4E0" stroke="#3D2B1F" stroke-width="2.5"/>
</svg>`;

export const pinIcon = L.divIcon({
  className: 'marker marker--pin',
  html: `<span class="pin__shadow"></span>${PIN}<span class="marker__label">Arrossega’m!</span>`,
  iconSize: [44, 56],
  iconAnchor: [22, 54],
});

const KID = `<svg viewBox="0 0 48 48" aria-hidden="true">
<circle cx="24" cy="26" r="17" fill="#FFD9B8" stroke="#3D2B1F" stroke-width="3.5"/>
<path d="M7 22 C8 8 40 8 41 22 Z" fill="#E63946" stroke="#3D2B1F" stroke-width="3.5" stroke-linejoin="round"/>
<circle cx="24" cy="7" r="4.5" fill="#FFB703" stroke="#3D2B1F" stroke-width="3"/>
<circle cx="18" cy="27" r="2.4" fill="#3D2B1F"/><circle cx="30" cy="27" r="2.4" fill="#3D2B1F"/>
<ellipse cx="14" cy="32" rx="3" ry="2" fill="#F28B82"/><ellipse cx="34" cy="32" rx="3" ry="2" fill="#F28B82"/>
<path d="M19 33 Q24 38 29 33" fill="none" stroke="#3D2B1F" stroke-width="2.6" stroke-linecap="round"/>
</svg>`;

export const userIcon = L.divIcon({
  className: 'marker marker--me',
  html: `<span class="me__pulse"></span><span class="me__face">${KID}</span><span class="marker__label marker__label--me">Tu ets aquí</span>`,
  iconSize: [56, 56],
  iconAnchor: [28, 28],
});

export function clusterIcon(count: number) {
  const size = 48 + formatCount(count).length * 9;
  return L.divIcon({
    className: 'marker marker--cluster',
    html: `<span class="cluster">
<span class="cluster__tio">${TIO}</span><b class="cluster__count">${formatCount(count)}</b></span>`,
    iconSize: [size, 40],
    iconAnchor: [size / 2, 20],
  });
}
