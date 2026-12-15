# Replicas (experimental)

Two or more LucID instances, each with its own data directory (its own `store.json`
and its own history), hold the same vault and copy it to each other, server to
server. Each keeps working on its own while it cannot reach the others, and they heal
by themselves when they can again, without losing a change.

The case it was built for: one instance on a Raspberry Pi at home, whose VPN
sometimes cuts it off, and one on a rented server. A gateway in front sends browsers
to one of them; normally everyone uses A, and B takes over while A is down.

Without `PEERS` nothing of this runs: a single instance behaves exactly as before
(the tests below check that against the commit this branch started from).

## Setting it up

Every replica gets the same vault through replication. Set the vault up through one
of them only; the others take it, key metadata and write check included, on their
first pull.

| Variable | Meaning |
| :--- | :--- |
| `PEERS` | The other replicas, comma-separated base URLs as this server reaches them, e.g. `http://10.8.0.2:3000`. Setting it turns replication on. |
| `PEER_TOKEN` | A secret all replicas share, at least 16 characters (`openssl rand -hex 32`). Required with `PEERS`. |
| `INSTANCE_ID` | This replica's name. Defaults to the host name, which in Docker is the container id and changes when the container is recreated: set it. |

A replica refuses to start (exit 1, one line saying why) when `PEERS` is set and
`PEER_TOKEN` is missing or short, when a peer address is not `http://` or
`https://`, or when `BACKUP_DIR=off` (replicas copy the history to each other).

The peers talk plain HTTP or HTTPS with a certificate Node trusts. The token travels
in every request, so peers should reach each other over a private network (a VPN, a
WireGuard link, a Docker network), or over HTTPS.

The gateway should send each browser to one replica at a time: active/standby
(everyone on A, B while A is down), or sticky sessions. See "What can still go wrong"
for why load-balancing single requests across replicas is not supported.

Off-site backup: give every replica its own `BACKUP_S3_PREFIX` (see below).

## How it works

### Commits and the lineage

Every recorded state (manifest) is now also a commit. A manifest gains:

| Field | Meaning |
| :--- | :--- |
| `commit` | The commit's own name (a SHA-256). |
| `parents` | The commits it was made from: the revision before it, or the two heads a merge joins. |
| `parentHash` | The state hash (`storeSha256`) of the state it was built on: this instance's head before it. |
| `mergeOf` | For a merge: the two state hashes joined, sorted. |
| `origin` | The `INSTANCE_ID` that wrote the manifest. |

Manifests written before this have none of these; they are read as a chain in
revision order, each named from its file name and state, so two copies of the same
history name them alike.

Commits, not state hashes, decide who is behind whom. A state hash says what the
vault holds, not where in its story that is, and the same hash comes back: a restore
of an older revision brings back that revision's exact hash, and so does a note
created and then deleted with nothing else changed in between (both are in the
tests). Comparing hashes, a replica would take the newer state for an old one and
never follow; with commits, the restore is simply a new commit after the old head.

Retention deletes manifests, so the commits a replica's head descends from are also
kept as one short line each in `BACKUP_DIR/lineage.jsonl` (the newest 50,000; rebuilt
from the manifests when lines are missing). It holds this replica's own commits and
the ones it took or merged from a peer, and nothing else: every state it names is one
the head has come through.

### Pulling

Every 5 seconds, at start, and at once when a peer says it has written something
(after every commit a replica tells every peer, without waiting for an answer), each
replica asks every peer for its newest commit:

| What the peer has | What happens |
| :--- | :--- |
| A different vault (another salt) | Nothing, ever: logged and shown as a problem. |
| Nothing set up yet | Nothing; it takes this replica's vault on its own pull. |
| This replica's head, or a commit in its lineage | Nothing: the peer is behind and catches up on its own pull. |
| A commit that follows from this replica's head | Taken as it is (a fast-forward): the same commit, and the same state bytes, so the same hash. Recorded as a revision with `source: "replica"`. |
| This replica has no vault, or only the starter notes | The peer's vault is taken whole. |
| Anything else: both wrote while apart | Merged (below) and recorded with `source: "merge"`. |

Only what is missing moves: the peer's commits back to where they meet this
replica's lineage, the manifest of the state needed, and the records (objects) not
already held, each checked against the hash it is named by, the whole checked
against the state's hash. Taking or merging goes through the same steps as a save:
`store.json` written, the history recorded and pruned, every open tab sent the change
on its live stream, the off-site copy scheduled, the peers told.

### The merge

A merge runs on ciphertext; no replica reads a note. It compares, per folder and per
note (by id), the two heads with the newest commit both have (the merge base; if
several qualify, the one with the highest name, so both replicas choose the same):

| Record | Result |
| :--- | :--- |
| Changed on one side only | That side's version. |
| Changed the same way on both | Kept once. |
| Deleted on one side, untouched on the other | Deleted. |
| Deleted on one side, changed on the other | The changed one: losing an edit is worse than undoing a delete (the browser's rule too). |
| A note changed differently on both | The version with the later `updatedAt` wins (equal times: the higher hash of its bytes). The loser's `title`, `content` and `updatedAt` are attached to the winner as `conflictRemote`. If the winner already carries a `conflict` or `conflictRemote`, it keeps that one and the loser lives on in the history only. |
| A folder changed differently on both | The one whose bytes hash higher; the other lives on in the history. |

The tag library (a list of encrypted strings) merges as a set: a tag added on either
side is kept, a tag removed on one side and still on the other is removed. The key
metadata (`schemaVersion`, `kdf`, `authVerifier`, `writeAuth`, anything else at the
top level) must be identical on both sides; when it is not, nothing is merged, the
log says so, and `GET /api/backup` shows it under `replicas`.

Order: the side whose head hash is higher gives the order of each list; records only
the other side has go on top, where the browser puts records new from elsewhere.

The merge is deterministic and symmetric: nothing in it depends on which side is
"ours". Two replicas merging the same two heads at the same moment write
byte-identical vaults, and the merge commit is named from its parents and its state
alone, so both record the same commit and simply agree afterwards. No ping-pong.

When neither side holds the base state any more, the merge starts from an empty
vault (and logs that): every record that differs is then kept, and a note that
differs carries the other version as a conflict. Nothing is lost, but there are more
conflicts than needed. To keep that from happening after a long time apart, each
replica keeps the newest state it knows it shares with each peer out of retention
(`BACKUP_DIR/replicas.json`), and can fetch the base from the peer when it lacks it.

### What the browser sees

The browser (`public/app.js`, `decryptConflict`) turns `conflictRemote` into the
note's ordinary `conflict` when it decrypts the vault: the bar above the note shows
"also changed elsewhere, on the same lines", with Show the other version, Use the
other version and Keep mine, as for a conflict found in the browser. The next save of
that note writes the conflict the usual way and no longer carries `conflictRemote`.
A note that already has a `conflict` keeps it, and its `conflictRemote` rides along
untouched. When the other version's title and text are the note's own, no bar is
shown.

The same tag added on both replicas while apart arrives as two ciphertexts of one
name. The browser already reads the library into sets (`absorbInUseTags`, `mergeSet`,
`tagVocabulary`), so it shows one tag, and the library is written back with one entry
the next time it changes. Deduplicating inside `decryptVaultIntoState` itself would be
wrong: `adoptSyncBase` pairs the decrypted tags with their ciphertexts by position.

Pages loaded before this change do not know `conflictRemote`: they show no bar for
it, and carry it along untouched when they save the note.

## Never older than the browser has seen

A browser cannot tell an older vault from a newer one. When its save is refused (412)
or it gets a change it cannot apply, it reads the whole vault and merges it into what
it holds, and a record missing there and untouched in the tab counts as deleted
elsewhere. A browser switched to a replica that is behind would drop what it saw on
the other one. So a replica never answers a tab with a state older than the one the
tab names:

* A save (PATCH, POST) whose `If-Match` names a state this replica's lineage does not
  hold first pulls from every peer, for at most 3 seconds. Only for a request carrying
  this vault's write token, so nobody else can make a replica pull.
  * Known by then: the save goes on as always (412 when the state is older than the
    head; the vault the browser then reads is newer than its own).
  * Still unknown, and some peer could not be asked (unreachable, too slow, or its
    vault could not be merged): **503** `{"error": "NOT_CAUGHT_UP"}` with
    `Retry-After: 2`. The browser treats any failure other than 412 as "not saved":
    it keeps the changes, says so once, and tries again every 30 s and whenever its
    live stream reconnects (`saveStoreNow`, `noteUnsaved`).
  * Still unknown although every peer answered: no replica holds it (a tab older
    than any lineage reaches back). The save is answered as a single server answers
    it (412).
* The live stream (`GET /api/events?since=…`) does the same with the state a tab
  names. Instead of `{full: true}` (which makes the tab read and merge the whole
  vault) it answers **503** while a peer could not be asked; the browser's
  EventSource then fails and the tab connects again after 1, 2, 4 … up to 30 seconds.
  `{full: true}` is sent, as before, only when every peer answered.
* A first save (POST) on a replica that holds no vault yet also pulls first, so a
  replica that was started while cut off does not offer a second vault once a peer
  answers. If it took a peer's vault meanwhile, the browser's first save is refused
  (401: the write token is not that vault's) and the page, reloaded, shows that vault.

### What can still go wrong

* **A new tab, or a reload, on a replica that is behind** holds no state yet, so there
  is nothing to compare: it shows what that replica has, which may be older. Nothing
  is lost: its saves build on that state and the merge after healing joins them with
  the newer one. But it may show older text, and an edit to an older version of a note
  becomes a conflict to choose from.
* **`GET /api/store` carries no state**, so it cannot be held back. With
  active/standby or sticky routing the read and the save of one tab go to the same
  replica, and the guard above covers it. A gateway that spreads single requests
  across replicas could send a tab's save (412) to one and its read to another that
  is behind; the tab would then drop, from its own view, records only the other
  replica has. They are not deleted on any server (a change list removes only ids the
  tab's own base had), and they come back with the next merge, unless the replica
  that had them is lost for good first.
* **A state only a replica that is gone for good ever had**: a tab holding it can
  never save to the others (503 until it is reloaded). Its changes are still in the
  tab; copy them out, reload, paste.
* **Split brain is allowed by design**: while apart, both sides take saves. Healing
  merges them; the same note changed on both shows a conflict, never a silent
  overwrite. But a delete on one side can be undone by an edit on the other, and of a
  note that lost, only its title and text stay on the note: its other changes (moved
  to another folder, tags, pinned, trashed) are in the history only. A folder renamed
  on both sides keeps one name; the other is in the history.
* **The winner of a conflict is decided by `updatedAt`**, the time the browser that
  saved it had. A browser with a clock far off wins or loses accordingly; the other
  version is kept either way.
* **A vault set up on a replica that could not reach a peer that already had one**:
  two vaults. They are never mixed; the replica's status says "different vault".
  Stop it, move its data directory aside, start it again: it takes the peer's vault.
* **Replacing the vault with a different one** (Restore from a file with another
  vault) on one replica: the others refuse it as a different vault. Reset them the
  same way.
* **Key metadata that differs for the same vault** (not something the app does): not
  merged, reported.
* Not tested: three or more replicas (the design handles any number; every replica
  should list all others), vaults of thousands of notes, the lineage reaching its
  50,000-commit limit, a gateway in front.

## Off-site backup with replicas

Each replica copies its own history to the bucket and deletes from it what its own
retention deletes. Two replicas sharing one prefix would delete records the other's
states still need. So each replica needs its own `BACKUP_S3_PREFIX`, and this is
enforced: the first replica to copy to a prefix claims it (`<prefix>/instance.json`,
written once, naming its `INSTANCE_ID`), and another replica pointed at the same
prefix refuses to copy there: the server panel shows "Folder taken: … holds another
replica's backups (A)", and connecting storage in the app to such a prefix is
refused. A replica logs a reminder at start when off-site backup is configured.

Because the claim names the `INSTANCE_ID`, an instance whose name changed (the
default host name of a recreated container) finds its own prefix claimed by its old
name; the message says to set `INSTANCE_ID` to that name. A prefix used before
replicas were turned on has no claim yet, and the first replica to copy takes it.

## The replica API

Only with `PEERS` set, and only with `Authorization: Bearer <PEER_TOKEN>` (compared in
constant time); 401 otherwise. It serves the history whole, write check included,
which no other route does. Requests are not written to the request log (they come
every few seconds); what they change is logged as `replica:` events, and so is every
request refused for a wrong or missing token.

| Route | |
| :--- | :--- |
| `GET /api/peer/state?limit=N&before=K` | `{format: "lucid-replica/1", instance, identity, claimed, head: {commit, hash, rev, writtenAt}, entries, next}`. `identity` is the vault's identity as off-site backup names it (SHA-256 of `lucid-vault`, a bar, and the kdf salt). `entries` is the lineage, newest first, `limit` at a time (0 by default, at most 2000): `{commit, parents, storeSha256, writtenAt, origin, mergeOf?}`. `next` is the `before` for the page after, or null. |
| `GET /api/peer/manifest-for/:hash` | The manifest of a state this replica holds; 404 otherwise. |
| `GET /api/peer/object/:hash` | One record as stored; 404 if not held. |
| `POST /api/peer/objects` | `{hashes: [...]}` (at most 1000) → `{objects: {<hash>: <stored text>}}`, leaving out any not held. |
| `POST /api/peer/notify` | 202; pulls from every peer now. |
| `GET /api/peer-status` | Per peer: `url`, `instance`, `reachable`, `lastPullAt`, `lastOkAt`, `lastError`, `problem`, `theirHead`, `inSync`, `lastMergeAt`, `lastAdoptAt`, `sharedState`; and this replica's `instance`, `head`, `lastMergeAt` and lineage size. |

`/health` is unchanged: 200 while the instance serves. `GET /api/backup` (read by the
server panel, no token) gains a `replicas` field with only `instance`, and per peer
`instance`, `reachable`, `inSync` and `problem`; no addresses. It is absent without
`PEERS`.

## Files

| Where | What |
| :--- | :--- |
| `BACKUP_DIR/manifests/*.json` | Gain `commit`, `parents`, `parentHash`, `origin`, and for merges `mergeOf`, `mergeBase`, `mergedWith`; for a revision taken from a peer, `replicaOf`. Written in single-instance mode too, so turning replicas on later starts from a named history. |
| `BACKUP_DIR/lineage.jsonl` | Replicas only: one line per commit the head descends from. |
| `BACKUP_DIR/replicas.json` | Replicas only: per peer, the newest state known to be on both sides (kept from retention). |
| `<prefix>/instance.json` in the bucket | Replicas only: which replica's backups the prefix holds. |

## What was tested

`test/replicas/` holds the tests: `lib.mjs` (a client with the browser's crypto and
wire protocol: PBKDF2-SHA256 600,000 iterations, AES-GCM, the write token, the first
save of the whole vault, change lists), `proxy.mjs` (a TCP proxy between the replicas
that can cut the link, or swallow it), `scenarios.mjs`, `client-code.mjs` (runs
functions taken from `public/app.js` itself), and `run.sh`, which starts everything in
`node:24-alpine` containers and removes them afterwards:

    docker run --rm -u $(id -u):$(id -g) -v $PWD:/app -w /app node:24-alpine npm ci
    git worktree add --detach /tmp/base f12e8ae          # optional: the single-mode comparison
    sh test/replicas/run.sh /tmp/replica-test /tmp/base

A (port 4251) and B (4252) each have their own data directory, and reach each other
only through the proxy. Passphrase `12345`. Results of the run on 2026-12-15, on the
commit that added this document (all passed, 0 failed), on a Raspberry Pi 5:

* **Set up through A only**: B had the vault 93 ms after A's first save returned,
  with the same kdf and passphrase check; B accepted a save carrying the write token
  (so `writeAuth` arrived) and refused a wrong token (401); A had B's note 68 ms later.
  The replica API answered 401 without the token, with a wrong one, and for
  `/api/peer-status` without it.
* **(a) A write on A**: B's ETag equal to A's 40 to 58 ms after the save was sent
  (5 writes); a live stream open on B got the change event 26 to 55 ms after.
* **(b) Partition and heal**, 4 rounds: while cut off, a different note written on
  each side, the same note edited differently on both, a note deleted on A, a note
  deleted on A and edited on B, a tag added on each side and one tag added on both.
  Round 1 stayed apart 6 s (both pulls failed and were logged) and healed by the
  5-second pull, converging 4288 ms after the link was back; rounds 2 to 4 told both
  replicas at the same instant, so both merged at once, and converged in 61 to 67 ms.
  Every round, 11 s later both heads unchanged and the same commit on both (no
  ping-pong). Every note from either side present; the deleted note gone; the
  delete-versus-edit note kept with B's edit; the same-note edit won by the later
  save (alternating A and B over the rounds), with the other version shown as a
  conflict by the decrypting client; tags of both sides present, the shared one once
  after decryption (for example 19 ciphertexts, 15 tags).
* **(c) A killed** (`docker kill`) during a burst of saves: 72 saves acknowledged by
  A, then the tab holding A's last ETag was sent to B and saved there (200: B had
  already pulled A's last state; in an earlier run of the same code B had not, and
  the tab got 503 NOT_CAUGHT_UP instead); 20 more saves on B. A started again:
  converged 713 ms after it was started, its start included, by a merge; all 92
  acknowledged notes present on both.
* **(d) The lag guard**: with B cut off, a PATCH to B naming A's newest ETag got 503
  NOT_CAUGHT_UP with `Retry-After: 2` in 14 ms (A refused the connection), and a live
  stream naming it got 503 in 22 ms. With the link swallowed (no answer at all) the
  same save got 503 after 3007 ms. B meanwhile took a save built on its own state.
  Healed, the same save got 412 in 37 ms, and the vault the tab then read held both
  A's note and B's: newer than the tab's, never older. A state no replica ever had,
  with every peer reachable: 412, as on a single server.
* **A state hash that comes back**: a note created and deleted on A, returning the
  vault to an earlier hash exactly; B followed in 108 ms. A restore of revision 50 on
  A: B took it in 110 ms, and a save on B afterwards built on the restored vault (26
  notes restored, 27 after), so the restore was not undone.
* **A long time apart**: 25 saves on each side (more than the 20 recent states kept):
  A still held the state it last shared with B; after healing (112 ms) the note
  edited on A only was A's last version with no conflict, and all 25 notes from B
  were there.
* **The browser's own code** (`client-code.mjs`, functions read from
  `public/app.js`): on the merged vault, `decryptVaultIntoState` turned
  `conflictRemote` into the note's plaintext `conflict` and dropped it;
  `adoptSyncBase` did not keep its ciphertext for reuse; an untouched tab's next save
  carried nothing; after Keep mine the save sent that note alone, encrypted afresh,
  without `conflictRemote`, A took it and B then held it without. A note with a
  conflict of its own kept it (and its `conflictRemote`); a `conflictRemote` holding the
  note's own text showed no conflict; 19 tag ciphertexts were 15 tags in the library.
* **A third instance C started while A was out of reach**: it served the starter
  notes; with A back, the first save on C was refused (401) because C had taken A's
  vault first. A fourth, D, set up while cut off: once A answered, D reported "a
  different vault" and A and D each kept their own.
* **Settings refused at start**: no `PEER_TOKEN`, a short one, `BACKUP_DIR=off`, an
  `ftp://` peer: each exits 1 with its reason.
* **(e) Single instance** (no `PEERS`): first save, change lists, an edit, 412 for an
  unknown `If-Match`, no replica routes (404), `GET /api/backup` with only `offsite`,
  `{full: true}` for an unknown stream state; the same scenario against the base
  commit f12e8ae gave the same answers.
* **Off-site backup** (a local S3 gateway, versitygw): two replicas with one prefix:
  one copied, the other refused with "Folder taken: shared/ in lucid holds another
  replica's backups (E)". With a prefix of its own, each copied its whole history.
