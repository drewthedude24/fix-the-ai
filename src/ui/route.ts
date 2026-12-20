import { useSyncExternalStore } from 'react'

function subscribe(onChange: () => void) {
  window.addEventListener('hashchange', onChange)
  return () => window.removeEventListener('hashchange', onChange)
}

/**
 * The part of the address after the #, for example "/level/spinny".
 * Hash links work on GitHub Pages without a server, so a plain <a href="#/..."> is a page link.
 */
export function useRoute(): string {
  return useSyncExternalStore(
    subscribe,
    () => window.location.hash.slice(1) || '/',
  )
}
