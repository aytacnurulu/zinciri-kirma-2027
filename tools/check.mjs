// Dev sanity checks: node --experimental-default-type=module tools/check.mjs
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const root = path.resolve(import.meta.dirname, '..');
const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]));
const jsFiles = walk(path.join(root, 'js'));

// 1) i18n parity + used keys
const az = (await import(pathToFileURL(path.join(root, 'js/i18n/az.js')))).default;
const en = (await import(pathToFileURL(path.join(root, 'js/i18n/en.js')))).default;
const azKeys = Object.keys(az); const enKeys = Object.keys(en);
console.log('az-only:', azKeys.filter((k) => !(k in en)), 'en-only:', enKeys.filter((k) => !(k in az)));
const used = new Set();
for (const f of jsFiles) {
  const src = fs.readFileSync(f, 'utf8');
  for (const m of src.matchAll(/\bt\('([\w.]+)'/g)) used.add(m[1]);
  for (const m of src.matchAll(/'((?:error|toast|confirm)\.[\w.]+)'/g)) used.add(m[1]);
  for (const m of src.matchAll(/labelKey|'(week\.stats\.\w+)'/g)) if (m[1]) used.add(m[1]);
}
console.log('missing in dict:', [...used].filter((k) => !(k in az)));
const dyn = /^(date\.|starter\.|lang\.)/;
console.log('unused (maybe dynamic):', azKeys.filter((k) => !used.has(k) && !dyn.test(k)));

// 2) geometry
const { computeLayout } = await import(pathToFileURL(path.join(root, 'js/utils/geometry.js')));
for (const n of [1, 2, 6, 12, 48, 52, 104]) {
  for (const o of ['horizontal', 'vertical']) {
    const l = computeLayout(n, o);
    const inside = l.rings.every((r) => r.x - l.radius * 1.6 > -5 && r.x + l.radius * 1.6 < l.box.w + 5 && r.y - l.radius * 1.6 > -5 && r.y + l.radius * 1.6 < l.box.h + 5);
    console.log(n, o, 'rings', l.rings.length, 'r', l.radius.toFixed(1), 'fits', inside);
  }
}
