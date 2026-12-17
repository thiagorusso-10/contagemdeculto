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