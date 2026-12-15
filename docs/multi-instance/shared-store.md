# Shared store: several LucID servers, one vault

Experimental, on the `exp/shared-store` branch. Not part of a release.

## What it is

Normally one LucID server owns one vault: `DATA_DIR/store.json` is the vault, and
`DATA_DIR/backups` is its history. In shared-store mode the vault lives in an
S3-compatible bucket instead, and any number of LucID servers, on different hosts,
serve that one vault. A load balancer may send any request to any of them, one
request here and the next there; no update is lost, and every open tab sees a
change made through any server within about two seconds.

Nothing changes in the browser. The browser already sends every save with
`If-Match` set to the state it was built on, and merges and sends again when it is
told `412`. In shared mode a save that loses a race against a save on another
server gets exactly that answer.

Without the `VAULT_S3_*` settings below, nothing of this runs and the server works
exactly as before.

## Configuration

| Variable | Default | Meaning |
| :--- | :--- | :--- |
| `VAULT_S3_ENDPOINT` | | The bucket's S3 endpoint, `https://...` (path-style addressing) |
| `VAULT_S3_BUCKET` | | The bucket |
| `VAULT_S3_ACCESS_KEY_ID` | | A key that may read, write, list and delete in that bucket |
| `VAULT_S3_SECRET_ACCESS_KEY` | | Its secret |
| `VAULT_S3_REGION` | `auto` | `auto` for Cloudflare R2, the bucket's own region for AWS |
| `VAULT_S3_PREFIX` | `lucid-vault` | The folder in the bucket that holds the vault |
| `INSTANCE_ID` | the host name | This server's name in the log and in `head.json` |

The first four switch shared mode on, and all four are needed: a server that has
only some of them refuses to start, so half a configuration can never start a
separate vault of its own. Every server of one vault gets the same `VAULT_S3_*`
values and its own `DATA_DIR` and `INSTANCE_ID`.

`BACKUP_KEEP_RECENT`, `BACKUP_KEEP_HOURS`, `BACKUP_KEEP_DAYS` and
`BACKUP_KEEP_WEEKS` set retention in the bucket as they set it for the local
history; the newest 20 states are kept whatever they say. `BACKUP_DIR` is not used
in shared mode: the bucket is the history.

## Bucket layout

Under the prefix, exactly the layout of the local history (`BACKUP_DIR`) and of the
off-site copy, so the same bytes are checked by the same code:

```text
<prefix>/objects/<ab>/<sha256>.json    one record (a note, a folder, a tag, or the
                                        vault's key metadata), named by the SHA-256
                                        of its canonical bytes; never changes
<prefix>/manifests/<rev>-<time>.json   one per state: format "lucid-history/1",
                                        rev, parent, parentManifest, writtenAt,
                                        source, storeSha256, meta, records
<prefix>/head.json                     the live state
```

`head.json`:

```json
{
  "format": "lucid-head/1",
  "rev": 896,
  "manifest": "0000000896-20261215T013306738Z.json",
  "storeSha256": "<hash of the whole live vault: the ETag every browser holds>",
  "parentSha256": "<the state it replaced>",
  "writtenAt": "2026-12-15T01:33:06.738Z",
  "instance": "FB"
}
```

A manifest written in shared mode carries one field the local history does not:
`parentManifest`, the name of the manifest of the state it was built on. The code
that verifies a state ignores it; history listing and retention use it (see
"Abandoned saves" below). The first state, written by the first server to find the
bucket empty, is the starter vault, `source: "seed"`, revision 1.

Each server also keeps, under its own `DATA_DIR`:

- `cache/objects/<ab>/<sha256>.json` and `cache/manifests/<name>`: copies of what
  it has read from the bucket. They never change, so each is fetched from the
  bucket once; retention trims the cache to what the bucket still holds.
- `store.json`: a copy of the newest state this server has seen, written whenever
  that changes. It is never read as the truth while shared mode is on. A server
  that restarts while `head.json` still names that state reads nothing from the
  bucket to serve it. The operator commands and a later start without shared mode
  find the vault there.
- `cache/store-json-is-a-copy`: says that `store.json` is such a copy. On the first
  start in shared mode, a `store.json` already there is the server's own vault from
  before, and it is moved aside to `store.json.before-shared-<time>`, never
  overwritten.

## How a save works

1. The request waits for this server's previous write to finish. Writes of one
   server run one at a time; this only spares two saves of the same server a
   pointless race against each other. Correctness does not depend on it.
2. `head.json` is read with `If-None-Match: <the ETag last seen>`: `304` when it
   has not changed, one small GET either way. Every check of the save (the write
   token, `If-Match`, `428`, `412`) is made against this `head.json`, never against
   anything cached from before.
3. The next state is built exactly as a single server builds it. A save that
   changes nothing is answered at once, as before.
4. The records the live state does not already hold are uploaded, write-once
   (`If-None-Match: *`). A record already in the bucket from an older state is
   written again, so that its age starts over (retention removes a record nobody
   names only once it is 15 minutes old).
5. The manifest is uploaded write-once, with `rev` = the live revision + 1 and
   `parent` = the live revision, under a name nothing else has (a name that is
   taken is never used: the next millisecond is).
6. `head.json` is replaced with `If-Match: <its ETag from step 2>`. The bucket
   applies that condition atomically.
   - `200`: the save is live. The browser gets `200`, the new ETag and the new
     revision, and every live stream on this server gets the change at once.
   - `412` (or `409`, AWS's answer to a conditional write racing another on the same
     key): another save replaced `head.json` first. The manifest of this save is
     deleted, `head.json` is read again, and the browser is answered `412
     STALE_WRITE` with the ETag of the state that won, exactly as a stale save is
     answered by a single server. The browser merges and sends again.
   - No answer, or a `5xx`: the attempt may or may not have been applied. It is
     sent again (same bytes, same condition) up to twice. If it is still unknown,
     `head.json` is read: if it names this save's manifest, the save is live;
     if it has moved past this revision, the save lost; otherwise the browser is
     answered `503` and the manifest stays, because the attempt may still land
     (see "Abandoned saves").
   - Any other refusal (`4xx`): the manifest is deleted and the browser is
     answered `503`.

A whole vault sent with `If-Match: *` (the POST of pages from before the revision
guard) is not tied to the state it lost to: it is built again on the new
`head.json`, up to four times, as one server would have taken it.

A save that took more than 5 minutes to reach step 6 (a process paused, a suspended
VM) is abandoned before it touches `head.json`, because retention elsewhere may
have removed records it wrote meanwhile.

Before its first write, each server proves that the bucket honours the two
conditions: it writes a test object, writes it again with `If-None-Match: *`
(must be refused with `412`), writes it with `If-Match` on a wrong ETag (must be
refused with `412` or `409`), and deletes it. A bucket that ignores either
condition would let two saves overwrite each other unnoticed: against such a
bucket nothing is written, and `/health` says why.

## Reads

`GET /api/store` reads `head.json` the same way (one conditional GET), then serves
the state it names: put back together from its manifest and records (from the
cache, or the bucket, each record checked against its hash), verified against
`storeSha256` by the same code a restore uses, and kept in memory (the last 8
states). The answer holds what a single server would send for that vault:
`writeAuth` left out, the state's hash as the ETag, the revision as `rev`. Only the
order of the top-level keys may differ (a state put back together lists its key
metadata first); the content, and so the hash, is the same.

## Live sync across servers

A live stream (`GET /api/events`) works as before on each server. In addition, while
a server has at least one stream open, it reads `head.json` every 2 s (conditional,
so `304` while nothing changes). When `head.json` names a state its streams have
not been sent, it sends them the change list from that state to the new one, in
the same `event: change` format, with the same `from`, `to`, `rev` and `id`. When
the last stream closes, the polling stops.

A tab that connects names the state it holds (`?since=` or `Last-Event-ID`). That
state may be one this server never saw. It is looked up through every manifest
this server has read (it learns the state each one records), and else in the
newest manifests of one listing of the bucket (the listing is used again for a
minute; up to as many manifests as retention keeps are read, each once, then
cached). When the state cannot be found, the tab is told to read the whole vault,
as a single server tells a tab whose state has been pruned.

## History, restore, retention

The history panel, `/api/backup/states`, restore (`POST /api/backup/restore`),
restore from a file (`POST /api/backup/import`) and the download all work on the
bucket. "This server's history" is the shared history. The panel's list is read
from a fresh listing each time it is opened, so it never shows a state retention
has just removed.

A restore makes an old state live again through the same compare-and-swap as a
save. The state it replaces is in the history already, because it was `head.json`.
If a save on another server lands in the same moment, the restore is answered
`409 BUSY` and nothing is changed.

Retention runs on every server, at most every 10 minutes each (the first run 2 to
12 minutes after start, then every 10 to 12 minutes, at random), against a listing
of the bucket:

1. Records are listed first, then `head.json` is read, then the manifests are
   listed. A save that lands in between has its manifest listed.
2. Abandoned saves (below) are deleted.
3. Generational retention over the states, by the same rule as the local history.
   The live state and the newest 20 (by revision, whatever the servers' clocks
   say) are never deleted.
4. Records no remaining manifest names are deleted, but only those whose
   `LastModified` is more than 15 minutes old: a save writes its records before its
   manifest. Before each record is deleted, `head.json` is read again; if it has
   moved, the rest waits for the next run.

Every delete is idempotent, so two servers running retention at once are harmless.
A bucket that refuses deletion (a lock) keeps what it refuses, as with the off-site
copy. `node server.js retention` runs one pass by hand.

### Abandoned saves

A save that lost the race deletes its own manifest. A server that stops between
uploading its manifest and replacing `head.json` (killed, or cut off from the
bucket) leaves that manifest behind: a revision the vault was never in. Walking
`parentManifest` from `head.json` gives the line of states the vault was in. A
manifest whose revision is on that line but which is not on it is abandoned: it
is never listed, and retention deletes it. No write can ever make it live, because
`head.json` has moved past the ETag it was conditional on. A manifest with a
revision above the live one is a save in flight or one that stopped: it is neither
listed nor deleted until a later save takes its revision.

## Off-site backup in shared mode

The off-site backup (`BACKUP_S3_*`, or storage connected in the app) still works,
independently, and copies the shared history to a second place, in the same layout
and the same bytes: every server copies the same states under the same names, so
any number of them can copy to one place. In shared mode nothing is deleted there;
use a lifecycle rule of the provider to age copies out if needed. Each server
copies right after its own saves and after each retention run, so give every server
the same `BACKUP_S3_*` settings. Storage connected in the app is kept per server
(`DATA_DIR/offsite.json`).

Off-site backup refuses to run when its bucket and folder overlap the shared
store's (the same bucket, one folder equal to or inside the other): retention would
delete its copies, or take them for its own. The start-up log says so:

```text
Off-site backup: NOT RUNNING, it would write into the shared vault store itself (bucket lucid-test: lucid-vault/ and lucid-vault/ overlap); give off-site backup another bucket or folder
```

A state that only the off-site copy still has can be restored from the history
panel ("off-site only") or with `node server.js restore-remote <rev>`; it is
committed into the shared store like any restore.

## Health and outages

`/health` answers `200` with `instance` and the live `head` revision while the
bucket answers. When the last read of `head.json` failed or is older than 30
seconds, it reads `head.json` once more; if that fails, it answers `503` with the
reason, so a load balancer stops sending requests to a server that could not serve
them. It turns `200` again by itself as soon as the bucket answers, without a
restart.

While the bucket cannot be reached:

- reads answer `503 STORE_UNAVAILABLE`, saves `503` ("Nothing was saved; try
  again"). `head.json` is replaced whole or not at all, so it never holds part of a
  save. The browser keeps the unsaved changes and sends them again later, as it
  does when a single server is down.
- open live streams stay open; a stream that opens is closed again, and the
  browser reconnects later.
- with tabs open, each server notices within one poll (2 s); without, within 30 s
  plus the load balancer's check interval.

## Guarantees

- No lost update. Of two saves built on the same state, on any two servers, exactly
  one becomes live; the other is answered `412` with the winner's ETag, and the
  browser merges it in and sends it again. A save answered `200` is in the live
  state. This rests on the bucket's atomic conditional `PutObject`, which each
  server checks before its first write.
- `head.json` always names a complete, verifiable state: records first, then the
  manifest, then `head.json`, which is replaced whole or not at all. A server killed
  at any point leaves at most unreferenced records and one abandoned manifest.
- A state is only ever served after its hash is verified.
- Cross-server live sync within about 2 s while a tab is open (one poll interval).
- Read-your-writes across servers: a save answered by one server is read by any
  other on the next request (every request reads `head.json` first, and the bucket
  is strongly consistent).

## Provider requirements

The bucket must apply `PutObject` with `If-None-Match: *` and with `If-Match:
"<etag>"` atomically, answer `412` (or `409`) when the condition fails, and be
strongly consistent for reads and listings after writes.

- Cloudflare R2: documents conditional `PutObject` and strong consistency. Yes,
  tested (below). One trap, handled: when the client accepts gzip (as `fetch` does by
  default), R2 compresses any answer large enough and sends a weak ETag (`W/"…"`)
  with it, which its strict `If-Match` never matches. A server that learned
  `head.json`'s ETag from such a read could never commit. Every request to the
  bucket therefore asks for an uncompressed answer (`Accept-Encoding: identity`), and
  a weak ETag that arrives anyway is used without its `W/`.
- AWS S3: documents `If-None-Match` and `If-Match` on `PutObject` (and may answer
  `409 ConditionalRequestConflict` to a conditional write racing another, which is
  treated as `412`) and strong consistency. Yes.
- Backblaze B2, Wasabi, Garage: no conditional writes. No: they would allow lost
  updates, and the start-up check refuses them.
- Versity S3 Gateway (posix backend), used for the tests below: honours both
  conditions (verified with racing writes, see below).

Versity and Cloudflare R2 were tested in this work; AWS was not.

## Cost

Requests per server (Cloudflare R2 classes; AWS is similar):

- While a tab is open on a server: one `GetObject` of `head.json` every 2 s (Class
  B, whether answered `304` or `200`). Two servers polling around the clock is
  2 × 30 × 24 × 3600 / 2 ≈ 2.59 million Class B requests a month, inside R2's free
  10 million.
- Each read of the vault: one conditional `GetObject` (Class B); records and
  manifests are read once per server, then cached.
- Each save: one `PutObject` per new or changed record (usually one), one for the
  manifest and one for `head.json` (Class A).
- Listings (Class A) are used rarely: when a tab names a state the server cannot
  find otherwise (one listing, used again for a minute), when the history panel is
  opened, by the off-site copy (cached for a minute), and by retention (records and
  manifests, at most every 10 minutes per server).
- At start: the conditional-write check (three `PutObject`, one `DeleteObject`).

## Operator commands

In shared mode, `history`, `restore <rev>` and `restore-remote [rev]` act on the
shared store, and `retention` runs one retention pass. They go through the same
compare-and-swap as a save, so they are safe to run while the servers run.

```text
node server.js history | restore <rev> | retention | remote-check | remote-history | restore-remote [rev]
```

## Logging

The request log keeps its one line per request. In shared mode every line also
says which server answered (`instance=`), and a save says the revision it ended at
and whether its compare-and-swap on `head.json` won or lost:

```text
2026-12-15T01:41:18.938Z GET /api/store 200 18ms instance=RB
2026-12-15T01:41:19.770Z PATCH /api/store 200 28ms notes=+1/-0 folders=+0/-0 tags=same newest=2026-12-15T01:41:19.739Z bytes=439 history=ok instance=RB head=4 cas=ok
2026-12-15T01:41:20.484Z PATCH /api/store 412 31ms notes=+1/-0 folders=+0/-0 tags=same newest=2026-12-15T01:41:20.450Z bytes=447 instance=RB head=9 cas=lost
```

`head=` is the revision the save ended at (for a lost one, the revision that won).
A save refused before it was committed (`401`, `412` on `If-Match`) has `head=`
but no `cas=`; one that could not even read `head.json` has neither; `cas=error`
marks a save whose upload failed. Retention and start-up events get their own
lines (`shared store: ...`, `shared store retention: ...`).

## Moving a vault into a shared store

The first server to find the bucket empty writes the starter vault; a server's own
`store.json` from before shared mode is moved aside, never used. To bring an
existing vault in: download it as a file from the server panel of the single
server, start the shared servers, and restore it from that file (the starter vault
has no owner, so anyone may restore into it, as anyone may set it up).

## Limitations

- A server saving continuously can starve another: a save that keeps losing is
  merged and sent again by the browser three times, then retried later. Browsers
  save after pauses in typing, so this needs continuous writes from elsewhere.
  It is the same with two tabs on one server.
- Writes of one server run one at a time; a bucket that is slow to answer delays
  the saves queued behind it (each request to the bucket gives up after 30 s, a
  read of `head.json` after 5 s).
- S3 has no conditional delete, so retention cannot delete a record on condition
  that nothing names it. A save that names an old, unreferenced record again
  rewrites it (its age starts over), and retention reads `head.json` before every
  record it deletes and stops when it moved; a save that rewrites such a record and
  becomes live within the one delete request of that record is not excluded.
- An abandoned manifest above the live revision stays until a later save takes its
  revision.
- The state a reconnecting tab names is looked for in at most as many manifests as
  retention keeps; older, the tab reads the whole vault (as with a single server).
- The off-site copy is append-only in shared mode.
- `head.json` disappearing after a server has read it makes that server refuse
  (`503`) rather than start a new vault over the old one: after deliberately
  emptying the bucket, restart the servers.
- Tested against Versity S3 Gateway v1.12.0 and Cloudflare R2, with the servers on
  one host. Not tested: AWS, a bucket that ignores conditional writes (the start-up
  check), the internal retry
  of an `If-Match: *` save that loses, and a restore that loses its race (`409
  BUSY`).

## What was tested

All on one Raspberry Pi 5, against Versity S3 Gateway v1.12.0 (posix backend) in a
container on `127.0.0.1:4290`, with LucID servers in `node:24-alpine` containers on
the host network. The scripts are in `test/shared-store/` (see its `lucid.sh` for
the exact commands); the browser is replaced by `client.mjs`, which speaks the
protocol `public/app.js` speaks: PBKDF2-SHA256 with 600 000 iterations and a random
salt, the separate write-token key, AES-GCM records, the first setup as one POST of
the whole encrypted vault, then PATCH change lists with `If-Match`, and on `412` a
fresh read and the same change sent again. Passphrase `12345`.

The bucket itself (`probe-s3.mjs`): 50 races of two `If-None-Match: *` uploads of
one new key gave exactly one `200` and one `412` every time; 50 races of two
uploads with the same `If-Match` gave exactly one `200` and one `412` every time
(the `200`'s ETag equal to the ETag a GET returns); a GET with the current ETag in
`If-None-Match` gave `304`; listings carry `LastModified`.

Two servers, A (port 4201) and B (4202), same bucket and prefix, own `DATA_DIR`
and `INSTANCE_ID`:

| Test | Result |
| :--- | :--- |
| Seed and setup | A wrote the starter vault as revision 1, B served the same ETag; the setup POST through A (revision 2) was read through B with the same ETag, `writeAuth` not in the body |
| (a) write through A, read through B | same ETag, read 33 ms after the write; the reverse (B, then A) too |
| (b) 50 rounds, one PATCH through A and one through B at the same moment on the same ETag | exactly one `200` and one `412` in 50 of 50; all 50 refusals decided by the compare-and-swap on `head.json` (`cas=lost`), none by the `If-Match` check; every `412` carried the winner's ETag; every loser accepted on its first retry; 100 of 100 notes present and decrypting to the text written; 0 lost |
| (b) again, 200 rounds | 200 of 200; winners A 101, B 99; 400 of 400 notes present and correct; 0 lost |
| (c) SSE on B, write through A, 10 times | 10 of 10 received with the right `from`, `to`, `id` and the note; 283 ms to 1376 ms after the write was answered (median 775 ms) |
| (f) restore of an older state through B, SSE on A | restored revision 513 as 515; A's stream got the change list (from the pre-restore ETag to the restored one, one note removed) 746 ms later |
| (e) A killed (`docker kill`) during a burst of writes through A, while B also writes, 3 times | after each: `head.json` names a complete state that verifies, no record missing, no duplicate revision; every write acknowledged with `200` present (A: 78, 62, 74; B: 55, 56, 55, all of them); B kept serving and writing |
| (e) the moment between manifest and `head.json`, simulated (`crashsim.mjs` leaves what a server killed there leaves) | the abandoned manifest (revision 896 above the live 895) was not listed and not deleted; after B committed the real 896, the history listed one 896, and a retention pass deleted the abandoned one |
| (d) bucket stopped (`docker stop`), no tab open | `/health` `503` on A after 26.6 s and on B after 27.1 s; reads and PATCHes `503` on both; `head.json` byte for byte unchanged; bucket started again: both `200` within 0.3 s, without a restart; writes through A and B accepted |
| (d) the same with a live stream open on each server | `503` on both 0.6 s after the stop, `200` 0.2 s after the start; the streams stayed open, and both received the next save (B 0.2 s after A) |
| Seed race: both servers started while the bucket was down, then one GET to each at the same moment, 5 times | one server wrote the starter vault, the other lost the race on `head.json`, said so in its log and served the winner's; one manifest left, the same ETag from both, every time |
| Retention | one pass removed 875 states of 895, kept the newest 20; records unreferenced but younger than 15 minutes stayed; a later pass on an older prefix removed 33 records older than 15 minutes; afterwards every remaining state in every prefix was complete and verified (`allstates.mjs`) |
| Off-site backup | refused, with the log line above, for the same folder and for a folder inside the vault's; to another folder: 21 states and 718 records copied, names and bytes identical to the shared store's; a state retention had removed from the shared store was restored from the off-site copy and reached A's stream |
| First start on a single server's `DATA_DIR` | its `store.json` moved aside unchanged (same SHA-256), the shared vault served |
| `store.json` copy | on all four servers, the hash of `store.json` equal to `head.json`'s `storeSha256` |
| Operator commands | `history`, `restore 700` (recorded as 717, while the servers ran), `retention`, refusals |
| Single server (no `VAULT_S3_*`) | the same scenario (`single.mjs`: seed, setup, PATCH, stale, `428`, `401`, `400`, no-op save, live stream catch-up and change, history list, restore, refused restore of the starter vault, download, restore from a file, request log, files on disk, manifests) against the unchanged `f12e8ae` and against this branch: the normalised outputs are identical; with off-site backup on, 6 states and 18 records copied, `remote-check` and `remote-history` work |

### Cloudflare R2

The same tests against a real R2 bucket (a throwaway folder in a dev bucket, deleted
afterwards), two servers on one host (ports 4231 and 4232), `VAULT_S3_REGION=auto`:

- The bucket itself, 50 rounds each: two racing `If-None-Match: *` uploads, and two
  racing uploads with the same `If-Match`, gave exactly one `200` and one `412`
  every time; a conditional GET with the current ETag gave `304`.
- **Before the fix above, the second server could never commit.** Its compare-and-swap
  on `head.json` was refused 451 times out of 451, even with no other save in
  flight: it had learned `head.json`'s ETag from a gzipped read, as `W/"…"`. The
  first server only won because it always wrote on top of the ETag of its own last
  write. In the 50-round test the first server won all 50 and none of the second's
  50 notes got in. Nothing was lost silently (every refusal was a `412`), but on
  R2 the store was single-writer. A read of `head.json` with and without
  compression showed the cause: `W/"9dc6…"` with `Content-Encoding: gzip`,
  `"9dc6…"` without.
- **After the fix:** setup and (a) as above, now in both directions; (b) 50 rounds:
  exactly one `200` and one `412` in 50 of 50, winners A 25 and B 25, every loser
  accepted on its first retry, 100 of 100 notes present and decrypting to the text
  written, 0 lost; (c) 10 of 10 changes through A on B's stream, 380 ms to 2269 ms
  (median 963 ms); verify: `head.json` names a complete state, no revision with two
  manifests, none above `head.json`, both servers serving `head.json`'s state.
