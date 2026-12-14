import 'leaflet/dist/leaflet.css';
import './map.css';
import type { Map as LeafletMap } from 'leaflet';
import type { ReactNode, Ref } from 'react';
import { MapContainer, TileLayer } from 'react-leaflet';
import type { LatLng } from '../domain/geo';
import { TILE_LAYER } from '../domain/map';

type Props = { center: LatLng; zoom: number; mapRef: Ref<LeafletMap>; children?: ReactNode };

export function BaseMap({ center, zoom, mapRef, children }: Props) {
  return (
    <MapContainer
      ref={mapRef}
      className="base-map"
      center={[center.lat, center.lng]}
      zoom={zoom}
      minZoom={3}
      maxZoom={19}
      zoomControl={false}
      worldCopyJump
      attributionControl
    >
      <TileLayer
        url={TILE_LAYER.url}
        attribution={TILE_LAYER.attribution}
        subdomains={TILE_LAYER.subdomains}
        maxZoom={TILE_LAYER.maxZoom}
        detectRetina={false}
      />
      {children}
    </MapContainer>
  );
}
