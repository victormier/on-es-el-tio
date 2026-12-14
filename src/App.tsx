import { lazy, Suspense, type ComponentType, type LazyExoticComponent } from 'react';
import { TioArt } from './components/TioArt';
import HomeScreen from './screens/HomeScreen';
import { useRoute, type Route } from './hooks/useRoute';

const SCREENS: Record<Route, ComponentType | LazyExoticComponent<ComponentType>> = {
  home: HomeScreen,
  config: lazy(() => import('./screens/ConfigScreen')),
  map: lazy(() => import('./screens/MapScreen')),
  compass: lazy(() => import('./screens/CompassScreen')),
};

function Loading() {
  return (
    <div className="screen screen--loading" role="status">
      <TioArt className="tio-art--loading" />
      <p>Carregant…</p>
    </div>
  );
}

export function App() {
  const route = useRoute();
  const Screen = SCREENS[route];
  return (
    <Suspense fallback={<Loading />}>
      <Screen key={route} />
    </Suspense>
  );
}
