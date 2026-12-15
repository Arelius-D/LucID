// Verifies the conditional-write behaviour the shared store relies on, against the
// local Versity gateway: PUT-once races, If-Match races, 304 on If-None-Match GET,
// ETag on PUT equal to ETag on GET, LastModified in listings, DELETE of a missing key.
import { s3, list } from './s3lib.mjs';
import crypto from 'node:crypto';

const md5 = b => crypto.createHash('md5').update(b).digest('base64');
const put = (key, body, headers = {}) => s3('PUT', key, { body, headers: { 'content-type': 'application/json', 'content-md5': md5(body), ...headers } });
const results = {};

// 1. 50 races of two PUT-once (If-None-Match: *) on a fresh key.
{
  let ok = 0, bad = 0;
  for (let i = 0; i < 50; i++) {
    const key = `probe/once-${Date.now()}-${i}`;
    const [a, b] = await Promise.all([put(key, Buffer.from('A' + i), { 'if-none-match': '*' }), put(key, Buffer.from('B' + i), { 'if-none-match': '*' })]);
    await a.arrayBuffer(); await b.arrayBuffer();
    const codes = [a.status, b.status].sort().join(',');
    if (codes === '200,412') ok++; else { bad++; console.log('once race', i, codes); }
  }
  results.putOnceRaces = { ok, bad };
}

// 2. 50 races of two PUTs with the same If-Match on one key.
{
  const key = 'probe/head.json';
  let r = await put(key, Buffer.from('{"rev":0}'));
  let etag = r.headers.get('etag');
  await r.arrayBuffer();
  let ok = 0, bad = 0;
  const statuses = {};
  for (let i = 1; i <= 50; i++) {
    const [a, b] = await Promise.all([
      put(key, Buffer.from(`{"rev":${i},"by":"A"}`), { 'if-match': etag }),
      put(key, Buffer.from(`{"rev":${i},"by":"B"}`), { 'if-match': etag })
    ]);
    await a.arrayBuffer(); await b.arrayBuffer();
    statuses[a.status] = (statuses[a.status] || 0) + 1;
    statuses[b.status] = (statuses[b.status] || 0) + 1;
    const winners = [a, b].filter(x => x.status === 200);
    if (winners.length === 1 && [a, b].some(x => x.status === 412 || x.status === 409)) {
      ok++;
      etag = winners[0].headers.get('etag');
      const g = await s3('GET', key);
      const body = await g.text();
      if (g.headers.get('etag') !== etag) { console.log('etag mismatch put vs get', etag, g.headers.get('etag')); bad++; }
      if (!body.includes(`"rev":${i}`)) { console.log('content mismatch', body); bad++; }
    } else {
      bad++;
      console.log('if-match race', i, a.status, b.status);
      const g = await s3('GET', key); etag = g.headers.get('etag'); await g.text();
    }
  }
  results.ifMatchRaces = { ok, bad, statuses };
}

// 3. Conditional GET.
{
  const g1 = await s3('GET', 'probe/head.json');
  const etag = g1.headers.get('etag');
  await g1.text();
  const g2 = await s3('GET', 'probe/head.json', { headers: { 'if-none-match': etag } });
  const g3 = await s3('GET', 'probe/head.json', { headers: { 'if-none-match': '"0000"' } });
  results.conditionalGet = { etag, sameEtag: g2.status, otherEtag: g3.status };
  await g2.arrayBuffer(); await g3.arrayBuffer();
}

// 4. If-None-Match: * on an existing key, If-Match on a missing key.
{
  const a = await put('probe/head.json', Buffer.from('x'), { 'if-none-match': '*' });
  const b = await put('probe/missing.json', Buffer.from('x'), { 'if-match': '"abc"' });
  results.preconditions = { putOnceExisting: a.status, ifMatchMissing: b.status };
  await a.arrayBuffer(); await b.arrayBuffer();
}

// 5. Listing carries LastModified; DELETE of a missing key.
{
  const items = await list('probe/');
  results.listing = { count: items.length, sample: items[0] };
  const d = await s3('DELETE', 'probe/does-not-exist.json');
  results.deleteMissing = d.status;
  await d.arrayBuffer();
  for (const it of items) { const r = await s3('DELETE', it.key); await r.arrayBuffer(); }
  results.afterCleanup = (await list('probe/')).length;
}

console.log(JSON.stringify(results, null, 2));
