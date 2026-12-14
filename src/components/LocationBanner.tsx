import type { LocationState } from '../hooks/useGeolocation';

const MESSAGES: Record<Exclude<LocationState['status'], 'ok'>, string> = {
  pending: 'Buscant on ets… 🔎',
  denied: 'No podem veure on ets 😢 Demana a un adult que activi la ubicació al navegador.',
  unavailable: 'Ara mateix no trobem on ets. Prova-ho a fora, sota el cel! 🌤️',
};

export function LocationBanner({ location }: { location: LocationState }) {
  if (location.status === 'ok') return null;
  return (
    <div className={`banner banner--${location.status}`} role="status">
      {MESSAGES[location.status]}
    </div>
  );
}
