const express = require('express');
const fs = require('fs');
const path = require('path');
const cors = require('cors');
const crypto = require('crypto');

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
  "script-src 'self' 'wasm-unsafe-eval' 'sha256-ZMl5Q4bsZIF4pDz2yEQ03V8J2tcYWAFBcZl4acDp6Yw='",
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
  if (req.path === '/log') return next();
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
// the whole new one, never part of one.
function writeFileAtomic(file, content) {
  const tmp = file + '.tmp-' + process.pid;
  let fd;
  try {
    fd = fs.openSync(tmp, 'w');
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
    vaultHistory.entries.push({ name, rev: Number(m[1]), t: timeOfStamp(m[2]), storeHash: manifest.storeSha256 });
  }
  vaultHistory.entries.sort((a, b) => a.rev - b.rev);
  vaultHistory.head = vaultHistory.entries[vaultHistory.entries.length - 1] || null;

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
    for (const h of manifestHashes(manifest)) {
      const n = (vaultHistory.refs.get(h) || 0) - 1;
      if (n > 0) {
        vaultHistory.refs.set(h, n);
      } else {
        vaultHistory.refs.delete(h);
        try { fs.unlinkSync(objectPath(h)); } catch (err) {}
      }
    }
  }
  vaultHistory.entries = vaultHistory.entries.filter(e => keep.has(e.name));
}

// Records a vault state as the new newest revision. Objects are written before the
// manifest that names them, so a manifest on disk never points at a missing object.
function commitVault(vault, source, writtenAt, extra = {}) {
  ensureDir(MANIFESTS_DIR);
  const meta = {};
  const records = {};
  for (const [key, value] of Object.entries(vault)) {
    if (RECORD_LISTS.includes(key) && Array.isArray(value)) records[key] = value.map(putObject);
    else meta[key] = value;
  }
  const head = vaultHistory.head;
  const manifest = {
    format: HISTORY_FORMAT,
    rev: (head ? head.rev : 0) + 1,
    parent: head ? head.rev : null,
    writtenAt: writtenAt.toISOString(),
    source,
    ...extra,
    storeSha256: vaultHash(vault),
    meta: putObject(meta),
    records
  };
  const name = String(manifest.rev).padStart(10, '0') + '-' + stampOf(writtenAt) + '.json';
  writeFileAtomic(path.join(MANIFESTS_DIR, name), JSON.stringify(manifest, null, 2));

  for (const h of manifestHashes(manifest)) vaultHistory.refs.set(h, (vaultHistory.refs.get(h) || 0) + 1);
  const entry = { name, rev: manifest.rev, t: writtenAt.getTime(), storeHash: manifest.storeSha256 };
  vaultHistory.entries.push(entry);
  vaultHistory.head = entry;

  try {
    pruneHistory();
  } catch (err) {
    // The state is recorded; only the clean-up failed. History grows until the next
    // successful prune rather than the save being reported as unprotected.
    console.error('Vault history prune failed:', err.message);
  }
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
// anywhere. A tab that connects (or reconnects after sleep or a dropped network)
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

const pkg = require('./package.json');
const APP_VERSION = process.env.VERSION || pkg.version || '2.22.0-dev';

// REST Endpoints
app.get('/api/version', (req, res) => {
  res.json({ version: APP_VERSION });
});

// The in-memory tail of the request log, for the in-app server window.
// Metadata only by construction — see the logging middleware above.
app.get('/api/log', (req, res) => {
  res.json({ lines: recentLog });
});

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
app.post('/api/store', sameOriginOnly, (req, res) => writeVault(req, res, {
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
}));

// A change list (see listDelta): only the records a save changed. This is what
// the browser sends for every save after the first, so a save costs what changed
// rather than the whole vault. It never carries key metadata: that is set once,
// by the first save, and a change list cannot alter it.
app.patch('/api/store', sameOriginOnly, (req, res) => writeVault(req, res, {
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
}));

// The live change stream (see liveStreams above). A tab names the state it holds
// with ?since=<ETag without quotes>; a browser reconnecting on its own names it
// with Last-Event-ID, the id of the last change it received, which wins.
app.get('/api/events', (req, res) => {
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
  const since = String(req.get('Last-Event-ID') || req.query.since || '').trim();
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
//   node server.js history          lists the recorded states, newest first
//   node server.js restore <rev>    makes one of them the live vault
//
// A restore records the state it replaces first, so it can itself be undone. Run
// both with the app stopped (docker compose stop app, then docker compose run --rm
// app node server.js history): a running server keeps its own view of the history
// in memory. Close the browser tabs first as well: a tab left open merges its own
// unsaved changes into the restored vault on its next save.
function runCommand(command, argument) {
  const usage = 'Usage: node server.js history | node server.js restore <rev>';
  if (command !== 'history' && command !== 'restore') {
    console.error(usage);
    return 2;
  }
  if (!BACKUP_DIR) {
    console.error('Vault history is off (BACKUP_DIR=off), so there is nothing to list or restore.');
    return 1;
  }
  loadHistory();

  // The live vault, read directly: readData would seed a new vault if there is none,
  // and an unreadable file is exactly when a restore is most needed.
  let live = null;
  if (fs.existsSync(DATA_FILE)) {
    try {
      live = JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
    } catch (err) {
      console.error(`The live vault (${DATA_FILE}) is not valid JSON; it will not be recorded before a restore.`);
    }
  }
  const liveHash = live ? vaultHash(live) : null;

  if (command === 'history') {
    if (!vaultHistory.entries.length) {
      console.log(`No states recorded yet in ${BACKUP_DIR}.`);
      return 0;
    }
    console.log('     rev  written (UTC)             source           notes  folders  tags');
    const head = vaultHistory.head;
    for (const e of [...vaultHistory.entries].reverse()) {
      let m = {};
      try { m = readManifest(e.name); } catch (err) {}
      const count = key => String(((m.records || {})[key] || []).length).padStart(key === 'notes' ? 5 : key === 'folders' ? 7 : 4);
      const source = m.source === 'restore' && m.restoredFrom ? `restore of ${m.restoredFrom}` : (m.source || '?');
      const mark = e.storeHash !== liveHash ? ''
        : e === head ? '   <- live'
        : '   (same content as live)';
      console.log(
        String(e.rev).padStart(8) + '  ' +
        new Date(e.t).toISOString().replace('T', ' ').replace('Z', '') + '   ' +
        source.padEnd(15) + '  ' + count('notes') + '  ' + count('folders') + '  ' + count('tags') + mark
      );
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
  const { vault } = vaultAt(rev);
  if (live) syncHistory(live, liveHash);
  writeData(vault);
  const entry = commitVault(vault, 'restore', new Date(), { restoredFrom: rev });
  console.log(`Restored revision ${rev}. It is the live vault now, recorded as revision ${entry.rev}. The vault it replaced is kept in the history.`);
  return 0;
}

const [command, argument] = process.argv.slice(2);
if (command) {
  let code;
  try {
    code = runCommand(command, argument);
  } catch (err) {
    console.error(err.message);
    code = 1;
  }
  process.exit(code);
}

// Record the vault on disk if the history has not seen it: the first start after
// upgrading, or a file changed while the app was stopped.
if (BACKUP_DIR) {
  try {
    loadHistory({ sweep: true });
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
});

// B-08: graceful shutdown so a write in flight is never truncated by SIGTERM.
for (const sig of ['SIGTERM', 'SIGINT']) {
  process.on(sig, () => {
    console.log(`${sig} received — closing server.`);
    // Open change streams would otherwise hold the close open until the timeout
    // below. Ending them is safe: each tab reconnects and catches up.
    for (const s of liveStreams) s.end();
    server.close(() => process.exit(0));
    setTimeout(() => process.exit(0), 5000).unref();
  });
}
