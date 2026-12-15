export const MAX_ZOOM = 19;

export const TILE_LAYER = {
  url: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
  attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
  subdomains: 'abc',
  maxZoom: MAX_ZOOM,
} as const;

// CARTO Voyager looks closer to the app palette, but its CDN now answers every keyless
// request with an "API key required" tile, so it would break the zero-config deploy.
// url: 'https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png'
// attribution: '&copy; OpenStreetMap &copy; CARTO', subdomains: 'abcd', maxZoom: 20

// The 2016 mosaic is CC BY 4.0; EOX's later years are restricted to non-commercial use.
export const WORLD_SATELLITE_LAYER = {
  url: 'https://tiles.maps.eox.at/wmts/1.0.0/s2cloudless_3857/default/g/{z}/{y}/{x}.jpg',
  attribution:
    '<a href="https://cloudless.eox.at">EOxCloudless</a> by <a href="https://eox.at">EOX IT Services GmbH</a> (Contains modified Copernicus Sentinel data 2016 &amp; 2017)',
  maxNativeZoom: 14,
  maxZoom: MAX_ZOOM,
} as const;

export const SPAIN_AERIAL_LAYER = {
  url: 'https://www.ign.es/wmts/pnoa-ma?service=WMTS&request=GetTile&version=1.0.0&layer=OI.OrthoimageCoverage&style=default&format=image/jpeg&tilematrixset=GoogleMapsCompatible&tilematrix={z}&tilerow={y}&tilecol={x}',
  attribution: 'PNOA CC-BY 4.0 <a href="https://www.scne.es">scne.es</a>',
  minZoom: 12,
  maxZoom: MAX_ZOOM,
} as const;

export type MapStyle = 'street' | 'satellite';

export const MAP_CREDITS: Record<MapStyle, string> = {
  street: TILE_LAYER.attribution,
  satellite: `${WORLD_SATELLITE_LAYER.attribution}, ${SPAIN_AERIAL_LAYER.attribution}`,
};
