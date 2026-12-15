const express = require('express');
const fs = require('fs');
const path = require('path');
const cors = require('cors');
const crypto = require('crypto');
const os = require('os');

const app = express();
const PORT = process.env.PORT || 3000;
// DATA_DIR is overridable so a dev server can keep its vault outside the repo
// (and so deployments can point at any mount). Defaults to ./data as before.
const DATA_DIR = process.env.DATA_DIR
  ? path.resolve(process.env.DATA_DIR)
  : path.join(__dirname, 'data');
const DATA_FILE = path.join(DATA_DIR, 'store.json');

// B-04/S-04: no wildcard CORS. The UI is served from this same origin, so cross-origin
// access is never required. Previously `cors()` sent Access-Control-Allow-Origin: *,
// which let ANY website a user visited read or overwrite their vault from the browser.
// Set CORS_ORIGIN only if you deliberately serve the UI from a different origin.
const CORS_ORIGIN = process.env.CORS_ORIGIN || '';
if (CORS_ORIGIN) {
  app.use(cors({ origin: CORS_ORIGIN.split(',').map(s => s.trim()), credentials: false }));
}

// S-12: the CSP is also sent as an HTTP header. The meta tag in index.html stays as
// defense in depth, but browsers IGNORE frame-ancestors in meta-delivered policies,
// so until this header existed the app was embeddable by any site (clickjacking).
// Sent from the app rather than the reverse proxy so every deployment shape gets
// it, including bare `node server.js` and loopback-direct access. Unlike the meta,
// style-src carries no 'unsafe-inline': the app has no inline styles, DOMPurify
// strips style attributes from rendered markdown, and CSSOM writes are not CSP-gated.
const CSP_HEADER = [
  "default-src 'self'",
  // 'wasm-unsafe-eval' lets the page compile WebAssembly (the document
  // converter in vendor/anydoc). It does not allow eval() or new Function().
  "script-src 'self' 'wasm-unsafe-eval' 'sha256-dJq/1PMXQ9JcYeoQvtff0Q54/eXdh5CBW5gd7+m3BKk='",
  "style-src 'self'",
  "font-src 'self'",
  "img-src 'self' data: blob:",
  "connect-src 'self' https://api.github.com",
  "object-src 'none'",
  "frame-src 'none'",
  "frame-ancestors 'none'",
  "base-uri 'none'",
  "form-action 'none'"
].join('; ');
app.use((req, res, next) => {
  res.setHeader('Content-Security-Policy', CSP_HEADER);
  res.setHeader('X-Frame-Options', 'DENY');
  next();
});

// Request log: one line per API call on stdout, so `docker logs` can answer
// "did the client write, when, and what did the server say" after the fact.
// Content is never seen: for a vault write only record counts and the newest
// updatedAt are read from the body, and both are plaintext on disk already
// (ids and timestamps are the fields the vault deliberately leaves in clear).
// Registered before the body parser so a rejected body still leaves a line.
// The last few hundred lines are also held in memory so the in-app server
// window can show them (GET /api/log): the on-disk log belongs to Docker on
// the host, and mounting the Docker socket into this internet-facing process
// to read it back is not a trade this project will make. A restart clears the
// window; `docker logs` keeps the durable copy. /api/log requests themselves
// are excluded from stdout AND the buffer — a window polling every 2 s must
// never flood the log it is reading.
const RECENT_LOG_MAX = 300;
const recentLog = [];
function newestUpdatedAt(notes) {
  let newest = '';
  for (const n of notes) {
    if (n && typeof n.updatedAt === 'string' && n.updatedAt > newest) newest = n.updatedAt;
  }
  return newest || '-';
}
app.use('/api', (req, res, next) => {
  // The server panel polls these two while it is open; logging them would flood
  // the very log it shows. Replicas ask each other every few seconds; what that
  // changes is logged as an event of its own (see Replicas).
  if (req.path === '/log' || req.path === '/backup') return next();
  if (REPLICAS && req.path.startsWith('/peer')) return next();
  const started = process.hrtime.bigint();
  // One line per request, written when its response finishes. The live change
  // stream (GET /api/events) never finishes on its own, so its line is written
  // when the connection closes, with the number of changes it delivered.
  let logged = false;
  const logLine = () => {
    if (logged) return;
    logged = true;
    const ms = Number(process.hrtime.bigint() - started) / 1e6;
    let detail = '';
    const b = req.body;
    if (req.method === 'POST' && b && Array.isArray(b.notes)) {
      detail = ` notes=${b.notes.length}` +
        ` folders=${Array.isArray(b.folders) ? b.folders.length : '?'}` +
        ` tags=${Array.isArray(b.tags) ? b.tags.length : '?'}` +
        ` newest=${newestUpdatedAt(b.notes)}` +
        ` bytes=${req.get('content-length') || '?'}`;
      if (res.locals.history) detail += ` history=${res.locals.history}`;
    } else if (req.method === 'PATCH' && b && typeof b === 'object') {
      // A change list: per list, how many records it changed or added (+) and
      // how many it removed (-). tags=same means the tag library was not sent.
      const count = (key, part) => (b[key] && Array.isArray(b[key][part]) ? b[key][part].length : 0);
      const put = b.notes && Array.isArray(b.notes.put) ? b.notes.put : [];
      detail = ` notes=+${count('notes', 'put')}/-${count('notes', 'remove')}` +
        ` folders=+${count('folders', 'put')}/-${count('folders', 'remove')}` +
        ` tags=${Array.isArray(b.tags) ? b.tags.length : 'same'}` +
        ` newest=${newestUpdatedAt(put)}` +
        ` bytes=${req.get('content-length') || '?'}`;
      if (res.locals.history) detail += ` history=${res.locals.history}`;
    } else if (res.locals.events !== undefined) {
      detail = ` events=${res.locals.events}`;
    }
    const line = `${new Date().toISOString()} ${req.method} ${req.originalUrl} ${res.statusCode} ${ms.toFixed(0)}ms${detail}`;
    console.log(line);
    recentLog.push(line);
    if (recentLog.length > RECENT_LOG_MAX) recentLog.shift();
  };
  res.on('finish', logLine);
  res.on('close', () => {
    if (res.locals.events !== undefined) logLine();
  });
  next();
});

app.use(express.json({ limit: '10mb' }));
app.use(express.static(path.join(__dirname, 'public')));

// Ensure data directory exists
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

// Record identifiers are stored in plaintext by design: the client must be able
// to address a record without decrypting it. They therefore must not describe
// their own contents. Seeded ids are generated randomly for the same reason
// user-created ids are timestamps, so nothing about a vault is legible from the
// key set alone.
function newId(prefix) {
  return prefix + '-' + crypto.randomBytes(8).toString('hex');
}

// Initial default data if store file doesn't exist
function buildInitialData() {
  const startedId = newId('f');
  const now = new Date().toISOString();
  return {
    schemaVersion: 2,
    kdf: null,
    folders: [
      { id: startedId, name: 'Getting Started', parentId: null },
      { id: newId('f'), name: 'Personal', parentId: null }
    ],
    notes: [
      {
        id: newId('n'),
        folderId: startedId,
        title: 'Start here',
        content: "# Start here\n\nA tour of what isn't obvious.\n\n## Layout\n\n**Editor**, **Split** and **Preview** sit above the centre pane. Click **Split** again while it is already active and the layout flips between side-by-side and top-and-bottom. In side-by-side mode, scrolling or navigating with cursor keys in either pane automatically synchronizes the counterpart pane.\n\nThe arrows in the top corners collapse either side pane, and any divider can be dragged to resize. The inspector on the right carries the note's outline, its tags and its metrics. Click an outline entry to jump to that heading.\n\n## The three explorer views\n\nThe pills above your folders switch the left pane between **folders**, **tags** and **pinned**. Search covers titles and tags, filtering as you type.\n\nThis note is pinned, which is why it has a view of its own. Right-click any note for pin, tags, rename and delete.\n\n## Tags are a library, not labels\n\nRight-click a note and choose **Tags…**. Every tag in the vault is listed with a toggle: on where this note carries it, off where it is yours to apply. The menu stays open, so tagging several notes takes a few clicks instead of a few dialogs.\n\n`#ideas` is here, attached to nothing. Switch it on for this note, then switch it off. It stays in the list, because a tag belongs to the vault rather than to one note. It will still be there when you want it back months from now. **New tag…** is the only place you type a name, which is what keeps `#meeting` and `#meetings` from both existing. Renaming a tag renames it everywhere at once.\n\n## Delete is reversible until you say otherwise\n\nNotes and folders move to **Trash** at the bottom left with no confirmation, because nothing is lost yet. Click a trashed note to read it: it opens read-only, so you can identify something before deciding its fate. Drag a note onto the trash to delete it, drag it out onto a folder to restore it there, or use the right-click menu. The trash empties only when you empty it.\n\n## Footer\n\n- **Brush** — 8 OKLCH themes: Dusk Ember, Amber Hour, Warm Linen, Dracula, Catppuccin (Latte, Frappé, Macchiato, Mocha).\n- **Aa** — 8 locally-served font sets (Geist, IBM Plex, Source Code Pro, Inter, Monospace Terminal, Cascadia Code, Nunito, Roboto Slab), all self-hosted with zero external CDNs.\n- **Font size stepper** — diagonal button: click top-left (-) to decrease text size or bottom-right (+) to increase across 4 relational `rem` presets.\n- **Watch** — idle auto-lock timeout (5 minutes by default, 60 minutes hard ceiling).\n- **Octocat** — repository link; breathes when a newer release exists.\n- **Cloud** — automatic debounced auto-save & sync status badge (click for the server panel: live request log and manual sync).\n- **Pulse** — server health status, re-checked every minute or on click.\n- **Shield** — sits in the Lock button and shows the auto-lock state: armed, off (60-minute hard ceiling only), or red when the vault will lock within a minute.\n- **Lock** — locks the vault instantly.\n\n## The one irreversible thing\n\nYour passphrase derives the key that encrypts every title, body, tag and folder name before any of it is sent. The key never leaves the browser and is stored nowhere, so there is no reset and no recovery. Root access to the machine running this does not help either: the vault on disk is ciphertext, and the passphrase is not in it. Back the passphrase up the way you would back up a key to a safe.\n\n## Worth trying now\n\n- [ ] Click **Split** twice to flip the orientation\n- [ ] Adjust text size with the diagonal font size stepper\n- [ ] Switch `#ideas` on for this note, then off\n- [ ] Delete this note and restore it from the trash\n- [ ] Change theme and typeface in the footer\n",
        isEncrypted: false,
        tags: ['guide'],
        pinned: true,
        createdAt: now,
        updatedAt: now
      },
      {
        id: newId('n'),
        folderId: startedId,
        title: 'Markdown playground',
        content: "# Markdown playground\n\nStandard markdown, rendered live. Open **Split** and edit the left side.\n\n**Bold**, *italic*, ~~struck~~, `inline code`, and a [link](https://github.com/Arelius-D/LucID) that opens in a new tab.\n\n1. Ordered lists\n2. And nested ones\n   - like this\n   - and this\n\n- [x] Task lists render as checkboxes\n- [ ] Including unticked ones\n\n| Shortcut | Does |\n| :--- | :--- |\n| `Ctrl`/`Cmd` + `B` / `I` / `U` / `K` | Format Bold / Italic / Underline / Link |\n| `Ctrl`/`Cmd` + `S` | Flush the pending save |\n| `Esc` | Close search |\n| Arrows / `Enter` | Move and open in the tree |\n| Right-Click Editor | Open Formatting & Clipboard Menu |\n\n```js\n// Fenced blocks are highlighted, and the highlight theme follows the app theme.\nconst carried = notes.filter(n => !n.trashed);\nconsole.log(`${carried.length} notes, encrypted before any of them leaves the browser`);\n```\n\n> Blockquotes for the thing you want to find again.\n\n---\n\nThe outline on the right is built from the headings above. Metrics under it count words and characters as you type.\n",
        isEncrypted: false,
        tags: ['guide', 'markdown'],
        createdAt: now,
        updatedAt: now
      }
    ],
    // The tag library ships with one tag applied to nothing, so a fresh vault
    // shows the off state of the tag toggles without the user creating anything.
    tags: ['guide', 'ideas', 'markdown'],
    authVerifier: null,
    writeAuth: null
  };
}

// B-02: a corrupt store must NEVER silently become the default vault. If we
// returned defaults here, the client would load them and the next autosave would
// overwrite the damaged-but-possibly-recoverable file. Instead we throw, the API
// returns an error, and the client stays locked so nothing is written.
function readData() {
  if (!fs.existsSync(DATA_FILE)) {
    const seeded = buildInitialData();
    writeData(seeded);
    return seeded;
  }
  const raw = fs.readFileSync(DATA_FILE, 'utf8');
  try {
    return JSON.parse(raw);
  } catch (err) {
    const backup = DATA_FILE + '.corrupt-' + Date.now();
    try { fs.copyFileSync(DATA_FILE, backup); } catch (e) { /* best effort */ }
    console.error(`Store is not valid JSON. Preserved a copy at ${backup}. Refusing to serve defaults.`);
    const e = new Error('STORE_CORRUPT');
    e.backup = backup;
    throw e;
  }
}

// B-01: atomic write — serialize, write to a temp file in the same directory,
// fsync, then rename. A crash or full disk can no longer truncate the live vault.
// B-05: throws on failure so the caller can report a real error instead of "ok".
function writeData(data) {
  const tmp = DATA_FILE + '.tmp-' + process.pid;
  const payload = JSON.stringify(data, null, 2);
  let fd;
  try {
    fd = fs.openSync(tmp, 'w');
    fs.writeFileSync(fd, payload);
    fs.fsyncSync(fd);
    fs.closeSync(fd);
    fd = undefined;
    fs.renameSync(tmp, DATA_FILE);
  } catch (err) {
    if (fd !== undefined) { try { fs.closeSync(fd); } catch (e) {} }
    try { if (fs.existsSync(tmp)) fs.unlinkSync(tmp); } catch (e) {}
    console.error('Error writing data file:', err);
    throw err;
  }
}

// Vault history: LucID's own content-addressed store.
//
// POST /api/store replaces the whole vault, so a save that is well-formed but wrong
// (a client bug, a stale tab, a mistaken bulk delete) used to leave nothing to go
// back to. Every state the vault has been in is now recorded under BACKUP_DIR:
//
//   objects/<ab>/<sha256>.json   one record (a note, a folder, a tag, or the vault's
//                                key metadata), stored once and named by the SHA-256
//                                of its canonical bytes
//   manifests/<rev>-<time>.json  one per state: which objects it is made of, its
//                                revision, its parent, when it was written, how it
//                                came to be (save, import, restore), and the hash of
//                                the whole state so a reassembly can be verified
//
// A state costs one manifest plus only the records not already stored, so history
// grows by what changed rather than by the whole vault, once the browser stops
// re-encrypting records nobody touched. Restoring writes an old state back.
// Copying the history anywhere else (another disk, a bucket, another LucID
// instance) is copying the objects the other side lacks, then the manifests.
//
// data/store.json stays the live vault, in exactly the format every earlier release
// reads and writes, so a downgrade, a manual copy or any outside backup tool keeps
// working. When that file holds a state the history has not seen (the first start
// after upgrading, a manual restore, an older release having written it), the state
// is recorded as an "import" before anything replaces it.
//
// Everything stored is the ciphertext, plus the ids and timestamps store.json
// already holds in clear, and no endpoint serves it. On by default inside the data
// directory, so every install has history without choosing anything. BACKUP_DIR
// moves it to another disk or mount; BACKUP_DIR=off disables it.
const BACKUP_DIR_SETTING = (process.env.BACKUP_DIR || '').trim();
const BACKUP_DIR = BACKUP_DIR_SETTING.toLowerCase() === 'off'
  ? null
  : (BACKUP_DIR_SETTING ? path.resolve(BACKUP_DIR_SETTING) : path.join(DATA_DIR, 'backups'));

function keepSetting(name, fallback) {
  const raw = (process.env[name] || '').trim();
  if (raw === '') return fallback;
  const n = Number(raw);
  if (!Number.isInteger(n) || n < 0) {
    console.error(`${name}=${raw} is not a whole number of 0 or more; using ${fallback}.`);
    return fallback;
  }
  return n;
}

// Generational retention. Autosave writes after every pause in typing, so "the last
// N states" alone covers minutes, not days. The tiers keep the newest state per hour,
// per day and per week as they age. 0 switches a tier off. The live state is never
// pruned, whatever the numbers say.
const BACKUP_KEEP = {
  recent: keepSetting('BACKUP_KEEP_RECENT', 20),
  hours: keepSetting('BACKUP_KEEP_HOURS', 48),
  days: keepSetting('BACKUP_KEEP_DAYS', 30),
  weeks: keepSetting('BACKUP_KEEP_WEEKS', 52)
};

const HISTORY_FORMAT = 'lucid-history/1';
const OBJECTS_DIR = BACKUP_DIR ? path.join(BACKUP_DIR, 'objects') : null;
const MANIFESTS_DIR = BACKUP_DIR ? path.join(BACKUP_DIR, 'manifests') : null;
// 0000000042-20261209T153012345Z.json: revision, then the UTC time that state was
// written, to the millisecond. Only names of exactly these shapes are ever read,
// pruned or swept; nothing else under BACKUP_DIR is touched.
const MANIFEST_RE = /^(\d{10})-(\d{8}T\d{9}Z)\.json$/;
const OBJECT_RE = /^([0-9a-f]{64})\.json$/;
const TMP_RE = /\.tmp-\d+$/;
// The arrays a vault is made of. Each element becomes its own object; everything
// else at the top level (schemaVersion, kdf, authVerifier, writeAuth and anything a
// later release adds) travels together as one metadata object, because the key
// material must always be restored exactly as it was written.
const RECORD_LISTS = ['folders', 'notes', 'tags'];

// fs.mkdirSync(dir, { recursive: true }) never returns on a filesystem that answers
// ENOENT for a directory whose parent exists (procfs does this), and it runs on the
// event loop, so the whole server froze: no save, no read, no health check, and not
// even SIGTERM. Each missing level is created once here, and the first error ends
// the attempt and is reported as failed history.
function ensureDir(dir) {
  const missing = [];
  let d = path.resolve(dir);
  while (!fs.existsSync(d)) {
    missing.push(d);
    const parent = path.dirname(d);
    if (parent === d) break;
    d = parent;
  }
  for (const m of missing.reverse()) fs.mkdirSync(m);
}

function stampOf(date) {
  return date.toISOString().replace(/[-:.]/g, '');
}

function timeOfStamp(s) {
  return Date.parse(`${s.slice(0, 4)}-${s.slice(4, 6)}-${s.slice(6, 8)}T${s.slice(9, 11)}:${s.slice(11, 13)}:${s.slice(13, 15)}.${s.slice(15, 18)}Z`);
}

function sha256hex(text) {
  return crypto.createHash('sha256').update(text, 'utf8').digest('hex');
}

// Deterministic JSON: object keys sorted, values JSON.stringify would drop are
// dropped the same way. The same record always gives the same bytes, so its hash
// names it whichever client sent it and in whatever key order.
function canonical(value) {
  if (Array.isArray(value)) {
    return '[' + value.map(v => (v === undefined || typeof v === 'function') ? 'null' : canonical(v)).join(',') + ']';
  }
  if (value && typeof value === 'object') {
    return '{' + Object.keys(value).sort()
      .filter(k => value[k] !== undefined && typeof value[k] !== 'function')
      .map(k => JSON.stringify(k) + ':' + canonical(value[k]))
      .join(',') + '}';
  }
  return JSON.stringify(value);
}

// The identity of a whole vault state: the hash of its canonical form. It is the
// ETag of GET /api/store, the If-Match a save can be checked against, and what each
// manifest records so a reassembled state can be proven to be the one written.
function vaultHash(vault) {
  return sha256hex(canonical(vault));
}

// Same discipline as writeData: tmp, fsync, rename. A reader sees the old file or
// the whole new one, never part of one. `mode` is set when the file is created, so
// a file holding a secret is never readable by others, not even for a moment.
function writeFileAtomic(file, content, mode = 0o666) {
  const tmp = file + '.tmp-' + process.pid;
  let fd;
  try {
    fd = fs.openSync(tmp, 'w', mode);
    fs.writeFileSync(fd, content);
    fs.fsyncSync(fd);
    fs.closeSync(fd);
    fd = undefined;
    fs.renameSync(tmp, file);
  } catch (err) {
    if (fd !== undefined) { try { fs.closeSync(fd); } catch (e) {} }
    try { if (fs.existsSync(tmp)) fs.unlinkSync(tmp); } catch (e) {}
    throw err;
  }
}

// What this process knows about the history: every manifest still on disk (oldest
// first), the newest one (the live state), and how many manifests reference each
// object, so pruning can delete an object the moment nothing needs it.
const vaultHistory = { entries: [], head: null, refs: new Map(), sweepable: true };

function objectPath(hash) {
  return path.join(OBJECTS_DIR, hash.slice(0, 2), hash + '.json');
}

function readManifest(name) {
  return JSON.parse(fs.readFileSync(path.join(MANIFESTS_DIR, name), 'utf8'));
}

function manifestHashes(manifest) {
  const hashes = [manifest.meta];
  for (const list of Object.values(manifest.records || {})) hashes.push(...list);
  return hashes;
}

function putObject(value) {
  const bytes = canonical(value);
  const hash = sha256hex(bytes);
  const file = objectPath(hash);
  if (!fs.existsSync(file)) {
    ensureDir(path.dirname(file));
    writeFileAtomic(file, bytes);
  }
  return hash;
}

function loadObject(hash) {
  return JSON.parse(fs.readFileSync(objectPath(hash), 'utf8'));
}

// Reads the history from disk. Objects no manifest references are left behind by a
// crash between writing objects and writing their manifest, or between deleting a
// manifest and its objects; they are swept only when the server starts, because
// that is the one moment no save of this process can be between those two steps
// (the history command, run while the app is up, must never sweep). If any manifest
// cannot be read, nothing is swept: an object might belong to it.
function loadHistory({ sweep = false } = {}) {
  vaultHistory.entries = [];
  vaultHistory.head = null;
  vaultHistory.refs = new Map();
  vaultHistory.sweepable = true;
  if (!fs.existsSync(MANIFESTS_DIR)) return;

  for (const name of fs.readdirSync(MANIFESTS_DIR)) {
    const m = MANIFEST_RE.exec(name);
    if (!m) {
      if (TMP_RE.test(name)) { try { fs.unlinkSync(path.join(MANIFESTS_DIR, name)); } catch (e) {} }
      continue;
    }
    let manifest;
    try {
      manifest = readManifest(name);
      if (manifest.format !== HISTORY_FORMAT) throw new Error(`unknown format ${manifest.format}`);
    } catch (err) {
      console.error(`Vault history: cannot read ${name} (${err.message}); unreferenced objects will not be swept until it is.`);
      vaultHistory.sweepable = false;
      continue;
    }
    for (const h of manifestHashes(manifest)) vaultHistory.refs.set(h, (vaultHistory.refs.get(h) || 0) + 1);
    vaultHistory.entries.push({
      name,
      rev: Number(m[1]),
      t: timeOfStamp(m[2]),
      storeHash: manifest.storeSha256,
      commit: STATE_RE.test(manifest.commit || '') ? manifest.commit : null,
      parents: Array.isArray(manifest.parents) ? manifest.parents.filter(p => STATE_RE.test(p)) : null,
      mergeOf: Array.isArray(manifest.mergeOf) ? manifest.mergeOf : null,
      origin: typeof manifest.origin === 'string' ? manifest.origin : null
    });
  }
  vaultHistory.entries.sort((a, b) => a.rev - b.rev);
  // A manifest written before commits had names gets one made from its file name
  // and state, the same on every copy of that file, with the revision before it as
  // its parent.
  let previous = null;
  for (const e of vaultHistory.entries) {
    if (!e.commit) e.commit = sha256hex(`lucid-commit|legacy|${e.name}|${e.storeHash}`);
    if (!e.parents) e.parents = previous ? [previous.commit] : [];
    previous = e;
  }
  vaultHistory.head = vaultHistory.entries[vaultHistory.entries.length - 1] || null;
  lineageFromHistory();

  if (sweep && vaultHistory.sweepable && fs.existsSync(OBJECTS_DIR)) {
    for (const shard of fs.readdirSync(OBJECTS_DIR)) {
      if (!/^[0-9a-f]{2}$/.test(shard)) continue;
      const dir = path.join(OBJECTS_DIR, shard);
      for (const name of fs.readdirSync(dir)) {
        const o = OBJECT_RE.exec(name);
        const dead = o ? !vaultHistory.refs.has(o[1]) : TMP_RE.test(name);
        if (dead) { try { fs.unlinkSync(path.join(dir, name)); } catch (e) {} }
      }
    }
  }
}

// Generational retention over the manifests, then the objects only they referenced.
// The manifest goes first: a crash after it leaves only unreferenced objects, which
// the next start sweeps, never a manifest pointing at deleted objects.
function pruneHistory() {
  const now = Date.now();
  const newestFirst = [...vaultHistory.entries].sort((a, b) => b.t - a.t || b.rev - a.rev);
  const keep = new Set(newestFirst.slice(0, BACKUP_KEEP.recent).map(e => e.name));
  if (vaultHistory.head) keep.add(vaultHistory.head.name);
  // A replica keeps the last state it knows it shares with each peer: a merge after
  // the two were apart starts from it (see Replicas).
  for (const hash of pinnedStates()) {
    const e = newestFirst.find(x => x.storeHash === hash);
    if (e) keep.add(e.name);
  }
  const tiers = [
    [BACKUP_KEEP.hours, 3600e3],
    [BACKUP_KEEP.days, 86400e3],
    [BACKUP_KEEP.weeks, 7 * 86400e3]
  ];
  for (const [count, span] of tiers) {
    if (!count) continue;
    const buckets = new Set();
    for (const e of newestFirst) {
      if (now - e.t >= count * span) break; // newest first: everything after is older still
      const bucket = Math.floor(e.t / span);
      if (!buckets.has(bucket)) { // first seen in a bucket is that bucket's newest
        buckets.add(bucket);
        keep.add(e.name);
      }
    }
  }

  for (const e of vaultHistory.entries) {
    if (keep.has(e.name)) continue;
    const manifest = readManifest(e.name);
    fs.unlinkSync(path.join(MANIFESTS_DIR, e.name));
    offsiteForget('manifest', e.name, manifestHashes(manifest));
    for (const h of manifestHashes(manifest)) {
      const n = (vaultHistory.refs.get(h) || 0) - 1;
      if (n > 0) {
        vaultHistory.refs.set(h, n);
      } else {
        vaultHistory.refs.delete(h);
        try { fs.unlinkSync(objectPath(h)); } catch (err) {}
        offsiteForget('object', h);
      }
    }
  }
  vaultHistory.entries = vaultHistory.entries.filter(e => keep.has(e.name));
}

// Records a vault state as the new newest revision. Objects are written before the
// manifest that names them, so a manifest on disk never points at a missing object.
//
// Each revision is also a commit: a name of its own (commit), the commits it was
// made from (parents: the revision before it; the two heads it joins, for a merge),
// the state it was built on (parentHash), and the instance that wrote it (origin).
// A state's hash says what the vault holds; a commit says where in its story that
// is, which a state hash cannot: a restore, or a note created and then deleted,
// brings back an earlier state's exact hash. Replicas compare commits to tell
// whether one is behind the other (see Replicas). A replica taking another's
// revision keeps that revision's commit and parents, so both name it alike.
function commitVault(vault, source, writtenAt, extra = {}) {
  ensureDir(MANIFESTS_DIR);
  const meta = {};
  const records = {};
  for (const [key, value] of Object.entries(vault)) {
    if (RECORD_LISTS.includes(key) && Array.isArray(value)) records[key] = value.map(putObject);
    else meta[key] = value;
  }
  const head = vaultHistory.head;
  const storeSha256 = vaultHash(vault);
  const { commit: givenCommit, parents: givenParents, ...more } = extra;
  const parents = givenParents || (head ? [head.commit] : []);
  const commit = givenCommit || sha256hex(canonical({
    state: storeSha256,
    parents,
    origin: INSTANCE_ID,
    writtenAt: writtenAt.toISOString(),
    nonce: crypto.randomBytes(8).toString('hex')
  }));
  const manifest = {
    format: HISTORY_FORMAT,
    rev: (head ? head.rev : 0) + 1,
    parent: head ? head.rev : null,
    writtenAt: writtenAt.toISOString(),
    source,
    origin: INSTANCE_ID,
    commit,
    parents,
    parentHash: head ? head.storeHash : null,
    ...more,
    // A vault not set up yet: the starter notes a new install opens with. Such a
    // state is never restored, since that would leave the server without an owner,
    // and saying so here lets a list mark it without reading its records.
    ...(vault.authVerifier ? {} : { unclaimed: true }),
    storeSha256,
    meta: putObject(meta),
    records
  };
  const name = String(manifest.rev).padStart(10, '0') + '-' + stampOf(writtenAt) + '.json';
  writeFileAtomic(path.join(MANIFESTS_DIR, name), JSON.stringify(manifest, null, 2));

  for (const h of manifestHashes(manifest)) vaultHistory.refs.set(h, (vaultHistory.refs.get(h) || 0) + 1);
  const entry = {
    name,
    rev: manifest.rev,
    t: writtenAt.getTime(),
    storeHash: storeSha256,
    commit,
    parents,
    mergeOf: Array.isArray(more.mergeOf) ? more.mergeOf : null,
    origin: INSTANCE_ID
  };
  vaultHistory.entries.push(entry);
  vaultHistory.head = entry;
  lineageFromHistory([entry]);

  try {
    pruneHistory();
  } catch (err) {
    // The state is recorded; only the clean-up failed. History grows until the next
    // successful prune rather than the save being reported as unprotected.
    console.error('Vault history prune failed:', err.message);
  }
  scheduleOffsite();
  notifyPeers();
  return entry;
}

// Makes the newest recorded state the vault on disk. Normally it already is. When
// it is not, the file changed outside this process (the first start after an
// upgrade, a manual copy, an older release, the restore command): the history is
// re-read in case that other process recorded it, and if not, the state is
// recorded as an import, so it can be returned to like any other.
function syncHistory(vault, hash = vaultHash(vault)) {
  if (vaultHistory.head && vaultHistory.head.storeHash === hash) return;
  loadHistory();
  if (vaultHistory.head && vaultHistory.head.storeHash === hash) return;
  const writtenAt = fs.existsSync(DATA_FILE) ? fs.statSync(DATA_FILE).mtime : new Date();
  commitVault(vault, 'import', writtenAt);
}

// Rebuilds the vault exactly as it was at a revision, and proves it: the result must
// hash to what the manifest recorded, or it is refused.
function vaultAt(rev) {
  const entry = vaultHistory.entries.find(e => e.rev === rev);
  if (!entry) throw new Error(`Revision ${rev} is not in the history.`);
  const manifest = readManifest(entry.name);
  const vault = { ...loadObject(manifest.meta) };
  for (const [key, hashes] of Object.entries(manifest.records || {})) vault[key] = hashes.map(loadObject);
  if (vaultHash(vault) !== manifest.storeSha256) {
    throw new Error(`Revision ${rev} does not reassemble to the state that was recorded. Refusing to use it.`);
  }
  return { vault, manifest };
}

// Change lists. One vault state is turned into the next by a change list, and the
// same shape travels both ways: a browser sends one as a save (PATCH /api/store),
// and the server sends one to every other open tab when a save lands (GET
// /api/events). Per record list (folders, notes):
//
//   put     records that are new or changed, whole
//   remove  ids of records that are gone
//   order   every id in its new order, present only when the order changed
//
// tags is the whole tag library when it changed (its entries have no ids), and
// meta the vault's key metadata when that changed (a different vault restored).
// Records nobody touched are not in it at all, which is the point: the browser
// keeps a record's ciphertext for as long as its content is the same, so a change
// list carries what actually changed.
function listDelta(prevList, nextList) {
  const prev = prevList || [];
  const next = nextList || [];
  const prevBytes = new Map(prev.map(r => [r.id, canonical(r)]));
  const nextIds = next.map(r => r.id);
  const nextSet = new Set(nextIds);
  const d = {};
  const put = next.filter(r => prevBytes.get(r.id) !== canonical(r));
  const remove = prev.map(r => r.id).filter(id => !nextSet.has(id));
  if (put.length) d.put = put;
  if (remove.length) d.remove = remove;
  if (prev.length !== next.length || prev.some((r, i) => r.id !== nextIds[i])) d.order = nextIds;
  return Object.keys(d).length ? d : null;
}

function metaOf(vault) {
  const meta = {};
  for (const [key, value] of Object.entries(vault)) {
    if (!RECORD_LISTS.includes(key) && key !== 'writeAuth') meta[key] = value;
  }
  return meta;
}

function vaultDelta(prev, next) {
  const delta = {};
  for (const key of ['folders', 'notes']) {
    const d = listDelta(prev[key], next[key]);
    if (d) delta[key] = d;
  }
  if (canonical(prev.tags || []) !== canonical(next.tags || [])) delta.tags = next.tags || [];
  if (canonical(metaOf(prev)) !== canonical(metaOf(next))) delta.meta = metaOf(next);
  return delta;
}

// Applies one list's part of a change list. A record the order does not name is
// never dropped for that reason alone: only remove deletes. Such a record can only
// exist if the writer's view of the vault was incomplete, and it is kept on top,
// where anything new from elsewhere goes. app.js applyListDelta is the same
// function, so a browser rebuilding a state from a change list gets exactly what
// the server wrote.
function applyListDelta(list, d) {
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

// Live changes. Every open, unlocked tab holds one GET /api/events, an ordinary
// HTTP response that stays open (Server-Sent Events). Nothing is sent on it until
// the vault changes: when a save lands, the change list from the state before it
// to the state after it goes to every connected tab at once. There is no polling
// anywhere. The off-site backup status rides the same stream (sendBackupStatus):
// once when it opens, then whenever it changes. A tab that connects (or reconnects after sleep or a dropped network)
// names the last state it holds, and gets the one change list that brings it from
// there to now, built from the vault history; if that state is no longer in the
// history, it is told to read the whole vault instead.
//
// The only thing sent on a timer is a comment line every 25 s while a stream is
// open, because reverse proxies close a connection that stays silent too long. It
// carries no data and causes no work in the browser.
//
// What a stream carries is what GET /api/store serves: ciphertext, ids and
// timestamps. It is unauthenticated for the same reason that is (and because a
// browser's EventSource cannot send an Authorization header).
const liveStreams = new Set();
const KEEPALIVE_MS = 25000;
const STATE_RE = /^[0-9a-f]{64}$/;
let keepaliveTimer = null;

function sendChange(res, payloadText, id) {
  res.write(`id: ${id}\nevent: change\ndata: ${payloadText}\n\n`);
  res.locals.events++;
}

function broadcastChange(prev, prevHash, next, nextHash, rev) {
  if (!liveStreams.size || prevHash === nextHash) return;
  const text = JSON.stringify({ from: prevHash, to: nextHash, rev, ...vaultDelta(prev, next) });
  for (const res of liveStreams) sendChange(res, text, nextHash);
}

// The change list from a state a tab names to the vault as it is now, or null
// when the tab is already current.
function changesSince(since) {
  const current = readData();
  const hash = vaultHash(current);
  if (since === hash) return null;
  const head = vaultHistory.head;
  const rev = head && head.storeHash === hash ? head.rev : null;
  if (BACKUP_DIR && STATE_RE.test(since)) {
    for (let i = vaultHistory.entries.length - 1; i >= 0; i--) {
      const e = vaultHistory.entries[i];
      if (e.storeHash !== since) continue;
      try {
        return { from: since, to: hash, rev, ...vaultDelta(vaultAt(e.rev).vault, current) };
      } catch (err) {
        break; // unreadable or tampered: the tab reads the whole vault instead
      }
    }
  }
  return { from: since, to: hash, rev, full: true };
}

// Off-site backup. The vault history (BACKUP_DIR) sits on the same disk as the
// vault, so it undoes a bad save but does not survive losing the host. When an
// S3-compatible bucket is configured (Cloudflare R2, AWS S3, Backblaze B2, Wasabi,
// a self-hosted MinIO or Garage, ...), every state recorded in the history is
// copied there within seconds of the save, in the same layout:
//
//   <prefix>/objects/<ab>/<sha256>.json
//   <prefix>/manifests/<rev>-<time>.json
//
// Objects go first and the manifest last, so a manifest in the bucket never names
// a missing object. Every upload is write-once (If-None-Match: *) and carries its
// MD5, so nothing in the bucket is ever overwritten and a damaged upload is
// refused by the bucket itself. Retention follows the local history: a state
// pruned here is deleted there, and an object once no kept state needs it. A
// bucket lock (a retention rule set in the provider's console) refuses such
// deletions; those copies are then kept, which is what the lock is for.
//
// What leaves the host is what the history already holds: ciphertext, ids and
// timestamps. An unreachable bucket never stops a save: the copy catches up when
// the bucket is back, and the request log and the server panel say so meanwhile.
// `node server.js restore-remote` rebuilds the vault and its history on a new host
// from the bucket alone.
//
// The settings come from one of two places. The installer's (BACKUP_S3_* in the
// environment, from .env) win: they belong to whoever runs the host, and the
// server panel shows them as set by the installer. Otherwise the vault's owner can
// connect storage from the server panel, and the connection is kept in
// DATA_DIR/offsite.json, readable by the owner only.
const OFFSITE_FILE = path.join(DATA_DIR, 'offsite.json');

function offsiteSettings(values, source) {
  const endpoint = String(values.endpoint || '').trim().replace(/\/+$/, '');
  if (!endpoint) return null;
  return {
    endpoint,
    bucket: String(values.bucket || '').trim(),
    keyId: String(values.accessKeyId || '').trim(),
    secret: String(values.secretAccessKey || '').trim(),
    // Cloudflare R2 signs with "auto"; AWS needs the bucket's own region.
    region: String(values.region || '').trim() || 'auto',
    prefix: String(values.prefix || '').trim().replace(/^\/+|\/+$/g, '') || 'lucid',
    source
  };
}

function readOffsiteSettings() {
  const fromInstaller = offsiteSettings({
    endpoint: process.env.BACKUP_S3_ENDPOINT,
    bucket: process.env.BACKUP_S3_BUCKET,
    accessKeyId: process.env.BACKUP_S3_ACCESS_KEY_ID,
    secretAccessKey: process.env.BACKUP_S3_SECRET_ACCESS_KEY,
    region: process.env.BACKUP_S3_REGION,
    prefix: process.env.BACKUP_S3_PREFIX
  }, 'installer');
  if (fromInstaller) return fromInstaller;
  try {
    return offsiteSettings(JSON.parse(fs.readFileSync(OFFSITE_FILE, 'utf8')), 'app');
  } catch (err) {
    return null;
  }
}

let S3 = readOffsiteSettings();

// Settings the host's owner can leave in DATA_DIR/offsite.env, in the installer's
// .env format (BACKUP_S3_ENDPOINT=... and the rest, quoted or not), to fill the
// app's storage forms with. Nothing uses them until someone presses Connect or
// Find Backups, and the server tests them then, as it tests typed settings. The
// keys in the file never leave the server.
const OFFSITE_PRESET_FILE = path.join(DATA_DIR, 'offsite.env');
const PRESET_KEYS = {
  BACKUP_S3_ENDPOINT: 'endpoint',
  BACKUP_S3_BUCKET: 'bucket',
  BACKUP_S3_ACCESS_KEY_ID: 'accessKeyId',
  BACKUP_S3_SECRET_ACCESS_KEY: 'secretAccessKey',
  BACKUP_S3_REGION: 'region',
  BACKUP_S3_PREFIX: 'prefix'
};

function readOffsitePreset() {
  let text;
  try {
    text = fs.readFileSync(OFFSITE_PRESET_FILE, 'utf8');
  } catch (err) {
    return null;
  }
  const values = {};
  for (const line of text.split(/\r?\n/)) {
    const m = /^\s*(?:export\s+)?(BACKUP_S3_[A-Z_]+)\s*=\s*(.*?)\s*$/.exec(line);
    if (m && PRESET_KEYS[m[1]]) values[PRESET_KEYS[m[1]]] = m[2].replace(/^'(.*)'$|^"(.*)"$/, '$1$2');
  }
  return Object.keys(values).length ? values : null;
}

// The settings in use, named as the forms name them.
function settingsAsValues(s) {
  return { endpoint: s.endpoint, bucket: s.bucket, accessKeyId: s.keyId, secretAccessKey: s.secret, region: s.region, prefix: s.prefix };
}

// Why off-site backup cannot run with the settings given, or null when it can.
function s3SetupProblem() {
  if (!S3) return 'not configured';
  let url;
  try { url = new URL(S3.endpoint); } catch (e) { return `the endpoint is not a web address: ${S3.endpoint}`; }
  if (!/^https?:$/.test(url.protocol)) return 'the endpoint must start with https://';
  if (!S3.bucket) return 'the bucket name is empty';
  if (!S3.keyId || !S3.secret) return 'both the access key ID and the secret access key are needed';
  if (!BACKUP_DIR) return 'off-site backup copies the vault history, which is switched off (BACKUP_DIR=off)';
  return null;
}

const rfc3986 = s => encodeURIComponent(s).replace(/[!'()*]/g, c => '%' + c.charCodeAt(0).toString(16).toUpperCase());
const hmacSha256 = (key, data) => crypto.createHmac('sha256', key).update(data, 'utf8').digest();

// One request to the bucket, signed with AWS Signature Version 4, the scheme every
// S3-compatible service accepts. Path-style addressing: <endpoint>/<bucket>/<key>.
function s3Request(method, key, { body, query = {}, headers = {} } = {}) {
  const base = new URL(S3.endpoint);
  const path = base.pathname.replace(/\/+$/, '') + '/' + rfc3986(S3.bucket) +
    (key ? '/' + key.split('/').map(rfc3986).join('/') : '');
  const amzDate = new Date().toISOString().replace(/[-:]|\.\d{3}/g, '');
  const day = amzDate.slice(0, 8);
  const payloadHash = crypto.createHash('sha256').update(body === undefined ? '' : body).digest('hex');
  const queryString = Object.keys(query).sort()
    .map(k => rfc3986(k) + '=' + rfc3986(String(query[k]))).join('&');
  const signed = { host: base.host, 'x-amz-content-sha256': payloadHash, 'x-amz-date': amzDate };
  for (const [k, v] of Object.entries(headers)) signed[k.toLowerCase()] = String(v);
  const names = Object.keys(signed).sort();
  const canonicalRequest = [
    method, path, queryString,
    names.map(n => `${n}:${signed[n].trim()}\n`).join(''),
    names.join(';'), payloadHash
  ].join('\n');
  const scope = `${day}/${S3.region}/s3/aws4_request`;
  const stringToSign = ['AWS4-HMAC-SHA256', amzDate, scope,
    crypto.createHash('sha256').update(canonicalRequest).digest('hex')].join('\n');
  let signingKey = hmacSha256('AWS4' + S3.secret, day);
  for (const part of [S3.region, 's3', 'aws4_request']) signingKey = hmacSha256(signingKey, part);
  const signature = crypto.createHmac('sha256', signingKey).update(stringToSign).digest('hex');
  const { host, ...sent } = signed; // fetch sets Host itself, from the same URL
  sent.authorization = `AWS4-HMAC-SHA256 Credential=${S3.keyId}/${scope}, SignedHeaders=${names.join(';')}, Signature=${signature}`;
  return fetch(base.origin + path + (queryString ? '?' + queryString : ''), {
    method, headers: sent, body, signal: AbortSignal.timeout(30000)
  }).catch(err => {
    const why = (err.cause && (err.cause.code || err.cause.message)) || err.name || err.message;
    throw new Error(`${base.origin} could not be reached (${why})`);
  });
}

// "403 SignatureDoesNotMatch: ..." from an S3 error body, for the log and the CLI.
async function s3Failure(res) {
  const text = await res.text().catch(() => '');
  const code = (/<Code>([^<]*)<\/Code>/.exec(text) || [])[1];
  const message = (/<Message>([^<]*)<\/Message>/.exec(text) || [])[1];
  return `${res.status}${code ? ' ' + code : ''}${message ? ': ' + message : ''}`;
}

const xmlText = s => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"')
  .replace(/&apos;/g, "'").replace(/&amp;/g, '&');

async function s3List(prefix) {
  const keys = [];
  let token = null;
  do {
    const query = { 'list-type': '2', prefix };
    if (token) query['continuation-token'] = token;
    const res = await s3Request('GET', '', { query });
    if (!res.ok) throw new Error(`listing the bucket failed: ${await s3Failure(res)}`);
    const xml = await s3Body(res, 'the bucket listing', r => r.text());
    for (const m of xml.matchAll(/<Key>([^<]*)<\/Key>/g)) keys.push(xmlText(m[1]));
    token = /<IsTruncated>true<\/IsTruncated>/.test(xml)
      ? xmlText((/<NextContinuationToken>([^<]*)<\/NextContinuationToken>/.exec(xml) || [])[1] || '') || null
      : null;
  } while (token);
  return keys;
}

// Write-once upload. 'stored', or 'present' when that key was already there.
async function s3PutOnce(key, bytes) {
  const res = await s3Request('PUT', key, {
    body: bytes,
    headers: {
      'content-type': 'application/json',
      'content-md5': crypto.createHash('md5').update(bytes).digest('base64'),
      'if-none-match': '*'
    }
  });
  if (res.ok) { await res.arrayBuffer(); return 'stored'; }
  if (res.status === 412) { await res.arrayBuffer(); return 'present'; }
  throw new Error(`uploading ${key} failed: ${await s3Failure(res)}`);
}

async function s3Get(key) {
  const res = await s3Request('GET', key);
  if (res.status === 404) { await res.arrayBuffer(); return null; }
  if (!res.ok) throw new Error(`reading ${key} failed: ${await s3Failure(res)}`);
  return Buffer.from(await s3Body(res, key, r => r.arrayBuffer()));
}

// A download that breaks off before it is complete (a dropped connection, the
// 30-second limit) says so, instead of the bare "terminated" fetch reports.
async function s3Body(res, what, read) {
  try {
    return await read(res);
  } catch (err) {
    throw new Error(`reading ${what} broke off before it was complete (${err.name === 'TimeoutError' ? 'no answer within 30 s' : err.message}); try again`);
  }
}

// 'deleted', or 'kept' when the bucket refuses: a bucket lock (409 on Cloudflare
// R2) or a key that may write but not delete (403). Both are deliberate ways to
// stop a hacked host from wiping its own backups, so neither is an error.
async function s3Delete(key) {
  const res = await s3Request('DELETE', key);
  if (res.ok || res.status === 404) { await res.arrayBuffer(); return 'deleted'; }
  const why = await s3Failure(res);
  if (res.status === 409 || res.status === 403 || /ObjectLocked/i.test(why)) return 'kept';
  throw new Error(`deleting ${key} failed: ${why}`);
}

const offsiteKey = {
  object: hash => `${S3.prefix}/objects/${hash.slice(0, 2)}/${hash}.json`,
  manifest: name => `${S3.prefix}/manifests/${name}`,
  // Names the one vault whose backups live under this prefix, so a second vault
  // pointed at the same place is refused instead of mixed in.
  marker: () => `${S3.prefix}/vault.json`,
  // With replicas (PEERS), names the one instance whose backups live under this
  // prefix. Every replica holds the same vault, so the marker above lets them all
  // in; but each prunes by its own history, and two sharing one prefix would delete
  // records the other's states still need.
  instance: () => `${S3.prefix}/instance.json`
};

// The replica whose backups this prefix holds, or null when none has claimed it.
// With claim, an unclaimed prefix becomes this instance's (write-once, so two
// replicas starting together cannot both get it).
async function offsiteInstanceOwner(claim) {
  let there = await s3Get(offsiteKey.instance());
  if (!there && claim) {
    const mine = Buffer.from(JSON.stringify({ format: 'lucid-offsite-instance/1', instance: INSTANCE_ID }));
    there = await s3PutOnce(offsiteKey.instance(), mine) === 'stored' ? mine : await s3Get(offsiteKey.instance());
  }
  if (!there) return null;
  try {
    return String(JSON.parse(there.toString('utf8')).instance);
  } catch (err) {
    return '?';
  }
}

const replicaPrefixTaken = owner => `bucket ${S3.bucket} holds the backups of another LucID instance of this vault, "${owner}", under ${S3.prefix}/. ` +
  `Each replica prunes by its own history, so two sharing one folder would delete records the other still needs. ` +
  `Give each replica its own BACKUP_S3_PREFIX (or, if "${owner}" is this instance under its earlier name, set INSTANCE_ID=${owner}).`;

// A vault's identity off-site: a hash of its salt, which is random per vault and
// already public. Null until the vault has been set up (the seed has no salt), and
// nothing is uploaded before then.
function vaultIdentity() {
  try {
    return identityOf(readData());
  } catch (err) {
    return null;
  }
}

function identityOf(v) {
  return v && v.kdf && v.kdf.salt ? sha256hex('lucid-vault|' + v.kdf.salt) : null;
}

// What this process knows about the bucket, and the deletions retention still owes.
const offsite = {
  manifests: null, // names known to be in the bucket; null until listed
  objects: null, // hashes known to be in the bucket
  deletes: [], // { kind: 'manifest' | 'object', name, hashes? } in pruning order
  keptByLock: new Set(), // objects a locked manifest still needs: never deleted
  identity: null, // the vault identity confirmed against the bucket's marker
  claimed: null, // with replicas: this instance, once the prefix is confirmed as its own
  lastOk: null,
  lastError: null,
  failures: 0,
  running: false,
  again: false,
  timer: null
};

function logEvent(text) {
  const line = `${new Date().toISOString()} ${text}`;
  console.log(line);
  recentLog.push(line);
  if (recentLog.length > RECENT_LOG_MAX) recentLog.shift();
}

// Called by pruneHistory for each manifest and object it deletes locally.
function offsiteForget(kind, name, hashes) {
  if (S3) offsite.deletes.push({ kind, name, hashes });
}

// Saves arrive in bursts while typing; one copy run takes them all.
function scheduleOffsite(delayMs = 1500) {
  if (!S3 || s3SetupProblem() || offsite.timer || !offsiteEnabled) return;
  offsite.timer = setTimeout(() => {
    offsite.timer = null;
    runOffsite();
  }, delayMs);
  offsite.timer.unref();
}

// Only the long-running server copies; the operator commands never start a run.
let offsiteEnabled = false;

async function runOffsite() {
  if (offsite.running) { offsite.again = true; return; }
  offsite.running = true;
  const started = Date.now();
  let states = 0, records = 0, removed = 0, locked = 0;
  try {
    const identity = vaultIdentity();
    if (!identity) {
      // Not set up yet: there is nothing worth keeping, and nothing that says
      // whose backups these would be. The first save after setup starts the copy.
      offsite.running = false;
      return;
    }
    if (offsite.identity !== identity) {
      const marker = Buffer.from(JSON.stringify({ format: 'lucid-offsite/1', vault: identity }));
      let there = await s3Get(offsiteKey.marker());
      if (!there && await s3PutOnce(offsiteKey.marker(), marker) === 'stored') there = marker;
      if (!there) there = await s3Get(offsiteKey.marker());
      let theirs = null;
      try { theirs = JSON.parse(there.toString('utf8')).vault; } catch (err) {}
      if (theirs !== identity) {
        throw new Error(`bucket ${S3.bucket} holds the backups of a different vault under ${S3.prefix}/. Give this vault its own BACKUP_S3_PREFIX.`);
      }
      offsite.identity = identity;
    }
    if (REPLICAS && offsite.claimed !== INSTANCE_ID) {
      const owner = await offsiteInstanceOwner(true);
      if (owner !== INSTANCE_ID) throw new Error(replicaPrefixTaken(owner));
      offsite.claimed = INSTANCE_ID;
    }
    if (!offsite.manifests) {
      const name = k => k.slice(k.lastIndexOf('/') + 1);
      offsite.manifests = new Set((await s3List(`${S3.prefix}/manifests/`)).map(name).filter(n => MANIFEST_RE.test(n)));
      offsite.objects = new Set((await s3List(`${S3.prefix}/objects/`)).map(name)
        .map(n => (OBJECT_RE.exec(n) || [])[1]).filter(Boolean));
    }
    for (const e of [...vaultHistory.entries]) {
      if (offsite.manifests.has(e.name)) continue;
      let text;
      try { text = fs.readFileSync(path.join(MANIFESTS_DIR, e.name), 'utf8'); } catch (err) { continue; } // pruned meanwhile
      for (const h of manifestHashes(JSON.parse(text))) {
        if (offsite.objects.has(h)) continue;
        await s3PutOnce(offsiteKey.object(h), fs.readFileSync(objectPath(h)));
        offsite.objects.add(h);
        records++;
      }
      const bytes = Buffer.from(text);
      if (await s3PutOnce(offsiteKey.manifest(e.name), bytes) === 'present') {
        const there = await s3Get(offsiteKey.manifest(e.name));
        if (!there || !there.equals(bytes)) {
          throw new Error(`the bucket already holds a different ${e.name}, so another LucID vault is backing up to the same place. Give each vault its own BACKUP_S3_PREFIX.`);
        }
      }
      offsite.manifests.add(e.name);
      states++;
    }
    while (offsite.deletes.length) {
      const d = offsite.deletes[0];
      if (d.kind === 'object' && offsite.keptByLock.has(d.name)) {
        offsite.deletes.shift();
        continue;
      }
      const key = d.kind === 'manifest' ? offsiteKey.manifest(d.name) : offsiteKey.object(d.name);
      const result = await s3Delete(key);
      if (result === 'kept') {
        locked++;
        if (d.hashes) d.hashes.forEach(h => offsite.keptByLock.add(h));
      } else {
        removed++;
        (d.kind === 'manifest' ? offsite.manifests : offsite.objects).delete(d.name);
      }
      offsite.deletes.shift();
    }
    offsite.lastOk = new Date();
    offsite.lastError = null;
    offsite.failures = 0;
    if (states || removed || locked) {
      logEvent(`off-site backup ok: ${states} state(s) and ${records} record(s) copied, ${removed} removed by retention` +
        `${locked ? `, ${locked} kept because the bucket refuses deletion (a lock, or a key that may not delete)` : ''} (${Date.now() - started}ms)`);
    }
    broadcastBackupStatus(states);
  } catch (err) {
    offsite.failures++;
    offsite.lastError = err.message;
    offsite.manifests = null; // list again next time: the bucket may have changed
    const waitMs = Math.min(30000 * 2 ** (offsite.failures - 1), 15 * 60000);
    logEvent(`off-site backup FAILED: ${err.message}; retrying in ${Math.round(waitMs / 1000)} s`);
    offsite.running = false;
    broadcastBackupStatus();
    scheduleOffsite(waitMs);
    return;
  }
  offsite.running = false;
  if (offsite.again) {
    offsite.again = false;
    scheduleOffsite(0);
  }
}

// Where copies go, for the server panel: the bucket, the endpoint, the folder in the
// bucket, the region, and whether the installer or the app set it. Never the keys.
function offsiteTarget() {
  if (!S3) return null;
  let host = S3.endpoint;
  try { host = new URL(S3.endpoint).host; } catch (e) {}
  return { bucket: S3.bucket, endpoint: S3.endpoint, host, prefix: S3.prefix, region: S3.region, source: S3.source };
}

// For the server panel: where copies go and whether they are reaching it.
function offsiteStatus() {
  if (!S3) return { configured: false, target: null };
  const problem = s3SetupProblem();
  const behind = offsite.manifests
    ? vaultHistory.entries.filter(e => !offsite.manifests.has(e.name)).length
    : null;
  return {
    configured: !problem,
    problem,
    target: offsiteTarget(),
    lastOk: offsite.lastOk ? offsite.lastOk.toISOString() : null,
    lastError: offsite.lastError,
    // Why it is not working, in the app's words (offsiteReason).
    reason: problem ? `Settings incomplete: ${problem}` : offsite.lastError ? offsiteReason(offsite.lastError) : null,
    behind
  };
}

// Off-site health on the live stream: sent to a tab when its stream opens, and to
// every tab when it changes (a copy run ends, storage is connected or
// disconnected). copied is how many states the run that just ended copied, so a
// tab can mark the moment a copy lands. No id: it is not a vault change, and must
// not move the state a reconnecting tab names.
function sendBackupStatus(res, copied = 0) {
  res.write(`event: backup\ndata: ${JSON.stringify({ ...offsiteStatus(), copied })}\n\n`);
}

function broadcastBackupStatus(copied = 0) {
  for (const res of liveStreams) sendBackupStatus(res, copied);
}

const sleepMs = ms => new Promise(resolve => setTimeout(resolve, ms));

// Settings change only between copy runs: a run in progress finishes first.
async function waitForOffsiteIdle() {
  if (offsite.timer) {
    clearTimeout(offsite.timer);
    offsite.timer = null;
  }
  for (let i = 0; i < 300 && offsite.running; i++) await sleepMs(100);
}

// Switches to other settings (or none) and starts afresh: what the bucket holds is
// listed again before anything is copied.
function useOffsiteSettings(next) {
  S3 = next;
  Object.assign(offsite, {
    manifests: null, objects: null, deletes: [], keptByLock: new Set(), identity: null, claimed: null,
    lastOk: null, lastError: null, failures: 0, again: false
  });
  if (S3 && !s3SetupProblem()) {
    offsiteEnabled = true;
    scheduleOffsite(0);
  }
  broadcastBackupStatus();
}

// Writes, reads back and removes a test object: proof the settings work.
async function checkBucket() {
  const problem = s3SetupProblem();
  if (problem) return { ok: false, message: `Off-site backup: ${problem}.`, reason: `Settings incomplete: ${problem}` };
  const key = `${S3.prefix}/lucid-check-${crypto.randomBytes(6).toString('hex')}.json`;
  const bytes = Buffer.from(JSON.stringify({ check: 'LucID off-site backup test', at: new Date().toISOString() }));
  try {
    await s3PutOnce(key, bytes);
    const back = await s3Get(key);
    if (!back || !back.equals(bytes)) throw new Error('the test object did not read back exactly as written');
    const removed = await s3Delete(key);
    return {
      ok: true,
      message: `Off-site backup works: wrote, read back and ${removed === 'kept'
        ? 'tried to remove a test object (the bucket refuses deletion, by a lock or by the key\'s permissions, which protects your backups; the test object stays)'
        : 'removed a test object'} in bucket ${S3.bucket}, under ${S3.prefix}/.`
    };
  } catch (err) {
    return {
      ok: false,
      message: `Off-site backup does not work yet: ${err.message}`,
      hint: offsiteHint(err.message),
      reason: offsiteReason(err.message)
    };
  }
}

// When this vault is set up and the place already holds another vault's backups.
async function markerConflict() {
  const identity = vaultIdentity();
  if (!identity) return null;
  const there = await s3Get(offsiteKey.marker());
  if (!there) return null;
  let theirs = null;
  try { theirs = JSON.parse(there.toString('utf8')).vault; } catch (err) {}
  if (theirs !== identity) return `Folder taken: ${S3.prefix}/ in ${S3.bucket} holds another vault's backups`;
  if (REPLICAS) {
    const owner = await offsiteInstanceOwner(false);
    if (owner && owner !== INSTANCE_ID) return `Folder taken: ${S3.prefix}/ in ${S3.bucket} holds another replica's backups (${owner})`;
  }
  return null;
}

async function remoteManifestNames() {
  return (await s3List(`${S3.prefix}/manifests/`))
    .map(k => k.slice(k.lastIndexOf('/') + 1))
    .filter(n => MANIFEST_RE.test(n))
    .sort();
}

// Brings every state the bucket holds onto this host, with the records they need,
// each record checked against the hash it is named by. Throws, before anything is
// written, when this host's own history disagrees: a different state under the
// same name, or the same revision number for a different state.
async function pullOffsiteHistory(names, warn) {
  ensureDir(MANIFESTS_DIR);
  const localByRev = new Map(vaultHistory.entries.map(e => [e.rev, e.name]));
  for (const name of names) {
    const rev = Number(MANIFEST_RE.exec(name)[1]);
    if (localByRev.has(rev) && localByRev.get(rev) !== name) {
      throw new Error(`This host's own history already has a revision ${rev} that is not the bucket's. Restore into an empty data directory, or move ${BACKUP_DIR} aside first.`);
    }
  }
  let states = 0, records = 0;
  for (const name of names) {
    const bytes = await s3Get(offsiteKey.manifest(name));
    if (!bytes) continue;
    const local = path.join(MANIFESTS_DIR, name);
    if (fs.existsSync(local)) {
      if (!fs.readFileSync(local).equals(bytes)) {
        throw new Error(`This host's own history already has a different ${name}. Restore into an empty data directory, or move ${BACKUP_DIR} aside first.`);
      }
      continue;
    }
    let manifest;
    try {
      manifest = JSON.parse(bytes.toString('utf8'));
      if (manifest.format !== HISTORY_FORMAT) throw new Error('unknown format');
    } catch (err) {
      warn(`Skipping ${name} from the bucket: not a readable state.`);
      continue;
    }
    for (const h of manifestHashes(manifest)) {
      if (fs.existsSync(objectPath(h))) continue;
      const obj = await s3Get(offsiteKey.object(h));
      if (!obj) continue; // a state missing a record is refused when it is the one restored
      if (crypto.createHash('sha256').update(obj).digest('hex') !== h) {
        warn(`The record ${h} in the bucket does not match its own hash; it is not used.`);
        continue;
      }
      ensureDir(path.dirname(objectPath(h)));
      writeFileAtomic(objectPath(h), obj);
      records++;
    }
    writeFileAtomic(local, bytes);
    states++;
  }
  return { states, records };
}

// Makes a recorded state the live vault, after recording the vault it replaces,
// and sends the change to every open tab. Throws, before writing anything, when
// the state does not reassemble exactly.
function restoreState(rev) {
  const { vault } = vaultAt(rev);
  if (!vault.authVerifier) {
    throw new Error(`Revision ${rev} is the starter vault from before this vault was set up. Restoring it would leave the server without an owner, so it is not restored.`);
  }
  const live = readLiveForRestore();
  const liveHash = live ? vaultHash(live) : null;
  // The vault being replaced is recorded first, so the restore can be undone. One
  // never set up holds nothing of anyone's and is not recorded: on a new install it
  // would otherwise enter the restored vault's history, and its bucket.
  if (live && live.authVerifier) syncHistory(live, liveHash);
  writeData(vault);
  const entry = commitVault(vault, 'restore', new Date(), { restoredFrom: rev });
  if (live) broadcastChange(live, liveHash, vault, vaultHash(vault), entry.rev);
  return entry;
}

const restoreFailure = (rev, err) => (err.code === 'ENOENT'
  ? `Revision ${rev} cannot be restored: a record it needs is missing from the bucket or damaged there. Nothing was changed. Try an older revision.`
  : `${err.message.replace(/\.?$/, '.')} Nothing was changed.`);

async function mapLimit(items, limit, fn) {
  const out = new Array(items.length);
  let next = 0;
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (next < items.length) {
      const i = next++;
      out[i] = await fn(items[i]);
    }
  }));
  return out;
}

// Replicas. Two or more LucID instances, each with its own data directory, can hold
// the same vault and keep each other up to date, server to server: one at home and
// one on a rented server, say, with a gateway in front sending browsers to whichever
// answers. Each keeps working on its own while it cannot reach the others, and they
// heal by themselves when they can again. PEERS names the others (their base URLs as
// this server reaches them), PEER_TOKEN is a secret they all share, and INSTANCE_ID
// names this one (the host name by default). Without PEERS none of this runs, and
// none of its routes exist.
//
// What moves between replicas is the vault history: manifests and objects, the same
// ciphertext store.json holds. Every PULL_EVERY_MS, and at once when a peer says it
// has written something, each replica asks every peer for its newest commit (see
// commitVault) and compares it with its own:
//
//   the same commit, or one this replica      nothing to do: the peer is behind and
//   has already passed                        takes this replica's on its own pull
//   one that follows from this replica's      taken as it is, under the same commit
//   head (a fast-forward)                     and with the same state hash
//   both wrote while apart                    merged, record by record, against the
//                                             newest commit both have
//
// The merge works on ciphertext, so no replica ever reads a note, and it is
// deterministic: two replicas merging the same two commits at the same moment write
// the same vault under the same commit, and from then on agree. Per folder or note
// (by id), against the common state:
//
//   changed on one side only                  that side's
//   changed the same way on both              kept once
//   deleted on one side, untouched on the     deleted
//   other
//   deleted on one side, changed on the       the change wins, as in the browser:
//   other                                     losing an edit is worse than undoing a
//                                             delete
//   a note changed differently on both        the version with the later updatedAt
//                                             wins and carries the other's title and
//                                             text as conflictRemote, which the
//                                             browser shows as a conflict to choose
//                                             from; when the winner carries a
//                                             conflict already, the other version is
//                                             kept in the history only
//   a folder changed differently on both      the one whose bytes hash higher; the
//                                             other is kept in the history
//
// The tag library merges as a set the same way. The key metadata (kdf, passphrase
// check, write check) must be the same on both sides; when it is not, nothing is
// merged, and the log and the server panel say so.
//
// A browser cannot tell an older vault from a newer one: on a refused save or a
// change it cannot apply it reads the whole vault and merges it into what it holds,
// and a record missing from what the server sent, and untouched in the tab, is taken
// as deleted elsewhere. A replica must therefore never answer a tab with a state
// older than the one the tab holds. A save naming a state this replica has never
// held (its lineage, below, does not have it) first pulls from every peer, for at
// most CATCH_UP_MS. Known by then, the save goes on as usual (412 if the state is
// older than the head). Still unknown while some peer could not be asked, it is
// refused with 503 NOT_CAUGHT_UP: the browser keeps its changes and tries again.
// Unknown although every peer answered, no replica has it (a tab older than any
// lineage reaches back), and the save is answered as a single server answers it.
// The change stream does the same with the state a tab names when it connects.
// docs/multi-instance/replicas.md has the rest, including what this cannot cover.
const PEERS = (process.env.PEERS || '').split(',').map(s => s.trim().replace(/\/+$/, '')).filter(Boolean);
const REPLICAS = PEERS.length > 0;
const PEER_TOKEN = process.env.PEER_TOKEN || '';
const INSTANCE_ID_GIVEN = (process.env.INSTANCE_ID || '').trim();
const INSTANCE_ID = INSTANCE_ID_GIVEN || os.hostname();
const REPLICA_FORMAT = 'lucid-replica/1';
const PULL_EVERY_MS = 5000;
const CATCH_UP_MS = 3000;
const PEER_TIMEOUT_MS = 5000;
const NOTIFY_TIMEOUT_MS = 2000;
const OBJECTS_TIMEOUT_MS = 30000;
const PAGE_SIZE = 500;
const MAX_PAGES = 200;
const OBJECT_BATCH = 200;
const LINEAGE_KEEP = 50000;
const LINEAGE_FILE = BACKUP_DIR ? path.join(BACKUP_DIR, 'lineage.jsonl') : null;
const PINS_FILE = BACKUP_DIR ? path.join(BACKUP_DIR, 'replicas.json') : null;
const PEER_TOKEN_HASH = crypto.createHash('sha256').update(PEER_TOKEN, 'utf8').digest();
const isHash = v => typeof v === 'string' && STATE_RE.test(v);

// Why this server cannot run as a replica with the settings given, or null.
function replicaConfigProblem() {
  if (!PEER_TOKEN) return 'PEERS is set but PEER_TOKEN is not: every replica needs the same shared secret.';
  if (PEER_TOKEN.length < 16) return 'PEER_TOKEN is shorter than 16 characters: use a long random secret (openssl rand -hex 32).';
  if (!BACKUP_DIR) return 'replicas copy the vault history to each other, and it is switched off (BACKUP_DIR=off).';
  for (const url of PEERS) {
    let u;
    try { u = new URL(url); } catch (err) { return `PEERS holds ${url}, which is not a web address.`; }
    if (!/^https?:$/.test(u.protocol)) return `PEERS holds ${url}: a peer's address starts with http:// or https://.`;
  }
  return null;
}

const replicas = {
  started: false,
  timer: null,
  pins: {}, // peer URL -> the newest state known to be on both sides
  pinsLoaded: false,
  lastMergeAt: null,
  peers: PEERS.map(url => ({
    url,
    running: null, // the pull in progress
    again: false, // asked for again while one was in progress
    result: null, // { startedAt, ok } of the last pull that ended
    reachable: null,
    lastPullAt: null,
    lastOkAt: null,
    lastError: null,
    problem: null, // why its vault is not being taken, when it answers but cannot be
    theirs: null, // what it said about itself last
    lastMergeAt: null,
    lastAdoptAt: null
  }))
};

// The lineage: every commit this replica's head descends from, back to LINEAGE_KEEP
// commits, each with its parents and its state hash. The manifests cannot serve for
// it, because retention deletes them; this is one short line per commit in
// BACKUP_DIR/lineage.jsonl, kept by replicas only. It holds this replica's own
// commits and the ones it took or merged from a peer, and nothing else, so every
// state it names is one the head has come through: older than the head, or the head.
const lineage = { loaded: false, byCommit: new Map(), order: [], states: new Map() };

function lineageAdd(e, persist = true) {
  if (lineage.byCommit.has(e.c)) return false;
  const entry = { c: e.c, s: e.s, p: e.p, t: e.t || null, o: e.o || null };
  if (Array.isArray(e.m) && e.m.every(isHash)) entry.m = e.m;
  lineage.byCommit.set(entry.c, entry);
  lineage.order.push(entry);
  lineage.states.set(entry.s, (lineage.states.get(entry.s) || 0) + 1);
  if (persist) {
    // Not fsynced: a line lost in a crash is rebuilt from its manifest, or fetched
    // from the peer again.
    ensureDir(BACKUP_DIR);
    fs.appendFileSync(LINEAGE_FILE, JSON.stringify(entry) + '\n');
    if (lineage.order.length > LINEAGE_KEEP * 1.25) lineageCompact();
  }
  return true;
}

function lineageCompact() {
  lineage.order = lineage.order.slice(-LINEAGE_KEEP);
  lineage.byCommit = new Map(lineage.order.map(e => [e.c, e]));
  lineage.states = new Map();
  for (const e of lineage.order) lineage.states.set(e.s, (lineage.states.get(e.s) || 0) + 1);
  writeFileAtomic(LINEAGE_FILE, lineage.order.map(e => JSON.stringify(e) + '\n').join(''));
}

// Commits the history holds and the lineage does not: written before this server
// ran as a replica, or a line lost in a crash.
function lineageFromHistory(entries = vaultHistory.entries) {
  if (!lineage.loaded) return;
  for (const e of entries) {
    if (!isHash(e.commit) || !isHash(e.storeHash)) continue;
    lineageAdd({ c: e.commit, s: e.storeHash, p: e.parents || [], t: new Date(e.t).toISOString(), o: e.origin, m: e.mergeOf });
  }
}

function lineageLoad() {
  Object.assign(lineage, { loaded: false, byCommit: new Map(), order: [], states: new Map() });
  let text = '';
  try {
    text = fs.readFileSync(LINEAGE_FILE, 'utf8');
  } catch (err) {
    if (err.code !== 'ENOENT') console.error(`Replicas: cannot read ${LINEAGE_FILE} (${err.message}); rebuilding it from the history.`);
  }
  for (const line of text.split('\n')) {
    if (!line.trim()) continue;
    let e;
    try { e = JSON.parse(line); } catch (err) { continue; } // a line cut short by a crash
    if (e && isHash(e.c) && isHash(e.s) && Array.isArray(e.p) && e.p.every(isHash)) lineageAdd(e, false);
  }
  lineage.loaded = true;
  lineageFromHistory();
  if (lineage.order.length > LINEAGE_KEEP) lineageCompact();
}

// Whether this replica has ever held the state a browser names.
function stateKnown(hash) {
  return lineage.states.has(hash);
}

// Whether `ancestor` is `from` or one of the commits it descends from.
function lineageReaches(from, ancestor) {
  const stack = [from];
  const seen = new Set();
  while (stack.length) {
    const c = stack.pop();
    if (c === ancestor) return true;
    if (seen.has(c)) continue;
    seen.add(c);
    const e = lineage.byCommit.get(c);
    if (e) for (const p of e.p) stack.push(p);
  }
  return false;
}

// Per peer, the newest state this replica knows both hold. Retention keeps it
// (pruneHistory), so after any time apart the two still have the state a merge
// starts from. Kept in BACKUP_DIR/replicas.json, so a restart during a partition
// does not lose it.
function loadPins() {
  replicas.pinsLoaded = true;
  try {
    const saved = JSON.parse(fs.readFileSync(PINS_FILE, 'utf8'));
    for (const [url, hash] of Object.entries((saved && saved.pins) || {})) {
      if (PEERS.includes(url) && isHash(hash)) replicas.pins[url] = hash;
    }
  } catch (err) {
    // None yet.
  }
}

function pinnedStates() {
  if (!REPLICAS || !PINS_FILE) return [];
  if (!replicas.pinsLoaded) loadPins();
  return [...new Set(Object.values(replicas.pins))];
}

function setPin(peer, hash) {
  if (replicas.pins[peer.url] === hash || !vaultHistory.entries.some(e => e.storeHash === hash)) return;
  replicas.pins[peer.url] = hash;
  try {
    ensureDir(BACKUP_DIR);
    writeFileAtomic(PINS_FILE, JSON.stringify({ format: 'lucid-replica-pins/1', pins: replicas.pins }, null, 2) + '\n');
  } catch (err) {
    console.error(`Replicas: cannot write ${PINS_FILE}: ${err.message}`);
  }
}

// The vault on disk, summed up for the peers that ask every few seconds: read again
// only when the file has changed.
let liveCache = null;
function liveSummary() {
  let st;
  try { st = fs.statSync(DATA_FILE); } catch (err) { return null; }
  if (liveCache && liveCache.ino === st.ino && liveCache.mtimeMs === st.mtimeMs && liveCache.size === st.size) return liveCache;
  const vault = readLiveForRestore();
  if (!vault) return null;
  liveCache = { ino: st.ino, mtimeMs: st.mtimeMs, size: st.size, hash: vaultHash(vault), identity: identityOf(vault), claimed: !!vault.authVerifier };
  return liveCache;
}

class PeerUnreachable extends Error {}

function peerName(peer) {
  return peer.theirs && peer.theirs.instance ? `${peer.theirs.instance} (${peer.url})` : peer.url;
}

async function peerRequest(peer, route, { method = 'GET', body, timeoutMs = PEER_TIMEOUT_MS } = {}) {
  const headers = { authorization: `Bearer ${PEER_TOKEN}` };
  if (body !== undefined) headers['content-type'] = 'application/json';
  try {
    return await fetch(peer.url + route, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: AbortSignal.timeout(timeoutMs)
    });
  } catch (err) {
    const why = err.name === 'TimeoutError'
      ? `no answer within ${timeoutMs / 1000} s`
      : (err.cause && (err.cause.code || err.cause.message)) || err.name || err.message;
    throw new PeerUnreachable(`${peer.url} could not be reached (${why})`);
  }
}

async function peerJson(peer, route, options) {
  const res = await peerRequest(peer, route, options);
  if (!res.ok) {
    await res.arrayBuffer().catch(() => {});
    throw new Error(res.status === 401
      ? `${peer.url} refused this instance's PEER_TOKEN`
      : `${peer.url}${route.split('?')[0]} answered ${res.status}`);
  }
  try {
    return await res.json();
  } catch (err) {
    throw new PeerUnreachable(`${peer.url} broke off its answer (${err.name === 'TimeoutError' ? 'too slow' : err.message})`);
  }
}

// A commit as a peer lists it, in the lineage's shape, or null when it is not one.
function lineageEntryOf(e) {
  if (!e || !isHash(e.commit) || !isHash(e.storeSha256) || !Array.isArray(e.parents)) return null;
  if (e.parents.length > 8 || !e.parents.every(isHash)) return null;
  return {
    c: e.commit,
    s: e.storeSha256,
    p: e.parents,
    t: typeof e.writtenAt === 'string' ? e.writtenAt.slice(0, 40) : null,
    o: typeof e.origin === 'string' ? e.origin.slice(0, 200) : null,
    m: Array.isArray(e.mergeOf) && e.mergeOf.length === 2 && e.mergeOf.every(isHash) ? e.mergeOf : undefined
  };
}

// Walks back from a peer's head through the commits it listed until each path
// reaches a commit this replica has. chain: the commits it lacks; frontier: where
// the paths enter its own lineage; missing: commits neither side could describe.
function walkTheirs(head, theirs) {
  const chain = [];
  const frontier = new Set();
  const missing = new Set();
  const seen = new Set();
  const stack = [head];
  while (stack.length) {
    const c = stack.pop();
    if (seen.has(c)) continue;
    seen.add(c);
    if (lineage.byCommit.has(c)) {
      frontier.add(c);
      continue;
    }
    const e = theirs.get(c);
    if (!e) {
      missing.add(c);
      continue;
    }
    chain.push(e);
    for (const p of e.p) stack.push(p);
  }
  return { chain, frontier, missing };
}

// A peer's lineage, newest first, a page at a time, until every path back from its
// head reaches a commit this replica has (or the peer has no more to list).
async function collectTheirs(peer, head) {
  const theirs = new Map();
  let before = null;
  for (let page = 0; page < MAX_PAGES; page++) {
    const got = await peerJson(peer, `/api/peer/state?limit=${PAGE_SIZE}${before === null ? '' : `&before=${before}`}`);
    for (const raw of Array.isArray(got.entries) ? got.entries : []) {
      const e = lineageEntryOf(raw);
      if (e) theirs.set(e.c, e);
    }
    if (!walkTheirs(head, theirs).missing.size || !Number.isInteger(got.next)) break;
    before = got.next;
  }
  return theirs;
}

// Adds a peer's commits to the lineage, each after its parents.
function lineageImport(chain) {
  const byCommit = new Map(chain.map(e => [e.c, e]));
  const done = new Set();
  for (const start of chain) {
    if (done.has(start.c)) continue;
    const stack = [[start, 0]];
    const onStack = new Set([start.c]);
    while (stack.length) {
      const top = stack[stack.length - 1];
      const e = top[0];
      if (top[1] < e.p.length) {
        const parent = byCommit.get(e.p[top[1]++]);
        if (parent && !done.has(parent.c) && !onStack.has(parent.c)) {
          stack.push([parent, 0]);
          onStack.add(parent.c);
        }
        continue;
      }
      stack.pop();
      onStack.delete(e.c);
      done.add(e.c);
      lineageAdd(e);
    }
  }
}

// The commit a merge starts from: of the commits both sides have where the peer's
// history enters this one's, those no other of them descends from, and of those
// the highest name. Both replicas see the same commits, so both choose the same.
function pickBase(frontier) {
  const candidates = [...frontier];
  const newest = candidates.filter(f => !candidates.some(g => g !== f && lineageReaches(g, f))).sort();
  return newest.length ? newest[newest.length - 1] : null;
}

// A state this replica's history holds, rebuilt and checked, or null.
function localVault(hash) {
  for (let i = vaultHistory.entries.length - 1; i >= 0; i--) {
    if (vaultHistory.entries[i].storeHash !== hash) continue;
    try {
      return vaultAt(vaultHistory.entries[i].rev).vault;
    } catch (err) {
      return null;
    }
  }
  return null;
}

// A state from a peer: its manifest, then only the records this replica does not
// have, each checked against the hash it is named by, and the whole checked against
// the state's own hash. Held in memory; commitVault stores the records with the
// manifest that names them.
async function fetchPeerVault(peer, hash) {
  const local = localVault(hash);
  if (local) return local;
  const manifest = await peerJson(peer, `/api/peer/manifest-for/${hash}`);
  if (!manifest || manifest.format !== HISTORY_FORMAT || manifest.storeSha256 !== hash || !isHash(manifest.meta)) {
    throw new Error(`${peer.url} sent a manifest that is not the state asked for`);
  }
  const lists = Object.entries(manifest.records || {});
  if (lists.some(([key, hashes]) => !RECORD_LISTS.includes(key) || !Array.isArray(hashes) || !hashes.every(isHash))) {
    throw new Error(`${peer.url} sent a manifest this version cannot read`);
  }
  const texts = new Map();
  const missing = [];
  for (const h of new Set(manifestHashes(manifest))) {
    try {
      const text = fs.readFileSync(objectPath(h), 'utf8');
      if (sha256hex(text) === h) {
        texts.set(h, text);
        continue;
      }
    } catch (err) {
      // Not here: asked for below.
    }
    missing.push(h);
  }
  for (let i = 0; i < missing.length; i += OBJECT_BATCH) {
    const batch = missing.slice(i, i + OBJECT_BATCH);
    const got = await peerJson(peer, '/api/peer/objects', { method: 'POST', body: { hashes: batch }, timeoutMs: OBJECTS_TIMEOUT_MS });
    for (const h of batch) {
      const text = got && got.objects ? got.objects[h] : undefined;
      if (typeof text !== 'string' || sha256hex(text) !== h) {
        throw new Error(`${peer.url} could not send the record ${h.slice(0, 12)} of the state asked for`);
      }
      texts.set(h, text);
    }
  }
  const vault = { ...JSON.parse(texts.get(manifest.meta)) };
  for (const [key, hashes] of lists) vault[key] = hashes.map(h => JSON.parse(texts.get(h)));
  if (vaultHash(vault) !== hash) throw new Error(`the state from ${peer.url} does not reassemble to ${hash.slice(0, 12)}; not used`);
  return vault;
}

// Why a peer's vault cannot be taken, or null.
function vaultProblem(v) {
  if (!v || typeof v !== 'object' || Array.isArray(v)) return 'not a vault';
  if (!v.authVerifier) return 'not set up';
  if (!Array.isArray(v.folders) || !v.folders.every(wellFormed)) return 'malformed folders';
  if (!Array.isArray(v.notes) || !v.notes.every(wellFormed)) return 'malformed notes';
  if (v.tags !== undefined && (!Array.isArray(v.tags) || !v.tags.every(t => typeof t === 'string'))) return 'malformed tag library';
  return null;
}

// The three-way merge (see Replicas above). Symmetric by construction: nothing in it
// depends on which side is this replica's. The side whose state hash is higher
// gives the order; records only the other side has go on top, where the browser
// puts records new from elsewhere.
const EMPTY_VAULT = { folders: [], notes: [], tags: [] };
const asList = v => (Array.isArray(v) ? v : []);
const recordHash = r => sha256hex(canonical(r));

function vaultMetaAll(v) {
  const meta = {};
  for (const [key, value] of Object.entries(v)) if (!RECORD_LISTS.includes(key)) meta[key] = value;
  return meta;
}

// Of two versions of one note, [winner, loser]: the later updatedAt, then the
// higher hash. updatedAt is plaintext and ISO 8601, so it compares as text.
function laterNote(a, b) {
  const ta = typeof a.updatedAt === 'string' ? a.updatedAt : '';
  const tb = typeof b.updatedAt === 'string' ? b.updatedAt : '';
  if (ta !== tb) return ta > tb ? [a, b] : [b, a];
  return recordHash(a) > recordHash(b) ? [a, b] : [b, a];
}

function mergeRecordList(key, base, primary, secondary) {
  const bytes = r => (r === undefined ? null : canonical(r));
  const b = new Map(base.map(r => [r.id, r]));
  const p = new Map(primary.map(r => [r.id, r]));
  const s = new Map(secondary.map(r => [r.id, r]));
  let conflicts = 0;
  const decide = id => {
    const rp = p.get(id);
    const rs = s.get(id);
    const cb = bytes(b.get(id));
    const cp = bytes(rp);
    const cs = bytes(rs);
    if (cp === cs) return rp;
    if (cp === cb) return rs;
    if (cs === cb) return rp;
    if (rp === undefined) return rs;
    if (rs === undefined) return rp;
    conflicts++;
    if (key !== 'notes') return recordHash(rp) > recordHash(rs) ? rp : rs;
    const [winner, loser] = laterNote(rp, rs);
    if (winner.conflict !== undefined || winner.conflictRemote !== undefined) return winner;
    return { ...winner, conflictRemote: { title: loser.title, content: loser.content, updatedAt: loser.updatedAt } };
  };
  const list = [];
  const seen = new Set();
  const take = id => {
    if (seen.has(id)) return;
    seen.add(id);
    const r = decide(id);
    if (r !== undefined) list.push(r);
  };
  for (const r of secondary) if (!p.has(r.id)) take(r.id);
  for (const r of primary) take(r.id);
  return { list, conflicts };
}

function mergeTagLibrary(base, primary, secondary) {
  const b = new Set(base);
  const p = new Set(primary);
  const s = new Set(secondary);
  const out = [];
  const seen = new Set();
  for (const t of [...primary, ...secondary]) {
    if (typeof t !== 'string' || seen.has(t)) continue;
    seen.add(t);
    // Kept when it is new on either side, or still on both; gone when either side
    // removed a tag both started with.
    if (!b.has(t) || (p.has(t) && s.has(t))) out.push(t);
  }
  return out;
}

function mergeVaults(base, ours, theirs, oursHash, theirsHash) {
  const meta = vaultMetaAll(ours);
  if (canonical(meta) !== canonical(vaultMetaAll(theirs))) {
    return { refused: 'it holds this vault with different key metadata (kdf, passphrase check or write check), so the two are not merged' };
  }
  const [primary, secondary] = oursHash > theirsHash ? [ours, theirs] : [theirs, ours];
  const vault = { ...vaultMetaAll(primary) };
  let conflicts = 0;
  for (const key of ['folders', 'notes']) {
    const merged = mergeRecordList(key, asList(base[key]), asList(primary[key]), asList(secondary[key]));
    vault[key] = merged.list;
    conflicts += merged.conflicts;
  }
  if (Array.isArray(primary.tags) || Array.isArray(secondary.tags)) {
    vault.tags = mergeTagLibrary(asList(base.tags), asList(primary.tags), asList(secondary.tags));
  }
  return { vault, conflicts };
}

// Notes what a pull found wrong with a peer, or that it is right again, in the log
// once rather than on every pull.
function settle(peer, problem, ok = true) {
  if (problem !== peer.problem) {
    if (problem) logEvent(`replica: ${peerName(peer)}: ${problem}`);
    else logEvent(`replica: ${peerName(peer)}: in order again`);
    peer.problem = problem;
  }
  return ok ? 'settled' : 'refused';
}

// One pull from one peer. 'settled' when this replica has everything the peer had
// (or has nothing to take from it), 'refused' when the peer answers but its vault
// cannot be taken, 'retry' when the head moved while the peer was being read.
async function pullOnce(peer) {
  const startHead = vaultHistory.head ? vaultHistory.head.commit : null;
  const st = await peerJson(peer, '/api/peer/state');
  if (!st || st.format !== REPLICA_FORMAT) throw new Error(`${peer.url} does not answer as a LucID replica (${REPLICA_FORMAT})`);
  const theirHead = st.head && isHash(st.head.commit) && isHash(st.head.hash) ? st.head : null;
  peer.theirs = {
    instance: typeof st.instance === 'string' ? st.instance.slice(0, 200) : null,
    identity: isHash(st.identity) ? st.identity : null,
    claimed: !!st.claimed,
    head: theirHead ? { commit: theirHead.commit, hash: theirHead.hash, rev: theirHead.rev } : null
  };
  const live = liveSummary();
  const ourClaimed = !!(live && live.claimed);
  if (peer.theirs.identity && live && live.identity && peer.theirs.identity !== live.identity) {
    return settle(peer, 'it holds a different vault (another salt); the two are never mixed');
  }
  // A peer not set up yet has nothing to give; it takes this vault on its own pull.
  if (!peer.theirs.claimed || !theirHead) return settle(peer, null);
  const ourHead = vaultHistory.head;
  if (ourClaimed && ourHead && lineage.byCommit.has(theirHead.commit)) {
    setPin(peer, theirHead.hash);
    return settle(peer, null);
  }

  const theirs = await collectTheirs(peer, theirHead.commit);
  if (!theirs.has(theirHead.commit)) throw new Error(`${peer.url} did not list its own newest commit`);
  const walk = walkTheirs(theirHead.commit, theirs);
  const theirVault = await fetchPeerVault(peer, theirHead.hash);
  const unusable = vaultProblem(theirVault);
  if (unusable) return settle(peer, `its newest state is ${unusable}; not taken`, false);
  let mode = 'merge';
  if (!ourClaimed || !ourHead) mode = 'adopt';
  else if (walk.frontier.has(ourHead.commit)) mode = 'forward';
  let baseCommit = null;
  let base = null;
  if (mode === 'merge') {
    baseCommit = pickBase(walk.frontier);
    if (baseCommit) {
      const baseHash = lineage.byCommit.get(baseCommit).s;
      base = localVault(baseHash) || await fetchPeerVault(peer, baseHash).catch(() => null);
    }
  }

  // Nothing waits from here on: the decision above is checked against the head as
  // it is now, and carried out in the same step.
  if ((vaultHistory.head ? vaultHistory.head.commit : null) !== startHead) return 'retry';
  const headEntry = theirs.get(theirHead.commit);

  if (mode === 'adopt') {
    // This replica holds no vault yet, or only the starter notes of one never set
    // up: it takes the peer's. The starter notes are nobody's and are not recorded,
    // as a restore does not record them.
    const existing = readLiveForRestore();
    if (existing && existing.authVerifier) return 'retry'; // set up meanwhile
    lineageImport(walk.chain);
    writeData(theirVault);
    const entry = commitVault(theirVault, 'replica', new Date(), {
      commit: theirHead.commit, parents: headEntry.p, replicaOf: peer.theirs.instance
    });
    if (existing) broadcastChange(existing, vaultHash(existing), theirVault, theirHead.hash, entry.rev);
    peer.lastAdoptAt = new Date();
    setPin(peer, theirHead.hash);
    logEvent(`replica: took the vault from ${peerName(peer)}, recorded as revision ${entry.rev}`);
    return settle(peer, null);
  }

  const existing = readData();
  const existingHash = vaultHash(existing);
  if (existingHash !== ourHead.storeHash) {
    // The file changed outside this process: recorded first, then decided again.
    syncHistory(existing, existingHash);
    return 'retry';
  }

  if (mode === 'forward') {
    lineageImport(walk.chain);
    writeData(theirVault);
    const entry = commitVault(theirVault, 'replica', new Date(), {
      commit: theirHead.commit, parents: headEntry.p, replicaOf: peer.theirs.instance
    });
    broadcastChange(existing, existingHash, theirVault, theirHead.hash, entry.rev);
    peer.lastAdoptAt = new Date();
    setPin(peer, theirHead.hash);
    return settle(peer, null);
  }

  // Both sides wrote while apart. Two different commits holding the same state are
  // joined as well, so their lineages meet and the next merge has a recent base.
  const same = existingHash === theirHead.hash;
  const merged = same
    ? { vault: existing, conflicts: 0 }
    : mergeVaults(base || EMPTY_VAULT, existing, theirVault, existingHash, theirHead.hash);
  if (merged.refused) return settle(peer, merged.refused, false);
  if (!same && !base) {
    logEvent(`replica: no state shared with ${peerName(peer)} is held on either side, so the merge starts from an empty vault: ` +
      'every record that differs is kept, and a note that differs carries the other version as a conflict');
  }
  lineageImport(walk.chain);
  const mergedHash = vaultHash(merged.vault);
  const parents = [ourHead.commit, theirHead.commit].sort();
  writeData(merged.vault);
  const entry = commitVault(merged.vault, 'merge', new Date(), {
    // Named by what it joins and what it holds, and nothing else: the peer merging
    // the same two commits names its merge the same.
    commit: sha256hex(canonical({ merge: parents, state: mergedHash })),
    parents,
    mergeOf: [existingHash, theirHead.hash].sort(),
    mergeBase: base && baseCommit ? lineage.byCommit.get(baseCommit).s : null,
    mergedWith: peer.theirs.instance
  });
  broadcastChange(existing, existingHash, merged.vault, mergedHash, entry.rev);
  replicas.lastMergeAt = peer.lastMergeAt = new Date();
  logEvent(`replica: merged with ${peerName(peer)}, recorded as revision ${entry.rev}` +
    (merged.conflicts ? `; ${merged.conflicts} record(s) changed differently on both sides, the other version kept` : ''));
  return settle(peer, null);
}

async function pullRound(peer) {
  const startedAt = Date.now();
  peer.lastPullAt = new Date(startedAt);
  let ok = false;
  try {
    const outcome = await pullOnce(peer);
    if (outcome === 'retry') peer.again = true;
    ok = outcome === 'settled';
    if (peer.reachable === false) logEvent(`replica: ${peerName(peer)} answers again`);
    peer.reachable = true;
    peer.lastError = null;
    if (ok) peer.lastOkAt = new Date();
  } catch (err) {
    if (err.message !== peer.lastError) logEvent(`replica: pulling from ${peerName(peer)} failed: ${err.message}`);
    peer.reachable = !(err instanceof PeerUnreachable);
    peer.lastError = err.message;
  }
  peer.result = { startedAt, ok };
}

// Pulls from one peer, one pull at a time. Asked again while a pull is in progress,
// it pulls once more when that one ends, so a caller always gets a pull that began
// after it asked.
function pullPeer(peer) {
  if (peer.running) {
    peer.again = true;
    return peer.running;
  }
  peer.running = (async () => {
    let rounds = 0;
    do {
      peer.again = false;
      await pullRound(peer);
    } while (peer.again && ++rounds < 4);
  })().finally(() => {
    peer.running = null;
  });
  return peer.running;
}

function pullAll() {
  return Promise.all(replicas.peers.map(pullPeer));
}

// Pulls from every peer, for at most CATCH_UP_MS. True when every peer was asked,
// after this call began, and everything it had is here now.
async function catchUp() {
  const started = Date.now();
  await Promise.race([pullAll(), sleepMs(CATCH_UP_MS)]);
  return replicas.peers.every(p => p.result && p.result.startedAt >= started && p.result.ok);
}

// After every commit: each peer is told, and pulls. Nobody waits for the answer.
function notifyPeers() {
  if (!replicas.started) return;
  for (const peer of replicas.peers) {
    peerRequest(peer, '/api/peer/notify', { method: 'POST', timeoutMs: NOTIFY_TIMEOUT_MS })
      .then(res => res.arrayBuffer())
      .catch(() => {});
  }
}

const stateOfIfMatch = value => String(value || '').trim().replace(/^W\//, '').replace(/^"|"$/g, '');

// Before a save: when it names a state this replica has never held, or it is the
// first save of a vault this replica has not seen set up, the peers are asked first.
// Only for a request that carries this vault's write token, so nobody else can make
// a replica pull. res.locals.peersAnswered tells writeVault how that went.
async function catchUpBeforeWrite(req, res) {
  if (!replicas.started) return;
  const token = bearerToken(req);
  if (!token) return;
  const ifMatch = req.get('If-Match');
  const wanted = ifMatch && ifMatch.trim() !== '*' ? stateOfIfMatch(ifMatch) : null;
  const unknown = isHash(wanted) && !stateKnown(wanted);
  // The usual save names a state this replica holds: nothing to read, nothing to
  // wait for. Only a first save (POST) is looked at whatever it names.
  if (req.method !== 'POST' && !unknown) return;
  let existing;
  try {
    existing = readData();
  } catch (err) {
    return;
  }
  if (existing.writeAuth && !writeAuthMatches(existing.writeAuth, tokenHash(token))) return;
  const needed = !existing.authVerifier || (unknown && wanted !== vaultHash(existing));
  if (needed) res.locals.peersAnswered = await catchUp();
}

// A save route, behind catchUpBeforeWrite. Without replicas it returns at once and
// the save is exactly what it always was.
const caughtUp = handler => async (req, res) => {
  await catchUpBeforeWrite(req, res);
  return handler(req, res);
};

// The same for the change stream: true when the state a tab names is still unknown
// after pulling, and some peer could not be asked.
async function streamNotCaughtUp(since) {
  if (!replicas.started || !isHash(since) || stateKnown(since)) return false;
  const current = () => {
    try { return vaultHash(readData()); } catch (err) { return null; }
  };
  if (since === current()) return false;
  const answered = await catchUp();
  return !stateKnown(since) && !answered && since !== current();
}

const NOT_CAUGHT_UP = {
  error: 'NOT_CAUGHT_UP',
  message: 'This server has not caught up with the vault this page holds yet. Your changes stay in this tab and are saved when it has.'
};

function replicaStatus() {
  const head = vaultHistory.head;
  const iso = d => (d ? d.toISOString() : null);
  return {
    instance: INSTANCE_ID,
    head: head ? { commit: head.commit, hash: head.storeHash, rev: head.rev } : null,
    lastMergeAt: iso(replicas.lastMergeAt),
    lineage: lineage.order.length,
    peers: replicas.peers.map(p => ({
      url: p.url,
      instance: p.theirs ? p.theirs.instance : null,
      reachable: p.reachable,
      lastPullAt: iso(p.lastPullAt),
      lastOkAt: iso(p.lastOkAt),
      lastError: p.lastError,
      problem: p.problem,
      theirHead: p.theirs ? p.theirs.head : null,
      inSync: !!(head && p.theirs && p.theirs.head && p.theirs.head.commit === head.commit),
      lastMergeAt: iso(p.lastMergeAt),
      lastAdoptAt: iso(p.lastAdoptAt),
      sharedState: replicas.pins[p.url] || null
    }))
  };
}

// For the server panel (GET /api/backup), which anyone who can reach the server can
// read: whether the peers answer and agree, never their addresses.
function replicaSummary() {
  const head = vaultHistory.head;
  return {
    instance: INSTANCE_ID,
    peers: replicas.peers.map(p => ({
      instance: p.theirs ? p.theirs.instance : null,
      reachable: p.reachable,
      inSync: !!(head && p.theirs && p.theirs.head && p.theirs.head.commit === head.commit),
      problem: p.problem
    }))
  };
}

function startReplicas() {
  replicas.started = true;
  if (!replicas.pinsLoaded) loadPins();
  console.log(`Replicas: this is ${INSTANCE_ID}` +
    (INSTANCE_ID_GIVEN ? '' : ' (the host name; set INSTANCE_ID to keep it fixed, a container gets a new one when it is recreated)') +
    `; peers ${PEERS.join(', ')}; lineage ${lineage.order.length} commits; pulling every ${PULL_EVERY_MS / 1000} s`);
  if (S3) {
    console.log('Replicas and off-site backup: every replica copies its own history, and prunes it by its own retention, ' +
      'so each needs its own BACKUP_S3_PREFIX. A prefix another replica has claimed is refused.');
  }
  pullAll();
  replicas.timer = setInterval(pullAll, PULL_EVERY_MS);
  replicas.timer.unref();
}

const pkg = require('./package.json');
const APP_VERSION = process.env.VERSION || pkg.version || '3.5.0-dev';

// REST Endpoints
app.get('/api/version', (req, res) => {
  res.json({ version: APP_VERSION });
});

// The in-memory tail of the request log, for the in-app server window.
// Metadata only by construction — see the logging middleware above.
app.get('/api/log', (req, res) => {
  res.json({ lines: recentLog });
});

// Where off-site copies go and whether they are reaching it, for the server panel:
// bucket, endpoint host and folder, never a key. With replicas, also whether the
// peers answer and agree, and what keeps one from being merged.
app.get('/api/backup', (req, res) => {
  res.json(REPLICAS ? { offsite: offsiteStatus(), replicas: replicaSummary() } : { offsite: offsiteStatus() });
});

// The replica API (see Replicas). Only with PEERS set, and only for a caller that
// presents PEER_TOKEN: it serves the history whole, key metadata and write check
// included, which no other route does.
function peerOnly(req, res, next) {
  const m = /^Bearer (.+)$/.exec(req.get('Authorization') || '');
  const presented = m ? crypto.createHash('sha256').update(m[1], 'utf8').digest() : null;
  if (presented && crypto.timingSafeEqual(presented, PEER_TOKEN_HASH)) return next();
  logEvent(`replica: refused ${req.method} ${req.originalUrl.split('?')[0]}: wrong or missing PEER_TOKEN`);
  res.status(401).json({ error: 'PEER_UNAUTHORIZED' });
}

if (REPLICAS) {
  app.use('/api/peer', peerOnly);

  // This replica's newest commit, and its lineage newest first, a page at a time:
  // ?limit=N (0 by default, at most 2000), then ?before=<next> for the page after.
  app.get('/api/peer/state', (req, res) => {
    let live = liveSummary();
    if (live && live.claimed && (!vaultHistory.head || vaultHistory.head.storeHash !== live.hash)) {
      // The file changed outside this process: recorded before anyone is told of it.
      try {
        const vault = readLiveForRestore();
        if (vault) syncHistory(vault);
      } catch (err) {
        console.error('Vault history failed:', err.message);
      }
      live = liveSummary();
    }
    const head = vaultHistory.head;
    const limit = Math.max(0, Math.min(2000, Number.parseInt(req.query.limit, 10) || 0));
    let before = Number.parseInt(req.query.before, 10);
    if (!Number.isInteger(before) || before < 0 || before > lineage.order.length) before = lineage.order.length;
    const from = Math.max(0, before - limit);
    const entries = limit
      ? lineage.order.slice(from, before).reverse().map(e => ({
        commit: e.c, parents: e.p, storeSha256: e.s, writtenAt: e.t, origin: e.o, ...(e.m ? { mergeOf: e.m } : {})
      }))
      : [];
    res.json({
      format: REPLICA_FORMAT,
      instance: INSTANCE_ID,
      identity: live ? live.identity : null,
      claimed: !!(live && live.claimed),
      head: head && live && live.claimed && head.storeHash === live.hash
        ? { commit: head.commit, hash: head.storeHash, rev: head.rev, writtenAt: new Date(head.t).toISOString() }
        : null,
      entries,
      next: limit && from > 0 ? from : null
    });
  });

  // The manifest of a state this replica holds, as stored.
  app.get('/api/peer/manifest-for/:hash', (req, res) => {
    const hash = req.params.hash;
    if (!isHash(hash)) return res.status(400).json({ error: 'INVALID' });
    for (let i = vaultHistory.entries.length - 1; i >= 0; i--) {
      const e = vaultHistory.entries[i];
      if (e.storeHash !== hash) continue;
      try {
        return res.type('application/json').send(fs.readFileSync(path.join(MANIFESTS_DIR, e.name)));
      } catch (err) {
        break; // pruned meanwhile
      }
    }
    res.status(404).json({ error: 'NOT_HELD' });
  });

  // One record, as stored (its bytes hash to its name).
  app.get('/api/peer/object/:hash', (req, res) => {
    if (!isHash(req.params.hash)) return res.status(400).json({ error: 'INVALID' });
    try {
      res.type('application/json').send(fs.readFileSync(objectPath(req.params.hash)));
    } catch (err) {
      res.status(404).json({ error: 'NOT_HELD' });
    }
  });

  // Many records at once: { hashes: [...] } -> { objects: { <hash>: <stored text> } },
  // leaving out any not held here.
  app.post('/api/peer/objects', (req, res) => {
    const hashes = req.body && Array.isArray(req.body.hashes) ? req.body.hashes : null;
    if (!hashes || hashes.length > 1000 || !hashes.every(isHash)) return res.status(400).json({ error: 'INVALID' });
    const objects = {};
    for (const h of hashes) {
      try {
        objects[h] = fs.readFileSync(objectPath(h), 'utf8');
      } catch (err) {
        // Not held.
      }
    }
    res.json({ objects });
  });

  // A peer has written something: pull now rather than at the next round.
  app.post('/api/peer/notify', (req, res) => {
    res.status(202).json({ ok: true });
    if (replicas.started) pullAll();
  });

  // Per peer: whether it answers, when it was last asked, what went wrong, its head
  // beside this one's, and the last merge.
  app.get('/api/peer-status', peerOnly, (req, res) => {
    res.json(replicaStatus());
  });
}

// Managing backups belongs to the vault's owner: whoever holds the write key every
// save carries, checked exactly as a save checks it. A vault that has not been set
// up has no owner yet, so on a new install anyone who can reach it may connect
// storage and restore, exactly as anyone may set it up.
function vaultOwner(req, res) {
  let existing;
  try {
    existing = readData();
  } catch (err) {
    res.status(409).json({
      error: 'STORE_CORRUPT',
      message: 'The vault file is unreadable, so nobody can prove they own it here. Restore it from the command line: node server.js history, then node server.js restore <revision> (or restore-remote from the bucket).'
    });
    return false;
  }
  if (!existing.authVerifier && !existing.writeAuth) return true;
  const token = bearerToken(req);
  if (token && (!existing.writeAuth || writeAuthMatches(existing.writeAuth, tokenHash(token)))) return true;
  res.status(401).json({ error: 'WRITE_UNAUTHORIZED', message: 'Locked: unlock the vault to manage backups' });
  return false;
}

const SET_BY_INSTALLER = {
  error: 'SET_BY_INSTALLER',
  message: 'Set by the installer: change it in .env next to docker-compose.yml, then run docker compose up -d'
};

// What data/offsite.env holds, to fill the storage forms with: the endpoint,
// bucket, region and folder, and which keys it has. Never the keys.
app.get('/api/backup/preset', (req, res) => {
  if (!vaultOwner(req, res)) return;
  const values = readOffsitePreset();
  if (!values) return res.json({ preset: null });
  res.json({
    preset: {
      file: path.basename(OFFSITE_PRESET_FILE),
      values: {
        endpoint: values.endpoint || '',
        bucket: values.bucket || '',
        region: values.region || '',
        prefix: values.prefix || ''
      },
      keys: { accessKeyId: !!values.accessKeyId, secretAccessKey: !!values.secretAccessKey }
    }
  });
});

// Connecting, disconnecting and restoring each wait for a copy run to finish, so
// they run one at a time: a second one is refused rather than interleaved.
let backupChangeBusy = false;
function oneBackupChange(handler) {
  return async (req, res) => {
    if (!vaultOwner(req, res)) return;
    if (backupChangeBusy) {
      return res.status(409).json({ error: 'BUSY', message: 'Busy: another backup change is in progress' });
    }
    backupChangeBusy = true;
    try {
      await handler(req, res);
    } finally {
      backupChangeBusy = false;
    }
  };
}

// Connects storage, or changes it: tested first (write, read back, remove a test
// object, and not another vault's place), saved only if the test passes. A field
// left empty keeps what the server already has for it: the storage connected in
// the app now, or else data/offsite.env. Keys are never sent back to a browser,
// so this is how a form changes the folder without asking for the secret again,
// and how the keys in offsite.env are used.
app.post('/api/backup/target', sameOriginOnly, oneBackupChange(async (req, res) => {
  if (S3 && S3.source === 'installer') return res.status(409).json(SET_BY_INSTALLER);
  const typed = req.body || {};
  const fallback = S3 && S3.source === 'app' ? settingsAsValues(S3) : readOffsitePreset() || {};
  const merged = {};
  for (const name of Object.values(PRESET_KEYS)) merged[name] = String(typed[name] || '').trim() || fallback[name] || '';
  const candidate = offsiteSettings(merged, 'app');
  if (!candidate) return res.status(400).json({ error: 'INVALID', message: 'Settings incomplete: the endpoint is missing' });
  await waitForOffsiteIdle();
  const previous = S3;
  const wasEnabled = offsiteEnabled;
  const putBack = () => {
    S3 = previous;
    offsiteEnabled = wasEnabled;
    scheduleOffsite(0);
  };
  // No copy run may start against settings that are still being tested.
  offsiteEnabled = false;
  S3 = candidate;
  const result = await checkBucket();
  let conflict = null;
  if (result.ok) conflict = await markerConflict().catch(err => offsiteReason(err.message));
  if (!result.ok || conflict) {
    // The full wording, the provider's own, goes to the log; the form gets one line.
    logEvent(`off-site storage not connected: ${conflict || result.message}`);
    putBack();
    return res.status(400).json({ error: 'CHECK_FAILED', message: conflict || result.reason });
  }
  try {
    writeFileAtomic(OFFSITE_FILE, JSON.stringify({
      endpoint: candidate.endpoint,
      bucket: candidate.bucket,
      accessKeyId: candidate.keyId,
      secretAccessKey: candidate.secret,
      region: candidate.region,
      prefix: candidate.prefix
    }, null, 2) + '\n', 0o600);
  } catch (err) {
    putBack();
    return res.status(500).json({ error: 'WRITE_FAILED', message: 'The connection could not be saved on the server.' });
  }
  useOffsiteSettings(candidate);
  logEvent(`off-site backup connected in the app: bucket ${candidate.bucket} under ${candidate.prefix}/`);
  res.json({ ok: true, message: result.message, target: offsiteTarget() });
}));

// Disconnects storage set in the app. The copies already in the bucket stay there.
app.delete('/api/backup/target', sameOriginOnly, oneBackupChange(async (req, res) => {
  if (S3 && S3.source === 'installer') return res.status(409).json(SET_BY_INSTALLER);
  await waitForOffsiteIdle();
  try {
    fs.unlinkSync(OFFSITE_FILE);
  } catch (err) {
    if (err.code !== 'ENOENT') return res.status(500).json({ error: 'WRITE_FAILED', message: 'The connection could not be removed on the server.' });
  }
  useOffsiteSettings(null);
  logEvent('off-site backup disconnected in the app; the copies already in the bucket stay there');
  res.json({ ok: true });
}));

// The states that can be restored: this server's history, and the bucket's.
app.get('/api/backup/states', async (req, res) => {
  if (!vaultOwner(req, res)) return;
  const live = readLiveForRestore();
  const liveHash = live ? vaultHash(live) : null;
  // A state from before the vault was set up is listed but cannot be restored. New
  // manifests say so themselves; for an older one held here, its key metadata does.
  const unclaimed = (m, held) => {
    if (m.unclaimed === true) return true;
    if (!held || !m.meta) return false;
    try { return !loadObject(m.meta).authVerifier; } catch (err) { return false; }
  };
  const describe = (rev, t, m, held) => {
    const count = key => ((m.records || {})[key] || []).length;
    return {
      rev,
      writtenAt: new Date(t).toISOString(),
      source: m.source || null,
      restoredFrom: m.restoredFrom || null,
      fromFile: m.from === 'file',
      unclaimed: unclaimed(m, held),
      notes: count('notes'),
      folders: count('folders'),
      tags: count('tags')
    };
  };
  const local = [...vaultHistory.entries].reverse().map(e => {
    let m = {};
    try { m = readManifest(e.name); } catch (err) {}
    return { ...describe(e.rev, e.t, m, true), live: e.storeHash === liveHash };
  });
  let offsiteStates = null;
  let offsiteError = null;
  // ?from=local: this server's history alone. The lock screen asks for it first,
  // and has no reason to wait for a bucket listing to find out.
  if (req.query.from !== 'local' && S3 && !s3SetupProblem()) {
    try {
      const here = new Set(vaultHistory.entries.map(e => e.name));
      offsiteStates = await mapLimit((await remoteManifestNames()).reverse(), 6, async name => {
        const [, rev, stamp] = MANIFEST_RE.exec(name);
        let m = {};
        try {
          m = here.has(name) ? readManifest(name) : JSON.parse((await s3Get(offsiteKey.manifest(name))).toString('utf8'));
        } catch (err) {}
        return describe(Number(rev), timeOfStamp(stamp), m, here.has(name));
      });
    } catch (err) {
      offsiteError = err.message;
    }
  }
  res.json({
    local,
    offsite: offsiteStates,
    offsiteError,
    offsiteReason: offsiteError ? offsiteReason(offsiteError) : null,
    target: offsiteTarget()
  });
});

// A vault never set up has nothing worth keeping, but a restart may have recorded
// it as revision 1, which would clash with the bucket's own revision 1. Its states
// are moved into a subfolder the history does not read, not deleted.
function setAsideUnclaimedHistory() {
  if (vaultIdentity() || !vaultHistory.entries.length) return;
  const aside = path.join(MANIFESTS_DIR, `unclaimed-${stampOf(new Date())}`);
  ensureDir(aside);
  for (const e of vaultHistory.entries) fs.renameSync(path.join(MANIFESTS_DIR, e.name), path.join(aside, e.name));
  loadHistory();
}

// Restores a state from this server's history or from the bucket. The vault it
// replaces is recorded first, so a restore can itself be undone, and every open
// tab receives the restored vault through the live stream.
app.post('/api/backup/restore', sameOriginOnly, oneBackupChange(async (req, res) => {
  const { from, rev } = req.body || {};
  if (!['local', 'offsite'].includes(from) || !Number.isInteger(rev) || rev < 1) {
    return res.status(400).json({ error: 'INVALID', message: 'Say which state to restore: from "local" or "offsite", and its revision.' });
  }
  if (!BACKUP_DIR) return res.status(409).json({ error: 'NO_HISTORY', message: 'History off: BACKUP_DIR=off, so there is nothing to restore' });
  try {
    if (from === 'offsite') {
      const problem = s3SetupProblem();
      if (problem) return res.status(409).json({ error: 'NO_OFFSITE', message: `Settings incomplete: ${problem}` });
      await waitForOffsiteIdle();
      const names = await remoteManifestNames();
      if (!names.some(n => Number(MANIFEST_RE.exec(n)[1]) === rev)) {
        return res.status(404).json({ error: 'NOT_FOUND', message: `Revision ${rev} is not in the bucket` });
      }
      setAsideUnclaimedHistory();
      const warnings = [];
      await pullOffsiteHistory(names, message => warnings.push(message));
      loadHistory();
      warnings.forEach(w => logEvent(`restore: ${w}`));
    }
    if (!vaultHistory.entries.some(e => e.rev === rev)) {
      return res.status(404).json({ error: 'NOT_FOUND', message: `Revision ${rev} is not in this server's history` });
    }
    const entry = restoreState(rev);
    logEvent(`restored revision ${rev} from ${from === 'offsite' ? 'the off-site bucket' : 'this server\'s history'}, recorded as revision ${entry.rev}`);
    res.json({ ok: true, rev, recordedAs: entry.rev });
  } catch (err) {
    res.status(409).json({ error: 'RESTORE_FAILED', message: restoreFailure(rev, err) });
  } finally {
    scheduleOffsite(0);
  }
}));

// The whole vault as one file, for its owner: exactly what data/store.json holds,
// so any LucID opens it with the same passphrase (Restore from a file, or copied
// into a data directory by hand). Ciphertext, ids and timestamps, plus the key
// metadata and write check that make it the same vault again.
app.get('/api/backup/export', (req, res) => {
  if (!vaultOwner(req, res)) return;
  let vault;
  try {
    vault = readData();
  } catch (err) {
    return res.status(409).json({ error: 'STORE_CORRUPT', message: 'The vault file is unreadable, so there is nothing to download' });
  }
  if (!vault.authVerifier) {
    return res.status(409).json({ error: 'NOT_INITIALIZED', message: 'Not set up yet: there is no vault to download' });
  }
  res.set('Content-Disposition', `attachment; filename="lucid-${new Date().toISOString().slice(0, 10)}.lucid"`);
  res.type('application/json').send(JSON.stringify(vault, null, 2));
});

// What a vault file must hold to be one: the key metadata a passphrase is checked
// against, and the record lists. Kept whole as written, like a restored state.
function vaultFromFile(v) {
  if (!v || typeof v !== 'object' || Array.isArray(v)) return null;
  if (!v.kdf || typeof v.kdf !== 'object' || typeof v.kdf.salt !== 'string' || !v.kdf.salt) return null;
  if (typeof v.authVerifier !== 'string' || !v.authVerifier) return null;
  if (!Array.isArray(v.folders) || !v.folders.every(wellFormed)) return null;
  if (!Array.isArray(v.notes) || !v.notes.every(wellFormed)) return null;
  if (v.tags !== undefined && (!Array.isArray(v.tags) || !v.tags.every(t => typeof t === 'string'))) return null;
  return v;
}

// A vault file brought back: the vault it holds becomes this server's vault. The
// vault in place now is recorded first, so this can be undone like any restore,
// and every open tab receives the change (a tab holding a different vault is
// never merged into: it stops and asks to lock and unlock).
app.post('/api/backup/import', sameOriginOnly, oneBackupChange(async (req, res) => {
  const vault = vaultFromFile(req.body);
  if (!vault) return res.status(400).json({ error: 'NOT_A_VAULT', message: 'Not a LucID vault file' });
  await waitForOffsiteIdle();
  const live = readLiveForRestore();
  const liveHash = live ? vaultHash(live) : null;
  try {
    if (BACKUP_DIR && live && live.authVerifier) syncHistory(live, liveHash);
    writeData(vault);
  } catch (err) {
    scheduleOffsite(0);
    return res.status(409).json({ error: 'RESTORE_FAILED', message: `${err.message.replace(/\.?$/, '.')} Nothing was changed.` });
  }
  let entry = null;
  if (BACKUP_DIR) {
    try {
      entry = commitVault(vault, 'import', new Date(), { from: 'file' });
    } catch (err) {
      console.error('Vault history failed:', err.message);
    }
  }
  if (live) broadcastChange(live, liveHash, vault, vaultHash(vault), entry ? entry.rev : null);
  logEvent(`restored the vault from a file${entry ? `, recorded as revision ${entry.rev}` : ''}`);
  scheduleOffsite(0);
  res.json({ ok: true, recordedAs: entry ? entry.rev : null });
}));

app.get('/api/store', (req, res) => {
  try {
    const vault = readData();
    const hash = vaultHash(vault);
    // writeAuth is the server's own check value for writes; no client needs it.
    const { writeAuth, ...store } = vault;
    // The ETag names this exact state; a save sends it back as If-Match. rev is the
    // history's number for the same state, when history is on and has recorded it.
    const head = vaultHistory.head;
    res.set('ETag', `"${hash}"`);
    res.json({ ...store, rev: head && head.storeHash === hash ? head.rev : null });
  } catch (err) {
    res.status(500).json({
      error: 'STORE_CORRUPT',
      message: 'Vault file is unreadable. A copy has been preserved on the server; it was not overwritten.'
    });
  }
});

// B-04: same-origin guard on state-changing requests. Blocks cross-site writes
// (CSRF) even for request types that bypass CORS preflight.
function sameOriginOnly(req, res, next) {
  const origin = req.get('Origin');
  if (!origin) return next(); // non-browser client (curl/CLI) — no ambient credentials to abuse
  if (CORS_ORIGIN && CORS_ORIGIN.split(',').map(s => s.trim()).includes(origin)) return next();
  try {
    if (new URL(origin).host === req.get('Host')) return next();
  } catch (e) { /* malformed Origin */ }
  return res.status(403).json({ error: 'Cross-origin write rejected' });
}

// Write authorization (CWE-306). A write can replace the whole vault, and the
// same-origin guard above only stops browsers on other sites: a script sends
// no Origin header, so before this anything that could reach the URL could empty
// the vault with one request. Every write (POST with the whole vault, PATCH with
// a change list) now carries a bearer token the browser
// derives from the passphrase through a key separate from the encryption key
// (app.js deriveWriteAuthKey), so the server can check it without being able to
// decrypt anything. Only the token's SHA-256 is stored, as writeAuth. A vault that
// has none yet (a fresh seed, or one written before 2.20.0) records the hash of
// the first token it receives.
function bearerToken(req) {
  // The token is the base64 of a 32-byte HMAC-SHA256: 43 characters and one '='.
  const m = /^Bearer ([A-Za-z0-9+/]{43}=)$/.exec(req.get('Authorization') || '');
  return m ? m[1] : null;
}

function tokenHash(token) {
  return crypto.createHash('sha256').update(token, 'utf8').digest();
}

function writeAuthMatches(stored, presented) {
  const want = Buffer.from(String(stored), 'base64');
  return want.length === presented.length && crypto.timingSafeEqual(want, presented);
}

// B-06: a write that is structurally broken (a half-built object from a client
// bug) must be refused before it can land, never written over the vault.
const wellFormed = v => v && typeof v === 'object' && !Array.isArray(v) && typeof v.id === 'string' && v.id.length > 0;
const isId = v => typeof v === 'string' && v.length > 0;

class WriteRefused extends Error {
  constructor(status, body) {
    super(body.error);
    this.status = status;
    this.body = body;
  }
}

// Both ways of writing the vault go through here: POST /api/store with the whole
// vault, and PATCH /api/store with a change list. One path, so authorization, the
// revision guard, the history and the live change stream can never differ
// between the two.
function writeVault(req, res, { checkBody, build, allowAnyState }) {
  const token = bearerToken(req);
  if (!token) {
    return res.status(401).json({
      error: 'WRITE_UNAUTHORIZED',
      message: 'Vault writes require the write token derived from the passphrase.'
    });
  }

  const invalid = checkBody(req.body || {});
  if (invalid) return res.status(400).json({ error: invalid });

  // Preserve fields the client did not send. If the store is corrupt we must NOT
  // fall back to defaults (that would discard the existing authVerifier/kdf and
  // make the vault permanently undecryptable) — refuse the write instead.
  let existing = {};
  try {
    existing = readData();
  } catch (err) {
    return res.status(409).json({
      error: 'STORE_CORRUPT',
      message: 'Refusing to overwrite an unreadable vault file. A copy has been preserved on the server.'
    });
  }

  const presented = tokenHash(token);
  if (existing.writeAuth && !writeAuthMatches(existing.writeAuth, presented)) {
    return res.status(401).json({
      error: 'WRITE_UNAUTHORIZED',
      message: 'The write token does not match this vault.'
    });
  }

  // Revision guard. A save names the state it was built on: If-Match carrying the
  // ETag its GET returned. If the vault has changed since (another tab, another
  // device, a restore), the save is refused with 412 and the browser merges and
  // retries, instead of silently undoing that change. A save that names no state
  // at all comes from a page loaded before this guard existed; it is refused with
  // 428 rather than allowed to overwrite blindly. A change list only means
  // something against the state it was built on, so it cannot use If-Match: *.
  const existingHash = vaultHash(existing);
  const ifMatch = req.get('If-Match');
  if (ifMatch === undefined || (!allowAnyState && ifMatch.trim() === '*')) {
    return res.status(428).json({
      error: 'PRECONDITION_REQUIRED',
      message: 'This page is older than the server. Copy any unsaved text, then reload the page.'
    });
  }
  if (ifMatch.trim() !== '*') {
    const wanted = ifMatch.trim().replace(/^W\//, '').replace(/^"|"$/g, '');
    if (wanted !== existingHash) {
      // A replica answers 412 only for a state it has held, so the vault the browser
      // then reads and merges with is newer than its own. A state it has never held
      // may be newer than everything here (written on a peer this replica has not
      // heard from): catchUpBeforeWrite has pulled from the peers already, and if
      // the state is still unknown while one of them could not be asked, the save
      // waits instead (see Replicas).
      if (replicas.started && isHash(wanted) && !stateKnown(wanted) && res.locals.peersAnswered !== true) {
        res.set('Retry-After', '2');
        return res.status(503).json(NOT_CAUGHT_UP);
      }
      res.set('ETag', `"${existingHash}"`);
      return res.status(412).json({
        error: 'STALE_WRITE',
        message: 'The vault changed after this save was built. Reload to get the current vault.'
      });
    }
  }

  let next;
  try {
    next = build(existing, presented);
  } catch (err) {
    if (err instanceof WriteRefused) return res.status(err.status).json(err.body);
    throw err;
  }

  // History first: the state about to be replaced must be recorded before anything
  // replaces it. A failure here never refuses the save: an unmounted or full backup
  // path must not stop anyone from saving their notes. It is reported instead, on
  // the request log line (and so in the in-app server panel) and in the response.
  let history = BACKUP_DIR ? 'ok' : 'off';
  if (BACKUP_DIR) {
    try {
      syncHistory(existing, existingHash);
    } catch (err) {
      history = 'failed';
      console.error('Vault history failed:', err.message);
    }
  }

  try {
    writeData(next);
  } catch (err) {
    // B-05: never report success for a write that failed.
    return res.status(500).json({ error: 'WRITE_FAILED', message: 'Vault could not be written to disk.' });
  }

  // A save that changed nothing (Ctrl+S on an untouched vault) is the live state
  // already; it gets that revision rather than a duplicate entry in the history.
  const nextHash = vaultHash(next);
  let rev = null;
  if (history === 'ok') {
    try {
      const head = vaultHistory.head;
      rev = head && head.storeHash === nextHash ? head.rev : commitVault(next, 'save', new Date()).rev;
    } catch (err) {
      history = 'failed';
      console.error('Vault history failed:', err.message);
    }
  }
  res.locals.history = history;
  res.set('ETag', `"${nextHash}"`);
  res.json({ status: 'ok', timestamp: new Date().toISOString(), history, rev });
  broadcastChange(existing, existingHash, next, nextHash, rev);
}

// The whole vault. Used for the first save of a new vault (which sets its key
// metadata) and by pages from before change lists existed.
app.post('/api/store', sameOriginOnly, caughtUp((req, res) => writeVault(req, res, {
  allowAnyState: true,
  // B-06: this endpoint REPLACES the whole vault, so anything that isn't a
  // well-formed record is refused before it can land.
  checkBody: ({ folders, notes }) => {
    if (!Array.isArray(folders) || !Array.isArray(notes)) return 'Invalid payload structure';
    if (!folders.every(wellFormed) || !notes.every(wellFormed)) return 'Malformed records — refusing to replace the vault';
    return null;
  },
  build: (existing, presented) => {
    const { folders, notes, tags, authVerifier, kdf, schemaVersion } = req.body;
    return {
      schemaVersion: schemaVersion !== undefined ? schemaVersion : (existing.schemaVersion || 1),
      kdf: kdf !== undefined ? kdf : (existing.kdf || null),
      folders,
      notes,
      // The tag library: tags exist independently of any note carrying them, so
      // a tag removed from its last note can still be re-applied later. Absent
      // from the payload (an older client) means keep what is stored, exactly
      // like kdf and authVerifier — an old app can never silently drop it.
      tags: Array.isArray(tags) ? tags : (existing.tags || []),
      authVerifier: authVerifier !== undefined ? authVerifier : (existing.authVerifier || null),
      // Never taken from the payload. Kept once recorded; recorded from this
      // request's token when the vault had none.
      writeAuth: existing.writeAuth || presented.toString('base64')
    };
  }
})));

// A change list (see listDelta): only the records a save changed. This is what
// the browser sends for every save after the first, so a save costs what changed
// rather than the whole vault. It never carries key metadata: that is set once,
// by the first save, and a change list cannot alter it.
app.patch('/api/store', sameOriginOnly, caughtUp((req, res) => writeVault(req, res, {
  allowAnyState: false,
  checkBody: body => {
    if (typeof body !== 'object' || Array.isArray(body)) return 'Invalid change list';
    if (Object.keys(body).some(k => !['folders', 'notes', 'tags'].includes(k))) return 'Unknown field in change list';
    for (const key of ['folders', 'notes']) {
      const d = body[key];
      if (d === undefined) continue;
      if (!d || typeof d !== 'object' || Array.isArray(d)) return `Invalid change list for ${key}`;
      if (Object.keys(d).some(k => !['put', 'remove', 'order'].includes(k))) return `Unknown field in change list for ${key}`;
      if (d.put !== undefined && (!Array.isArray(d.put) || !d.put.every(wellFormed))) return `Malformed records in ${key}`;
      if (d.put && new Set(d.put.map(r => r.id)).size !== d.put.length) return `Duplicate records in ${key}`;
      for (const part of ['remove', 'order']) {
        if (d[part] !== undefined && (!Array.isArray(d[part]) || !d[part].every(isId))) return `Invalid ${part} list for ${key}`;
      }
    }
    if (body.tags !== undefined && (!Array.isArray(body.tags) || !body.tags.every(t => typeof t === 'string'))) return 'Invalid tag library';
    return null;
  },
  build: (existing, presented) => {
    if (!existing.authVerifier) {
      throw new WriteRefused(409, {
        error: 'NOT_INITIALIZED',
        message: 'This vault has not been set up yet. Its first save sends the whole vault.'
      });
    }
    const body = req.body;
    return {
      schemaVersion: existing.schemaVersion || 1,
      kdf: existing.kdf || null,
      folders: applyListDelta(existing.folders || [], body.folders),
      notes: applyListDelta(existing.notes || [], body.notes),
      tags: Array.isArray(body.tags) ? body.tags : (existing.tags || []),
      authVerifier: existing.authVerifier,
      writeAuth: existing.writeAuth || presented.toString('base64')
    };
  }
})));

// The live change stream (see liveStreams above). A tab names the state it holds
// with ?since=<ETag without quotes>; a browser reconnecting on its own names it
// with Last-Event-ID, the id of the last change it received, which wins.
//
// A replica that has never held the state a tab names pulls from its peers first.
// If it still has not, and a peer could not be asked, the tab may hold something
// newer than anything here: the stream is refused with 503, which the browser
// answers by connecting again a little later, rather than sent a whole vault it
// would merge as if it were newer (see Replicas).
app.get('/api/events', async (req, res) => {
  const since = String(req.get('Last-Event-ID') || req.query.since || '').trim();
  if (await streamNotCaughtUp(since)) {
    res.set('Retry-After', '2');
    return res.status(503).json(NOT_CAUGHT_UP);
  }
  res.status(200).set({
    'Content-Type': 'text/event-stream; charset=utf-8',
    'Cache-Control': 'no-cache, no-transform',
    // nginx buffers a response unless told not to; Caddy streams event-stream
    // responses by itself.
    'X-Accel-Buffering': 'no',
    // A stream ends only when the tab goes or the server stops. Its connection is
    // closed with it, rather than left idle for reuse, so a stopping server is not
    // kept waiting for it.
    Connection: 'close'
  });
  res.flushHeaders();
  res.locals.events = 0;
  res.write('retry: 5000\n\n');
  sendBackupStatus(res);
  liveStreams.add(res);
  if (!keepaliveTimer) {
    keepaliveTimer = setInterval(() => {
      for (const s of liveStreams) s.write(': keepalive\n\n');
    }, KEEPALIVE_MS);
    keepaliveTimer.unref();
  }
  // The response's close: emitted when the tab goes away (or the stream is ended).
  res.on('close', () => {
    liveStreams.delete(res);
    if (!liveStreams.size && keepaliveTimer) {
      clearInterval(keepaliveTimer);
      keepaliveTimer = null;
    }
  });
  if (since) {
    try {
      const change = changesSince(since);
      if (change) sendChange(res, JSON.stringify(change), change.to);
    } catch (err) {
      // An unreadable vault: the stream stays open and sends nothing. GET
      // /api/store reports the damage to the tab when it next reads.
    }
  }
});

app.get('/health', (req, res) => {
  res.json({ status: 'healthy', uptime: process.uptime() });
});

// Operator commands, until restore exists in the app:
//
//   node server.js history                 lists the recorded states, newest first
//   node server.js restore <rev>           makes one of them the live vault
//   node server.js remote-check            tests the off-site bucket: writes, reads
//                                          back and removes a test object
//   node server.js remote-history          lists the states in the bucket
//   node server.js restore-remote [rev]    rebuilds the vault and its history from
//                                          the bucket; the newest state by default
//
// A restore records the state it replaces first, so it can itself be undone. Run
// them with the app stopped (docker compose stop app, then docker compose run --rm
// app node server.js history): a running server keeps its own view of the history
// in memory. Close the browser tabs first as well: a tab left open merges its own
// unsaved changes into the restored vault on its next save.
const USAGE = 'Usage: node server.js history | restore <rev> | remote-check | remote-history | restore-remote [rev]';

// One line of a state listing, shared by the local and the off-site listing.
function stateLine(rev, t, m, mark = '') {
  const count = key => String(((m.records || {})[key] || []).length).padStart(key === 'notes' ? 5 : key === 'folders' ? 7 : 4);
  const source = m.source === 'restore' && m.restoredFrom ? `restore of ${m.restoredFrom}` : (m.source || '?');
  return String(rev).padStart(8) + '  ' +
    new Date(t).toISOString().replace('T', ' ').replace('Z', '') + '   ' +
    source.padEnd(15) + '  ' + count('notes') + '  ' + count('folders') + '  ' + count('tags') + mark;
}
const STATE_HEADER = '     rev  written (UTC)             source           notes  folders  tags';

// The live vault, read directly: readData would seed a new vault if there is none,
// and an unreadable file is exactly when a restore is most needed.
function readLiveForRestore() {
  if (!fs.existsSync(DATA_FILE)) return null;
  try {
    return JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
  } catch (err) {
    console.error(`The live vault (${DATA_FILE}) is not valid JSON; it will not be recorded before a restore.`);
    return null;
  }
}

// What a failure means, in the app's words: one short line for the server panel
// and the forms. The full wording (the provider's own message) goes to the
// request log and the command line.
function offsiteReason(message) {
  const m = String(message || '');
  let r;
  if ((r = /(\S+) could not be reached/.exec(m))) return `Endpoint unreachable: ${r[1]}`;
  if (/NoSuchBucket/.test(m)) return `Bucket not found: ${S3 ? S3.bucket : ''}`;
  if (/AuthorizationHeaderMalformed|IllegalLocationConstraint/.test(m)) {
    return 'Wrong region: auto for Cloudflare R2, the bucket\'s own region for AWS';
  }
  if (/InvalidAccessKeyId|SignatureDoesNotMatch|AccessDenied|Forbidden|Unauthorized| 40[13]\b/.test(m)) {
    return 'Access refused: check the access key ID and secret';
  }
  if ((r = /another LucID instance of this vault, "([^"]*)"/.exec(m))) {
    return `Folder taken: ${S3 ? `${S3.prefix}/ in ${S3.bucket}` : 'this folder'} holds another replica's backups (${r[1]})`;
  }
  if (/different vault|another LucID vault/.test(m)) {
    return `Folder taken: ${S3 ? `${S3.prefix}/ in ${S3.bucket}` : 'this folder'} holds another vault's backups`;
  }
  if (/broke off before it was complete/.test(m)) return 'Connection dropped: try again';
  if (/did not read back exactly/.test(m)) return 'Storage error: the test object came back changed';
  if ((r = / failed: (\d{3}(?: \w+)?)/.exec(m))) return `Storage error: ${r[1]}`;
  return `Storage error: ${m}`;
}

function offsiteHint(message) {
  if (/could not be reached/.test(message)) return `Check the endpoint (${S3.endpoint}) and this host's internet connection.`;
  if (/NoSuchBucket/.test(message)) return `Check the bucket name (${S3.bucket}).`;
  if (/AuthorizationHeaderMalformed|region/i.test(message)) return 'Check BACKUP_S3_REGION: auto for Cloudflare R2, the bucket\'s own region for AWS.';
  if (/InvalidAccessKeyId|SignatureDoesNotMatch|AccessDenied|Forbidden|Unauthorized| 40[13]/.test(message)) {
    return 'Check the Access Key ID and the Secret Access Key, and that the token may read and write this bucket.';
  }
  return '';
}

async function remoteCheck() {
  const result = await checkBucket();
  if (result.ok) {
    console.log(result.message);
    return 0;
  }
  console.error(result.message);
  if (result.hint) console.error(result.hint);
  return 1;
}

async function remoteHistory() {
  const problem = s3SetupProblem();
  if (problem) { console.error(`Off-site backup: ${problem}.`); return 1; }
  const names = await remoteManifestNames();
  if (!names.length) {
    console.log(`No states in bucket ${S3.bucket} under ${S3.prefix}/ yet.`);
    return 0;
  }
  console.log(`States in bucket ${S3.bucket}, under ${S3.prefix}/:`);
  console.log(STATE_HEADER);
  for (const name of [...names].reverse()) {
    let m = {};
    try { m = JSON.parse((await s3Get(offsiteKey.manifest(name))).toString('utf8')); } catch (err) {}
    const [, rev, stamp] = MANIFEST_RE.exec(name);
    console.log(stateLine(Number(rev), timeOfStamp(stamp), m, name === names[names.length - 1] ? '   <- newest' : ''));
  }
  return 0;
}

// Brings the bucket's whole history onto this host (every state and every record
// they need, each record checked against the hash it is named by), then makes one
// state the live vault exactly as `restore` does. Meant for a new or rebuilt host;
// on a host whose own history disagrees with the bucket's, it refuses.
async function restoreRemote(argument) {
  const problem = s3SetupProblem();
  if (problem) { console.error(`Off-site backup: ${problem}.`); return 1; }
  const names = await remoteManifestNames();
  if (!names.length) {
    console.error(`No states in bucket ${S3.bucket} under ${S3.prefix}/, so there is nothing to restore.`);
    return 1;
  }
  const rev = argument === undefined ? Number(MANIFEST_RE.exec(names[names.length - 1])[1]) : Number(argument);
  if (!Number.isInteger(rev) || rev < 1) { console.error(USAGE); return 2; }
  if (!names.some(n => Number(MANIFEST_RE.exec(n)[1]) === rev)) {
    console.error(`Revision ${rev} is not in the bucket. List the states with: node server.js remote-history`);
    return 1;
  }
  loadHistory();
  let pulled;
  try {
    pulled = await pullOffsiteHistory(names, message => console.error(message));
  } catch (err) {
    console.error(err.message);
    return 1;
  }
  loadHistory();
  let entry;
  try {
    entry = restoreState(rev);
  } catch (err) {
    console.error(restoreFailure(rev, err) + (err.code === 'ENOENT' ? ' List the states with: node server.js remote-history' : ''));
    return 1;
  }
  console.log(`Restored revision ${rev} from bucket ${S3.bucket}: ${pulled.states} state(s) and ${pulled.records} record(s) downloaded and checked. ` +
    `It is the live vault now, recorded as revision ${entry.rev}. Unlock it with its passphrase.`);
  return 0;
}

async function runCommand(command, argument) {
  if (command === 'remote-check') return remoteCheck();
  if (command === 'remote-history') return remoteHistory();
  if (command === 'restore-remote') return restoreRemote(argument);
  const usage = USAGE;
  if (command !== 'history' && command !== 'restore') {
    console.error(usage);
    return 2;
  }
  if (!BACKUP_DIR) {
    console.error('Vault history is off (BACKUP_DIR=off), so there is nothing to list or restore.');
    return 1;
  }
  loadHistory();
  const live = readLiveForRestore();
  const liveHash = live ? vaultHash(live) : null;

  if (command === 'history') {
    if (!vaultHistory.entries.length) {
      console.log(`No states recorded yet in ${BACKUP_DIR}.`);
      return 0;
    }
    console.log(STATE_HEADER);
    const head = vaultHistory.head;
    for (const e of [...vaultHistory.entries].reverse()) {
      let m = {};
      try { m = readManifest(e.name); } catch (err) {}
      const mark = e.storeHash !== liveHash ? ''
        : e === head ? '   <- live'
        : '   (same content as live)';
      console.log(stateLine(e.rev, e.t, m, mark));
    }
    if (live && !vaultHistory.entries.some(e => e.storeHash === liveHash)) {
      console.log('The live vault is not recorded yet. It will be, on the next start or save.');
    }
    return 0;
  }

  const rev = Number(argument);
  if (!Number.isInteger(rev) || rev < 1) {
    console.error(usage);
    return 2;
  }
  const entry = restoreState(rev);
  console.log(`Restored revision ${rev}. It is the live vault now, recorded as revision ${entry.rev}. The vault it replaced is kept in the history.`);
  return 0;
}

const [command, argument] = process.argv.slice(2);
if (command) {
  runCommand(command, argument).then(
    code => process.exit(code),
    err => {
      console.error(err.message);
      process.exit(1);
    }
  );
} else {
  startServer();
}

function startServer() {
  // A replica with settings it cannot run on does not start at all: serving the vault
  // without replicating it would split it silently.
  if (REPLICAS) {
    const problem = replicaConfigProblem();
    if (problem) {
      console.error(`Replicas: ${problem} Not starting.`);
      process.exit(1);
    }
  }

  // Record the vault on disk if the history has not seen it: the first start after
  // upgrading, or a file changed while the app was stopped.
  if (BACKUP_DIR) {
    try {
      loadHistory({ sweep: true });
      if (REPLICAS) lineageLoad();
      if (fs.existsSync(DATA_FILE)) syncHistory(JSON.parse(fs.readFileSync(DATA_FILE, 'utf8')));
    } catch (err) {
      console.error('Vault history unavailable at start:', err.message);
    }
  }

  const server = app.listen(PORT, '0.0.0.0', () => {
    console.log(`LucID server running on http://0.0.0.0:${PORT}`);
    console.log(BACKUP_DIR
      ? `Vault history: ${BACKUP_DIR}, ${vaultHistory.entries.length} states, live revision ${vaultHistory.head ? vaultHistory.head.rev : '-'} (keep ${BACKUP_KEEP.recent} recent, newest per hour for ${BACKUP_KEEP.hours} h, per day for ${BACKUP_KEEP.days} d, per week for ${BACKUP_KEEP.weeks} w)`
      : 'Vault history: off (BACKUP_DIR=off)');
    if (!S3) {
      console.log('Off-site backup: not configured');
    } else if (s3SetupProblem()) {
      console.log(`Off-site backup: NOT RUNNING, ${s3SetupProblem()}`);
    } else {
      console.log(`Off-site backup: bucket ${S3.bucket} under ${S3.prefix}/ at ${new URL(S3.endpoint).host}` +
        (S3.source === 'app' ? ' (connected in the app)' : ''));
      // Catch up on everything the bucket lacks, then follow every save.
      offsiteEnabled = true;
      scheduleOffsite(0);
    }
    if (REPLICAS) {
      if (lineage.loaded) startReplicas();
      else console.error('Replicas: NOT RUNNING, the vault history could not be read at start (see above). This server serves the vault on its own until it is restarted.');
    }
  });

  // B-08: graceful shutdown so a write in flight is never truncated by SIGTERM.
  for (const sig of ['SIGTERM', 'SIGINT']) {
    process.on(sig, () => {
      console.log(`${sig} received — closing server.`);
      if (replicas.timer) clearInterval(replicas.timer);
      // Open change streams would otherwise hold the close open until the timeout
      // below. Ending them is safe: each tab reconnects and catches up.
      for (const s of liveStreams) s.end();
      server.close(() => process.exit(0));
      setTimeout(() => process.exit(0), 5000).unref();
    });
  }
}
