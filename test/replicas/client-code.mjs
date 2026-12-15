// The browser's own code against a merged vault: the functions below are taken from
// public/app.js as they are, run in a VM context with WebCrypto, and given what
// GET /api/store returns. It checks what a tab does with a note that carries
// conflictRemote (decryptVaultIntoState, decryptConflict, adoptSyncBase,
// encryptVaultFromState, buildChangeList), and with a tag added on both replicas.
//
//   APP_JS=/app/public/app.js A=http://127.0.0.1:4251 B=... node client-code.mjs
import fs from 'node:fs';
import vm from 'node:vm';
import { waitConverged, encryptText } from './lib.mjs';

const A = process.env.A || 'http://127.0.0.1:4251';
const B = process.env.B || 'http://127.0.0.1:4252';
const src = fs.readFileSync(process.env.APP_JS || '/app/public/app.js', 'utf8');

let failures = 0;
function check(ok, what, detail = '') {
  if (!ok) failures++;
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${what}${detail ? '  ' + detail : ''}`);
}

// From `start` (an opening bracket), the index just past its matching close,
// stepping over strings, template literals and comments.
function matchClose(text, start) {
  const open = text[start];
  const close = { '{': '}', '(': ')' }[open];
  let depth = 0;
  for (let i = start; i < text.length; i++) {
    const ch = text[i];
    if (ch === '/' && text[i + 1] === '/') { i = text.indexOf('\n', i); continue; }
    if (ch === '/' && text[i + 1] === '*') { i = text.indexOf('*/', i) + 1; continue; }
    if (ch === '"' || ch === "'" || ch === '`') {
      for (i++; i < text.length && text[i] !== ch; i++) if (text[i] === '\\') i++;
      continue;
    }
    if (ch === open) depth++;
    else if (ch === close && --depth === 0) return i + 1;
  }
  throw new Error('unbalanced');
}

function fn(name) {
  const m = new RegExp(`^(async )?function ${name}\\(`, 'm').exec(src);
  if (!m) throw new Error(`app.js has no function ${name}`);
  const paramsEnd = matchClose(src, m.index + m[0].length - 1);
  return src.slice(m.index, matchClose(src, src.indexOf('{', paramsEnd)));
}

function constant(name) {
  const m = new RegExp(`^const ${name} = `, 'm').exec(src);
  if (!m) throw new Error(`app.js has no const ${name}`);
  let i = m.index + m[0].length;
  if (src[i] === '{') i = matchClose(src, i);
  return src.slice(m.index, src.indexOf(';', i) + 1);
}

const code = [
  ...['AUTH_MAGIC_SENTINEL', 'KDF_DEFAULTS', 'WRITE_AUTH_LABEL', 'cipherCache'].map(constant),
  ...['bytesToB64', 'b64ToBytes', 'deriveKey', 'deriveWriteAuthKey', 'writeAuthToken', 'bytesToBase64', 'encryptText',
    'decryptText', 'decryptVaultIntoState', 'decryptConflict', 'clearSyncCaches', 'canonicalJson', 'noteSig', 'folderSig',
    'isEncString', 'adoptSyncBase', 'encryptVaultFromState', 'buildChangeList', 'absorbInUseTags', 'applyListDelta',
    'applyVaultDelta'].map(fn),
  'var state = { folders: [], notes: [], tagLibrary: [], syncBase: null };',
  'globalThis.app = { state, cipherCache, deriveKey, deriveWriteAuthKey, writeAuthToken, decryptVaultIntoState, adoptSyncBase, encryptVaultFromState, buildChangeList, absorbInUseTags, applyVaultDelta, encryptText, decryptText };'
].join('\n\n');

const context = vm.createContext({
  crypto: globalThis.crypto, window: { crypto: globalThis.crypto }, atob, btoa, TextEncoder, TextDecoder, console
});
vm.runInContext(code, context);
const { app } = context;

const res = await fetch(A + '/api/store');
let etag = res.headers.get('etag');
const { rev, ...raw } = await res.json();
const key = await app.deriveKey('12345', raw.kdf);
const token = await app.writeAuthToken(await app.deriveWriteAuthKey('12345', raw.kdf));

const plain = await app.decryptVaultIntoState(raw, key);
const rawNote = raw.notes.find(n => n.conflictRemote && n.conflict === undefined);
check(!!rawNote, 'the merged vault has a note carrying conflictRemote', rawNote ? rawNote.id : '');
const note = plain.notes.find(n => n.id === rawNote.id);
check(note.conflict && typeof note.conflict.content === 'string' && !note.conflict.content.startsWith('ENC:') && note.conflictRemote === undefined,
  'decryptVaultIntoState: conflictRemote becomes the note\'s conflict, in plaintext, and is dropped',
  `"${note.content.split('\n')[2]}" with the other version "${note.conflict.content.split('\n')[2]}", ${note.conflict.updatedAt}`);

app.state.folders = plain.folders;
app.state.notes = plain.notes;
app.state.tagLibrary = plain.tags;
app.adoptSyncBase(raw, plain);
app.absorbInUseTags();
check(plain.tags.length > new Set(plain.tags).size && app.state.tagLibrary.length === new Set(plain.tags).size,
  'a tag added on both replicas (two ciphertexts) is one tag in the tab', `${plain.tags.length} decrypted, ${app.state.tagLibrary.length} in the library`);
check(!app.cipherCache.notes.has(note.id), 'adoptSyncBase does not keep the conflictRemote ciphertext for reuse');

const untouched = app.buildChangeList(await app.encryptVaultFromState(key), app.state.syncBase);
check(JSON.stringify(untouched) === '{}', 'nothing changed in the tab: the next save carries nothing (no rewrite of the note, no tag churn)', JSON.stringify(untouched));

// "Keep mine" (app.js keepMyVersion, without the screen): the conflict goes.
const live = app.state.notes.find(n => n.id === note.id);
delete live.conflict;
live.updatedAt = new Date().toISOString();
const enc = await app.encryptVaultFromState(key);
const delta = app.buildChangeList(enc, app.state.syncBase);
const put = delta.notes && delta.notes.put ? JSON.parse(JSON.stringify(delta.notes.put)) : [];
const sent = put.find(n => n.id === note.id);
check(!!sent && !('conflictRemote' in sent) && !('conflict' in sent) && put.length === 1 && sent.title !== rawNote.title,
  'Keep mine: the save sends that note alone, encrypted afresh, without conflictRemote', sent ? 'fields on the wire: ' + Object.keys(sent).sort().join(',') : 'not sent');
const r = await fetch(A + '/api/store', {
  method: 'PATCH',
  headers: { 'content-type': 'application/json', authorization: 'Bearer ' + token, 'if-match': etag },
  body: JSON.stringify(delta)
});
etag = r.headers.get('etag');
check(r.status === 200, 'A takes that save', `status ${r.status}`);
await waitConverged([A, B], 10000);
const onB = (await (await fetch(B + '/api/store')).json()).notes.find(n => n.id === note.id);
check(onB && onB.conflictRemote === undefined && onB.conflict === undefined, 'B holds the note without conflictRemote');

// The other two cases, on a copy: a note with a conflict of its own keeps it and
// its conflictRemote; a conflictRemote holding the note's own text shows nothing.
const sample = { ...raw.notes.find(n => n.id !== note.id && typeof n.title === 'string') };
const own = await app.decryptVaultIntoState({ notes: [sample] }, key);
const both = {
  ...sample,
  conflict: await encryptText(JSON.stringify({ title: 'kept', content: 'kept conflict', updatedAt: '2026-01-01T00:00:00.000Z' }), key),
  conflictRemote: { title: await encryptText('other', key), content: await encryptText('other text', key), updatedAt: '2026-01-02T00:00:00.000Z' }
};
const p1 = (await app.decryptVaultIntoState({ notes: [both] }, key)).notes[0];
check(p1.conflict.content === 'kept conflict' && p1.conflictRemote === both.conflictRemote,
  'a note with a conflict already keeps it, and its conflictRemote rides along untouched');
const same = {
  ...sample,
  conflictRemote: { title: await encryptText(own.notes[0].title, key), content: await encryptText(own.notes[0].content, key), updatedAt: sample.updatedAt }
};
const p2 = (await app.decryptVaultIntoState({ notes: [same] }, key)).notes[0];
check(p2.conflict === undefined && p2.conflictRemote === undefined, 'a conflictRemote with the note\'s own title and text shows no conflict');

console.log(failures ? `${failures} FAILED` : 'all passed');
process.exit(failures ? 1 : 0);
