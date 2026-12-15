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
  // the very log it shows.
  if (req.path === '/log' || req.path === '/backup') return next();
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
    // Shared store: which server answered, and for a write the head revision it
    // ended at and whether its compare-and-swap on head.json won (ok) or lost.
    if (SHARED) {
      detail += ` instance=${SHARED.instance}`;
      if (res.locals.head !== undefined) detail += ` head=${res.locals.head}`;
      if (res.locals.cas) detail += ` cas=${res.locals.cas}`;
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

// The states generational retention keeps, by name: the newest `recent`, the live
// one, and the newest per hour, per day and per week as they age. newestFirst is
// the states sorted newest first. The local history and the shared store
// (sharedRetention) keep by the same rule.
function retentionKeep(newestFirst, headName, now, recent = BACKUP_KEEP.recent) {
  const keep = new Set(newestFirst.slice(0, recent).map(e => e.name));
  if (headName) keep.add(headName);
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
  return keep;
}

// Generational retention over the manifests, then the objects only they referenced.
// The manifest goes first: a crash after it leaves only unreferenced objects, which
// the next start sweeps, never a manifest pointing at deleted objects.
function pruneHistory() {
  const now = Date.now();
  const newestFirst = [...vaultHistory.entries].sort((a, b) => b.t - a.t || b.rev - a.rev);
  const keep = retentionKeep(newestFirst, vaultHistory.head && vaultHistory.head.name, now);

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
    // A vault not set up yet: the starter notes a new install opens with. Such a
    // state is never restored, since that would leave the server without an owner,
    // and saying so here lets a list mark it without reading its records.
    ...(vault.authVerifier ? {} : { unclaimed: true }),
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
  scheduleOffsite();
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
  return { vault: assembleState(manifest, loadObject, rev), manifest };
}

// A manifest's records put back together through `load` (hash -> record), refused
// unless the whole hashes to the state the manifest recorded. The local history and
// the shared store (sharedState) both reassemble through here.
function assembleState(manifest, load, rev) {
  const vault = { ...load(manifest.meta) };
  for (const [key, hashes] of Object.entries(manifest.records || {})) vault[key] = hashes.map(load);
  if (vaultHash(vault) !== manifest.storeSha256) {
    const err = new Error(`Revision ${rev} does not reassemble to the state that was recorded. Refusing to use it.`);
    err.corrupt = true;
    throw err;
  }
  return vault;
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
  // Retention in the shared store deletes what its own states do not name, so a
  // copy written into the same place would be removed, or mistaken for its own.
  if (overlapsSharedStore(S3)) {
    return `it would write into the shared vault store itself (bucket ${S3.bucket}: ${S3.prefix}/ and ${SHARED.prefix}/ overlap); give off-site backup another bucket or folder`;
  }
  // In shared mode the history it copies is the shared store's, not BACKUP_DIR.
  if (!BACKUP_DIR && !SHARED) return 'off-site backup copies the vault history, which is switched off (BACKUP_DIR=off)';
  return null;
}

const rfc3986 = s => encodeURIComponent(s).replace(/[!'()*]/g, c => '%' + c.charCodeAt(0).toString(16).toUpperCase());
const hmacSha256 = (key, data) => crypto.createHmac('sha256', key).update(data, 'utf8').digest();

// One request to the bucket, signed with AWS Signature Version 4, the scheme every
// S3-compatible service accepts. Path-style addressing: <endpoint>/<bucket>/<key>.
// `settings` is the bucket to talk to: the off-site backup's (S3) unless another is
// named, as the shared vault store (SHARED) names its own.
function s3Request(method, key, { body, query = {}, headers = {}, settings = S3, timeoutMs = 30000 } = {}) {
  const base = new URL(settings.endpoint);
  const path = base.pathname.replace(/\/+$/, '') + '/' + rfc3986(settings.bucket) +
    (key ? '/' + key.split('/').map(rfc3986).join('/') : '');
  const amzDate = new Date().toISOString().replace(/[-:]|\.\d{3}/g, '');
  const day = amzDate.slice(0, 8);
  const payloadHash = crypto.createHash('sha256').update(body === undefined ? '' : body).digest('hex');
  const queryString = Object.keys(query).sort()
    .map(k => rfc3986(k) + '=' + rfc3986(String(query[k]))).join('&');
  const signed = { host: base.host, 'x-amz-content-sha256': payloadHash, 'x-amz-date': amzDate };
  // Uncompressed answers, always. fetch asks for gzip/br by default, and Cloudflare R2
  // then gzips any body large enough and sends a weak ETag (W/"…") with it, which its
  // strict If-Match never matches: a server that learned head.json's ETag from a read
  // could then never commit (found testing the shared store on R2, 2026-12-15).
  for (const [k, v] of Object.entries({ 'accept-encoding': 'identity', ...headers })) signed[k.toLowerCase()] = String(v);
  const names = Object.keys(signed).sort();
  const canonicalRequest = [
    method, path, queryString,
    names.map(n => `${n}:${signed[n].trim()}\n`).join(''),
    names.join(';'), payloadHash
  ].join('\n');
  const scope = `${day}/${settings.region}/s3/aws4_request`;
  const stringToSign = ['AWS4-HMAC-SHA256', amzDate, scope,
    crypto.createHash('sha256').update(canonicalRequest).digest('hex')].join('\n');
  let signingKey = hmacSha256('AWS4' + settings.secret, day);
  for (const part of [settings.region, 's3', 'aws4_request']) signingKey = hmacSha256(signingKey, part);
  const signature = crypto.createHmac('sha256', signingKey).update(stringToSign).digest('hex');
  const { host, ...sent } = signed; // fetch sets Host itself, from the same URL
  sent.authorization = `AWS4-HMAC-SHA256 Credential=${settings.keyId}/${scope}, SignedHeaders=${names.join(';')}, Signature=${signature}`;
  return fetch(base.origin + path + (queryString ? '?' + queryString : ''), {
    method, headers: sent, body, signal: AbortSignal.timeout(timeoutMs)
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

// The keys under a prefix. With detailed, { key, modified } per object instead,
// modified being its LastModified in ms (NaN when the bucket does not say).
async function s3List(prefix, settings = S3, { detailed = false } = {}) {
  const keys = [];
  let token = null;
  do {
    const query = { 'list-type': '2', prefix };
    if (token) query['continuation-token'] = token;
    const res = await s3Request('GET', '', { query, settings });
    if (!res.ok) throw new Error(`listing the bucket failed: ${await s3Failure(res)}`);
    const xml = await s3Body(res, 'the bucket listing', r => r.text());
    if (detailed) {
      for (const m of xml.matchAll(/<Contents>([\s\S]*?)<\/Contents>/g)) {
        const key = (/<Key>([^<]*)<\/Key>/.exec(m[1]) || [])[1];
        const modified = (/<LastModified>([^<]*)<\/LastModified>/.exec(m[1]) || [])[1];
        if (key !== undefined) keys.push({ key: xmlText(key), modified: Date.parse(modified || '') });
      }
    } else {
      for (const m of xml.matchAll(/<Key>([^<]*)<\/Key>/g)) keys.push(xmlText(m[1]));
    }
    token = /<IsTruncated>true<\/IsTruncated>/.test(xml)
      ? xmlText((/<NextContinuationToken>([^<]*)<\/NextContinuationToken>/.exec(xml) || [])[1] || '') || null
      : null;
  } while (token);
  return keys;
}

// Write-once upload. 'stored', or 'present' when that key was already there.
async function s3PutOnce(key, bytes, settings = S3) {
  const res = await s3Request('PUT', key, {
    body: bytes,
    headers: {
      'content-type': 'application/json',
      'content-md5': crypto.createHash('md5').update(bytes).digest('base64'),
      'if-none-match': '*'
    },
    settings
  });
  if (res.ok) { await res.arrayBuffer(); return 'stored'; }
  if (res.status === 412) { await res.arrayBuffer(); return 'present'; }
  throw new Error(`uploading ${key} failed: ${await s3Failure(res)}`);
}

async function s3Get(key, settings = S3) {
  const res = await s3Request('GET', key, { settings });
  if (res.status === 404) { await res.arrayBuffer(); return null; }
  if (!res.ok) throw new Error(`reading ${key} failed: ${await s3Failure(res)}`);
  return Buffer.from(await s3Body(res, key, r => r.arrayBuffer()));
}

// A download that breaks off before it is complete (a dropped connection, the
// 30-second limit) says so, instead of the bare "terminated" fetch reports.
async function s3Body(res, what, read, timeoutMs = 30000) {
  try {
    return await read(res);
  } catch (err) {
    throw new Error(`reading ${what} broke off before it was complete (${err.name === 'TimeoutError' ? `no answer within ${timeoutMs / 1000} s` : err.message}); try again`);
  }
}

// 'deleted', or 'kept' when the bucket refuses: a bucket lock (409 on Cloudflare
// R2) or a key that may write but not delete (403). Both are deliberate ways to
// stop a hacked host from wiping its own backups, so neither is an error.
async function s3Delete(key, settings = S3) {
  const res = await s3Request('DELETE', key, { settings });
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
  marker: () => `${S3.prefix}/vault.json`
};

// A vault's identity off-site: a hash of its salt, which is random per vault and
// already public. Null until the vault has been set up (the seed has no salt), and
// nothing is uploaded before then.
function vaultIdentity() {
  try {
    // Shared mode: the vault this server last read from the shared store.
    const v = SHARED ? sharedLatestVault() : readData();
    return v && v.kdf && v.kdf.salt ? sha256hex('lucid-vault|' + v.kdf.salt) : null;
  } catch (err) {
    return null;
  }
}

// What this process knows about the bucket, and the deletions retention still owes.
const offsite = {
  manifests: null, // names known to be in the bucket; null until listed
  objects: null, // hashes known to be in the bucket
  deletes: [], // { kind: 'manifest' | 'object', name, hashes? } in pruning order
  keptByLock: new Set(), // objects a locked manifest still needs: never deleted
  identity: null, // the vault identity confirmed against the bucket's marker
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
    if (SHARED) await sharedNow(); // the vault whose identity the marker records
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
    if (!offsite.manifests) {
      const name = k => k.slice(k.lastIndexOf('/') + 1);
      offsite.manifests = new Set((await s3List(`${S3.prefix}/manifests/`)).map(name).filter(n => MANIFEST_RE.test(n)));
      offsite.objects = new Set((await s3List(`${S3.prefix}/objects/`)).map(name)
        .map(n => (OBJECT_RE.exec(n) || [])[1]).filter(Boolean));
    }
    // Shared mode copies the shared store's states, read from its bucket, under the
    // same names and in the same bytes: every server copies the same thing, so any
    // number of them can copy to one place. Nothing is deleted there: the shared
    // store's retention is not this process's to mirror (see sharedRetention).
    const sharedStates = SHARED ? await sharedHistory() : null;
    for (const e of sharedStates ? sharedStates.entries : [...vaultHistory.entries]) {
      if (offsite.manifests.has(e.name)) continue;
      let text;
      try {
        text = sharedStates
          ? (await sharedManifestBytes(e.name)).toString('utf8')
          : fs.readFileSync(path.join(MANIFESTS_DIR, e.name), 'utf8');
      } catch (err) { continue; } // pruned meanwhile
      for (const h of manifestHashes(JSON.parse(text))) {
        if (offsite.objects.has(h)) continue;
        await s3PutOnce(offsiteKey.object(h), sharedStates ? await sharedObjectBytes(h) : fs.readFileSync(objectPath(h)));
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
  // Shared mode: the shared store's states as this server last listed them.
  const entries = SHARED ? shared.lastHistory : vaultHistory.entries;
  const behind = offsite.manifests && entries
    ? entries.filter(e => !offsite.manifests.has(e.name)).length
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
    manifests: null, objects: null, deletes: [], keptByLock: new Set(), identity: null,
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
  return theirs === identity ? null : `Folder taken: ${S3.prefix}/ in ${S3.bucket} holds another vault's backups`;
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

// Shared store: several LucID servers, on different hosts, serving one vault, and
// any of them may take any request. The vault's only source of truth is then an
// S3-compatible bucket, laid out exactly as the local history is (the same bytes,
// checked by the same code), plus one small file naming the live state:
//
//   <prefix>/objects/<ab>/<sha256>.json   one record, named by the hash of its bytes
//   <prefix>/manifests/<rev>-<time>.json  one per state, as in BACKUP_DIR, which also
//                                         names the state it was built on
//                                         (parentManifest)
//   <prefix>/head.json                    the live state: { format: "lucid-head/1",
//                                         rev, manifest, storeSha256, parentSha256,
//                                         writtenAt, instance }
//
// A save writes the records the live state does not have, then its manifest, then
// head.json, on condition that head.json is still the one the save was checked
// against (If-Match on its ETag; If-None-Match: * for the very first state). The
// bucket applies that condition atomically, so of two saves built on one state, on
// any two servers, exactly one replaces head.json. The other is answered 412, as a
// save from a stale tab is, and the browser merges and sends it again: no update
// is lost, and no server holds a lock.
//
// Every read, save and live stream first asks whether head.json changed: one
// conditional GET, answered 304 when it did not. A state is put back together from
// its records and verified against its hash exactly as a restore is. Records never
// change, so each server keeps those it has read under DATA_DIR/cache, and the last
// few states in memory. DATA_DIR/store.json follows the newest state this server
// has seen, for the operator commands and as a cache for its next start; it is
// never the truth.
//
// While a live stream is open on a server, it asks every 2 s and sends what changed
// elsewhere to its own tabs. Retention runs against the bucket on every server, at
// most every 10 minutes each; deleting is idempotent, so two at once are harmless.
//
// Switched on by VAULT_S3_ENDPOINT, VAULT_S3_BUCKET, VAULT_S3_ACCESS_KEY_ID and
// VAULT_S3_SECRET_ACCESS_KEY together; VAULT_S3_REGION (default auto),
// VAULT_S3_PREFIX (default lucid-vault) and INSTANCE_ID (default the host name) are
// optional. Without them nothing here runs and the server works exactly as before.
// docs/multi-instance/shared-store.md has the whole design.
function sharedStoreSettings() {
  const value = name => String(process.env[name] || '').trim();
  const required = ['VAULT_S3_ENDPOINT', 'VAULT_S3_BUCKET', 'VAULT_S3_ACCESS_KEY_ID', 'VAULT_S3_SECRET_ACCESS_KEY'];
  const missing = required.filter(name => !value(name));
  if (missing.length === required.length) return null;
  // Half a configuration must never start a separate vault of its own next to
  // the shared one.
  if (missing.length) {
    console.error(`Shared store: ${missing.join(', ')} not set. Shared mode needs all of ${required.join(', ')}; refusing to start.`);
    process.exit(1);
  }
  const endpoint = value('VAULT_S3_ENDPOINT').replace(/\/+$/, '');
  let url = null;
  try { url = new URL(endpoint); } catch (e) {}
  if (!url || !/^https?:$/.test(url.protocol)) {
    console.error(`Shared store: VAULT_S3_ENDPOINT=${endpoint} is not an http(s) address; refusing to start.`);
    process.exit(1);
  }
  return {
    endpoint,
    bucket: value('VAULT_S3_BUCKET'),
    keyId: value('VAULT_S3_ACCESS_KEY_ID'),
    secret: value('VAULT_S3_SECRET_ACCESS_KEY'),
    // Cloudflare R2 signs with "auto"; AWS needs the bucket's own region.
    region: value('VAULT_S3_REGION') || 'auto',
    prefix: value('VAULT_S3_PREFIX').replace(/^\/+|\/+$/g, '') || 'lucid-vault',
    instance: (value('INSTANCE_ID') || os.hostname()).replace(/\s+/g, '-')
  };
}

const SHARED = sharedStoreSettings();

const SHARED_HEAD_FORMAT = 'lucid-head/1';
const SHARED_POLL_MS = 2000; // while a live stream is open: how often head.json is asked
const SHARED_HEAD_TIMEOUT_MS = 5000; // a head.json read slower than this counts as unreachable
const SHARED_HEALTH_MAX_AGE_MS = 30000; // /health trusts a head.json read this recent
const SHARED_LISTING_TTL_MS = 60000; // a listing of the manifests is used again for this long
const SHARED_RETENTION_MS = 10 * 60000; // retention, per server, at most this often...
const SHARED_RETENTION_JITTER_MS = 2 * 60000; // ...plus up to this, so servers spread out
const SHARED_RECORD_GRACE_MS = 15 * 60000; // an unnamed record younger than this may be a save's in flight
const SHARED_COMMIT_DEADLINE_MS = 5 * 60000; // a save slower than this is abandoned before head.json
const SHARED_KEEP_NEWEST = Math.max(BACKUP_KEEP.recent, 20); // never pruned, whatever the tiers say
// How many manifests a reconnecting tab's state is looked for in: as many as
// retention keeps at most.
const SHARED_CATCHUP_READS = Math.max(BACKUP_KEEP.recent + BACKUP_KEEP.hours + BACKUP_KEEP.days + BACKUP_KEEP.weeks, 20);
const SHARED_VAULTS_MAX = 8; // states held in memory
const SHARED_CACHE_DIR = path.join(DATA_DIR, 'cache');
// Exists once DATA_DIR/store.json has become this server's copy of the shared
// vault; before that the file was a vault of its own, and it is set aside first.
const SHARED_MIRROR_MARKER = path.join(SHARED_CACHE_DIR, 'store-json-is-a-copy');

const sharedKey = {
  object: hash => `${SHARED.prefix}/objects/${hash.slice(0, 2)}/${hash}.json`,
  manifest: name => `${SHARED.prefix}/manifests/${name}`,
  head: () => `${SHARED.prefix}/head.json`
};

const sharedCachePath = {
  object: hash => path.join(SHARED_CACHE_DIR, 'objects', hash.slice(0, 2), hash + '.json'),
  manifest: name => path.join(SHARED_CACHE_DIR, 'manifests', name)
};

// What this process knows about the shared store.
const shared = {
  head: null, // the newest head.json read or written: { etag, rev, manifest, storeSha256, ... }
  headSeen: false, // a head.json has been read: one missing later is an error, not a new bucket
  okAt: 0, // when head.json last answered
  error: null, // why the last head.json read failed; null when it did not
  unsupported: null, // why the bucket cannot carry a shared vault, once it has proven so
  casChecked: null, // checkSharedStore's answer
  vaults: new Map(), // storeSha256 -> vault, the most recently used last
  byHash: new Map(), // storeSha256 -> the name of a manifest recording that state
  listing: null, // manifest names in the bucket, as last listed (plus this server's commits)
  listingAt: 0,
  lastHistory: null, // the states sharedHistory last found, for the off-site status
  announced: null, // { hash, rev }: the state this server's open streams were last sent
  pollTimer: null,
  polling: false,
  mirrorReady: false, // only the running server keeps store.json; the commands never do
  mirrored: null, // the hash of the state in store.json
  retentionTimer: null,
  retentionRunning: false,
  queue: Promise.resolve(), // this process's writes, one at a time
  announcing: Promise.resolve() // what is sent to the open streams, in order
};

// True when off-site backup would write into the shared store's own place: the
// same bucket, one folder inside the other (or the same one).
function overlapsSharedStore(settings) {
  if (!SHARED || !settings || settings.bucket !== SHARED.bucket) return false;
  const a = settings.prefix + '/';
  const b = SHARED.prefix + '/';
  return a.startsWith(b) || b.startsWith(a);
}

const md5base64 = bytes => crypto.createHash('md5').update(bytes).digest('base64');

// This process's writes run one at a time. The compare-and-swap on head.json keeps
// them correct anyway; this only spares two saves from the same server a
// pointless race against each other.
function sharedSerial(task) {
  const run = shared.queue.then(task, task);
  shared.queue = run.catch(() => {});
  return run;
}

// The cache only spares reads: whatever it lacks, the bucket has.
function cacheShared(file, bytes) {
  try {
    ensureDir(path.dirname(file));
    writeFileAtomic(file, bytes);
  } catch (err) {}
}

// Write-once upload, as s3PutOnce, except that AWS's 409 (another conditional write
// to the same key was in progress) is asked again.
async function sharedPutOnce(key, bytes) {
  for (let attempt = 0; ; attempt++) {
    const res = await s3Request('PUT', key, {
      body: bytes,
      headers: { 'content-type': 'application/json', 'content-md5': md5base64(bytes), 'if-none-match': '*' },
      settings: SHARED
    });
    if (res.ok) { await res.arrayBuffer(); return 'stored'; }
    if (res.status === 412) { await res.arrayBuffer(); return 'present'; }
    if (res.status === 409 && attempt < 3) {
      await res.arrayBuffer();
      await sleepMs(100 * (attempt + 1));
      continue;
    }
    throw new Error(`uploading ${key} failed: ${await s3Failure(res)}`);
  }
}

async function sharedPut(key, bytes) {
  const res = await s3Request('PUT', key, {
    body: bytes,
    headers: { 'content-type': 'application/json', 'content-md5': md5base64(bytes) },
    settings: SHARED
  });
  if (!res.ok) throw new Error(`uploading ${key} failed: ${await s3Failure(res)}`);
  await res.arrayBuffer();
}

// Before this process's first write: proof that the bucket honours the two
// conditions every write depends on. A bucket that ignored them would let two saves
// overwrite each other unnoticed, so against one, nothing is written and /health
// says why. A bucket that cannot be reached is asked again at the next write.
function checkSharedStore() {
  if (!shared.casChecked) {
    const unsupported = what => {
      const err = new Error(`the bucket does not honour conditional writes (${what}), so it cannot carry a shared vault`);
      err.unsupported = true;
      return err;
    };
    shared.casChecked = (async () => {
      const key = `${SHARED.prefix}/lucid-cas-check-${crypto.randomBytes(8).toString('hex')}.json`;
      try {
        const first = Buffer.from(JSON.stringify({ check: 'LucID shared store: conditional writes', instance: SHARED.instance, at: new Date().toISOString() }));
        if (await sharedPutOnce(key, first) !== 'stored') throw new Error('a new test object was refused');
        if (await sharedPutOnce(key, Buffer.from('{}')) !== 'present') throw unsupported('If-None-Match: * was ignored');
        const res = await s3Request('PUT', key, {
          body: Buffer.from('{}'),
          headers: { 'content-type': 'application/json', 'if-match': '"00000000000000000000000000000000"' },
          settings: SHARED
        });
        await res.arrayBuffer();
        if (res.status !== 412 && res.status !== 409) throw unsupported(`If-Match on a wrong ETag was answered ${res.status}, not 412`);
      } finally {
        await s3Delete(key, SHARED).catch(() => {});
      }
    })();
    shared.casChecked.catch(err => {
      if (err.unsupported) {
        shared.unsupported = err.message;
        logEvent(`shared store: ${err.message}. Nothing will be written.`);
      } else {
        shared.casChecked = null;
      }
    });
  }
  return shared.casChecked;
}

function parseHead(text, etag) {
  let h = null;
  try { h = JSON.parse(text); } catch (e) {}
  if (!h || h.format !== SHARED_HEAD_FORMAT || !Number.isInteger(h.rev) || h.rev < 1 ||
      typeof h.manifest !== 'string' || !MANIFEST_RE.test(h.manifest) || !STATE_RE.test(String(h.storeSha256))) {
    const err = new Error('head.json in the bucket is not a LucID head');
    err.corrupt = true;
    throw err;
  }
  if (!etag) throw new Error('the bucket sent head.json without an ETag, so writes cannot be checked against it');
  // A weak ETag (W/"…") only comes from a compressed answer, which s3Request no longer
  // asks for; the quoted value is the object's own ETag, and If-Match needs it strong.
  if (/^W\//i.test(etag)) etag = etag.slice(2);
  return {
    etag,
    rev: h.rev,
    manifest: h.manifest,
    storeSha256: h.storeSha256,
    parentSha256: h.parentSha256 || null,
    writtenAt: h.writtenAt || null,
    instance: h.instance || null
  };
}

// Revisions only grow, so the newest head.json is the one with the highest
// revision; an answer that arrives late never replaces a newer one.
function adoptHead(head) {
  shared.headSeen = true;
  noteManifest(head.storeSha256, head.manifest);
  const known = shared.head;
  if (!known || head.rev > known.rev || (head.rev === known.rev && head.manifest === known.manifest)) shared.head = head;
}

// head.json as it is now, or null when the bucket holds no vault yet. One GET,
// conditional on the ETag last seen, so an unchanged head costs a 304.
async function fetchHead() {
  const known = shared.head;
  try {
    const res = await s3Request('GET', sharedKey.head(), {
      headers: known && known.etag ? { 'if-none-match': known.etag } : {},
      settings: SHARED,
      timeoutMs: SHARED_HEAD_TIMEOUT_MS
    });
    let head = known;
    if (res.status === 404) {
      await res.arrayBuffer();
      if (shared.headSeen) {
        throw new Error('head.json has gone from the bucket; refusing to start a new vault in place of the one this server was serving');
      }
      head = null;
    } else if (res.status !== 304) {
      if (!res.ok) throw new Error(`reading head.json failed: ${await s3Failure(res)}`);
      head = parseHead(await s3Body(res, 'head.json', r => r.text(), SHARED_HEAD_TIMEOUT_MS), res.headers.get('etag'));
      adoptHead(head);
    } else {
      await res.arrayBuffer();
    }
    shared.okAt = Date.now();
    shared.error = null;
    return head;
  } catch (err) {
    shared.error = err.message;
    throw err;
  }
}

function noteManifest(hash, name) {
  if (!STATE_RE.test(String(hash))) return;
  shared.byHash.delete(hash);
  shared.byHash.set(hash, name);
  if (shared.byHash.size > 4096) shared.byHash.delete(shared.byHash.keys().next().value);
}

function forgetSharedManifest(name) {
  if (shared.listing) shared.listing.delete(name);
  for (const [hash, n] of shared.byHash) if (n === name) shared.byHash.delete(hash);
  try { fs.unlinkSync(sharedCachePath.manifest(name)); } catch (err) {}
}

// One record's bytes: from the cache, or from the bucket, checked against the hash
// it is named by before anything uses or keeps it.
async function sharedObjectBytes(hash) {
  const file = sharedCachePath.object(hash);
  try { return fs.readFileSync(file); } catch (err) {}
  const bytes = await s3Get(sharedKey.object(hash), SHARED);
  if (!bytes) {
    const err = new Error(`the record ${hash} is missing from the shared store`);
    err.code = 'ENOENT';
    throw err;
  }
  if (crypto.createHash('sha256').update(bytes).digest('hex') !== hash) {
    const err = new Error(`the record ${hash} in the shared store does not match its own hash`);
    err.corrupt = true;
    throw err;
  }
  cacheShared(file, bytes);
  return bytes;
}

// A manifest's bytes: written once under a name nothing else ever takes, so the
// cached copy is the bucket's.
async function sharedManifestBytes(name, { fresh = false } = {}) {
  const file = sharedCachePath.manifest(name);
  if (!fresh) {
    try { return fs.readFileSync(file); } catch (err) {}
  }
  const bytes = await s3Get(sharedKey.manifest(name), SHARED);
  if (!bytes) {
    const err = new Error(`${name} is not in the shared store`);
    err.code = 'ENOENT';
    throw err;
  }
  cacheShared(file, bytes);
  return bytes;
}

async function sharedManifest(name, options) {
  const bytes = await sharedManifestBytes(name, options);
  let manifest = null;
  try { manifest = JSON.parse(bytes.toString('utf8')); } catch (err) {}
  if (!manifest || manifest.format !== HISTORY_FORMAT) {
    const err = new Error(`${name} in the shared store is not a LucID state`);
    err.corrupt = true;
    throw err;
  }
  noteManifest(manifest.storeSha256, name);
  return manifest;
}

// A state put back together from its manifest and records, and verified against
// the hash its manifest recorded, by the code a restore uses (assembleState).
async function sharedState(name, expectHash) {
  let manifest = await sharedManifest(name);
  if (expectHash && manifest.storeSha256 !== expectHash) manifest = await sharedManifest(name, { fresh: true });
  if (expectHash && manifest.storeSha256 !== expectHash) {
    const err = new Error(`${name} in the shared store does not hold the state it was named for`);
    err.corrupt = true;
    throw err;
  }
  const rev = Number(MANIFEST_RE.exec(name)[1]);
  const hashes = [...new Set(manifestHashes(manifest))];
  for (let attempt = 0; ; attempt++) {
    const records = new Map();
    await mapLimit(hashes, 8, async h => { records.set(h, await sharedObjectBytes(h)); });
    try {
      return { vault: assembleState(manifest, h => JSON.parse(records.get(h).toString('utf8')), rev), manifest };
    } catch (err) {
      if (attempt) throw err;
      // A copy in the local cache went bad: read the records from the bucket again.
      for (const h of hashes) { try { fs.unlinkSync(sharedCachePath.object(h)); } catch (e) {} }
    }
  }
}

function rememberVault(hash, vault) {
  shared.vaults.delete(hash);
  shared.vaults.set(hash, vault);
  while (shared.vaults.size > SHARED_VAULTS_MAX) shared.vaults.delete(shared.vaults.keys().next().value);
}

// The newest state this process has read, without asking the bucket.
function sharedLatestVault() {
  return shared.head ? shared.vaults.get(shared.head.storeSha256) || null : null;
}

// The vault a head.json names.
async function sharedVault(head) {
  let vault = shared.vaults.get(head.storeSha256);
  if (!vault) vault = (await sharedState(head.manifest, head.storeSha256)).vault;
  rememberVault(head.storeSha256, vault);
  mirrorShared(head, vault);
  return vault;
}

// DATA_DIR/store.json follows the newest state this server has seen. Never read
// as the truth while shared mode is on.
function mirrorShared(head, vault) {
  if (!shared.mirrorReady || !shared.head || shared.head.storeSha256 !== head.storeSha256 ||
      shared.mirrored === head.storeSha256) return;
  try {
    writeData(vault);
    shared.mirrored = head.storeSha256;
  } catch (err) {
    // writeData has logged it; the next state is copied again.
  }
}

// The bucket holds no vault yet: the first server to get here writes the starter
// vault as revision 1, with If-None-Match: * on head.json. Any other server that
// got here at the same moment loses that race and reads the winner's instead.
async function seedShared() {
  const result = await sharedCommit(buildInitialData(), 'seed', null);
  if (result.ok) {
    logEvent(`shared store: the bucket held no vault; wrote the starter vault as revision ${result.head.rev}`);
    return result.head;
  }
  if (!result.head) throw new Error('another server wrote the first state, and head.json could not be read back');
  logEvent(`shared store: ${result.head.instance || 'another server'} wrote the starter vault first; this server uses that one`);
  return result.head;
}

// The live state as the bucket holds it now: head.json asked again (one
// conditional GET), and the vault it names.
async function sharedNow() {
  const head = (await fetchHead()) || (await seedShared());
  return { head, vault: await sharedVault(head) };
}

// Makes `vault` the live state: the records `base` does not already hold, then the
// manifest, then head.json, on condition that head.json is still `base` (null when
// the bucket holds none yet). { ok: true, head } when it is; { ok: false, head }
// when another save got there first, head then being head.json as it is now (null
// if it could not be read). Throws when the bucket cannot be reached or refuses:
// head.json is then what it was, because it is replaced whole or not at all.
async function sharedCommit(vault, source, base, extra = {}) {
  await checkSharedStore();
  const started = Date.now();
  const texts = new Map();
  const put = value => {
    const text = canonical(value);
    const hash = sha256hex(text);
    texts.set(hash, text);
    return hash;
  };
  const meta = {};
  const records = {};
  for (const [key, value] of Object.entries(vault)) {
    if (RECORD_LISTS.includes(key) && Array.isArray(value)) records[key] = value.map(put);
    else meta[key] = value;
  }
  const metaHash = put(meta);
  const storeSha256 = vaultHash(vault);

  // Records first. Those the live state names are in the bucket already: retention
  // never deletes what a kept state names, and the live state is always kept.
  const held = new Set(base ? manifestHashes(await sharedManifest(base.manifest)) : []);
  await mapLimit([...texts].filter(([h]) => !held.has(h)), 8, async ([h, text]) => {
    const bytes = Buffer.from(text);
    if (await sharedPutOnce(sharedKey.object(h), bytes) === 'present') {
      // Left over from an older state. Written again so that its age starts over:
      // retention only deletes a record no state names once it is 15 minutes old.
      await sharedPut(sharedKey.object(h), bytes);
    }
    cacheShared(sharedCachePath.object(h), bytes);
  });

  // Then the manifest, under a name nothing else has: a commit that loses deletes
  // its manifest, so it must only ever delete one it stored itself.
  const rev = (base ? base.rev : 0) + 1;
  let writtenAt = new Date();
  let name = null;
  let bytes = null;
  for (let attempt = 0; !name; attempt++) {
    const manifest = {
      format: HISTORY_FORMAT,
      rev,
      parent: base ? base.rev : null,
      parentManifest: base ? base.manifest : null,
      writtenAt: writtenAt.toISOString(),
      source,
      ...extra,
      ...(vault.authVerifier ? {} : { unclaimed: true }),
      storeSha256,
      meta: metaHash,
      records
    };
    const candidate = String(rev).padStart(10, '0') + '-' + stampOf(writtenAt) + '.json';
    bytes = Buffer.from(JSON.stringify(manifest, null, 2));
    if (await sharedPutOnce(sharedKey.manifest(candidate), bytes) === 'stored') name = candidate;
    else if (attempt >= 4) throw new Error(`no free name for revision ${rev} in the shared store`);
    else writtenAt = new Date(writtenAt.getTime() + 1);
  }
  cacheShared(sharedCachePath.manifest(name), bytes);
  const abandon = async () => {
    // If the delete fails, retention removes the manifest once a later save
    // takes its revision (sharedHistory: an abandoned state).
    await s3Delete(sharedKey.manifest(name), SHARED).catch(() => {});
    forgetSharedManifest(name);
  };

  // A process paused for minutes (a suspended VM, SIGSTOP) may find records it
  // wrote already removed by retention elsewhere: head.json must never name them.
  if (Date.now() - started > SHARED_COMMIT_DEADLINE_MS) {
    await abandon();
    throw new Error('the save took too long to reach head.json (was the process paused?), so it was abandoned');
  }

  // Last, head.json: replaced only if it is still the state this save was built on.
  const doc = {
    format: SHARED_HEAD_FORMAT,
    rev,
    manifest: name,
    storeSha256,
    parentSha256: base ? base.storeSha256 : null,
    writtenAt: writtenAt.toISOString(),
    instance: SHARED.instance
  };
  const headBytes = Buffer.from(JSON.stringify(doc, null, 2));
  const condition = base ? { 'if-match': base.etag } : { 'if-none-match': '*' };
  let won = null; // the new head.json's ETag, once the bucket has said yes
  let lost = false; // the bucket said no: another save replaced head.json first
  let unsure = false; // an attempt got no answer, or a 5xx: it may have been applied
  let failure = null;
  for (let attempt = 0; attempt < 3 && won === null && !lost; attempt++) {
    if (attempt) await sleepMs(300 * attempt);
    let res;
    try {
      res = await s3Request('PUT', sharedKey.head(), {
        body: headBytes,
        headers: { 'content-type': 'application/json', 'content-md5': md5base64(headBytes), ...condition },
        settings: SHARED
      });
    } catch (err) {
      failure = err;
      unsure = true;
      continue;
    }
    if (res.ok) {
      await res.arrayBuffer();
      won = res.headers.get('etag') || '';
    } else if (res.status === 412 || res.status === 409) {
      // 412: head.json is no longer base. 409: AWS's answer to a conditional write
      // racing another on the same key. Either way another save won.
      await res.arrayBuffer();
      lost = true;
    } else {
      failure = new Error(`writing head.json failed: ${await s3Failure(res)}`);
      if (res.status < 500) break; // refused, so not applied
      unsure = true;
    }
  }
  if (won === null && unsure) {
    // An earlier attempt may have been applied without its answer arriving. Only
    // head.json can tell, and until it does, the manifest must stay.
    let now = null;
    try { now = await fetchHead(); } catch (err) {}
    if (now && now.manifest === name) {
      won = now.etag;
      lost = false;
    } else if (now && now.rev >= rev) {
      lost = true;
    } else {
      // head.json still names base (or cannot be read): this attempt may yet land.
      // If it never does, retention removes the manifest once a later save takes
      // its revision.
      throw failure || new Error('head.json could not be written');
    }
  }
  if (won === null && !lost) {
    await abandon();
    throw failure || new Error('head.json could not be written');
  }
  if (lost) {
    await abandon();
    let now = null;
    try { now = await fetchHead(); } catch (err) {}
    return { ok: false, head: now };
  }

  let head = { etag: won, ...doc };
  delete head.format;
  if (!won) {
    // A bucket that sends no ETag with a PUT: head.json says what it is.
    try { head = (await fetchHead()) || head; } catch (err) {}
  }
  adoptHead(head);
  noteManifest(storeSha256, name);
  rememberVault(storeSha256, vault);
  mirrorShared(head, vault);
  if (shared.listing) shared.listing.add(name);
  scheduleOffsite();
  return { ok: true, head };
}

// A request the shared store could not serve: 503 while the bucket cannot be
// reached (a load balancer then tries another server), 500 when what it holds does
// not verify.
function sharedRefuse(res, err, reading = false) {
  // The reason goes in the log too: the request line alone says 503, and a refusal
  // seen once in a test run could not be explained without it.
  logEvent(`shared store: refused a ${reading ? 'read' : 'save'}: ${err && err.message}`);
  if (err && err.corrupt) {
    return res.status(500).json({
      error: 'STORE_CORRUPT',
      message: `The shared vault store holds a state that does not verify: ${err.message}. Nothing was changed.`
    });
  }
  return res.status(503).json({
    error: 'STORE_UNAVAILABLE',
    message: reading
      ? `The shared vault store cannot be reached right now: ${err.message}. Try again in a moment.`
      : `The shared vault store cannot be reached right now: ${err.message}. Nothing was saved; try again.`
  });
}

// GET /api/store in shared mode: the live state, writeAuth left out, its hash as
// the ETag, exactly what store.json would give.
async function sharedGetStore(req, res) {
  let now;
  try {
    now = await sharedNow();
  } catch (err) {
    return sharedRefuse(res, err, true);
  }
  const { writeAuth, ...store } = now.vault;
  res.set('ETag', `"${now.head.storeSha256}"`);
  res.json({ ...store, rev: now.head.rev });
}

// A save in shared mode: checked exactly as writeVault checks one, against
// head.json as it is when this request reaches the front of this process's queue,
// then committed with sharedCommit. A save that loses the race for head.json is
// answered as a stale save is (412 with the new ETag), and the browser merges.
function writeVaultShared(req, res, token, { build, allowAnyState }) {
  return sharedSerial(async () => {
    const presented = tokenHash(token);
    const ifMatch = req.get('If-Match');
    const anyState = allowAnyState && ifMatch !== undefined && ifMatch.trim() === '*';
    for (let attempt = 0; ; attempt++) {
      let head, existing;
      try {
        ({ head, vault: existing } = await sharedNow());
      } catch (err) {
        return sharedRefuse(res, err);
      }
      res.locals.head = head.rev;
      if (existing.writeAuth && !writeAuthMatches(existing.writeAuth, presented)) {
        return res.status(401).json({
          error: 'WRITE_UNAUTHORIZED',
          message: 'The write token does not match this vault.'
        });
      }
      if (!revisionGuard(req, res, head.storeSha256, allowAnyState)) return;

      let next;
      try {
        next = build(existing, presented);
      } catch (err) {
        if (err instanceof WriteRefused) return res.status(err.status).json(err.body);
        throw err;
      }
      const nextHash = vaultHash(next);
      // A save that changes nothing is the live state already, as in writeVault.
      if (nextHash === head.storeSha256) {
        res.locals.history = 'ok';
        res.set('ETag', `"${nextHash}"`);
        return res.json({ status: 'ok', timestamp: new Date().toISOString(), history: 'ok', rev: head.rev });
      }

      let result;
      try {
        result = await sharedCommit(next, 'save', head);
      } catch (err) {
        res.locals.cas = 'error';
        logEvent(`shared store: a save could not be committed: ${err.message}`);
        if (err.corrupt) return sharedRefuse(res, err);
        return res.status(503).json({
          error: 'WRITE_FAILED',
          message: `The shared vault store could not be written: ${err.message}. Nothing was saved; try again.`
        });
      }
      if (!result.ok) {
        res.locals.cas = 'lost';
        if (result.head) res.locals.head = result.head.rev;
        // A whole vault sent for any state (If-Match: *) is not tied to the state it
        // lost to: built again on the new one, as one server would have taken it.
        if (anyState && attempt < 4) continue;
        if (result.head) res.set('ETag', `"${result.head.storeSha256}"`);
        return res.status(412).json(STALE_WRITE);
      }
      res.locals.cas = 'ok';
      res.locals.history = 'ok';
      res.locals.head = result.head.rev;
      res.set('ETag', `"${nextHash}"`);
      res.json({ status: 'ok', timestamp: new Date().toISOString(), history: 'ok', rev: result.head.rev });
      announceCommit(existing, head, next, result.head);
      return;
    }
  });
}

// What this server's open streams are sent is kept in order here: its own saves,
// and changes found on head.json.
function announceQueued(task) {
  const run = shared.announcing.then(task);
  shared.announcing = run.catch(err => console.error('Shared store: sending a change to the open tabs failed:', err.message));
  return run;
}

// A change the open streams cannot be given as a change list, because the state
// they were last sent can no longer be read: they read the whole vault instead,
// as a tab does that reconnects too late.
function broadcastFull(fromHash, toHash, rev) {
  if (!liveStreams.size || fromHash === toHash) return;
  const text = JSON.stringify({ from: fromHash, to: toHash, rev, full: true });
  for (const res of liveStreams) sendChange(res, text, toHash);
}

async function broadcastSince(from, next, head) {
  let prev = null;
  try { prev = await sharedVaultByHash(from.hash); } catch (err) {}
  if (prev) broadcastChange(prev, from.hash, next, head.storeSha256, head.rev);
  else broadcastFull(from.hash, head.storeSha256, head.rev);
}

// After this server's own save: sent at once, as writeVault does. When the streams
// were last sent an older state than the save was built on (a change elsewhere the
// poll had not reached yet), the change list starts from that one instead.
function announceCommit(prev, base, next, head) {
  return announceQueued(async () => {
    if (!liveStreams.size) return;
    const from = shared.announced;
    if (from && from.rev >= head.rev) return;
    if (!from || from.hash === base.storeSha256) broadcastChange(prev, base.storeSha256, next, head.storeSha256, head.rev);
    else await broadcastSince(from, next, head);
    shared.announced = { hash: head.storeSha256, rev: head.rev };
  });
}

// A head.json newer than what the open streams were last sent: written by another
// server, or seen by a read before the poll got to it.
function announceHead(head) {
  return announceQueued(async () => {
    const from = shared.announced;
    if (!liveStreams.size || !from || from.rev >= head.rev) return;
    if (from.hash !== head.storeSha256) {
      const next = await sharedVault(head);
      const now = shared.announced; // the last stream may have closed meanwhile
      if (!now || now.rev >= head.rev || !liveStreams.size) return;
      await broadcastSince(now, next, head);
    }
    if (shared.announced) shared.announced = { hash: head.storeSha256, rev: head.rev };
  });
}

// While at least one stream is open: head.json every 2 s, conditional on the ETag
// last seen, so a vault nobody changes costs one 304 per poll.
function startHeadPoll() {
  if (shared.pollTimer) return;
  shared.pollTimer = setInterval(pollHead, SHARED_POLL_MS);
  shared.pollTimer.unref();
}

function stopHeadPoll() {
  clearInterval(shared.pollTimer);
  shared.pollTimer = null;
  shared.announced = null;
}

async function pollHead() {
  if (shared.polling) return;
  shared.polling = true;
  try {
    const head = await fetchHead();
    if (head) await announceHead(head);
  } catch (err) {
    // fetchHead recorded it for /health; the next tick asks again.
  } finally {
    shared.polling = false;
  }
}

// A stream opening in shared mode: the change list from the state the tab names
// to the live one. The first stream also fixes the state the streams have been
// sent, which the poll moves on from. When the bucket cannot be reached, the
// stream is closed: the tab reconnects later and names its state again.
async function sharedStreamStart(res, since) {
  try {
    const { head, vault } = await sharedNow();
    await announceQueued(async () => {
      if (!shared.announced && liveStreams.size) shared.announced = { hash: head.storeSha256, rev: head.rev };
    });
    if (!since || !liveStreams.has(res)) return;
    const change = await sharedChangesSince(since, head, vault);
    if (change && liveStreams.has(res)) sendChange(res, JSON.stringify(change), change.to);
  } catch (err) {
    if (liveStreams.has(res)) res.end();
  }
}

// changesSince for the shared store: the state a tab names may be one this server
// never saw, so it is looked for in the bucket's manifests.
async function sharedChangesSince(since, head, current) {
  if (since === head.storeSha256) return null;
  if (STATE_RE.test(since)) {
    try {
      const prev = await sharedVaultByHash(since);
      if (prev) return { from: since, to: head.storeSha256, rev: head.rev, ...vaultDelta(prev, current) };
    } catch (err) {
      // unreadable or tampered: the tab reads the whole vault instead
    }
  }
  return { from: since, to: head.storeSha256, rev: head.rev, full: true };
}

// A state by its hash: in memory, through a manifest known to record it (learned
// from head.json and from every manifest read), or else found in the newest
// manifests of one listing.
async function sharedVaultByHash(hash) {
  const held = shared.vaults.get(hash);
  if (held) return held;
  let name = shared.byHash.get(hash);
  if (name) {
    try {
      const { vault } = await sharedState(name, hash);
      rememberVault(hash, vault);
      return vault;
    } catch (err) {
      if (err.code !== 'ENOENT') throw err;
      shared.byHash.delete(hash); // pruned since: look for another state with this content
    }
  }
  name = null;
  const newestFirst = [...(await sharedListing())].sort().reverse().slice(0, SHARED_CATCHUP_READS);
  for (const candidate of newestFirst) {
    let m;
    try { m = await sharedManifest(candidate); } catch (err) { continue; }
    if (m.storeSha256 === hash) { name = candidate; break; }
  }
  if (!name) return null;
  const { vault } = await sharedState(name, hash);
  rememberVault(hash, vault);
  return vault;
}

// The manifests in the bucket, by name. A listing is a paid request on most
// providers (Class A on R2), so one is used again for a minute.
async function sharedListing(maxAgeMs = SHARED_LISTING_TTL_MS) {
  if (shared.listing && Date.now() - shared.listingAt < maxAgeMs) return shared.listing;
  const keys = await s3List(`${SHARED.prefix}/manifests/`, SHARED);
  shared.listing = new Set(keys
    .map(k => k.slice(k.lastIndexOf('/') + 1))
    .filter((n, i) => MANIFEST_RE.test(n) && keys[i] === sharedKey.manifest(n)));
  shared.listingAt = Date.now();
  return shared.listing;
}

// The states of the shared vault. head.json is read before the manifests are
// listed, so every state it leads to is in the listing. Every manifest names the
// one its state was built on, and walking those from head.json gives the line of
// states the vault was in. A manifest with a revision on that line but not on it
// was written by a save that lost the race for head.json and could not delete it
// (its server stopped, or lost the bucket): the vault was never in that state, and
// no write can make it live any more, because head.json has moved past the ETag
// it was conditional on. One with a revision above head.json's is a save in flight
// (or one that stopped before head.json): neither is listed or pruned.
//   entries   the states, oldest first: { name, rev, t, storeHash, manifest }
//   orphans   manifests of saves that lost
//   pending   manifests above head.json's revision
//   unreadable  how many manifests could not be read
async function sharedHistory({ maxAgeMs } = {}) {
  const head = await fetchHead();
  if (!head) return { head: null, entries: [], orphans: [], pending: [], unreadable: 0, byName: new Map() };
  let names = await sharedListing(maxAgeMs);
  if (!names.has(head.manifest)) names = await sharedListing(0);
  const byName = new Map();
  let unreadable = 0;
  await mapLimit([...names], 6, async name => {
    try {
      byName.set(name, await sharedManifest(name));
    } catch (err) {
      if (err.code === 'ENOENT') forgetSharedManifest(name); // pruned since the listing
      else unreadable++;
    }
  });
  const line = new Set();
  let lowest = head.rev;
  for (let name = head.manifest; name && byName.has(name) && !line.has(name);) {
    line.add(name);
    lowest = Number(MANIFEST_RE.exec(name)[1]);
    name = byName.get(name).parentManifest;
  }
  const entries = [];
  const orphans = [];
  const pending = [];
  for (const [name, manifest] of byName) {
    const [, revText, stamp] = MANIFEST_RE.exec(name);
    const rev = Number(revText);
    if (rev > head.rev) pending.push(name);
    else if (!line.has(name) && rev >= lowest) orphans.push(name);
    else entries.push({ name, rev, t: timeOfStamp(stamp), storeHash: manifest.storeSha256, manifest });
  }
  entries.sort((a, b) => a.rev - b.rev || a.t - b.t);
  shared.lastHistory = entries;
  return { head, entries, orphans, pending, unreadable, byName };
}

// A revision of the shared history, verified; null when it is not there. Listed
// afresh: a restore is rare, and must not pick a state retention has just removed.
async function sharedStateAt(rev) {
  const { entries } = await sharedHistory({ maxAgeMs: 0 });
  const entry = [...entries].reverse().find(e => e.rev === rev);
  return entry ? (await sharedState(entry.name, entry.storeHash)).vault : null;
}

// A revision of the off-site copy, read from that bucket, each record checked
// against its hash and the whole against the manifest; null when it is not there.
async function offsiteStateAt(rev) {
  const names = await remoteManifestNames();
  const name = [...names].reverse().find(n => Number(MANIFEST_RE.exec(n)[1]) === rev);
  if (!name) return null;
  const bytes = await s3Get(offsiteKey.manifest(name));
  if (!bytes) return null;
  const manifest = JSON.parse(bytes.toString('utf8'));
  if (manifest.format !== HISTORY_FORMAT) throw new Error(`${name} in the off-site bucket is not a LucID state`);
  const records = new Map();
  await mapLimit([...new Set(manifestHashes(manifest))], 8, async h => {
    let record = null;
    try { record = fs.readFileSync(sharedCachePath.object(h)); } catch (err) {}
    if (!record) {
      record = await s3Get(offsiteKey.object(h));
      if (!record || crypto.createHash('sha256').update(record).digest('hex') !== h) {
        const err = new Error(`a record of revision ${rev} is missing from the bucket or damaged there`);
        err.code = 'ENOENT';
        throw err;
      }
    }
    records.set(h, record);
  });
  return assembleState(manifest, h => JSON.parse(records.get(h).toString('utf8')), rev);
}

// Makes an old state the live one again, through the same compare-and-swap as a
// save. The state it replaces is in the history already: it was head.json.
// { head } once it is live, { busy: true } when another save won the race,
// { missing: true } when there is no such revision.
async function sharedRestore(rev, from) {
  const vault = from === 'offsite' ? await offsiteStateAt(rev) : await sharedStateAt(rev);
  if (!vault) return { missing: true };
  if (!vault.authVerifier) {
    throw new Error(`Revision ${rev} is the starter vault from before this vault was set up. Restoring it would leave the server without an owner, so it is not restored.`);
  }
  return sharedSerial(async () => {
    const { head, vault: live } = await sharedNow();
    const result = await sharedCommit(vault, 'restore', head, { restoredFrom: rev });
    if (!result.ok) return { busy: true };
    announceCommit(live, head, vault, result.head);
    return { head: result.head };
  });
}

// Retention against the bucket, on every server, at most every 10 minutes each.
// Abandoned states go first (any age: the vault was never in them), then the
// states generational retention does not keep (never the live one, never the
// newest 20), then the records no remaining manifest names, but only those older
// than 15 minutes: a save writes its records before its manifest. The records are
// listed before the manifests are, so a save that lands in between has its
// manifest listed. Every delete is idempotent, so two servers at once are harmless.
async function sharedRetention() {
  if (shared.retentionRunning) return null;
  shared.retentionRunning = true;
  const started = Date.now();
  const result = { orphans: 0, states: 0, records: 0, kept: 0, note: null };
  try {
    const objects = (await s3List(`${SHARED.prefix}/objects/`, SHARED, { detailed: true }))
      .map(o => ({ ...o, hash: (OBJECT_RE.exec(o.key.slice(o.key.lastIndexOf('/') + 1)) || [])[1] }))
      .filter(o => o.hash && o.key === sharedKey.object(o.hash));
    const hist = await sharedHistory({ maxAgeMs: 0 });
    if (!hist.head) return result;
    const remove = async key => {
      const done = await s3Delete(key, SHARED);
      if (done === 'kept') result.kept++;
      return done === 'deleted';
    };
    for (const name of hist.orphans) {
      if (await remove(sharedKey.manifest(name))) {
        result.orphans++;
        forgetSharedManifest(name);
      }
    }
    const newestFirst = [...hist.entries].sort((a, b) => b.t - a.t || b.rev - a.rev);
    const keep = retentionKeep(newestFirst, hist.head.manifest, Date.now(), SHARED_KEEP_NEWEST);
    // Newest by revision as well: the servers' clocks may disagree, revisions do not.
    for (const e of [...hist.entries].sort((a, b) => b.rev - a.rev).slice(0, SHARED_KEEP_NEWEST)) keep.add(e.name);
    const remaining = new Map(hist.pending.map(name => [name, hist.byName.get(name)]));
    for (const e of hist.entries) {
      if (keep.has(e.name) || !(await remove(sharedKey.manifest(e.name)))) {
        remaining.set(e.name, e.manifest);
      } else {
        result.states++;
        forgetSharedManifest(e.name);
      }
    }
    if (hist.unreadable) {
      result.note = `${hist.unreadable} state(s) could not be read, so no record was removed`;
    } else {
      const named = new Set();
      for (const m of remaining.values()) for (const h of manifestHashes(m)) named.add(h);
      const cutoff = Date.now() - SHARED_RECORD_GRACE_MS;
      for (const o of objects) {
        if (named.has(o.hash) || !(o.modified < cutoff)) continue;
        // A save that started since may be about to name this record again
        // (sharedCommit rewrites such a record): stop at the first sign of one.
        const now = await fetchHead();
        if (!now || now.manifest !== hist.head.manifest) {
          result.note = 'the vault changed meanwhile; the rest waits for the next run';
          break;
        }
        if (await remove(o.key)) result.records++;
      }
      pruneSharedCache(named, new Set(remaining.keys()));
    }
    if (result.orphans || result.states || result.records || result.kept || result.note) {
      logEvent(`shared store retention: ${result.orphans} abandoned state(s), ${result.states} state(s) and ${result.records} record(s) removed` +
        (result.kept ? `, ${result.kept} kept because the bucket refuses deletion` : '') +
        (result.note ? `; ${result.note}` : '') + ` (${Date.now() - started}ms)`);
    }
    return result;
  } finally {
    shared.retentionRunning = false;
  }
}

// The local cache keeps what the bucket still has, nothing more.
function pruneSharedCache(named, manifests) {
  const objectsDir = path.join(SHARED_CACHE_DIR, 'objects');
  const manifestsDir = path.join(SHARED_CACHE_DIR, 'manifests');
  try {
    for (const shard of fs.readdirSync(objectsDir)) {
      if (!/^[0-9a-f]{2}$/.test(shard)) continue;
      for (const file of fs.readdirSync(path.join(objectsDir, shard))) {
        const o = OBJECT_RE.exec(file);
        if (o && !named.has(o[1])) { try { fs.unlinkSync(path.join(objectsDir, shard, file)); } catch (e) {} }
      }
    }
    for (const file of fs.readdirSync(manifestsDir)) {
      if (MANIFEST_RE.test(file) && !manifests.has(file)) { try { fs.unlinkSync(path.join(manifestsDir, file)); } catch (e) {} }
    }
  } catch (err) {}
}

function scheduleSharedRetention(delayMs) {
  clearTimeout(shared.retentionTimer);
  shared.retentionTimer = setTimeout(async () => {
    try {
      await sharedRetention();
    } catch (err) {
      logEvent(`shared store retention FAILED: ${err.message}; trying again at the next run`);
    }
    scheduleOffsite(0); // states another server committed and could not copy
    scheduleSharedRetention(SHARED_RETENTION_MS + Math.random() * SHARED_RETENTION_JITTER_MS);
  }, delayMs);
  shared.retentionTimer.unref();
}

// At the server's start. DATA_DIR/store.json becomes this server's copy of the
// shared vault; a vault of its own that it held before shared mode is moved aside
// first, never overwritten. A copy from an earlier run is kept in memory, so a
// restart reads nothing from the bucket while head.json still names it.
function prepareSharedStore() {
  ensureDir(path.join(SHARED_CACHE_DIR, 'objects'));
  ensureDir(path.join(SHARED_CACHE_DIR, 'manifests'));
  if (fs.existsSync(DATA_FILE)) {
    if (!fs.existsSync(SHARED_MIRROR_MARKER)) {
      const aside = `${DATA_FILE}.before-shared-${stampOf(new Date())}`;
      fs.renameSync(DATA_FILE, aside);
      console.log(`Shared store: ${DATA_FILE} held this server's own vault from before shared mode. ` +
        `It is kept as ${aside} and is not part of the shared vault (bring it in with Restore from a file if it should be).`);
    } else {
      try {
        const vault = JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
        const hash = vaultHash(vault);
        rememberVault(hash, vault);
        shared.mirrored = hash;
      } catch (err) {
        // Not used, then: the bucket has the state.
      }
    }
  }
  if (!fs.existsSync(SHARED_MIRROR_MARKER)) {
    writeFileAtomic(SHARED_MIRROR_MARKER, 'DATA_DIR/store.json is a copy of the shared vault (VAULT_S3_*), kept by this server. Never the truth.\n');
  }
  shared.mirrorReady = true;
}

const SHARED_USAGE = 'Usage (shared store): node server.js history | restore <rev> | retention | remote-check | remote-history | restore-remote [rev]';

// The operator commands in shared mode: history, restore and retention act on the
// shared store, and restore-remote brings a state from the off-site copy back into
// it. Each goes through the same compare-and-swap as a save, so they are safe to
// run while the servers run.
async function sharedCommand(command, argument) {
  if (command === 'history') {
    const hist = await sharedHistory({ maxAgeMs: 0 });
    if (!hist.entries.length) {
      console.log(`No states in the shared store (bucket ${SHARED.bucket} under ${SHARED.prefix}/) yet.`);
      return 0;
    }
    console.log(`States of the shared vault, in bucket ${SHARED.bucket} under ${SHARED.prefix}/:`);
    console.log(STATE_HEADER);
    for (const e of [...hist.entries].reverse()) {
      const mark = e.storeHash !== hist.head.storeSha256 ? ''
        : e.name === hist.head.manifest ? '   <- live'
        : '   (same content as live)';
      console.log(stateLine(e.rev, e.t, e.manifest, mark));
    }
    const abandoned = hist.orphans.length + hist.pending.length;
    if (abandoned) console.log(`${abandoned} manifest(s) of saves that never became live are not listed; retention removes them.`);
    return 0;
  }
  if (command === 'retention') {
    const r = await sharedRetention();
    if (!r) { console.error('Retention is already running in this process.'); return 1; }
    console.log(`Shared store retention: ${r.orphans} abandoned state(s), ${r.states} state(s) and ${r.records} record(s) removed` +
      (r.kept ? `, ${r.kept} kept because the bucket refuses deletion` : '') + (r.note ? `; ${r.note}` : '') + '.');
    return 0;
  }
  const fromOffsite = command === 'restore-remote';
  if (fromOffsite) {
    const problem = s3SetupProblem();
    if (problem) { console.error(`Off-site backup: ${problem}.`); return 1; }
  }
  let rev = Number(argument);
  if (fromOffsite && argument === undefined) {
    const names = await remoteManifestNames();
    if (!names.length) {
      console.error(`No states in bucket ${S3.bucket} under ${S3.prefix}/, so there is nothing to restore.`);
      return 1;
    }
    rev = Number(MANIFEST_RE.exec(names[names.length - 1])[1]);
  }
  if (!Number.isInteger(rev) || rev < 1) { console.error(SHARED_USAGE); return 2; }
  let result;
  try {
    result = await sharedRestore(rev, fromOffsite ? 'offsite' : 'local');
  } catch (err) {
    console.error(restoreFailure(rev, err));
    return 1;
  }
  if (result.missing) {
    console.error(`Revision ${rev} is not in ${fromOffsite ? `bucket ${S3.bucket} under ${S3.prefix}/` : 'the shared store'}. List the states with: node server.js ${fromOffsite ? 'remote-history' : 'history'}`);
    return 1;
  }
  if (result.busy) {
    console.error('A save on a server changed the vault while restoring. Nothing was changed; run the command again.');
    return 1;
  }
  console.log(`Restored revision ${rev}${fromOffsite ? ` from bucket ${S3.bucket}` : ''}. It is the live state of the shared vault now, ` +
    `recorded as revision ${result.head.rev}; every server serves it from its next read, and open tabs receive it within seconds.`);
  return 0;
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
// bucket, endpoint host and folder, never a key.
app.get('/api/backup', (req, res) => {
  res.json({ offsite: offsiteStatus() });
});

// Managing backups belongs to the vault's owner: whoever holds the write key every
// save carries, checked exactly as a save checks it. A vault that has not been set
// up has no owner yet, so on a new install anyone who can reach it may connect
// storage and restore, exactly as anyone may set it up.
// In shared mode the vault is the shared store's live state, read fresh.
async function vaultOwner(req, res) {
  let existing;
  try {
    existing = SHARED ? (await sharedNow()).vault : readData();
  } catch (err) {
    if (SHARED) {
      sharedRefuse(res, err, true);
      return false;
    }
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
app.get('/api/backup/preset', async (req, res) => {
  if (!(await vaultOwner(req, res))) return;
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
    if (!(await vaultOwner(req, res))) return;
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
// In shared mode this server's history is the shared store's.
app.get('/api/backup/states', async (req, res) => {
  if (!(await vaultOwner(req, res))) return;
  let hist = null;
  if (SHARED) {
    try {
      // Listed afresh (the list is opened rarely), so it never shows a state
      // retention has just removed.
      hist = await sharedHistory({ maxAgeMs: 0 });
    } catch (err) {
      return sharedRefuse(res, err, true);
    }
  }
  const live = SHARED ? null : readLiveForRestore();
  const liveHash = SHARED ? hist.head && hist.head.storeSha256 : live ? vaultHash(live) : null;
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
  const local = SHARED
    ? [...hist.entries].reverse().map(e => ({ ...describe(e.rev, e.t, e.manifest, false), live: e.storeHash === liveHash }))
    : [...vaultHistory.entries].reverse().map(e => {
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
      const here = new Set((SHARED ? hist.entries : vaultHistory.entries).map(e => e.name));
      offsiteStates = await mapLimit((await remoteManifestNames()).reverse(), 6, async name => {
        const [, rev, stamp] = MANIFEST_RE.exec(name);
        let m = {};
        try {
          m = here.has(name)
            ? (SHARED ? hist.byName.get(name) : readManifest(name))
            : JSON.parse((await s3Get(offsiteKey.manifest(name))).toString('utf8'));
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
  // Shared mode: "local" is the shared store's history. The restore is committed
  // like a save, so a save on another server in the same moment makes it BUSY
  // instead of either being lost.
  if (SHARED) {
    if (from === 'offsite') {
      const problem = s3SetupProblem();
      if (problem) return res.status(409).json({ error: 'NO_OFFSITE', message: `Settings incomplete: ${problem}` });
    }
    let result;
    try {
      result = await sharedRestore(rev, from);
    } catch (err) {
      return res.status(409).json({ error: 'RESTORE_FAILED', message: restoreFailure(rev, err) });
    }
    if (result.missing) {
      return res.status(404).json({ error: 'NOT_FOUND', message: `Revision ${rev} is not in ${from === 'offsite' ? 'the bucket' : 'the shared store\'s history'}` });
    }
    if (result.busy) return res.status(409).json({ error: 'BUSY', message: 'Busy: the vault changed while restoring; try again' });
    logEvent(`restored revision ${rev} from ${from === 'offsite' ? 'the off-site bucket' : 'the shared store\'s history'}, recorded as revision ${result.head.rev}`);
    return res.json({ ok: true, rev, recordedAs: result.head.rev });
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
app.get('/api/backup/export', async (req, res) => {
  if (!(await vaultOwner(req, res))) return;
  let vault;
  try {
    vault = SHARED ? (await sharedNow()).vault : readData();
  } catch (err) {
    if (SHARED) return sharedRefuse(res, err, true);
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
  // Shared mode: committed like a save; the state it replaces is in the history
  // already, because it was head.json.
  if (SHARED) {
    let result;
    try {
      result = await sharedSerial(async () => {
        const { head, vault: live } = await sharedNow();
        const r = await sharedCommit(vault, 'import', head, { from: 'file' });
        if (r.ok) announceCommit(live, head, vault, r.head);
        return r;
      });
    } catch (err) {
      return res.status(409).json({ error: 'RESTORE_FAILED', message: `${err.message.replace(/\.?$/, '.')} Nothing was changed.` });
    }
    if (!result.ok) return res.status(409).json({ error: 'BUSY', message: 'Busy: the vault changed while restoring; try again' });
    logEvent(`restored the vault from a file, recorded as revision ${result.head.rev}`);
    return res.json({ ok: true, recordedAs: result.head.rev });
  }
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
  if (SHARED) return sharedGetStore(req, res);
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

const STALE_WRITE = {
  error: 'STALE_WRITE',
  message: 'The vault changed after this save was built. Reload to get the current vault.'
};

// Revision guard. A save names the state it was built on: If-Match carrying the
// ETag its GET returned. If the vault has changed since (another tab, another
// device, a restore), the save is refused with 412 and the browser merges and
// retries, instead of silently undoing that change. A save that names no state
// at all comes from a page loaded before this guard existed; it is refused with
// 428 rather than allowed to overwrite blindly. A change list only means
// something against the state it was built on, so it cannot use If-Match: *.
// False once it has answered the request.
function revisionGuard(req, res, existingHash, allowAnyState) {
  const ifMatch = req.get('If-Match');
  if (ifMatch === undefined || (!allowAnyState && ifMatch.trim() === '*')) {
    res.status(428).json({
      error: 'PRECONDITION_REQUIRED',
      message: 'This page is older than the server. Copy any unsaved text, then reload the page.'
    });
    return false;
  }
  if (ifMatch.trim() !== '*') {
    const wanted = ifMatch.trim().replace(/^W\//, '').replace(/^"|"$/g, '');
    if (wanted !== existingHash) {
      res.set('ETag', `"${existingHash}"`);
      res.status(412).json(STALE_WRITE);
      return false;
    }
  }
  return true;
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

  // Shared mode: the same checks, against head.json, then a compare-and-swap.
  if (SHARED) return writeVaultShared(req, res, token, { build, allowAnyState });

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

  const existingHash = vaultHash(existing);
  if (!revisionGuard(req, res, existingHash, allowAnyState)) return;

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
  sendBackupStatus(res);
  liveStreams.add(res);
  // Shared mode: changes made on other servers are found by asking head.json, for
  // as long as a stream is open here.
  if (SHARED) startHeadPoll();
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
    if (SHARED && !liveStreams.size) stopHeadPoll();
  });
  const since = String(req.get('Last-Event-ID') || req.query.since || '').trim();
  if (SHARED) {
    sharedStreamStart(res, since);
  } else if (since) {
    try {
      const change = changesSince(since);
      if (change) sendChange(res, JSON.stringify(change), change.to);
    } catch (err) {
      // An unreadable vault: the stream stays open and sends nothing. GET
      // /api/store reports the damage to the tab when it next reads.
    }
  }
});

app.get('/health', async (req, res) => {
  if (SHARED) return sharedHealth(req, res);
  res.json({ status: 'healthy', uptime: process.uptime() });
});

// Shared mode: healthy only while the shared store answers. head.json is asked
// again when the last answer is older than 30 s or was a failure, and a server
// that cannot reach it answers 503, so a load balancer stops sending it requests
// it could not serve. It comes back by itself once the bucket answers again.
async function sharedHealth(req, res) {
  if (shared.error || Date.now() - shared.okAt > SHARED_HEALTH_MAX_AGE_MS) {
    try { await fetchHead(); } catch (err) {}
  }
  const problem = shared.unsupported || (shared.error ? `the shared vault store cannot be reached: ${shared.error}` : null);
  if (problem) {
    return res.status(503).json({ status: 'unhealthy', reason: problem, instance: SHARED.instance, uptime: process.uptime() });
  }
  res.json({ status: 'healthy', uptime: process.uptime(), instance: SHARED.instance, head: shared.head ? shared.head.rev : null });
}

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
  // Shared mode: the history is the shared store's (sharedCommand).
  if (SHARED && ['history', 'restore', 'retention', 'restore-remote'].includes(command)) return sharedCommand(command, argument);
  if (command === 'remote-check') return remoteCheck();
  if (command === 'remote-history') return remoteHistory();
  if (command === 'restore-remote') return restoreRemote(argument);
  const usage = SHARED ? SHARED_USAGE : USAGE;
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
  // Shared mode: the bucket is the vault and its history; BACKUP_DIR is not used.
  if (SHARED) {
    prepareSharedStore();
  // Record the vault on disk if the history has not seen it: the first start after
  // upgrading, or a file changed while the app was stopped.
  } else if (BACKUP_DIR) {
    try {
      loadHistory({ sweep: true });
      if (fs.existsSync(DATA_FILE)) syncHistory(JSON.parse(fs.readFileSync(DATA_FILE, 'utf8')));
    } catch (err) {
      console.error('Vault history unavailable at start:', err.message);
    }
  }

  const server = app.listen(PORT, '0.0.0.0', () => {
    console.log(`LucID server running on http://0.0.0.0:${PORT}`);
    if (SHARED) {
      console.log(`Shared store: bucket ${SHARED.bucket} under ${SHARED.prefix}/ at ${new URL(SHARED.endpoint).host}, ` +
        `instance ${SHARED.instance} (keep the newest ${SHARED_KEEP_NEWEST}, newest per hour for ${BACKUP_KEEP.hours} h, per day for ${BACKUP_KEEP.days} d, per week for ${BACKUP_KEEP.weeks} w)`);
      // Read (or seed) the live state now, and prove the bucket honours conditional
      // writes, so the first request finds both done and /health is true at once.
      sharedNow().then(
        ({ head }) => logEvent(`shared store: live revision ${head.rev}, written by ${head.instance || '?'} at ${head.writtenAt || '?'}`),
        err => logEvent(`shared store: cannot be read yet (${err.message}); /health answers 503 until it can`)
      );
      checkSharedStore().catch(() => {});
      // The first retention run somewhere in the next 2 to 12 minutes, so servers
      // started together do not all run at once.
      scheduleSharedRetention(2 * 60000 + Math.random() * SHARED_RETENTION_MS);
    } else {
      console.log(BACKUP_DIR
        ? `Vault history: ${BACKUP_DIR}, ${vaultHistory.entries.length} states, live revision ${vaultHistory.head ? vaultHistory.head.rev : '-'} (keep ${BACKUP_KEEP.recent} recent, newest per hour for ${BACKUP_KEEP.hours} h, per day for ${BACKUP_KEEP.days} d, per week for ${BACKUP_KEEP.weeks} w)`
        : 'Vault history: off (BACKUP_DIR=off)');
    }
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
}
