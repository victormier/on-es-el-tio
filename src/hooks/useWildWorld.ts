import { useEffect, useState } from 'react';
import { loadLand } from '../domain/land';
import { createWildWorld, type WildWorld } from '../domain/wild';

let worldPromise: Promise<WildWorld> | null = null;
let loadedWorld: WildWorld | null = null;

export function useWildWorld(): WildWorld | null {
  const [world, setWorld] = useState(loadedWorld);

  useEffect(() => {
    if (world) return;
    let active = true;
    worldPromise ??= loadLand().then((land) => (loadedWorld = createWildWorld(land)));
    worldPromise.then((w) => active && setWorld(w)).catch(() => {
      worldPromise = null;
    });
    return () => {
      active = false;
    };
  }, [world]);

  return world;
}
