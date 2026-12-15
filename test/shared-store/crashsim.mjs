// Leaves in the bucket exactly what a server killed between its manifest PUT and
// its head.json PUT leaves: one new record and a manifest for revision head+1 that
// names it, built on the live state, with head.json untouched.
// usage: node crashsim.mjs
import crypto from 'node:crypto';
import { s3 } from './s3lib.mjs';

const PREFIX = process.env.T_PREFIX || 'lucid-vault';
const sha256 = t => crypto.createHash('sha256').update(t, 'utf8').digest('hex');
// server.js canonical(), the same rules.
function canonical(value) {
  if (Array.isArray(value)) return '[' + value.map(v => (v === undefined || typeof v === 'function') ? 'null' : canonical(v)).join(',') + ']';
  if (value && typeof value === 'object') {
    return '{' + Object.keys(value).sort().filter(k => value[k] !== undefined && typeof value[k] !== 'function')
      .map(k => JSON.stringify(k) + ':' + canonical(value[k])).join(',') + '}';
  }
  return JSON.stringify(value);
}
const get = async key => { const r = await s3('GET', key); if (r.status !== 200) throw new Error(key + ' ' + r.status); return r.text(); };
const putOnce = async (key, text) => {
  const body = Buffer.from(text);
  const r = await s3('PUT', key, { body, headers: { 'content-type': 'application/json', 'content-md5': crypto.createHash('md5').update(body).digest('base64'), 'if-none-match': '*' } });
  await r.arrayBuffer();
  return r.status;
};

const head = JSON.parse(await get(`${PREFIX}/head.json`));
const manifest = JSON.parse(await get(`${PREFIX}/manifests/${head.manifest}`));
const load = async h => JSON.parse(await get(`${PREFIX}/objects/${h.slice(0, 2)}/${h}.json`));
const vault = { ...(await load(manifest.meta)) };
for (const [k, hashes] of Object.entries(manifest.records)) vault[k] = await Promise.all(hashes.map(load));
if (sha256(canonical(vault)) !== head.storeSha256) throw new Error('live state does not reassemble');

const note = { id: 'n-' + crypto.randomBytes(8).toString('hex'), folderId: vault.folders[0].id, title: 'ENC:crashed', content: 'ENC:crashed', tags: [], isEncrypted: true, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() };
const noteText = canonical(note);
const noteHash = sha256(noteText);
const objStatus = await putOnce(`${PREFIX}/objects/${noteHash.slice(0, 2)}/${noteHash}.json`, noteText);
const next = { ...vault, notes: [note, ...vault.notes] };
const writtenAt = new Date();
const rev = head.rev + 1;
const orphan = {
  format: 'lucid-history/1', rev, parent: head.rev, parentManifest: head.manifest,
  writtenAt: writtenAt.toISOString(), source: 'save',
  storeSha256: sha256(canonical(next)), meta: manifest.meta,
  records: { ...manifest.records, notes: [noteHash, ...manifest.records.notes] }
};
const name = String(rev).padStart(10, '0') + '-' + writtenAt.toISOString().replace(/[-:.]/g, '') + '.json';
const manStatus = await putOnce(`${PREFIX}/manifests/${name}`, JSON.stringify(orphan, null, 2));
console.log(JSON.stringify({ headRev: head.rev, orphan: name, orphanRecord: noteHash, putRecord: objStatus, putManifest: manStatus }));
