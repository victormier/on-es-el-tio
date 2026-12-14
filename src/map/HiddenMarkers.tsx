import { Marker } from 'react-leaflet';
import type { HiddenTio } from '../domain/tio';
import { HIDDEN_TIO_NAME } from '../domain/tio';
import { hiddenIcon } from './icons';

type Props = { hidden: readonly HiddenTio[]; onSelect?: (tio: HiddenTio) => void };

export function HiddenMarkers({ hidden, onSelect }: Props) {
  return (
    <>
      {hidden.map((tio) => (
        <Marker
          key={tio.id}
          position={[tio.lat, tio.lng]}
          icon={hiddenIcon}
          title={HIDDEN_TIO_NAME}
          zIndexOffset={2000}
          eventHandlers={onSelect ? { click: () => onSelect(tio) } : {}}
        />
      ))}
    </>
  );
}
