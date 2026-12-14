import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import { tioStore } from './domain/storage';
import { takeSharedTios } from './hooks/useRoute';
import './styles/global.css';

const importSharedTios = () => tioStore.importHidden(takeSharedTios());
importSharedTios();
window.addEventListener('hashchange', importSharedTios);

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
