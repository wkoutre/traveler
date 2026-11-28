import { SITE_ACCESS } from './overlay.js';

// Asking for access to websites. Resolves 'granted' or 'denied' once the
// browser answers, or 'no-prompt' if the request fails outright. Dia never
// answers a request made from the palette's small window, so if no answer has
// come after `wait` ms, `onSlow` runs (the caller can say what to do if no prompt
// showed), but the request keeps waiting: a prompt may still be up.
export async function requestAccess(api = chrome, wait = 6000, onSlow = () => {}) {
  const timer = setTimeout(onSlow, wait);
  try {
    return (await api.permissions.request(SITE_ACCESS)) ? 'granted' : 'denied';
  } catch {
    return 'no-prompt';
  } finally {
    clearTimeout(timer);
  }
}

export async function hasAccess(api = chrome) {
  return api.permissions.contains(SITE_ACCESS).catch(() => false);
}

// The browser's page for this extension, where site access can be set by hand.
export function detailsUrl(api = chrome) {
  return `chrome://extensions/?id=${api.runtime.id}`;
}
