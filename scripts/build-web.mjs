/**
 * Builds the installable web app into dist/ and adds the offline service worker.
 *
 *   npm run build:web
 *
 * 1. `expo export --platform web` (uses public/index.html as the page and copies public/).
 * 2. Writes dist/sw.js: on the first visit it stores every file the app needs, so afterwards the app
 *    opens with no internet. Each build gets a new version, so phones pick up updates the next time
 *    they open the app online.
 */
import { execSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const DIST = join(ROOT, 'dist');

execSync('npx expo export --platform web --output-dir dist --clear', { cwd: ROOT, stdio: 'inherit' });

/** The fonts the app loads (app/_layout.tsx, useFonts). The font packages ship every weight; keep only these. */
function usedFonts() {
  const layout = readFileSync(join(ROOT, 'app', '_layout.tsx'), 'utf8');
  const m = layout.match(/useFonts\(\{([^}]*)\}/);
  return m ? m[1].split(',').map((s) => s.trim()).filter(Boolean) : null;
}

function walk(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(join(dir, e.name)) : [join(dir, e.name)]));
}

const fonts = usedFonts();
const files = walk(DIST)
  .map((f) => '/' + relative(DIST, f).split(sep).join('/'))
  .filter((f) => f !== '/sw.js' && f !== '/metadata.json')
  .filter((f) => !f.endsWith('.ttf') || !fonts || fonts.some((name) => f.split('/').pop().startsWith(name + '.')))
  .sort();

if (fonts && files.filter((f) => f.endsWith('.ttf')).length !== fonts.length) {
  throw new Error(`Expected ${fonts.length} font files (${fonts.join(', ')}) in dist/, found a different number.`);
}

const hash = createHash('sha256');
for (const f of files) hash.update(f).update(readFileSync(join(DIST, f)));
const version = hash.digest('hex').slice(0, 12);

// The page is kept as "/", not "/index.html": hosts such as Cloudflare redirect /index.html to /,
// and browsers refuse to show a stored page that came through a redirect.
const precache = files.map((f) => (f === '/index.html' ? '/' : f));

const sw = `// Written by scripts/build-web.mjs — do not edit.
const CACHE = 'blood-moon-${version}';
const FILES = ${JSON.stringify(precache, null, 2)};

/** Fetch a file and store it. A redirected answer is stored as a plain copy, which browsers accept. */
async function keep(cache, url) {
  const res = await fetch(url, { cache: 'reload' });
  if (!res.ok) throw new Error('Could not keep ' + url + ' (' + res.status + ')');
  const clean = res.redirected ? new Response(await res.blob(), { status: res.status, statusText: res.statusText, headers: res.headers }) : res;
  await cache.put(url, clean);
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((c) => Promise.all(FILES.map((url) => keep(c, url))))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('blood-moon-') && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  // Every page of the app is the same index.html, kept as "/" (the app picks the screen).
  if (req.mode === 'navigate') {
    event.respondWith(caches.match('/').then((r) => r || fetch(req)));
    return;
  }
  event.respondWith(
    caches.match(req).then(
      (hit) =>
        hit ||
        fetch(req).then((res) => {
          if (res.ok && res.type === 'basic') {
            const copy = res.clone();
            caches.open(CACHE).then((c) => c.put(req, copy));
          }
          return res;
        }),
    ),
  );
});
`;
writeFileSync(join(DIST, 'sw.js'), sw);

const kb = files.reduce((n, f) => n + readFileSync(join(DIST, f)).length, 0) / 1024;
console.log(`\nService worker: dist/sw.js, version ${version}, ${files.length} files kept for offline (${Math.round(kb)} KB).`);
