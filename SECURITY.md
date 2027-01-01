# Security Policy

## Reporting a vulnerability

**Please do not open a public issue for security problems.**

Report privately via GitHub's [Report a vulnerability](https://github.com/Arelius-D/LucID/security/advisories/new) form, which creates a private advisory visible only to the maintainer.

Please include what you can: affected version, reproduction steps, and the impact you believe it has. A proof of concept helps but is not required.

LucID is maintained by one person as an open-source project. There is no paid support contract and no bug bounty, but security reports are taken seriously and prioritised above feature work.

## Supported versions

| Version | Supported |
| :--- | :--- |
| 3.x | Yes |
| 2.x | No; superseded by 3.0.0, a drop-in upgrade |
| 1.x | No; superseded by 2.0.0, which changed the vault format and key derivation |

Fixes land on the latest release. Older versions are not patched.

## Important: the cryptography has not been independently audited

LucID implements client-side end-to-end encryption using the browser's native Web Crypto API (`crypto.subtle`): AES-256-GCM for content, PBKDF2-HMAC-SHA256 for key derivation. These are standard, well-reviewed primitives, and LucID does not implement its own cryptography.

However, **the implementation as a whole has not been reviewed by an independent security auditor.** Treat it accordingly: it is built carefully and in the open, but it has not been externally verified. If you are protecting information where compromise would cause serious harm, weigh that honestly.

## Threat model: what LucID does and does not protect against

**Protected:**

- **A compromised or hostile server.** Note titles, note contents, tags, and folder names are encrypted in the browser before transmission. The server stores ciphertext it cannot read, and never receives the passphrase.
- **Someone reading the data at rest.** Anyone with filesystem or backup access to `data/store.json`, to the vault history in `data/backups/` (or wherever `BACKUP_DIR` points), or to an off-site backup bucket, sees only ciphertext.
- **Network interception.** TLS in transit, and the payload is already encrypted underneath it.
- **Malicious note content.** Rendered markdown is sanitised (DOMPurify) and a strict Content-Security-Policy blocks script execution, so note content cannot run code. The policy permits compiling WebAssembly, which the document converter needs, and nothing else: `eval()` and inline scripts stay blocked.
- **Imported documents that point at outside content.** Imports are converted in the browser before encryption. An HTML page is parsed inertly and stripped of everything that could load something (images, media, frames, embeds, stylesheets, forms, and every attribute that carries an address) before it becomes a note, so opening it fetches nothing. Word, PowerPoint, PDF and CSV files go through a WebAssembly converter that has no network access of its own.
- **Third-party code injection.** All runtime libraries are vendored and version-pinned; the app loads no executable code from external CDNs.
- **Cross-site access to the vault.** The API rejects cross-origin writes, and services bind to loopback with the reverse proxy as sole ingress.
- **Writes by anyone without the passphrase.** Every vault write carries a token derived from the passphrase, and the server keeps only its SHA-256. A write without the matching token is refused, so knowing the address of a LucID server is not enough to change or empty its vault. The same token is required to connect or disconnect off-site storage, to list the saved states, and to restore one.
- **Reading the vault, and guessing its passphrase, over the network.** Once a vault is set up, the server hands out nothing that carries or reveals it without that same token: not the vault (`GET /api/store`), its live change stream (`GET /api/events`), its saved states or the vault as a file, the request log (`GET /api/log`) or the backup status (`GET /api/backup`). So nobody can take the vault away and guess its passphrase on their own machine: every guess is a request to your server, and the server counts them. Each address gets 5 wrong passphrases free; after that each failure sets a wait before that address may try again, 1 second, doubling with every further failure (the 30th waits about half a year). During a wait its requests are refused without being checked, so it cannot guess at all, and a right passphrase clears its count. The owner manages this on the host: `node server.js access` lists the counts and the lists, `unlock <ip|all>` clears a wait, `allow <ip|range>` is never locked out, and `deny <ip|range>` is refused everything (README, Who may ask). Every counted failure is also one line in `data/auth-failures.log`, which the installer's optional fail2ban jail bans at the firewall.

**Not protected:**

- **A compromised endpoint.** If your device has malware, a keylogger, or a hostile browser extension, the passphrase can be captured as you type it, and while the vault is unlocked the keys can be read from the page's memory. No client-side encryption survives a compromised client. Two things outlast the session on a device: a passphrase saved in the browser's own password store, which tools that read browser profiles can decrypt as you, and, from versions up to 3.4.0, the keys those versions left in the browser's IndexedDB on disk, which stay there until the browser rewrites its storage or the site's data is deleted (README, Session handling).
- **A weak passphrase, wherever a copy of the vault is.** Key strength derives from your passphrase. Over the network every guess is counted (above), but anyone holding a copy of the vault (the server's disk, its vault history, an off-site bucket, a downloaded vault file) can test guesses offline, as fast as their hardware allows. 600,000 PBKDF2 iterations raise the cost per guess, but a short or common passphrase remains brute-forceable there.
- **Metadata.** Record identifiers, timestamps, and the count and structure of notes and folders are stored in plaintext. Identifiers are deliberately non-descriptive (randomly generated) so they reveal nothing about content, but they are readable. An observer with server access can see *that* you have 40 notes across 5 folders and when they were modified, never *what* they contain. Which notes link to each other is not visible either: a link is part of a note's encrypted text. The vault history adds the times of past saves to that metadata, since each copy is named by when its state was written. And because a record nobody touched keeps its ciphertext between saves, and a save sends only the records it changed, the server can also tell which records a save changed. For notes, their plaintext `updatedAt` already said as much. A note changed on the same lines in two places carries the other version, encrypted, until you choose; the name of that field is not encrypted, so the server can tell that such a note is waiting for a choice.
- **Lost passphrases.** There is no backdoor, no recovery key, no reset. If you lose your passphrase your notes are permanently unreadable. This is a deliberate consequence of zero-knowledge encryption, not an oversight.
- **A hacked host deleting its own off-site backups.** The bucket's access key sits on the host, in `.env` when the installer set it or in `data/offsite.json` when it was connected in the app, each readable only by its owner, and in `data/offsite.env` if you left your settings there, with whatever permissions you gave it. Whoever controls the host can use it. The server never sends the key back to a browser. A bucket lock rule, or a key that may write but not delete, stops that: LucID keeps working with either, and keeps the copies the bucket refuses to delete.
- **A new install before its vault is set up.** Until a vault is set up on it, a LucID server has no owner: whoever reaches it first can set a vault up, or restore one into it from storage they name. Neither reveals anything, since a restored vault still needs its own passphrase, but it occupies the server. If `data/offsite.env` is there, they can also read the endpoint, bucket, region and folder it names, never its keys. Set up or restore right after installing.
- **What the server says to anyone.** Whether a vault is set up, and its key settings, the salt and the iteration count (`GET /api/kdf`): a browser needs them to derive the token from what is typed, and neither is a secret. The version (`GET /api/version`) and that the server runs (`GET /health`). A denied address (`node server.js deny`) gets none of it.
- **An attacker who already controls the server binary.** A modified server could serve modified client JavaScript. Verify the image you deploy, and prefer published tags over unverified builds.
- **Addresses that share a network.** Wrong passphrases are counted per address, so people behind one address (an office, a mobile carrier's shared address, a VPN exit) share a count and a wait: someone else's guessing there can make you wait too. `node server.js allow <your address>` exempts yours. The address comes from the reverse proxy's `X-Forwarded-For`, trusted by default from any loopback or private address. So anything that reaches the app's own port from a private network (a LAN, when the container has its own LAN address; another container) can name any address: skip the count, or make you wait. Keep that port reachable from the proxy only, as the bundled compose file does, or set `TRUST_PROXY` to the proxy's own address.
- **Guessing from many addresses.** The count is per address. An attacker with many addresses (a botnet, or an IPv6 range, where one machine commonly holds billions) gets 5 free guesses on each, then the waits. Each guess still costs them a full PBKDF2 derivation, and fail2ban bans each address that reaches 10. The bundled install publishes only an IPv4 address (its DuckDNS record is IPv4).

## Cryptographic details

| Property | Value |
| :--- | :--- |
| Content cipher | AES-256-GCM (authenticated encryption) |
| IV | 12 bytes, randomly generated per encryption operation, never reused |
| Key derivation | PBKDF2-HMAC-SHA256 |
| Iterations | 600,000 |
| Salt | 16 random bytes, generated per vault, stored in the vault |
| Key settings the browser accepts | A new vault always gets settings made in the browser, never the server's; a vault opens only with PBKDF2-SHA256, 600,000 iterations or more and a salt of 16 bytes or more, otherwise the passphrase is not used |
| Unencrypted fields | In a vault that is set up, a field stored without encryption was not written by LucID: it is never shown as yours (marked, its text hidden, read-only) |
| Key handling | Non-extractable `CryptoKey`; raw key material is never exposed to JavaScript |
| Passphrase token | HMAC-SHA256 token from a second PBKDF2 derivation (vault salt plus a fixed label, same iterations) under a non-extractable key; the server stores only the token's SHA-256 |
| Read authorization | The same token, on every request that carries or reveals a set-up vault; wrong tokens counted per address: 5 free, then a wait of 1 s doubling per failure, kept in `data/access.json` |
| Passphrase storage | Never persisted, in any form, anywhere |
| Session handling | Both keys (encryption and the passphrase token) held in the page's memory only, never in browser storage; a reload or a closed tab asks for the passphrase again; dropped on lock and on idle auto-lock |

The salt is stored unencrypted by necessity: it must be readable to derive the key. A salt is not a secret; its purpose is to make every vault's derivation unique so that one precomputed attack cannot be reused across vaults.

## The Caddy admin API is disabled

The bundled `Caddyfile` sets `admin off`. Caddy's admin API is a control plane, not a status page: whatever can reach it can replace the running configuration, rewrite routes, change which upstream traffic is proxied to, and load TLS certificates. It is not read-only.

By default it listens on `localhost:2019` inside the container, and "localhost" is weaker than it sounds there. The address is reachable by any process sharing that network namespace, and the Caddy image declares port 2019 as exposed. In this stack Caddy shares a Docker network with the application and the DDNS updater, so a problem in a neighbouring container would sit next to a socket capable of reconfiguring TLS and routing. For an application whose whole premise is that the operator controls the data path, that is the wrong thing to leave open by default.

Switching it off has a real cost. A reachable admin endpoint would give Docker a clean liveness probe for Caddy, and that is why the reverse proxy in `docker-compose.yml` carries no healthcheck: an HTTP probe against port 80 follows Caddy's automatic HTTPS redirect and then fails the TLS handshake, reporting "unhealthy" while Caddy is serving correctly. Losing that signal is accepted deliberately. A health indicator is a convenience; an exposed control plane is an attack surface. The application container has its own healthcheck, and a failed Caddy is immediately obvious because the site stops answering.

If you run a monitored fleet and want the endpoint, enable it explicitly in your own `Caddyfile`, bind it to an interface you control, and do not publish port 2019 to the host.

---

## Keeping your deployment secure

- Run behind the bundled Caddy reverse proxy so traffic is TLS-encrypted. **Web Crypto requires a secure context**, over plain HTTP to a bare IP, the browser disables encryption entirely and LucID will refuse to unlock.
- Leave the Caddy admin API disabled unless you have a specific need for it, and never publish port 2019.
- Do not publish the application port directly to the internet. The bundled `docker-compose.yml` binds it to `127.0.0.1` for this reason.
- If the app's port is reachable from your LAN (its own LAN address, as with macvlan, or a port published on one), set `TRUST_PROXY` to your reverse proxy's address.
- Keep the image current. Dependencies are updated automatically via Dependabot and the build fails on known high-severity vulnerabilities, but that only reaches you when you pull.
- Use a long, unique passphrase. It is the only thing standing between an attacker with your vault file and your notes.
- Allow your own address (`docker exec lucid-app node server.js allow <your address>`), so nobody else's guessing on your network can make you wait. If you lock yourself out, `node server.js unlock <your address>` clears it.
