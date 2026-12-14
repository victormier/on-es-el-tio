import { useEffect, useState } from 'react';

export type LocationState =
  | { status: 'pending' }
  | { status: 'ok'; lat: number; lng: number; accuracy: number }
  | { status: 'denied' }
  | { status: 'unavailable' };

const supported = () => typeof navigator !== 'undefined' && 'geolocation' in navigator;

export function useGeolocation(): LocationState {
  const [state, setState] = useState<LocationState>(() =>
    supported() ? { status: 'pending' } : { status: 'unavailable' },
  );

  useEffect(() => {
    if (!supported()) return;
    const id = navigator.geolocation.watchPosition(
      ({ coords }) =>
        setState({ status: 'ok', lat: coords.latitude, lng: coords.longitude, accuracy: coords.accuracy }),
      (error) =>
        setState((prev) => {
          if (error.code === error.PERMISSION_DENIED) return { status: 'denied' };
          return prev.status === 'ok' ? prev : { status: 'unavailable' };
        }),
      { enableHighAccuracy: true, maximumAge: 5000, timeout: 20000 },
    );
    return () => navigator.geolocation.clearWatch(id);
  }, []);

  return state;
}
