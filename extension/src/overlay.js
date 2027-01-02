// Injected into the active tab when the shortcut fires. It must be
// self-contained: chrome.scripting serializes this one function.
export function toggleOverlay(url) {
  // State lives on the isolated world's global, which the page cannot reach.
  // The element id is only a label; a page that plants the same id changes nothing.
  const ID = '__traveler_host__';
  try {
    const open = globalThis.__travelerOpen;
    if (open) {
      const stillShown = open.host.isConnected;
      open.close();
      // If the page removed the overlay itself, this press is a fresh open, not a toggle.
      if (stillShown) return 'closed';
    }
    // The frame inherits the page's sandbox (raw file hosts serve every file with
    // one), where the palette has no extension storage. A file:// page reports
    // a null origin too, but is not sandboxed.
    if (self.origin === 'null' && location.protocol !== 'file:') return 'failed';
    const previous = document.activeElement;
    const host = document.createElement('div');
    host.id = ID;
    host.style.cssText = 'all:initial!important;display:block!important;position:fixed!important;';
    // Closed shadow root: the page cannot read the frame URL, which carries a one-time token.
    const root = host.attachShadow({ mode: 'closed' });
    // The browser's top layer: above a fullscreen video or the page's own modal
    // dialog, which no z-index reaches, and placed by the viewport whatever
    // transform the page puts on its root element.
    const layer = document.createElement('dialog');
    layer.style.cssText =
      'all:initial;display:block;position:fixed;inset:0;width:100%;height:100%;max-width:none;max-height:none;overflow:hidden;';
    // The palette draws its own scrim. A constructed sheet, since the page's CSP may refuse a style element.
    const sheet = new CSSStyleSheet();
    sheet.replaceSync('dialog::backdrop{background:transparent}');
    root.adoptedStyleSheets = [sheet];
    const frame = document.createElement('iframe');
    frame.src = url;
    frame.allow = 'clipboard-write';
    frame.title = 'Command palette';
    frame.style.cssText =
      'position:fixed;inset:0;width:100%;height:100%;border:0;margin:0;padding:0;background:transparent;color-scheme:light;display:block;';
    layer.append(frame);
    root.append(layer);
    let gone = false;
    let settle;
    const settled = new Promise((resolve) => (settle = resolve));
    function close(result = 'closed') {
      if (gone) return;
      gone = true;
      settle(result);
      globalThis.__travelerOpen = null;
      host.remove();
      if (previous && typeof previous.focus === 'function') previous.focus({ preventScroll: true });
    }
    globalThis.__travelerOpen = { host, close };
    // The browser closing the dialog itself (Escape while the page has the keyboard).
    layer.addEventListener('close', () => close());
    document.documentElement.appendChild(host);
    // A manual popover leaves the page's own open menus alone. Under a modal
    // dialog it is inert, and a click goes past it; only another modal dialog works there.
    layer.popover = 'manual';
    layer.showPopover();
    if (document.elementFromPoint(innerWidth / 2, innerHeight / 2) !== host) {
      layer.hidePopover();
      layer.popover = null;
      layer.showModal();
    }
    // The palette is asked through the extension, where the page can neither see
    // nor stop the messages. It can answer once its script has run, which is
    // before the load event, so no answer then means the page's sandbox allows
    // no scripts: left in place, the frame would be an invisible layer that
    // takes every click. The second question is answered when it wants to close.
    const ask = (about) => chrome.runtime.sendMessage({ palette: url.split('#')[1], about }).catch(() => false);
    frame.addEventListener(
      'load',
      async () => {
        if (!(await ask('running'))) return close('failed');
        settle('opened');
        frame.focus();
        await ask('closing');
        close();
      },
      { once: true },
    );
    frame.focus();
    return settled;
  } catch {
    globalThis.__travelerOpen?.close();
    return 'failed';
  }
}

// Websites the palette may be injected into without a key press granting
// activeTab. Optional: requested only on browsers whose shortcut grants nothing.
export const SITE_ACCESS = { origins: ['http://*/*', 'https://*/*'] };

// Injects the palette into `tab`. Returns 'opened', 'closed', 'no-access'
// (the browser gave this key press no access to the page, as Dia does) or
// 'failed' (the page cannot be scripted at all: browser pages, the Web Store).
export async function openOverlay(tab, api = chrome) {
  if (!tab?.id) return 'failed';
  const token = crypto.randomUUID();
  // No palette will claim the token.
  const forget = () => api.storage.session.remove(`overlay:${token}`).catch(() => {});
  try {
    await api.storage.session.set({ [`overlay:${token}`]: true });
    const url = `${api.runtime.getURL('src/palette.html')}?mode=overlay#${token}`;
    const [injection] = await api.scripting.executeScript({
      target: { tabId: tab.id },
      func: toggleOverlay,
      args: [url],
    });
    const result = injection?.result;
    if (result === 'opened') return result;
    await forget();
    return result === 'closed' ? result : 'failed';
  } catch (error) {
    await forget();
    return lacksAccess(error, tab) ? 'no-access' : 'failed';
  }
}

// Chrome's refusal when the extension holds no access to the page, as opposed
// to a page no extension may script. Only a web page can be fixed by access.
export function lacksAccess(error, tab) {
  return /^https?:/.test(tab?.url || '') && /must request permission|Cannot access contents of (the page|url)/i.test(String(error?.message || error));
}
