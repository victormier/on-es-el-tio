import type { ReactNode } from 'react';
import { goHome } from '../hooks/useRoute';

export function TopBar({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <header className="topbar">
      <button type="button" className="btn btn--cream btn--icon" onClick={goHome} aria-label="Torna a l’inici">
        <svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true">
          <path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>
      <h1 className="topbar__title">{title}</h1>
      {children}
    </header>
  );
}
