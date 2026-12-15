import { setMapStyle, useMapStyle } from '../hooks/useMapStyle';

export function MapStyleToggle() {
  const isSatellite = useMapStyle() === 'satellite';
  return (
    <button
      type="button"
      className="btn btn--cream btn--icon map-style"
      onClick={() => setMapStyle(isSatellite ? 'street' : 'satellite')}
      aria-label={isSatellite ? 'Canvia a la vista de mapa' : 'Canvia a la vista de satèl·lit'}
    >
      <span className="map-style__emoji" aria-hidden="true">
        {isSatellite ? '🗺️' : '🛰️'}
      </span>
      <span className="map-style__label">{isSatellite ? 'Mapa' : 'Satèl·lit'}</span>
    </button>
  );
}
