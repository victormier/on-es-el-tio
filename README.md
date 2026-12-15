# On és el tió?

A mobile-first web app for hunting the *tió de Nadal*. An adult hides the real tió and marks the spot on a map. The kids then find it with the map or the compass, playing "hot and cold" as they get closer. Fake "wild" tiós are scattered across every landmass on Earth, so there is always one to find nearby.

The UI is in Catalan. There is no backend: hidden tiós and found tiós live in `localStorage`.

## Run locally

```bash
npm install
npm run dev        # http://localhost:5173
npm test           # unit tests (Vitest)
npm run build      # type-check and build into dist/
npm run preview    # serve the production build
```

Geolocation and the compass need a secure context. `localhost` counts. To try it on a phone, deploy it or use an HTTPS tunnel.

## Deploy to Vercel

No API keys, accounts, or environment variables are needed. The map uses OpenStreetMap's public raster tiles.

1. Run `npx vercel` in this folder and accept the defaults, or import the repository at vercel.com/new.
2. If asked, set the framework to **Vite**, the build command to `npm run build`, and the output directory to `dist`.

`vercel.json` already sets these values and rewrites every path to `index.html`.

## How it works

- Routes are hash-based (`#/`, `#/configurar`, `#/mapa`, `#/bruixola`), so the phone's back button works. The map screens keep their view in the hash (`#/mapa?lat=41.38740&lng=2.16860&z=15`) without adding history entries, and a reload opens the same view.
- Hidden tiós live in one device's `localStorage`. To hide the tió on one phone and hunt on another, use **Comparteix l’enllaç** on the settings screen. It shares a link such as `#/mapa?tio=41.38510,2.17340`. Opening it adds those tiós, skips any already hidden within 10 m, and then removes `tio` from the address so a reload does not bring back a tió that was found.
- The settings screen sits behind a press-and-hold on the gear icon (about 1.5 seconds). Its search box takes coordinates (`41.4036, 2.1744`) or a place name. Names go to OpenStreetMap's free Nominatim service, only when the search is submitted and at most once a second.
- Wild tiós come from `src/domain/wild.ts`. The world is split into 0.02° cells (about 2 km). Each cell seeds its own PRNG, so the same cell always yields the same tiós. Density comes from a region table of expected tiós per cell: 1 in Catalonia, 0.3 in the rest of Spain and 0.03 everywhere else, so most cells outside Spain are empty. Each cell yields an ordered list of candidate points on land, using Natural Earth `land-50m` from `world-atlas`, loaded on demand. That coastline is too coarse for 2 km cells, so `src/map/waterMask.ts` reads the sea colour from the OpenStreetMap tiles at zoom 13 and the cell keeps its first candidates that are not in the water. The map and the compass both use this mask. If a tile cannot be loaded, the coarse mask decides alone.
- Zoomed out (below zoom 13), the map shows bubbles with estimated counts instead of individual tiós.
- The map layers are configured in `src/domain/map.ts`.
- The satellite view needs no key. It shows EOX Sentinel-2 cloudless 2016 (CC BY 4.0, about 10 m per pixel) worldwide, with IGN's PNOA aerial photos (CC BY 4.0) on top in Spain from zoom 12. Both licences require the on-screen credits.

## Icons

`npm run icon` regenerates `public/icon.svg` from the same tió drawing the app uses (`src/components/tioSvg.ts`). The PNG icons in `public/` were rendered from that SVG.
