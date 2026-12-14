import { distanceMeters } from '../domain/geo';
import { formatDistance } from '../domain/format';
import { tioName, type TioRef } from '../domain/tio';
import type { LocationState } from '../hooks/useGeolocation';
import { FoundButton } from './FoundButton';
import { TioArt } from './TioArt';

type Props = {
  target: TioRef;
  location: LocationState;
  onFound: (origin: { x: number; y: number }) => void;
  onClose: () => void;
};

export function TioCard({ target, location, onFound, onClose }: Props) {
  const distance =
    location.status === 'ok' ? `És a ${formatDistance(distanceMeters(location, target.tio))} de tu` : 'No sabem on ets…';

  return (
    <div className="sheet sheet--card" role="dialog" aria-label={tioName(target)}>
      <button type="button" className="sheet__close" onClick={onClose} aria-label="Tanca">
        ✕
      </button>
      <div className={`tio-card__art ${target.kind === 'hidden' ? 'tio-card__art--special' : ''}`}>
        <TioArt />
      </div>
      <p className="tio-card__kicker">{target.kind === 'hidden' ? '✨ El tió de casa ✨' : 'Tió salvatge'}</p>
      <h2 className="tio-card__name">{tioName(target)}</h2>
      <p className="tio-card__distance">{distance}</p>
      <FoundButton onFound={onFound} />
    </div>
  );
}
