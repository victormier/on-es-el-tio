import type { Map as LeafletMap } from 'leaflet';
import { useEffect, useMemo, useState } from 'react';
import { Marker, useMap, useMapEvents } from 'react-leaflet';
import type { Bounds } from '../domain/geo';
import type { WildTio } from '../domain/tio';
import { INDIVIDUAL_MIN_ZOOM, type WildWorld } from '../domain/wild';
import { clusterIcon, wildIcon } from './icons';
import { ensureWater, peekWater } from './waterMask';

type View = { bounds: Bounds; zoom: number };

function readView(map: LeafletMap): View {
  const b = map.getBounds().pad(0.25);
  return {
    bounds: { south: b.getSouth(), west: b.getWest(), north: b.getNorth(), east: b.getEast() },
    zoom: map.getZoom(),
  };
}

type Props = { world: WildWorld; found: ReadonlySet<string>; onSelect: (tio: WildTio) => void };

export function WildLayer({ world, found, onSelect }: Props) {
  const map = useMap();
  const [view, setView] = useState(() => readView(map));
  useMapEvents({ moveend: () => setView(readView(map)) });

  const showIndividuals = view.zoom >= INDIVIDUAL_MIN_ZOOM;
  const [masked, setMasked] = useState<View | null>(null);
  useEffect(() => {
    if (!showIndividuals) return;
    let active = true;
    void ensureWater(view.bounds).then(() => active && setMasked(view));
    return () => {
      active = false;
    };
  }, [view, showIndividuals]);

  const tios = useMemo(
    () => (showIndividuals && masked ? world.wildTiosInBounds(masked.bounds, found, peekWater) : []),
    [world, masked, found, showIndividuals],
  );
  const clusters = useMemo(
    () => (showIndividuals ? [] : world.clustersInBounds(view.bounds, view.zoom)),
    [world, view, showIndividuals],
  );

  return (
    <>
      {tios.map((tio) => (
        <Marker
          key={tio.id}
          position={[tio.lat, tio.lng]}
          icon={wildIcon}
          title={tio.name}
          eventHandlers={{ click: () => onSelect(tio) }}
        />
      ))}
      {clusters.map((c) => (
        <Marker
          key={c.id}
          position={[c.lat, c.lng]}
          icon={clusterIcon(c.count)}
          eventHandlers={{
            click: () => map.flyTo([c.lat, c.lng], Math.min(view.zoom + 3, INDIVIDUAL_MIN_ZOOM)),
          }}
        />
      ))}
    </>
  );
}
