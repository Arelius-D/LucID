// A LucID client for the replica tests: the same crypto and the same wire protocol
// as public/app.js (newKdfParams, deriveKey, deriveWriteAuthKey, writeAuthToken,
// encryptText, decryptText, the first save of the whole vault, change lists), on
// Node's WebCrypto. It holds what a browser tab holds: the vault as the server sent
// it (ciphertext), the ETag it was built on, and the keys.

const subtle = globalThis.crypto.subtle;
export const AUTH_MAGIC_SENTINEL = 'LUCID_VAULT_AUTHENTICATED_V1';
const WRITE_AUTH_LABEL = 'lucid-write-auth-v1';
const ITERATIONS = 600000;

const toB64 = bytes => Buffer.from(bytes).toString('base64');
const fromB64 = text => new Uint8Array(Buffer.from(text, 'base64'));
export const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
export const bare = etag => String(etag || '').replace(/^W\//, '').replace(/^"|"$/g, '');

export function newKdfParams() {
  return { algo: 'PBKDF2-SHA256', iterations: ITERATIONS, salt: toB64(globalThis.crypto.getRandomValues(new Uint8Array(16))) };
}

export async function deriveKey(passphrase, kdf) {
  const km = await subtle.importKey('raw', new TextEncoder().encode(passphrase), 'PBKDF2', false, ['deriveKey']);
  return subtle.deriveKey(
    { name: 'PBKDF2', salt: fromB64(kdf.salt), iterations: kdf.iterations || ITERATIONS, hash: 'SHA-256' },
    km, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}

export async function deriveWriteAuthKey(passphrase, kdf) {
  const enc = new TextEncoder();
  const km = await subtle.importKey('raw', enc.encode(passphrase), 'PBKDF2', false, ['deriveKey']);
  const salt = new Uint8Array([...fromB64(kdf.salt), ...enc.encode(WRITE_AUTH_LABEL)]);
  return subtle.deriveKey(
    { name: 'PBKDF2', salt, iterations: kdf.iterations || ITERATIONS, hash: 'SHA-256' },
    km, { name: 'HMAC', hash: 'SHA-256', length: 256 }, false, ['sign']);
}

export async function writeAuthToken(writeAuthKey) {
  const sig = await subtle.sign('HMAC', writeAuthKey, new TextEncoder().encode(WRITE_AUTH_LABEL));
  return toB64(new Uint8Array(sig));
}

export async function encryptText(text, key) {
  const iv = globalThis.crypto.getRandomValues(new Uint8Array(12));
  const ct = new Uint8Array(await subtle.encrypt({ name: 'AES-GCM', iv }, key, new TextEncoder().encode(text)));
  const payload = new Uint8Array(iv.length + ct.length);
  payload.set(iv);
  payload.set(ct, iv.length);
  return 'ENC:' + toB64(payload);
}

export async function decryptText(data, key) {
  if (!key || !data || !data.startsWith('ENC:')) return data;
  const buf = fromB64(data.substring(4));
  const dec = await subtle.decrypt({ name: 'AES-GCM', iv: buf.slice(0, 12) }, key, buf.slice(12));
  return new TextDecoder().decode(dec);
}

// server.js / app.js applyListDelta, unchanged.
export function applyListDelta(list, d) {
  if (!d) return list;
  const byId = new Map(list.map(r => [r.id, r]));
  for (const id of d.remove || []) byId.delete(id);
  const known = new Set(list.map(r => r.id));
  const added = [];
  for (const r of d.put || []) {
    if (!known.has(r.id)) added.push(r.id);
    byId.set(r.id, r);
  }
  let ids;
  if (Array.isArray(d.order)) {
    const named = new Set(d.order);
    ids = [...added, ...list.map(r => r.id)].filter(id => !named.has(id)).concat(d.order);
  } else {
    ids = [...added, ...list.map(r => r.id)];
  }
  const seen = new Set();
  const out = [];
  for (const id of ids) {
    if (seen.has(id) || !byId.has(id)) continue;
    seen.add(id);
    out.push(byId.get(id));
  }
  return out;
}

export function applyVaultDelta(raw, delta) {
  const next = { ...raw };
  for (const key of ['folders', 'notes']) if (delta[key]) next[key] = applyListDelta(raw[key] || [], delta[key]);
  if (Array.isArray(delta.tags)) next.tags = delta.tags;
  return next;
}

export function newId(prefix) {
  return prefix + '-' + Buffer.from(globalThis.crypto.getRandomValues(new Uint8Array(8))).toString('hex');
}

export class Client {
  constructor(base, name = base) {
    this.base = base;
    this.name = name;
    this.raw = null;
    this.etag = null;
  }

  async api(method, route, { body, headers = {}, timeoutMs = 20000 } = {}) {
    const res = await fetch(this.base + route, {
      method,
      headers: { ...(body === undefined ? {} : { 'content-type': 'application/json' }), ...headers },
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: AbortSignal.timeout(timeoutMs)
    });
    const text = await res.text();
    let json = null;
    try { json = JSON.parse(text); } catch (err) { /* not JSON */ }
    return { status: res.status, etag: res.headers.get('etag'), retryAfter: res.headers.get('retry-after'), json };
  }

  async load() {
    const r = await this.api('GET', '/api/store');
    if (r.status !== 200) throw new Error(`${this.name}: GET /api/store answered ${r.status}`);
    const { rev, ...raw } = r.json;
    this.raw = raw;
    this.etag = r.etag;
    this.rev = rev;
    return r;
  }

  async keys(passphrase) {
    const [key, writeKey] = await Promise.all([deriveKey(passphrase, this.kdf), deriveWriteAuthKey(passphrase, this.kdf)]);
    this.key = key;
    this.token = await writeAuthToken(writeKey);
  }

  // The browser's encryptVaultFromState for one note: every field encrypted afresh.
  async encNote(n) {
    const tags = [];
    for (const t of n.tags || []) tags.push(await encryptText(t, this.key));
    const enc = {
      ...n,
      title: await encryptText(n.title || '', this.key),
      content: await encryptText(n.content || '', this.key),
      tags,
      pinned: await encryptText(n.pinned ? 'y' : 'n', this.key),
      trashed: await encryptText(n.trashed ? 'y' : 'n', this.key),
      conflict: n.conflict ? await encryptText(JSON.stringify(n.conflict), this.key) : undefined,
      isEncrypted: true
    };
    return JSON.parse(JSON.stringify(enc));
  }

  // First run: the seed is encrypted whole and sent as the vault (POST), with a
  // fresh salt, the passphrase check and the write token.
  async setup(passphrase) {
    await this.load();
    if (this.raw.authVerifier) throw new Error(`${this.name}: already set up`);
    this.kdf = newKdfParams();
    await this.keys(passphrase);
    const folders = [];
    for (const f of this.raw.folders) {
      folders.push({ ...f, name: await encryptText(f.name || '', this.key), trashed: await encryptText(f.trashed ? 'y' : 'n', this.key) });
    }
    const notes = [];
    for (const n of this.raw.notes) notes.push(await this.encNote(n));
    const library = new Set(this.raw.tags || []);
    this.raw.notes.forEach(n => (n.tags || []).forEach(t => library.add(t)));
    const tags = [];
    for (const t of [...library].sort((a, b) => a.localeCompare(b))) tags.push(await encryptText(t, this.key));
    const full = { schemaVersion: 2, kdf: this.kdf, folders, notes, tags, authVerifier: await encryptText(AUTH_MAGIC_SENTINEL, this.key) };
    const r = await this.api('POST', '/api/store', { body: full, headers: { authorization: 'Bearer ' + this.token, 'if-match': this.etag } });
    if (r.status !== 200) throw new Error(`${this.name}: first save answered ${r.status} ${JSON.stringify(r.json)}`);
    this.raw = full;
    this.etag = r.etag;
    return r;
  }

  async unlock(passphrase) {
    await this.load();
    if (!this.raw.authVerifier) throw new Error(`${this.name}: not set up`);
    this.kdf = this.raw.kdf;
    await this.keys(passphrase);
    if ((await decryptText(this.raw.authVerifier, this.key)) !== AUTH_MAGIC_SENTINEL) throw new Error('wrong passphrase');
  }

  // Shares the keys of another client of the same vault (one PBKDF2 per process).
  adopt(other) {
    this.kdf = other.kdf;
    this.key = other.key;
    this.token = other.token;
  }

  // What the browser shows: decryptVaultIntoState, with app.js decryptConflict.
  async plain(raw = this.raw) {
    const notes = [];
    for (const n of raw.notes || []) {
      const title = await decryptText(n.title, this.key);
      const content = await decryptText(n.content, this.key);
      let conflict;
      if (typeof n.conflict === 'string') {
        conflict = JSON.parse(await decryptText(n.conflict, this.key));
      } else if (n.conflictRemote && typeof n.conflictRemote === 'object') {
        const other = {
          title: await decryptText(n.conflictRemote.title || '', this.key),
          content: await decryptText(n.conflictRemote.content || '', this.key),
          updatedAt: n.conflictRemote.updatedAt || ''
        };
        if (other.title !== title || other.content !== content) conflict = other;
      }
      notes.push({ id: n.id, title, content, updatedAt: n.updatedAt, conflict });
    }
    const tags = [];
    for (const t of raw.tags || []) tags.push(await decryptText(t, this.key));
    return { notes, tags: [...new Set(tags)].sort(), rawTagCount: (raw.tags || []).length };
  }

  // One save as a change list against the state this client holds. On 412 it reads
  // the vault again and rebuilds the same change on it (one record at a time, so
  // that is what the browser's merge would send too).
  async patch(build, { retries = 3, headers = {} } = {}) {
    for (let attempt = 0; ; attempt++) {
      const delta = await build(this.raw);
      const r = await this.api('PATCH', '/api/store', {
        body: delta,
        headers: { authorization: 'Bearer ' + this.token, 'if-match': this.etag, ...headers }
      });
      if (r.status === 200) {
        this.raw = applyVaultDelta(this.raw, delta);
        this.etag = r.etag;
        return r;
      }
      if (r.status === 412 && attempt < retries) {
        await this.load();
        continue;
      }
      return r;
    }
  }

  addNote(title, content, extra = {}) {
    const id = extra.id || newId('n');
    return this.patch(async raw => {
      const now = new Date().toISOString();
      const enc = await this.encNote({
        id, folderId: raw.folders[0].id, title, content, tags: [], pinned: false, trashed: false,
        isEncrypted: true, createdAt: now, updatedAt: now
      });
      return { notes: { put: [enc], order: [id, ...raw.notes.map(n => n.id).filter(x => x !== id)] } };
    }, extra).then(r => ({ ...r, id }));
  }

  editNote(id, content) {
    return this.patch(async raw => {
      const cur = raw.notes.find(n => n.id === id);
      if (!cur) throw new Error(`${this.name}: no note ${id} to edit`);
      const tags = [];
      for (const t of cur.tags || []) tags.push(await decryptText(t, this.key));
      const enc = await this.encNote({
        ...cur,
        title: content.split('\n')[0].replace(/^[#\s*->]+/, '').trim().slice(0, 50) || 'Untitled',
        content,
        tags,
        pinned: (await decryptText(cur.pinned, this.key)) === 'y',
        trashed: (await decryptText(cur.trashed, this.key)) === 'y',
        conflict: undefined,
        conflictRemote: undefined,
        updatedAt: new Date().toISOString()
      });
      return { notes: { put: [enc] } };
    });
  }

  deleteNote(id) {
    return this.patch(async raw => ({ notes: { remove: [id], order: raw.notes.map(n => n.id).filter(x => x !== id) } }));
  }

  // The tag library: what is there keeps its ciphertext, a new tag is encrypted.
  addTag(name) {
    return this.patch(async raw => {
      const tags = [...(raw.tags || [])];
      const plain = [];
      for (const t of tags) plain.push(await decryptText(t, this.key));
      if (!plain.includes(name)) tags.push(await encryptText(name, this.key));
      return { tags };
    });
  }
}

export async function etagOf(base) {
  const res = await fetch(base + '/api/store', { signal: AbortSignal.timeout(5000) });
  await res.arrayBuffer();
  return res.status === 200 ? res.headers.get('etag') : null;
}

// Polls until every server answers with one ETag; the time it took, or null.
export async function waitConverged(bases, timeoutMs, stepMs = 100) {
  const started = Date.now();
  while (Date.now() - started < timeoutMs) {
    let tags;
    try {
      tags = await Promise.all(bases.map(etagOf));
    } catch (err) {
      tags = [];
    }
    if (tags.length === bases.length && tags[0] && tags.every(t => t === tags[0])) return { ms: Date.now() - started, etag: tags[0] };
    await sleep(stepMs);
  }
  return null;
}

export async function peerApi(base, token, route, method = 'GET') {
  const res = await fetch(base + route, { method, headers: { authorization: 'Bearer ' + token }, signal: AbortSignal.timeout(5000) });
  const text = await res.text();
  let json = null;
  try { json = JSON.parse(text); } catch (err) { /* not JSON */ }
  return { status: res.status, json };
}

// A tab's live stream: every event as { event, data, id }, and the HTTP status.
export function listen(base, since, onEvent) {
  const ac = new AbortController();
  (async () => {
    const res = await fetch(base + '/api/events' + (since ? '?since=' + encodeURIComponent(since) : ''), { signal: ac.signal });
    onEvent({ event: 'status', status: res.status, retryAfter: res.headers.get('retry-after') });
    if (res.status !== 200) {
      await res.arrayBuffer();
      return;
    }
    const reader = res.body.getReader();
    let buf = '';
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      buf += Buffer.from(value).toString('utf8');
      let i;
      while ((i = buf.indexOf('\n\n')) >= 0) {
        const block = buf.slice(0, i);
        buf = buf.slice(i + 2);
        const ev = { event: 'message', data: '', id: null };
        for (const line of block.split('\n')) {
          if (line.startsWith('event: ')) ev.event = line.slice(7);
          else if (line.startsWith('data: ')) ev.data += line.slice(6);
          else if (line.startsWith('id: ')) ev.id = line.slice(4);
        }
        if (ev.data) {
          try { ev.data = JSON.parse(ev.data); } catch (err) { /* text */ }
          onEvent(ev);
        }
      }
    }
  })().catch(err => {
    if (err.name !== 'AbortError') onEvent({ event: 'error', error: err.message });
  });
  return ac;
}
