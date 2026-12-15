import 'leaflet/dist/leaflet.css';
import './map.css';
import type { Map as LeafletMap } from 'leaflet';
import { useEffect, type ReactNode, type Ref } from 'react';
import { MapContainer, TileLayer, useMap } from 'react-leaflet';
import type { LatLng } from '../domain/geo';
import { MAX_ZOOM, TILE_LAYER, WORLD_SATELLITE_LAYER } from '../domain/map';
import { useMapStyle } from '../hooks/useMapStyle';
import { readHash, replaceHash } from '../hooks/useRoute';
import { SpainAerialLayer } from './SpainAerialLayer';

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

function StreetTiles() {
  return <TileLayer {...TILE_LAYER} className="street-tiles" />;
}

function SatelliteTiles() {
  return (
    <>
      <TileLayer {...WORLD_SATELLITE_LAYER} />
      <SpainAerialLayer />
    </>
  );
}

type Props = { center: LatLng; zoom: number; mapRef: Ref<LeafletMap>; children?: ReactNode };

export function BaseMap({ center, zoom, mapRef, children }: Props) {
  const style = useMapStyle();
  return (
    <MapContainer
      ref={mapRef}
      className="base-map"
      center={[center.lat, center.lng]}
      zoom={zoom}
      minZoom={3}
      maxZoom={MAX_ZOOM}
      zoomControl={false}
      worldCopyJump
      attributionControl
    >
      {style === 'satellite' ? <SatelliteTiles /> : <StreetTiles />}
      <ViewInUrl />
      {children}
    </MapContainer>
  );
}
