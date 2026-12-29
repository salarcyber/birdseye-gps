/* Copies the web app into www/ and puts the libraries it normally loads from the internet inside it, so the app opens with no signal. */
import { cp, mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const app = join(dirname(fileURLToPath(import.meta.url)), '..'), repo = join(app, '..'), www = join(app, 'www'), lib = join(www, 'lib'), nm = p => join(app, 'node_modules', p);
await rm(www, { recursive: true, force: true }); await mkdir(lib, { recursive: true });
for (const f of await readdir(repo)) if (/\.(html|js|mp3|json|webp)$/.test(f) && f !== 'sw.js') await cp(join(repo, f), join(www, f));
for (const d of ['voices', 'models', 'cars']) await cp(join(repo, d), join(www, d), { recursive: true });
await cp(nm('@capacitor/core/dist/capacitor.js'), join(lib, 'capacitor.js'));
for (const f of ['maplibre-gl.js', 'maplibre-gl.css']) await cp(nm('maplibre-gl/dist/' + f), join(lib, f));
await cp(nm('hls.js/dist/hls.light.min.js'), join(lib, 'hls.js'));
let css = '';
for (const [f, sets] of [['overpass', ['latin']], ['vazirmatn', ['arabic', 'latin']]]) for (const s of sets) for (const w of [500, 700, 900]) {
  css += await readFile(nm(`@fontsource/${f}/${s}-${w}.css`), 'utf8');
}
css = css.replace(/,\s*url\([^)]*\.woff\)\s*format\(['"]woff['"]\)/g, '');
for (const m of new Set(css.match(/files\/[^)'"]+\.woff2/g))) { const f = m.split('/')[1]; await cp(nm(`@fontsource/${f.split('-')[0]}/${m}`), join(lib, m)); }
await writeFile(join(lib, 'fonts.css'), css);
/* every swap must match exactly once: if the web app changes a library, this stops instead of shipping a half-swapped app */
async function swap(file, list) {
  let s = await readFile(join(www, file), 'utf8');
  for (const [re, to] of list) { const n = (s.match(new RegExp(re.source, 'g')) || []).length; if (n !== 1) throw new Error(`${file}: expected 1 match of ${re}, found ${n}`); s = s.replace(re, () => to); }
  await writeFile(join(www, file), s);
}
await swap('index.html', [
  [/<link href="https:\/\/fonts\.googleapis\.com[^>]*>/, '<link href="lib/fonts.css" rel="stylesheet">'],
  [/<link href="https:\/\/cdn\.jsdelivr\.net\/npm\/maplibre-gl@[^>]*>/, '<link href="lib/maplibre-gl.css" rel="stylesheet">'],
  [/<script src="https:\/\/cdn\.jsdelivr\.net\/npm\/maplibre-gl@[^>]*><\/script>/, '<script src="lib/maplibre-gl.js"></script>'],
  [/<script src="native\.js/, '<script src="lib/capacitor.js"></script>\n<script src="native.js'],
]);
await swap('scanner.js', [[/HLS_LIB='[^']*',HLS_SUM='[^']*'/, "HLS_LIB='lib/hls.js',HLS_SUM=''"]]);
console.log('www ready');
