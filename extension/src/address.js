// Reads typed text as a web address. Pure, tested in Node.

// Endings of file names people search for that are not top-level domains.
// Endings that are both (readme.md, run.sh) still count as an address.
const FILE_ENDINGS = new Set(
  ('js jsx ts tsx mjs cjs json css scss html htm xml yml yaml toml ini cfg conf env lock log txt csv tsv ' +
    'pdf doc docx xls xlsx ppt pptx png jpg jpeg gif svg webp heic mp3 mp4 wav exe dmg pkg deb iso bak tmp sql swift java php rb cpp').split(' '),
);
const LOCAL = /^(localhost|\d{1,3}(\.\d{1,3}){3})$/i;
const LABEL = /^[\p{L}\p{N}_]([\p{L}\p{N}_-]*[\p{L}\p{N}_])?$/u;

function isDomain(host) {
  const labels = host.split('.');
  if (labels.length < 2 || !labels.every((label) => LABEL.test(label))) return false;
  const ending = labels.at(-1).toLowerCase();
  return /^(\p{L}{2,}|xn--[a-z0-9-]+)$/u.test(ending) && !FILE_ENDINGS.has(ending);
}

// Top-level domains that are file endings too: readme.md, run.sh.
export const maybeFile = (text) => /^[^\s/:]+\.(md|sh|rs|py|pl|cc|ps|zip|mov)$/i.test(text);

// The address `text` stands for, or null when it is not one. Without a scheme
// it is https, except where a certificate is unlikely: this machine, a bare IP
// address, or a port of its own.
export function typedAddress(text) {
  if (/^https?:\/\//i.test(text)) return URL.canParse(text) ? text : null;
  const match = /^([^\s/?#:@]+)(:\d{1,5})?([/?#]\S*)?$/.exec(text);
  if (!match) return null;
  const [, host, port] = match;
  const local = LOCAL.test(host);
  if (!local && !isDomain(host)) return null;
  const url = `${local || (port && port !== ':443') ? 'http' : 'https'}://${text}`;
  return URL.canParse(url) ? url : null;
}
