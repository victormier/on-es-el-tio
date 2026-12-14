import { Circle, Marker } from 'react-leaflet';
import type { LocationState } from '../hooks/useGeolocation';
import { userIcon } from './icons';

export function UserMarker({ location }: { location: LocationState }) {
  if (location.status !== 'ok') return null;
  const position: [number, number] = [location.lat, location.lng];
  return (
    <>
      {location.accuracy > 25 && (
        <Circle center={position} radius={location.accuracy} pathOptions={{ className: 'accuracy-circle' }} />
      )}
      <Marker position={position} icon={userIcon} interactive={false} zIndexOffset={1000} keyboard={false} />
    </>
  );
}
