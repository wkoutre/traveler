// Back and Forward through the palette's nested pages (a page of tabs, a
// confirm, a setting's choices), as in a browser. Pure, tested in Node.

// Which way a key or a mouse button goes: Cmd+[ / Cmd+] (Ctrl off a Mac), and
// a mouse's side buttons (3 back, 4 forward, as browsers read them). Brackets
// match by code too, so layouts that type another character there still work.
export function navDirection(event) {
  if (event.type?.startsWith('mouse') || event.type === 'auxclick') {
    return event.button === 3 ? 'back' : event.button === 4 ? 'forward' : null;
  }
  const mod = event.metaKey || event.ctrlKey;
  if (!mod || event.altKey || event.shiftKey) return null;
  if (event.key === '[' || event.code === 'BracketLeft') return 'back';
  if (event.key === ']' || event.code === 'BracketRight') return 'forward';
  return null;
}

// The pages Forward reopens, newest last. Going Back records the page left;
// opening any page by hand clears the list, as a browser does.
export function createForward() {
  let pages = [];
  return {
    get size() { return pages.length; },
    left(page) { if (page) pages.push(page); },
    next() { return pages.pop(); },
    clear() { pages = []; },
  };
}
