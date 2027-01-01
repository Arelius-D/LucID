const express = require('express');
const fs = require('fs');
const path = require('path');
const cors = require('cors');
const crypto = require('crypto');
const zlib = require('zlib');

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
function recordLogLine(line) {
  console.log(line);
  recentLog.push(line);
  if (recentLog.length > RECENT_LOG_MAX) recentLog.shift();
}
function newestUpdatedAt(notes) {
  let newest = '';
  for (const n of notes) {
    if (n && typeof n.updatedAt === 'string' && n.updatedAt > newest) newest = n.updatedAt;
  }
  return newest || '-';
}
app.use('/api', (req, res, next) => {
  // The server panel polls /api/log while it is open, and the cloud panel reads
  // /api/backup when it opens; logging them would flood the very log the server
  // panel shows.
  if (req.path === '/log' || req.path === '/backup') return next();
  const started = process.hrtime.bigint();
  // One line per request, written when its response finishes. The live change
  // stream (GET /api/events) never finishes on its own, so it gets two: one when
  // it opens (written by its route), and one when the connection closes, with
  // how long it was open and the number of changes it delivered. A dropped
  // connection and the reconnect that heals it are both in the log.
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
    recordLogLine(
      `${new Date().toISOString()} ${req.method} ${req.originalUrl} ${res.statusCode} ${ms.toFixed(0)}ms${detail}`,
    );
  };
  res.on('finish', logLine);
  res.on('close', () => {
    if (res.locals.events !== undefined) logLine();
  });
  next();
});

// ─── WHO MAY ASK: passphrase attempts, lockouts, allow and deny lists ───
// Once a vault is set up, everything that carries or reveals it (the vault, its
// change stream, the request log, the backup status, every save and every backup
// change) needs the token the browser derives from the passphrase, checked against
// the hash the vault keeps (writeAuth). Only the key settings are public (GET
// /api/kdf): the browser needs them to derive the token, and they are no secret.
// So nobody can take the vault away and guess its passphrase on their own machine:
// every guess is a request to this server.
//
// A wrong token is a wrong passphrase, counted against the address it came from.
// After FREE_ATTEMPTS of them, each further failure sets a wait before that address
// may try again: FIRST_WAIT_S, multiplied by WAIT_MULTIPLIER for every failure
// after that (the 30th failure waits about half a year, the 31st about a year).
// While an address waits, its requests are refused unchecked, so it cannot guess at
// all. A right token clears its count.
//
// The owner's way back, and the lists, are host commands (OPERATOR COMMANDS,
// below): node server.js access | unlock <ip|all> | allow <ip|range> |
// deny <ip|range> | forget <ip|range>. Everything lives in data/access.json, so a
// restart never resets a wait, and a command run beside the running server (docker
// exec) and the server itself read and write the same file.
//
// An allowed address is never locked out and never denied. A denied address is
// refused everything, the page included. This host itself (loopback) is never
// refused: Docker's health check comes from it. Every failure counted is also one
// line in data/auth-failures.log, for fail2ban or anything else that bans at the
// firewall.
//
// Behind a reverse proxy every request arrives from the proxy, so the visitor's own
// address is read from X-Forwarded-For, trusted only when the request comes from a
// loopback or private address (Caddy beside the app, on Docker's network); anything
// else could set that header to whatever it likes. TRUST_PROXY overrides it for
// other setups (Express's "trust proxy" setting).
const net = require('net');
app.set('trust proxy', process.env.TRUST_PROXY || 'loopback, linklocal, uniquelocal');
const ACCESS_FILE = path.join(DATA_DIR, 'access.json');
const AUTH_LOG_FILE = path.join(DATA_DIR, 'auth-failures.log');
const AUTH_LOG_MAX_BYTES = 1024 * 1024; // then it moves to .1 and a new one starts
const FREE_ATTEMPTS = 5;
const FIRST_WAIT_S = 1;
const WAIT_MULTIPLIER = 2;
// A count nobody has added to for this long, whose wait is over, is dropped, so the
// file does not keep every address that ever mistyped.
const FORGET_AFTER_MS = 30 * 24 * 3600 * 1000;

// The wait after `failures` failures, in milliseconds: none until FREE_ATTEMPTS,
// then FIRST_WAIT_S, multiplied by WAIT_MULTIPLIER for every failure after that.
function lockoutMs(failures) {
  if (failures <= FREE_ATTEMPTS) return 0;
  return FIRST_WAIT_S * 1000 * Math.pow(WAIT_MULTIPLIER, failures - FREE_ATTEMPTS - 1);
}

// An address or a range in CIDR form: 203.0.113.7, 203.0.113.0/24, 2001:db8::/32.
function parseRange(s) {
  if (typeof s !== 'string') return null;
  const parts = s.trim().split('/');
  if (parts.length > 2) return null;
  const family = net.isIP(parts[0]);
  if (!family) return null;
  const max = family === 4 ? 32 : 128;
  if (parts.length === 2 && !/^\d{1,3}$/.test(parts[1])) return null;
  const prefix = parts.length === 2 ? Number(parts[1]) : max;
  if (prefix > max) return null;
  return { addr: parts[0], prefix, type: family === 4 ? 'ipv4' : 'ipv6' };
}

function inRanges(list, ip) {
  const family = net.isIP(ip);
  if (!list.length || !family) return false;
  const block = new net.BlockList();
  for (const s of list) {
    const r = parseRange(s);
    if (r) block.addSubnet(r.addr, r.prefix, r.type);
  }
  return block.check(ip, family === 4 ? 'ipv4' : 'ipv6');
}

// The visitor's address, an IPv4 address in IPv6 form (::ffff:203.0.113.7) as
// plain IPv4, so one visitor is one address in the counts and the lists.
function clientIp(req) {
  const ip = String(req.ip || (req.socket && req.socket.remoteAddress) || '');
  return ip.startsWith('::ffff:') && net.isIPv4(ip.slice(7)) ? ip.slice(7) : ip;
}

function isLoopback(ip) {
  return ip === '::1' || ip.startsWith('127.');
}

// data/access.json, read again whenever it changed on disk (a command may have
// changed it). An unreadable file closes the server to everyone but this host
// until it is fixed or removed: lists nobody can read cannot be trusted to let the
// right people through.
let accessCache = null;
let accessStamp = null;
function readAccess() {
  let st = null;
  try {
    st = fs.statSync(ACCESS_FILE);
  } catch (err) {
    if (accessStamp !== 'none') accessCache = { allow: [], deny: [], lockouts: {} };
    accessStamp = 'none';
    return accessCache;
  }
  const stamp = `${st.mtimeMs}:${st.size}`;
  if (accessCache && accessStamp === stamp) return accessCache;
  try {
    const a = JSON.parse(fs.readFileSync(ACCESS_FILE, 'utf8'));
    accessCache = {
      allow: Array.isArray(a.allow) ? a.allow.filter(s => parseRange(s)) : [],
      deny: Array.isArray(a.deny) ? a.deny.filter(s => parseRange(s)) : [],
      lockouts: a.lockouts && typeof a.lockouts === 'object' && !Array.isArray(a.lockouts) ? a.lockouts : {}
    };
  } catch (err) {
    console.error(`${ACCESS_FILE} is not valid JSON: everyone but this host is refused until it is fixed or removed.`);
    accessCache = { allow: [], deny: [], lockouts: {}, broken: true };
  }
  accessStamp = stamp;
  return accessCache;
}

function writeAccess(a) {
  const { broken, ...clean } = a;
  writeFileAtomic(ACCESS_FILE, JSON.stringify(clean, null, 2) + '\n', 0o600);
  accessCache = clean;
  try {
    const st = fs.statSync(ACCESS_FILE);
    accessStamp = `${st.mtimeMs}:${st.size}`;
  } catch (err) {
    accessStamp = null;
  }
}

// One line per failure, for fail2ban: "<time> LucID wrong passphrase from <ip>".
function logAuthFailure(ip, failures, waitMs) {
  const wait = waitMs ? `, next try in ${Math.ceil(waitMs / 1000)} s` : '';
  recordLogLine(`${new Date().toISOString()} wrong passphrase from ${ip} (failure ${failures}${wait})`);
  try {
    if (fs.existsSync(AUTH_LOG_FILE) && fs.statSync(AUTH_LOG_FILE).size > AUTH_LOG_MAX_BYTES) {
      fs.renameSync(AUTH_LOG_FILE, AUTH_LOG_FILE + '.1');
    }
    fs.appendFileSync(AUTH_LOG_FILE, `${new Date().toISOString()} LucID wrong passphrase from ${ip}\n`, { mode: 0o600 });
  } catch (err) {
    console.error('auth-failures.log could not be written:', err.message);
  }
}

// Counts a failure from ip; returns when that address may try again (0: now).
function countFailure(ip) {
  const a = readAccess();
  const now = Date.now();
  for (const [k, v] of Object.entries(a.lockouts)) {
    if (!v || ((v.until || 0) <= now && now - (v.last || 0) > FORGET_AFTER_MS)) delete a.lockouts[k];
  }
  const failures = ((a.lockouts[ip] && a.lockouts[ip].failures) || 0) + 1;
  const wait = lockoutMs(failures);
  a.lockouts[ip] = { failures, last: now, until: wait ? now + wait : 0 };
  try {
    writeAccess(a);
  } catch (err) {
    console.error('access.json could not be written:', err.message);
  }
  logAuthFailure(ip, failures, wait);
  return wait ? now + wait : 0;
}

function clearFailures(ip) {
  const a = readAccess();
  if (!a.lockouts[ip]) return;
  delete a.lockouts[ip];
  try {
    writeAccess(a);
  } catch (err) {
    console.error('access.json could not be written:', err.message);
  }
}

function refuseLockedOut(res, untilMs) {
  const seconds = Math.max(1, Math.ceil((untilMs - Date.now()) / 1000));
  res.set('Retry-After', String(seconds));
  res.status(429).json({
    error: 'LOCKED_OUT',
    retryAfter: seconds,
    message: 'Too many wrong passphrases from this address'
  });
}

// The passphrase check every request about a set-up vault goes through. Answers
// the request itself (401 or 429) and returns false when it may not go on. `code`
// is the error a refusal carries (saves keep their own, WRITE_UNAUTHORIZED).
function passphraseGate(req, res, vault, code = 'UNAUTHORIZED') {
  if (!vault.authVerifier && !vault.writeAuth) return true; // no owner yet
  const ip = clientIp(req);
  const access = readAccess();
  const allowed = inRanges(access.allow, ip);
  const held = access.lockouts[ip];
  if (!allowed && held && (held.until || 0) > Date.now()) {
    refuseLockedOut(res, held.until);
    return false;
  }
  const token = bearerToken(req);
  if (!token) {
    res.status(401).json({ error: code, message: 'Locked: unlock the vault with its passphrase' });
    return false;
  }
  if (!vault.writeAuth || writeAuthMatches(vault.writeAuth, tokenHash(token))) {
    if (held) clearFailures(ip);
    return true;
  }
  // The failure itself is always answered as one, with the wait it starts, if any;
  // only the requests during that wait are refused as locked out (429).
  const until = allowed ? 0 : countFailure(ip);
  const body = { error: code, message: 'Wrong passphrase' };
  if (until) {
    body.retryAfter = Math.max(1, Math.ceil((until - Date.now()) / 1000));
    res.set('Retry-After', String(body.retryAfter));
  }
  res.status(401).json(body);
  return false;
}

// A denied address gets nothing, the page included; an allowed one is never
// denied; this host never is.
app.use((req, res, next) => {
  const ip = clientIp(req);
  if (isLoopback(ip)) return next();
  const access = readAccess();
  if (inRanges(access.allow, ip)) return next();
  if (access.broken || inRanges(access.deny, ip)) {
    return res.status(403).type('text/plain').send('Refused.');
  }
  next();
});

app.use(express.json({ limit: '10mb' }));
// What a browser may keep is decided here: no answer of the API, and not the page,
// since a kept page ran the old LucID after an update. The page's files may be kept,
// checked with the server at each use (max-age=0, Express's default).
app.use(['/api', '/health'], (req, res, next) => {
  res.set('Cache-Control', 'no-store');
  next();
});
app.use(express.static(path.join(__dirname, 'public'), {
  setHeaders: (res, file) => {
    if (path.extname(file) === '.html') res.set('Cache-Control', 'no-store');
  }
}));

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

// A link to a note as the app writes one (app.js, noteLinkMarkdown): the ID, then a
// mark of the words, which makes the link follow a rename, and for a heading of that
// note, the key made from its words.
function noteLink(title, id, heading) {
  const checksum = (text) => zlib.crc32(text).toString(16).padStart(8, '0');
  const words = heading ? `${title}: ${heading}` : title;
  const key = heading ? `-s${checksum(heading)}` : '';
  return `[${words}](#${id}-${checksum(words).slice(-4)}${key})`;
}

// Initial default data if store file doesn't exist
function buildInitialData() {
  const startedId = newId('f');
  const startId = newId('n');
  const playgroundId = newId('n');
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
        id: startId,
        folderId: startedId,
        title: 'Start here',
        content: [
          '# Start here',
          '',
          "A short tour of what isn't obvious. This is a normal note: change it, delete it, do what you like with it.",
          '',
          '## One key for everything',
          '',
          'Press `Ctrl`+`K` (`⌘`+`K` on a Mac) and type. The same field finds a note, runs a command like **Table**, **New Note** or **Lock the Vault**, and turns a web address into a link. Want another key? Type `shortcut` in there.',
          '',
          'On a phone, tap **T** at the top while you write: formatting, checklists and links are in there.',
          '',
          '## Notes that link to each other',
          '',
          `In the editor, type \`[[\` and a few letters of a note's name, then press \`Enter\`. You get a link like this one: ${noteLink('Markdown playground', playgroundId)}. In the preview, rest the mouse on it to read that note in a small window, or click it and you are there, with the way back at the top.`,
          '',
          `You can also link one heading of a note: type \`#\` after the note's name and pick the heading, and you get ${noteLink('Markdown playground', playgroundId, 'Keys')}. On a phone, tap **T**, then **Link**, then the arrow beside the note.`,
          '',
          "Rename a note or a heading and the links to it follow. Delete it and they show that it's gone. **Linked From**, in the panel on the right, lists every note that links to the one you are reading.",
          '',
          '## Finding your way',
          '',
          '- The first three buttons above your folders switch between **folders**, **tags** and **pinned** notes. This note is pinned.',
          '- The magnifying glass searches titles, tags and the text of every note.',
          '- Click **Split** again while it is on, and the editor and the preview go from one above the other to side by side.',
          '- Right-click a note, a folder, a tag or the text you are writing to see what you can do with it. On a phone, tap **⋯**.',
          '',
          '## Tags stay in a list',
          '',
          'Choose **Tags…** in a note\'s menu to switch its tags on and off. A tag stays in that list even when no note uses it, like `#ideas` right now, so you pick it instead of typing it again and ending up with both `#meeting` and `#meetings`. Rename a tag and it is renamed on every note.',
          '',
          '## Deleting is not final',
          '',
          'A deleted note goes to **Trash** without asking, because you can get it back: open the trash, and restore it from its menu. It is gone for good when you empty the trash.',
          '',
          'The server also keeps earlier versions of the whole vault, encrypted like everything else. The cloud at the bottom of the left pane is where you go back to one, download the vault as a file, or connect storage somewhere else for a second copy.',
          '',
          '## In and out',
          '',
          '**Import** turns Markdown, Word, PowerPoint, PDF, HTML, CSV and a few other files into notes, right here in your browser. A note downloads as Markdown, PDF or Word, and a folder as a ZIP.',
          '',
          '## Nobody can reset your passphrase',
          '',
          'It makes the key that encrypts everything you write, and it never leaves your browser. The server never sees it, so there is no "forgot my passphrase": lose it and your notes stay locked. Save it in a password manager or write it down now, before there is something in here you would miss.',
          '',
          'LucID locks itself after 5 minutes without activity. The watch at the bottom of the left pane changes that, up to 60 minutes.',
          '',
          '## Try it',
          '',
          '- [ ] Press `Ctrl`+`K` and open **Markdown playground**',
          '- [ ] Type `[[` on a new line and link a note, then once more with `#` and pick a heading',
          '- [ ] Rest the mouse on one of those links in the preview',
          '- [ ] Switch `#ideas` on for this note, then off again',
          '- [ ] Delete this note and get it back from the trash',
          '- [ ] Pick a theme and fonts at the bottom of the left pane',
          ''
        ].join('\n'),
        isEncrypted: false,
        tags: ['guide'],
        pinned: true,
        createdAt: now,
        updatedAt: now
      },
      {
        id: playgroundId,
        folderId: startedId,
        title: 'Markdown playground',
        content: [
          '# Markdown playground',
          '',
          'Markdown is plain text with a few marks that turn into formatting. Change something in the editor and watch the preview.',
          '',
          `**Bold**, *italic*, ~~struck~~, \`inline code\`, a [web link](https://github.com/Arelius-D/LucID) that opens in a new tab, and a link to another note: ${noteLink('Start here', startId)}.`,
          '',
          '## Lists',
          '',
          '1. Numbered',
          '2. And nested',
          '   - like this',
          '   - and this',
          '',
          '- [x] Something done',
          '- [ ] Something to do: an `x` between the brackets ticks it',
          '',
          '## Keys',
          '',
          '| Press | To |',
          '| :--- | :--- |',
          '| `Ctrl`+`K` | Find a note or run a command |',
          '| `[[` | Link another note, and with `#` after its name, one of its headings |',
          '| `Ctrl`+`B`, `I` or `U` | Make text bold, italic or underlined |',
          '| `Ctrl`+`S` | Save now. LucID also saves by itself while you write |',
          '| Arrow keys and `Enter` | Move through the list of notes and open one |',
          '',
          'On a Mac, `⌘` takes the place of `Ctrl`. Right-click in the editor for all the formatting in one menu.',
          '',
          '## Code and quotes',
          '',
          '```js',
          '// Name the language after the first three backticks to get the colours.',
          'const live = notes.filter(n => !n.trashed);',
          'console.log(`${live.length} notes`);',
          '```',
          '',
          '> A quote, for the thing you want to find again.',
          '',
          "The panel on the right lists a note's headings: click one to jump to it.",
          ''
        ].join('\n'),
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

// A record is named by the SHA-256 of its bytes: 64 lowercase hex characters, and
// nothing else. A manifest can come from outside this server (pulled from an
// off-site bucket, or a history folder copied in by hand), so every name in it is
// checked before it becomes a path: a name like "../store" would otherwise reach
// outside objects/, and pruning would delete that file (the live vault itself) or
// an off-site copy run would upload it.
const HASH_RE = /^[0-9a-f]{64}$/;

function objectPath(hash) {
  if (typeof hash !== 'string' || !HASH_RE.test(hash)) throw new Error(`not a record name: ${String(hash).slice(0, 80)}`);
  return path.join(OBJECTS_DIR, hash.slice(0, 2), hash + '.json');
}

function readManifest(name) {
  return JSON.parse(fs.readFileSync(path.join(MANIFESTS_DIR, name), 'utf8'));
}

// True when every record a manifest names is a well-formed record name.
function manifestNamesValid(manifest) {
  if (!manifest || typeof manifest.meta !== 'string' || !HASH_RE.test(manifest.meta)) return false;
  const records = manifest.records || {};
  if (typeof records !== 'object' || Array.isArray(records)) return false;
  return Object.values(records).every(list => Array.isArray(list) && list.every(h => typeof h === 'string' && HASH_RE.test(h)));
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
      if (!manifestNamesValid(manifest)) throw new Error('it names records that are not record names');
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
  if (!manifestNamesValid(manifest)) throw new Error(`Revision ${rev} names records that are not record names. Refusing to use it.`);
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
// timestamps. So it asks for the same token that does (WHO MAY ASK), which the
// browser sends because it reads the stream with fetch rather than EventSource.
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
// the bucket is back, and the request log and the cloud panel say so meanwhile.
// `node server.js restore-remote` rebuilds the vault and its history on a new host
// from the bucket alone.
//
// The settings come from one of two places. The installer's (BACKUP_S3_* in the
// environment, from .env) win: they belong to whoever runs the host, and the
// cloud panel shows them as set by the installer. Otherwise the vault's owner can
// connect storage from the cloud panel, and the connection is kept in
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
  marker: () => `${S3.prefix}/vault.json`
};

// A vault's identity off-site: a hash of its salt, which is random per vault and
// already public. Null until the vault has been set up (the seed has no salt), and
// nothing is uploaded before then.
function vaultIdentity() {
  try {
    const v = readData();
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
  recordLogLine(`${new Date().toISOString()} ${text}`);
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

// Where copies go, for the cloud panel: the bucket, the endpoint, the folder in the
// bucket, the region, and whether the installer or the app set it. Never the keys.
function offsiteTarget() {
  if (!S3) return null;
  let host = S3.endpoint;
  try { host = new URL(S3.endpoint).host; } catch (e) {}
  return { bucket: S3.bucket, endpoint: S3.endpoint, host, prefix: S3.prefix, region: S3.region, source: S3.source };
}

// For the cloud panel: where copies go and whether they are reaching it.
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
      if (!manifestNamesValid(manifest)) throw new Error('names that are not record names');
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

const pkg = require('./package.json');
const APP_VERSION = process.env.VERSION || pkg.version || '3.14.0-dev';

// REST Endpoints
app.get('/api/version', (req, res) => {
  res.json({ version: APP_VERSION });
});

// What a browser needs before it has a passphrase: whether a vault is set up here,
// and its key settings, to derive the key and the token from what is typed. The
// salt and the iteration count are no secret (SECURITY.md); nothing a guess could
// be checked against leaves the server without the token (WHO MAY ASK, above).
app.get('/api/kdf', (req, res) => {
  let vault;
  try {
    vault = readData();
  } catch (err) {
    return res.status(500).json({
      error: 'STORE_CORRUPT',
      message: 'Vault file is unreadable. A copy has been preserved on the server; it was not overwritten.'
    });
  }
  const setUp = !!(vault.authVerifier || vault.writeAuth);
  res.json({ setUp, kdf: setUp ? vault.kdf || null : null });
});

// The in-memory tail of the request log, for the in-app server window.
// Metadata only by construction — see the logging middleware above. It names the
// off-site bucket and every address that asked, so it is the vault owner's.
app.get('/api/log', (req, res) => {
  if (!vaultOwner(req, res)) return;
  res.json({ lines: recentLog });
});

// Where off-site copies go and whether they are reaching it, for the cloud panel:
// bucket, endpoint host and folder, never a key. The vault owner's, as the log is.
app.get('/api/backup', (req, res) => {
  if (!vaultOwner(req, res)) return;
  res.json({ offsite: offsiteStatus() });
});

// The vault, its saved states and backups belong to the vault's owner: whoever
// holds the token every save carries, checked by passphraseGate (WHO MAY ASK). A
// vault that has not been set up has no owner yet, so on a new install anyone who
// can reach it may connect storage and restore, exactly as anyone may set it up.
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
  return passphraseGate(req, res, existing, 'WRITE_UNAUTHORIZED');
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
    // A set-up vault goes only to its owner (WHO MAY ASK). Before that it is the
    // starter vault, which holds nothing of anyone's.
    if (!passphraseGate(req, res, vault)) return;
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
  // Counted and locked out like every other wrong passphrase (WHO MAY ASK).
  if (!passphraseGate(req, res, existing, 'WRITE_UNAUTHORIZED')) return;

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
    if (!folders.every(wellFormed) || !notes.every(wellFormed)) return 'Malformed records: the vault was not replaced';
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
  // The same records as the vault, so the same owner (WHO MAY ASK). The browser
  // reads this stream with fetch, which can send the token, not EventSource, which
  // cannot.
  if (!vaultOwner(req, res)) return;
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
  recordLogLine(`${new Date().toISOString()} ${req.method} ${req.originalUrl} open`);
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
//
// Who may ask (WHO MAY ASK, near the top), with the app running, beside it:
// docker exec <app container> node server.js <command> (lucid-app in the bundled
// docker-compose.yml). They change data/access.json, which the running server reads
// again the moment it changes.
//
//   node server.js access                  the allow and deny lists, and every
//                                          address with wrong passphrases counted
//   node server.js unlock <ip|all>         clears an address's count and its wait
//                                          (yours, when you locked yourself out)
//   node server.js allow <ip|range>        never locked out, never refused: your
//                                          own address, or your ISP's range
//   node server.js deny <ip|range>         refused everything, the page included
//                                          (deny 0.0.0.0/0 and ::/0, then allow your
//                                          own, and only you get in)
//   node server.js forget <ip|range>       takes it off both lists
const USAGE = 'Usage: node server.js history | restore <rev> | remote-check | remote-history | restore-remote [rev] | access | unlock <ip|all> | allow <ip|range> | deny <ip|range> | forget <ip|range>';
const ACCESS_COMMANDS = ['access', 'unlock', 'allow', 'deny', 'forget'];

// The access commands. Exit codes: 0 done, 1 refused, 2 wrong use.
function accessCommand(command, argument) {
  const a = readAccess();
  if (a.broken) {
    console.error(`${ACCESS_FILE} is not valid JSON, so nothing was read or changed, and the server refuses everyone but this host until it is fixed. Fix it, or remove it to start with empty lists and no counts.`);
    return 1;
  }
  const now = Date.now();
  if (command === 'access') {
    console.log(`Allowed (never locked out, never refused): ${a.allow.length ? a.allow.join(', ') : 'none'}`);
    console.log(`Denied (refused everything): ${a.deny.length ? a.deny.join(', ') : 'none'}`);
    const counted = Object.entries(a.lockouts).sort((x, y) => (y[1].last || 0) - (x[1].last || 0));
    if (!counted.length) {
      console.log('Wrong passphrases: none counted.');
      return 0;
    }
    console.log(`Wrong passphrases (free: ${FREE_ATTEMPTS}, then a wait of ${FIRST_WAIT_S} s, times ${WAIT_MULTIPLIER} for each failure after it):`);
    for (const [ip, v] of counted) {
      const wait = (v.until || 0) > now
        ? `locked out until ${new Date(v.until).toISOString().replace('T', ' ').replace(/\.\d+Z$/, ' UTC')}`
        : 'may try now';
      console.log(`  ${ip.padEnd(39)}  ${String(v.failures || 0).padStart(4)} failures, last ${new Date(v.last || 0).toISOString().replace('T', ' ').replace(/\.\d+Z$/, ' UTC')}, ${wait}`);
    }
    return 0;
  }
  if (command === 'unlock') {
    if (!argument) { console.error(USAGE); return 2; }
    if (argument === 'all') {
      const n = Object.keys(a.lockouts).length;
      a.lockouts = {};
      writeAccess(a);
      console.log(n ? `Cleared the count and the wait of ${n} address(es).` : 'Nothing was counted.');
      return 0;
    }
    if (!net.isIP(argument)) { console.error(`Not an address: ${argument}. Use one address, or all.`); return 2; }
    if (!a.lockouts[argument]) { console.log(`Nothing counted for ${argument}.`); return 0; }
    delete a.lockouts[argument];
    writeAccess(a);
    console.log(`Cleared ${argument}: it may try again now, with ${FREE_ATTEMPTS} free attempts.`);
    return 0;
  }
  const range = parseRange(argument);
  if (!range) { console.error(`Not an address or a range: ${argument || '(none)'}. For example 203.0.113.7, 203.0.113.0/24 or 2001:db8::/32.`); return 2; }
  const entry = argument.trim();
  const without = list => list.filter(s => s !== entry);
  if (command === 'allow') {
    a.allow = [...without(a.allow), entry];
    a.deny = without(a.deny);
    writeAccess(a);
    console.log(`Allowed ${entry}: never locked out and never refused.`);
  } else if (command === 'deny') {
    a.deny = [...without(a.deny), entry];
    a.allow = without(a.allow);
    writeAccess(a);
    console.log(`Denied ${entry}: refused everything, unless an allowed entry covers it. This host is never refused.`);
  } else {
    const was = a.allow.includes(entry) || a.deny.includes(entry);
    a.allow = without(a.allow);
    a.deny = without(a.deny);
    writeAccess(a);
    console.log(was ? `${entry} is on neither list now.` : `${entry} was on neither list.`);
  }
  return 0;
}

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

// What a failure means, in the app's words: one short line for the cloud panel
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
  if (ACCESS_COMMANDS.includes(command)) return accessCommand(command, argument);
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
