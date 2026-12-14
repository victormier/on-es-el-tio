import { useCallback, useEffect, useRef, useState, type RefObject } from 'react';
import { normalizeDegrees } from '../domain/geo';

export type CompassStatus = 'needs-permission' | 'waiting' | 'active' | 'unsupported' | 'denied';

type CompassOrientationEvent = DeviceOrientationEvent & { webkitCompassHeading?: number };
type OrientationPermission = { requestPermission?: () => Promise<PermissionState> };

const NO_EVENTS_TIMEOUT_MS = 2000;

export const hasOrientationApi = () => typeof window !== 'undefined' && 'DeviceOrientationEvent' in window;

function initialStatus(): CompassStatus {
  if (!hasOrientationApi()) return 'unsupported';
  const needsPermission =
    typeof (DeviceOrientationEvent as unknown as OrientationPermission).requestPermission === 'function';
  return needsPermission ? 'needs-permission' : 'waiting';
}

function headingFrom(event: CompassOrientationEvent): number | null {
  const screenAngle = window.screen.orientation?.angle ?? 0;
  if (typeof event.webkitCompassHeading === 'number') {
    return normalizeDegrees(event.webkitCompassHeading + screenAngle);
  }
  if ((event.type === 'deviceorientationabsolute' || event.absolute) && event.alpha !== null) {
    return normalizeDegrees(360 - event.alpha + screenAngle);
  }
  return null;
}

export function useCompass(): {
  status: CompassStatus;
  headingRef: RefObject<number | null>;
  requestPermission: () => void;
} {
  const [status, setStatus] = useState<CompassStatus>(initialStatus);
  const headingRef = useRef<number | null>(null);
  const listening = status === 'waiting' || status === 'active';

  useEffect(() => {
    if (!listening) return;
    const onOrientation = (event: Event) => {
      const heading = headingFrom(event as CompassOrientationEvent);
      if (heading === null) return;
      headingRef.current = heading;
      setStatus((s) => (s === 'waiting' ? 'active' : s));
    };
    window.addEventListener('deviceorientationabsolute', onOrientation);
    window.addEventListener('deviceorientation', onOrientation);
    return () => {
      window.removeEventListener('deviceorientationabsolute', onOrientation);
      window.removeEventListener('deviceorientation', onOrientation);
    };
  }, [listening]);

  useEffect(() => {
    if (status !== 'waiting') return;
    const timer = window.setTimeout(() => setStatus('unsupported'), NO_EVENTS_TIMEOUT_MS);
    return () => window.clearTimeout(timer);
  }, [status]);

  const requestPermission = useCallback(() => {
    const request = (DeviceOrientationEvent as unknown as OrientationPermission).requestPermission;
    if (!request) return;
    request()
      .then((result) => setStatus(result === 'granted' ? 'waiting' : 'denied'))
      .catch(() => setStatus('denied'));
  }, []);

  return { status, headingRef, requestPermission };
}
