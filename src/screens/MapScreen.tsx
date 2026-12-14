import type { Map as LeafletMap } from 'leaflet';
import { useEffect, useRef, useState } from 'react';
import { Toast, useCelebration } from '../components/Celebration';
import { LocationBanner } from '../components/LocationBanner';
import { TioCard } from '../components/TioCard';
import { TopBar } from '../components/TopBar';
import { BARCELONA, nearestBy, type LatLng } from '../domain/geo';
import { tioStore, useTioStore } from '../domain/storage';
import type { TioRef } from '../domain/tio';
import { useGeolocation } from '../hooks/useGeolocation';
import { initialView } from '../hooks/useRoute';
import { useWildWorld } from '../hooks/useWildWorld';
import { BaseMap } from '../map/BaseMap';
import { HiddenMarkers } from '../map/HiddenMarkers';
import { UserMarker } from '../map/UserMarker';
import { WildLayer } from '../map/WildLayer';

const USER_ZOOM = 15;
const CLOSE_ZOOM = 17;

export default function MapScreen() {
  const location = useGeolocation();
  const { hidden, found } = useTioStore();
  const world = useWildWorld();
  const [map, setMap] = useState<LeafletMap | null>(null);
  const [selected, setSelected] = useState<TioRef | null>(null);
  const { message, celebrate } = useCelebration();
  const [initial] = useState(() =>
    initialView(hidden[0] ? { center: hidden[0], zoom: USER_ZOOM } : { center: BARCELONA, zoom: 14 }),
  );
  const centeredOnUser = useRef(initial.fromUrl);

  useEffect(() => {
    if (!map || location.status !== 'ok' || centeredOnUser.current) return;
    centeredOnUser.current = true;
    map.setView([location.lat, location.lng], USER_ZOOM);
  }, [map, location]);

  const userPosition = location.status === 'ok' ? location : null;
  const ourTio = nearestBy(userPosition ?? initial.center, hidden);

  const flyTo = (target: LatLng) => map?.flyTo([target.lat, target.lng], Math.max(map.getZoom(), CLOSE_ZOOM));

  const handleFound = (origin: { x: number; y: number }) => {
    if (!selected) return;
    tioStore.markFound(selected);
    setSelected(null);
    celebrate(origin);
  };

  return (
    <div className="screen screen--map">
      <BaseMap center={initial.center} zoom={initial.zoom} mapRef={setMap}>
        {world && <WildLayer world={world} found={found} onSelect={(tio) => setSelected({ kind: 'wild', tio })} />}
        <HiddenMarkers hidden={hidden} onSelect={(tio) => setSelected({ kind: 'hidden', tio })} />
        <UserMarker location={location} />
      </BaseMap>

      <div className="overlay overlay--top">
        <TopBar title="Mapa" />
        <LocationBanner location={location} />
        {!world && <div className="chip">Despertant els tiós… 🪵</div>}
      </div>

      <div className="fabs">
        {ourTio && (
          <button type="button" className="btn btn--red fab" onClick={() => flyTo(ourTio)}>
            <span aria-hidden="true">🎁</span> Anar al nostre tió
          </button>
        )}
        <button
          type="button"
          className="btn btn--green fab"
          disabled={!userPosition}
          onClick={() => userPosition && flyTo(userPosition)}
        >
          <span aria-hidden="true">📍</span> On sóc?
        </button>
      </div>

      {selected && (
        <TioCard target={selected} location={location} onFound={handleFound} onClose={() => setSelected(null)} />
      )}
      <Toast message={message} />
    </div>
  );
}
