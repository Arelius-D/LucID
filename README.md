<h1>
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="public/assets/branding/lucid-lockup-dark.svg" />
    <img src="public/assets/branding/lucid-lockup-light.svg" alt="LucID" width="340" height="64" />
  </picture>
</h1>

**Own your notes. All of them.**

Hosted by you. Encrypted by you. Readable only by you.\
Your server, any backup, your ISP: all of them are left in the dark.

> [!NOTE]
> Ultra-lightweight, self-hosted, open-source note application with client-side AES-256-GCM end-to-end encryption, native Markdown, and zero subscriptions.

[![Release](https://img.shields.io/github/v/release/Arelius-D/LucID?label=release&color=blue)](https://github.com/Arelius-D/LucID/releases) [![License](https://img.shields.io/github/license/Arelius-D/LucID)](LICENSE) [![Docker Pulls](https://img.shields.io/docker/pulls/assarelius/lucid?logo=docker&logoColor=white)](https://hub.docker.com/r/assarelius/lucid) [![Image Size](https://img.shields.io/docker/image-size/assarelius/lucid/latest?logo=docker&logoColor=white)](https://hub.docker.com/r/assarelius/lucid) [![GHCR](https://img.shields.io/badge/GHCR-ghcr.io%2Farelius--d%2Flucid-purple.svg)](https://github.com/Arelius-D/LucID/pkgs/container/lucid) [![E2EE](https://img.shields.io/badge/Encryption-AES--256--GCM-emerald.svg)](#security--architecture)

[![LucID on the desktop](docs/screenshots/desktop-slideshow.webp)](docs/screenshots/)

---

## 1-Line Instant Installation

Run this single command on your Linux host, server, or VPS to audit ports, configure UFW rules, integrate your DuckDNS domain, optionally connect [off-site backup](#off-site-backup) and set up fail2ban, and launch LucID inside a clean `~/lucid` directory:

```bash
curl -fsSL https://raw.githubusercontent.com/Arelius-D/LucID/main/install.sh | bash
```

### Choosing a channel

The installer defaults to the stable release. You can pick which branch to deploy, and the container image tag follows the branch automatically:

| Command | Deployment files from | Container image |
| :--- | :--- | :--- |
| `install.sh` | `main` | `assarelius/lucid:latest` |
| `install.sh --dev` | `dev` | `assarelius/lucid:dev` |
| `install.sh --branch NAME` | `NAME` | `assarelius/lucid:NAME`, which exists only if you publish it: CI publishes `main` and `dev` |

To install the development channel in one line, fetch the installer from the same branch you intend to deploy:

```bash
curl -fsSL https://raw.githubusercontent.com/Arelius-D/LucID/dev/install.sh | bash -s -- --dev
```

The installer script itself is versioned per branch, so pulling it from `main` and passing `--dev` will not work if `main` carries an older installer that does not recognise the flag.

This matters because `docker-compose.yml` and `Caddyfile` are fetched from the same branch as the image. Mixing a `dev` image with `main`'s compose file can leave you running new application code against old deployment settings.

> **The dev channel is untested pre-release code.** It may contain breaking changes to the vault format, and no migration path is guaranteed between dev builds. Use `main` unless you intend to test.

### Uninstalling

To completely remove all containers, images, volumes, firewall rules, the fail2ban jail it set up, and saved data:

```bash
./install.sh --purge
```

`--purge` removes whichever image tag you installed, so it works the same on either channel.

> **Warning:** `--purge` permanently deletes your encrypted note database at `data/store.json`, and its history in `data/backups/`. Unless you use [off-site backup](#off-site-backup), there is no way to recover it afterwards: copy `data/store.json` elsewhere first if you want to keep it. An off-site backup bucket is never touched by `--purge`.

Run `install.sh --help` for the full option list.

> **Note:** The server keeps a history of your vault automatically, and can copy it to a bucket you own so it survives losing the host (see [Vault history](#vault-history) and [Off-site backup](#off-site-backup)). Both are managed in the app, from the server panel behind the cloud badge, and a new install can restore its vault straight from the lock screen.

---

## Prerequisites (Docker Setup)

LucID requires Docker and Docker Compose. If your host does not have Docker installed yet, you can install both automatically using [NeXdocMan](https://github.com/Arelius-D/NeXdocMan):

```bash
curl -fsSL https://raw.githubusercontent.com/Arelius-D/NeXdocMan/main/nexdocman.sh | sudo bash -s -- -i -y
```

---

## Quick Onboarding Guide: Free Remote Access (DuckDNS)

To reach LucID from anywhere over valid HTTPS without buying a domain:

### Step 1: Create a free account and domain on DuckDNS

1. Go to [duckdns.org](https://www.duckdns.org) and sign in with GitHub or Google.
2. Under **subdomain**, type a name for your host (for example `your-subdomain`) and click **add domain**. Your domain becomes `your-subdomain.duckdns.org`.
3. Copy your **token** from the top of the DuckDNS dashboard.

### Step 2: Run the automated installer

```bash
curl -fsSL https://raw.githubusercontent.com/Arelius-D/LucID/main/install.sh | bash
```

For the development channel, fetch the installer from the `dev` branch instead and append `-s -- --dev`.

Enter `y` when prompted for DuckDNS, then supply your domain and token. The installer detects your public IP and configures `ddns-updater` to keep DuckDNS synced automatically. It then offers [off-site backup](#off-site-backup) to a bucket you already have; skip it if you have none, and connect one later in the app. Last, it offers fail2ban, which bans an address at the firewall after 10 wrong passphrases in an hour (see [Who may ask](#who-may-ask)).

### Step 3: Open LucID in your browser

Open `https://your-subdomain.duckdns.org`, set your master passphrase, and start writing. The note you land on, **Start here**, shows the things that aren't obvious. Moving a vault from another host instead? Choose **Restore from a backup instead** on that first screen (see [Off-site backup](#off-site-backup)).

Want it as an app? Chrome and Edge install LucID from their menu, on a desktop and on Android; on an iPhone or iPad, use Safari's **Share → Add to Home Screen**.

> **HTTPS is required.** The browser's Web Crypto API is only available in a secure context. Served over plain HTTP to a bare IP address, encryption is unavailable and LucID will refuse to unlock. Always access LucID through the bundled Caddy reverse proxy or your own TLS setup.

---

## Why LucID Exists

LucID is 100% free and open-source, with no subscription paywalls, no feature tiers, and no locked capabilities.

Most note applications force a tradeoff between data privacy and remote access:

- **Cloud note services** store your unencrypted notes on third-party servers, creating privacy and vendor lock-in risks.
- **Local markdown editors** lack browser access from other machines without complex sync plugins or paid subscriptions.

LucID combines zero-trust client cryptography with transport-layer security:

- **Zero-trust data at rest.** Note titles, note contents, tags, folder names, and pinned and trashed states are all encrypted inside your browser using AES-256-GCM, with keys derived via PBKDF2-HMAC-SHA256 at 600,000 iterations using a random per-vault salt. The server receives only ciphertext. It never sees your master passphrase or any readable content.
- **In-transit protection.** TLS over HTTPS encrypts every exchange on the network, on top of the payload encryption already applied in the browser.

---

## Key Features

<a href="docs/screenshots/mobile/"><img src="docs/screenshots/phone-slideshow.webp" alt="LucID on a phone" width="260" align="right"></a>

- **100% free and open source.** No paid tiers, no locked features, no tracking, no telemetry.
- **Client-side E2EE.** Native Web Crypto API (`crypto.subtle`) encrypts your data locally before anything is transmitted.
- **Passphrase guessing is counted.** The server gives the encrypted vault only to its passphrase and counts wrong ones per address: 5 free, then a wait that doubles each time. Allow, deny or unlock addresses from the host, and let the installer add fail2ban bans. See [Who may ask](#who-may-ask).
- **Live sync between tabs and devices.** A change saved anywhere shows in every other open tab and device the moment it lands, with no reload and no polling. A note changed in two places at once is merged line by line; only when both changed the same lines are you asked which version to keep, and nothing is lost meanwhile. See [Live sync](#live-sync).
- **Links between notes.** Type `[[` and a few letters to link another note, then `#` to link one of its headings. Rename the note or the heading and the link follows; put the note in the trash or delete it and the link says so. Rest the mouse on a link to read what it leads to in a small window, or click to go there, with the way back at the top. The inspector lists every note that links to the one you are reading. A link is part of the note's encrypted text, so the server never learns which notes belong together.
- **Command palette.** `Ctrl`+`K` (`⌘`+`K` on a Mac) opens one field that finds a note, runs a command or links a web address, without touching the mouse. It opens with what you used last. Prefer another key? Set your own.
- **Motion that shows what happened.** A folder opens from its header, another note comes in from the side of the tree you moved to, panes slide whole to their edge, and whatever leaves goes quicker than it came. Plain CSS and the browser's own View Transitions, no animation library. With the device set to reduce motion, nothing moves.
- **Phone and tablet.** On a touch screen LucID lays itself out for a finger: the note tree and the inspector become drawers, menus and dialogs rise from the bottom as sheets, every control is finger-sized, and the on-screen keyboard never covers the field you type in or its button. A desktop looks and works exactly as before.
- **Installs as an app.** Chrome and Edge install LucID as an app with its own icon and window, on a desktop and on Android, and on an iPhone or iPad Safari's Add to Home Screen puts it on the Home Screen. It always loads from your server, so it runs the version your server serves, and closing it locks the vault like closing a tab.
- **Vault history.** The server records every state of the vault and keeps them with generational retention: the last 20, then one per hour for 48 hours, per day for 30 days and per week for 52 weeks. Restore any of them from the cloud panel, and the restore itself can be undone. See [Vault history](#vault-history).
- **Off-site backup and restore.** Every save, still encrypted, is copied within seconds to a bucket you already have on S3-compatible storage (Cloudflare R2, AWS S3, Backblaze B2 and others), with the same history and retention as the server. Connect the bucket and restore any earlier state from inside the app, and see it working on the cloud badge; a new host gets the vault back from its lock screen, or with one command, `install.sh --restore`. See [Off-site backup](#off-site-backup).
- **Vault file.** Download the whole encrypted vault as one `.lucid` file to keep anywhere (a USB stick, a NAS, your own cloud drive), and restore it from the cloud panel, or on a new server from its first screen. It opens with the vault's own passphrase and nothing else. See [Vault file](#vault-file).
- **Cloud and server panels, and update check.** The cloud badge shows whether your last save landed and whether changes made elsewhere are arriving, and opens the cloud panel: the state of the off-site backup, and the controls for off-site storage, restore and force sync. The server badge beside it opens the server panel: the server's health and uptime, and its request log. The footer's GitHub glyph pulses when a newer release is out.
- **Multi-format in-browser document import engine.** 100% client-side RAM parsing and Markdown conversion for 12 document formats (`.md`, `.txt`, `.markdown`, `.docx`, `.doc`, `.pptx`, `.pdf`, `.html`, `.htm`, `.xml`, `.csv`, `.json`) prior to zero-trust AES-256-GCM vault encryption. Word, PowerPoint, PDF and CSV are converted by anydoc (WebAssembly, fetched from your own host only the first time it is needed), with the CSV separator and text encoding detected from the file itself. HTML is stripped of everything that could load something before it becomes a note, so opening an imported page fetches nothing. A post-import summary on the import glyph shows every file's outcome and can file the whole batch into any folder, or a new one, in one click.
- **Eight standalone OKLCH themes.** Dusk Ember (dark), Amber Hour (twilight), Warm Linen (light), Dracula, and four Catppuccin palette flavors (Latte, Frappé, Macchiato, Mocha) grouped in a flyout menu with theme-adaptive scrollbars.
- **Fonts for the interface, for reading and for code.** The font menu has three choices. The interface: Geist by default, or IBM Plex Sans, Source Sans 3, Inter, Atkinson Hyperlegible Next, Nunito, Roboto Slab, Inconsolata or Cascadia Code. The note as you read it in the preview: IBM Plex Serif by default, or Source Serif 4, Literata, Lora, Atkinson Hyperlegible Next, or the interface font. The editor and code: Geist Mono by default, or IBM Plex Mono, Source Code Pro, JetBrains Mono, Atkinson Hyperlegible Mono, Cascadia Code or Inconsolata. The three defaults share one x-height, so they sit together at the same size. All 18 `@fontsource` packages are served from your own host, with no external requests.
- **Full-text decrypted search.** Typing searches note titles, tags, and decrypted note contents simultaneously, with a flat-list dedicated search view.
- **Print & PDF export.** The print button puts the note, and nothing else of the app, on white paper with dark text, whatever theme you use; the browser's print dialog saves it as a PDF. Download offers the PDF too, by the same route.
- **Markdown & ZIP export.** Download a note as Markdown (`.md`), or a whole folder as a ZIP, where links between its notes become ordinary links to their files. File names are the notes' titles in plain letters, so `Café à Paris` becomes `Cafe a Paris.md` and unpacks the same on every system.
- **Word export.** Download offers the note as a real Word file (`.docx`). Headings, lists, checklists, tables, quotes, code and web links arrive as Word's own, so the file edits like any Word document. It is made in your browser, like the other downloads, and the converter is fetched from your own host the first time it is needed.
- **Focus mode.** True fullscreen view hiding OS/browser chrome and side panels for distraction-free writing, on a desktop. A touch screen does not offer it: its panes are drawers already, and an iPhone cannot take a page full screen.
- **Trash can recovery.** Soft-deletion for notes and folders with read-only trashed preview, restore by drag-and-drop or from the note's menu, or manual empty trash.
- **Tag library & picker.** Vault-level tag library with toggleable tag picker menu for single or multi-tag assignment without typos.
- **Note pinning.** Pin notes to a dedicated third explorer view alongside Folders and Tags.
- **Code block copy button.** A copy control on fenced code blocks in the preview, shown on hover and always on a touch screen, with instant tick feedback.
- **E2EE posture & idle auto-lock.** Dynamic lock glyph reporting auto-lock posture (keyhole armed, shield off/60-min floor, X eviction warning) with configurable timeouts (off, 5, 15, or 30 minutes).
- **Automated dynamic DNS stack.** Integrates [DDNS Updater](https://github.com/qdm12/ddns-updater) for free domain IP syncing, with zero-touch [Caddy](https://github.com/caddyserver/caddy) Let's Encrypt TLS.
- **Native Markdown.** Full support for code blocks with syntax highlighting, task lists, tables, and blockquotes.
- **Formatting menu and shortcuts.** Right-click in the editor for 17 clipboard and formatting actions, from bold to tables and checklists; on a touch screen the same menu sits behind the T button, in two columns. `Ctrl`/`⌘` + `B`, `I` and `U` make bold, italic and underline, and undo takes any of it back.
- **Dual split views.** Toggle between side-by-side and top-bottom editor layouts.
- **Synchronized scrolling.** In a split view the editor and the preview scroll together, and the preview follows the line you are typing on.
- **Note text size.** Four sizes for the editor and the preview, from Compact to Extra Large, remembered by the browser.

---

## Empirical Production System Footprint

Measured on 2026-12-10 on the reference host, a plain-Docker VPS (Ubuntu 26.04.1 LTS), by sampling the running stack every 5 seconds for 20 minutes: **240 samples**. Values are run averages with observed peaks, not a single-moment snapshot.

**At rest and busy, in the same run.** The host runs three LucID instances. Two sat at rest on 2.22.0: deployed, holding a TLS certificate, keeping a DNS record current, and waiting, which is what a self-hosted notes app does for most of its uptime. The third ran 2.23.0 through a deliberately busy session for all 20 minutes, driven over HTTPS through Caddy by two devices running the real app against one vault, which grew from 52 to 61 notes:

- one device typing: a save every 2 seconds for a minute, then a 30-second pause, throughout;
- the other device editing another note every 30 seconds, with both receiving each other's changes on their live streams;
- a new note every 2 minutes, and one moved to the trash every 5 minutes;
- a fresh device opening the app every 5 minutes: the page, its scripts and stylesheets, and the vault;
- [off-site backup](#off-site-backup) to a Cloudflare R2 bucket, so every save was also copied off the host.

The server accepted **530 saves**; **13** more were refused as stale while both devices wrote at once, merged and saved again, and none was lost. It delivered **1,058 changes** live and ran **408 off-site copies**, all of which succeeded, with nothing left to copy at the end. Encryption and decryption happen in the browser, so even this costs the host little.

### 1. Active Container Memory & CPU Usage

| Component | Avg CPU % | Peak CPU % | Avg cgroup RAM | Peak cgroup RAM | Host Process RSS RAM | Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| Application Backend, at rest (`assarelius/lucid:latest`, 2.22.0) | **0.03%** | **6.24%** | **22.34 MiB** | **22.77 MiB** | **74.46 MB** | `Up (healthy)` |
| Application Backend, busy session (2.23.0) | **2.65%** | **15.36%** | **51.85 MiB** | **59.43 MiB** | **109.08 MB** | `Up (healthy)` |
| Caddy Reverse Proxy (`caddy:latest`), serving the busy session | **0.21%** | **3.28%** | **14.96 MiB** | **16.16 MiB** | **49.33 MB** | `Up` (no healthcheck) |
| Dynamic DNS Updater (`qmcgaw/ddns-updater:latest`) | **0.19%** | **9.12%** | **6.03 MiB** | **9.31 MiB** | **17.04 MB** | `Up (healthy)` |
| **Total, one install through the busy session** | **3.05%** | | **72.84 MiB** | | **175.45 MB** | **All Running** |

CPU is a percentage of one core. At rest, the application backend's peaks are its own healthcheck, which runs `wget` against `/health` once a minute: they repeat every 60 seconds, and its request log shows no request reaching it during the run. Under the busy session its peaks are the saves themselves, each one recorded in the [vault history](#vault-history) and copied off-site.

> Caddy carries no healthcheck deliberately. An HTTP probe against port 80 follows Caddy's automatic HTTPS redirect and then fails the TLS handshake against localhost, reporting `unhealthy` while Caddy is serving correctly, and the admin endpoint that would give a clean probe is switched off. See `SECURITY.md`.

### 2. Infrastructure Overhead

| Process / Daemon | Avg Host RSS | Peak Host RSS | Role |
| :--- | :--- | :--- | :--- |
| `dockerd` | **111.59 MB** | 123.93 MB | Docker Engine System Daemon |
| `containerd` | **55.10 MB** | 55.76 MB | Container Runtime Daemon |
| `containerd-shim-runc-v2` | **71.15 MB** | 72.58 MB | Container Process Shims (one per container) |
| `docker-proxy` | **40.61 MB** | 40.61 MB | Network Port Forwarding Proxy |
| **Total Infrastructure Overhead** | **278.45 MB** | | Docker Engine Baseline |

**Grand total, one install through the busy session plus the Docker engine: 453.90 MB Host RSS.**

> This host runs six containers: three LucID instances, Caddy, the DDNS updater and an unrelated web server. The shim and `docker-proxy` rows cover all six, so a single install's engine overhead is lower than shown.

> `containerd` counts only the daemon itself. Matching on a `/usr/bin/containerd` command-line substring also catches every `containerd-shim-runc-v2` process, folding the shims into the daemon figure and double-counting them against the row below.

### 3. Disk Footprint Breakdown

| Asset | Size | Category |
| :--- | :--- | :--- |
| Data directory after the busy session | **2.1 MB**: the vault, **198 KB** for 61 notes, and its history, **1.9 MB** for the 20 states retention keeps | Configuration & Local Storage |
| Application Container Image (`assarelius/lucid`, 3.4.0, amd64) | **290 MB** on disk, **75.6 MB** compressed | Docker Container Image |
| Caddy Reverse Proxy Image (`caddy:latest`) | **92 MB** on disk, **23.6 MB** compressed | Docker Container Image |
| Dynamic DNS Updater Image (`qmcgaw/ddns-updater:latest`) | **19.5 MB** on disk, **5.28 MB** compressed | Docker Container Image |
| TLS Certificate & ACME Config Cache (`lucid_caddy_data`, `lucid_caddy_config`) | **35.27 KB** | Named Docker Volumes |
| Container Writable Layers (3 × 4.1 kB) | **12.3 KB** | Overlay2 Diff Layers |
| Build Cache | **0 B** | Docker Build Cache |

> The history grows with what is edited, not with time: twenty states of a busy session took 1.9 MB, and retention keeps at most about 150. The off-site bucket holds the same records.

---

## Security & Architecture

The encryption boundary is your browser. Everything you author is encrypted client-side before it reaches the network, so the server, the reverse proxy, and anyone with filesystem access only ever see ciphertext. The server is deliberately simple: it stores an opaque blob and has no means to read it.

### Encryption flow

```mermaid
sequenceDiagram
    autonumber
    actor User as You<br/>(browser)
    participant Crypto as Web Crypto API<br/>(in the browser)
    participant Caddy as Caddy<br/>(TLS, sole ingress)
    participant Server as Express backend<br/>(host loopback only)
    participant Storage as Encrypted vault<br/>(data/store.json)
    participant Bucket as Your S3 bucket<br/>(off-site backup)

    Note over User,Bucket: Unlock
    User->>Caddy: Open LucID over HTTPS
    Caddy->>Server: Proxy to app:3000
    Server-->>User: Salt and iterations only
    User->>Crypto: Passphrase<br/>(never sent, never stored)
    Crypto->>Crypto: PBKDF2, two keys,<br/>held in memory only
    Crypto->>Caddy: Vault request, token
    Caddy->>Server: Proxy to app:3000
    Server->>Server: Wrong token: 401, counted,<br/>waits double after 5
    Server->>Storage: Read the vault
    Server-->>User: Ciphertext
    Crypto-->>User: Vault decrypted

    Note over User,Bucket: Save
    Crypto->>Crypto: AES-256-GCM on what changed,<br/>HMAC write token
    Crypto->>Caddy: Changed records,<br/>token, If-Match
    Caddy->>Server: Proxy to app:3000
    Server->>Server: 403, 401, 428 refused,<br/>412 merge and retry
    Server->>Storage: Atomic write,<br/>vault history
    Server->>Bucket: Copy within seconds
    Server-->>User: Live stream to<br/>other tabs and devices

    Note over User,Bucket: Lock
    User->>Crypto: Lock, auto-lock,<br/>reload or close
    Crypto->>Crypto: Both keys dropped
```

### What is encrypted

| Stored on the server | State |
| :--- | :--- |
| Note titles | Encrypted (AES-256-GCM) |
| Note contents, links between notes included | Encrypted (AES-256-GCM) |
| Tags | Encrypted (AES-256-GCM) |
| Folder names | Encrypted (AES-256-GCM) |
| Pinned flags | Encrypted (AES-256-GCM) |
| Trashed flags | Encrypted (AES-256-GCM) |
| The other version of a note changed on the same lines in two places, until you choose | Encrypted (AES-256-GCM) |
| Master passphrase | Never transmitted and never stored, anywhere |
| Record IDs and timestamps | Plaintext. IDs are random and describe nothing; timestamps say when a record was created and changed |
| KDF parameters (salt, iterations) | Plaintext by design. A salt is not a secret and must be readable to derive your key |
| Passphrase-token hash | Plaintext SHA-256 of a passphrase-derived token. It lets the browser read and write the vault, and cannot decrypt anything |
| Off-site copies, in your bucket | The same ciphertext as the vault, plus a `vault.json` naming which vault they belong to |
| Off-site storage keys (`.env`, `data/offsite.json`, `data/offsite.env`) | Plaintext on the host, the files LucID writes readable only by their owner. Never sent to a browser |

### Key derivation

Your key is derived with PBKDF2-HMAC-SHA256 at 600,000 iterations, using a random 16-byte salt generated uniquely for your vault and stored inside it. Because the salt is per-vault, the same passphrase produces a different key on every installation, so one precomputed table cannot be reused against multiple vaults. The derived key is non-extractable: the browser will not surrender its raw bytes to any script, including LucID's own.

A second key is derived the same way from the same passphrase, with a fixed label added to the salt. It never encrypts anything; it only produces the token the server checks before it lets the browser read or write the vault.

### Session handling

While unlocked, the two keys, one for encryption and one for the server's passphrase check, exist only in the page's memory. Nothing derived from the passphrase is written to the browser's storage, so reloading the page, closing the tab, or a phone discarding a tab in the background asks for the passphrase again. Locking the vault, or the idle auto-lock firing, drops both keys. The passphrase itself is never persisted in any form.

Up to 3.4.0 both keys were kept in the browser's IndexedDB, so a reload stayed unlocked. Being non-extractable, they could not be read by any script, but the browser stored their raw bytes in its profile on disk, where any program that copies the profile could read them, and they stayed there after the tab closed, Lock included. Since then every page load deletes that database, but the browser keeps deleted data on disk until it rewrites its storage. To remove it at once, delete the site's data for your LucID address in each browser where you unlocked a version up to 3.4.0 (in the browser's site settings for that address). That also resets LucID's display settings there, such as theme and fonts, and if LucID shares its address with other apps (served under a path), their data in that browser goes too.

A passphrase you let the browser save sits in the browser's own password store, which tools that read browser profiles can decrypt as you. Keep it in a separate password manager, or in your head.

### Hardening

- Rendered Markdown is sanitised with DOMPurify before display, and a strict Content-Security-Policy (`script-src 'self' 'wasm-unsafe-eval'`, plus the hash of the one inline script, which sets the theme before the page paints) blocks every other inline script, so note content can never run code that could reach your key. `'wasm-unsafe-eval'` only lets the document converter's WebAssembly compile; `eval()` stays blocked.
- Imported documents are converted in the browser. An HTML page is parsed inertly and stripped of images, media, frames, embeds, stylesheets, forms and every attribute that carries an address before it becomes a note, so opening an imported page makes the browser fetch nothing.
- No third-party CDNs. All runtime libraries are vendored and version-pinned, so no external host can inject code into the app origin.
- Authenticated reads and writes. Every vault write must carry the token derived from your passphrase; the server stores only its hash and refuses anything else, so knowing the address is not enough to change or empty a vault. Once a vault is set up, reading it needs the same token: the vault, its live change stream, its saved states, the vault as a file, the request log and the backup status. Connecting off-site storage and restoring a saved state need it too. Nobody can take the vault away and guess its passphrase on their own machine: every guess is a request to your server, which counts them ([who may ask](#who-may-ask)). Cross-origin writes are rejected as well, and services bind to loopback so Caddy is the only route in.
- Writes are atomic. The vault is written to a temporary file, fsynced, then renamed, so an interrupted write cannot truncate it. A vault file that cannot be parsed is preserved rather than replaced.
- Writes are reversible. Every state of the vault is recorded in the [vault history](#vault-history), with generational retention, and can be copied off the host to a bucket you own ([off-site backup](#off-site-backup)).
- Stale writes are refused, never applied. Every write names the vault state it was built on (`If-Match` carrying the `ETag` the browser read). If the vault changed in between, through another tab, another device or a restore, the server refuses the write with `412`; the browser then merges both sides record by record, and a note changed on both sides line by line, and saves again. A write that names no state is refused with `428`. A save sends only the records it changed, and a change list can only add, change or remove the records it names: it can never drop a record its writer did not know about.

### Who may ask

Every wrong passphrase is a request to your server, and the server counts them per address. Each address gets 5 free; after that each failure sets a wait before that address may try again: 1 second, doubling with every further failure, so the 30th waits about half a year. During a wait the address's requests are refused without being checked, so it cannot guess at all, and the lock card says how long is left. A right passphrase clears the address's count. Addresses are counted separately, so one address's wait never touches another's.

You manage it on the host, with the app running (`lucid-app` is the bundled compose file's container; use yours):

```bash
docker exec lucid-app node server.js access              # the lists, and every address with wrong passphrases counted
docker exec lucid-app node server.js unlock 203.0.113.7  # clear an address's count and wait (yours, if you locked yourself out); "all" clears every one
docker exec lucid-app node server.js allow 203.0.113.7   # never locked out, never refused: your own address
docker exec lucid-app node server.js allow 203.0.113.0/24  # or your ISP's range, if it hands out a new address now and then
docker exec lucid-app node server.js deny 198.51.100.0/24  # refused everything, the page included
docker exec lucid-app node server.js forget 203.0.113.7  # off both lists again
```

To let in only yourself, deny everyone and allow your own: `deny 0.0.0.0/0`, `deny ::/0`, then `allow <your address>`. An allowed address always wins over a denied range, and the host itself is never refused (Docker's health check comes from it). When your ISP gives you a new address, `allow` it and `forget` the old one. Everything is kept in `data/access.json`, so a restart never clears a wait; the commands and the running server read the same file.

Every counted failure is also one line in `data/auth-failures.log` (`<time> LucID wrong passphrase from <address>`). The installer offers to set up fail2ban on it (`LUCID_FAIL2BAN=yes` for an unattended install): 10 wrong passphrases in an hour ban an address at the firewall for a day, longer each time it comes back. The ban goes in Docker's `DOCKER-USER` chain, because the ports Docker publishes pass around the host's own firewall rules and UFW. `./install.sh --purge` removes the jail again.

Behind a reverse proxy every request arrives from the proxy, so the visitor's address is read from the `X-Forwarded-For` header, and trusted only from loopback and private addresses (`TRUST_PROXY`). If the app's port is reachable from your LAN (its own LAN address, as with macvlan, or a port published on one), set `TRUST_PROXY` to your reverse proxy's address. People behind one address (an office, a carrier's shared address, a VPN exit) share a count: allow your own address so nobody else's guessing can make you wait.

### What the server logs

One line per API request on stdout (`docker logs lucid-app`): timestamp, method, path, status and duration. A vault write additionally records how many notes, folders and tags it carried (for a change list, `notes=+1/-0`: records changed or added, and removed, per list, with `tags=same` when the tag library was not sent), the newest `updatedAt` among them, and whether the vault history recorded the new state (`history=ok`, `failed`, or `off` when history is disabled). A live stream (`GET /api/events`) is logged twice: when it opens, and when it closes, with how long it was open and how many changes it delivered, so a dropped connection and the reconnect that heals it both show. Off-site backup logs one line per copy run that moved anything (`off-site backup ok: …`) and one per failure (`off-site backup FAILED: …`, with when it retries), and connecting storage, disconnecting it and restoring a state log one line each, naming the bucket or the revision. A storage test that fails logs the provider's full answer (`off-site storage not connected: …`), never a key. A wrong passphrase logs one line with the address it came from, its count and the wait it starts (`wrong passphrase from 203.0.113.7 (failure 6, next try in 1 s)`). Nothing else is read from a vault write's body, and no note title, body, tag or folder name can appear in the log, because they are ciphertext by the time they reach the server. The log exists so that "I came back and my changes were gone" can be traced to a client that never wrote, a server that refused, or a write that carried older content than the one before it.

> **Recovery:** there is no backdoor and no reset. If you lose your master passphrase your notes are unrecoverable. That is the direct consequence of true zero-knowledge encryption. Backups do not change this: they hold the same ciphertext and need the same passphrase.
>
> **Note:** LucID's cryptography has not been independently audited. See [SECURITY.md](SECURITY.md) for the full threat model and for how to report a vulnerability.

---

## Dependencies

LucID deliberately runs on a very small dependency surface: two runtime packages on the server, and 25 vendored browser packages (7 runtime libraries and 18 font packages). Everything else is written in-house.

**Policy: always prefer the latest version.** An out-of-date dependency is treated as a standing vulnerability. When a new version ships it is usually because a bug, an issue, or a security flaw was fixed, and staying behind means knowingly serving that flaw to users. Major versions are therefore not held back. If a major upgrade breaks the build, that breakage is caught by CI and fixed. A broken build is a problem for the maintainer. An outdated dependency is a problem for every user.

**Runtime (server):**

| Package | Purpose |
| :--- | :--- |
| `express` | HTTP server and static file serving |
| `cors` | Cross-origin policy, disabled by default and opt-in via `CORS_ORIGIN` |

**Vendored (browser):** these are served from your own host, never from a CDN, so no third party can observe your traffic or inject code.

| Library | Purpose |
| :--- | :--- |
| `dompurify` | Sanitises rendered Markdown before it reaches the DOM |
| `marked` | Markdown parsing |
| `turndown` | HTML-to-Markdown conversion for HTML imports |
| `@joplin/turndown-plugin-gfm` | Table, strikethrough and task-list rules for turndown |
| `@firecrawl/anydoc-wasm` | Word (`.doc`, `.docx`), PowerPoint (`.pptx`), PDF and CSV to Markdown, in WebAssembly; loaded only when such a file is imported |
| `docx` | Writes the Word file (`.docx`) for Word export; loaded only on the first Word download |
| `@highlightjs/cdn-assets` | Syntax highlighting for code blocks and its themes |
| `@fontsource/*` (18 packages) | The interface, reading and code fonts you choose from, served from your origin |

**How the policy is enforced:**

- **Dependabot runs daily** against npm packages, the Docker base image, and the GitHub Actions used by the build. Major version updates are not ignored.
- **The build fails on known vulnerabilities.** CI runs `npm audit --audit-level=high` and will not publish an image that carries one.
- **Vendored libraries cannot silently rot.** They are declared as devDependencies so that `npm audit` and Dependabot track them, and are copied into `public/vendor/` by `npm run vendor`. CI fails the build if the vendored files have drifted from the declared versions.
- **`package-lock.json` pins exact versions** so any given build is reproducible. Dependabot moves those pins forward. The build is reproducible and current, rather than reproducible and frozen.

---

## Existing Reverse Proxy Setup (Caddy Subpath Route)

If you already operate your own host Caddy reverse proxy:

```caddyfile
yourdomain.com {
    redir /lucid /lucid/ 308
    handle /lucid/* {
        uri strip_prefix /lucid
        reverse_proxy 127.0.0.1:58243
    }
}
```

---

## Deployment Options

### Option 1: Automated setup script

```bash
curl -fsSL https://raw.githubusercontent.com/Arelius-D/LucID/main/install.sh | bash
```

For a non-stable channel, fetch the installer from that branch and pass the matching flag, for example `.../dev/install.sh | bash -s -- --dev`. See [Choosing a channel](#choosing-a-channel).

---

### Option 2: Docker Compose (app, Caddy HTTPS, DDNS updater)

LucID ships [Caddy](https://github.com/caddyserver/caddy) and [DDNS Updater](https://github.com/qdm12/ddns-updater) by [@qmcgaw](https://github.com/qmcgaw) as sidecars in its default `docker-compose.yml`:

```yaml
services:
  app:
    image: assarelius/lucid:latest
    container_name: lucid-app
    restart: unless-stopped
    user: "${LUCID_UID:-1000}:${LUCID_GID:-1000}"
    ports:
      - "127.0.0.1:58243:3000"
    volumes:
      - ./data:/app/data
    environment:
      - BACKUP_S3_ENDPOINT=${BACKUP_S3_ENDPOINT:-}
      - BACKUP_S3_BUCKET=${BACKUP_S3_BUCKET:-}
      - BACKUP_S3_ACCESS_KEY_ID=${BACKUP_S3_ACCESS_KEY_ID:-}
      - BACKUP_S3_SECRET_ACCESS_KEY=${BACKUP_S3_SECRET_ACCESS_KEY:-}
      - BACKUP_S3_REGION=${BACKUP_S3_REGION:-}
      - BACKUP_S3_PREFIX=${BACKUP_S3_PREFIX:-}
    logging:
      driver: json-file
      options:
        max-size: "10m"
        max-file: "3"

  caddy:
    image: caddy:latest
    container_name: lucid-caddy
    restart: unless-stopped
    ports:
      - "80:80"
      - "443:443"
    environment:
      - DOMAIN_NAME=${DOMAIN_NAME:-localhost}
    volumes:
      - ./Caddyfile:/etc/caddy/Caddyfile
      - caddy_data:/data
      - caddy_config:/config
    depends_on:
      - app

  ddns-updater:
    image: qmcgaw/ddns-updater:latest
    container_name: lucid-ddns
    restart: unless-stopped
    ports:
      - "127.0.0.1:8000:8000"
    volumes:
      - ./ddns-data:/updater/data

volumes:
  caddy_data:
  caddy_config:
```

It needs three files next to it, which the installer writes: the `Caddyfile` from this repository, `.env` with `DOMAIN_NAME` set to your domain (plus any `BACKUP_S3_` values), and `ddns-data/config.json` for DDNS Updater. To run it by hand, download the `Caddyfile` first: without it, Docker creates a folder by that name and Caddy cannot start. Drop the `ddns-updater` service if your address never changes.

---

### Option 3: Docker CLI

```bash
mkdir -p data
docker run -d \
  --name lucid \
  --user "$(id -u):$(id -g)" \
  -p 127.0.0.1:58243:3000 \
  -v $(pwd)/data:/app/data \
  --restart unless-stopped \
  assarelius/lucid:latest
```

Create `data` first and run the app as your own user, as the compose file does: a folder Docker creates for you is owned by root, and the app could not write its vault there. Bound to loopback so the API is reachable only through the TLS reverse proxy you put in front of it. Reading and writing the vault both need the passphrase-derived token. Remember that Web Crypto requires HTTPS.

---

### Option 4: Manual Node.js installation

```bash
git clone https://github.com/Arelius-D/LucID.git
cd LucID
npm ci --omit=dev
npm start
```

Use Node.js 24 LTS, the version the container image runs. Set `DATA_DIR` to keep the vault outside the repository, for example `DATA_DIR=/var/lib/lucid npm start`.

---

## Configuration

| Variable | Default | Purpose |
| :--- | :--- | :--- |
| `PORT` | `3000` | Port the server listens on |
| `DATA_DIR` | `./data` | Where the encrypted vault is stored |
| `CORS_ORIGIN` | unset | Comma-separated origins allowed to call the API. Leave unset unless you deliberately serve the UI from a different origin |
| `VERSION` | package version | Overrides the version reported at `/api/version` |
| `BACKUP_DIR` | `DATA_DIR/backups` | Where the vault history is kept. Any path or mount; `off` disables history |
| `BACKUP_KEEP_RECENT` | `20` | Most recent states always kept |
| `BACKUP_KEEP_HOURS` | `48` | Newest state per hour, for this many hours |
| `BACKUP_KEEP_DAYS` | `30` | Newest state per day, for this many days |
| `BACKUP_KEEP_WEEKS` | `52` | Newest state per week, for this many weeks |
| `BACKUP_S3_ENDPOINT` | unset | S3-compatible endpoint for [off-site backup](#off-site-backup), for example `https://<ACCOUNT_ID>.r2.cloudflarestorage.com`. Unset means off-site backup is off |
| `BACKUP_S3_BUCKET` | unset | The bucket backups go to |
| `BACKUP_S3_ACCESS_KEY_ID`, `BACKUP_S3_SECRET_ACCESS_KEY` | unset | The access key. It needs to read, write and list objects in that bucket; without permission to delete, old copies are simply kept |
| `BACKUP_S3_REGION` | `auto` | The signing region: `auto` for Cloudflare R2, the bucket's own region for AWS |
| `BACKUP_S3_PREFIX` | `lucid` | Folder inside the bucket. Each vault needs its own |
| `TRUST_PROXY` | `loopback, linklocal, uniquelocal` | Which addresses may tell the server a visitor's own address (`X-Forwarded-For`), for [who may ask](#who-may-ask): by default a reverse proxy on this host or a private network, as the bundled Caddy is. Express's `trust proxy` setting |
| `LUCID_FAIL2BAN` | unset | For `install.sh` only: `yes` sets up the fail2ban jail without asking (see [who may ask](#who-may-ask)) |

### Vault history

Every state the vault has been in is recorded under `data/backups/`, so a save that went wrong, from a client bug, a stale tab or a mistaken bulk delete, can be undone. Each note, folder and tag is stored once in `objects/`, named by the SHA-256 of its content, and each state is a small manifest in `manifests/` listing the objects it is made of, so a state costs only what changed. `data/store.json` stays the live vault in the same format as always, so older releases and any backup tool already pointed at it keep working. Everything in the history is the same ciphertext as the vault and needs the same passphrase. No endpoint serves its records: the app's restore list shows each state's time and counts, to whoever holds the vault's write key.

The newest 20 states are always kept. As states age, the newest per hour is kept for 48 hours, per day for 30 days and per week for 52 weeks, and the live state is never removed. A stored record that no kept state needs is deleted, and nothing else in the directory is touched. Because only changed records are stored, the history grows with what you edit rather than with the size of the vault, and retention caps it at about 150 states. To keep it off this disk, set `BACKUP_DIR` to another disk, a NAS or any mount that leaves the machine. A history failure never blocks a save; it shows as `history=failed` on the request log line, in the in-app server panel or in `docker logs`.

**Restoring a state in the app.** Click the cloud badge at the foot of the left pane to open the cloud panel, then the restore glyph in its top row. It lists every state, newest first, with when it was saved and how many notes and folders it holds, marking the current state and any state that is only in the off-site bucket. Choose one and confirm: the vault as it is now is recorded first, so the restore can itself be undone, the chosen state becomes the vault, and every open tab and device shows it within a second. Anything typed in that tab and not yet saved is saved before the restore, so it is part of the state you can go back to. The oldest state may be the starter vault from before you set a passphrase: it is listed as such but cannot be restored, because the server would then have no owner.

**Restoring when the vault file is gone.** If `data/store.json` is deleted or lost while `data/backups/` is still there, LucID opens as a new install. Choose **Restore from a backup instead**: this server's own history is listed first, newest first, under "This server". Choose a state, and the card asks for that vault's passphrase. No off-site storage is needed; the storage glyph above the list leads to a bucket instead.

**Restoring a state from the command line**, for a vault the app cannot open. Run these in your LucID directory (`~/lucid` when installed with `install.sh`):

1. Close every browser tab that has LucID open. A tab left open merges its own unsaved changes into the restored vault on its next save, which is rarely what a restore is for.
2. Stop the app: `docker compose stop app`.
3. List the states: `docker compose run --rm app node server.js history`.
4. Restore one: `docker compose run --rm app node server.js restore <rev>`. The vault it replaces is recorded first, so the restore can itself be undone, and a state whose stored records no longer add up to what was recorded is refused.
5. Start the app: `docker compose start app`, then open LucID and unlock as usual.

### Vault file

The whole vault as one file, to keep wherever you like: a USB stick, a NAS, your own cloud drive. Open the cloud panel (the cloud badge) and its restore page: **Download the vault** saves `lucid-<date>.lucid`. It is the vault exactly as the server stores it in `data/store.json`: every note, folder and tag still encrypted, with the vault's own salt and checks, so any LucID opens it with the vault's passphrase, and nothing else does. Like every copy of the vault, it is only as strong as that passphrase: whoever holds the file can try passphrases against it offline, at their own pace.

**Restoring from a file.** On the same page, **Restore from a file** brings a `.lucid` file back. The vault as it is now is recorded first, so this can be undone like any restore. If the file holds a different vault, the tab locks and asks for that vault's passphrase, and other open tabs stop syncing until they are locked and unlocked. On a new or emptied server, choose **Restore from a backup instead** on the first screen and the file glyph at the top right of it: no history and no bucket are needed. Off-site backup keeps to one vault, so after restoring a different vault, give it a folder of its own in the bucket.

**From the command line.** The file and `data/store.json` are the same, so copying that file is a download. Putting a vault file in its place, with the app stopped, is a restore: the server records the vault it finds there when it starts.

### Off-site backup

The vault history undoes a bad save, but it sits on the same disk as the vault. Off-site backup copies it to a bucket you already have on S3-compatible storage (Cloudflare R2, AWS S3, Backblaze B2, Wasabi, a self-hosted MinIO or Garage), so a dead disk, a stolen machine or a burnt-down house costs you nothing. LucID does not create the account or the bucket. It needs four values from your provider:

| Value | Where Cloudflare R2 shows it |
| :--- | :--- |
| Endpoint | `https://<ACCOUNT_ID>.r2.cloudflarestorage.com`, on the R2 overview page. A bucket in the EU jurisdiction uses `https://<ACCOUNT_ID>.eu.r2.cloudflarestorage.com` |
| Bucket | the name you gave the bucket |
| Access Key ID and Secret Access Key | shown once, when you create an R2 API token with **Object Read & Write** on that bucket |
| Region | leave it empty: R2 uses `auto` |

**Connecting the bucket in the app.** Open the cloud panel (the cloud badge) and choose the storage glyph in its top row. Enter the values, plus the folder in the bucket if you want another than `lucid`, and choose **Connect**. The server writes, reads back and removes a test object, refuses a folder that already holds another vault's backups, and only then keeps the settings, in `data/offsite.json`, readable only by the user LucID runs as. Copying starts at once, and the panel goes back to its status; the connection and the first copy appear in the server panel's log (the server badge). If the test fails, one line beside the buttons says why, such as "Access refused: check the access key ID and secret", and the provider's full answer is in the server panel's log. The keys are never sent back to the browser: leave a key field empty and the server keeps the key it already holds, so you can change the folder without typing the secret again. **Disconnect** stops the copies and leaves what is already in the bucket where it is. The panel's top row says whether copies arrive and where they go, for example "Off-site backup: up to date · lucid-backups on r2.cloudflarestorage.com", with the folder, who set it and the last copy in its tooltip.

**Settings in a file.** To skip the typing, put the same `BACKUP_S3_` lines the installer writes to `.env` into `data/offsite.env`, next to the vault:

```bash
BACKUP_S3_ENDPOINT=https://<ACCOUNT_ID>.r2.cloudflarestorage.com
BACKUP_S3_BUCKET=lucid-backups
BACKUP_S3_ACCESS_KEY_ID=<access key id>
BACKUP_S3_SECRET_ACCESS_KEY=<secret access key>
```

The storage forms in the panel and on the lock screen then open filled in, with the key fields reading "From offsite.env", so connecting is one press of **Connect** (or **Find Backups** on a new install). Nothing is used until you press it, and the keys in the file never leave the server. Keep the file readable only by you: `chmod 600 data/offsite.env`.

**Or with the installer.** `install.sh` asks for the same values after the DuckDNS question, keeps them in `.env` (readable only by you) and tests the bucket the same way before LucID starts. To add a bucket to an existing install this way, run `install.sh` again; to change one, edit the `BACKUP_S3_` values in `.env` and run `docker compose up -d`. Storage set in `.env` takes precedence over storage connected in the app, and the panel shows it without letting the app change it. `docker compose run --rm app node server.js remote-check` tests the bucket at any time.

From then on, every state the history records is copied to the bucket within seconds, in the same layout (`<prefix>/objects/` and `<prefix>/manifests/`): the records first and the state's manifest last, each upload write-once and checksummed, so nothing in the bucket is ever overwritten. Only what changed is uploaded, and retention follows the history, so the bucket holds the states the server holds. Everything uploaded is ciphertext. A small `vault.json` in the bucket names the vault the backups belong to, and a different vault pointed at the same bucket and prefix is refused rather than mixed in: give each vault its own `BACKUP_S3_PREFIX`. When the bucket cannot be reached, saving goes on as normal and the copies catch up once it is back. While copies are reaching the bucket, the cloud badge's outline carries the accent colour, and each time a copy lands the line is drawn around the cloud once, so you can see the backup working without opening anything. When copies fail, the line is gone and the cloud panel says why.

**Protecting the backups from a hacked host.** The key on the host (in `.env`, `data/offsite.json` or `data/offsite.env`) can write to the bucket, so whoever took over the host could use it to delete your backups. A bucket lock rule stops that (on Cloudflare R2: the bucket, Settings, Bucket lock rules, for example 30 days), and so does a key that may write but not delete, where your provider offers one. LucID treats a refused deletion as intended and keeps the old copy.

**Restoring on a new host, from the lock screen.** Install LucID as usual and open it. Instead of setting a passphrase, choose **Restore from a backup instead**, enter the bucket's values (or put them in `data/offsite.env` first, see above, and they are filled in), and choose **Find Backups**. Region and folder sit behind the chevron under the other fields, for the buckets that need them. The states in the bucket are listed, newest first; choose one. It is fetched, every record is checked against the hash it is named by, and the card then asks for that vault's passphrase. The new host carries on backing up to the same place. Until a vault is set up or restored, anyone who can reach the new install could do either, so do it right after installing.

**Restoring on a new host, with the installer.** On any machine with Docker, run the installer with `--restore`:

```bash
curl -fsSL https://raw.githubusercontent.com/Arelius-D/LucID/main/install.sh | bash -s -- --restore
```

It asks the usual questions and the bucket's four values, lists the states in the bucket, and restores the one you choose, the newest by default, before LucID starts. Every record is checked against the hash it is named by, a state that does not add up exactly is refused, and the whole history comes back with it. Unlock with the vault's passphrase, as before. The new host carries on backing up to the same place.

In an existing install, the app's restore list includes the bucket's states. From the command line, `docker compose run --rm app node server.js remote-history` lists them, and `docker compose run --rm app node server.js restore-remote <rev>` restores one. Stop the app and close every tab first, as for a restore from the local history on the command line.

A vault is kilobytes to a few megabytes, and a save uploads one or two small objects, which stays well inside free tiers such as Cloudflare R2's (10 GB stored and a million uploads a month, downloads free).

### Live sync

Every unlocked LucID tab you can see holds one open connection to the server (`GET /api/events`, Server-Sent Events, carrying the passphrase token like every other request: [who may ask](#who-may-ask)). Apart from the off-site backup status, sent when it opens and whenever it changes, nothing is sent on it until the vault changes: when any tab or device saves, the server sends every other open tab the records that changed, still encrypted, the moment the save lands, and each tab decrypts and merges them into what it shows. Nothing polls. A hidden tab lets go of its connection and catches up in one step when you show it again; a tab whose connection dropped (sleep, a network change, a server restart) reconnects by itself and does the same. A connection lost for more than a few seconds shows: the cloud badge pulses until it is back, the cloud panel says when it was lost, and the server panel's log shows each connection open and close. Catching up uses the [vault history](#vault-history), so with history off, or after more changes than it keeps, the tab reads the whole vault once instead.

A note changed in two places at the same time is merged line by line, the way version control merges a file: different lines from each side all land in the one note. Only when both sides changed the same lines differently does LucID keep your text and carry the other version with the note, encrypted, with a bar above the editor to **Show the other version**, **Use the other version** or **Keep mine**. The choice follows the note to every device until it is made.

Nothing needs configuring. The bundled Caddy passes the stream through as it is. Behind nginx, the server already sends `X-Accel-Buffering: no`; any other reverse proxy must not buffer `text/event-stream` responses. While a connection is open the server sends a comment line every 25 seconds so proxies do not close it for being silent. If a proxy holds the stream back anyway, saves still work exactly as before; tabs then see each other's changes on their next save instead of at once.

---

## Roadmap & Release Milestones

### Phase 1: Core E2EE stack and infrastructure (completed)

- [x] Client-side AES-256-GCM end-to-end encryption.
- [x] Full OKLCH tokenised design system with rem sizing, WCAG AA text contrast in LucID's own themes (Dusk Ember, Warm Linen, Amber Hour), and no `!important` hacks.
- [x] Idle auto-lock engine, soft timeout of off, 5, 15, or 30 minutes plus a 60-minute hard ceiling.
- [x] Lock screen UX with show/hide passphrase reveal, live Caps Lock detection, and a vault-locked status cue.
- [x] UI state persistence: tree open and collapse state saved across sessions, default top-bottom split view.
- [x] Symmetrical panel toggles, right inspector collapse and expand mirrors the left sidebar.
- [x] Real-time passphrase match validation with prefix-aware mismatch detection.
- [x] GitHub version and update indicator in the sidebar footer.
- [x] Automated dynamic DNS stack integration.
- [x] Zero-touch Let's Encrypt TLS reverse proxy.
- [x] Zero-touch automated installer and complete purge teardown utility.

### Phase 2: Security hardening, vault format v2 & feature evolution (completed in 2.0.0 – 2.12.0)

- [x] Full-vault encryption (titles, bodies, tags, folder names, pinned flags encrypted client-side).
- [x] Random per-vault PBKDF2 salt (600,000 iterations), non-extractable CryptoKey (`v2.0.0`), held in IndexedDB up to `v3.4.0` and in the page's memory only after it.
- [x] Rendered Markdown sanitised with DOMPurify, backed by a strict Content-Security-Policy (`v2.0.0`).
- [x] Note Pinning and dedicated Pinned Explorer view (`v2.1.0`).
- [x] Trash can soft-deletion, read-only trashed preview, and drag-and-drop restore (`v2.2.0`).
- [x] Eight locally-served font sets with in-app picker (`v2.2.0`, `v2.10.0`).
- [x] Amber Hour twilight theme & footer theme picker menu (`v2.3.0`).
- [x] License changed to AGPL-3.0-only (`v2.3.0`).
- [x] Vault-level tag library and single-click tag assignment picker menu (`v2.4.0`).
- [x] Lock screen UX refactor with inline Caps Lock detection & heartbeat server-unreachable mode (`v2.5.0`).
- [x] Print note preview / browser Save-as-PDF engine (`v2.6.0`).
- [x] Full-text search across decrypted note bodies with flat-list search view (`v2.6.0`).
- [x] Focus Mode true fullscreen view (`v2.6.0`).
- [x] Copy-to-clipboard button on fenced code blocks (`v2.6.0`).
- [x] Dynamic auto-lock posture indicator (keyhole / shield / X eviction warning) (`v2.6.0`).
- [x] 8 Standalone OKLCH themes including Dracula & Catppuccin palette (Latte, Frappé, Macchiato, Mocha) (`v2.7.0`).
- [x] **PDF export.** In-browser print engine and formatted PDF generator (`v2.6.0`).
- [x] **Markdown & batch ZIP export.** Single note `.md` download and zero-dependency folder batch `.zip` export (`v2.8.0`).
- [x] Interactive dual-zone font size stepper (`lin-computing`) with 4 relational `rem` scale presets (`v2.10.0`).
- [x] Dynamic context menu viewport collision detection with automatic upward flipping (`v2.10.0`).
- [x] Bi-directional synchronized scrolling & cursor line auto-tracking between Editor and Preview (`v2.11.0`).
- [x] Right-click editor formatting context menu, clipboard actions, and cross-platform formatting shortcuts (`v2.12.0`).

### Phase 3: Export and vault backup mechanics (completed)

- [x] **Server-side vault history.** Every state of the vault is recorded in a content-addressed store with generational retention, at a path of your choice, restorable from the command line (`v2.22.0`) and in the app (`v2.23.0`).
- [x] **Live sync between tabs and devices.** Changes stream to every open tab as they are saved, saves send only what changed, and a note changed in two places merges line by line (`v2.22.0`).
- [x] **Off-site backup and restore.** Every state of the vault copied to an S3-compatible bucket you own (Cloudflare R2, AWS S3, Backblaze B2 and others), connected and restored in the app, and a new host restored from it on its lock screen or with `install.sh --restore` (`v2.23.0`).
- [x] **Encrypted vault export and import (`.lucid`).** The whole encrypted vault as one file, to keep anywhere (a USB stick, Nextcloud, Dropbox, a NAS), and restored from that file in the browser, in the server panel or on a new server's first screen (`v3.1.0`).
- [x] **Word Document Export (`.docx`).** A real Word file written in the browser by `docx` from the note's Markdown, with headings, lists, checklists, tables, quotes, code and links as Word's own, preserving LucID's zero-trust E2EE boundary (`v3.8.0`).
- [x] **In-Browser Document & Migration Import Engine (`.doc`, `.docx`, `.pptx`, `.pdf`, `.html`, `.xml`, `.csv`, `.json`).** 100% client-side conversion into Markdown before client-side encryption: Word, PowerPoint, PDF and CSV by anydoc, HTML by turndown, XML and JSON in-house (`v2.15.0`, rebuilt in `v2.21.0`).
- ~~**Zero-Trust Ephemeral Note Sharing.** Encrypt individual notes in-browser using temporary fragment keys (`#key`) for secure public sharing without giving the server decryption access.~~ Not getting built: Download already gives you any note as Markdown, PDF or Word to send however you like, and a share link would hand out your server's address to everyone it reaches.

---

## Contributing & Collaboration

Collaborations, bug fixes, and feature enhancements are welcome.

- **Report bugs** on [GitHub Issues](https://github.com/Arelius-D/LucID/issues).
- **Ask questions or share feedback** in [GitHub Discussions](https://github.com/Arelius-D/LucID/discussions).
- **Submit improvements** via [Pull Requests](https://github.com/Arelius-D/LucID/pulls).
- **Report a security vulnerability privately.** Do not open a public issue. See [SECURITY.md](SECURITY.md).

---

## Support & Sponsorship

Any form of contribution or donation is appreciated. [Sponsor here](https://github.com/sponsors/Arelius-D).

---

## Acknowledgments

LucID is built on excellent open-source work:

- [Node.js](https://nodejs.org/) and [Express](https://github.com/expressjs/express) for the server runtime and HTTP layer.
- [DOMPurify](https://github.com/cure53/DOMPurify) by [Cure53](https://cure53.de/) for HTML sanitisation.
- [marked](https://github.com/markedjs/marked) for Markdown parsing.
- [turndown](https://github.com/mixmark-io/turndown) by [@mixmark-io](https://github.com/mixmark-io) for HTML-to-Markdown conversion.
- [turndown-plugin-gfm](https://github.com/laurent22/joplin-turndown-plugin-gfm) by [@laurent22](https://github.com/laurent22) (Joplin) for tables, strikethrough and task lists in HTML conversion.
- [anydoc](https://github.com/firecrawl/anydoc) by [Firecrawl](https://github.com/firecrawl) for in-browser Word, PowerPoint, PDF and CSV conversion.
- [docx](https://github.com/dolanmiu/docx) by [@dolanmiu](https://github.com/dolanmiu) for writing Word files in the browser.
- [highlight.js](https://github.com/highlightjs/highlight.js) for syntax highlighting.
- [Iconsax](https://iconsax.io) for the drawings of the UI icons, its free Linear set, and [Blade Iconsax](https://github.com/saade/blade-iconsax) by [@saade](https://github.com/saade) for the SVG files.
- [Fontsource](https://fontsource.org/) for the self-hostable packages of every font LucID offers, and the designers of those typefaces.
- [Caddy](https://github.com/caddyserver/caddy) for zero-touch Let's Encrypt TLS provisioning.
- [DDNS Updater](https://github.com/qdm12/ddns-updater) by [@qmcgaw](https://github.com/qmcgaw) for automated multi-provider dynamic DNS syncing.

DOMPurify, marked, turndown and its GFM plugin, anydoc, docx, and highlight.js are vendored into `public/vendor/` and served from your own host rather than a CDN.

---

## License

Distributed under the GNU Affero General Public License v3.0. Run it, self-host it, modify it freely, but if you offer a modified LucID to others over a network, you must publish your modifications under the same license. See [`LICENSE`](LICENSE) for the full text. Releases up to and including v2.2.0 were published under MIT and remain so.

License compliance of every dependency is continuously verified by FOSSA on each push:

[![FOSSA Status](https://app.fossa.com/api/projects/custom%2B63625%2Fgithub.com%2FArelius-D%2FLucID.svg?type=large&issueType=license)](https://app.fossa.com/projects/custom%2B63625%2Fgithub.com%2FArelius-D%2FLucID?ref=badge_large&issueType=license)
