// A tiny hash router: #games shows the hub, #whey-off the game, and so on.
// Each route names the <section> it shows and, optionally, what to do on entry.
import { $, $$ } from './dom.js';

const routes = new Map(); // hash -> { viewId, onEnter }
let fallbackHash = 'home';

export function defineRoute(hash, viewId, onEnter = () => {}) {
  routes.set(hash, { viewId, onEnter });
}

export function navigate(hash) {
  if (location.hash.slice(1) === hash) showCurrentRoute();
  else location.hash = hash;
}

export const currentRoute = () => (routes.has(location.hash.slice(1)) ? location.hash.slice(1) : fallbackHash);

function showCurrentRoute() {
  const hash = currentRoute();
  const { viewId, onEnter } = routes.get(hash);
  for (const route of routes.values()) $('#' + route.viewId).hidden = route.viewId !== viewId;
  $$('.bar nav a').forEach((link) =>
    link.dataset.v === viewId ? link.setAttribute('aria-current', 'page') : link.removeAttribute('aria-current'));
  onEnter();
}

export function startRouter({ fallback = 'home' } = {}) {
  fallbackHash = fallback;
  addEventListener('hashchange', () => { showCurrentRoute(); scrollTo(0, 0); });
  showCurrentRoute();
}
