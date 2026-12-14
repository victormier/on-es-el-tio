import { HoldToOpen } from '../components/HoldToOpen';
import { TioArt } from '../components/TioArt';
import { hasOrientationApi } from '../hooks/useCompass';
import { navigate } from '../hooks/useRoute';

export default function HomeScreen() {
  return (
    <div className="screen screen--home">
      <div className="home__corner">
        <HoldToOpen onComplete={() => navigate('config')} label="Configurar: mantén premut, només per a grans">
          <svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true">
            <path
              fill="currentColor"
              d="M19.4 13a7.5 7.5 0 0 0 0-2l2-1.6-2-3.4-2.4 1a7.6 7.6 0 0 0-1.7-1l-.4-2.5h-3.8l-.4 2.5a7.6 7.6 0 0 0-1.7 1l-2.4-1-2 3.4 2 1.6a7.5 7.5 0 0 0 0 2l-2 1.6 2 3.4 2.4-1a7.6 7.6 0 0 0 1.7 1l.4 2.5h3.8l.4-2.5a7.6 7.6 0 0 0 1.7-1l2.4 1 2-3.4-2-1.6ZM12 15.5a3.5 3.5 0 1 1 0-7 3.5 3.5 0 0 1 0 7Z"
            />
          </svg>
        </HoldToOpen>
        <span className="home__corner-label">Només per a grans</span>
      </div>

      <header className="home__header">
        <p className="home__kicker">Nadal 🎄</p>
        <h1 className="home__title">
          On és <span>el tió?</span>
        </h1>
        <p className="home__subtitle">Troba el tió amagat i fes-lo cagar!</p>
      </header>

      <div className="home__hero">
        <span className="home__star home__star--1">✦</span>
        <span className="home__star home__star--2">✦</span>
        <span className="home__star home__star--3">✦</span>
        <TioArt className="tio-art--hero" />
      </div>

      <nav className="home__actions">
        <button type="button" className="btn btn--green btn--big" onClick={() => navigate('map')}>
          <span className="btn__emoji" aria-hidden="true">🗺️</span> Mapa
        </button>
        {hasOrientationApi() && (
          <button type="button" className="btn btn--red btn--big" onClick={() => navigate('compass')}>
            <span className="btn__emoji" aria-hidden="true">🧭</span> Brúixola
          </button>
        )}
      </nav>
    </div>
  );
}
