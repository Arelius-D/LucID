// The replica scenarios, one per argument. See run.sh for the servers they expect.
//
//   A, B    two replicas (A=http://127.0.0.1:4251, B=http://127.0.0.1:4252) that reach
//           each other only through proxy.mjs (control at PROXY)
//   TOKEN   their PEER_TOKEN
import {
  Client, sleep, bare, waitConverged, etagOf, peerApi, listen
} from './lib.mjs';

const A = process.env.A || 'http://127.0.0.1:4251';
const B = process.env.B || 'http://127.0.0.1:4252';
const PROXY = process.env.PROXY || 'http://127.0.0.1:4269';
const TOKEN = process.env.TOKEN || '';
const PASS = '12345';

let failures = 0;
function check(ok, what, detail = '') {
  if (!ok) failures++;
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${what}${detail ? '  ' + detail : ''}`);
  return ok;
}
const proxy = mode => fetch(`${PROXY}/${mode}`).then(r => r.json());
const notify = base => peerApi(base, TOKEN, '/api/peer/notify', 'POST');
const status = base => peerApi(base, TOKEN, '/api/peer-status').then(r => r.json);

async function unlocked(base, name) {
  const c = new Client(base, name);
  await c.unlock(PASS);
  return c;
}
async function sameKeys(base, name, keyed) {
  const c = new Client(base, name);
  await c.load();
  c.adopt(keyed);
  return c;
}

// A vault set up through A only: B must get it, key metadata and write check
// included, by replication alone.
async function init() {
  await proxy('heal');
  const a = new Client(A, 'A');
  await a.setup(PASS);
  const conv = await waitConverged([A, B], 15000, 50);
  check(!!conv, 'B received the vault set up on A', conv ? `${conv.ms} ms after the first save returned, ETag ${bare(conv.etag).slice(0, 12)}` : 'not within 15 s');
  const noToken = await fetch(B + '/api/peer/state').then(r => r.status);
  const wrongToken = await peerApi(B, 'x'.repeat(40), '/api/peer/state').then(r => r.status);
  const rightToken = await peerApi(B, TOKEN, '/api/peer/state').then(r => r.status);
  const statusNoToken = await fetch(B + '/api/peer-status').then(r => r.status);
  check(noToken === 401 && wrongToken === 401 && rightToken === 200 && statusNoToken === 401, 'the replica API needs PEER_TOKEN',
    `none ${noToken}, wrong ${wrongToken}, right ${rightToken}, peer-status without ${statusNoToken}`);
  const b = await sameKeys(B, 'B', a);
  check(b.raw.authVerifier === a.raw.authVerifier && b.raw.kdf.salt === a.raw.kdf.salt, 'B holds the same kdf and passphrase check');
  const w = await b.addNote('Written on B', '# Written on B\n\nproves the write check arrived');
  check(w.status === 200, 'B accepts a save with the write token (writeAuth replicated)', `status ${w.status}`);
  const bad = await new Client(B).api('PATCH', '/api/store', { body: {}, headers: { authorization: 'Bearer ' + 'A'.repeat(43) + '=', 'if-match': b.etag } });
  check(bad.status === 401, 'B refuses a wrong write token', `status ${bad.status}`);
  const back = await waitConverged([A, B], 10000, 50);
  check(!!back, 'A received the note written on B', back ? `${back.ms} ms` : '');
}

// (a) A write on A is on B within 6 s with the same ETag, and a tab on B hears it.
async function scenarioA(rounds = 5) {
  await proxy('heal');
  const a = await unlocked(A, 'A');
  await waitConverged([A, B], 15000);
  const times = [];
  const events = [];
  for (let i = 0; i < rounds; i++) {
    const since = bare(await etagOf(B));
    let heard = null;
    const stream = listen(B, since, ev => {
      if (ev.event === 'change') events.push(ev);
      if (ev.event === 'change' && !heard) heard = { at: Date.now(), to: ev.data.to, put: ev.data.notes && ev.data.notes.put ? ev.data.notes.put.length : 0 };
    });
    await sleep(300); // the stream is open before the write
    const t0 = Date.now();
    const w = await a.addNote(`Replicated ${i}`, `# Replicated ${i}\n\nwritten on A`);
    let onB = null;
    while (Date.now() - t0 < 6000) {
      if ((await etagOf(B)) === w.etag) { onB = Date.now() - t0; break; }
      await sleep(25);
    }
    while (!heard && Date.now() - t0 < 6000) await sleep(25);
    stream.abort();
    times.push(onB);
    check(onB !== null, `round ${i + 1}: A's write is B's state, same ETag`, onB !== null ? `${onB} ms` : 'not within 6 s');
    check(!!heard && heard.to === bare(w.etag) && heard.put === 1, `round ${i + 1}: a tab on B got the change event`,
      heard ? `${heard.at - t0} ms after the save, to ${heard.to.slice(0, 12)}, ${heard.put} note put` : 'no event');
  }
  const ok = times.filter(t => t !== null);
  console.log(`      replication A->B: min ${Math.min(...ok)} ms, max ${Math.max(...ok)} ms over ${ok.length} writes`);
}

// (b) Both sides write while apart, including the same note; then heal.
async function scenarioB(rounds = 4) {
  await proxy('heal');
  const a = await unlocked(A, 'A');
  const b = await sameKeys(B, 'B', a);
  const healTimes = [];
  for (let round = 1; round <= rounds; round++) {
    const simultaneous = round > 1;
    await proxy('heal');
    await waitConverged([A, B], 15000);
    await a.load();
    // Shared starting point: a note both will edit, one A deletes, one A deletes
    // while B edits it.
    const shared = await a.addNote(`Shared ${round}`, `# Shared ${round}\n\nline one\nline two`);
    const gone = await a.addNote(`Deleted on A ${round}`, `# Deleted on A ${round}`);
    const contested = await a.addNote(`Deleted on A, edited on B ${round}`, `# Contested ${round}`);
    const c1 = await waitConverged([A, B], 10000);
    check(!!c1, `round ${round}: both hold the starting point`);
    await b.load();

    await proxy('partition');
    const bFirst = round % 2 === 0; // which side edits the shared note last (and so wins)
    const onlyA = await a.addNote(`Only on A ${round}`, `# Only on A ${round}`);
    const onlyB = await b.addNote(`Only on B ${round}`, `# Only on B ${round}`);
    if (bFirst) {
      await b.editNote(shared.id, `# Shared ${round}\n\nB's version of line one\nline two`);
      await sleep(20);
      await a.editNote(shared.id, `# Shared ${round}\n\nA's version of line one\nline two`);
    } else {
      await a.editNote(shared.id, `# Shared ${round}\n\nA's version of line one\nline two`);
      await sleep(20);
      await b.editNote(shared.id, `# Shared ${round}\n\nB's version of line one\nline two`);
    }
    await a.deleteNote(gone.id);
    await a.deleteNote(contested.id);
    await b.editNote(contested.id, `# Contested ${round}\n\nedited on B while A deleted it`);
    await a.addTag(`a-tag-${round}`);
    await b.addTag(`b-tag-${round}`);
    await a.addTag(`both-tag-${round}`);
    await b.addTag(`both-tag-${round}`);
    if (round === 1) await sleep(6000); // long enough for both to try pulling, and fail
    const apart = [await etagOf(A), await etagOf(B)];
    check(apart[0] !== apart[1], `round ${round}: A and B differ while apart`);

    const healed = Date.now();
    await proxy('heal');
    if (simultaneous) await Promise.all([notify(A), notify(B)]); // both merge at the same moment
    const conv = await waitConverged([A, B], 15000, 50);
    healTimes.push(conv ? Date.now() - healed : null);
    check(!!conv, `round ${round}: converged after healing (${simultaneous ? 'both told at once' : 'by the 5 s pull'})`,
      conv ? `${Date.now() - healed} ms, ETag ${bare(conv.etag).slice(0, 12)}` : 'not within 15 s');
    const [sa, sb] = await Promise.all([status(A), status(B)]);
    await sleep(11000); // two more pull rounds: nothing may move
    const later = [await etagOf(A), await etagOf(B)];
    const [sa2, sb2] = await Promise.all([status(A), status(B)]);
    check(later[0] === conv.etag && later[1] === conv.etag && sa2.head.commit === sa.head.commit && sb2.head.commit === sb.head.commit &&
      sa.head.commit === sb.head.commit,
    `round ${round}: stable 11 s later, one commit on both (no ping-pong)`, `commit ${sa.head.commit.slice(0, 12)}, A rev ${sa2.head.rev}, B rev ${sb2.head.rev}`);

    const reader = await sameKeys(A, 'reader', a);
    const view = await reader.plain();
    const byId = new Map(view.notes.map(n => [n.id, n]));
    check(byId.has(onlyA.id) && byId.has(onlyB.id), `round ${round}: the notes written on each side are both there`);
    check(!byId.has(gone.id), `round ${round}: the note deleted on A (untouched on B) is gone`);
    check(byId.has(contested.id) && /edited on B/.test(byId.get(contested.id).content), `round ${round}: deleted on A but edited on B: the edit is kept`);
    const s = byId.get(shared.id);
    const winner = bFirst ? 'A' : 'B';
    const loser = bFirst ? 'B' : 'A';
    check(s && s.content.includes(`${winner}'s version`) && s.conflict && s.conflict.content.includes(`${loser}'s version`),
      `round ${round}: the same note edited on both: ${winner}'s (later) wins, ${loser}'s is the conflict a browser shows`,
      s ? `content "${s.content.split('\n')[2]}", conflict "${s.conflict ? s.conflict.content.split('\n')[2] : '-'}"` : 'missing');
    const tagSet = new Set(view.tags);
    check([`a-tag-${round}`, `b-tag-${round}`, `both-tag-${round}`].every(t => tagSet.has(t)),
      `round ${round}: tag library holds both sides' tags, the one added on both once after decryption`,
      `${view.rawTagCount} ciphertexts, ${view.tags.length} tags`);
    await a.load();
    await b.load();
  }
  const ok = healTimes.filter(t => t !== null);
  console.log(`      heal to convergence: ${healTimes.map(t => (t === null ? 'none' : t + ' ms')).join(', ')}`);
  return ok;
}

// (d) A browser that saw A's newest state is sent to a lagging B.
async function scenarioD() {
  await proxy('heal');
  await waitConverged([A, B], 15000);
  const a = await unlocked(A, 'A');
  await proxy('partition');
  const w = await a.addNote('Only A has this yet', '# Only A has this yet');
  const seenOnA = w.etag;
  check(w.status === 200 && (await etagOf(B)) !== seenOnA, 'apart: A has a state B lacks');

  // The tab, now routed to B, saves with A's ETag.
  const tab = await sameKeys(B, 'tab', a);
  tab.raw = a.raw;
  tab.etag = seenOnA;
  let t0 = Date.now();
  const r1 = await tab.addNote('Typed after the switch', '# Typed after the switch', { retries: 0 });
  check(r1.status === 503 && r1.json && r1.json.error === 'NOT_CAUGHT_UP' && r1.retryAfter === '2',
    'B answers 503 NOT_CAUGHT_UP with Retry-After: 2, not 412 with its older vault', `status ${r1.status} in ${Date.now() - t0} ms (A refused the connection)`);

  let streamStatus = null;
  const s1 = listen(B, bare(seenOnA), ev => { if (ev.event === 'status') streamStatus = ev; });
  t0 = Date.now();
  while (!streamStatus && Date.now() - t0 < 6000) await sleep(20);
  s1.abort();
  check(streamStatus && streamStatus.status === 503, 'B refuses the change stream for that state too (no full:true)', `status ${streamStatus && streamStatus.status} in ${Date.now() - t0} ms`);

  await proxy('blackhole');
  t0 = Date.now();
  const r2 = await tab.addNote('Typed after the switch', '# Typed after the switch', { retries: 0 });
  const waited = Date.now() - t0;
  check(r2.status === 503 && waited >= 2900 && waited < 4500, 'with A silent (no answer at all), B waits at most ~3 s, then 503', `status ${r2.status} after ${waited} ms`);

  // B writes something of its own meanwhile, so healing needs a merge.
  const own = await sameKeys(B, 'B', a);
  const wb = await own.addNote('Written on B while apart', '# Written on B while apart');
  check(wb.status === 200, 'B keeps taking saves built on its own state while apart');

  await proxy('heal');
  t0 = Date.now();
  const r3 = await tab.addNote('Typed after the switch', '# Typed after the switch', { retries: 0 });
  check(r3.status === 200 || r3.status === 412, 'healed: the same save is answered after B pulled', `status ${r3.status} in ${Date.now() - t0} ms`);
  const now = new Client(B, 'B');
  await now.load();
  now.adopt(a);
  const ids = new Set(now.raw.notes.map(n => n.id));
  check(ids.has(w.id) && ids.has(wb.id), 'B\'s vault (what a 412 makes the tab read) holds the note from A and its own: newer than the tab, never older');
  if (r3.status === 412) {
    const r4 = await tab.patch(async raw => ({ notes: { put: [await tab.encNote({ id: 'n-' + 'd'.repeat(16), folderId: raw.folders[0].id, title: 'After merge', content: '# After merge', tags: [], createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() })], order: ['n-' + 'd'.repeat(16), ...raw.notes.map(n => n.id)] } }));
    check(r4.status === 200, 'the tab, having read B\'s newer vault, saves', `status ${r4.status}`);
  }
  const conv = await waitConverged([A, B], 15000);
  check(!!conv, 'A and B converge again', conv ? `${conv.ms} ms` : '');

  // Unknown everywhere (every peer answered): the old single-server answer, 412.
  const ghost = await sameKeys(B, 'ghost', a);
  ghost.etag = '"' + 'f'.repeat(64) + '"';
  const r5 = await ghost.addNote('ghost', '# ghost', { retries: 0 });
  check(r5.status === 412, 'a state no replica has ever held, with every peer reachable: 412 as on a single server', `status ${r5.status}`);
}

// A state hash that comes back: a note created and deleted again, and a restore of
// an older revision. Both must reach the other replica like any other change.
async function cycle() {
  await proxy('heal');
  await waitConverged([A, B], 15000);
  const a = await unlocked(A, 'A');
  const before = bare(a.etag);
  const x = await a.addNote('Here and gone', '# Here and gone');
  let conv = await waitConverged([A, B], 10000);
  check(!!conv && conv.etag === x.etag, 'cycle: B has the new note');
  const d = await a.deleteNote(x.id);
  check(bare(d.etag) === before, 'cycle: deleting it brings back the earlier state hash exactly', before.slice(0, 12));
  conv = await waitConverged([A, B], 10000);
  check(!!conv && bare(conv.etag) === before, 'cycle: B follows A back to that earlier state', conv ? `${conv.ms} ms` : 'B stayed behind');

  const auth = { authorization: 'Bearer ' + a.token };
  const states = await a.api('GET', '/api/backup/states?from=local', { headers: auth });
  const target = states.json.local.find((s, i) => i >= 3 && !s.unclaimed && !s.live);
  const r = await a.api('POST', '/api/backup/restore', { body: { from: 'local', rev: target.rev }, headers: auth });
  check(r.status === 200, `restore: revision ${target.rev} restored on A`, `recorded as ${r.json && r.json.recordedAs}`);
  const restored = await etagOf(A);
  conv = await waitConverged([A, B], 10000);
  check(!!conv && conv.etag === restored, 'restore: B takes the restored vault', conv ? `${conv.ms} ms` : 'B kept its own');
  const restoredIds = (await new Client(A).load()).json.notes.map(n => n.id);
  const b = await sameKeys(B, 'B', a);
  const after = await b.addNote('After the restore', '# After the restore');
  conv = await waitConverged([A, B], 10000);
  const finalIds = (await new Client(A).load()).json.notes.map(n => n.id);
  check(!!conv && JSON.stringify(finalIds) === JSON.stringify([after.id, ...restoredIds]),
    'restore: a save on B after it builds on the restored vault, and A takes it (the restore is not undone)',
    `${restoredIds.length} notes restored, ${finalIds.length} after`);
}

// A long time apart: more saves on each side than BACKUP_KEEP_RECENT keeps. The
// state both last shared must still be there (pinned), so a note edited on one side
// only is merged cleanly, not turned into a conflict.
async function long() {
  await proxy('heal');
  await waitConverged([A, B], 15000);
  const a = await unlocked(A, 'A');
  const shared = await a.addNote('Edited on A only', '# Edited on A only\n\nversion 0');
  await waitConverged([A, B], 10000);
  const b = await sameKeys(B, 'B', a);
  await proxy('partition');
  const onB = [];
  for (let i = 1; i <= 25; i++) {
    await a.editNote(shared.id, `# Edited on A only\n\nversion ${i}`);
    onB.push((await b.addNote(`Long apart ${i}`, `# Long apart ${i}`)).id);
  }
  const sa = await status(A);
  const pinA = sa.peers[0].sharedState;
  const heldA = await peerApi(A, TOKEN, `/api/peer/manifest-for/${pinA}`).then(r => r.status);
  check(!!pinA && heldA === 200, 'long: after 25 saves on each side, A still holds the state it last shared with B', `${pinA && pinA.slice(0, 12)}: ${heldA}`);
  await proxy('heal');
  await Promise.all([notify(A), notify(B)]);
  const conv = await waitConverged([A, B], 15000);
  check(!!conv, 'long: converged', conv ? `${conv.ms} ms` : '');
  const view = await (await sameKeys(A, 'reader', a)).plain();
  const n = view.notes.find(x => x.id === shared.id);
  check(n && /version 25/.test(n.content) && !n.conflict, 'long: the note edited on A only is A\'s last version, with no conflict (the merge had its base)');
  const ids = new Set(view.notes.map(x => x.id));
  check(onB.every(id => ids.has(id)), 'long: all 25 notes written on B are there');
}

// A third instance that starts while A is out of reach: it shows the starter notes,
// and a first save there must not create a second vault once A answers.
async function freshHeal() {
  const C = process.env.C;
  const c = new Client(C, 'C');
  await c.load();
  check(!c.raw.authVerifier, 'fresh: C, cut off from A, serves the starter notes');
  await proxy('heal');
  let r;
  try {
    r = await c.setup(PASS);
  } catch (err) {
    r = { status: Number((/answered (\d+)/.exec(err.message) || [])[1]) };
  }
  // C pulls before it writes and takes A's vault; the new vault's write token is
  // then not that vault's (401), or the state the page named is gone (412).
  check(r.status === 401 || r.status === 412, 'fresh: the first save on C, with A back, is refused: C took A\'s vault first', `status ${r.status}`);
  const conv = await waitConverged([A, C], 10000);
  check(!!conv, 'fresh: C holds A\'s vault', conv ? bare(conv.etag).slice(0, 12) : '');
}

async function freshSplit() {
  const D = process.env.D;
  const before = await etagOf(A);
  const d = new Client(D, 'D');
  const r = await d.setup(PASS);
  check(r.status === 200, 'split: D, cut off from A, lets a new vault be set up (it cannot know better)');
  await proxy('heal');
  await sleep(7000);
  const s = await status(D);
  check(/different vault/.test(s.peers[0].problem || ''), 'split: once A answers, D reports a different vault and mixes nothing', s.peers[0].problem);
  check((await etagOf(A)) === before && (await etagOf(D)) !== before, 'split: A and D each kept their own vault');
}

// Off-site backup with replicas: two replicas pointed at one bucket prefix. One of
// them claims it; the other must refuse to copy there, visibly.
async function offsiteBackup(base) {
  return fetch(base + '/api/backup').then(r => r.json()).then(j => j.offsite);
}
async function s3Shared() {
  const E = process.env.E;
  const F = process.env.F;
  const e = new Client(E, 'E');
  await e.setup(PASS);
  const conv = await waitConverged([E, F], 15000);
  check(!!conv, 's3: F received the vault set up on E');
  let states;
  const t0 = Date.now();
  do {
    await sleep(500);
    states = await Promise.all([offsiteBackup(E), offsiteBackup(F)]);
  } while (Date.now() - t0 < 15000 && !(states.some(s => s.lastOk) && states.some(s => s.lastError)));
  const ok = states.filter(s => s.lastOk && !s.lastError).length;
  const refused = states.filter(s => /another replica's backups/.test(s.reason || '')).map(s => s.reason);
  check(ok === 1 && refused.length === 1, 's3: one prefix, two replicas: one copies, the other refuses and says why', refused[0] || JSON.stringify(states));
}
async function s3Own() {
  const E = process.env.E;
  const F = process.env.F;
  await waitConverged([E, F], 15000);
  const e = new Client(E, 'E');
  await e.unlock(PASS);
  await e.addNote('Backed up twice', '# Backed up twice');
  await waitConverged([E, F], 10000);
  let states;
  const t0 = Date.now();
  do {
    await sleep(500);
    states = await Promise.all([offsiteBackup(E), offsiteBackup(F)]);
  } while (Date.now() - t0 < 15000 && !states.every(s => s.lastOk && !s.lastError && s.behind === 0));
  check(states.every(s => s.lastOk && !s.lastError && s.behind === 0), 's3: each replica with its own prefix copies its whole history',
    states.map(s => `${s.target.prefix}: behind ${s.behind}`).join(', '));
}

// (c) part 1: writes on A until A dies, then on B (a fresh tab there).
async function burst() {
  await proxy('heal');
  await waitConverged([A, B], 15000);
  const a = await unlocked(A, 'A');
  const acked = [];
  let afterKill = null;
  for (let i = 0; i < 400; i++) {
    try {
      const r = await a.addNote(`burst A ${i}`, `# burst A ${i}`);
      if (r.status === 200) acked.push(r.id);
    } catch (err) {
      afterKill = i;
      break;
    }
    await sleep(40);
  }
  // The tab that last saw A's newest ETag, sent to B.
  const tab = await sameKeys(B, 'tab', a);
  tab.raw = a.raw;
  tab.etag = a.etag;
  const first = await tab.addNote('first save on B', '# first save on B', { retries: 0 });
  const b = await sameKeys(B, 'B', a);
  for (let i = 0; i < 20; i++) {
    const r = await b.addNote(`burst B ${i}`, `# burst B ${i}`);
    if (r.status === 200) acked.push(r.id);
  }
  console.log(`burst: ${acked.length - 20} saves acknowledged by A before it died (save ${afterKill} failed), ` +
    `then the tab holding A's last ETag saved to B: ${first.status}${first.json && first.json.error ? ' ' + first.json.error : ''}; 20 saves on B`);
  console.log(JSON.stringify(acked));
}

// (c) part 2: A is back; it must catch up and lose nothing acknowledged.
async function verifyC() {
  const acked = JSON.parse(process.env.ACKED || '[]');
  const t0 = Date.now();
  while (Date.now() - t0 < 30000) {
    try {
      const r = await fetch(A + '/health');
      if (r.ok) break;
    } catch (err) { /* starting */ }
    await sleep(100);
  }
  const conv = await waitConverged([A, B], 30000);
  check(!!conv, 'A, restarted, converges with B', conv ? `${Date.now() - t0} ms after A was started again, its start included` : '');
  for (const base of [A, B]) {
    const c = new Client(base);
    await c.load();
    const ids = new Set(c.raw.notes.map(n => n.id));
    const missing = acked.filter(id => !ids.has(id));
    check(!missing.length, `${base === A ? 'A' : 'B'} holds every acknowledged note`, `${acked.length} acknowledged, ${missing.length} missing`);
  }
  const s = await status(A);
  console.log(`      A after restart: rev ${s.head.rev}, lineage ${s.lineage} commits, last merge ${s.lastMergeAt || 'none'}, peer ${JSON.stringify(s.peers.map(p => ({ inSync: p.inSync, reachable: p.reachable })))}`);
}

async function single() {
  const base = process.env.SINGLE;
  const c = new Client(base, 'single');
  await c.setup(PASS);
  check(!!c.etag, 'single: first save');
  const n = await c.addNote('Single', '# Single');
  check(n.status === 200, 'single: a change list saves', `status ${n.status}`);
  const e = await c.editNote(n.id, '# Single\n\nedited');
  check(e.status === 200, 'single: an edit saves', `status ${e.status}`);
  const stale = new Client(base);
  stale.adopt(c);
  await stale.load();
  stale.etag = '"' + 'f'.repeat(64) + '"';
  const r = await stale.addNote('stale', '# stale', { retries: 0 });
  check(r.status === 412, 'single: an unknown If-Match is 412, never 503', `status ${r.status}`);
  const peer = await fetch(base + '/api/peer/state').then(x => x.status);
  const peerStatus = await fetch(base + '/api/peer-status').then(x => x.status);
  check(peer === 404 && peerStatus === 404, 'single: no replica routes', `${peer} ${peerStatus}`);
  const backup = await fetch(base + '/api/backup').then(x => x.json());
  check(JSON.stringify(Object.keys(backup)) === '["offsite"]', 'single: GET /api/backup unchanged', JSON.stringify(Object.keys(backup)));
  let ev = null;
  const s = listen(base, 'e'.repeat(64), x => { if (x.event === 'change' && !ev) ev = x; });
  const t0 = Date.now();
  while (!ev && Date.now() - t0 < 3000) await sleep(20);
  s.abort();
  check(ev && ev.data.full === true, 'single: a stream naming an unknown state is told to read the whole vault', ev ? JSON.stringify({ full: ev.data.full }) : 'nothing');
  const statuses = [n.status, e.status, r.status, peer, peerStatus, ev && ev.data.full];
  console.log(JSON.stringify({ statuses }));
}

const which = process.argv[2];
const scenarios = {
  init, a: scenarioA, b: scenarioB, d: scenarioD, burst, 'verify-c': verifyC, cycle, long,
  'fresh-heal': freshHeal, 'fresh-split': freshSplit, 's3-shared': s3Shared, 's3-own': s3Own, single
};
if (!scenarios[which]) {
  console.error(`usage: node scenarios.mjs ${Object.keys(scenarios).join(' | ')}`);
  process.exit(2);
}
await scenarios[which]();
if (which !== 'burst') console.log(failures ? `${failures} FAILED` : 'all passed');
process.exit(failures ? 1 : 0);
