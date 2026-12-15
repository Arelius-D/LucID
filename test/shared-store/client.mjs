// A LucID client for the tests, speaking the protocol public/app.js speaks:
// the same key derivation (PBKDF2-SHA256, 600000 iterations, random 16-byte salt),
// the same write token (HMAC key derived with the salt + "lucid-write-auth-v1"),
// the same AES-GCM record encryption ("ENC:" + base64(iv || ciphertext)), the same
// first-setup POST of the whole encrypted vault, and PATCH change lists with If-Match.
const subtle = globalThis.crypto.subtle;
export const AUTH_MAGIC_SENTINEL = 'LUCID_VAULT_AUTHENTICATED_V1';
const WRITE_AUTH_LABEL = 'lucid-write-auth-v1';
const ITERATIONS = 600000;

const bytesToB64 = bytes => Buffer.from(bytes).toString('base64');
const b64ToBytes = b64 => new Uint8Array(Buffer.from(b64, 'base64'));

export function newKdfParams() {
  return { algo: 'PBKDF2-SHA256', iterations: ITERATIONS, salt: bytesToB64(globalThis.crypto.getRandomValues(new Uint8Array(16))) };
}

export async function deriveKey(passphrase, kdf) {
  const km = await subtle.importKey('raw', new TextEncoder().encode(passphrase), 'PBKDF2', false, ['deriveKey']);
  return subtle.deriveKey({ name: 'PBKDF2', salt: b64ToBytes(kdf.salt), iterations: kdf.iterations || ITERATIONS, hash: 'SHA-256' },
    km, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}

export async function deriveWriteAuthKey(passphrase, kdf) {
  const enc = new TextEncoder();
  const km = await subtle.importKey('raw', enc.encode(passphrase), 'PBKDF2', false, ['deriveKey']);
  const salt = new Uint8Array([...b64ToBytes(kdf.salt), ...enc.encode(WRITE_AUTH_LABEL)]);
  return subtle.deriveKey({ name: 'PBKDF2', salt, iterations: kdf.iterations || ITERATIONS, hash: 'SHA-256' },
    km, { name: 'HMAC', hash: 'SHA-256', length: 256 }, false, ['sign']);
}

export async function writeAuthToken(writeAuthKey) {
  const sig = await subtle.sign('HMAC', writeAuthKey, new TextEncoder().encode(WRITE_AUTH_LABEL));
  return bytesToB64(new Uint8Array(sig));
}

export async function encryptText(text, key) {
  const iv = globalThis.crypto.getRandomValues(new Uint8Array(12));
  const ct = new Uint8Array(await subtle.encrypt({ name: 'AES-GCM', iv }, key, new TextEncoder().encode(text)));
  const payload = new Uint8Array(iv.length + ct.length);
  payload.set(iv);
  payload.set(ct, iv.length);
  return 'ENC:' + bytesToB64(payload);
}

export async function decryptText(data, key) {
  if (!data || !data.startsWith('ENC:')) return data;
  const buf = b64ToBytes(data.substring(4));
  const dec = await subtle.decrypt({ name: 'AES-GCM', iv: buf.slice(0, 12) }, key, buf.slice(12));
  return new TextDecoder().decode(dec);
}

export const bare = etag => String(etag || '').replace(/^W\//, '').replace(/^"|"$/g, '');

export async function getStore(base) {
  const res = await fetch(base + '/api/store', { cache: 'no-store' });
  const body = await res.json().catch(() => null);
  return { status: res.status, etag: res.headers.get('etag'), body };
}

// An encrypted note record, as encryptVaultFromState builds one for a changed note.
export async function encNote(key, { id, folderId, title, content, tags = [], pinned = false, trashed = false, createdAt, updatedAt }) {
  const now = new Date().toISOString();
  const encTags = [];
  for (const t of tags) encTags.push(await encryptText(t, key));
  return {
    id, folderId,
    title: await encryptText(title || '', key),
    content: await encryptText(content || '', key),
    tags: encTags,
    pinned: await encryptText(pinned ? 'y' : 'n', key),
    trashed: await encryptText(trashed ? 'y' : 'n', key),
    isEncrypted: true,
    createdAt: createdAt || now,
    updatedAt: updatedAt || now
  };
}

// First setup, exactly as the lock screen does it on a fresh (plaintext seed) vault:
// new KDF params, both keys, the sentinel, the whole vault encrypted, one POST.
export async function setupVault(base, passphrase) {
  const seed = await getStore(base);
  if (seed.status !== 200) throw new Error('GET /api/store ' + seed.status);
  if (seed.body.authVerifier) throw new Error('vault already set up');
  const kdf = newKdfParams();
  const [key, wk] = await Promise.all([deriveKey(passphrase, kdf), deriveWriteAuthKey(passphrase, kdf)]);
  const token = await writeAuthToken(wk);
  const authVerifier = await encryptText(AUTH_MAGIC_SENTINEL, key);
  const folders = [];
  for (const f of seed.body.folders) folders.push({ ...f, name: await encryptText(f.name || '', key), trashed: await encryptText(f.trashed ? 'y' : 'n', key) });
  const notes = [];
  for (const n of seed.body.notes) {
    notes.push(await encNote(key, { ...n }));
  }
  const library = new Set(seed.body.tags || []);
  seed.body.notes.forEach(n => (n.tags || []).forEach(t => library.add(t)));
  const tags = [];
  for (const t of [...library].sort((a, b) => a.localeCompare(b))) tags.push(await encryptText(t, key));
  const full = { schemaVersion: 2, kdf, folders, notes, tags, authVerifier };
  const res = await fetch(base + '/api/store', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token, 'If-Match': seed.etag },
    body: JSON.stringify(full)
  });
  const body = await res.json().catch(() => null);
  return { status: res.status, etag: res.headers.get('etag'), body, key, token, kdf };
}

// Unlocking: read the vault, derive the keys from its salt, check the sentinel.
export async function unlock(base, passphrase) {
  const s = await getStore(base);
  const [key, wk] = await Promise.all([deriveKey(passphrase, s.body.kdf), deriveWriteAuthKey(passphrase, s.body.kdf)]);
  if (await decryptText(s.body.authVerifier, key) !== AUTH_MAGIC_SENTINEL) throw new Error('wrong passphrase');
  return { key, token: await writeAuthToken(wk), etag: s.etag, store: s.body };
}

export async function patch(base, token, etag, changeList, extraHeaders = {}) {
  const headers = { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token, ...extraHeaders };
  if (etag !== null && etag !== undefined) headers['If-Match'] = etag;
  const res = await fetch(base + '/api/store', { method: 'PATCH', headers, body: JSON.stringify(changeList) });
  const body = await res.json().catch(() => null);
  return { status: res.status, etag: res.headers.get('etag'), body };
}

// A Server-Sent Events reader for /api/events: collects every event with the time
// it arrived.
export function openEvents(base, since) {
  const ac = new AbortController();
  const events = [];
  const waiters = [];
  const url = base + '/api/events' + (since ? '?since=' + encodeURIComponent(since) : '');
  const done = (async () => {
    const res = await fetch(url, { signal: ac.signal, headers: { Accept: 'text/event-stream' } });
    const reader = res.body.getReader();
    const dec = new TextDecoder();
    let buf = '';
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      buf += dec.decode(value, { stream: true });
      let i;
      while ((i = buf.indexOf('\n\n')) >= 0) {
        const block = buf.slice(0, i);
        buf = buf.slice(i + 2);
        const ev = { at: Date.now(), event: 'message', data: '', id: null };
        for (const line of block.split('\n')) {
          if (line.startsWith('event: ')) ev.event = line.slice(7);
          else if (line.startsWith('data: ')) ev.data += line.slice(6);
          else if (line.startsWith('id: ')) ev.id = line.slice(4);
        }
        if (!ev.data && ev.event === 'message') continue;
        try { ev.json = JSON.parse(ev.data); } catch (e) {}
        events.push(ev);
        for (const w of [...waiters]) if (w.test(ev)) { waiters.splice(waiters.indexOf(w), 1); w.resolve(ev); }
      }
    }
  })().catch(err => { if (err.name !== 'AbortError') events.push({ at: Date.now(), event: 'error', data: String(err) }); });
  return {
    events,
    close: () => ac.abort(),
    done,
    waitFor(test, timeoutMs) {
      const hit = events.find(test);
      if (hit) return Promise.resolve(hit);
      return new Promise((resolve, reject) => {
        const w = { test, resolve };
        waiters.push(w);
        setTimeout(() => { const k = waiters.indexOf(w); if (k >= 0) { waiters.splice(k, 1); reject(new Error('timeout waiting for event')); } }, timeoutMs);
      });
    }
  };
}

export const sleep = ms => new Promise(r => setTimeout(r, ms));
