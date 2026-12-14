import { useEffect, useMemo, useState } from 'react';
import { Toast, useCelebration } from '../components/Celebration';
import { CompassDial } from '../components/CompassDial';
import { FoundButton } from '../components/FoundButton';
import { LocationBanner } from '../components/LocationBanner';
import { TioArt } from '../components/TioArt';
import { TopBar } from '../components/TopBar';
import { bearingDegrees, distanceMeters, nearestBy } from '../domain/geo';
import { formatDistance } from '../domain/format';
import { hotCold } from '../domain/hotCold';
import { tioStore, useTioStore } from '../domain/storage';
import { tioName, type TioRef, type WildTio } from '../domain/tio';
import { useCompass, type CompassStatus } from '../hooks/useCompass';
import { useGeolocation } from '../hooks/useGeolocation';
import { useWakeLock } from '../hooks/useWakeLock';
import { useWildWorld } from '../hooks/useWildWorld';
import { waterAt } from '../map/waterMask';

const STATUS_NOTES: Record<CompassStatus, string | null> = {
  'needs-permission': null,
  waiting: 'Escalfant la brúixola… 🧭',
  active: null,
  unsupported: 'Aquest aparell no té brúixola. Posa el nord (N) a dalt i segueix la fletxa!',
  denied: 'No tenim permís per fer servir la brúixola. Juga a fred i calent!',
};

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
  const ours = useMemo(
    () =>
      roundedLat === null || roundedLng === null
        ? (hidden[0] ?? null)
        : nearestBy({ lat: roundedLat, lng: roundedLng }, hidden),
    [roundedLat, roundedLng, hidden],
  );

  const [wild, setWild] = useState<WildTio | null>(null);
  useEffect(() => {
    if (ours || roundedLat === null || roundedLng === null || !world) return;
    let active = true;
    void world.nearestWildTio(roundedLat, roundedLng, found, waterAt).then((tio) => active && setWild(tio));
    return () => {
      active = false;
    };
  }, [ours, roundedLat, roundedLng, world, found]);

  const liveWild = origin && wild && !found.has(wild.id) ? wild : null;
  let target: TioRef | null = null;
  if (ours) target = { kind: 'hidden', tio: ours };
  else if (liveWild) target = { kind: 'wild', tio: liveWild };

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
