import { Marker } from 'react-leaflet';
import { wildTioName } from '../domain/names';
import { HIDDEN_TIO_NAME, type HiddenTio } from '../domain/tio';
import { hiddenIcon, wildIcon } from './icons';

type Props = { hidden: readonly HiddenTio[]; disguised?: boolean; onSelect?: (tio: HiddenTio) => void };

export function HiddenMarkers({ hidden, disguised = false, onSelect }: Props) {
  return (
    <>
      {hidden.map((tio) => (
        <Marker
          key={tio.id}
          position={[tio.lat, tio.lng]}
          icon={disguised ? wildIcon : hiddenIcon}
          title={disguised ? wildTioName(tio.id) : HIDDEN_TIO_NAME}
          zIndexOffset={disguised ? 0 : 2000}
          eventHandlers={onSelect ? { click: () => onSelect(tio) } : {}}
        />
      ))}
    </>
  );
}
