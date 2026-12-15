import L from 'leaflet';
import { useEffect } from 'react';
import { useMap } from 'react-leaflet';
import { SPAIN_AERIAL_LAYER } from '../domain/map';

// Outside Spain the service answers with a blurry upscaled world image instead of an error.
// From zoom 12 those tiles compress to about 3 KB or less, while real photos take over 6 KB.
const MIN_SHARP_BYTES = 5000;

const SharpTileLayer = L.TileLayer.extend({
  createTile(this: L.TileLayer, coords: L.Coords, done: L.DoneCallback) {
    const tile = document.createElement('img');
    tile.alt = '';
    // Browsers outline an <img> that has no source, which would draw a grid over the layer below.
    tile.src = L.Util.emptyImageUrl;
    fetch(this.getTileUrl(coords))
      .then((response) => (response.ok ? response.blob() : null))
      .then((blob) => {
        if (!blob || blob.size < MIN_SHARP_BYTES) {
          done(undefined, tile);
          return;
        }
        const url = URL.createObjectURL(blob);
        const finish = () => {
          URL.revokeObjectURL(url);
          done(undefined, tile);
        };
        tile.onload = finish;
        tile.onerror = finish;
        tile.src = url;
      })
      .catch((error: Error) => done(error, tile));
    return tile;
  },
}) as unknown as new (url: string, options: L.TileLayerOptions) => L.TileLayer;

export function SpainAerialLayer() {
  const map = useMap();
  useEffect(() => {
    const { url, ...options } = SPAIN_AERIAL_LAYER;
    const layer = new SharpTileLayer(url, { ...options, zIndex: 2 }).addTo(map);
    return () => {
      layer.remove();
    };
  }, [map]);
  return null;
}
