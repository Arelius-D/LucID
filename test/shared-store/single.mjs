// Single-instance (no VAULT_S3_*) scenario. Run once against the unmodified server
// and once against the changed one; the normalised outputs must be identical.
// usage: node single.mjs <base-url> <data-dir>
import fs from 'node:fs';
import path from 'node:path';
import { setupVault, getStore, patch, encNote, openEvents, sleep, bare } from './client.mjs';

const [base, dataDir] = process.argv.slice(2);
const out = [];
const norm = v => JSON.stringify(v)
  .replace(/[0-9a-f]{64}/g, '<H>')
  .replace(/\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z/g, '<T>')
  .replace(/\d{8}T\d{9}Z/g, '<S>')
  .replace(/ENC:[A-Za-z0-9+/=]+/g, '<ENC>')
  .replace(/"(n|f)-[0-9a-f]{16}"/g, '"<$1-id>"')
  .replace(/"uptime":[0-9.]+/g, '"uptime":<u>');
const rec = (label, v) => out.push(label + ' ' + norm(v));
const shape = b => (b && typeof b === 'object' ? Object.keys(b).sort() : b);

rec('version', (await (await fetch(base + '/api/version')).json()));
const h = await fetch(base + '/health');
rec('health', { status: h.status, body: await h.json() });
const s0 = await getStore(base);
rec('seed', { status: s0.status, etag: !!s0.etag, keys: shape(s0.body), rev: s0.body.rev, notes: s0.body.notes.length, folders: s0.body.folders.length, tags: s0.body.tags });

const setup = await setupVault(base, '12345');
rec('setup', { status: setup.status, etag: !!setup.etag, body: setup.body && { ...setup.body, timestamp: '<T>' } });
const { key, token } = setup;
let etag = setup.etag;
const firstEtag = etag;

const s1 = await getStore(base);
rec('after-setup', { status: s1.status, sameEtag: s1.etag === etag, rev: s1.body.rev, keys: shape(s1.body), writeAuth: 'writeAuth' in s1.body });

const folderId = s1.body.folders[0].id;
const n1 = await encNote(key, { id: 'n-aaaaaaaaaaaaaaaa', folderId, title: 'one', content: 'first' });
const p1 = await patch(base, token, etag, { notes: { put: [n1] } });
rec('patch1', { status: p1.status, body: p1.body && { ...p1.body, timestamp: '<T>' }, etag: !!p1.etag });
etag = p1.etag;

const stale = await patch(base, token, firstEtag, { notes: { put: [n1] } });
rec('stale', { status: stale.status, body: stale.body, etagIsCurrent: stale.etag === etag });
const noIfMatch = await patch(base, token, null, { notes: { put: [n1] } });
rec('no-if-match', { status: noIfMatch.status, body: noIfMatch.body });
const star = await patch(base, token, '*', { notes: { put: [n1] } });
rec('patch-star', { status: star.status, body: star.body });
const wrong = await patch(base, 'A'.repeat(43) + '=', etag, { notes: { put: [n1] } });
rec('wrong-token', { status: wrong.status, body: wrong.body });
const bad = await patch(base, token, etag, { bogus: 1 });
rec('bad-body', { status: bad.status, body: bad.body });
const same = await patch(base, token, etag, {});
rec('no-op', { status: same.status, body: same.body && { ...same.body, timestamp: '<T>' }, sameEtag: same.etag === etag });

// Live stream: catch-up from the state after setup, then a change made while open.
const ev = openEvents(base, bare(firstEtag));
const catchUp = await ev.waitFor(e => e.event === 'change', 5000);
rec('sse-catchup', { keys: shape(catchUp.json), fromOk: catchUp.json.from === bare(firstEtag), toOk: catchUp.json.to === bare(etag), notes: catchUp.json.notes && shape(catchUp.json.notes) });
const n2 = await encNote(key, { id: 'n-bbbbbbbbbbbbbbbb', folderId, title: 'two', content: 'second' });
const p2 = await patch(base, token, etag, { notes: { put: [n2] } });
const live = await ev.waitFor(e => e.event === 'change' && e.json.to === bare(p2.etag), 5000);
rec('sse-live', { keys: shape(live.json), fromOk: live.json.from === bare(etag), rev: live.json.rev, id: live.id === bare(p2.etag) });
etag = p2.etag;
const backupEv = ev.events.find(e => e.event === 'backup');
rec('sse-backup', backupEv && backupEv.json);
ev.close();

const auth = { Authorization: 'Bearer ' + token };
const st = await fetch(base + '/api/backup/states', { headers: auth });
const stb = await st.json();
rec('states', { status: st.status, keys: shape(stb), local: stb.local.map(s => ({ ...s, writtenAt: '<T>' })), offsite: stb.offsite });
const stNo = await fetch(base + '/api/backup/states');
rec('states-unauth', { status: stNo.status, body: await stNo.json() });

const r = await fetch(base + '/api/backup/restore', { method: 'POST', headers: { ...auth, 'Content-Type': 'application/json' }, body: JSON.stringify({ from: 'local', rev: 2 }) });
rec('restore', { status: r.status, body: await r.json() });
const s2 = await getStore(base);
rec('after-restore', { rev: s2.body.rev, notes: s2.body.notes.length, etagIsSetup: s2.etag === firstEtag });
const r1 = await fetch(base + '/api/backup/restore', { method: 'POST', headers: { ...auth, 'Content-Type': 'application/json' }, body: JSON.stringify({ from: 'local', rev: 1 }) });
rec('restore-unclaimed', { status: r1.status, body: await r1.json() });

const ex = await fetch(base + '/api/backup/export', { headers: auth });
const exb = await ex.json();
rec('export', { status: ex.status, cd: (ex.headers.get('content-disposition') || '').replace(/\d{4}-\d{2}-\d{2}/, '<D>'), keys: shape(exb) });
const im = await fetch(base + '/api/backup/import', { method: 'POST', headers: { ...auth, 'Content-Type': 'application/json' }, body: JSON.stringify(exb) });
rec('import', { status: im.status, body: await im.json() });

const lg = await (await fetch(base + '/api/log')).json();
rec('log', lg.lines.map(l => l.replace(/^\S+ /, '').replace(/ \d+ms/, ' <ms>').replace(/bytes=\d+/, 'bytes=<b>').replace(/newest=\S+/, 'newest=<n>')));

const files = [];
const walk = d => { for (const f of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, f.name); if (f.isDirectory()) walk(p); else files.push(path.relative(dataDir, p)); } };
walk(dataDir);
rec('files', files.map(f => f.replace(/[0-9a-f]{64}/, '<H>').replace(/^backups\/objects\/[0-9a-f]{2}\//, 'backups/objects/<ab>/')).sort().reduce((m, f) => { m[f] = (m[f] || 0) + 1; return m; }, {}));
const store = JSON.parse(fs.readFileSync(path.join(dataDir, 'store.json'), 'utf8'));
rec('store.json', { keys: shape(store), notes: store.notes.length });
const manifests = fs.readdirSync(path.join(dataDir, 'backups', 'manifests')).sort();
for (const m of manifests) {
  const j = JSON.parse(fs.readFileSync(path.join(dataDir, 'backups', 'manifests', m), 'utf8'));
  rec('manifest', { name: m.replace(/\d{8}T\d{9}Z/, '<S>'), keys: Object.keys(j), rev: j.rev, parent: j.parent, source: j.source, restoredFrom: j.restoredFrom, from: j.from, unclaimed: j.unclaimed });
}
console.log(out.join('\n'));
