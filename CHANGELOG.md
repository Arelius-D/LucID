# LucID Change Log

All notable changes to the LucID application will be documented in this file.

The format is based on Keep a Changelog, and this project adheres to Semantic Versioning.

---

## [3.14.0-dev] - unreleased

### Added

### Fixed

---

## [3.13.0] - 2027-01-01

### Added

- **Links to a section of a note**: type `#` after the note's name, in the `[[` list or the command palette, and pick one of its headings. On a phone, tap the arrow beside a note in the Link list. A click opens the note at that heading, and the link follows when the heading is renamed or moved.
- **See where a link leads**: rest the mouse on a link to a note, and a small window shows that note or section. It scrolls, and links inside it work.
- **The Start here note of a new install** shows both, with a link of each kind to try.

### Fixed

---

## [3.12.2] - 2027-01-01

### Added

### Fixed

- **Firefox no longer offers to save your passphrase**, or the storage key. In 3.12.0 that only worked in Chrome.
- **Edge showed two eyes in the passphrase field**, its own beside LucID's. Only LucID's is left.
- **The right panel in Firefox** flew across the whole window when it opened or closed. It slides at its own edge again.
- **The cross on a tag** was hard to hit with a mouse and out of reach for the keyboard. It has more room now, and Tab gets to it.
- **With a larger or smaller text size set in the browser**, folders could hide their last notes, and the mark on the pressed tab and the list of notes to link sat in the wrong place.

---

## [3.12.1] - 2027-01-01

### Added

### Fixed

- **Dependencies updated**: @fontsource/ibm-plex-sans 6.0.2 → 6.0.3, @fontsource/inconsolata 6.0.2 → 6.0.3, @fontsource/inter 6.0.2 → 6.0.3, @fontsource/jetbrains-mono 6.0.2 → 6.0.3, @fontsource/literata 6.0.3 → 6.0.4, @fontsource/lora 6.0.2 → 6.0.3.
- **No more old LucID after an update**: a browser could bring back the version from before the update until you reloaded it. LucID now tells browsers never to keep its page. After this update, reload LucID once.

---

## [3.12.0] - 2027-01-01

### Added

- **The command palette has a button**: beside the lock in the left pane's footer. Its tooltip shows the shortcut you have set, and a click opens the palette even when another program has taken that shortcut.
- **Recently used**: the command palette opens with the last five notes and commands you used, from the palette, the left pane or the formatting menu, so `Ctrl`+`K` and `Enter` takes you back to the note you came from. The browser keeps only the notes' IDs and the commands' names, never a title.

### Changed

- **Every tooltip is rewritten**: a button's tooltip is its name, with its key or current setting in brackets, and a status is a plain sentence. The line of keys under the command palette is spelled out the same way.
- **The command palette moves like the other windows**: it blurs the page behind it as a dialog does, its rows fade as you move over them, and on a phone it rises from the bottom edge like the other sheets.

### Fixed

- **Chrome no longer offers to save your passphrase**: not when you set it, not when you unlock, and not each time the command palette closes. The same goes for the secret key of your off-site storage. Password managers that fill in logins may skip these fields too: copy the passphrase from yours and paste it.
- **The passphrase leaves the page once the vault is open**: it used to stay in the hidden lock screen until the next lock, and so did storage keys typed there.
- **The eye on the lock screen closes at every lock**: left open, it showed the next passphrase as you typed it.
- **No more flash when a menu closes on a phone**: the dimming behind a menu or a drawer disappeared at once instead of fading, and the page flashed bright when a menu entry opened another window.

---

## [3.11.0] - 2027-01-01

### Added

- **Links between notes**: type `[[` in the editor and pick a note, or use Link in the formatting menu. The link follows when that note is renamed, and says so when it is in the trash or deleted. A click in the preview opens the note, with the way back at the top, and the inspector shows every note that links to the open one under "Linked From". Links are part of the encrypted text; the server never sees them.
- **Command palette**: `Ctrl`+`K` (`⌘`+`K` on a Mac) finds a note, runs a command or links a web address from the keyboard. "Change This Shortcut" in the palette sets another key, per browser.

### Changed

- **`Ctrl`/`⌘`+`K` opens the command palette**: it used to insert an empty web link. Paste an address into the palette to link it.
- **Exported files have plain names**: a Markdown, Word, PDF or ZIP file is named after the note in plain letters, without accents or special characters, so it opens and unpacks the same on every system. The text inside keeps every letter.
- **The two notes of a new vault are rewritten**: they show the palette, links between notes, the trash and the exports.

### Fixed

- **Dependencies updated**: docx 9.23.0 → 9.24.0.
- **Undo works after formatting**: `Ctrl`+`Z` did nothing after Bold or any other entry of the formatting menu.
- **Notes with the same name no longer overwrite each other in a folder ZIP**: each file gets a name of its own.
- **PDFs and prints are readable from every theme**: from a dark theme, bold text, small headings, quotes and code came out pale, and the page itself dark when the browser printed backgrounds.
- **The README credits Iconsax for the icon drawings**: it named only Blade Iconsax, which packages them. Already on `main` since 3.10.2, as a documentation correction.

---

## [3.10.2] - 2026-12-31

### Added

### Fixed

- **Dependencies updated**: dompurify 3.5.2 → 3.5.3.
- **The icons no longer look jagged beside the text**: with a graphics card, Chrome smooths a drawn line in only four steps, which shows on a screen of normal density. LucID now turns each icon into a small picture in your browser, as smooth as the text, and redraws it when you zoom or move to another screen. The drawings, their sizes and their colours are the same.

---

## [3.10.1] - 2026-12-31

### Added

### Fixed

- **Dependencies updated**: @fontsource/atkinson-hyperlegible-mono 5.3.1 → 6.0.1, @fontsource/atkinson-hyperlegible-next 5.3.1 → 6.0.1, @fontsource/cascadia-code 5.3.1 → 6.0.2, @fontsource/geist 5.3.1 → 6.0.2, @fontsource/geist-mono 5.3.1 → 6.0.2, @fontsource/ibm-plex-mono 5.3.2 → 6.0.2, @fontsource/ibm-plex-sans 5.3.1 → 6.0.2, @fontsource/ibm-plex-serif 5.3.1 → 6.0.2, @fontsource/inconsolata 5.3.1 → 6.0.2, @fontsource/inter 5.3.2 → 6.0.2, @fontsource/jetbrains-mono 5.3.1 → 6.0.2, @fontsource/literata 5.3.1 → 6.0.3, @fontsource/lora 5.3.1 → 6.0.2, @fontsource/nunito 5.3.1 → 6.0.2, @fontsource/roboto-slab 5.3.1 → 6.0.2, @fontsource/source-code-pro 5.3.2 → 6.0.3, @fontsource/source-sans-3 5.3.2 → 6.0.2, @fontsource/source-serif-4 5.3.2 → 6.0.3, docx 9.19.0 → 9.23.0, marked 18.4.4 → 18.4.5.
- **The README's roadmap crosses off note sharing, which is not getting built**: Download already gives any note as Markdown, PDF or Word to send however you like, and a share link would hand out your server's address. Phase 3 shows as completed. Already on `main` since 3.10.0, as a documentation correction.

---

## [3.10.0] - 2026-12-23

### Added

- **Motion that shows what happened**: a folder or tag opens from its header, its notes arriving one after another, and folds back up. Another note comes in from the side of the tree you moved to: further down the list, from below. Folders, Tags and Pinned slide in the order their buttons stand, and the chosen button's mark slides with them. Editor, Split and Preview reshape into each other, as does the split when it turns. On a desktop a side pane slides whole to its edge, with no rewrapping text on the way. A new note drops in while the notes below make room, the trash panel rises from its row, the conflict bar drops into place, and a theme fades into the next. Whatever leaves goes quicker than it came. With the device set to reduce motion, nothing moves.

### Changed

- **The motion that was already there follows the same rules**: hovers and presses answer in 120 ms everywhere; search, menus, sheets, dialogs, drawers and their dimming leave quicker than they come; a phone's drawers open at the pace of a desktop pane.

### Fixed

- **Dependencies updated**: marked 18.4.2 → 18.4.4.
- **A folder opening or closing no longer jumps**: its animation was in the stylesheet but never played, because every click rebuilt the whole tree.

---

## [3.9.0] - 2026-12-21

### Security

- **The vault goes only to its passphrase, and wrong ones are counted**: anyone who could reach a LucID server could download the encrypted vault and guess its passphrase on their own machine, as fast as they liked. The vault, its live updates, saved states, request log and backup status now need the passphrase, and the server counts wrong ones per address: 5 free, then a wait that doubles with each one.

### Added

- **Who may ask, from the host**: `node server.js access` lists the addresses with wrong passphrases; `unlock` clears a wait, yours too if you lock yourself out; `allow` always lets an address or range in, `deny` keeps one out. The installer can also set up fail2ban, which bans addresses that keep guessing at the firewall.

### Fixed

- **Dependencies updated**: @joplin/turndown-plugin-gfm 1.0.72 → 1.0.73, docx 9.18.0 → 9.19.0.
- **The installer's summary without a domain points somewhere that works**: it offered `http://<IP>:58243`, a port only the host itself answers on. It now gives the SSH tunnel to `http://localhost:58243`, where the encryption works, and says a DuckDNS domain gives access from anywhere.

---

## [3.8.0] - 2026-12-20

### Added

- **Word export**: Download offers the note as a real Word file (`.docx`), named after the note like its Markdown and PDF. Headings, lists, checklists, tables, quotes, code and links arrive as Word's own. It is made in the browser, so the note never leaves it unencrypted, and the converter is fetched from your own host the first time it is needed.

### Changed

- **The view tabs and the notes pane's toolbar match the Trash and Import buttons**: raised, with the chosen button pressed in, where they were an outlined box whose chosen button floated on a shadow. Their buttons now sit the same distance inside the box on every side, desktop and phone, and their corners follow the box's (the box's radius less that distance), where the space was wider at the sides than above and below and the corners did not line up.

### Fixed

- **Dependencies updated**: @joplin/turndown-plugin-gfm 1.0.71 → 1.0.72, dompurify 3.5.1 → 3.5.2.
- **Search takes your typing at once**: a click on the search button opened the field but left the cursor on the button, so what you typed went nowhere until you clicked into the field.
- **The top bar's Download button says what it offers**: it was still named "Download note as Markdown" for screen readers and in its tooltip, though it opens the menu with Markdown, PDF and now Word.
- **The editor's menu no longer hides entries on a touch screen**: its 17 entries ran past the bottom of a phone's screen with nothing to show it (7 hidden on a small phone, 8 with the keyboard up). They now sit in two columns, at half the height. Where that still doesn't fit, the next entries fade out under a chevron along the menu's bottom edge, and a tap on it scrolls down a page; once you have scrolled, the same chevron along the top edge, pointing up, takes you back. Each is a button the menu's width and a fingertip tall that covers the entries behind it, so a tap on it can never run one of them, and it shows only while there is more its way. On a tablet it also keeps clear of the on-screen keyboard, as dialogs and sheets do. A tablet's floating menus now close when the screen turns, instead of staying where their button was and running off the screen's edge; a tap opens them again beside it. A desktop is unchanged.

---

## [3.7.0] - 2026-12-19

### Security

- **A tampered history can no longer delete or read files on the server**: the server checks that every record a saved state names really is one of its own, so a state brought in from a compromised backup bucket is refused.
- **A new vault always gets LucID's full key strength**: the browser makes its own key settings at setup and refuses weaker ones, whatever the server sends.
- **Text stored unencrypted is no longer shown as your note**: once a vault is set up, anything in plain text is marked as not written by LucID, its text hidden and the note read-only.

### Added

- **New logo**: the Sealed cell, with the name in JetBrains Mono. It replaces the old logo everywhere: the browser tab, the app icons, inside the app, the README and link previews.
- **A lock screen that responds**: the logo reacts as you unlock, lock, create a vault or type a wrong passphrase. With reduced motion it stays still.

### Changed

- **A wrong passphrase no longer shakes the field**: the logo shows the refusal instead.

### Fixed

- **"Wrong passphrase" reaches screen readers again**, and shows as a line with reduced motion.
- **The hint in the passphrase field is easier to read**: it was faded below the contrast standard in most themes.
- **The README screenshots show 3.6.0's notes pane and panels.** Already on `main` since 3.6.0, as a documentation correction.

---

## [3.6.0] - 2026-12-17

### Added

- **Download as Markdown or PDF**: the download glyph, and Download in a note's menu, now offer two forms: Markdown (.md), as before, or PDF, made by the browser's own print dialog and its Save as PDF. The PDF carries the same name as the Markdown file, the note's title, where the note menu's Print suggested "LucID.pdf" and the print button cut the name to 30 characters.

### Changed

- **The cloud and the server badge each open their own panel**: the cloud badge opens the cloud panel, for saving, live sync and the off-site copy: the off-site status, the storage, restore and force sync controls, and in words what the badge shows, the last save and the live connection. The server badge opens the server panel, on a desktop as on a phone: the server's health and uptime, and its request log, which the cloud badge's panel used to carry. On a touch screen the server and GitHub glyphs opened the cloud badge's panel too; the GitHub glyph now opens GitHub, as on a desktop.
- **The foot of the notes pane is regrouped**: Import sits beside Trash in the Trash row, the vault's content coming in and going out, so on a phone held sideways it stays in reach while the footer is folded. Both are raised, and pressed in while in use: Trash while its panel is open or a note is dragged over it, Import while files are dragged over it or it imports. The footer card holds glyphs only, in two rows: theme, fonts and text size with auto-lock at the end, and GitHub, cloud and server with Lock at the end, under auto-lock. Lock is a glyph like its neighbours; its shield still shows the vault's posture.
- **Focus mode is for desktops**: a touch screen no longer offers it, in the top bar or in a note's menu. Its panes are drawers already, and an iPhone cannot take a page full screen at all.

### Fixed

- **A press on focus mode no longer reports a failed save**: where the browser refused full screen (an iPhone), focus mode put its error on the cloud badge, which then showed a failed save until the next save, though nothing had failed. A refusal is now said in a dialog of its own.
- **The editor menu's glyphs are the real ones**: Remove Formatting, Cut, Blockquote, Checklist and Copy showed hand-drawn lookalikes since the menu arrived, while the Iconsax files they stand for sat unused in `public/icons/`. They now draw those files.
- **A lost live connection shows, and so does its reconnect**: the cloud badge showed nothing while the connection that brings in changes made elsewhere was down, and the log recorded a live connection only when it closed. Now a connection lost for more than five seconds makes the cloud badge pulse until it is back, the cloud panel says when it was lost, and the log has a line when a live connection opens as well as when it closes.

---

## [3.5.0] - 2026-12-16

### Added

- **Install LucID as an app**: LucID now has a web app manifest and its own icons. Chrome and Edge install it from their menu, on a desktop and on Android, as an app with the LucID icon that opens in a window of its own; on an iPhone or iPad, Safari's Share, Add to Home Screen puts the LucID icon and name on the Home Screen. The app window's title bar takes the colour of the theme you pick. Before, there was only a 48 px favicon, so an installed LucID had no proper icon. There is no service worker: the app loads LucID from your server every time, as the browser does, so it always runs the version your server serves. An instance under a path (`/lucid/`) is an app of its own, so two instances on one address install as two apps.

### Fixed

- **Dependencies updated**: @highlightjs/cdn-assets 11.12.0 → 11.13.0, marked 18.4.1 → 18.4.2.

---

## [3.4.1] - 2026-12-14

### Added

### Fixed

- **The vault's keys are no longer stored in the browser**: to stay unlocked across a reload, LucID kept its two keys (encryption and write authorization) in the browser's IndexedDB. Marked non-extractable, no script could read them, but the browser wrote their raw bytes into its profile on disk, where any program that copies the profile could read them, and neither closing the tab nor Lock took them off the disk. Now both keys live only in the page's memory: a reload, a closed tab or a tab the phone discarded asks for the passphrase again. Each page load deletes the keys an earlier version stored. The browser keeps deleted data on disk until it rewrites its storage, so to remove them at once, delete the site's data in each browser where you unlocked an earlier version (README, Session handling). The names of the tags you had open, kept in sessionStorage and so on disk as well, now stay in memory too.
- **The README and SECURITY.md state current facts**: the image size is the one measured for 3.4.0 (75.6 MB compressed, 290 MB on disk, where it said 71.2 MB and 288 MB from before the reading fonts were added), and SECURITY.md lists 3.x as the supported version, where it still said 2.x. The encryption diagram now runs in order, in three parts, unlock, save and lock: it ran backwards, from saving to unlocking, had the vault file answering the browser directly, said nothing about where the keys are kept, and named only two of the four reasons a save is refused.
- **The README screenshots show the preview as 3.4.0 draws it**: seven desktop pictures still showed the preview in the centred column that 3.4.0 removed, and the server panel pictures named 3.3.0. They are retaken, and both slideshows rebuilt. Already on `main` since 3.4.0, as a documentation correction.

---

## [3.4.0] - 2026-12-14

### Added

### Changed

- **Notes use the full width of the preview again**: 3.3.0 set the preview in a centred column of about 70 characters. It uses the full width of its pane again, as before 3.3.0.

### Fixed

- **The notes panel works on a phone held sideways**: its fixed parts (the logo row, the toolbar, the Trash row and the footer) left the list of notes less than one row, and on an iPhone the notch cut the toolbar's last buttons off. Now the footer folds into the Trash row: a chevron at the row's end raises the footer over the list and lowers it again, and it folds by itself whenever the panel closes, so the panel always opens on your notes. The panel grows by the notch's width instead of losing it, so the whole toolbar fits; the inspector does the same on its side.
- **Notes no longer show above the notes panel's toolbar while scrolling**: on a phone the pinned toolbar sat a few pixels low, and the notes scrolling past showed through the strip between it and the logo row.
- **Changes that could not be saved are no longer lost quietly**: when a save could not reach the server (the server down or out of reach, the connection gone), the cloud badge showed it, but nothing tried again until the next keystroke, and closing the tab meanwhile lost those changes without a word. Now a dialog says the latest changes are only in this tab and to keep it open. The tab saves them by itself every 30 seconds and the moment the server answers again, then closes the dialog. Closing the dialog keeps everything as it is; it comes back only after a later save fails again. A desktop browser also asks before such a tab is closed.

---

## [3.3.0] - 2026-12-14

### Added

- **Fonts for the interface, for reading and for code**: the font menu now holds three choices instead of one: Interface (sidebar, menus, buttons), Reading (the note as you read it in the preview) and Code (the editor, code spans and code blocks). Each row has its own glyph and shows the font it uses, and each list names its default; on a desktop a list opens beside the menu, on a phone it unfolds in place, like the Catppuccin themes. A note now reads in IBM Plex Serif by default, in a column about 70 characters wide, while the interface stays Geist and code Geist Mono; the three share one x-height, so they sit together at the same size. New: five reading fonts (IBM Plex Serif, Source Serif 4, Literata, Lora, Atkinson Hyperlegible Next, each with real italics), Atkinson Hyperlegible Next for the interface and Atkinson Hyperlegible Mono for code, both drawn for low vision. "Same as interface" under Reading keeps the one-font look. A font set chosen before carries over as its interface and code fonts. Every font is served from your own host.

### Changed

- **Note text starts at 16px**: the default note text size is 1rem (16px) instead of 15px, the size body text is read at on the web. Compact, Large and Extra Large are unchanged.

### Fixed

- **Fields are easy to find in Dusk Ember, Warm Linen and Amber Hour**: the outline of a text field (the passphrase, dialogs, the off-site storage form) read at 1.2–1.5:1 against what is around it, and the box of an open task in a note at 1.6–2.0:1, so on a dim screen a field was hard to find. Both now read at 3.1:1 or more on the page, on panels and in menus. Dividers between panels stay as faint as before, and Dracula and Catppuccin keep their own look.
- **Menus, buttons and fields use the interface font**: every menu row, the Editor, Split and Preview tabs, the dialog buttons, the search field and dialog fields were drawn in the browser's own system font, whatever font was chosen. They now use the interface font like the rest of the page; the editor and passphrase fields keep the code font.
- **The font menu named a font LucID never shipped**: its "Meslo / Inconsolata Terminal" choice was always Inconsolata. It is now listed as Inconsolata, for the interface and for code.
- **Amber Hour is readable everywhere**: error messages read at 1.9–2.6:1 against their background, and muted and gold text fell short too, most of all in menus. Panels and menus now sit a step darker than the page instead of lighter, and the error, muted and gold text colours are lighter, so every text colour reads at 4.6:1 or more on every surface while the three levels of text stay apart. Error text is a light coral with a dark label on error buttons, as in Dusk Ember.
- **Warm Linen links and gold text are readable**: links in notes and gold labels read at 2.9–3.1:1. They now use a darker shade of the theme's gold, 5.0–5.4:1 on every surface; buttons and other gold fills keep their colour, a touch deeper so focus rings and selected states reach 3:1.

---

## [3.2.0] - 2026-12-13

### Added

- **Motion**: what appears now comes from where it belongs instead of popping. A right-click menu grows from the corner you clicked; a phone's menus and server panel rise from the bottom edge and drop back down; dialogs fade in over the page with the card rising into place; the scrims under drawers and sheets fade with them; a new page of the server panel or of the lock card's restore view fades in where the last one was. Unlocking fades the lock screen away while the explorer's rows come in from the top, in reading order, and a note settles in whenever a different one comes on screen. The lock card rises into place when the page opens and after locking; locking itself still covers the notes at once. Plain CSS with no library and nothing downloaded. With reduced motion turned on in the system, everything still fades but nothing moves. Browsers without these CSS features show and hide everything at once, as before.

### Fixed

---

## [3.1.0] - 2026-12-13

### Added

- **Vault file**: the server panel's restore page downloads the whole encrypted vault as one `.lucid` file and restores one, and a new or emptied server restores one from its first screen (the file glyph at the top of **Restore from a backup instead**). The file is the vault exactly as the server stores it and opens with its own passphrase. Restoring records the vault it replaces first, so it can be undone; a file holding a different vault locks the tab and asks for that vault's passphrase. Restore lists name a state that came from a file. On the first screen's storage form, the region and folder line now sits on top, with the file glyph at its right.

### Fixed

- **Restore when the vault file is gone**: the lock screen's **Restore from a backup instead** looked only in a bucket. A vault whose `data/store.json` was lost while its history in `data/backups/` survived could come back only from the command line, and on a server without off-site storage the screen offered nothing at all. The restore view now lists this server's own history first, under "This server"; the storage glyph above the list leads to a bucket as before.
- **Restore lists on a phone**: on the lock screen, a saved state's detail line ran into the next state's row (in this server's list and the bucket's). The list squeezed each two-line row down to a finger's minimum height; rows now keep their height and the list scrolls.

---

## [3.0.0] - 2026-12-12

### Upgrading

- **Drop-in upgrade**: nothing in 3.0.0 needs anything from you. The vault format, the server, the install and every setting are what they were in 2.23.0: pull the new image and recreate the container. The new major number marks LucID becoming an app for phones and tablets as well as desktops, not a break.

### Added

- **Phone and tablet view**: on a phone the note tree was 0 pixels wide and the inspector was hidden, so the tree, search, new notes and folders, the trash and every setting in the left pane could not be reached; the top-bar buttons covered the Split and Preview tabs, controls were 24 to 30 pixels, fields under 16 pixels made iOS zoom into the page on every tap, and the right-click menus (rename, move, delete, and the editor's own with cut, copy, paste and every formatting entry) could not be opened by a finger, nor the split divider dragged. On a touch screen LucID now lays itself out for one. Below 40rem, or on a phone held sideways, the note tree is a drawer from the left behind the **Notes** button in the top bar, which keeps its word, and picking a note closes it; below 60rem the inspector is a drawer from the right behind its own button, which on a phone narrower than 400 pixels is the first entry of the open note's three-dot menu instead, so the Notes button keeps its word; a tap on the dimmed page beside a drawer closes it. Every row in the tree and the trash has a three-dot button that opens its right-click menu, and the top bar has one for the open note, which also holds Download, Print and Focus mode, whose own bar buttons make room on a phone. Menus and the server panel rise from the bottom of the screen as sheets headed with what they act on; an entry with a second list, such as the Catppuccin flavours, opens it under itself; a tap on the page above a sheet closes it. **Move to** in a note's menu moves it into another folder, which a desktop does by dragging, and the trash panel has an **Empty Trash** button. While the editor shows, a **T** button in the top bar opens the editor's right-click menu, the same entries a desktop offers, acting on the text selected; on the narrowest phones, where the bar has no room for it, it is in the note's three-dot menu, after the Inspector. The split divider follows a finger, which can take hold of it anywhere within 44 pixels of the line. What a desktop keeps in tooltips, which a touch screen never shows, is written out there: a saved state's detail in the restore lists (what it holds, and where) gets a line of its own instead of being cut short; a long message on the lock card, such as why a restore was refused, opens whole with a tap, over the card's fields, so the card keeps its size; and the server panel, which the footer's cloud, server and GitHub badges all open on a touch screen, says why an off-site copy fails and, in two short lines under its head, the save state with the server's health and uptime, and the version with what is newer, which opens it on GitHub; its three controls stay glyphs in its head, as on a desktop. The note text size is a menu of its four sizes there, the current one marked, instead of the two diagonal halves of its glyph. The server panel's sheet is measured again when the screen turns or the keyboard comes up, instead of running off the top. A finger pressing a control gets what a cursor's hover gives it on a desktop, for as long as it presses: the same lift and growth of its glyph and the same colour and fill, keeping the looks a cursor leaves alone (the open view tab, the open note's row, a badge showing an error); the glyph springs back as the finger lifts, and with reduced motion only the colour answers. Hover looks are kept for a cursor, so the last control tapped no longer stays lit, or its glyph enlarged, until the next tap, as a phone browser's leftover hover made it. With the on-screen keyboard up, every overlay keeps to what the keyboard and its suggestion bar leave visible, on iPhone too, where only the browser's visual viewport reports that room: dialogs rise from the bottom edge on a phone, as sheets like the menus, and sit on the keyboard; the server panel's sheet does the same, and on a tablet the panel keeps clear of the keyboard that covers its badge; a form taller than the room left scrolls inside its sheet with its buttons pinned along the bottom; and the lock screen scrolls so the field being typed in and its button (Unlock, Find Backups) show together, the card keeping its one size. Before, Unlock, Connect and a dialog's OK could sit under the keyboard, and typing in a lower storage field pushed the panel's top off the screen. The passphrase fields' keyboard key reads Go and a dialog's reads Done, and the storage fields are no longer capitalised or autocorrected by a phone keyboard. A long press on the app's controls and chrome selects nothing and raises no callout, and the browser's grey tap highlight is off; the editor, the preview, every field and the server log stay selectable. Every control is at least 44 pixels and every field 16, the layout keeps clear of a notch and the home indicator, the tag remove glyph and the code copy button are always shown at full strength, and the lock card keeps one size in every state, as on a desktop, scrolling on a screen shorter than it. All of it applies only to touch screens: a desktop browser, at any window size, looks and works exactly as before.
- **Screenshots**: the README opens with the desktop app shown in turn, each picture in its own theme, font and layout, and Key Features with the phone view beside it; `docs/screenshots/` holds every picture full size, desktop, phone and tablet, all taken from a sample vault. Key Features now names what had shipped without a mention there: vault history, the server panel and update check, the editor's formatting menu and shortcuts, synchronized scrolling and the note text size.

### Fixed

- **Dependencies updated**: @fontsource/inter 5.3.1 → 5.3.2.
- **Saved theme on first paint**: since 2.8.0 the small script that puts the saved theme on the page before it first paints was blocked by LucID's own Content Security Policy. Its text had changed and the hash the policy allows had not, so a theme other than Dusk Ember could show the default for a moment on every load. Both copies of the policy, the response header and the page's own, allow the script's current hash again, and CI now fails a build whose inline scripts and policy hashes disagree (`npm run check:csp`).
- **Explorer toolbar in a full sidebar**: when the tree was longer than the sidebar had room for (a window 700 pixels tall or less, or the trash open beside a long tree), the sidebar squeezed the toolbar row from 44 to 8 pixels, cutting its buttons off at the top and bottom where no scrolling could reach them. The row now keeps its height and the tree scrolls instead.
- **Menu errors in the browser console**: every entry of a desktop right-click menu carried an inline style that LucID's own Content Security Policy refuses, so each menu opened logged one violation per entry and the style never applied. The attribute is gone and the menus look exactly as before.

---

## [2.23.0] - 2026-12-10

### Added

- **Off-site backup and restore**: the vault history lives on the same disk as the vault, so losing the host lost both. Every state the history records can now be copied, within seconds of the save, to a bucket the user already has on any S3-compatible storage (Cloudflare R2, AWS S3, Backblaze B2, Wasabi, MinIO, Garage), set with `BACKUP_S3_ENDPOINT`, `BACKUP_S3_BUCKET`, `BACKUP_S3_ACCESS_KEY_ID`, `BACKUP_S3_SECRET_ACCESS_KEY`, and optionally `BACKUP_S3_REGION` and `BACKUP_S3_PREFIX`. `install.sh` asks for them after the DuckDNS question, keeps them in `.env`, which is now readable only by its owner, and tests the bucket before LucID starts. The records go first and each state's manifest last, every upload is write-once and carries its MD5, only what changed is uploaded, and retention follows the history. Requests are signed with AWS Signature Version 4 in LucID's own code, with no new dependency. A `vault.json` in the bucket names the vault its backups belong to, so a second vault pointed at the same place is refused instead of mixed in. A bucket that refuses deletion, through a lock rule or a key that may not delete, keeps its old copies, which is what such a bucket is for. An unreachable bucket never affects saving: the copies catch up when it is back, and the server panel shows the last successful copy or the error. `install.sh --restore` rebuilds a vault on a new host from the bucket alone: it lists the states, checks every record against its hash, brings the whole history back and makes the chosen state live before LucID starts. `node server.js remote-check`, `remote-history` and `restore-remote [rev]` do the same by hand, and `install.sh --purge` never touches the bucket. An existing install picks the settings up from `docker-compose.yml`, which now passes them to the app, so run `install.sh` again to get the new compose file and the question.
- **Backups managed in the app**: connecting off-site storage took `install.sh` and a restart, and restoring a state took the command line with the app stopped. The server panel behind the cloud badge now has two controls beside Force sync in its top row, next to a status line such as "Off-site backup: up to date · lucid-backups on r2.cloudflarestorage.com", with the folder, who set it, the last copy and a failure's full wording in its tooltip. **Off-site storage** takes the same S3 settings (endpoint, bucket, access key ID, secret access key, region and folder); **Connect** has the server write, read back and remove a test object, and refuse a folder that holds another vault's backups, before it keeps the settings in `data/offsite.json`, readable only by its owner, and starts copying. A failure is one short line beside the buttons, such as "Access refused: check the access key ID and secret", and the provider's own wording goes to the request log. The keys are never sent back to the browser: a key field left empty keeps the key the server already holds, so changing the folder does not mean typing the secret again. Settings left in `data/offsite.env`, in the installer's `.env` format, fill the storage forms in the panel and on the lock screen, so connecting or finding the backups is one press, and the keys in that file stay on the server. **Disconnect** stops the copies and leaves the bucket as it is. Storage set in `.env` by the installer takes precedence, and is shown but not changed in the app. While copies are reaching the bucket, the cloud badge's outline carries the accent, and each time a copy lands the line is drawn around the cloud once (without the movement when the system asks for reduced motion). The server sends that status down the live stream when a tab connects and whenever it changes, so nothing polls for it. **Restore** lists every state on the server and in the bucket, newest first, with when it was saved to the second and how many notes and folders it holds, marking the current state and any that are only off-site; choosing one asks first, saves what the tab has not saved yet, records the vault as it is now so the restore can be undone, and makes the chosen state live, and every open tab receives it through the live stream. The starter vault from before a vault was set up is listed but never restored, here or with `node server.js restore`, since it would leave the server without an owner, and a new install that a backup is restored into neither records its own starter vault nor copies it to the bucket. On a brand-new install the lock screen offers **Restore from a backup instead**: it takes the storage settings, **Find Backups** lists the bucket's states, the one chosen is restored after every record is checked against its hash, and the card then asks for that vault's passphrase. All of it happens inside the first-run card, which keeps its size and never moves: the settings in two rows where the passphrase fields are, region and folder folded behind a chevron under them and above the button, the states in a list that scrolls inside, and progress and failures on the card's status line. Managing backups needs the vault's write key, checked as a save checks it. A vault not set up yet has no owner, so on a new install whoever reaches it first may connect storage and restore, as they may set it up. A download from the bucket that breaks off before it is complete says so.

### Changed

- **Node.js 24 or later**: `package.json` accepted Node 20 or later, and Node 20 has been end of life since April 2026. LucID now asks for 24, the LTS line its container image runs, so a manual installation on an unsupported runtime is told so by npm.

### Fixed

- **A new tab opens the note you had open**: the app never remembered which note was open, so every new tab, reload or browser restart opened the first note in the vault's list, which is the most recently created or imported note, whatever had been open before. The open note is now remembered in the browser, like the folders left expanded, and opened again. If that note has been deleted since, or the browser opens a different vault, the first note opens as before. Only the note's id is stored, which is random and describes nothing.
- **Documentation corrected**: the README now matches the app it describes. The single-note Markdown download was described as carrying a UTF-8 BOM, which it never did; the claim is gone. Trashed flags, encrypted like pinned flags, are listed as encrypted; timestamps are no longer said to "describe nothing"; the font sets carry the names the picker shows; the Content-Security-Policy is quoted with the one inline script it allows by hash. The Docker CLI example creates `data` first and runs as your own user, since a folder Docker creates is root-owned and the app (uid 1000) could not write to it. The Docker Compose example carries the app's log limits, which `docker-compose.yml` has had since 2.17.0, and says which files it needs beside it. `install.sh --branch NAME`, in the README's channel table, the installer's help and its comments, no longer promises an image for any branch: CI publishes `main` as `latest` and `dev` as `dev`, and another branch's image exists only if someone publishes it. The manual installation names Node.js 24 LTS, the fonts are credited, the recovery and audit notes no longer run together into one paragraph, and the roadmap's backup phase reads "in progress", since vault history and live sync shipped in 2.22.0. The footprint section is re-measured: the same 20-minute, 240-sample run now covers an instance at rest and one through a busy two-device session with off-site backup (530 saves, 1,058 live changes, 408 off-site copies), where the November figures were at rest only and predated the vault history.

---

## [2.22.0] - 2026-12-09

### Added

- **Vault history**: every save replaced the whole vault and nothing of the previous one was kept, apart from a `.corrupt-*` copy when the file failed to parse, so a save that was well-formed but wrong left nothing to go back to. Every state the vault has been in is now recorded under `data/backups/`: each note, folder and tag is stored once in `objects/`, named by the SHA-256 of its content, and each state is a small manifest in `manifests/` listing the objects it is made of, its revision, its parent, when it was written, and whether it came from a save, an import or a restore. A state costs only the records not already stored, and a save that changes nothing records no new state. `data/store.json` is unchanged and remains the live vault, in the format every earlier release reads, so a downgrade or a manual copy keeps working; the first start after upgrading records the existing vault as revision 1 without touching it, and a vault changed while the app was stopped is recorded the same way at the next start. Retention keeps the last 20 states, then the newest per hour for 48 hours, per day for 30 days and per week for 52 weeks, never the live state, and deletes a stored record as soon as no kept state needs it (`BACKUP_KEEP_RECENT`, `BACKUP_KEEP_HOURS`, `BACKUP_KEEP_DAYS`, `BACKUP_KEEP_WEEKS`; 0 switches a tier off). `node server.js history` lists the states and `node server.js restore <rev>` makes one live, after recording the vault it replaces, and refuses a state whose stored records no longer add up to what was recorded; restoring from inside the app is a later item. On by default with no setup, since it lives in the data mount every install already has; `BACKUP_DIR` moves it to another disk or mount, and `BACKUP_DIR=off` disables it. A history failure never blocks a save: it is reported as `history=failed` on the request log line, which the in-app server panel shows. Everything in it is the same ciphertext as the vault, and no endpoint serves it.
- **Live sync between tabs and devices**: a tab only learned what another tab or device had saved when it reloaded, or when its own next save was refused, so a note open in two places showed different text in each until one of them saved. Every unlocked, visible tab now holds one open connection to `GET /api/events` (Server-Sent Events, an ordinary HTTP response that stays open), and when a save lands the server sends every other open tab the change at once: only the records that changed, still ciphertext, from the state before the save to the state after it. Nothing polls. The tab decrypts just those records and merges them into what it holds, so a note being typed in receives a change to other lines of it in place, without moving the caret. A tab that connects, reconnects after sleep or a dropped network, or is shown again after being hidden names the state it holds, and gets the one change that brings it up to date, built from the vault history; when that state is no longer in the history it reads the whole vault instead. Hidden tabs and locked tabs hold no connection. The only thing sent on a timer is a comment line every 25 seconds while a connection is open, because reverse proxies close a connection that stays silent too long; Caddy streams the events as they are, and nginx is told not to buffer them (`X-Accel-Buffering: no`). The stream is unauthenticated like `GET /api/store` and carries the same ciphertext. If the vault behind an open tab is replaced by a different one, the tab says so and stops listening.

### Changed

- **A save re-encrypts only what changed**: every save re-encrypted every field of every record with a fresh IV, so every byte of the vault changed on every save, including notes nobody had touched, and nothing downstream could tell what had changed. The browser now keeps each record's ciphertext together with the plaintext it was made from, and sends it back unchanged while that plaintext is the same; only what changed is encrypted again, always with a fresh IV. Only fully encrypted records are reused, never the plaintext first-run seed, and the cache is replaced at unlock and wiped on lock. Saving an untouched vault now stores nothing new in the history, and editing one note stores that one note. The server can therefore tell which records a save changed, which for notes their plaintext `updatedAt` already showed.
- **A save sends only what changed**: every save uploaded the whole vault, so typing a word into one note sent every note, folder and tag again, about 8 KB for the two notes of a new vault and the whole of a large one. A save is now a change list sent with `PATCH /api/store`: the records that are new or changed, the ids of records that are gone, the order of a list when it changed, and the tag library when it changed. A one-note edit sends that note. It carries the same write token and the same `If-Match` as before, is refused with 412 when it was built on an older state, and cannot carry `If-Match: *`. An order that leaves out a record the writer did not know about never deletes it; only an explicit removal does. The first save of a new vault still sends the whole vault with `POST /api/store`, because it sets the vault's key metadata, which a change list cannot touch, and `POST` keeps working for pages loaded from an earlier release. The request log shows a change list as `notes=+1/-0 folders=+0/-0 tags=same`: records changed or added, and removed, per list.

### Fixed

- **Dependencies updated**: @firecrawl/anydoc-wasm 0.2.4 → 0.2.5, @fontsource/cascadia-code 5.3.0 → 5.3.1, @fontsource/geist 5.3.0 → 5.3.1, @fontsource/geist-mono 5.3.0 → 5.3.1, @fontsource/ibm-plex-mono 5.3.0 → 5.3.2, @fontsource/ibm-plex-sans 5.3.0 → 5.3.1, @fontsource/inconsolata 5.3.0 → 5.3.1, @fontsource/inter 5.3.0 → 5.3.1, @fontsource/jetbrains-mono 5.3.0 → 5.3.1, @fontsource/nunito 5.3.0 → 5.3.1, @fontsource/roboto-slab 5.3.0 → 5.3.1, @fontsource/source-code-pro 5.3.1 → 5.3.2, @fontsource/source-sans-3 5.3.1 → 5.3.2, @joplin/turndown-plugin-gfm 1.0.68 → 1.0.71, dompurify 3.4.17 → 3.5.1, marked 18.1.3 → 18.4.1.
- **Two tabs or devices no longer overwrite each other**: `POST /api/store` replaced the whole vault with whatever the browser sent, so a second tab, a second device, or a tab left open across a restore silently wrote its own older vault over every change made elsewhere since it last loaded. `GET /api/store` now returns an `ETag` naming the exact state, every save sends it back as `If-Match`, and a save built on an older state is refused with 412. The browser then fetches the current vault, decrypts it, merges it with its own changes record by record against the state both started from, and saves again, and a change arriving on the live stream is merged the same way: a change made on one side only is taken from that side, an edit wins over a delete, a folder changed on both sides keeps this tab's version, and tags added or removed on either side are added or removed. A note changed on both sides is merged field by field, and its text line by line against the text both sides started from, the way version control merges a file, so two people editing different lines of one note both keep their lines, and lines both added at the same place are all kept. Only where both changed the same lines differently does the note keep this tab's text and carry the other version with it, encrypted like the rest of the note, until someone chooses: a bar above the editor says the note was also changed in another tab or on another device and offers **Show the other version** (read-only, **Back to mine** returns), **Use the other version** and **Keep mine**. The choice travels with the note to every tab and device, and no second note is created. Text typed but not yet saved is taken in first, and the open note's text is patched in place rather than redrawn, so the caret stays where it was. A vault with a different key underneath (re-initialised, or a different vault restored) is never merged into: the save is refused and says so. A tab opened before the upgrade sends no `If-Match` and is refused with 428, which it shows as a sync error; reload it to save again.

---

## [2.21.1] - 2026-11-10

### Added

### Fixed

- The release image no longer ships the FOSSA CLI. The FOSSA step runs only on `main` and downloads its 148 MB binary into the build folder; `.dockerignore` did not exclude it, so `COPY . .` put it into every `latest` and version-tagged image. Those images were 721 MB on disk and 205 MB compressed, against 287 MB and 74 MB for `dev`.
- README footprint figures re-measured on 2.21.0.

---

## [2.21.0] - 2026-11-08

### Security

- **Imported HTML no longer makes the browser fetch anything**: an imported page kept its images as Markdown images, and opening the note made the browser request their addresses. The Content-Security-Policy stopped requests to other hosts, but paths on the LucID host itself were requested. An imported page is now parsed inertly (`DOMParser`: no script runs, nothing loads) and everything that could load something when the note is opened is removed before conversion: images, picture sources, video, audio, frames, objects, embeds, stylesheet links, SVG, canvas, image maps and forms. Every attribute is dropped except table spans and alignment, and links survive only as absolute `http(s)` or `mailto` addresses, which the browser follows on a click and never by itself.

### Added

- **PDF and PowerPoint import**: `.pdf` and `.pptx` files now import, converted to Markdown in the browser by [anydoc](https://github.com/firecrawl/anydoc) (WebAssembly, MIT) before the note is encrypted, like every import. The converter is 6.7 MB, served from your own host, and fetched only the first time a file that needs it is imported, never with the page. A PDF made of scanned pages has no text to extract and is skipped with that reason. Some PDFs need far more browser memory to convert than their size suggests: of six test PDFs, five peaked at about 0.3 GB for the whole browser and one, 508 KB, at about 1.7 GB. That memory is spent by the browser's JavaScript engine optimizing the converter's code, which a web page cannot switch off, and a browser short of it closes the tab; the next entry covers what LucID does then.
- **An import the browser tab did not survive is reported**: before each file is converted, its name and size are noted in the tab's session, and removed once it is done. If the browser closes the tab mid-conversion, reloading the tab reopens the vault and the import summary names the file, with **Choose files again…** for the rest. The conversion is not retried by itself, since the same file stops the tab the same way.

### Changed

- **Word and CSV import rebuilt on anydoc**, measured against real documents from the Govdocs1 corpus and European open-data portals:
  - `.doc` was never parsed: mammoth reads only `.docx`, so a `.doc` file fell through to its raw bytes and became a note of binary garbage, thousands of broken characters per file. It now converts like any Word document.
  - `.docx` tables were flattened into one paragraph per cell (a document with 11 tables and 69 rows imported with none), and images were inlined as base64, so a 2.5 MB file with 20 images became a 57 MB note. Tables now import as tables, and images are not embedded.
  - `.csv` was split on every comma and decoded as UTF-8 only, so semicolon-separated files, the usual format wherever the decimal separator is a comma, became a single column, and ISO-8859 text lost its accents. The separator and the encoding are now detected from the file itself, not from the browser's language.
- **Imports are saved file by file**: an import used to write the vault once, after the last file, so a tab that stopped on file 7 of 10 lost files 1 to 6 as well. Each note is now saved as soon as its file is converted.
- **Documents convert in a background worker**: Word, PowerPoint, PDF and CSV are converted in a Web Worker started for each file and closed when it answers, so the page stays responsive during an import and no file's conversion memory outlives that file. Converted in the page itself, the memory of one file's conversion stayed behind for the next.
- **HTML import keeps the page's text and nothing else**: the page title, all CSS and all JavaScript landed in the note as text, 76% and 81% of two test pages. They are removed now, with everything listed under Security, and tables convert through Joplin's GFM plugin for turndown. Preformatted text (`<pre>`) becomes a code block, so aligned columns stay aligned, and a code block keeps its language. The encoding is read the way a browser reads it: a byte-order mark, else the page's declared charset, else UTF-8, else windows-1252.
- **The import summary says why a file was skipped**: password-protected, scanned pages with no text, damaged or incomplete, too large or complex to convert, or the converter could not load. A Word file mammoth could not read used to be imported as its raw bytes instead.
- **Content-Security-Policy**: `script-src` adds `'wasm-unsafe-eval'`, which lets the page compile the converter's WebAssembly. It does not allow `eval()` or `new Function()`, and the allowed script sources are unchanged.

### Removed

- **mammoth**: replaced by anydoc for `.docx` and `.doc`. The page no longer loads its 405 KB on every visit.

### Fixed

- **Imported note titles no longer show Markdown**: a note's title comes from its first heading, and a heading written as `**Title**` appeared in the tree with its asterisks. Emphasis markers and escape backslashes are now left out of the title; the note itself is unchanged.

---

## [2.20.0] - 2026-11-07

### Security

- **Writing to a vault now requires its passphrase**: `POST /api/store` replaces the whole vault, and it accepted any well-formed request from anything that could reach the URL. The same-origin check stops browsers on other sites, not a script, which sends no `Origin` header, so one request carrying two empty lists through the reverse proxy emptied every note and folder; reproduced on a dev instance before the fix. The browser now derives a second key from the passphrase (PBKDF2 over the vault salt plus a fixed label, unrelated to the encryption key, non-extractable) and every write carries an HMAC-SHA256 token made with it. The server stores only the token's SHA-256 as `writeAuth`, answers any other write with 401 and leaves the file untouched, and no longer returns `writeAuth` when the vault is read. A new vault records its token on its first save. A vault from an earlier version records it on the first save after upgrading, from whoever makes that save, so open it and save once right away. If your own saves are then refused, delete `writeAuth` from `data/store.json` and save again; running an older image against the vault drops it the same way. A tab opened before the upgrade cannot save until it is reloaded, and a session saved by an older version asks for the passphrase once. Unlocking runs one extra PBKDF2 pass. Reading the encrypted vault is still not authenticated.

### Added

### Fixed

- **The Start here note described a footer badge that no longer exists**: its Shield line said the shield reports Web Crypto E2EE status and turns red without a Secure Context. That badge was removed in 2.6.0, when the shield moved into the Lock button to show the auto-lock state; the line was written after the removal, shipped in 2.12.0, and has been wrong in every release since. It now describes the shield as it is: armed, off with only the 60-minute ceiling, or red when the vault will lock within a minute. The seed note is written only into a new vault, so existing vaults keep their own copy.
- **A new vault keeps the `#ideas` tag the Start here note points to**: the starter vault ships `#guide`, `#markdown` and `#ideas`, the last attached to no note so the tag picker shows a switched-off tag from the first minute, and the Start here note tells the user to switch it on. Setting up the vault dropped it: the starter tag library was never carried into the app before the first save, which rebuilt the library from tags on notes alone. The library is now carried over, so a new vault keeps all three. Vaults created before this keep the tags they have.

---

## [2.19.0] - 2026-11-06

### Added

### Fixed

- **Vendored browser libraries updated**: DOMPurify 3.4.16 → 3.4.17, marked 18.0.14 → 18.1.3, mammoth 1.12.3 → 1.13.0, turndown 7.2.4 → 7.2.5; @fontsource/source-sans-3 and @fontsource/source-code-pro 5.3.0 → 5.3.1 (font files unchanged).
- **Server dependency updated**: express 5.2.1 → 5.3.0, which carries body-parser 2.4.0 and qs 6.17.1 and clears the three advisories `npm audit` reported against 2.18.1.

---

## [2.18.1] - 2026-09-24

### Added

### Fixed

- **Vendored browser libraries updated**: DOMPurify 3.4.14 → 3.4.16, marked 18.0.11 → 18.0.14, mammoth 1.12.2 → 1.12.3.

---

## [2.18.0] - 2026-09-02

### Added

- **Import summary popover**: the moment an import finishes, a popover on the footer's import glyph lists every file with its outcome: imported, or skipped with the reason on hover (unsupported file type, empty, unreadable; skipped files were previously counted but never shown). From the same popover the whole batch can be moved to any live folder or into a folder created on the spot, for the case where the right destination was noticed one drop too late. It obeys the same rule as every menu: the next click anywhere else dismisses it, and a fully successful import fades on its own after 8 seconds unless the pointer is over it (reading is not dismissing), so the user who was already standing in the right folder pays nothing. Each row carries its outcome glyph: authentic Iconsax `lin-tick-circle` for imported, `lin-slash` for skipped, a circle family kept distinct from the app's square control glyphs. When anything was skipped, a `lin-refresh-2` "Choose files again…" action reopens the file chooser for a fresh pick.

- **In-app server panel**: clicking the footer's cloud badge opens a floating panel anchored on it, a context-menu family member like every other panel (no backdrop, dismissed by the next click anywhere else), showing the server's live request log: the same metadata-only lines `docker logs` shows, held in a 300-line in-memory ring on the server and served at `/api/log`, polled every 2 seconds while open (the poll excludes itself from the log it reads). Self-hosters can now answer "did my write land, when, and what did the server say" without shelling into the host. The manual sync is a Force sync control in the panel's top corner, wearing `lin-cloud-change`, and leaves the panel open so the write it forces appears in the log being watched: as a flush it is nearly obsolete (typing debounces, structural operations save instantly, lock and unload drain, `Ctrl+S` remains), but it stays as the only retry lever after a failed write, since the design has no automatic retry. Mounting the Docker socket to read the real log was rejected for the same reason it always has been.

### Fixed

- **Ciphertext could leak into the tag library and multiply**: a vault write that fired while the in-memory vault still held ciphertext, in the window between deriving the key and finishing decryption on unlock, encrypted already-encrypted strings a second time. Notes recover on the next save (they are rebuilt from plaintext every time), but the tag library is a union that never forgets, so `ENC:…` "tags" accumulated, each unlock adding a layer. The vault now carries an explicit plaintext invariant: `saveStore` refuses, loudly, unless decryption has completed since the last time ciphertext entered memory, and on every entry any remaining `ENC:`-prefixed tag remnants are purged from the library and from notes and the repair saved.
- **Emptying the trash now closes the trash panel**: an emptied panel had nothing left to show or act on, yet stayed open until the user clicked elsewhere.
- **No horizontal scrollbar in the trash panel**: a long folder or note name widened the panel's rows and, with only vertical overflow declared, forced a horizontal bar; the panel now clips sideways exactly as the sidebar tree does.
- **Icon and label never disagree on a state**: four rules straddled the stylesheet's two state models (content rows brighten to `--text-primary` on hover/active; controls take `--accent`) and painted an icon one colour and its label another. The trash row's glyph went accent while its text went primary; the view tabs used the row model on hover and the control model when active; the folder caret stayed muted while its row brightened; the import button's glyph went accent while importing and its label did not. Each now follows its own family: trash glyph and text together, view-tab hover in accent like its active state and the pills beside it, caret inheriting its row's colour once the row is hovered or active, importing label matching its glyph. Verified from computed colours with the theme's colour transitions settled; identical in all eight themes, since every theme block sets tokens only.
- **The import button no longer breaches the footer card at the narrowest sidebar**: the comfort cluster plus the labelled import button need 14.25rem of card width, and at the sidebar's 15rem floor the card offers 13.5rem, so the button pushed 0.75rem into the card's border. The footer is now a size container and the import button sheds its text label below the fitting width, becoming icon-only exactly like the Lock button that never had the problem; the label returns as soon as there is room.
- **Comfort-row glyphs no longer drift when the sidebar is resized**: the footer's top row laid its buttons directly on `space-between`, so dragging the divider redistributed the new width between every glyph, while the actions row below (two clusters with fixed gaps inside) held still. The comfort buttons now sit in a left cluster mirroring the actions row's shape: resizing stretches only the void between the cluster and the import corner.
- **Mutations render first, the vault write follows**: every structural operation (delete, restore, rename, move, tag, pin, create) re-encrypted the entire vault, uploaded it whole, waited for the server to fsync, and only then redrew the tree. Deleting a handful of folders in quick succession left them all on screen until their round-trips returned, and the concurrent whole-vault uploads throttled each other (measured: three simultaneous 440 KB writes stretching to 30-43 s on a slow link). The tree now redraws from memory in the same frame as the click, and writes go through a coalescer: one in flight, at most one queued, so a burst of twenty operations costs two vault writes carrying the end state instead of twenty racing ones. The cloud badge remains the truth of persistence, exactly as it already was for typing; locking, hiding the tab and leaving the page drain any write still flying before proceeding, and the leave-warning now covers in-flight writes, not only the editor debounce.
- **Import no longer reports success when the vault write failed**: the batch save's outcome was swallowed, so the glyph could announce "Imported 3 Notes" while the sync badge showed the write had failed and the notes existed only in memory. The save now reports its result; a failed write shows an error state instead of a success label, and the red sync badge carries the failure as it always has.

---

## [2.17.0] - 2026-08-27

### Added

- **Server request log**: the server now prints one line per API request to stdout: timestamp, method, path, status, duration, and for a vault write the note/folder/tag counts, the newest `updatedAt` and the body size. Nothing encrypted is ever read: counts and timestamps are the fields the vault deliberately stores in clear. Until now the server printed a single startup line, so a report of "my changes were gone when I came back" could not be traced to a client that never wrote, a server that refused, or a write that carried older content than the one before it. The bundled `docker-compose.yml` caps the log at 3 × 10 MB.

### Fixed

- **Locking and unlocking in the same tab rewound the vault, then overwrote the server with the rewind**: the ciphertext vault fetched at page load was kept as the copy to decrypt on unlock, and nothing ever refreshed it. Every save this tab made went to the server correctly, but the moment the vault was locked (by the Lock button or the idle auto-lock) and unlocked again without a reload, the page-load copy was decrypted back into memory: every note, edit, folder and tag since the page was opened vanished from the screen. The next autosave then wrote that stale vault over the server, making the loss permanent. Anyone who kept the tab open across an idle auto-lock hit this on every unlock; a reload or a fresh tab masked it, which is why it looked like a browser or connection problem. In a tab that had just initialised the vault the stale copy was still the plaintext seed, so there the unlock failed with "Authentication error" instead. Unlock now re-reads the vault from the server before decrypting (if the server cannot be reached the lock screen says so and nothing is unlocked) the lock routine discards the snapshot, and every successful save refreshes it. Present in every 2.x release.

---

## [2.16.0] - 2026-08-18

### Added

### Fixed

- **PDF Export Filename**: Print/Save-as-PDF now uses the active note's title (≤30 characters, filesystem-safe) as the suggested filename instead of the static `LucID.pdf` for every export.

---

## [2.15.0] - 2026-08-14

### Added

- **Multi-Format In-Browser Document & File Import Engine**: Added client-side parsing and Markdown conversion for `.md`, `.txt`, `.markdown`, `.docx`, `.doc`, `.html`, `.htm`, `.xml`, `.csv`, and `.json` files using vendored `turndown` (v7.2.4) and `mammoth` (v1.12.1) libraries. Converts documents 100% in browser RAM prior to client-side AES-256-GCM vault encryption.
- **Authentic Iconsax Linear Vector Import Glyphs**: Downloaded and registered `lin-document-upload.svg`, `lin-document-cloud.svg`, `lin-document-1.svg`, and `lin-document-sketch.svg` for dynamic import state transitions (`idle` → `importing` → `success` / `error`).
- **Footer Card Import Placement**: Formatted `#btn-import-drop` as a `.lock-action-btn` element positioned in `.footer-top-right-corner` of `.e2ee-card` directly above the Lock button.

### Changed

- **Documentation & Dependency Manifest Refresh**: Updated `README.md` to document the 10-format in-browser document import engine, added `turndown` (v7.2.4) and `mammoth` (v1.12.1) to the vendored browser dependencies manifest table, updated Phase 3 roadmap milestones, and credited library maintainers in Acknowledgments.
- **Footer Control Micro-Animations & Visual Identity**: Refined `#btn-import-drop` as a receptive dashed dropzone target and `#btn-lock-vault` as a solid security posture action in `styles.css`, eliminating container box hover scaling while animating inner glyph icons.

### Fixed

- **File Import Filtering**: Added `.json` to `#file-import-input` `accept` filter attribute in `index.html` to allow native OS file dialog selection of JSON files.
- **Touch Target Accessibility**: Expanded `.btn-tag-add` target size from 20px to 24px (1.5rem) in `styles.css` to satisfy WCAG 2.2 AA target size minimum requirements.
- **Accessibility Parity**: Aligned `aria-label` with `title` on `#btn-fontsize` to include operational click region instructions for screen reader users.
- **Runtime Indicator Accessibility**: Harmonized `#runtime-indicator` with `#save-indicator` by adding `aria-live="polite"` and a `visually-hidden` text node for live connection status announcements.
- **Design System Token Architecture**: Replaced hardcoded `0.625rem` literals in `.e2ee-card` with canonical `--space-sm` and `--radius-md` design tokens in `styles.css`.
- **Stylesheet Consolidation**: Merged redundant consecutive CSS selector blocks for status badges and lock status components in `styles.css`.
- **Editor Accessibility**: Added explicit `aria-label="Markdown note editor"` to `#markdown-textarea` for WCAG 2.1 AA screen reader accessibility compliance.
- **Accessibility & Semantic Markup**: Refactored clickable status indicators (`#save-indicator`, `#runtime-indicator`) from non-semantic `div` tags to native `button` elements.
- **Stylesheet Hygiene**: Removed obsolete unreferenced `.import-row` and `.import-confinement-card` CSS rules from `styles.css`.
- **Stylesheet Utility Architecture**: Consolidated scattered element-scoped visibility rules into a single global `.hidden` utility declaration in `styles.css`.
- **Import Button Drag-and-Drop State Styling**: Fixed missing `.import-action-btn` CSS class on `#btn-import-drop` button in `index.html`, ensuring drag-over, importing, and error state highlight styles trigger properly during file drop operations.
- **Cryptographic Serialization Stack Overflow**: Replaced spread-argument `String.fromCharCode(...payload)` with 32 KB chunked `bytesToBase64` serialization in `encryptText()`, preventing `RangeError: Maximum call stack size exceeded` when encrypting files or imports larger than ~64 KB into the vault.
- **Import Engine State & Pipeline Alignment**: Replaced non-existent `persistStore()` with standard `saveStore()` vault persistence pipeline, populated `state.decryptedTitleCache`, and assigned default live target folder (`ensureLiveFolderId()`).
- **Import UI State & Vector Icons**: Added checkmark path to `documentDone` vector SVG icon, added `isImportingInProgress` re-entrancy lock, prevented synthetic click propagation from drop events, and added window-level drag/drop guards to prevent browser tab file navigation.

---

## [2.14.0] - 2026-08-13

### Added

- **Pure CSS Logo Animations**: Added subtle vertical breathe float with gold glow pulse for the onboarding screen, and gentle horizontal sway with lateral tilt shift for the vault lock screen, with full `prefers-reduced-motion` accessibility support.

### Fixed

---

## [2.13.1] - 2026-08-09

### Added

### Fixed

- **Installer Syntax Fix**: Resolved `syntax error near unexpected token fi` in `install.sh` DuckDNS onboarding block.

---

## [2.13.0] - 2026-08-09

### Added

### Fixed

- **Installer Pipe Fix (`curl ... | bash`)**: Removed global `exec < /dev/tty` redirection from top of `install.sh` which caused premature stdin pipe closure (`curl: (23)`). Redirected stdin from `/dev/tty` specifically on interactive DuckDNS onboarding prompts instead.

---

## [2.12.0] - 2026-08-09

### Added

- **GitHub Sponsor Configuration**: Added `.github/FUNDING.yml` (`github: [Arelius-D]`) to enable the GitHub Sponsor button on the repository.
- **Editor Context Menu & Formatting Shortcuts**: Added right-click context menu and keyboard shortcuts (`Ctrl/Cmd` + `B`/`I`/`U`/`K`) to the Markdown editor. Includes 16 upstream and derived Iconsax Linear icons (`lin-text-bold`, `lin-text-italic`, `lin-text-underline`, `lin-text-strikethrough`, `lin-smallcaps`, `lin-link`, `lin-code`, `lin-document-code`, `lin-quote-down-square`, `lin-grid-2`, `lin-minus`, `lin-task`, `lin-clipboard-tick`, `lin-eraser-1`, `lin-scissor-2`, `lin-document-copy`, `lin-document`) for single-click formatting, heading cycling, table templates, lists, cut/copy/paste, and format stripping.

### Fixed

- **Seed Note Accuracy**: Updated initial `Start here` seed note in `server.js` to accurately reflect 8 OKLCH themes, 8 self-hosted font sets, and font size scaling controls.

---

## [2.11.0] - 2026-08-08

### Added

- **Bi-Directional Synchronized Scrolling & Cursor Following**: Added real-time proportional scroll syncing between the Markdown Editor (`#markdown-textarea`) and HTML Preview (`#markdown-preview`) in Split View mode with re-entrant loop protection guards and smooth cursor line auto-tracking.

### Fixed

---

## [2.10.0] - 2026-08-08

### Added

- **4 New Distinct Font Sets**: Expanded LucID's typography options with 4 locally-vendored, visually distinct font archetypes (100% offline self-hosted under SIL OFL 1.1):
  - **Meslo / Inconsolata Terminal**: Full CLI / Powerlevel10k prompt monospace aesthetic.
  - **Cascadia Code**: Modern Windows Terminal style with programming ligatures.
  - **Nunito (Soft Rounded)**: Friendly, curved humanist sans-serif.
  - **Roboto Slab (Industrial)**: Heavy block-serif headers for technical documentation.
- **Interactive Font Size Stepper (`lin-computing`)**: Added a dual-zone diagonal stepper button (`lin-computing.svg`) in the sidebar footer next to the font family picker. Clicking the top-left corner (`-`) or bottom-right corner (`+`) steps through 4 relational `rem` size presets (`0.8125rem`, `0.9375rem`, `1.125rem`, `1.3125rem`) with automatic `localStorage` persistence and live toast feedback.

### Fixed

- **Dynamic Context & Font Menu Positioning**: Replaced hardcoded 200px menu offset in `showTreeContextMenu` (`app.js`) with dynamic DOM measurement (`offsetWidth` / `offsetHeight`). Popup menus anchored in the sidebar footer (such as the 8-item Fontset picker and Tag membership menu) now measure their live rendered height and automatically open upward when near the bottom screen edge, eliminating menu clipping across all viewports.

---

## [2.9.0] - 2026-08-08

### Added

### Fixed

- `install.sh` DuckDNS Onboarding: simplified prompt to enter subdomain (automatically appends `.duckdns.org` or strips duplicated domain suffixes), added explicit newline padding so tokens do not bleed into subsequent configuration lines, added Caddy TLS Let's Encrypt rate-limit audit (`[TLS]`), and ensured primary HTTPS URL is always displayed in the final summary banner.
- `install.sh` purge: pre-cache `sudo` credentials (`sudo -v`) before the teardown block so the password prompt no longer breaks inline `[TEARDOWN]…[OK]` output formatting.

---

## [2.8.0] - 2026-08-07

### Added

- **Single note Markdown download (.md)**: added a download action button (`btn-download`) in the center toolbar beside the Print button using `lin-document-download.svg`. Added **Download** and **Print** directly into the note right-click context menu across all tree views with clean, concise menu labels.
- **Folder batch .zip export**: added client-side zero-dependency `.zip` file generator (`createZipBlob`) and **Download (.zip)** action to folder right-click context menus using `lin-box.svg`, allowing instant batch download of all notes within any folder.

### Changed

- **Unify note icon family (`lin-document-*`)**: aligned all note creation and removal actions to the authentic `lin-document-*` family. Created `lin-document-add.svg` (plus sign `+`) for note creation (`#btn-new-note` and `ICONS.noteAdd`) and `lin-document-minus.svg` (minus dash `-`) for note removal (`ICONS.noteRemove`), maintaining identical container geometry across all note actions.
- **Centralize SVG stroke rules in CSS**: moved default stroke properties (`stroke-width: 1.5`, `stroke-linecap: round`, `stroke-linejoin: round`, `stroke-miterlimit: 10`) under `.icon-svg` in `styles.css`, stripping 87 lines of redundant inline attributes across all 24 `<svg>` tags in `index.html` (INC-46).
- **Streamline flyout sub-menus**: updated `.context-menu.sub-context-menu` CSS specificity to `min-width: max-content` and updated `app.js` positioning to auto-fit flyout sub-menus tightly to text labels. Simplified Catppuccin theme parent label to "Catppuccin" and removed redundant sub-menu icons.
- **Open Graph & Twitter social card meta tags**: added `og:title`, `og:description`, `og:image`, and Twitter card metadata to `index.html` `<head>` for rich link previews when sharing the web app URL.

### Documentation

- **Align README features and release milestones with v2.8.0**: updated `README.md` to document single-note Markdown export, folder batch ZIP export, Open Graph tags, and Phase 3 release milestones.

---

## [2.7.0] - 2026-08-06

### Added

- **Five standalone OKLCH theme presets**: added **Dracula** (`dracula-official`) and **Catppuccin Palette** (**Latte** `catppuccin-latte`, **Frappé** `catppuccin-frappe`, **Macchiato** `catppuccin-macchiato`, **Mocha** `catppuccin-mocha`). Each theme is declared via 30 standalone OKLCH design tokens with zero component logic changes. Paired with authentic Iconsax Linear icons (`lin-ghost.svg`, `lin-pet.svg`) vendored in `public/icons/` and inlined into `app.js`. All themes feature dynamic theme-adaptive scrollbar rules (`var(--scrollbar-thumb)`).
- **Nested Catppuccin Sub-Menu Popover**: grouped the 4 Catppuccin theme flavors into a side-by-side hover flyout sub-menu (`Catppuccin Palette`), keeping the main theme picker menu compact and preventing vertical list clipping across browser viewports.

---

## [2.6.0] - 2026-08-04

### Added

- **Print the note, not the application**: a printer button beside the view tabs prints the rendered note (no sidebars, no toolbars, no footer) and the browser's own dialog gives Save-as-PDF for free. It always prints the preview, whichever view mode is on screen (including Editor mode, where the raw markdown would otherwise have printed above the rendered note) and forces ink-on-paper colour so neither theme prints its background. Code blocks, quotes, tables and images avoid breaking across pages. No library, no new dependency, nothing added to the CSP.
- **Search reaches inside your notes**: it matched titles and tags only, while the note bodies sat decrypted in memory a line away. Typing now finds notes by their contents too, at no cost: the text was already there; search simply never looked at it.
- **Search is its own view**: while you are typing, the pane shows one flat list of matches, no folder headers, no tag groups, no pinned scaffolding to read around, and no folders sitting there looking empty because their notes did not match. Close the search and your previous view comes back exactly as it was; the mode was never changed. Behaves the same from all three views.
- **Copy button on code blocks**: hover a fenced block in the preview and a copy control appears in its corner; it confirms with a tick and steps back out of the way. Nothing is printed with the page, and the button is built from the app's own icons after sanitising, so note content never becomes markup.
- **Focus mode**: the maximise button puts LucID into real fullscreen (no tab strip, no bookmarks bar, no OS chrome) with both side panes out of the way, so the note is the only thing on the display. Escape leaves, and the button follows the browser's own fullscreen state rather than assuming, so it can never claim focus mode while you are out of it.

### Changed

- **The lock button reports the vault's posture instead of a badge repeating a promise**: a shield sat beside it announcing *E2EE Active · AES-256-GCM*, and that claim could not be false where it lived: reaching the app at all requires deriving a key, which is impossible without Web Crypto, so the badge's error state was unreachable and its `role="status"` announced a value with one possible value. What actually varies while you are inside is how long the key will sit in memory, and nothing showed it. The lock button now carries that in its own glyph, from Iconsax's shield family so one silhouette changes only its mark: a keyhole when auto-lock is armed, an empty shield when it is switched off and only the 60-minute ceiling remains, and an X when eviction is under a minute away, so being thrown out mid-sentence stops being a surprise. The tooltip names the algorithm and the real timeout. The honest report of missing Web Crypto stays on the lock screen, where it blocks entry rather than decorating a footer.
- **The lock button stops out-shouting the whole page on hover**: it was the only footer control with a resting border, and hover lit that entire border accent, the largest, brightest outline on screen, for a hover, louder than any *active* state anywhere else. It now tints its surface and shifts colour like every other control, and keeps its neutral border as what it is: the resting mark of the one action among indicators.
- **Auto-lock accepts a duration under a minute**, which the stored value could not represent before: it was read with `parseInt`, so anything smaller floored to zero and silently meant Off.
- **Menus stop hiding what they mark**: the theme, font and auto-lock menus replaced the current entry's icon with a tick, so the active theme lost its own glyph: Amber Hour showed a tick instead of its sun-through-fog. Themes now keep their glyphs (sun, sun-through-fog, moon) and are listed light to dark; the font list marks the chosen set and leaves the rest clean; the auto-lock list marks the chosen duration with a watch-status glyph where it previously marked nothing. Menu glyphs were also sized to match the blank marker, so a menu with icons no longer sits taller than one without.
- **Pane toggles say which side and which state**: `lin-grid-4`'s off-centre line marks the side the pane occupies, and each pane's hidden state is its shown state turned 180 degrees, so showing and hiding can never be mistaken for one another, and the left and right pairs are mirror images. The split tab does the same with `lin-grid-9` (upright for two columns, turned for two rows, so the icon *is* the layout it produces) and shows `lin-grid-3` when the split is not the active view. The theme button is now a colour filter rather than a paint brush, and auto-lock is a watch rather than an hourglass.

### Fixed

- **A new vault opened collapsed if you had used LucID before**: the remembered open-folder list is stored per browser, not per vault, so a browser that had opened earlier vaults carried ids that no longer existed, and the "first run opens everything" rule only fired when there was no saved list at all. Ids that do not belong to the vault being opened are now ignored, and if none of the saved ids belong to it, it is treated as a first run and opens. Genuine collapse choices are untouched.
- **The band lines up now**: the content area draws a top edge (the same hairline, same token, as the folder tree's indent guide) and the pieces around it were measured against it rather than guessed. They were badly out of step: the view tabs had ONE pixel of air above that edge while the print and focus buttons in the same band had eleven, and the explorer pills sat eighteen pixels below it. Now nine above the edge for the tabs, eleven for the buttons, twelve below for the pills, so the band reads as a single row. The side panels keep blending into their own surfaces, only the centre closes its band with a line, because that is the edge the content sits under. The line costs no layout height and is not printed.
- **The split divider drew two lines**: a 0.375rem handle with a hairline on both edges read as an object sitting between the panes rather than the seam where they meet. One line now, in both orientations.
- **A refused passphrase now looks refused**: it cleared the field and shook it and that was all, so the only signal was motion, blink and you missed it, and with reduced motion switched on there was no shake to miss. The edge turns danger for exactly as long as the shake plays: colour says what happened, motion says that it happened, and neither survives into the next attempt. It is the same single line focus and validation use, never an extra ring, and there is no fill because the box is empty by then. The hold is read from the same token that drives the shake, so the two cannot drift, and it runs on a timer rather than `animationend`, which never fires with reduced motion, and never fires in a throttled background tab either.
- **A passphrase field draws ONE line, whatever is happening to it**: clicking one drew three concentric rings for a single fact, the edge recoloured to accent, a ring hugged that edge, and the app-wide keyboard-focus outline sat outside both. It looked like a double border because it *was* a double border, on both the first-run and the locked screens, and it hit mouse users too: browsers match `:focus-visible` on text inputs regardless of how you got there. Focus now recolours the edge and does nothing else; state keeps that same line and wins while it lasts, so clicking into a mismatched field no longer trades the error colour away for a focus colour. The detached outline stays where it earns its place, buttons and tree rows, which have no caret and no edge of their own.
- **Setup fields stop competing for attention**: a mismatch used to paint BOTH passphrase boxes red (one problem shown twice, when the first field is only the reference and is never the thing that is wrong) while the focused box added an accent ring on top, so two colours argued over one control. A mismatch now marks the confirm field alone, a match still marks the pair, and when focus lands on a field that already carries a state the ring adopts that state's colour instead of the accent.
- **Auto-lock's `Off` was a half-truth**: a 60-minute ceiling fires whatever the soft timer says, so the entry now reads `Off (60 minutes)` in both the menu and the tooltip. A duration under a minute is also representable at last: the stored value was read with `parseInt`, which floored anything smaller to zero and silently meant Off.
- **An active view tab no longer crowds its container**: the centre toolbar padded its tab strip to a third of what the explorer's pill strip uses, so an active tab sat three pixels inside its border where an active pill sits five inside its own. Same component family, two different insets. Both are one step of padding plus a hairline now.
- The copy confirmation on code blocks uses the ticked square rather than the ticked circle, leaving the circle as what it is everywhere else: the selected marker in single-choice menus.

---

## [2.5.0] - 2026-08-03

### Added

### Changed

- **Lock-screen controls are proportionate to their card**: the passphrase field and the button were within a fifth of a rem of each other and nearly filled the card. Both now sit at a fixed 2.5rem with the gaps scaled to match, so the controls read as parts of the card rather than as the card's contents. The accent fill already makes the button the obvious action; it does not need to be bigger as well.
- **Empty folders stop pretending**: a folder with no notes shows no expand caret and no `0` badge, and keeps its closed glyph whatever its stored open state. Nothing about remembered state changed; there is simply nothing to paint until a note arrives.
- **The lock screen says each thing once**: it used to state "this vault is locked" four times over (heading, chip, paragraph, button) and "this is a passphrase field" up to five. What remains is a logo, one status line, the field, and the button. The line carries the state with its own glyph (*Set a passphrase to initialize your LucID*, *Vault locked*, or *Server unreachable*) the heading and the AES-256-GCM paragraph are gone, and the "cannot be recovered" warning now appears only on first run, where that choice is actually made.
- **Caps Lock warns inside the field**, opposite the reveal eye, instead of pushing a line into the card. There is no counterpart glyph for the off state: its absence is the off state. It also notices the key properly now: the old version only listened inside the field, so Caps Lock switched on *before* clicking into the box stayed silent until the first character was typed.
- **Server-unreachable state no longer offers a passphrase box**. Retry re-fetches the vault and never tested a passphrase, so the field, the eye and the footer are hidden and the only control is the one that does something. Its glyph is a stopped heartbeat, matching the runtime badge in the footer.

### Removed

- Three icon sources left without a consumer by this round's swaps: `lin-danger.svg`, `lin-arrow-up.svg` and the earlier checkbox pair. Every file in `public/icons/` has a consumer or is a documented derivation source.

### Fixed

- **A refused passphrase clears the field and shakes it**: one gesture, nothing else. No message line pushes into the card, no red edge sits on an empty box, and the cursor stays where you need it, because retyping is the only next step. The words *Wrong passphrase* remain in the page for screen readers, and with reduced motion switched on the visible line returns instead of the shake, since without motion a colour change alone would be the only signal.

- **One gate for the button and the Enter key**. Enter used to bypass the disabled button, which is why "Please enter a passphrase", "Please confirm your master passphrase" and "Passphrases do not match" existed at all. The button and Enter now share a single gate, so those three messages became unreachable and were deleted: the field glow and the button state already say it.
- **Glow on glow**: a matched field painted a coloured edge, a tinted fill *and* an outer ring, while focus painted its own edge and ring on top. The two channels are now separate (focus owns the ring, validation owns the edge and fill) so only the field you are actually in wears a ring.
- **The card no longer shifts under the cursor**: messages appear in a reserved row of fixed height instead of being inserted into the layout, which used to slide the button at the moment you clicked it.
- **Accessible names**: the dialog names itself with `aria-label` now that the heading is gone, and both passphrase fields carry explicit labels rather than relying on placeholder text alone.

---

## [2.4.0] - 2026-08-03

### Added

- **Tags are chosen, not retyped**: the note's right-click menu and the inspector's **+** now open one **Tags…** picker listing every tag in your vault with a toggle per row, on where the note carries it, off where the tag is available to apply. Click to flip; the menu stays open so tagging several at once costs one open. Typing is reserved for the single **New tag…** entry, so a typo can no longer silently mint a near-duplicate, and removing a tag never means typing it back from memory. Long lists scroll inside the menu.
- **Your tags are a library now**: a tag exists in the vault in its own right (encrypted like everything else), so taking it off its last note no longer destroys it: it stays in the picker, switched off, ready to re-apply months later. Renaming follows it; **Delete Tag** is the one action that removes a tag from every note *and* from the library.

### Changed

- **A first run that shows you the app**: a new vault now opens with *Getting Started* and *Personal*, a tag library of `guide`, `markdown` and `ideas` (that last one attached to nothing, so the tag toggles show both states immediately), and two notes. **Start here** is pinned and tours what is not guessable: the Split re-click that flips the layout, the three explorer views, tags as a vault-level library, what the trash actually does, and every footer control by name. **Markdown playground** exercises the renderer. The old welcome note explained encryption three times and the interface never; encryption is now one paragraph, framed by the consequence that matters when you host it yourself.
- **Task lists have their boxes back**: `marked` renders them as form inputs, which the sanitizer forbids in note content, so they had been silently reduced to plain bullets. They now render as themed boxes (ticked and empty) with no relaxation of the sanitizer.
- **One tag path, one tag rule**: every tag change in the app (picker, chip ×, new-tag prompt, global rename) now runs through a single mutation and a single normalizer (leading `#` stripped, whitespace collapsed, lowercased, capped at 32 characters). Two divergent add-tag implementations, which normalized in different orders, are gone.

### Removed

- Dead `activeTagFilter` state and the filter branch that read it, an unreachable stub; tag filtering is the tags view.

### Fixed

- **A deleted note could still be sitting in the editor**: if every remaining note was in the trash, unlocking or reloading selected one of them, the tree showed nothing while the centre pane loaded a deleted note in an editable state, where autosave would have written to it. Note selection now happens after decryption (the trashed flag is encrypted, so it cannot be read before), keeps your current note if it is still live, and the editor refuses a trashed note whatever route selected it. The read-only trash preview is unchanged. This also removes the phantom "New Note" that could appear when the last-open note had been deleted.
- **A new note could land where nothing shows it**: the toolbar's New Note filed into the active folder without checking it was live, so with that folder in the trash the note existed in the vault but appeared in no view, and creating a fresh folder did not adopt it; with no folders at all the button silently did nothing. Every creation path now resolves to a live folder, recreating *General* when none remains, and notes already stranded by this are re-homed on unlock.
- **The inspector's + button opened a menu that closed itself** in the same click (a missing propagation stop), and the context-menu engine had no height cap, so a long tag list would have run off the viewport.

---

## [2.3.0] - 2026-08-03

### Added

- **Third theme: Amber Hour (twilight)**, the in-between: mid-dark warm bronze (bg L≈0.40) with light text and the gold accent pulled between the two shipped themes. Same token names, zero component changes needed.
- **Theme picker in the footer**: the top-bar sun/moon toggle retires; a brush button joins the comfort controls (theme, font, auto-lock) and opens a menu like the auto-lock one: Dusk Ember (moon), Amber Hour (sun-fog), Warm Linen (sun), tick on the active choice. Same mechanism as the font picker: stored per browser, unknown values fall back to the default.
- **No more wrong-theme first paint**: a tiny hashed inline script stamps the stored theme on `<html>` before anything renders; the hash is carried in both the CSP header and its meta twin, so the strict `script-src 'self'` policy stays intact.
- **Sync and runtime badges are now buttons**: click the cloud to flush and sync now, click the activity badge to re-check server health immediately; the hover they always had finally points at something real. Keyboard-reachable (Enter/Space).

### Changed

- **License: MIT → AGPL-3.0-only** (from this release forward; all releases up to v2.2.0 remain MIT). LucID stays free to run, self-host and modify, but operating a modified LucID as a network service now requires publishing those modifications. LICENSE, package metadata and README updated; every vendored dependency (OFL fonts, BSD highlight.js, MIT marked/DOMPurify, MIT/ISC server deps) is AGPL-compatible. FOSSA license & dependency analysis added to CI (runs on pushes with the `FOSSA_API_KEY` secret).
- **Footer regrouped by purpose**: comfort controls (theme, font, auto-lock) in the top row; system row below with the GitHub link + sync + runtime cluster bottom-left and a security corner bottom-right (E2EE shield beside the Lock button that enforces it). The shield no longer paints a hover it can't honor.
- **One glyph scale in the footer**: the 0.9375rem override on the old autolock/fontset pair (a leftover balancing the deleted E2EE text line) is gone; every footer glyph renders at the family size.
- **The update pulse whispers now**: 4s slow breath at scale 1.04 on the system easing curve, instead of a 2s throb: awareness for a self-hosted install that may see it for days, not a rave.

### Fixed

- **One easing curve everywhere**: 15 transition declarations (footer Lock button, toolbar pills, view tabs, tree rows, modals, search) declared literal `ease` beside the motion-duration tokens; all now use the system's `--ease-standard` curve, so every hover and state change in the app moves with the same feel.
- **Dependabot no longer proposes runtime majors**: node major bumps in the Docker image are ignored by config: runtime majors are a deliberate LTS-day decision, not bot noise; patch/minor image updates still flow.

---

## [2.2.0] - 2026-08-03

### Added

- **Four locally-served font sets with an in-app picker**: Geist + Geist Mono (the new default), IBM Plex Sans + Plex Mono, Source Sans 3 + Source Code Pro, and Inter + JetBrains Mono, all vendored from @fontsource packages by `npm run vendor` into `public/vendor/fonts/` (latin subset, only the weights the UI uses - 412 KB for all four sets, and the browser downloads only the active one). A new footer button (Iconsax smallcaps glyph) opens the same picker pattern as the auto-lock timeout; the choice persists per browser like the theme and applies live with no reload. Google Fonts is gone entirely: the `<link>` tags are removed and `style-src`/`font-src` tighten to `'self'` in both the CSP header and meta - the app now makes zero third-party requests of any kind, completing genuine offline/air-gapped operation. Every set ships with its upstream OFL 1.1 license file, and Dependabot tracks font updates through the same devDependency pipeline as the vendored libraries.
- **A trash can, replacing hard deletion**: Delete Note and Delete Folder now move things to a trash row above the sidebar footer, with no confirmation dialog: the trash is the undo. Deleting a folder trashes the folder and its notes together. Clicking the row reveals the trash panel: right-click any item to restore it or delete it permanently, drag a note onto a live folder to restore it there, right-click the trash row to Empty Trash, or drag a live note onto the row to delete it, the counterpart of dragging out to restore. The can's lid opens while the panel is open and while a note hovers over it mid-drag (`lin-trash-open`, derived from `lin-trash` by rotating the lid about its hinge (Iconsax draws no open-trash glyph) path data unmodified), following the same closed/open glyph convention as folders. Selecting a trashed note previews it READ-ONLY in the center pane (the editor never loads it, so no edit path exists) letting notes be identified by content before restoring; the inspector follows (table of contents and metrics from the trashed content, tags shown without their remove controls). The user's own view mode is never touched by this: leaving the preview (by selecting any live note, choosing a view tab, or closing the trash) re-applies the exact prior mode including split orientation, because it was never overwritten. Restoring the previewed note opens it live in that mode. The permanent operations are the only ones behind the confirm modal, and emptying is manual only, nothing expires on a timer. Restore semantics: a note goes back to its own folder; if that folder is in the trash too, the folder comes back with it while the folder's OTHER trashed notes stay in the trash (each still remembers it, so restoring them later lands them back inside); if the folder was permanently deleted, the note lands in the first live folder, and if none exists LucID recreates General. Trash membership rides in the vault encrypted exactly like the pinned flag, so the server cannot see what you keep versus discard and the trash follows the vault across devices. This also removes 1.x behavior where deleting the last folder stranded its notes invisibly with a dangling folder reference, behind a dialog that promised a move to an "Uncategorized" folder that never existed.

### Fixed

- **CI boots the image it publishes**: a smoke test starts the freshly built image and fails the build unless `/health` and `/api/version` answer, catching a dependency major that installs cleanly but crashes at startup, a class of breakage nothing in the pipeline previously covered.
- **Documentation corrected**: SECURITY.md no longer describes record ids as timestamp-derived (they are randomly generated); the README architecture diagram shows the bundled Caddy proxying to `app:3000` on the compose network rather than the host loopback publish; GitHub Actions Dependabot updates raised from weekly to daily, matching the documented policy; the explanatory comments in dependabot.yml (whose rationale already lives in the README) are removed; and the README no longer claims GitHub-style alerts, the markdown engine does not support them natively and LucID ships no grammar bolt-ons around its dependencies, so `> [!NOTE]` renders as the plain blockquote it is (if `marked` ever gains alerts natively, they will simply start working).
- **The Content-Security-Policy is now sent as an HTTP header, so `frame-ancestors` actually applies**: the policy existed only as a `<meta>` tag, and browsers ignore `frame-ancestors` in a meta-delivered policy; no HTTP layer sent a CSP at all, so the anti-clickjacking directive the policy has advertised since 2.0.0 protected nothing and the app could be framed by any site. Verified before the fix by embedding the running app in an iframe: it loaded. The header is sent from `server.js` rather than the Caddyfile so every deployment shape carries it, including a bare `node server.js` and loopback-direct access that never passes through the reverse proxy. `X-Frame-Options: DENY` accompanies it for older browsers. The same iframe probe after the fix is refused.
- **`style-src 'unsafe-inline'` dropped from the policy**: nothing in the app needs it. There are no `<style>` blocks and no `style` attributes in the markup; DOMPurify strips `style` from rendered Markdown; and the remaining JavaScript styling writes CSSOM properties, which CSP does not gate. Removed from both the header and the meta tag, then exercised against the running app (both themes, modals with their backdrop blur, the inline search morph, pane resizing, code highlighting and Google Fonts) with zero CSP violations reported. The meta tag remains as defense in depth and is now byte-identical to the header.
- **package.json declares its metadata**: `license` (MIT, matching the LICENSE file), `private`, and an `engines` floor of node >= 20; package-lock.json mirrors the license and engines fields. An unsupported Node is now flagged at install time (EBADENGINE) for manual installs instead of surfacing as a runtime failure.
- **Expanded tag names no longer persist to disk in plaintext**: the tag tree's open/collapse state stored the tag names (user-authored content the vault encrypts at rest) in `localStorage`, where they survived lock, browser restarts and OS logins in clear. The open-tags set now lives in `sessionStorage`, dying with the tab like the unlock token, and any legacy plaintext copy is purged on load. Folder open-state is unaffected: folder ids are opaque by design and stay in `localStorage`.
- **Locking no longer discards an edit caught inside the autosave debounce**: typing and clicking Lock within the 500 ms window cleared the key first, so the pending save hit the fail-closed guard and the keystrokes silently vanished on next unlock. Lock now flushes the pending save before clearing the key (the same flush every other hazard path already had) and the guard itself now reports through the sync indicator instead of only the console.
- **An unreachable server no longer presents as first-run**: when the store failed to load, the lock screen fell back to "Initialize LucID" with a confirm field, over an existing vault. A new passphrase typed there would have re-keyed and emptied the vault on the next successful save. The lock screen now has an explicit unreachable mode: "Server unreachable", no unlock, no initialize, and the button becomes Retry.
- **Renaming a tag can no longer produce empty or duplicated tags**: input was validated before normalization, so "#" collapsed to an empty tag written onto every carrier, and renaming onto an existing tag left the note with the tag twice. Normalization now happens first (matching Add Tag) and the rewrite dedupes. All tag mutations now save immediately through one idiom instead of two.
- **Folder groups no longer clip their tail at ten or more notes**: the expand animation's height came from a hand formula that assumed 36px per row while the real row costs more; the height is now measured from the rendered list itself.
- **Sidebar resize floors match the stylesheet again**: the drag clamps still allowed 208px/180px while the CSS floors are 240px/192px (the 2.1.0 min-width raise missed the JavaScript side), so the stored preference could disagree with what was actually rendered.
- **API paths survive being opened as /index.html**: the path helper treated the document name as a mount prefix, producing `/index.html/api/...` and shoving the app into the unreachable flow. The document segment is now stripped.
- **The decrypted-title cache held ciphertext for the whole session**: it was primed during the initial store fetch, when every title is still encrypted, and never re-primed after unlocking with a passphrase; only the session-restore path refreshed it. Every list therefore fell back to the note object's own title on each render, so the cache was dead weight that looked alive. Unlocking now re-primes it from the decrypted notes.
- **Icon system purified toward authentic Iconsax Linear** (all sources saved in `public/icons/`): the pin family is now the receipt glyphs: `lin-receipt-text` for the pinned state (toolbar pill and row markers), `lin-receipt-add` / `lin-receipt-minus` on the Pin/Remove Pin menu action; the four sidebar/inspector toggle buttons use `lin-sidebar-left` / `lin-sidebar-right` panel glyphs instead of generic circle-arrows; the search field's hand-drawn magnifier is `lin-search-status` (mirroring the toggle's `lin-search-status-1`); and the theme toggle's filled Feather sun/moon are replaced by the authentic stroke `lin-sun-1` / `lin-moon`, removing the only filled shapes from the stroke-only UI. The Feather tag family is gone too: the tags-view pill is `lin-tag-2`, Add Tag is `lin-tag` (also the tag-tree row glyph), and Remove Tag is `lin-tag-cross` with its body rotated 45° to match the family tilt while the X strokes stay unrotated (a rotated X reads as a plus), same documented in-set derivation as the trash lid. The folders-view pill is now `lin-archive-book`, better matching a view that holds the folder/note tree with pin indicators. Note actions moved to the archive family: toolbar New Note is `lin-archive-tick`, New Note in Folder is `lin-archive-add`, Delete Note (and each row inside the trash panel) is `lin-archive-minus` (derived: family body + the add cross minus its vertical stroke). Every Rename action (folder, note, tag) is `lin-check` (a cursor-between-brackets glyph that reads as text editing) retiring the modified pencil everywhere; the Editor view tab is `lin-code-1` (the `>_` terminal square). Note rows in all tree views are `lin-document-code-2`, whose corner `<>` ties into the Editor tab's language. The tree caret is now the authentic pair `lin-arrow-right-1` (closed) / `lin-arrow-down` (open), swapped per state like the folder glyphs, retiring both the CSS rotation and the caret's stroke-2 outlier (the whole UI now strokes at 1.5). The search close button is `lin-search-zoom-out-1`, closing the search un-zooms it, mirroring the field's magnifier. The GitHub octocat in the footer stays by decision: it is the brand's mark, no icon set supplies one.
- **The prompt dialog no longer lies about its subject**: it was built for folders and reused everywhere: Add/Remove/Rename Tag and Rename Note all showed the folder-add icon and a "Folder Name" placeholder. The dialog now carries the matching icon and placeholder per action (tag, tag-cross, note, folder).
- **Hover states unified across the toolbar**: the folders/tags/pinned view pills now get the same accent color and icon scale on hover as the new-folder/new-note/search buttons, instead of a flat fill.
- **The trashcan is the trashcan, not the whole row**: hovering or dragging a note over Trash no longer fills the entire row: feedback is the glyph alone (accent + scale, lid opens on drag as before). The item counter badge is gone; the count said nothing worth a permanent spot in the footer.
- **The E2EE status is now a glyph, not a sentence**: the footer no longer prints "E2EE Active · AES-256-GCM" as permanent text. A shield-tick icon joins the sync/runtime badge family (same box, same hover, tooltip carrying the full detail, screen-reader text intact) and it can now say something other than "fine": when Web Crypto is unavailable over plain HTTP it turns danger-colored with "E2EE unavailable · needs HTTPS". One less line of screen noise; the footer reads as one clean control family.
- **Readable text on accent buttons in the light theme**: the modal's primary button, the unlock button, and the tag-add hover put near-white `--bg-base` text on the accent: invisible in Dusk Ember, where the two tokens coincide, but roughly 3:1 in Warm Linen, under WCAG AA. All three now use `--on-accent`, the token that existed for exactly this and that the matched-passphrase button already used.
- **Scrollbars are theme-adaptive in Firefox too**: the theming was webkit-only; `scrollbar-width` and `scrollbar-color` now carry the same tokens, so Firefox stops rendering default chrome.
- **The installer tells the truth about its own stack and cleans up only after itself**: the closing banner pointed users at `http://DOMAIN:58243` and a DDNS UI at `:8000`, both published on `127.0.0.1` by the compose file, so those URLs can never answer from outside, and opened firewall rules for the same two ports, holes that serve nothing. The banner now leads with the HTTPS URL and labels the two loopback services host-only; UFW gets exactly what Caddy's ingress needs: 80 and 443. Purge is scoped to LucID, it no longer runs a system-wide `docker system prune` or removes the shared `caddy` and `ddns-updater` base images that other stacks on the host may use; rules recorded by older installs are still cleaned through the rule ledger. The ledger itself now records only rules the install actually ADDED, an allowance that existed before LucID (the user's own web server, another stack) is never recorded and never removed, so purge restores the firewall to its exact pre-install state; with no ledger present, purge leaves the firewall alone entirely. Also removed: the emoji in the closing banner and a dead non-interactive check referencing a flag the argument parser never accepted.
- **The vault is owned by the installing user, detected, never guessed**: the installer reads the invoking user's uid and gid into `.env` (`LUCID_UID`/`LUCID_GID`) and the compose file runs the app container as exactly that user, so `data/store.json` is created with the user's own ownership and normal permissions. This replaces the previous `chmod 666` world-writable workaround that papered over uid mismatches. Existing installs upgraded from versions where the container wrote as uid 1000 get `data/` ownership realigned on the next installer run; manual `docker run` and bare `node server.js` users keep the image's built-in unprivileged `node` user exactly as before (the compose `user:` defaults to 1000:1000 when the variables are absent).

### Removed

- **The orphaned pre-2.1.0 favicon**: `public/favicon.png`, the 857 KB, 1024x1024 original whose 2.5 KB replacement 2.1.0 shipped, was still tracked, still copied into every Docker image, and still served to any client requesting the default `/favicon.png` URL, despite zero code references (proven by repo-wide grep before removal). The image loses 857 KB of dead weight and stale artwork can no longer be served from the root path.
- **Inert head residue in index.html**: the `http-equiv="Cache-Control"` meta, which browsers ignore (cache busting is the `?v=` version query), and two comment fossils addressed to a past editing conversation instead of to the code.
- **Orphaned icon sources**: `lin-close-circle.svg` and `lin-video-square.svg` (never consumed), plus `lin-note-add.svg`, `lin-arrow-circle-right.svg` and `lin-document-text.svg` (consumers replaced during the icon purification), all removed after proven zero references, the same sweep discipline that retired `lin-bookmark-2.svg` in 2.1.0. Every remaining file in `public/icons/` has a consumer or is a documented derivation source.

---

## [2.1.0] - 2026-08-02

### Added

- **Pin a note**: right-click any note and pin it. Pinned notes carry a marker on their row and appear together under a third explorer view alongside Folders and Tags. Only notes pin: a folder is a container, and pinning one would mean deciding whether its contents came with it. The pinned view is a flat list: there is no hierarchy among pinned notes and nothing to expand.
- **Pinned state is encrypted**: the flag rides in the vault so it follows you between devices, but it is encrypted rather than sent as a plain boolean. A bare `pinned: true` would travel in clear alongside `folderId` and hand the server the list of notes you consider most important, precisely the metadata the vault exists to hide. Vaults written before pinning existed have no such field and are treated as unpinned, so they open unchanged.
- **Drag a note onto a folder to move it**: notes in the folder tree are now draggable and folder headers are drop targets. The dragged row fades, the folder under the cursor fills with a new `--bg-drop` token, and the destination folder opens so the note is visible where it landed. The in-flight edit is flushed before the move, so a note dragged mid-typing keeps its text. Dropping a note on the folder it already lives in, or anywhere that is not a folder, is refused and the browser animates it back to where it came from. `state.dragNoteId` had been declared and unused since 1.4.1; it is now what it was always meant to be.
- **`--bg-drop` design token**: added to both themes at a value clear of `--bg-active`, because a drop target is hovered by definition and had to stay legible underneath the hover state. Tree items signal state through background fill, so the drop cue is a fill rather than a ring (rings in this system belong to inputs) and the text uses `--text-primary`, never accent, per the existing note that accent's lightness relative to the default icon inverts between themes.

### Documentation

- **Footprint figures re-measured on 2.0.0 code**: the README's numbers dated from 1.4.1. Re-sampled on the live host at 5-second intervals for 20 minutes, 240 samples. The application backend now registers 0.00% CPU across every sample, its cgroup memory falls from 22.27 to 14.10 MiB, and the whole stack drops from 38.67 to 31.26 MiB cgroup and 141.63 to 128.81 MB host RSS. The section now states outright that these are at-rest figures and explains why that is the number that matters, since encryption happens in the browser rather than on the server. Peak columns and compressed image sizes were added, and the stale claim that the application container carries no healthcheck was removed.
- **README claimed "instant fuzzy search across notes and tags"**: the search is a substring match over note titles and tag names. It is not fuzzy and it does not search note bodies. Corrected, and the third explorer view named on the same line.

### Changed

- **Node runtime moves from 22 to 24 (Krypton), the line that is Active LTS**: v22 entered maintenance on 2025-10-21. Dependabot proposed `node:25-alpine`, which would have been a downgrade in support rather than an upgrade: v25 is an odd-numbered Current line that reached end of life on 2026-06-01 and receives no further security patches, so the higher number carried less safety than the older pin it replaced. v24 is supported to 2028-04-30. v26 is deliberately not taken yet, it does not enter LTS until 2026-10-28 and is a Current line until then. The rule this project now follows is written into the Dockerfile: even-numbered majors only, and only once they are actually in LTS.
- **All GitHub Actions taken to their current majors**: `actions/checkout` v4 to v7, `docker/setup-qemu-action` and `docker/setup-buildx-action` v3 to v4, `docker/login-action` v3 to v4 (both occurrences), `docker/metadata-action` v5 to v6, `docker/build-push-action` v5 to v7. Dependabot had raised five of these; `metadata-action` it had missed entirely.
- **One right-click menu for a note, in every view**: the folder, tag and pinned views each built their own menu, so they drifted. They now share one builder and the items reflect the note's state rather than listing both halves of a toggle: a pinned note offers Remove Pin and nothing else, a note with no tags offers no Remove Tag. Manage Tags, which asked you to retype the whole comma-separated list to change one tag, is replaced by Add Tag and Remove Tag.
- **The explorer toolbar is one container of six icons**: the three view buttons and the three action buttons were separate pills with their own borders, padding and gap. Adding a third view made the labelled arrangement impossible (measured: three labelled buttons plus the actions pill need 362px of toolbar while even a 400px sidebar offers 340) so the labels are gone and the two pills are now one. The container spans the toolbar row, which makes its inset to the sidebar edge identical on the left and the right at every panel width; previously it was fixed-width and left-anchored, leaving a widening band of empty space as the sidebar grew. The container query that hid labels below 19.5rem is removed along with the labels it hid. Sidebar `min-width` rises from 13rem to 15rem: six icon buttons measure 205px of content and 13rem left only 184px of row, so the cluster clipped at the narrow end.

### Fixed

- **Branding restored to the agreed artwork**: `3de54c7` overwrote all three branding files by taking main's copies wholesale during a docs backport. Main carried a different render and a `logo.png` at 256px, against the 512px recorded when the derivation was first done. All three are regenerated from the master: `logo-source.png` bit-identical to the supplied original, `logo.png` at 512x512 and `favicon.png` at 48x48, each resampled once from the 1024 by Lanczos into lossless PNG with alpha preserved. `logo.png` lands at 123007 bytes, matching the size on record, so the pipeline reproduces the original derivation exactly.
- **Pressing Enter in a prompt dialog appeared not to close it**: the key handler called submit but never `preventDefault`, and closing the dialog restores focus to the control that opened it. The same Enter, or its key-repeat, then reached that control and reopened the dialog, indistinguishable from a dialog refusing to close. Clicking the button worked because no key event followed it. Enter and Escape now stop the event.
- **A newly created folder gave no sign of being created**: the folder was made active, but the active state for a folder header is a slight change in text colour and nothing else, so it was easy to miss among the others. Focus now moves onto the new row, which also means arrow-key navigation continues from there instead of the top of the tree.
- **The search field would not close by clicking away**: only the X, the toggle button and Escape closed it, so clicking anywhere else left the toolbar hidden behind a search box that was already finished with. Clicking outside the toolbar row now closes it, matching how the context menu already behaves.
- **Application healthcheck no longer spawns a Node runtime every minute**: the probe ran `node -e "require('http').request(...)"`, starting a complete Node process inside the container's cgroup once per interval. A sampled footprint audit measured the application's peak CPU at 14.28% against 0.04% for the same code before a healthcheck existed, the container was spending that CPU on monitoring itself. Replaced with a busybox `wget` probe against `/health`, which the `node:22-alpine` base already provides. The probe honours `PORT`.
- **Record IDs are random, not timestamps**: notes and folders created in the browser were given ids like `n-1785627677793`. Record ids are the one field the vault cannot encrypt, because the server has to address a record without reading it, so a timestamp id publishes the exact creation time of every note and folder in clear, which is the metadata the rest of the vault boundary exists to withhold. It also collides for two records created in the same millisecond. The client now mints 8 random bytes as hex, matching `server.js newId()`, which had already been fixed. Existing ids are untouched and keep working.
- **The pinned view was stale after an edit, a search, or a tag change**: four call sites still chose between exactly two renderers, a leftover from when Folders and Tags were the only views. In the pinned view each of them rendered the *tag* tree into a hidden container, so typing in the search box filtered nothing, editing a note left the old title on its row, and adding or removing a tag did not redraw. The three views are now one table at module scope and every one of those sites calls a single `renderExplorer()`, which also removes the duplicated show-hide logic that `renderAll()` and the mode toggle each carried their own copy of.
- **Arrow keys did nothing in the pinned view**: its rows are focusable, carry `role="treeitem"` and take part in roving tabindex, but the keyboard handler was attached to a hardcoded list of two containers and never included the third. It now reads the same table as everything else, so a view cannot be added with rows and no way to walk them.
- **Split-view button showed the wrong glyph on first paint**: the markup carried the side-by-side icon while the default view mode is top/bottom, so the button rendered one shape and was immediately overwritten with another. The markup now matches the icon the default mode injects, the same class of mismatch already fixed on the Pinned button.

### Removed

- Dead code found by reading each file end to end: `manageNoteTags()` (replaced by Add Tag / Remove Tag but never deleted), the `bookmark2` icon and the retired `lin-bookmark-2.svg` behind it, `.icon-spin` with its keyframes, `container-type: inline-size` left behind when the container query went, and the `check-icon` and `github-icon-svg` classes, which no stylesheet rule and no script ever referenced. `PIN_GLYPH` was a `let` from when it was still being chosen between two glyphs and is now `const`.
- The last JS-injected inline styles for layout: `#lock-error` (nine sites) and `#app` (four) set `style.display` directly, the pattern removed everywhere else under J-04, and the tag view's empty state carried `style="padding:1rem;text-align:center"`. All now use the `.hidden` class convention the rest of the app already used. The remaining `.style` writes are drag geometry and cursor state, which have to be computed.
- `.toc-container` matched nothing: the element it was written for is `<div id="toc-container" class="toc-list">`, so the rule setting `display: flex` and the gap between entries had never applied. Renamed to `.toc-list`.

---

## [2.0.0] - 2026-08-01

### Breaking

- **Vault format v2 (`schemaVersion: 2`)**: The store now carries a `schemaVersion` and a `kdf` block (`algo`, `iterations`, `salt`). Vaults written by 1.x cannot be read by 2.x. LucID has had no public installs, so no migration path is provided: 2.0.0 establishes the format.
- **Full-vault encryption**: Folder names and tags are now encrypted alongside note titles and bodies. Previously only titles and content were encrypted, leaving taxonomy and topic metadata readable on the server. Only non-descriptive record IDs, timestamps and the KDF parameters (which must be readable to derive the key) remain in clear.
- **Key derivation changed**: random per-vault salt and 600,000 PBKDF2 iterations (was a hardcoded shared salt at 100,000). Keys derived by 1.x will not open a 2.x vault.

### Security

- **Per-Vault Random Salt (was hardcoded)**: PBKDF2 used the constant salt `vaultnotes-e2ee-salt-v2` on every installation, so the same passphrase produced the same key on every LucID instance worldwide and one precomputed table could attack every vault. Each vault now generates a random 16-byte salt at initialization, stored in the vault (a salt is not secret; it exists to make derivation unique).
- **PBKDF2 Iterations 100,000 -> 600,000**: Raised to current OWASP guidance for PBKDF2-HMAC-SHA256, with the parameters now recorded in the vault so they can be raised again later without breaking existing vaults.
- **All User Content Encrypted**: Folder names and tags are encrypted at rest. Because AES-GCM ciphertext is non-deterministic, the vault is decrypted once into memory on unlock and re-encrypted at the save boundary; tags still group and filter correctly while never being stored in clear.
- **Encryption Fails Closed**: `encryptText()` now throws when no key is present instead of silently returning plaintext, so a missed guard can no longer write unencrypted notes while the UI claims E2EE.
- **Sanitized Markdown Rendering (XSS)**: Rendered note content is now passed through DOMPurify before insertion, with `<script>`, `<iframe>`, `<object>`, `<form>`, `<style>`, all `on*` event handlers, `style` attributes and `javascript:`/`data:` URLs stripped. Previously `marked.parse()` output was injected directly into the DOM, so note content could execute arbitrary JavaScript. Verified against 13 XSS payloads, none produced an executable node or attribute. The sanitizer fails closed: if the library is unavailable the content is escaped rather than rendered.
- **Content-Security-Policy**: Added a strict CSP (`script-src 'self'`, `object-src 'none'`, `frame-ancestors 'none'`, `base-uri 'none'`, `form-action 'none'`) as a second layer, so injected markup cannot execute even if sanitization were bypassed. `connect-src` is `'self' https://api.github.com`; the single allowed external origin exists for the update check and receives no vault data.
- **Master Passphrase No Longer Stored**: The raw passphrase was previously held in `sessionStorage` in plaintext and was readable by any script. It is now never persisted; the derived **non-extractable** `AES-GCM` CryptoKey is kept in IndexedDB (its key material cannot be read back by JavaScript), gated by a per-tab session token. Unlock-until-tab-closes behaviour is unchanged.
- **Cross-Origin Vault Access Closed**: Removed the wildcard `cors()` middleware, which sent `Access-Control-Allow-Origin: *` and allowed any website a user visited to read or overwrite their vault from the browser. Cross-origin access is now opt-in via the `CORS_ORIGIN` environment variable, and a same-origin guard rejects cross-site writes to `POST /api/store` with HTTP 403.
- **Third-Party CDNs Removed**: `marked`, `highlight.js`, and its themes were loaded from external CDNs (`marked` **unversioned** (always latest) and none with Subresource Integrity) allowing a compromised CDN to inject code into the app origin and defeat E2EE. All three are now vendored locally and version-pinned (DOMPurify 3.4.12, marked 12.0.2, highlight.js 11.11.1) under `public/vendor/`. The app no longer fetches executable code from third parties, which also enables offline/air-gapped use.
- **Service Ports Bound to Loopback**: `docker-compose.yml` published the app on `0.0.0.0:58243` (reachable over plain HTTP, bypassing Caddy TLS) and the DDNS updater UI (which handles the provider token) on `0.0.0.0:8000`. Both are now bound to `127.0.0.1`, making Caddy the sole ingress.

### Added

- Links surviving sanitization are automatically given `target="_blank"` and `rel="noopener noreferrer"`.
- `CORS_ORIGIN` environment variable for deployments that intentionally serve the UI from a different origin.

### Fixed

- **Decryption Failure No Longer Destroys Notes**: A failed decrypt returned the placeholder `[Locked Note]`, which was loaded into the editor and then re-encrypted over the note's real ciphertext by autosave: permanent, silent data loss. Decryption now throws, and any note that cannot be decrypted is shown read-only so its stored content is never overwritten.
- **Atomic Vault Writes**: The store was written in place with `writeFileSync`, so a crash, container stop, or full disk mid-write could truncate the entire vault. Writes now go to a temp file, are fsynced, then atomically renamed.
- **Save Failures No Longer Reported as Success**: Write errors were swallowed while the API still returned `ok`, so the UI showed "Synced" when nothing had been saved. Failed writes now return HTTP 500 and surface as a sync error.
- **Corrupt Store No Longer Replaced by Defaults**: An unparseable `store.json` caused the server to serve the default seed vault, which the client would then save back, destroying a recoverable file. The server now preserves a timestamped copy, returns `STORE_CORRUPT` (HTTP 500 on read, 409 on write) and refuses to overwrite.
- **Graceful Shutdown**: `SIGTERM`/`SIGINT` now close the server cleanly so an in-flight write is not truncated on container stop.

- **Edits no longer lost on note switch or tab close**: autosave was debounced 500 ms with no flush, and the timer resolved the target note *when it fired* rather than when it was scheduled, so switching notes inside that window silently discarded the previous note's text. The save is now bound to a specific note id, and is flushed before switching notes, when the tab is hidden, and on `pagehide`. If a save is still pending at `beforeunload` the browser asks for confirmation, since encryption and upload cannot complete synchronously there.
- **Unhandled errors are now visible**: added `error` and `unhandledrejection` handlers that surface failures in the save indicator. Async faults previously appeared only in the console, leaving a frozen or half-rendered UI with no signal to the user.
- **Decrypted titles evicted on delete**: `decryptedTitleCache` retained plaintext titles for notes that no longer exist.
- **Single source of truth for the default view mode**: `state.viewMode` and the startup fallback declared the default independently and could drift; both now derive from `DEFAULT_VIEW_MODE`.
- **Inline pixel styles removed from JS**: the empty-state and locked-note markup carried hardcoded `padding:40px`/`20px` inline styles that bypassed the spacing scale; they now use tokenised classes.
- **Accessible names on every control**: 23 buttons carried only a `title`, which screen readers announce inconsistently and touch users never see. All icon-only controls now have an `aria-label`; buttons with visible text were already correctly named.
- **Modals are real dialogs**: the prompt, confirm and lock screens now use `role="dialog"` + `aria-modal`, are labelled by their headings, trap Tab within the dialog, and restore focus to the control that opened them. The destructive confirm dialog can now be dismissed with Escape (previously only the prompt could).
- **Status changes are announced**: the save indicator, lock error and Caps Lock hint are live regions, so a failed save or a rejected passphrase is no longer silent to assistive technology. The passphrase field is linked to its error via `aria-describedby`.
- **Visible keyboard focus**: a `:focus-visible` outline in the accent colour now applies to all interactive controls, not just tree items. Mouse users see no change.
- **Malformed writes rejected**: `POST /api/store` replaces the entire vault, but validated only that the top-level fields were arrays: a half-built payload from a client bug could overwrite everything. Records must now be objects with a string `id`; a legitimately empty vault is still accepted.
- **Update indicator worked in no configuration, and claimed the build was current regardless**: found by auditing the running deployment. The tooltip was set to "Up to date" *before* the remote request was attempted and every failure path was swallowed by an empty `catch`, so the app asserted currency it had never checked. The request itself was blocked by this release's own `connect-src 'self'` policy. And the endpoint queried returned 404, because no GitHub Release has ever been published for this repository, so the check could not have succeeded even with the policy corrected. All three are fixed: `api.github.com` is allowed in `connect-src`, the tooltip stays neutral until a response arrives, and every outcome is now reported for what it is, an available update, parity, no releases published yet, or `update check unavailable` when the request fails. The indicator never claims currency without a successful response.
- **Update indicator reports commit distance, and does so without build metadata**: the tooltip now also states how far the tracked branch has moved past the latest release, for example `main +3 commits since v2.1.0`, or on a pre-release build `dev +7 commits since v1.4.1`. This uses GitHub's compare endpoint, which accepts tag and branch names as refs, so the version string the build already reports about itself is the only identifier required and no commit SHA or build timestamp is stamped into the image. Two requests are made once per page load and held in memory; nothing polls and nothing refetches on render, because unauthenticated GitHub API access is limited to 60 requests per hour per address. A failed first request costs one request, not two. The repository icon is never coloured as an error: a rate-limited or unreachable GitHub is not an application fault, and the danger colour stays reserved for the sync and runtime indicators.
- **Version comparison mishandled pre-release builds**: `compareVersions` mapped each dot-separated part through `Number`, so `2.0.0-dev` parsed its last segment as `NaN`. Comparing `2.0.0` against `2.0.0-dev` matched neither the greater-than nor the less-than branch and fell through to "equal", meaning a released version would never have been offered as an update to the corresponding pre-release build. The comparison now parses the numeric core separately from the pre-release suffix and ranks a suffixed build below the plain release, per semver.
- **Build channel was inferred from the browser's URL**: the footer reported `(production)` for any build not reached at `localhost` or port `58243`, so every dev image served through a reverse proxy described itself as production. The channel now derives from the version string, which is the build's own statement about itself: a pre-release suffix yields `dev build`, `release candidate`, `beta`, `alpha` or a generic `pre-release`, and its absence yields `release`.
- **Seeded record identifiers described their own contents**: the default vault shipped with the ids `f-welcome`, `n-welcome` and `f-personal`, so the string "welcome" was legible in the stored file even though every encrypted field around it was ciphertext. Identifiers are unavoidably plaintext, since the client must address a record without decrypting it, which is exactly why they must not be descriptive. Seeded ids are now randomly generated per vault. User-created ids were already timestamp-derived and are unchanged. `SECURITY.md` previously described all identifiers as carrying no content; it now states what they actually are.
- **Emoji removed from the seeded welcome note**: the first thing a new vault presented was a feature list decorated with emoji. Rewritten as plain prose.
- **No healthcheck on the caddy service (reverted)**: a healthcheck added earlier in this cycle probed `http://127.0.0.1:80`, but with automatic HTTPS enabled Caddy 308-redirects port 80 to HTTPS, so the probe followed the redirect and failed the TLS handshake against `127.0.0.1`. Caddy was serving correctly while Docker reported `unhealthy`. Probing the admin endpoint is not possible either, as the Caddyfile sets `admin off`. Removed; the upstream caddy image ships no healthcheck for the same reason. The application container's own healthcheck is unaffected.
- **Footer sync indicator is now icon-only**: the badge showed a tick beside the word "Synced". The label is gone; three states are carried by the glyph itself, drawn from one icon family so they read as a single indicator: connected cloud at rest, the same cloud pulsing while a save is in flight, and a crossed cloud in the danger colour on failure. Because the glyph changes shape on failure rather than only colour, the state does not depend on colour perception. The status text remains in the DOM, visually hidden, since the element is an `aria-live` region and an icon swap announces nothing on its own.
- **Footer sync tooltip now states what actually happened**: the tooltip was a hardcoded generic string that contradicted the badge on the load-failure path, where the badge read "Error loading" while the tooltip claimed changes had not been saved. Tooltip, accessible name and hidden status text are now all the caller's own message.
- **Server runtime indicator in the footer**: a new icon reports the application container's health and how long it has been running, polled from `/health` every 60 seconds, with the detail on hover. It speaks only for the application container. Reporting the health of the reverse proxy or the DDNS updater would require mounting the Docker socket into the internet-facing process, which is not a trade this project makes.
- **Motion respects `prefers-reduced-motion`**: the update-available pulse and the new sync pulse stop animating when the operating system asks for reduced motion. The colour and glyph changes remain, so no state information is lost.

### Branding

- **New logo and favicon.** The pristine 1024x1024 master artwork ships as `logo-source.png` (bit-identical to the supplied original), with `logo.png` (512x512) and `favicon.png` (48x48) derived from it by Lanczos resampling into lossless PNG. Alpha transparency is preserved throughout.
- **Favicon size reduced by 99.7%, from 857 KB to 2.5 KB.** `logo.png` and `favicon.png` were previously the *same* 1024x1024 file duplicated under two names, so every page load fetched 857 KB purely for the browser tab icon. `logo.png` also drops from 857 KB to 123 KB; nothing in the UI renders it above 144 px.

### Build & Packaging

- **Single source of truth for the seed vault**: `data/store.json` was committed to git *and* listed in `.gitignore`, an inert rule, since ignore patterns do not apply to already-tracked files. The repo therefore shipped a stale v1 seed while `server.js` generated a v2 one, so which seed a build used depended on whether a volume mount shadowed it. The tracked file is removed (kept on disk, now genuinely ignored) and `initialData` in `server.js` is the only seed: identical on every branch, every build, and every fresh install. Existing vaults are untouched, the server writes a seed only when no store file exists.
- **Added `.dockerignore`**: `data/`, `.git/`, and `node_modules/` no longer enter the build context, so a vault can never be baked into a published image.
- **Reproducible builds**: base image pinned to `node:22-alpine` (was the floating `node:alpine`, which could jump Node majors between identical builds); `package-lock.json` is now committed and the image builds with `npm ci --omit=dev` (was `npm install`, which silently resolved new versions).
- **Container no longer runs as root**: added an unprivileged `USER node` with ownership of `/app`.
- **Image healthcheck**: added a `HEALTHCHECK` against `/health` so orchestrators can detect a hung-but-running process.
- **`DATA_DIR` environment variable**: the vault location is now configurable, letting a dev server keep its data outside the git clone and deployments point at any mount. Defaults to `./data` as before.

- **`.gitignore` hardened**: also ignores `data/*.corrupt-*` and `data/*.tmp-*` (server-side recovery copies and atomic-write temp files) while explicitly keeping `data/.gitkeep`.
- **Express 4 → 5, marked 12 → 18**: the app was on the legacy Express 4 line (a caret range can never cross a major, so `^4.x` would never have reached Express 5), and the vendored markdown parser was six majors behind. Both upgraded to current and verified against the real server and render path.
- **Dependency policy: prefer latest**: an out-of-date dependency is treated as a standing vulnerability. Added `.github/dependabot.yml` raising **daily** npm, Docker base-image and GitHub-Actions updates with **majors not held back**: breakage is caught by CI, which is the accepted trade against shipping known-vulnerable code.
- **Vendored libraries are now tracked**: DOMPurify, marked and highlight.js are declared as devDependencies (so `npm audit` and Dependabot see them) and synced into `public/vendor/` by `npm run vendor`. Vendoring removed the CDN supply-chain risk but had also made those libraries invisible to update tooling, this closes that gap while keeping them served from our own origin.
- **CI security gates**: the build now runs `npm audit --audit-level=high` and fails if `public/vendor/` has drifted from the declared dependency versions, so a stale vendored library cannot be released.
- **Installer can deploy any branch, not only `main`**: `install.sh` hardcoded `main` in five places (the `git clone` had no `--branch`, all three curl fallbacks, and the image pull), so a self-hoster had no way to install anything else. Consequently the loopback port bindings added in this release could not reach a user at all, since the installer always fetched `main`'s compose file. It now accepts `--dev`, `--main`, and `--branch NAME`, pins the compose `image:` line to the matching tag (`main` to `:latest`, any other branch to its own name), and `--purge` removes the tag that was actually installed rather than only `:latest`. Argument parsing was rewritten so flags can appear in any order, with `--help`.
- **Installation section documents the channels**: the README now carries a channel table (`main` to `:latest`, `--dev` to `:dev`, `--branch NAME` to its own tag), the one-line command for installing dev, an explanation that the compose file and Caddyfile are fetched from the same branch as the image (so mixing a dev image with main's compose runs new code against old deployment settings), and a warning that the dev channel is untested pre-release code with no guaranteed vault migration.

### Documentation

- **Added `SECURITY.md`**: private vulnerability reporting via GitHub advisories, supported-version policy, full cryptographic parameters, and an explicit threat model stating what LucID does *and does not* protect against, including that the implementation has not been independently audited and that a lost passphrase is unrecoverable.
- **Documented why the Caddy admin API stays disabled**: `SECURITY.md` now explains that the admin endpoint is a control plane rather than a status page, that its default `localhost:2019` binding is reachable by anything sharing the container network namespace, and that the deliberate cost of disabling it is the loss of a clean Docker liveness probe for the reverse proxy.
- **README rewritten for 2.0.0**: corrected every stale fact (PBKDF2 iteration count, what is actually encrypted, loopback port bindings, `npm ci`), removed marketing for mobile use that the UI does not support, added a **Dependencies** section stating the always-prefer-latest policy and how it is enforced, added a **Configuration** table for `PORT` / `DATA_DIR` / `CORS_ORIGIN` / `VERSION` which were previously undocumented, restructured the roadmap around the completed 2.0.0 security work, and credited DOMPurify, marked, highlight.js and Blade Iconsax properly. Decorative emoji removed throughout.
- **Security & Architecture section rewritten**: the architecture diagram previously omitted the browser entirely: the client-side encryption boundary, the most important fact about an E2EE product, was not shown. It now depicts the full flow (passphrase → PBKDF2 → AES-GCM → ciphertext over TLS → loopback-only backend → atomic write). Added an explicit *what is encrypted* table (titles, contents, tags, folder names encrypted; IDs/timestamps and KDF salt plaintext by design, with the reason stated), plus key-derivation, session-handling and hardening subsections. Also documents that a lost passphrase means unrecoverable notes, and that the cryptography has not been independently audited.

---

## [1.4.1] - 2026-07-31

### Added

- Idle Auto-Lock: Automatic vault lock on inactivity, user-selectable timeout (Off / 5 / 15 / 30 min, default 5) with a fixed 60-minute hard ceiling; footer timer picker persisted to localStorage. Reuses the existing lock flow (no new cryptography).
- Show/Hide Passphrase Toggle: Iconsax Linear eye / eye-slash control to reveal or mask the master passphrase on the unlock screen.
- Caps Lock Indicator & "Vault Locked" Cue: Live "Caps Lock is on" heads-up while typing, plus a padlock status pill so the unlock screen reads as a security gate.
- UI State Persistence: Tree folder/tag open-collapse state saved across sessions; first-run default view set to top/bottom split with preview on.
- Symmetrical Panel Toggles & Keyboard Navigation: Right inspector collapse/expand now mirrors the left sidebar; full roving-tabindex tree navigation with tree/treeitem ARIA roles.

### Changed

- OKLCH Tokenized Design System: All colors moved to hsl/oklch tokens with every hardcoded hex/rgba and `!important` removed, relational rem sizing throughout, and unified spacing / type / radius / motion / z-index scales; both Dusk Ember and Warm Linen themes brought to WCAG AA contrast.
- Rendered Markdown Preview: Full element styling (headings, lists, code, tables, blockquotes, task lists) with theme-aware highlight.js code blocks.
- GitHub Version/Update Indicator: Moved from the inspector into the left sidebar footer and switched from the custom cursor tooltip to a native browser tooltip.
- Fit-and-Finish: Center top-bar blended into one continuous surface; inspector metrics grid reflows responsively instead of clipping; header glyphs optically aligned; modals, context menu, and lock screen snapped onto the token scales.

### Fixed and Refined

- Confirm-Passphrase Field Hiding: The confirm field now correctly hides on the unlock screen for returning users (added the missing `.lock-input.hidden` rule).
- Lock-Screen Init Regression: Removed a duplicate `updateLockScreenUI` and hoisted a single top-level definition, fixing a `fetchStore` ReferenceError that surfaced as a footer "Sync error".
- Theme-Aware State Feedback: Passphrase match/mismatch glow and the E2EE status dot now derive from theme tokens (gold success / red danger) instead of off-theme fixed colors.
- Lock Screen Copy: "Initialize LucID Vault" → "Initialize LucID"; "Unlock Vault" → "Unlock".

---

## [1.1.0] - 2026-07-31

### Added

- Real-Time Passphrase Input Match Validation: Dynamic Emerald Green (#10b981) border and background glow when master passphrases match 100%.
- Prefix-Aware Instant Red Mismatch Detection: Immediate Red (#ff6b6b) border glow and error text notification ("Passphrases do not match. Please try again.") if character mismatch occurs.
- JetBrains Mono Password Dot Font: Password input fields styled with crisp, centered JetBrains Mono font for dots and placeholders.
- Smart GitHub Release Update Indicator: Backend /api/version endpoint integrated with GitHub Releases API; floating tooltip (LucID v1.1.0 • Up to date / Update Available!) positioned above cursor without clipping.
- Dynamic Button Transitions: Lock screen button transitions from Next (disabled by default) to Continue (enabled + green glow upon 100% passphrase match).

### Fixed and Refined

- Anchored Header Toolbar Pills: Left sidebar header pills (Folders | Tags and + Note | + Folder | Search) anchored side-by-side from the left with 0.5rem gap spacing, eliminating floating to the far right.
- Enforced 284px Sidebar Floor: Resizer drag handler and CSS enforce 284px (17.75rem) minimum sidebar width, preventing toolbar element clipping.
- Clean Footer Lines: Removed top border lines above left sidebar footer and right inspector footer for seamless visual flow.
- Automated Deployment Stack: Upgraded update-lucid.sh with GitHub API polling loop to wait for Docker Hub build completion automatically.

---

## [1.0.1] - 2026-07-30

### Security and Core E2EE

- Strict Cryptographic Passphrase Sentinel (authVerifier): Lock screen validates master key against PBKDF2 AES-256-GCM sentinel, rejecting incorrect passphrases with access denied errors.
- In-Browser Note Editor & E2EE Storage: Full client-side encryption before reaching server storage.

---

## [1.0.0] - 2026-07-29

### Initial Release

- Initial release of LucID web note-taking application.
