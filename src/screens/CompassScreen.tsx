import { useMemo } from 'react';
import { Toast, useCelebration } from '../components/Celebration';
import { CompassDial } from '../components/CompassDial';
import { FoundButton } from '../components/FoundButton';
import { LocationBanner } from '../components/LocationBanner';
import { TioArt } from '../components/TioArt';
import { TopBar } from '../components/TopBar';
import { bearingDegrees, distanceMeters, nearestBy, type LatLng } from '../domain/geo';
import { formatDistance } from '../domain/format';
import { hotCold } from '../domain/hotCold';
import { tioStore, useTioStore } from '../domain/storage';
import { tioName, type HiddenTio, type TioRef } from '../domain/tio';
import type { WildWorld } from '../domain/wild';
import { useCompass, type CompassStatus } from '../hooks/useCompass';
import { useGeolocation } from '../hooks/useGeolocation';
import { useWakeLock } from '../hooks/useWakeLock';
import { useWildWorld } from '../hooks/useWildWorld';

const STATUS_NOTES: Record<CompassStatus, string | null> = {
  'needs-permission': null,
  waiting: 'Escalfant la brúixola… 🧭',
  active: null,
  unsupported: 'Aquest aparell no té brúixola. Posa el nord (N) a dalt i segueix la fletxa!',
  denied: 'No tenim permís per fer servir la brúixola. Juga a fred i calent!',
};

function pickTarget(
  origin: LatLng | null,
  hidden: readonly HiddenTio[],
  world: WildWorld | null,
  found: ReadonlySet<string>,
): TioRef | null {
  const ours = origin ? nearestBy(origin, hidden) : (hidden[0] ?? null);
  if (ours) return { kind: 'hidden', tio: ours };
  if (!origin || !world) return null;
  const wild = world.nearestWildTio(origin.lat, origin.lng, found);
  return wild ? { kind: 'wild', tio: wild } : null;
}

export default function CompassScreen() {
  useWakeLock();
  const location = useGeolocation();
  const { hidden, found } = useTioStore();
  const world = useWildWorld();
  const { status, headingRef, requestPermission } = useCompass();
  const { message, celebrate } = useCelebration();

  const origin = location.status === 'ok' ? location : null;
  const roundedLat = origin && Math.round(origin.lat * 1e4) / 1e4;
  const roundedLng = origin && Math.round(origin.lng * 1e4) / 1e4;
  const target = useMemo(
    () =>
      pickTarget(
        roundedLat === null || roundedLng === null ? null : { lat: roundedLat, lng: roundedLng },
        hidden,
        world,
        found,
      ),
    [roundedLat, roundedLng, hidden, world, found],
  );

  const distance = origin && target ? distanceMeters(origin, target.tio) : null;
  const bearing = origin && target ? bearingDegrees(origin, target.tio) : null;
  const band = distance === null ? null : hotCold(distance);
  const note = STATUS_NOTES[status];

  const handleFound = (origin: { x: number; y: number }) => {
    if (!target) return;
    tioStore.markFound(target);
    celebrate(origin);
  };

  return (
    <div className={`screen screen--compass ${band ? `temp--${band.temperature}` : ''}`}>
      <TopBar title="Brúixola" />
      <LocationBanner location={location} />

      <main className="compass">
        {target ? (
          <div className="target">
            <TioArt className={`tio-art--mini ${target.kind === 'hidden' ? 'tio-art--special' : ''}`} />
            <span>
              <small>Busquem:</small>
              <strong>{tioName(target)}</strong>
            </span>
          </div>
        ) : (
          <p className="target target--empty">
            {origin && !world ? 'Despertant els tiós… 🪵' : 'Encara no sabem cap a on anar…'}
          </p>
        )}

        <CompassDial bearing={bearing} headingRef={headingRef} live={status === 'active'} />

        <div className="readout">
          <p className="readout__distance">{distance === null ? '—' : formatDistance(distance)}</p>
          {band && <p className={`readout__temp readout__temp--${band.temperature}`}>{band.label}</p>}
        </div>

        {status === 'needs-permission' && (
          <button type="button" className="btn btn--green btn--wide" onClick={requestPermission}>
            🧭 Activa la brúixola
          </button>
        )}
        {note && <p className="compass__note">{note}</p>}
        {target && <FoundButton onFound={handleFound} />}
      </main>
      <Toast message={message} />
    </div>
  );
}
