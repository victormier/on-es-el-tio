import 'leaflet/dist/leaflet.css';
import './map.css';
import type { Map as LeafletMap } from 'leaflet';
import { useEffect, type ReactNode, type Ref } from 'react';
import { MapContainer, TileLayer, useMap } from 'react-leaflet';
import type { LatLng } from '../domain/geo';
import { TILE_LAYER } from '../domain/map';
import { readHash, replaceHash } from '../hooks/useRoute';

function ViewInUrl() {
  const map = useMap();
  useEffect(() => {
    const { path } = readHash();
    const write = () => {
      if (readHash().path !== path) return;
      const center = map.getCenter().wrap();
      replaceHash((state) => ({ ...state, view: { center: { lat: center.lat, lng: center.lng }, zoom: map.getZoom() } }));
    };
    write();
    map.on('moveend', write);
    return () => {
      map.off('moveend', write);
    };
  }, [map]);
  return null;
}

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
      <ViewInUrl />
      {children}
    </MapContainer>
  );
}
