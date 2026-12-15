// Shared-store tests against two LucID servers (A, B) on one bucket.
// A and B are T_A and T_B (default 127.0.0.1:4201 and :4202), the prefix T_PREFIX.
// Files it keeps between phases go to /work (the client container mounts WORK there).
// usage: node multi.mjs <phase> [args]
//   setup                       first setup of the vault through A, as the browser does it
//   a                           a write through A is readable through B at once (and back)
//   b [rounds]                  concurrent PATCHes through A and B on one base ETag
//   c [times]                   SSE on B receives a change written through A
//   f                           restore through B is received by an SSE client on A
//   offsite-restore <base>      restore, through <base>, of a state only the off-site copy has
//   monitor <seconds>           polls /health on A and B every 500 ms, prints transitions
//   hold <seconds>              one live stream on A and one on B, prints what arrives
//   keys                        saves a write token and the current ETag to /work/keys.json
//   write-cached                a GET and a PATCH on A and on B with the saved token (outages)
//   write <base>                one PATCH through <base>
//   burst <base> <n> <tag> [ms] n PATCHes through <base>, one after another, merging on 412;
//                               the acknowledged ids go to /work/burst-acked-<tag>.json
//   verify [tag...]             head.json, its manifest and records, checked in the bucket
//                               directly; with tags, every acknowledged burst write present
import crypto from 'node:crypto';
import { getStore, unlock, patch, encNote, openEvents, sleep, bare, decryptText } from './client.mjs';
import { s3, list } from './s3lib.mjs';

const A = process.env.T_A || 'http://127.0.0.1:4201';
const B = process.env.T_B || 'http://127.0.0.1:4202';
const PASS = '12345';
const PREFIX = process.env.T_PREFIX || 'lucid-vault';
const [phase, ...args] = process.argv.slice(2);
const newId = () => 'n-' + crypto.randomBytes(8).toString('hex');
const log = (...a) => console.log(new Date().toISOString(), ...a);
const sha256 = b => crypto.createHash('sha256').update(b).digest('hex');

async function folderOf(base) {
  const s = await getStore(base);
  return s.body.folders[0].id;
}

// One change applied the way a browser re-applies its own change after a 412:
// read the new state through its own server, send the same change list again.
async function patchUntilAccepted(base, token, etag, change, maxTries = 8) {
  let tries = 0;
  for (;;) {
    tries++;
    const r = await patch(base, token, etag, change);
    if (r.status === 200) return { ...r, tries };
    if (r.status !== 412 || tries >= maxTries) return { ...r, tries };
    etag = (await getStore(base)).etag;
  }
}

if (phase === 'setup') {
  const { setupVault } = await import('./client.mjs');
  const seedA = await getStore(A);
  const seedB = await getStore(B);
  log('seed via A', seedA.status, seedA.etag, 'rev', seedA.body.rev, '| via B', seedB.status, seedB.etag, 'rev', seedB.body.rev, '| same', seedA.etag === seedB.etag);
  const r = await setupVault(A, PASS);
  log('setup POST via A', r.status, JSON.stringify(r.body), r.etag);
  const viaB = await getStore(B);
  log('GET via B after setup', viaB.status, viaB.etag, 'rev', viaB.body.rev, 'same ETag', viaB.etag === r.etag, 'writeAuth in body', 'writeAuth' in viaB.body);
}

if (phase === 'a') {
  const { key, token, etag } = await unlock(A, PASS);
  const folderId = await folderOf(A);
  const n = await encNote(key, { id: newId(), folderId, title: 'test a', content: 'written through A' });
  const t0 = Date.now();
  const w = await patch(A, token, etag, { notes: { put: [n] } });
  const r = await getStore(B);
  log(`(a) PATCH via A ${w.status} rev ${w.body.rev} ETag ${w.etag}; GET via B ${r.status} ETag ${r.etag} after ${Date.now() - t0} ms; same ETag: ${w.etag === r.etag}; note present via B: ${r.body.notes.some(x => x.id === n.id)}`);
  const n2 = await encNote(key, { id: newId(), folderId, title: 'test a2', content: 'written through B' });
  const w2 = await patch(B, token, r.etag, { notes: { put: [n2] } });
  const r2 = await getStore(A);
  log(`(a) PATCH via B ${w2.status} rev ${w2.body.rev}; GET via A ETag same: ${w2.etag === r2.etag}; note present via A: ${r2.body.notes.some(x => x.id === n2.id)}`);
  if (w.status !== 200 || w.etag !== r.etag || w2.status !== 200 || w2.etag !== r2.etag) process.exitCode = 1;
}

if (phase === 'b') {
  const rounds = Number(args[0] || 50);
  const { key, token } = await unlock(A, PASS);
  const folderId = await folderOf(A);
  const expected = new Map(); // id -> content
  let exactlyOne = 0, other = 0, winsA = 0, winsB = 0, retriesMax = 0;
  const loserTries = [];
  const t0 = Date.now();
  for (let i = 0; i < rounds; i++) {
    const base = await getStore(i % 2 ? B : A);
    const nA = await encNote(key, { id: newId(), folderId, title: `A ${i}`, content: `round ${i} written through A` });
    const nB = await encNote(key, { id: newId(), folderId, title: `B ${i}`, content: `round ${i} written through B` });
    expected.set(nA.id, `round ${i} written through A`);
    expected.set(nB.id, `round ${i} written through B`);
    const cA = { notes: { put: [nA] } };
    const cB = { notes: { put: [nB] } };
    const [ra, rb] = await Promise.all([patch(A, token, base.etag, cA), patch(B, token, base.etag, cB)]);
    const codes = [ra.status, rb.status];
    if (codes.filter(c => c === 200).length === 1 && codes.filter(c => c === 412).length === 1) exactlyOne++;
    else { other++; log(`round ${i}: statuses A ${ra.status} ${JSON.stringify(ra.body)} B ${rb.status} ${JSON.stringify(rb.body)}`); }
    const [loserBase, loserChange, loserRes] = ra.status === 200 ? [B, cB, rb] : [A, cA, ra];
    if (ra.status === 200) winsA++; else if (rb.status === 200) winsB++;
    if (loserRes.status === 412) {
      // The 412 carries the ETag of the state that won.
      const winner = ra.status === 200 ? ra : rb;
      if (loserRes.etag !== winner.etag) log(`round ${i}: 412 ETag ${loserRes.etag} is not the winner's ${winner.etag}`);
      const fresh = await getStore(loserBase);
      const retry = await patchUntilAccepted(loserBase, token, fresh.etag, loserChange);
      loserTries.push(retry.tries);
      retriesMax = Math.max(retriesMax, retry.tries);
      if (retry.status !== 200) { other++; log(`round ${i}: loser retry ended ${retry.status}`); }
    }
  }
  const ms = Date.now() - t0;
  const fa = await getStore(A);
  const fb = await getStore(B);
  let present = 0, decryptedOk = 0;
  const byId = new Map(fa.body.notes.map(n => [n.id, n]));
  for (const [id, content] of expected) {
    const n = byId.get(id);
    if (!n) continue;
    present++;
    if (await decryptText(n.content, key) === content) decryptedOk++;
  }
  log(`(b) ${rounds} rounds in ${ms} ms: exactly one 200 + one 412 in ${exactlyOne}, other outcomes ${other}; winners A ${winsA} / B ${winsB}; loser retries needed: max ${retriesMax} attempt(s) (${loserTries.filter(t => t === 1).length} accepted on the first retry)`);
  log(`(b) final: A ETag ${fa.etag} rev ${fa.body.rev}, B same ETag ${fa.etag === fb.etag}; notes written ${expected.size}, present ${present}, decrypt to the written text ${decryptedOk}; lost updates ${expected.size - present}`);
  if (other || present !== expected.size || decryptedOk !== expected.size || fa.etag !== fb.etag) process.exitCode = 1;
}

if (phase === 'c') {
  const times = Number(args[0] || 10);
  const { key, token } = await unlock(A, PASS);
  const folderId = await folderOf(A);
  const delays = [];
  let wrong = 0;
  for (let i = 0; i < times; i++) {
    const before = await getStore(B);
    const ev = openEvents(B, bare(before.etag));
    await sleep(300 + Math.random() * 1700); // connect, and spread the writes across the 2 s poll
    const n = await encNote(key, { id: newId(), folderId, title: `c ${i}`, content: `SSE test ${i}` });
    const w = await patch(A, token, before.etag, { notes: { put: [n] } });
    const t0 = Date.now();
    if (w.status !== 200) { log(`(c) write ${i} ${w.status}`); wrong++; ev.close(); continue; }
    try {
      const e = await ev.waitFor(x => x.event === 'change' && x.json && x.json.to === bare(w.etag), 5000);
      const d = e.at - t0;
      delays.push(d);
      const ok = e.json.from === bare(before.etag) && e.id === bare(w.etag) && !e.json.full &&
        e.json.notes && e.json.notes.put && e.json.notes.put.some(r => r.id === n.id);
      if (!ok) { wrong++; log(`(c) event ${i} has wrong content: ${e.data.slice(0, 300)}`); }
      log(`(c) ${i}: change via A rev ${w.body.rev} reached B's stream after ${d} ms; from=${e.json.from === bare(before.etag) ? 'old ETag' : e.json.from} to=new ETag, carries the note: ${!!ok}`);
    } catch (err) {
      wrong++;
      log(`(c) ${i}: no event within 5 s; events seen: ${ev.events.map(x => x.event + ':' + (x.json && x.json.to)).join(', ')}`);
    }
    ev.close();
  }
  delays.sort((x, y) => x - y);
  log(`(c) ${times} changes through A seen on B's stream: ${delays.length}; delay min ${delays[0]} ms, median ${delays[Math.floor(delays.length / 2)]} ms, max ${delays[delays.length - 1]} ms; wrong or missing ${wrong}`);
  if (wrong || delays.some(d => d > 3000)) process.exitCode = 1;
}

if (phase === 'f') {
  const { token } = await unlock(B, PASS);
  const auth = { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' };
  const before = await getStore(A);
  const ev = openEvents(A, bare(before.etag));
  await sleep(1000);
  const states = await (await fetch(B + '/api/backup/states', { headers: auth })).json();
  log(`(f) states listed through B: ${states.local.length}, live: rev ${(states.local.find(s => s.live) || {}).rev}, newest ${states.local[0].rev}, oldest ${states.local[states.local.length - 1].rev}`);
  const target = states.local.find(s => !s.live && !s.unclaimed && s.notes < before.body.notes.length);
  const r = await fetch(B + '/api/backup/restore', { method: 'POST', headers: auth, body: JSON.stringify({ from: 'local', rev: target.rev }) });
  const rb = await r.json();
  const t0 = Date.now();
  const after = await getStore(B);
  log(`(f) restore of rev ${target.rev} (${target.notes} notes) through B: ${r.status} ${JSON.stringify(rb)}; vault now rev ${after.body.rev} with ${after.body.notes.length} notes`);
  try {
    const e = await ev.waitFor(x => x.event === 'change' && x.json && x.json.to === bare(after.etag), 5000);
    log(`(f) A's stream got it after ${e.at - t0} ms: from=${e.json.from === bare(before.etag) ? 'the pre-restore ETag' : e.json.from}, to=the restored ETag, rev ${e.json.rev}, notes removed in the change list: ${e.json.notes && e.json.notes.remove ? e.json.notes.remove.length : 0}, full=${!!e.json.full}`);
    if (e.json.from !== bare(before.etag) || r.status !== 200) process.exitCode = 1;
  } catch (err) {
    log('(f) no event on A within 5 s', ev.events.map(x => x.event).join(','));
    process.exitCode = 1;
  }
  ev.close();
}

if (phase === 'monitor') {
  const seconds = Number(args[0] || 60);
  const last = {};
  const end = Date.now() + seconds * 1000;
  while (Date.now() < end) {
    for (const [name, base] of [['A', A], ['B', B]]) {
      let status;
      try {
        const r = await fetch(base + '/health', { signal: AbortSignal.timeout(8000) });
        status = r.status;
        const body = await r.json();
        if (status !== last[name]) log(`health ${name} ${status} ${JSON.stringify(body)}`);
      } catch (err) {
        status = 'down';
        if (status !== last[name]) log(`health ${name} unreachable (${err.cause ? err.cause.code : err.message})`);
      }
      last[name] = status;
    }
    await sleep(500);
  }
}

if (phase === 'offsite-restore') {
  // Through server C (off-site backup configured): restore a revision that only the
  // off-site copy still holds.
  const C = args[0];
  const { token } = await unlock(C, PASS);
  const auth = { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' };
  const st = await (await fetch(C + '/api/backup/states', { headers: auth })).json();
  const local = new Set(st.local.map(s => s.rev));
  const onlyThere = (st.offsite || []).filter(s => !local.has(s.rev));
  log(`states through C: shared history ${st.local.length} (rev ${st.local[st.local.length - 1].rev}..${st.local[0].rev}), off-site ${st.offsite ? st.offsite.length : st.offsiteError}; only off-site: ${onlyThere.map(s => s.rev).join(',')}`);
  const target = onlyThere[onlyThere.length - 1];
  const before = await getStore(A);
  const ev = openEvents(A, bare(before.etag));
  await sleep(800);
  const r = await fetch(C + '/api/backup/restore', { method: 'POST', headers: auth, body: JSON.stringify({ from: 'offsite', rev: target.rev }) });
  log(`restore of off-site rev ${target.rev} (${target.notes} notes) through C: ${r.status} ${JSON.stringify(await r.json())}`);
  const after = await getStore(B);
  log(`vault via B now rev ${after.body.rev} with ${after.body.notes.length} notes`);
  const e = await ev.waitFor(x => x.event === 'change' && x.json && x.json.to === bare(after.etag), 5000).catch(() => null);
  log(`A's stream: ${e ? `got it, from the pre-restore state: ${e.json.from === bare(before.etag)}` : 'nothing within 5 s'}`);
  ev.close();
  if (r.status !== 200 || after.body.notes.length !== target.notes || !e) process.exitCode = 1;
}

if (phase === 'hold') {
  // One live stream on each server for <seconds>, printing what arrives.
  const seconds = Number(args[0] || 60);
  const streams = [];
  for (const [name, base] of [['A', A], ['B', B]]) {
    const s = await getStore(base);
    const ev = openEvents(base, bare(s.etag));
    streams.push([name, ev]);
  }
  await sleep(seconds * 1000);
  for (const [name, ev] of streams) {
    ev.close();
    log(`stream ${name}: ${ev.events.filter(e => e.event === 'change').map(e => `change rev ${e.json && e.json.rev}${e.json && e.json.full ? ' (full)' : ''} at ${new Date(e.at).toISOString()}`).join('; ') || 'no change events'}; ${ev.events.filter(e => e.event === 'error').map(e => e.data).join(' ')}`);
  }
}

if (phase === 'write') {
  const base = args[0];
  const s = await getStore(base);
  log(`GET via ${base}: ${s.status} ${s.body && s.body.error ? JSON.stringify(s.body) : 'ETag ' + s.etag}`);
  if (s.status === 200) {
    const { key, token } = await unlock(base, PASS);
    const n = await encNote(key, { id: newId(), folderId: s.body.folders[0].id, title: 'write', content: 'single write' });
    const w = await patch(base, token, s.etag, { notes: { put: [n] } });
    log(`PATCH via ${base}: ${w.status} ${JSON.stringify(w.body)}`);
  }
}

if (phase === 'write-cached') {
  // A write attempt that needs no GET first: keys and the last ETag come from a file
  // written by an earlier `keys` phase.
  const fs = await import('node:fs');
  const k = JSON.parse(fs.readFileSync('/work/keys.json', 'utf8'));
  for (const base of [A, B]) {
    const s = await getStore(base).catch(err => ({ status: 'error ' + err.message }));
    log(`GET via ${base}: ${s.status} ${s.body ? JSON.stringify(s.body).slice(0, 200) : ''}`);
    const r = await fetch(base + '/api/store', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + k.token, 'If-Match': k.etag },
      body: JSON.stringify({ notes: { put: [{ id: newId(), folderId: k.folderId, title: k.title, content: k.title, tags: [], isEncrypted: true }] } })
    }).catch(err => ({ status: 'error ' + err.message, json: async () => null }));
    log(`PATCH via ${base}: ${r.status} ${JSON.stringify(await r.json().catch(() => null))}`);
  }
}

if (phase === 'keys') {
  const fs = await import('node:fs');
  const { key, token, etag, store } = await unlock(A, PASS);
  const { encryptText } = await import('./client.mjs');
  fs.writeFileSync('/work/keys.json', JSON.stringify({ token, etag, folderId: store.folders[0].id, title: await encryptText('outage', key) }));
  log('keys saved; ETag', etag);
}

if (phase === 'burst') {
  const base = args[0];
  const n = Number(args[1] || 100);
  const { key, token } = await unlock(base, PASS);
  const s = await getStore(base);
  const folderId = s.body.folders[0].id;
  let etag = s.etag;
  const acked = [];
  let failures = 0;
  for (let i = 0; i < n; i++) {
    const note = await encNote(key, { id: newId(), folderId, title: `burst ${i}`, content: `burst ${i}` });
    if (args[3]) await sleep(Number(args[3]));
    try {
      const r = await patchUntilAccepted(base, token, etag, { notes: { put: [note] } });
      if (r.status === 200) { acked.push(note.id); etag = r.etag; }
      else { failures++; log(`burst ${i}: ${r.status} ${JSON.stringify(r.body)}`); }
    } catch (err) {
      failures++;
      log(`burst ${i}: ${err.cause ? err.cause.code : err.message}`);
      if (failures > 3) break;
    }
  }
  const fs = await import('node:fs');
  fs.writeFileSync(`/work/burst-acked-${args[2] || 'x'}.json`, JSON.stringify(acked));
  log(`burst through ${base}: ${acked.length} writes acknowledged with 200, ${failures} failed`);
}

if (phase === 'verify') {
  // head.json and the manifests, read straight from the bucket.
  const g = await s3('GET', `${PREFIX}/head.json`);
  const headText = await g.text();
  const head = JSON.parse(headText);
  const m = await s3('GET', `${PREFIX}/manifests/${head.manifest}`);
  const manifest = JSON.parse(await m.text());
  let missing = 0, bad = 0;
  const hashes = [manifest.meta, ...Object.values(manifest.records).flat()];
  for (const h of new Set(hashes)) {
    const o = await s3('GET', `${PREFIX}/objects/${h.slice(0, 2)}/${h}.json`);
    if (o.status !== 200) { missing++; await o.arrayBuffer(); continue; }
    if (sha256(Buffer.from(await o.arrayBuffer())) !== h) bad++;
  }
  const names = (await list(`${PREFIX}/manifests/`)).map(x => x.key.split('/').pop()).sort();
  const byRev = new Map();
  for (const n of names) { const r = Number(n.slice(0, 10)); byRev.set(r, (byRev.get(r) || 0) + 1); }
  const dupRevs = [...byRev].filter(([, c]) => c > 1).map(([r]) => r);
  const above = names.filter(n => Number(n.slice(0, 10)) > head.rev);
  const objects = await list(`${PREFIX}/objects/`);
  log(`verify: head.json rev ${head.rev} by ${head.instance}, manifest ${head.manifest} present: ${m.status === 200}, its storeSha256 = head's: ${manifest.storeSha256 === head.storeSha256}, records ${hashes.length} (missing ${missing}, not matching their hash ${bad})`);
  log(`verify: ${names.length} manifests, revisions with more than one manifest: ${dupRevs.length ? dupRevs.join(',') : 'none'}, manifests above head.json's revision: ${above.length ? above.join(',') : 'none'}; ${objects.length} records in the bucket`);
  for (const [name, base] of [['A', A], ['B', B]]) {
    const s = await getStore(base).catch(() => null);
    if (s) log(`verify: GET via ${name}: ${s.status}, ETag = head.json storeSha256: ${bare(s.etag) === head.storeSha256}, rev ${s.body && s.body.rev}`);
    else log(`verify: ${name} unreachable`);
  }
  for (const tag of args) {
    const fs = await import('node:fs');
    const acked = JSON.parse(fs.readFileSync(`/work/burst-acked-${tag}.json`, 'utf8'));
    const s = await getStore(B);
    const ids = new Set(s.body.notes.map(n => n.id));
    log(`verify: burst ${tag}: acknowledged writes present in the vault served by B: ${acked.filter(id => ids.has(id)).length} of ${acked.length}`);
    if (acked.some(id => !ids.has(id))) process.exitCode = 1;
  }
  if (missing || bad || manifest.storeSha256 !== head.storeSha256) process.exitCode = 1;
}
