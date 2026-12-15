import type { LeafletEventHandlerFnMap, Map as LeafletMap, Marker as LeafletMarker } from 'leaflet';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Marker, useMapEvents } from 'react-leaflet';
import { Toast, useCelebration } from '../components/Celebration';
import { MapStyleToggle } from '../components/MapStyleToggle';
import { PlaceSearch } from '../components/PlaceSearch';
import { TioArt } from '../components/TioArt';
import { TopBar } from '../components/TopBar';
import { BARCELONA, type LatLng } from '../domain/geo';
import { MAP_CREDITS } from '../domain/map';
import { newHiddenTioId, tioStore, useTioStore } from '../domain/storage';
import { useGeolocation } from '../hooks/useGeolocation';
import { useMapStyle } from '../hooks/useMapStyle';
import { initialView, shareUrl } from '../hooks/useRoute';
import { BaseMap } from '../map/BaseMap';
import { HiddenMarkers } from '../map/HiddenMarkers';
import { pinIcon } from '../map/icons';
import { UserMarker } from '../map/UserMarker';

const PLACE_ZOOM = 18;

const placedAtFormat = new Intl.DateTimeFormat('ca', {
  weekday: 'short',
  day: 'numeric',
  month: 'short',
  hour: '2-digit',
  minute: '2-digit',
});

function TapToPlace({ onPlace }: { onPlace: (position: LatLng) => void }) {
  useMapEvents({ click: (e) => onPlace({ lat: e.latlng.lat, lng: e.latlng.lng }) });
  return null;
}

function DraftMarker({ position, onMove }: { position: LatLng; onMove: (p: LatLng) => void }) {
  const markerRef = useRef<LeafletMarker>(null);
  const handlers = useMemo<LeafletEventHandlerFnMap>(
    () => ({
      dragend: () => {
        const p = markerRef.current?.getLatLng();
        if (p) onMove({ lat: p.lat, lng: p.lng });
      },
    }),
    [onMove],
  );
  return (
    <Marker
      ref={markerRef}
      position={[position.lat, position.lng]}
      icon={pinIcon}
      draggable
      eventHandlers={handlers}
      zIndexOffset={3000}
    />
  );
}

export default function ConfigScreen() {
  const location = useGeolocation();
  const { hidden } = useTioStore();
  const mapStyle = useMapStyle();
  const [map, setMap] = useState<LeafletMap | null>(null);
  const [draft, setDraft] = useState<LatLng | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const { message, celebrate, announce } = useCelebration();
  const [initial] = useState(() =>
    initialView(hidden[0] ? { center: hidden[0], zoom: PLACE_ZOOM - 1 } : { center: BARCELONA, zoom: 14 }),
  );
  const centered = useRef(initial.fromUrl || hidden.length > 0);

  useEffect(() => {
    if (!map || location.status !== 'ok' || centered.current) return;
    centered.current = true;
    map.setView([location.lat, location.lng], PLACE_ZOOM - 1);
  }, [map, location]);

  const placeAtMyLocation = () => {
    if (location.status !== 'ok') {
      setNotice(
        location.status === 'pending'
          ? 'Encara estem buscant on ets. Espera un moment!'
          : 'No tenim accés a la teva ubicació. Toca el mapa per marcar el lloc.',
      );
      return;
    }
    setNotice(null);
    setDraft({ lat: location.lat, lng: location.lng });
    map?.flyTo([location.lat, location.lng], PLACE_ZOOM);
  };

  const placeAt = (position: LatLng) => {
    setNotice(null);
    setDraft(position);
    map?.flyTo([position.lat, position.lng], PLACE_ZOOM - 1);
  };

  const save = () => {
    if (!draft) return;
    tioStore.addHidden({ id: newHiddenTioId(), lat: draft.lat, lng: draft.lng, placedAt: Date.now() });
    setDraft(null);
    celebrate(undefined, 'Tió amagat! Ara, a buscar-lo! 🤫');
  };

  const shareLink = async () => {
    const url = shareUrl(hidden);
    if ('share' in navigator) {
      try {
        await navigator.share({ title: 'On és el tió?', text: 'Hi ha un tió amagat! Obre l’enllaç per buscar-lo 🪵', url });
        return;
      } catch (error) {
        if (error instanceof DOMException && error.name === 'AbortError') return;
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      announce('Copiat! ✅');
    } catch {
      announce('No hem pogut copiar l’enllaç 😕');
    }
  };

  return (
    <div className="screen screen--config">
      <BaseMap center={initial.center} zoom={initial.zoom} mapRef={setMap}>
        <TapToPlace onPlace={setDraft} />
        <HiddenMarkers hidden={hidden} />
        <UserMarker location={location} />
        {draft && <DraftMarker position={draft} onMove={setDraft} />}
      </BaseMap>

      <div className="overlay overlay--top">
        <TopBar title="Amaga el tió">
          <MapStyleToggle />
        </TopBar>
        <PlaceSearch onPick={placeAt} />
        <div className="chip chip--hint">
          {draft ? 'Arrossega el marcador fins al lloc exacte 📍' : 'Toca el mapa on has amagat el tió 🗺️'}
        </div>
      </div>

      <section className="sheet sheet--config" aria-label="Tiós amagats">
        {notice && <p className="sheet__notice">{notice}</p>}
        {draft ? (
          <div className="sheet__row">
            <button type="button" className="btn btn--cream" onClick={() => setDraft(null)}>
              Cancel·la
            </button>
            <button type="button" className="btn btn--green btn--grow" onClick={save}>
              Desa 💾
            </button>
          </div>
        ) : (
          <button type="button" className="btn btn--gold btn--wide" onClick={placeAtMyLocation}>
            📍 Fes servir la meva ubicació
          </button>
        )}

        <h2 className="sheet__title">
          {hidden.length === 0 ? 'Encara no hi ha cap tió amagat' : `Tiós amagats (${hidden.length})`}
        </h2>
        <ul className="hidden-list">
          {hidden.map((tio, i) => (
            <li key={tio.id} className="hidden-list__item">
              <button
                type="button"
                className="hidden-list__main"
                onClick={() => map?.flyTo([tio.lat, tio.lng], PLACE_ZOOM)}
              >
                <TioArt className="tio-art--mini" />
                <span>
                  <strong>Tió {i + 1}</strong>
                  <small>Amagat {placedAtFormat.format(tio.placedAt)}</small>
                </span>
              </button>
              <button
                type="button"
                className="btn btn--red btn--small"
                onClick={() => tioStore.removeHidden(tio.id)}
                aria-label={`Esborra el tió ${i + 1}`}
              >
                Esborra
              </button>
            </li>
          ))}
        </ul>
        {hidden.length > 0 && (
          <button type="button" className="btn btn--green btn--wide hidden-share" onClick={shareLink}>
            🔗 Comparteix l’enllaç
          </button>
        )}
        <p className="map-credits" dangerouslySetInnerHTML={{ __html: MAP_CREDITS[mapStyle] }} />
      </section>
      <Toast message={message} />
    </div>
  );
}
