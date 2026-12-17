import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import { tryAutoReloadOnChunkError } from './lib/lazyWithRetry';
import './index.css';

// Proteção global contra falha de carregamento de chunk após novo deploy na Vercel
window.addEventListener('vite:preloadError', (event) => {
  if (tryAutoReloadOnChunkError()) {
    event.preventDefault();
  }
});

// Atualiza automaticamente o PWA instalado quando uma nova versão do Service Worker assume o controle
if ('serviceWorker' in navigator) {
  const hadController = Boolean(navigator.serviceWorker.controller);
  let refreshing = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!hadController || refreshing) return;
    refreshing = true;
    window.location.reload();
  });
}

const rootElement = document.getElementById('root');
if (!rootElement) {
  throw new Error("Could not find root element to mount to");
}

const root = ReactDOM.createRoot(rootElement);
root.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);