import React from 'react';

export const CHUNK_RELOAD_STORAGE_KEY = 'app_chunk_reload_guard';
const RELOAD_COOLDOWN_MS = 15_000;

export function canAutoReload(storageKey: string = CHUNK_RELOAD_STORAGE_KEY): boolean {
  if (typeof window === 'undefined') return false;
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return false;

  try {
    const lastAttempt = window.sessionStorage.getItem(storageKey);
    if (!lastAttempt) return true;
    const elapsed = Date.now() - Number(lastAttempt);
    return Number.isNaN(elapsed) || elapsed > RELOAD_COOLDOWN_MS;
  } catch {
    return false;
  }
}

export function tryAutoReloadOnChunkError(
  reloadFn: () => void = () => window.location.reload()
): boolean {
  if (!canAutoReload(CHUNK_RELOAD_STORAGE_KEY)) {
    return false;
  }

  try {
    window.sessionStorage.setItem(CHUNK_RELOAD_STORAGE_KEY, String(Date.now()));
  } catch {
    return false;
  }

  reloadFn();
  return true;
}

function clearAutoReload(storageKey: string = CHUNK_RELOAD_STORAGE_KEY): void {
  try {
    window.sessionStorage.removeItem(storageKey);
  } catch {
    // Ignore storage errors
  }
}

/**
 * Wraps React.lazy with automatic one-time recovery when a dynamic chunk fails
 * to load after a new deployment (stale PWA/HTML referencing removed asset hashes).
 * If the chunk still fails after reloading (e.g. user is offline), the error is
 * rethrown so an ErrorBoundary can display a friendly recovery screen.
 */
export function lazyWithRetry<T extends React.ComponentType<any>>(
  factory: () => Promise<{ default: T }>,
  _chunkKey: string
): React.LazyExoticComponent<T> {
  return React.lazy(async () => {
    try {
      const module = await factory();
      clearAutoReload(CHUNK_RELOAD_STORAGE_KEY);
      return module;
    } catch (error) {
      if (tryAutoReloadOnChunkError()) {
        // Keep Suspense in fallback state while the browser reloads
        return new Promise<{ default: T }>(() => {});
      }
      throw error;
    }
  });
}
