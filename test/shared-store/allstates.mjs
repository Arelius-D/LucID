// Every manifest under a prefix: are all the records it names present, and does
// the reassembled state hash to its storeSha256?  usage: node allstates.mjs <prefix>
import crypto from 'node:crypto';
import { s3, list } from './s3lib.mjs';

const prefix = process.argv[2];
function canonical(value) {
  if (Array.isArray(value)) return '[' + value.map(v => (v === undefined || typeof v === 'function') ? 'null' : canonical(v)).join(',') + ']';
  if (value && typeof value === 'object') {
    return '{' + Object.keys(value).sort().filter(k => value[k] !== undefined && typeof value[k] !== 'function')
      .map(k => JSON.stringify(k) + ':' + canonical(value[k])).join(',') + '}';
  }
  return JSON.stringify(value);
}
const objects = new Set((await list(`${prefix}/objects/`)).map(o => o.key.split('/').pop().replace('.json', '')));
const cache = new Map();
const load = async h => {
  if (!cache.has(h)) { const r = await s3('GET', `${prefix}/objects/${h.slice(0, 2)}/${h}.json`); cache.set(h, JSON.parse(await r.text())); }
  return cache.get(h);
};
let ok = 0, bad = 0;
for (const m of await list(`${prefix}/manifests/`)) {
  const man = JSON.parse(await (await s3('GET', m.key)).text());
  const hashes = [man.meta, ...Object.values(man.records).flat()];
  const missing = hashes.filter(h => !objects.has(h)).length;
  if (missing) { bad++; console.log(`${m.key}: ${missing} records missing`); continue; }
  const vault = { ...(await load(man.meta)) };
  for (const [k, hs] of Object.entries(man.records)) vault[k] = await Promise.all(hs.map(load));
  if (crypto.createHash('sha256').update(canonical(vault), 'utf8').digest('hex') === man.storeSha256) ok++;
  else { bad++; console.log(`${m.key}: does not reassemble`); }
}
console.log(`${prefix}: ${ok} states complete and verified, ${bad} not`);
