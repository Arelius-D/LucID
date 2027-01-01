/* ═══════════════════════════════════════════════════
   LucID — Client Application
   Auto-save, E2EE, Inline Iconsax SVGs, In-App Modals,
   Cryptographic Passphrase Validation, Seamless Theme Toggle,
   Expandable Tag Tree, Dual-Orientation Split View with Iconsax SVGs,
   and Context Menu Actions
   ═══════════════════════════════════════════════════ */

// ─── INLINE ICONSAX SVG MAP ─────────────────────────
const ICONS = {
  chevron: `<svg class="icon-svg tree-caret" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" stroke-miterlimit="10"><path d="M8.91 19.92l6.52-6.52c.77-.77.77-2.03 0-2.8L8.91 4.08"/></svg>`,
  chevronOpen: `<svg class="icon-svg tree-caret" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" stroke-miterlimit="10"><path d="M19.92 8.95l-6.52 6.52c-.77.77-2.03.77-2.8 0L4.08 8.95"/></svg>`,
  folderClosed: `<svg class="icon-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M22 11v6c0 4-1 5-5 5H7c-4 0-5-1-5-5V7c0-4 1-5 5-5h1.5c1.5 0 1.83.44 2.4 1.2l1.5 2c.38.5.6.8 1.6.8h3c4 0 5 1 5 5z"/><path d="M8 2h9c2 0 3 1 3 3v1.38"/></svg>`,
  folderOpen: `<svg class="icon-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M21.67 14.3l-.4 5c-.15 1.53-.27 2.7-2.98 2.7H5.71C3 22 2.88 20.83 2.73 19.3l-.4-5c-.08-.83.18-1.6.65-2.19l.02-.02C3.55 11.42 4.38 11 5.31 11h13.38c.93 0 1.75.42 2.29 1.07.01.01.02.02.02.03.49.59.76 1.36.67 2.2z"/><path d="M3.5 11.43V6.28c0-3.4.85-4.25 4.25-4.25h1.27c1.27 0 1.56.38 2.04 1.02l1.27 1.7c.32.42.51.68 1.36.68h2.55c3.4 0 4.25.85 4.25 4.25v1.79M9.43 17h5.14"/></svg>`,
  folderCross: `<svg class="icon-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M13.81 15.73l-3.54-3.54M13.77 12.23l-3.54 3.54"/><path d="M22 11v6c0 4-1 5-5 5H7c-4 0-5-1-5-5V7c0-4 1-5 5-5h1.5c1.5 0 1.83.44 2.4 1.2l1.5 2c.38.5.6.8 1.6.8h3c4 0 5 1 5 5z"/></svg>`,
  folderAdd: `<svg class="icon-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12.06 16.5v-5M14.5 14h-5"/><path d="M22 11v6c0 4-1 5-5 5H7c-4 0-5-1-5-5V7c0-4 1-5 5-5h1.5c1.5 0 1.83.44 2.4 1.2l1.5 2c.38.5.6.8 1.6.8h3c4 0 5 1 5 5z"/></svg>`,
  note: `<svg class="icon-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" stroke-miterlimit="10"><path d="M11 22h5c3.5 0 5-2 5-5V7c0-3-1.5-5-5-5H8C4.5 2 3 4 3 7v7"/><path d="M14.5 4.5v2c0 1.1.9 2 2 2h2M4 17l-2 2 2 2M7 17l2 2-2 2"/></svg>`,
  noteAdd: `<svg class="icon-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" stroke-miterlimit="10"><path d="M21 7v10c0 3-1.5 5-5 5H8c-3.5 0-5-2-5-5V7c0-3 1.5-5 5-5h8c3.5 0 5 2 5 5z"/><path d="M14.5 4.5v2c0 1.1.9 2 2 2h2M12 12.5v5M9.5 15h5"/></svg>`,
  noteRemove: `<svg class="icon-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" stroke-miterlimit="10"><path d="M21 7v10c0 3-1.5 5-5 5H8c-3.5 0-5-2-5-5V7c0-3 1.5-5 5-5h8c3.5 0 5 2 5 5z"/><path d="M14.5 4.5v2c0 1.1.9 2 2 2h2M9.5 15h5"/></svg>`,
  tagCross: `<svg class="icon-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><g transform="rotate(45 12 12)"><path d="M10.28 20.25H17c2.76 0 5-2.24 5-5v-6.5c0-2.76-2.24-5-5-5h-6.72c-1.41 0-2.75.59-3.7 1.64L3.05 9.27a4.053 4.053 0 000 5.46l3.53 3.88a4.978 4.978 0 003.7 1.64z"/></g><path d="M16 14.47l-4.94-4.94M11.06 14.47L16 9.53"/></svg>`,
  sun: `<svg class="icon-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"><path stroke-width="1.5" d="M12 18.5a6.5 6.5 0 100-13 6.5 6.5 0 000 13z"/><path stroke-width="2" d="M19.14 19.14l-.13-.13m0-14.02l.13-.13-.13.13zM4.86 19.14l.13-.13-.13.13zM12 2.08V2v.08zM12 22v-.08.08zM2.08 12H2h.08zM22 12h-.08.08zM4.99 4.99l-.13-.13.13.13z"/></svg>`,
  moon: `<svg class="icon-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M2.03 12.42c.36 5.15 4.73 9.34 9.96 9.57 3.69.16 6.99-1.56 8.97-4.27.82-1.11.38-1.85-.99-1.6-.67.12-1.36.17-2.08.14C13 16.06 9 11.97 8.98 7.14c-.01-1.3.26-2.53.75-3.65.54-1.24-.11-1.83-1.36-1.3C4.41 3.86 1.7 7.85 2.03 12.42z"/></svg>`,
  // Toggle pair for multi-select menus (tags): one authentic Iconsax family, same
  // track, knob right = on / knob left = off. Single-choice menus (theme, font,
  // auto-lock) mark their current entry by colour instead, keeping each entry's
  // own glyph visible.
  toggleOn: `<svg class="icon-svg menu-toggle on" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M10 4h4c4.42 0 8 3.58 8 8s-3.58 8-8 8h-4c-4.42 0-8-3.58-8-8s3.58-8 8-8z"/><path d="M14 16a4 4 0 100-8 4 4 0 000 8z"/></svg>`,
  toggleOff: `<svg class="icon-svg menu-toggle off" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M10 4h4c4.42 0 8 3.58 8 8s-3.58 8-8 8h-4c-4.42 0-8-3.58-8-8s3.58-8 8-8z"/><path d="M10 16a4 4 0 100-8 4 4 0 000 8z"/></svg>`,
  // Lock-card status glyphs: one per state, so the line reads before the text does.
  // Vault posture: one silhouette, three marks, all from Iconsax's own shield
  // family — which turns out to share an outline with the deleted shield-tick, not
  // with lin-security-safe. Every inline copy matches its file in public/icons/.
  shieldSecurity: `<svg class="icon-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M10.49 2.23L5.5 4.11c-1.15.43-2.09 1.79-2.09 3.01v7.43c0 1.18.78 2.73 1.73 3.44l4.3 3.21c1.41 1.06 3.73 1.06 5.14 0l4.3-3.21c.95-.71 1.73-2.26 1.73-3.44V7.12c0-1.23-.94-2.59-2.09-3.02l-4.99-1.87c-.85-.31-2.21-.31-3.04 0z"/><path d="M12 12.5a2 2 0 100-4 2 2 0 000 4zM12 12.5v3"/></svg>`,
  shield: `<svg class="icon-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M10.49 2.23L5.5 4.11c-1.15.43-2.09 1.79-2.09 3.01v7.43c0 1.18.78 2.73 1.73 3.44l4.3 3.21c1.41 1.06 3.73 1.06 5.14 0l4.3-3.21c.95-.71 1.73-2.26 1.73-3.44V7.12c0-1.23-.94-2.59-2.09-3.02l-4.99-1.87c-.85-.31-2.21-.31-3.04 0z"/></svg>`,
  shieldCross: `<svg class="icon-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M10.49 2.23L5.5 4.11c-1.15.43-2.09 1.79-2.09 3.01v7.43c0 1.18.78 2.73 1.73 3.44l4.3 3.21c1.41 1.06 3.73 1.06 5.14 0l4.3-3.21c.95-.71 1.73-2.26 1.73-3.44V7.12c0-1.23-.94-2.59-2.09-3.02l-4.99-1.87c-.85-.31-2.21-.31-3.04 0z"/><path d="M14.15 13.44L9.9 9.19M14.1 9.24l-4.25 4.25"/></svg>`,
  lock: `<svg class="icon-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M6 10V8c0-3.31 1-6 6-6s6 2.69 6 6v2M17 22H7c-4 0-5-1-5-5v-2c0-4 1-5 5-5h10c4 0 5 1 5 5v2c0 4-1 5-5 5z"/><path stroke-width="2" d="M15.996 16h.01M11.995 16h.01M7.995 16h.008"/></svg>`,
  passwordCheck: `<svg class="icon-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"><path stroke-width="1.5" d="M11.02 19.5H7.5c-.62 0-1.17-.02-1.66-.09-2.63-.29-3.34-1.53-3.34-4.91v-5c0-3.38.71-4.62 3.34-4.91.49-.07 1.04-.09 1.66-.09h3.46M15.02 4.5h1.48c.62 0 1.17.02 1.66.09 2.63.29 3.34 1.53 3.34 4.91v5c0 3.38-.71 4.62-3.34 4.91-.49.07-1.04.09-1.66.09h-1.48M15 2v20"/><path stroke-width="2" d="M11.095 12h.008M7.094 12h.01"/></svg>`,
  heartSlash: `<svg class="icon-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M6.11 17.5C3.9 15.43 2 12.48 2 8.68c0-3.09 2.49-5.59 5.56-5.59 1.82 0 3.43.88 4.44 2.24a5.53 5.53 0 014.44-2.24c1.15 0 2.22.35 3.11.96M21.74 7c.17.53.26 1.1.26 1.69 0 7-6.48 11.13-9.38 12.13-.34.12-.9.12-1.24 0-.65-.22-1.47-.6-2.36-1.13M22 2L2 22"/></svg>`,
  tickSquare: `<svg class="icon-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M9 22h6c5 0 7-2 7-7V9c0-5-2-7-7-7H9C4 2 2 4 2 9v6c0 5 2 7 7 7z"/><path d="M7.75 12l2.83 2.83 5.67-5.66"/></svg>`,
  copy: `<svg class="icon-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M16 12.9v4.2c0 3.5-1.4 4.9-4.9 4.9H6.9C3.4 22 2 20.6 2 17.1v-4.2C2 9.4 3.4 8 6.9 8h4.2c3.5 0 4.9 1.4 4.9 4.9z"/><path d="M22 6.9v4.2c0 3.5-1.4 4.9-4.9 4.9H16v-3.1C16 9.4 14.6 8 11.1 8H8V6.9C8 3.4 9.4 2 12.9 2h4.2C20.6 2 22 3.4 22 6.9z"/></svg>`,
  sunFog: `<svg class="icon-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor"><path stroke-width="1.5" d="M18.5 12a6.5 6.5 0 10-13 0"/><path stroke-width="2" d="M4.99 4.99l-.13-.13m14.15.13l.13-.13-.13.13zM12 2.08V2v.08zM2.08 12H2h.08zM22 12h-.08.08z"/><path stroke-width="1.5" stroke-miterlimit="10" d="M4 15h16M6 18h12M9 21h6"/></svg>`,
  pet: `<svg class="icon-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M4.41 16.75C4.17 19.64 6.35 22 9.25 22h4.79c3.26 0 5.5-2.63 4.96-5.85-.57-3.38-3.83-6.15-7.26-6.15-3.72 0-7.02 3.04-7.33 6.75zM10.47 7.5a2.5 2.5 0 100-5 2.5 2.5 0 000 5zM17.3 8.7a2 2 0 100-4 2 2 0 000 4zM21 12.7a1.5 1.5 0 100-3 1.5 1.5 0 000 3zM3.97 10.7a2 2 0 100-4 2 2 0 000 4z"/></svg>`,
  ghost: `<svg class="icon-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M22 20.07v-7.89C22 6.58 17.5 2 12 2S2 6.58 2 12.18v7.89c0 1.26.75 1.6 1.67.76l1-.91c.37-.34.97-.34 1.34 0l2 1.83c.37.34.97.34 1.34 0l2-1.83c.37-.34.97-.34 1.34 0l2 1.83c.37.34.97.34 1.34 0l2-1.83c.37-.34.97-.34 1.34 0l1 .91c.88.84 1.63.5 1.63-.76zM8 14a6.66 6.66 0 008 0"/><path d="M12 11a2 2 0 100-4 2 2 0 000 4z"/></svg>`,
  // Sync state uses one icon family so the three states read as one indicator.
  // The glyph itself changes on failure, so colour is reinforcement rather than
  // the only signal (WCAG 1.4.1).
  pin: `<svg class="icon-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M22 6v2.42C22 10 21 11 19.42 11H16V4.01C16 2.9 16.91 2 18.02 2c1.09.01 2.09.45 2.81 1.17C21.55 3.9 22 4.9 22 6z"/><path d="M2 7v14c0 .83.94 1.3 1.6.8l1.71-1.28c.4-.3.96-.26 1.32.1l1.66 1.67c.39.39 1.03.39 1.42 0l1.68-1.68c.35-.35.91-.39 1.3-.09l1.71 1.28c.66.49 1.6.02 1.6-.8V4c0-1.1.9-2 2-2H6C3 2 2 3.79 2 6v1z"/><path d="M6 9h6M6.75 13h4.5"/></svg>`,
  pinAdd: `<svg class="icon-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M22 6v2.42C22 10 21 11 19.42 11H16V4.01C16 2.9 16.91 2 18.02 2c1.09.01 2.09.45 2.81 1.17C21.55 3.9 22 4.9 22 6z"/><path d="M2 7v14c0 .83.94 1.3 1.6.8l1.71-1.28c.4-.3.96-.26 1.32.1l1.66 1.67c.39.39 1.03.39 1.42 0l1.68-1.68c.35-.35.91-.39 1.3-.09l1.71 1.28c.66.49 1.6.02 1.6-.8V4c0-1.1.9-2 2-2H6C3 2 2 3.79 2 6v1z"/><path d="M6.25 10h5.5M9 12.75v-5.5"/></svg>`,
  pinRemove: `<svg class="icon-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M22 6v2.42C22 10 21 11 19.42 11H16V4.01C16 2.9 16.91 2 18.02 2c1.09.01 2.09.45 2.81 1.17C21.55 3.9 22 4.9 22 6z"/><path d="M2 7v14c0 .83.94 1.3 1.6.8l1.71-1.28c.4-.3.96-.26 1.32.1l1.66 1.67c.39.39 1.03.39 1.42 0l1.68-1.68c.35-.35.91-.39 1.3-.09l1.71 1.28c.66.49 1.6.02 1.6-.8V4c0-1.1.9-2 2-2H6C3 2 2 3.79 2 6v1z"/><path d="M6.25 10h5.5"/></svg>`,
  cloudConnection: `<svg class="icon-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M6.37 9.51c-4.08.29-4.07 6.2 0 6.49h9.66c1.17.01 2.3-.43 3.17-1.22 2.86-2.5 1.33-7.5-2.44-7.98C15.41-1.34 3.62 1.75 6.41 9.51M12 16v3M12 23a2 2 0 100-4 2 2 0 000 4zM18 21h-4M10 21H6"/></svg>`,
  // Derived from lin-cloud-connection: the glyph unchanged, then its cloud outline
  // (the same path data, byte-identical) as a second layer, stroked in the accent
  // while off-site backup is healthy (lin-cloud-connection-traced.svg).
  cloudConnectionTraced: `<svg class="icon-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M6.37 9.51c-4.08.29-4.07 6.2 0 6.49h9.66c1.17.01 2.3-.43 3.17-1.22 2.86-2.5 1.33-7.5-2.44-7.98C15.41-1.34 3.62 1.75 6.41 9.51M12 16v3M12 23a2 2 0 100-4 2 2 0 000 4zM18 21h-4M10 21H6"/><path class="offsite-trace" pathLength="100" d="M6.37 9.51c-4.08.29-4.07 6.2 0 6.49h9.66c1.17.01 2.3-.43 3.17-1.22 2.86-2.5 1.33-7.5-2.44-7.98C15.41-1.34 3.62 1.75 6.41 9.51"/></svg>`,
  cloudCross: `<svg class="icon-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M16.61 20c1.34.01 2.63-.49 3.62-1.39 3.27-2.86 1.52-8.6-2.79-9.14C15.9.13 2.43 3.67 5.62 12.56"/><path d="M7.28 12.97c-.53-.27-1.12-.41-1.71-.4-4.66.33-4.65 7.11 0 7.44M15.82 9.89c.52-.26 1.08-.4 1.66-.41M12.39 18.59l-2.83 2.82M12.39 21.41l-2.83-2.82"/></svg>`,
  edit: `<svg class="icon-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M11.02 19.5H7.5c-.62 0-1.17-.02-1.66-.09-2.63-.29-3.34-1.53-3.34-4.91v-5c0-3.38.71-4.62 3.34-4.91.49-.07 1.04-.09 1.66-.09h3.46M15.02 4.5h1.48c.62 0 1.17.02 1.66.09 2.63.29 3.34 1.53 3.34 4.91v5c0 3.38-.71 4.62-3.34 4.91-.49.07-1.04.09-1.66.09h-1.48M15 2v20M8 8.5v7"/></svg>`,
  watchStatus: `<svg class="icon-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M8.5 19h7c2.33 0 3.5-1.17 3.5-3.5v-7C19 6.17 17.83 5 15.5 5h-7C6.17 5 5 6.17 5 8.5v7C5 17.83 6.17 19 8.5 19zM16 2H8M16 22H8"/><path d="M12 14v-4M15 14v-2M9 14v-1"/></svg>`,
  text: `<svg class="icon-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M2.67 7.17V5.35c0-1.15.93-2.07 2.07-2.07h14.52c1.15 0 2.07.93 2.07 2.07v1.82M12 20.72V4.11M8.06 20.72h7.88"/></svg>`,
  gridSplit: `<svg class="icon-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M9 22h6c5 0 7-2 7-7V9c0-5-2-7-7-7H9C4 2 2 4 2 9v6c0 5 2 7 7 7zM12 2v20"/></svg>`,
  gridMixed: `<svg class="icon-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M9 22h6c5 0 7-2 7-7V9c0-5-2-7-7-7H9C4 2 2 4 2 9v6c0 5 2 7 7 7zM12 2v20M2 9.5h10M12 14.5h10"/></svg>`,
  tag: `<svg class="icon-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M4.17 15.3l4.53 4.53a4.78 4.78 0 006.75 0l4.39-4.39a4.78 4.78 0 000-6.75L15.3 4.17a4.75 4.75 0 00-3.6-1.39l-5 .24c-2 .09-3.59 1.68-3.69 3.67l-.24 5c-.06 1.35.45 2.66 1.4 3.61z"/><path d="M9.5 12a2.5 2.5 0 100-5 2.5 2.5 0 000 5z"/></svg>`,
  trash: `<svg class="icon-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M21 5.98c-3.33-.33-6.68-.5-10.02-.5-1.98 0-3.96.1-5.94.3L3 5.98M8.5 4.97l.22-1.31C8.88 2.71 9 2 10.69 2h2.62c1.69 0 1.82.75 1.97 1.67l.22 1.3M18.85 9.14l-.65 10.07C18.09 20.78 18 22 15.21 22H8.79C6 22 5.91 20.78 5.8 19.21L5.15 9.14M10.33 16.5h3.33M9.5 12.5h5"/></svg>`,
  // Open state derived from lin-trash: lid+handle rotated -12deg about the lid's
  // left hinge, path data unmodified (Iconsax draws no open-trash glyph).
  trashOpen: `<svg class="icon-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor"><g transform="rotate(-12 3 5.98)"><path d="M21 5.98c-3.33-.33-6.68-.5-10.02-.5-1.98 0-3.96.1-5.94.3L3 5.98M8.5 4.97l.22-1.31C8.88 2.71 9 2 10.69 2h2.62c1.69 0 1.82.75 1.97 1.67l.22 1.3"/></g><path d="M18.85 9.14l-.65 10.07C18.09 20.78 18 22 15.21 22H8.79C6 22 5.91 20.78 5.8 19.21L5.15 9.14M10.33 16.5h3.33M9.5 12.5h5"/></svg>`,
  documentDownload: `<svg class="icon-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M9 11v6l2-2M9 17l-2-2"/><path d="M22 10v5c0 5-2 7-7 7H9c-5 0-7-2-7-7V9c0-5 2-7 7-7h5"/><path d="M22 10h-4c-3 0-4-1-4-4V2l8 8z"/></svg>`,
  documentUpload: `<svg class="icon-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M9 17v-6l-2 2M9 11l2 2"/><path d="M22 10v5c0 5-2 7-7 7H9c-5 0-7-2-7-7V9c0-5 2-7 7-7h5"/><path d="M22 10h-4c-3 0-4-1-4-4V2l8 8z"/></svg>`,
  documentDone: `<svg class="icon-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M22 10v5c0 5-2 7-7 7H9c-5 0-7-2-7-7V9c0-5 2-7 7-7h5"/><path d="M22 10h-4c-3 0-4-1-4-4V2l8 8z"/><path d="M7 13l2.5 2.5L15 10"/></svg>`,
  documentSketch: `<svg class="icon-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M22 10v5c0 5-2 7-7 7H9c-5 0-7-2-7-7V9c0-5 2-7 7-7h5"/><path d="M22 10h-4c-3 0-4-1-4-4V2l8 8z"/><path stroke-miterlimit="10" d="M8.32 12h2.65c.27 0 .61.18.75.4l1.13 1.7c.23.34.18.85-.11 1.14l-2.46 2.46c-.35.35-.93.35-1.28 0l-2.46-2.46a.935.935 0 01-.11-1.14l1.13-1.7c.16-.22.5-.4.76-.4z" clip-rule="evenodd"/></svg>`,
  // Import outcomes are a CIRCLE family (tick-circle, slash), distinct from the
  // square family that marks controls (tick-square, toggles, grids) — one
  // family per meaning, the same rule the cloud and shield glyphs follow.
  tickCircle: `<svg class="icon-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22c5.5 0 10-4.5 10-10S17.5 2 12 2 2 6.5 2 12s4.5 10 10 10z"/><path d="M7.75 12l2.83 2.83 5.67-5.66"/></svg>`,
  slash: `<svg class="icon-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" stroke-miterlimit="10"><path d="M12 22c5.52 0 10-4.48 10-10S17.52 2 12 2 2 6.48 2 12s4.48 10 10 10zM18.9 5l-14 14"/></svg>`,
  refresh: `<svg class="icon-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M22 12c0 5.52-4.48 10-10 10s-8.89-5.56-8.89-5.56m0 0h4.52m-4.52 0v5M2 12C2 6.48 6.44 2 12 2c6.67 0 10 5.56 10 5.56m0 0v-5m0 5h-4.44"/></svg>`,
  cloudChange: `<svg class="icon-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" stroke-miterlimit="10"><path d="M8.11 11.85c-2.82.2-2.81 4.3 0 4.5h6.67c.81.01 1.59-.3 2.19-.84 1.98-1.73.92-5.2-1.68-5.53-.93-5.64-9.08-3.5-7.15 1.87"/><path d="M2 15c0 3.87 3.13 7 7 7l-1.05-1.75M22 9c0-3.87-3.13-7-7-7l1.05 1.75"/></svg>`,
  // Off-site storage and restoring from it: one silhouette in two states, like the
  // folder and trash pairs. lin-driver-refresh is lin-driver-2 with the lower-right
  // corner opened for its arrows.
  driver2: `<svg class="icon-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M6 6.25v2M10 6.25v2M9 22h6c5 0 7-2 7-7V9c0-5-2-7-7-7H9C4 2 2 4 2 9v6c0 5 2 7 7 7zM6 16v2M10 16v2M14 7.25h4M14 17h4M2 12h20"/></svg>`,
  driverRefresh: `<svg class="icon-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M6 6.25v2M22 12V9c0-5-2-7-7-7H9C4 2 2 4 2 9v6c0 5 2 7 7 7h3M10 6.25v2M6 16v2M10 16v2M14 7.25h4M2 12h20"/><path d="M21.56 20.33a3.24 3.24 0 01-2.81 1.62c-1.79 0-2.89-1.8-2.89-1.8m.07-3.06c.56-.98 1.61-1.63 2.82-1.63 2.17 0 3.25 1.8 3.25 1.8m0-2.01v2h-2m-2.14 2.89h-2V22"/></svg>`,
  // The vault as one file: a copy leaves the box, a copy goes back into it. One
  // silhouette in two states, lin-directbox-send and lin-directbox-receive.
  directboxSend: `<svg class="icon-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" stroke-miterlimit="10"><path d="M12 8V2l-2 2M12 2l2 2"/><path d="M7 12c-4 0-4 1.79-4 4v1c0 2.76 0 5 5 5h8c4 0 5-2.24 5-5v-1c0-2.21 0-4-4-4-1 0-1.28.21-1.8.6l-1.02 1.08a2.999 2.999 0 01-4.37 0L8.8 12.6C8.28 12.21 8 12 7 12zM5 12v-2c0-2.01 0-3.67 3-3.96M19 12v-2c0-2.01 0-3.67-3-3.96"/></svg>`,
  directboxReceive: `<svg class="icon-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" stroke-miterlimit="10"><path d="M12 2v6l2-2M12 8l-2-2"/><path d="M7 12c-4 0-4 1.79-4 4v1c0 2.76 0 5 5 5h8c4 0 5-2.24 5-5v-1c0-2.21 0-4-4-4-1 0-1.28.21-1.8.6l-1.02 1.08a2.999 2.999 0 01-4.37 0L8.8 12.6C8.28 12.21 8 12 7 12zM5 12V8c0-2.01 0-3.67 3-3.96M19 12V8c0-2.01 0-3.67-3-3.96"/></svg>`,
  // The passphrase field's reveal pair (inline in index.html), for the fields the
  // app builds: the secret access key on the lock screen.
  eye: `<svg class="icon-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M15.58 12c0 1.98-1.6 3.58-3.58 3.58S8.42 13.98 8.42 12s1.6-3.58 3.58-3.58 3.58 1.6 3.58 3.58z"/><path d="M12 20.27c3.53 0 6.82-2.08 9.11-5.68.9-1.41.9-3.78 0-5.19-2.29-3.6-5.58-5.68-9.11-5.68-3.53 0-6.82 2.08-9.11 5.68-.9 1.41-.9 3.78 0 5.19 2.29 3.6 5.58 5.68 9.11 5.68z"/></svg>`,
  eyeSlash: `<svg class="icon-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M14.53 9.47l-5.06 5.06a3.576 3.576 0 115.06-5.06z"/><path d="M17.82 5.77C16.07 4.45 14.07 3.73 12 3.73c-3.53 0-6.82 2.08-9.11 5.68-.9 1.41-.9 3.78 0 5.19.79 1.24 1.71 2.31 2.71 3.17M8.42 19.53c1.14.48 2.35.74 3.58.74 3.53 0 6.82-2.08 9.11-5.68.9-1.41.9-3.78 0-5.19-.33-.52-.69-1.01-1.06-1.47M15.51 12.7a3.565 3.565 0 01-2.82 2.82M9.47 14.53L2 22M22 2l-7.47 7.47"/></svg>`,
  printer: `<svg class="icon-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M7.25 7h9.5V5c0-2-.75-3-3-3h-3.5c-2.25 0-3 1-3 3v2zM16 15v4c0 2-1 3-3 3h-2c-2 0-3-1-3-3v-4h8z"/><path d="M21 10v5c0 2-1 3-3 3h-2v-3H8v3H6c-2 0-3-1-3-3v-5c0-2 1-3 3-3h12c2 0 3 1 3 3zM17 15H7M7 11h3"/></svg>`,
  box: `<svg class="icon-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M3.17 7.44L12 12.55l8.77-5.08M12 21.61v-9.07"/><path d="M9.93 2.48L4.59 5.45c-1.21.67-2.2 2.35-2.2 3.73v5.65c0 1.38.99 3.06 2.2 3.73l5.34 2.97c1.14.63 3.01.63 4.15 0l5.34-2.97c1.21-.67 2.2-2.35 2.2-3.73V9.18c0-1.38-.99-3.06-2.2-3.73l-5.34-2.97c-1.15-.64-3.01-.64-4.15 0z"/><path d="M17 13.24V9.58L7.51 4.1"/></svg>`,
  computing: `<svg class="icon-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M21.97 15V9c0-5-2-7-7-7h-6c-5 0-7 2-7 7v6c0 5 2 7 7 7h6c5 0 7-2 7-7zM19.72 3.25L3.27 19.7"/><path d="M16.06 18v-5M18.5 15.5h-5M10.5 7.5h-5"/></svg>`,
  textBold: `<svg class="icon-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M4.88 4.5c0-1.1.9-2 2-2H12c2.62 0 4.75 2.13 4.75 4.75S14.62 12 12 12H4.88V4.5zM4.88 12h9.5c2.62 0 4.75 2.13 4.75 4.75S17 21.5 14.38 21.5h-7.5c-1.1 0-2-.9-2-2V12v0z"/></svg>`,
  textItalic: `<svg class="icon-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M9.62 3h9.25M5.12 21h9.25M14.25 3l-4.5 18"/></svg>`,
  textUnderline: `<svg class="icon-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M5 21h14M5 3v7c0 3.87 3.13 7 7 7s7-3.13 7-7V3"/></svg>`,
  textStrikethrough: `<svg class="icon-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M2.67 7.17V5.35c0-1.15.93-2.07 2.07-2.07h14.52c1.15 0 2.07.93 2.07 2.07v1.82M12 20.72V4.11M8.06 20.72h7.88"/><path d="M3 12h18"/></svg>`,
  smallcaps: `<svg class="icon-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M2.5 7V5.5C2.5 4.67 3.17 4 4 4H14.5C15.33 4 16 4.67 16 5.5V7M9.25 20V4.5M6.25 20H12.25M13.5 12V10.75C13.5 10.06 14.06 9.5 14.75 9.5H20.25C20.94 9.5 21.5 10.06 21.5 10.75V12M17.5 20V9.88M15.5 20H19.5"/></svg>`,
  link: `<svg class="icon-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M3.27 12A5.46 5.46 0 012 8.5C2 5.48 4.47 3 7.5 3h5C15.52 3 18 5.48 18 8.5S15.53 14 12.5 14H10"/><path d="M20.73 12A5.46 5.46 0 0122 15.5c0 3.02-2.47 5.5-5.5 5.5h-5C8.48 21 6 18.52 6 15.5S8.47 10 11.5 10H14"/></svg>`,
  code: `<svg class="icon-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M9 13c-.66.33-1.21.82-1.62 1.43-.23.35-.23.79 0 1.14.41.61.96 1.1 1.62 1.43M15.21 13c.66.33 1.21.82 1.62 1.43.23.35.23.79 0 1.14-.41.61-.96 1.1-1.62 1.43"/><path d="M9 22h6c5 0 7-2 7-7V9c0-5-2-7-7-7H9C4 2 2 4 2 9v6c0 5 2 7 7 7zM2.23 8.01L21.45 8"/></svg>`,
  // The font menu's three roles (lin-monitor, lin-book-1, lin-command).
  monitor: `<svg class="icon-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M6.44 2h11.11C21.11 2 22 2.89 22 6.44v6.33c0 3.56-.89 4.44-4.44 4.44H6.44C2.89 17.22 2 16.33 2 12.78V6.44C2 2.89 2.89 2 6.44 2zM12 17.22V22M2 13h20M7.5 22h9"/></svg>`,
  book1: `<svg class="icon-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M22 16.74V4.67c0-1.2-.98-2.09-2.17-1.99h-.06c-2.1.18-5.29 1.25-7.07 2.37l-.17.11c-.29.18-.77.18-1.06 0l-.25-.15C9.44 3.9 6.26 2.84 4.16 2.67 2.97 2.57 2 3.47 2 4.66v12.08c0 .96.78 1.86 1.74 1.98l.29.04c2.17.29 5.52 1.39 7.44 2.44l.04.02c.27.15.7.15.96 0 1.92-1.06 5.28-2.17 7.46-2.46l.33-.04c.96-.12 1.74-1.02 1.74-1.98zM12 5.49v15M7.75 8.49H5.5M8.5 11.49h-3"/></svg>`,
  command: `<svg class="icon-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M16 8H8v8h8V8zM5 22c1.65 0 3-1.35 3-3v-3H5c-1.65 0-3 1.35-3 3s1.35 3 3 3zM5 8h3V5c0-1.65-1.35-3-3-3S2 3.35 2 5s1.35 3 3 3zM16 8h3c1.65 0 3-1.35 3-3s-1.35-3-3-3-3 1.35-3 3v3zM19 22c1.65 0 3-1.35 3-3s-1.35-3-3-3h-3v3c0 1.65 1.35 3 3 3z"/></svg>`,
  // The command palette (lin-keyboard, its two dots at upstream's stroke 2).
  keyboard: `<svg class="icon-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M7.5 4h9c.62 0 1.17.02 1.66.09 2.63.29 3.34 1.53 3.34 4.91v6c0 3.38-.71 4.62-3.34 4.91-.49.07-1.04.09-1.66.09h-9c-.62 0-1.17-.02-1.66-.09C3.21 19.62 2.5 18.38 2.5 15V9c0-3.38.71-4.62 3.34-4.91C6.33 4.02 6.88 4 7.5 4zM13.5 10H17M7 15.5h10"/><path stroke-width="2" d="M10.095 10h.009M7.095 10h.009"/></svg>`,
  documentCode: `<svg class="icon-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M21 7v10c0 3-1.5 5-5 5H8c-3.5 0-5-2-5-5V7c0-3 1.5-5 5-5h8c3.5 0 5 2 5 5z"/><path d="M14.5 4.5v2c0 1.1.9 2 2 2h2M10 13l-2 2 2 2M14 13l2 2-2 2"/></svg>`,
  // Download's three forms of a note (downloadMenuItems), all in the download
  // glyph's own folded-corner outline: the Markdown file, with lines of text in it
  // (lin-document-text-1), the PDF, documentSketch above (lin-document-sketch),
  // and the Word file (lin-document-favorite), the one free glyph of that outline.
  documentText1: `<svg class="icon-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M22 10v5c0 5-2 7-7 7H9c-5 0-7-2-7-7V9c0-5 2-7 7-7h5"/><path d="M22 10h-4c-3 0-4-1-4-4V2l8 8zM7 13h6M7 17h4"/></svg>`,
  documentFavorite: `<svg class="icon-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M22 10v5c0 5-2 7-7 7H9c-5 0-7-2-7-7V9c0-5 2-7 7-7h5"/><path d="M22 10h-4c-3 0-4-1-4-4V2l8 8zM6.62 15.73c-.33-1.03.06-2.3 1.13-2.65.57-.18 1.27-.03 1.66.52.37-.57 1.1-.7 1.66-.52 1.08.35 1.46 1.62 1.14 2.65-.51 1.63-2.3 2.48-2.8 2.48-.49-.01-2.26-.84-2.79-2.48z"/></svg>`,
  quoteDownSquare: `<svg class="icon-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M9 22h6c5 0 7-2 7-7V9c0-5-2-7-7-7H9C4 2 2 4 2 9v6c0 5 2 7 7 7z"/><path d="M7 12.16h2.68c.71 0 1.19.54 1.19 1.19v1.49c0 .65-.48 1.19-1.19 1.19H8.19A1.2 1.2 0 017 14.84v-2.68M7 12.16c0-2.79.52-3.26 2.09-4.19M13.14 12.16h2.68c.71 0 1.19.54 1.19 1.19v1.49c0 .65-.48 1.19-1.19 1.19h-1.49a1.2 1.2 0 01-1.19-1.19v-2.68M13.14 12.16c0-2.79.52-3.26 2.09-4.19"/></svg>`,
  grid2: `<svg class="icon-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M9 22h6c5 0 7-2 7-7V9c0-5-2-7-7-7H9C4 2 2 4 2 9v6c0 5 2 7 7 7zM2 12h20M12 2v20"/></svg>`,
  minus: `<svg class="icon-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M6 12h12"/></svg>`,
  task: `<svg class="icon-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M11 19.5h10M11 12.5h10M11 5.5h10M3 5.5l1 1 3-3M3 12.5l1 1 3-3M3 19.5l1 1 3-3"/></svg>`,
  clipboardTick: `<svg class="icon-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M9.31 14.7l1.5 1.5 4-4"/><path stroke-miterlimit="10" d="M10 6h4c2 0 2-1 2-2 0-2-1-2-2-2h-4C9 2 8 2 8 4s1 2 2 2z"/><path stroke-miterlimit="10" d="M16 4.02c3.33.18 5 1.41 5 5.98v6c0 4-1 6-6 6H9c-5 0-6-2-6-6v-6c0-4.56 1.67-5.8 5-5.98"/></svg>`,
  eraser1: `<svg class="icon-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M9 22h12M2.91 17.58l3.51 3.51a3 3 0 004.24 0l10.43-10.43a3 3 0 000-4.24l-3.51-3.51a3 3 0 00-4.24 0L2.91 13.34a3 3 0 000 4.24zM7.12 9.13l7.75 7.75M3.52 17.66L9.17 12M6.34 20.49L12 14.83"/></svg>`,
  scissor2: `<svg class="icon-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M9 22h6c5 0 7-2 7-7V9c0-5-2-7-7-7H9C4 2 2 4 2 9v6c0 5 2 7 7 7z"/><path d="M8.42 10.9a1.92 1.92 0 100-3.84 1.92 1.92 0 000 3.84zM8.42 16.94a1.92 1.92 0 100-3.84 1.92 1.92 0 000 3.84zM17.5 8.7l-7.34 5.49M17.5 15.28l-7.34-5.49"/></svg>`,
  documentCopy: `<svg class="icon-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M17 13.4v3c0 4-1.6 5.6-5.6 5.6H7.6c-4 0-5.6-1.6-5.6-5.6v-3.8C2 8.6 3.6 7 7.6 7h3"/><path d="M17 13.4h-3.2c-2.4 0-3.2-.8-3.2-3.2V7l6.4 6.4zM11.6 2h4M7 5c0-1.66 1.34-3 3-3h2.62M22 8v6.19c0 1.55-1.26 2.81-2.81 2.81M22 8h-3c-2.25 0-3-.75-3-3V2l6 6z"/></svg>`,
  document: `<svg class="icon-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M22 10v5c0 5-2 7-7 7H9c-5 0-7-2-7-7V9c0-5 2-7 7-7h5"/><path d="M22 10h-4c-3 0-4-1-4-4V2l8 8z"/></svg>`,
  // lin-more: a row's right-click menu, as a button on touch screens.
  more: `<svg class="icon-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M5 10c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2zM19 10c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2zM12 10c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2z"/></svg>`,
};

// ─── SMOOTH ICONS ───────────────────────────────────
// With a graphics card, Chrome smooths a drawn line in only four steps (Chromium
// issue 40827297), so on a screen of normal density the icons look jagged beside
// the text. A bitmap keeps every step. So each icon is drawn once by the
// processor and its svg shows that bitmap in its own colour. The element, its
// size and its colour rules stay as they are; in print, in high contrast and
// wherever this cannot run, the svg paints itself.
const SMOOTH_ICON = ".icon-svg, .modal-warning-svg, .modal-prompt-svg";
const iconBitmaps = new Map();
const iconBitmapSheet =
  "adoptedStyleSheets" in document ? new CSSStyleSheet() : null;

// The number of the bitmap for one drawing at one size, made on first use.
function iconBitmapId(drawing, size, stroke) {
  // Twice the pixels it covers, so it is still sharp when it grows under the pointer.
  const px = Math.round(2 * size * devicePixelRatio);
  const key = `${px} ${stroke} ${drawing}`;
  const known = iconBitmaps.get(key);
  if (known) return known;
  const id = String(iconBitmaps.size + 1);
  iconBitmaps.set(key, id);
  const img = new Image();
  img.onload = () => {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = px;
    // willReadFrequently is what keeps this canvas off the graphics card.
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    ctx.drawImage(img, 0, 0, px, px);
    iconBitmapSheet.insertRule(
      `@media screen and (forced-colors: none) { svg[data-bitmap="${id}"] { stroke: none; background: currentColor; mask: url(${canvas.toDataURL()}) center / 100% 100% no-repeat; } }`,
    );
  };
  img.src =
    "data:image/svg+xml," +
    encodeURIComponent(
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="${px}" height="${px}" fill="none" stroke="#000" ${stroke}>${drawing}</svg>`,
    );
  return id;
}

function smoothIcons(roots) {
  const icons = new Set();
  for (const root of roots) {
    if (root.nodeType !== Node.ELEMENT_NODE) continue;
    if (root.matches(SMOOTH_ICON)) icons.add(root);
    for (const svg of root.querySelectorAll(SMOOTH_ICON)) icons.add(svg);
  }
  // Every size is read before anything is written: one style pass for them all.
  const read = Array.from(icons, (svg) => {
    const s = getComputedStyle(svg);
    return {
      svg,
      size: parseFloat(s.width),
      stroke: `stroke-width="${s.strokeWidth}" stroke-linecap="${s.strokeLinecap}" stroke-linejoin="${s.strokeLinejoin}" stroke-miterlimit="${s.strokeMiterlimit}"`,
      // The off-site line is a live layer over the cloud, not part of its drawing.
      drawing: svg.innerHTML.replace(/<path[^>]*offsite-trace[^>]*><\/path>/, ""),
    };
  });
  for (const { svg, size, stroke, drawing } of read)
    if (size) svg.dataset.bitmap = iconBitmapId(drawing, size, stroke);
}

if (iconBitmapSheet) {
  document.adoptedStyleSheets = [...document.adoptedStyleSheets, iconBitmapSheet];
  // Runs before the next paint, so a redrawn list never shows its raw icons.
  new MutationObserver((changes) =>
    smoothIcons(changes.flatMap((c) => [...c.addedNodes])),
  ).observe(document.body, { childList: true, subtree: true });
  // Now, and again whenever zoom or another screen changes the pixel density.
  const drawForDensity = () => {
    smoothIcons([document.body]);
    matchMedia(`(resolution: ${devicePixelRatio}dppx)`).addEventListener(
      "change",
      drawForDensity,
      { once: true },
    );
  };
  drawForDensity();
}

const AUTH_MAGIC_SENTINEL = "LUCID_VAULT_AUTHENTICATED_V1";

// First-run view: editor + preview stacked top/bottom (works on any screen width).
const DEFAULT_VIEW_MODE = "split-vertical";

// --- STATE ---
const state = {
  folders: [],
  notes: [],
  authVerifier: null,
  activeNoteId: null,
  activeFolderId: null,
  searchQuery: "",
  encryptionKey: null,
  writeToken: null, // bearer token for vault writes; derived on unlock, cleared on lock
  saveTimeout: null,
  unsaved: false, // a save did not reach the vault: this tab holds changes it lacks (noteUnsaved)
  pendingNoteId: null, // note the debounced save is bound to (J-02)
  rawStore: null, // encrypted store exactly as received from the server
  kdf: null, // { algo, iterations, salt } — per-vault, from the store
  schemaVersion: null,
  openFolderIds: new Set(),
  openTagNames: new Set(),
  tagLibrary: [], // declared tags; survive having no carrier
  treeFocusId: null,
  dragNoteId: null,
  trashPreviewId: null, // trashed note shown READ-ONLY in the center pane; never the editor
  viewMode: DEFAULT_VIEW_MODE, // see DEFAULT_VIEW_MODE — single source of truth (J-07)
  explorerMode: "folders", // a key of EXPLORER_MODES: 'folders' | 'tags' | 'pinned'
  decryptedTitleCache: new Map(),
  storeLoaded: false, // false until the server has answered GET /api/kdf — gates the lock screen mode (J-10)
  // A vault is set up on the server (GET /api/kdf). Its check value (authVerifier)
  // and its records come only with the passphrase (server.js, WHO MAY ASK), so
  // before unlock this is what says "a vault exists".
  vaultSetUp: false,
  // True only while folders/notes/tags in memory are PLAINTEXT. Set false the
  // moment ciphertext lands in state (load, unlock re-read, lock) and true
  // only after decryption completes. saveStore refuses otherwise: encrypting
  // ciphertext a second time produced ENC:-prefixed "tags" that the library
  // then kept forever (the union never forgets).
  vaultPlain: false,
  // The server's ETag for the vault this tab last read or wrote. Every save sends
  // it back as If-Match, so a save built on an older vault is refused instead of
  // silently overwriting what another tab, device or restore wrote meanwhile.
  etag: null,
  // What the server held at that ETag, as plaintext signatures per record plus the
  // order of each list: the common ancestor that changes from elsewhere are merged
  // against (see mergeServerState), and what a save's change list is built from.
  syncBase: null,
  // Id of the note whose other version (a clash kept by the merge) is on screen
  // instead of this tab's own; null when the note shows its own text.
  conflictView: null,
};

// --- API PATH ---
function apiPath(endpoint) {
  // Strip an explicit document segment first: a user landing on /index.html would
  // otherwise get API paths like /index.html/api/store, which 404 and shove the
  // lock screen into its failure mode for no real reason.
  const base = window.location.pathname
    .replace(/\/index\.html?$/i, "")
    .replace(/\/+$/, "");
  return base + "/" + endpoint;
}

// --- RECORD IDS ---
// Random, not `Date.now()`. Record ids are the one thing in the vault that is NOT
// encrypted — the server has to be able to address a note without reading it — so
// anything encoded in an id is handed over in clear. A timestamp id publishes the
// exact creation time of every note and folder, which is precisely the metadata the
// rest of the vault boundary exists to withhold. It also collides for two records
// created in the same millisecond. Mirrors server.js newId(), byte width included.
function newId(prefix) {
  const bytes = crypto.getRandomValues(new Uint8Array(8));
  return (
    prefix +
    "-" +
    [...bytes].map((b) => b.toString(16).padStart(2, "0")).join("")
  );
}

// ─── MODAL FOCUS MANAGEMENT (A-02) ─────────────────
// Without this, Tab walks out of an open dialog into the page behind it and the
// invoking control loses focus when the dialog closes.
const FOCUSABLE =
  'button:not([disabled]), [href], input:not([disabled]), select, textarea, [tabindex]:not([tabindex="-1"])';

function trapFocus(modal) {
  const previouslyFocused = document.activeElement;
  function onKeydown(e) {
    if (e.key !== "Tab") return;
    const items = [...modal.querySelectorAll(FOCUSABLE)].filter(
      (el) => el.offsetParent !== null,
    );
    if (!items.length) return;
    const first = items[0],
      last = items[items.length - 1];
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  }
  modal.addEventListener("keydown", onKeydown);
  // Returns a cleanup that also restores focus to whatever opened the dialog.
  return () => {
    modal.removeEventListener("keydown", onKeydown);
    if (previouslyFocused && previouslyFocused.focus) previouslyFocused.focus();
  };
}

// ─── IN-APP MODALS ─────────────────────────────────
// The confirmation dialog defaults to deleting: the warning glyph and a red
// "Delete". A dialog about something else names its own subject: opts.icon (an
// ICONS key), opts.confirmLabel, and opts.tone "primary" when the action can be
// undone. The default glyph is the markup index.html ships, read once.
let confirmDefaultIcon = null;
function showConfirmModal(title, message, opts = {}) {
  return new Promise((resolve) => {
    const modal = document.getElementById("modal-confirm");
    const titleEl = document.getElementById("modal-confirm-title");
    const msgEl = document.getElementById("modal-confirm-msg");
    const iconEl = document.getElementById("modal-confirm-icon");
    const cancelBtn = document.getElementById("modal-btn-cancel");
    const dangerBtn = document.getElementById("modal-btn-danger");

    titleEl.textContent = title;
    msgEl.textContent = message;
    if (iconEl) {
      if (confirmDefaultIcon === null) confirmDefaultIcon = iconEl.innerHTML;
      iconEl.innerHTML =
        opts.icon && ICONS[opts.icon]
          ? ICONS[opts.icon].replace("icon-svg", "modal-warning-svg")
          : confirmDefaultIcon;
    }
    dangerBtn.textContent = opts.confirmLabel || "Delete";
    dangerBtn.className =
      opts.tone === "primary" ? "btn-modal-primary" : "btn-modal-danger";
    modal.classList.remove("hidden");
    const releaseFocus = trapFocus(modal);
    cancelBtn.focus(); // safe default on a destructive dialog

    function cleanup() {
      modal.classList.add("hidden");
      cancelBtn.removeEventListener("click", onCancel);
      dangerBtn.removeEventListener("click", onDanger);
      modal.removeEventListener("keydown", onKeyDown);
      releaseFocus();
    }

    function onCancel() {
      cleanup();
      resolve(false);
    }
    function onDanger() {
      cleanup();
      resolve(true);
    }
    // A-03: the destructive dialog is the one that most needs an escape route.
    function onKeyDown(e) {
      if (e.key === "Escape") {
        e.preventDefault();
        e.stopPropagation();
        onCancel();
      }
    }

    cancelBtn.addEventListener("click", onCancel);
    dangerBtn.addEventListener("click", onDanger);
    modal.addEventListener("keydown", onKeyDown);
  });
}

// The prompt dialog serves folders, notes AND tags — icon and placeholder must
// match the subject or the dialog lies about what it edits.
const PROMPT_FOLDER_ICON = `<svg class="modal-prompt-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M12.06 16.5v-5M14.5 14h-5"/><path d="M22 11v6c0 4-1 5-5 5H7c-4 0-5-1-5-5V7c0-4 1-5 5-5h1.5c1.5 0 1.83.44 2.4 1.2l1.5 2c.38.5.6.8 1.6.8h3c4 0 5 1 5 5z"/></svg>`;

function showPromptModal(title, message, defaultValue = "", opts = {}) {
  return new Promise((resolve) => {
    const modal = document.getElementById("modal-prompt");
    const titleEl = document.getElementById("modal-prompt-title");
    const msgEl = document.getElementById("modal-prompt-msg");
    const inputEl = document.getElementById("modal-prompt-input");
    const iconEl = document.getElementById("modal-prompt-icon");
    const cancelBtn = document.getElementById("modal-prompt-btn-cancel");
    const submitBtn = document.getElementById("modal-prompt-btn-submit");

    titleEl.textContent = title;
    msgEl.textContent = message;
    inputEl.placeholder = opts.placeholder || "Name";
    inputEl.setAttribute("aria-label", opts.placeholder || "Name");
    if (iconEl)
      iconEl.innerHTML =
        opts.icon && ICONS[opts.icon]
          ? ICONS[opts.icon].replace("icon-svg", "modal-prompt-svg")
          : PROMPT_FOLDER_ICON;
    inputEl.value = defaultValue;
    modal.classList.remove("hidden");
    const releaseFocus = trapFocus(modal);
    inputEl.focus();
    inputEl.select();

    function cleanup() {
      modal.classList.add("hidden");
      cancelBtn.removeEventListener("click", onCancel);
      submitBtn.removeEventListener("click", onSubmit);
      inputEl.removeEventListener("keydown", onKeyDown);
      releaseFocus();
    }

    function onCancel() {
      cleanup();
      resolve(null);
    }
    function onSubmit() {
      const val = inputEl.value.trim();
      cleanup();
      resolve(val || null);
    }
    function onKeyDown(e) {
      // preventDefault matters here: cleanup() restores focus to the control that
      // opened this dialog, and without it the same Enter — or its key-repeat —
      // reaches that control and reopens the dialog, which looks exactly like the
      // dialog refusing to close.
      if (e.key === "Enter") {
        e.preventDefault();
        e.stopPropagation();
        onSubmit();
      }
      if (e.key === "Escape") {
        e.preventDefault();
        e.stopPropagation();
        onCancel();
      }
    }

    cancelBtn.addEventListener("click", onCancel);
    submitBtn.addEventListener("click", onSubmit);
    inputEl.addEventListener("keydown", onKeyDown);
  });
}

// A notice: something to read and close, with one button. Unlike the two dialogs
// above it asks nothing, and code can close it (closeNoticeModal) once what it
// reported is over.
let closeNoticeHook = null;
function showNoticeModal(title, message, opts = {}) {
  closeNoticeModal();
  const modal = document.getElementById("modal-notice");
  const iconEl = document.getElementById("modal-notice-icon");
  const okBtn = document.getElementById("modal-notice-btn-ok");
  document.getElementById("modal-notice-title").textContent = title;
  document.getElementById("modal-notice-msg").textContent = message;
  iconEl.innerHTML =
    opts.icon && ICONS[opts.icon]
      ? ICONS[opts.icon].replace("icon-svg", "modal-prompt-svg")
      : "";
  okBtn.textContent = opts.okLabel || "OK";
  modal.classList.remove("hidden");
  const releaseFocus = trapFocus(modal);
  okBtn.focus();

  function close() {
    modal.classList.add("hidden");
    okBtn.removeEventListener("click", close);
    modal.removeEventListener("keydown", onKeyDown);
    releaseFocus();
    closeNoticeHook = null;
  }
  // As in the prompt: the Enter that closes it must not reach the control focus
  // returns to (the editor would take it as a new line).
  function onKeyDown(e) {
    if (e.key === "Escape" || e.key === "Enter") {
      e.preventDefault();
      e.stopPropagation();
      close();
    }
  }
  okBtn.addEventListener("click", close);
  modal.addEventListener("keydown", onKeyDown);
  closeNoticeHook = close;
}

function closeNoticeModal() {
  if (closeNoticeHook) closeNoticeHook();
}

// ─── OFF-SITE BACKUP: CONNECTING AND RESTORING ─────
// Shared by the cloud panel (an unlocked vault) and the lock screen (a new
// install bringing its vault back). The fields are the S3 protocol's, so any
// provider that speaks it fits without being named here. Keys go to the server
// and are never served back: a key field left empty keeps the key the server
// already holds, from the storage connected now or from data/offsite.env.
const OFFSITE_FIELDS = [
  { name: "endpoint", label: "Endpoint", type: "url", placeholder: "https://", from: (t) => t.endpoint },
  { name: "bucket", label: "Bucket", placeholder: "Bucket name", from: (t) => t.bucket },
  { name: "accessKeyId", label: "Access key ID", secret: true },
  { name: "secretAccessKey", label: "Secret access key", secret: true, masked: true },
  { name: "region", label: "Region", placeholder: "auto", from: (t) => t.region },
  { name: "prefix", label: "Folder", placeholder: "lucid", from: (t) => t.prefix },
];

// ─── SECRET FIELDS ─────────────────────────────────
// The passphrase and the storage key: no browser may offer to save what is typed.
// A field comes here before anything is typed in it, and never as type=password.
// - Chrome leaves a password field alone when it says one-time-code; it ignores "off".
// - Firefox offers for every field that was ever a password field, whatever it says.
//   On a computer it gets an ordinary field that draws its own dots (.is-masked);
//   "off" keeps what is typed out of the open tabs Firefox writes to disk.
// - Phones and tablets keep the real password field: only there does their keyboard
//   learn nothing. Firefox for Android does not offer while someone types, but does
//   when a form is sent: `inForm`, for the storage key, which is pasted, not typed.
function secretField(input, inForm = false) {
  const ownDots =
    "mozInnerScreenX" in window && (inForm || !window.matchMedia(TOUCH_MQ).matches);
  input.autocomplete = ownDots ? "off" : "one-time-code";
  if (!ownDots) input.type = "password";
  input.classList.toggle("is-masked", ownDots);
}

// The eye: what is typed, or dots.
function showSecret(input, show) {
  if (input.autocomplete === "off") input.classList.toggle("is-masked", !show);
  else input.type = show ? "text" : "password";
}

// A password field's text cannot be copied or dragged out. Nor can this one's.
for (const taking of ["copy", "cut", "dragstart"]) {
  document.addEventListener(taking, (e) => {
    if (document.activeElement?.classList.contains("is-masked")) e.preventDefault();
  });
}

// An endpoint's first label is often an account id (a long hex string), which
// says nothing to a person; the rest of the host names the provider.
function offsiteWhere(target) {
  return `${target.bucket} on ${target.host.replace(/^[0-9a-f]{16,}\./i, "")}`;
}

// The cloud panel's status line: whether copies arrive, and where they go. The
// tooltip carries the whole place, who set it, the last copy, and a failure's
// full wording.
function offsiteStatusLine(offsite) {
  const t = offsite && offsite.target;
  if (!t) return { text: "Off-site backup: off", detail: "Off-site backup: off", bad: false };
  const where = offsiteWhere(t);
  const last = offsite.lastOk
    ? ` Last copy ${new Date(offsite.lastOk).toLocaleTimeString()}.`
    : "";
  const detail = `Bucket ${t.bucket}, folder ${t.prefix}/, at ${t.endpoint}. ${
    t.source === "installer" ? "Set by the installer, in .env." : "Connected in the app."
  }${last}`;
  if (!offsite.configured || offsite.lastError)
    return {
      text: `Off-site backup failing: ${offsite.reason}`,
      detail: offsite.lastError ? `${detail} ${offsite.lastError}` : detail,
      bad: true,
    };
  if (!offsite.lastOk)
    return { text: `Off-site backup: starting (${where})`, detail, bad: false };
  if (offsite.behind)
    return { text: `Off-site backup: copying (${where})`, detail, bad: false };
  return { text: `Off-site backup: up to date (${where})`, detail, bad: false };
}

// The backup endpoints, with the vault's write key when this tab holds one. A
// vault not set up yet has no owner, and the server asks for none. A refusal
// throws the server's own words.
async function backupRequest(method, endpoint, body) {
  const headers = { "Content-Type": "application/json" };
  if (state.writeToken) headers.Authorization = "Bearer " + state.writeToken;
  let res;
  try {
    res = await fetch(apiPath(endpoint), {
      method,
      headers,
      cache: "no-store",
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch (err) {
    throw new Error("Server unreachable");
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.message || `Server refused (HTTP ${res.status})`);
  return data;
}

// Settings the host's owner left in data/offsite.env, to fill the form with: the
// endpoint, bucket, region and folder, and which keys it holds (never the keys).
async function loadOffsitePreset() {
  try {
    return (await backupRequest("GET", "api/backup/preset")).preset || null;
  } catch (err) {
    return null;
  }
}

// Opens the file picker for a vault file (the hidden #vault-file-input) and reads
// what is picked. A touch screen gets no filter: an iPhone greys out a file type
// it does not know. The shape is checked here only to say so at once; the server
// checks the file properly.
function pickVaultFile(onVault, onFail) {
  const input = document.getElementById("vault-file-input");
  if (!input) return;
  input.accept = isTouchPointer() ? "" : ".lucid,application/json";
  input.value = "";
  // Opening the picker is not a click elsewhere: a panel it was opened from stays.
  input.onclick = (e) => e.stopPropagation();
  input.onchange = async () => {
    const file = input.files && input.files[0];
    input.value = "";
    if (!file) return;
    let vault = null;
    try {
      vault = JSON.parse(await file.text());
    } catch (err) {
      vault = null;
    }
    if (
      !vault ||
      typeof vault !== "object" ||
      !Array.isArray(vault.notes) ||
      !vault.kdf ||
      !vault.authVerifier
    ) {
      onFail(`Not a LucID vault file: ${file.name}`);
      return;
    }
    onVault(vault, file.name);
  };
  input.click();
}

function showBackupResult(el, text, tone) {
  el.textContent = text;
  el.classList.toggle("error", tone === "error");
  el.classList.toggle("ok", tone === "ok");
}

// The settings fields, filled from the storage connected now, or else from
// data/offsite.env. A key field shows where its key comes from when left empty.
// values() reads what is typed.
function buildOffsiteFields(target, preset) {
  const fields = document.createElement("div");
  fields.className = "backup-fields";
  const inputs = {};
  for (const f of OFFSITE_FIELDS) {
    const label = document.createElement("label");
    label.htmlFor = "offsite-" + f.name;
    label.textContent = f.label;
    const input = document.createElement("input");
    input.id = "offsite-" + f.name;
    input.className = "modal-input";
    input.type = f.type || "text";
    input.autocomplete = "off";
    if (f.masked) secretField(input, true);
    input.spellcheck = false;
    // Names, addresses and keys: a phone keyboard must not capitalise or
    // "correct" them (autocorrect is Safari's own attribute).
    input.autocapitalize = "off";
    input.setAttribute("autocorrect", "off");
    if (f.secret) {
      input.placeholder = target
        ? "Unchanged"
        : preset && preset.keys[f.name]
          ? `From ${preset.file}`
          : "";
    } else {
      input.placeholder = f.placeholder || "";
      input.value = (target ? f.from(target) : preset && preset.values[f.name]) || "";
    }
    inputs[f.name] = input;
    fields.append(label, input);
  }
  const values = () => {
    const out = {};
    for (const [name, input] of Object.entries(inputs)) out[name] = input.value.trim();
    return out;
  };
  return { fields, values };
}

// States are often seconds apart, so their times carry the seconds. The year is
// left out when it is this year's, so a row fits on one line.
function formatStateTime(iso) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  if (d.getFullYear() !== new Date().getFullYear())
    return d.toLocaleString(undefined, { dateStyle: "medium", timeStyle: "medium" });
  return d.toLocaleString(undefined, {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
}

// A state from before the vault was set up: the starter notes. Listed, never
// restored, since the server would be left without an owner.
const UNCLAIMED_STATE = "before setup";

function backupStateWhat(s) {
  return (
    `${s.notes} note${s.notes === 1 ? "" : "s"}, ${s.folders} folder${s.folders === 1 ? "" : "s"}` +
    (s.source === "restore" && s.restoredFrom ? `, restore of ${s.restoredFrom}` : "") +
    (s.fromFile ? ", from a file" : "")
  );
}

// One saved state: its revision, when it was saved, what it holds, and where it
// is when that tells the states apart. With onPick it is a button; without, a
// fact (the state the vault is in now).
function buildBackupStateRow(s, where, onPick) {
  const row = document.createElement(onPick ? "button" : "div");
  row.className = "context-menu-item backup-state" + (onPick ? "" : " is-static");
  const parts = [
    ["backup-state-rev", `Revision ${s.rev}`],
    ["backup-state-when", formatStateTime(s.writtenAt)],
    ["backup-state-detail", where ? `${backupStateWhat(s)}, ${where}` : backupStateWhat(s)],
  ];
  for (const [cls, text] of parts) {
    const span = document.createElement("span");
    span.className = cls;
    span.textContent = text;
    row.appendChild(span);
  }
  // A narrow list cuts the detail short; the tooltip carries all of it.
  row.title = parts.map((p) => p[1]).join(", ");
  if (onPick) {
    row.type = "button";
    row.addEventListener("click", onPick);
  }
  return row;
}

// ─── E2EE CRYPTO ───────────────────────────────────
// ─── KDF PARAMETERS (S-01 / S-02) ──────────────────
// The salt is RANDOM PER VAULT and stored (unencrypted, as it must be) in the
// store. It is not secret; its job is to make every vault's key derivation
// unique, so one precomputed table cannot attack multiple vaults and the same
// passphrase never yields the same key on two installs.
const KDF_DEFAULTS = {
  algo: "PBKDF2-SHA256",
  iterations: 600000,
  hash: "SHA-256",
};
const SCHEMA_VERSION = 2;

// The glyph that marks a pinned note: on its row, in its context menu, and on the
// toolbar button. One constant so the three can never disagree.
const PIN_GLYPH = "pin";

function bytesToB64(bytes) {
  return btoa(String.fromCharCode(...bytes));
}
function b64ToBytes(b64) {
  const raw = atob(b64);
  const out = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
  return out;
}
function newKdfParams() {
  return {
    algo: KDF_DEFAULTS.algo,
    iterations: KDF_DEFAULTS.iterations,
    salt: bytesToB64(crypto.getRandomValues(new Uint8Array(16))),
  };
}

// The key settings a vault may be opened with: never weaker than LucID makes
// (PBKDF2-SHA256, 600,000 iterations or more, a salt of 16 bytes or more), and
// not so many iterations that deriving the key would hang the tab. An absent algo
// or iteration count means LucID's own, as vaults written since 2.0.0 read.
const KDF_MAX_ITERATIONS = 10000000;
function kdfAllowed(kdf) {
  if (!kdf || typeof kdf.salt !== "string") return false;
  if (kdf.algo !== undefined && kdf.algo !== KDF_DEFAULTS.algo) return false;
  const it = kdf.iterations;
  if (it !== undefined && (!Number.isInteger(it) || it < KDF_DEFAULTS.iterations || it > KDF_MAX_ITERATIONS)) return false;
  try {
    return b64ToBytes(kdf.salt).length >= 16;
  } catch (e) {
    return false;
  }
}

async function deriveKey(passphrase, kdf) {
  if (!window.crypto || !window.crypto.subtle) {
    throw new Error("SECURE_CONTEXT_REQUIRED");
  }
  if (!kdf || !kdf.salt) throw new Error("KDF_PARAMS_MISSING");
  const enc = new TextEncoder();
  const km = await crypto.subtle.importKey(
    "raw",
    enc.encode(passphrase),
    "PBKDF2",
    false,
    ["deriveKey"],
  );
  return crypto.subtle.deriveKey(
    {
      name: "PBKDF2",
      salt: b64ToBytes(kdf.salt),
      iterations: kdf.iterations || KDF_DEFAULTS.iterations,
      hash: KDF_DEFAULTS.hash,
    },
    km,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"],
  );
}

// ─── WRITE AUTHORIZATION (CWE-306) ─────────────────
// The server replaces the whole vault on every write, so it has to know the
// writer holds the passphrase, without ever being able to decrypt. A second key
// is derived from the same passphrase with a fixed label appended to the salt,
// so it is unrelated to the encryption key, and it is used for one thing only:
// signing that label. The signature is the bearer token every write carries; the
// server keeps only its SHA-256 (server.js writeAuth). The encryption key above is
// derived exactly as before, so every existing vault still opens.
const WRITE_AUTH_LABEL = "lucid-write-auth-v1";

async function deriveWriteAuthKey(passphrase, kdf) {
  if (!window.crypto || !window.crypto.subtle) {
    throw new Error("SECURE_CONTEXT_REQUIRED");
  }
  if (!kdf || !kdf.salt) throw new Error("KDF_PARAMS_MISSING");
  const enc = new TextEncoder();
  const km = await crypto.subtle.importKey(
    "raw",
    enc.encode(passphrase),
    "PBKDF2",
    false,
    ["deriveKey"],
  );
  const salt = new Uint8Array([
    ...b64ToBytes(kdf.salt),
    ...enc.encode(WRITE_AUTH_LABEL),
  ]);
  return crypto.subtle.deriveKey(
    {
      name: "PBKDF2",
      salt,
      iterations: kdf.iterations || KDF_DEFAULTS.iterations,
      hash: KDF_DEFAULTS.hash,
    },
    km,
    { name: "HMAC", hash: "SHA-256", length: 256 },
    false,
    ["sign"],
  );
}

async function writeAuthToken(writeAuthKey) {
  const sig = await crypto.subtle.sign(
    "HMAC",
    writeAuthKey,
    new TextEncoder().encode(WRITE_AUTH_LABEL),
  );
  return bytesToB64(new Uint8Array(sig));
}

// ─── SESSION KEYS (S-03) ───────────────────────────
// The master passphrase is never persisted, and neither are the two keys derived
// from it: they live only in this page's memory (state.encryptionKey, and the
// write token made from the write key), so a reload, a closed tab or a tab the
// browser discarded asks for the passphrase again.
//
// Up to 3.4.0 both keys were kept in IndexedDB so a reload stayed unlocked.
// "Non-extractable" only stops scripts: the browser wrote their raw bytes into its
// profile on disk, readable by any program that copies the profile, and they stayed
// there after the tab closed. Deleting them did not take them off the disk either:
// tested in Chrome, deleting the record (what Lock did) and deleting the whole
// database both left the bytes in the profile's files, and only clearing the site's
// data removed them.
//
// Every page load removes what an older version stored, the key database and this
// tab's token, so a page can no longer reach those keys. The bytes leave the disk
// when the browser rewrites its storage, or at once when the site's data is cleared
// (README, Session handling).
const LEGACY_KEY_DB = "lucid-vault";
const LEGACY_SESSION_TOKEN = "lucid-session";

function removeLegacySessionKeys() {
  try {
    sessionStorage.removeItem(LEGACY_SESSION_TOKEN);
  } catch (e) {
    /* storage unavailable: nothing was kept there either */
  }
  try {
    indexedDB.deleteDatabase(LEGACY_KEY_DB);
  } catch (e) {
    /* IndexedDB unavailable: nothing was kept there either */
  }
}

function bytesToBase64(bytes) {
  let bin = "";
  const len = bytes.byteLength;
  const chunkSize = 0x8000;
  for (let i = 0; i < len; i += chunkSize) {
    bin += String.fromCharCode.apply(
      null,
      bytes.subarray(i, Math.min(i + chunkSize, len)),
    );
  }
  return btoa(bin);
}

async function encryptText(text, key) {
  // S-06: fail CLOSED. Returning plaintext when the key is missing would silently
  // write unencrypted notes to the server while the UI still claims E2EE.
  if (!key) throw new Error("ENCRYPT_WITHOUT_KEY");
  const enc = new TextEncoder();
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ct = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv },
    key,
    enc.encode(text),
  );
  const buf = new Uint8Array(ct);
  const payload = new Uint8Array(iv.length + buf.length);
  payload.set(iv);
  payload.set(buf, iv.length);
  return "ENC:" + bytesToBase64(payload);
}

// S-05: on failure this THROWS. It must never return a placeholder string that
// could land in the editor and then be encrypted back over the real ciphertext.
async function decryptText(data, key) {
  if (!key || !data || !data.startsWith("ENC:")) return data;
  const raw = atob(data.substring(4));
  const buf = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) buf[i] = raw.charCodeAt(i);
  const dec = await crypto.subtle.decrypt(
    { name: "AES-GCM", iv: buf.slice(0, 12) },
    key,
    buf.slice(12),
  );
  return new TextDecoder().decode(dec);
}

// Convenience for the one place a failed decrypt is tolerable (passphrase check).
async function tryDecryptText(data, key) {
  try {
    return await decryptText(data, key);
  } catch (e) {
    return null;
  }
}

// ─── VAULT BOUNDARY (S-07) ─────────────────────────
// EVERYTHING the user authors is encrypted at rest: note titles, note bodies,
// tags, and folder names. Only structural ids, timestamps and the KDF params
// stay in clear (ids are opaque; the salt must be readable to derive the key).
//
// Ciphertext is non-deterministic (random IV per encryption), so the same tag
// encrypts to different bytes each time. Grouping/filtering therefore CANNOT be
// done on ciphertext — the vault is decrypted once into memory on unlock, the
// app works entirely in plaintext, and everything is re-encrypted on save.

// Every field a user writes has been encrypted since 2.0.0 (titles, bodies, folder
// names, tags; the pin since 2.1, the trash flag since 2.2), so in a vault that is
// set up, a field stored without "ENC:" was not written by LucID: something else
// put it there (the server, or a file or backup brought in). Such a record is never
// shown as yours. It stands in the tree under a name that says so, its text is not
// shown at all, and it opens read-only (renderEditorFromState); the next save that
// touches it writes it encrypted, without the planted text.
const UNENCRYPTED_NOTE = "Unencrypted note (not written by LucID)";
const UNENCRYPTED_FOLDER = "Unencrypted folder (not written by LucID)";
const storedPlain = (v) => typeof v === "string" && !v.startsWith("ENC:");

async function decryptVaultIntoState(raw, key) {
  let planted = 0;
  const folders = [];
  for (const f of raw.folders || []) {
    if (storedPlain(f.name) || storedPlain(f.trashed)) {
      planted++;
      folders.push({ ...f, name: UNENCRYPTED_FOLDER, trashed: false, tampered: true });
      continue;
    }
    folders.push({
      ...f,
      name: await decryptText(f.name, key),
      // Absent on vaults written before the trash existed; treat as live.
      trashed:
        f.trashed === undefined
          ? false
          : (await decryptText(f.trashed, key)) === "y",
    });
  }
  const notes = [];
  for (const n of raw.notes || []) {
    if (
      [n.title, n.content, n.pinned, n.trashed, n.conflict].some(storedPlain) ||
      (n.tags || []).some(storedPlain)
    ) {
      planted++;
      notes.push({
        ...n,
        title: UNENCRYPTED_NOTE,
        content: "",
        tags: [],
        pinned: false,
        trashed: false,
        conflict: undefined,
        tampered: true,
      });
      continue;
    }
    const tags = [];
    for (const t of n.tags || []) tags.push(await decryptText(t, key));
    notes.push({
      ...n,
      title: await decryptText(n.title, key),
      content: await decryptText(n.content, key),
      tags,
      // Absent on vaults written before pinning existed; treat as unpinned.
      pinned:
        n.pinned === undefined
          ? false
          : (await decryptText(n.pinned, key)) === "y",
      // Same rule as pinned, same reason: trash membership is metadata about what
      // you keep and discard, so it rides encrypted, never as a bare boolean.
      trashed:
        n.trashed === undefined
          ? false
          : (await decryptText(n.trashed, key)) === "y",
      // The other version of a note changed in two places on the same lines,
      // kept until the user chooses (see mergeNoteVersions). Encrypted whole.
      conflict:
        typeof n.conflict === "string"
          ? JSON.parse(await decryptText(n.conflict, key))
          : undefined,
    });
  }
  // The tag library rides encrypted like every other user string. A tag exists
  // independently of the notes carrying it, so removing it from its last note
  // does not destroy it — it stays available to re-apply.
  const tags = [];
  for (const t of raw.tags || []) {
    if (storedPlain(t)) {
      planted++;
      continue; // a tag in the library that LucID did not write is left out
    }
    tags.push(await decryptText(t, key));
  }
  if (planted)
    console.warn(`Vault: ${planted} record(s) were stored without encryption and are not shown as yours.`);
  return { folders, notes, tags };
}

// ─── STABLE CIPHERTEXT ─────────────────────────────
// Every save used to re-encrypt every field of every record with a fresh IV, so
// every byte of the vault changed on every save, even for notes nobody touched.
// Nothing downstream could then tell what actually changed: the server history
// stored a full new copy of each record per save, and two copies of the vault
// could not be merged. Now each record's ciphertext is kept together with the
// plaintext it was made from, and reused for as long as that plaintext is the
// same. Only what changed is encrypted again, always with a fresh IV, so no IV is
// ever used for two different plaintexts.
//
// The cache holds plaintext signatures, so it lives exactly as long as the key:
// it is replaced whenever a vault is decrypted into memory and wiped on lock.
const cipherCache = { notes: new Map(), folders: new Map(), tags: new Map() };

function clearSyncCaches() {
  cipherCache.notes.clear();
  cipherCache.folders.clear();
  cipherCache.tags.clear();
}

// Deterministic JSON (object keys sorted, undefined dropped): equal plaintext
// always gives an equal signature, whatever order a record's keys were set in.
function canonicalJson(value) {
  if (Array.isArray(value)) {
    return "[" + value.map((v) => (v === undefined ? "null" : canonicalJson(v))).join(",") + "]";
  }
  if (value && typeof value === "object") {
    return (
      "{" +
      Object.keys(value)
        .sort()
        .filter((k) => value[k] !== undefined)
        .map((k) => JSON.stringify(k) + ":" + canonicalJson(value[k]))
        .join(",") +
      "}"
    );
  }
  return JSON.stringify(value);
}

// The plaintext identity of a record. Flags are normalised the way decryption
// produces them (an absent pinned or trashed reads as false), so a record that
// went through a save and a reload compares equal to itself. isEncrypted is
// dropped: it describes the transport, not the content.
function noteSig(n) {
  return canonicalJson({
    ...n,
    isEncrypted: undefined,
    tags: n.tags || [],
    pinned: !!n.pinned,
    trashed: !!n.trashed,
  });
}

function folderSig(f) {
  return canonicalJson({ ...f, trashed: !!f.trashed });
}

function isEncString(v) {
  return typeof v === "string" && v.startsWith("ENC:");
}

// After a vault is decrypted into memory: record what the server holds as the
// merge base, and keep the server's own ciphertext for every record that is FULLY
// encrypted, so saving an untouched record sends back exactly what is stored. A
// record with any plaintext field (the first-run seed) is never reused: it is
// encrypted fresh on the next save, as before.
function adoptSyncBase(raw, plain) {
  clearSyncCaches();
  const base = {
    notes: new Map(),
    folders: new Map(),
    tags: new Set(plain.tags || []),
    order: {
      notes: (plain.notes || []).map((n) => n.id),
      folders: (plain.folders || []).map((f) => f.id),
    },
  };
  (plain.folders || []).forEach((f, i) => {
    const sig = folderSig(f);
    base.folders.set(f.id, sig);
    const r = (raw.folders || [])[i];
    if (
      r &&
      r.id === f.id &&
      isEncString(r.name) &&
      (r.trashed === undefined || isEncString(r.trashed))
    ) {
      cipherCache.folders.set(f.id, { sig, enc: r });
    }
  });
  (plain.notes || []).forEach((n, i) => {
    const sig = noteSig(n);
    base.notes.set(n.id, sig);
    const r = (raw.notes || [])[i];
    if (
      r &&
      r.id === n.id &&
      isEncString(r.title) &&
      isEncString(r.content) &&
      Array.isArray(r.tags) &&
      r.tags.every(isEncString) &&
      (r.pinned === undefined || isEncString(r.pinned)) &&
      (r.trashed === undefined || isEncString(r.trashed)) &&
      (r.conflict === undefined || isEncString(r.conflict))
    ) {
      cipherCache.notes.set(n.id, { sig, enc: r });
    }
  });
  (plain.tags || []).forEach((t, i) => {
    const r = (raw.tags || [])[i];
    if (isEncString(r)) cipherCache.tags.set(t, r);
  });
  state.syncBase = base;
}

// Returns the encrypted vault plus the plaintext signatures of exactly what was
// encrypted, which become the merge base once the server has accepted them. Each
// record is copied before the first await, so a record that changes while the
// vault is being encrypted is sent, and signed, as one consistent state.
async function encryptVaultFromState(key) {
  const sigs = { notes: new Map(), folders: new Map(), tags: new Set() };
  const folders = [];
  for (const live of state.folders) {
    const f = { ...live };
    const sig = folderSig(f);
    sigs.folders.set(f.id, sig);
    const cached = cipherCache.folders.get(f.id);
    if (cached && cached.sig === sig) {
      folders.push(cached.enc);
      continue;
    }
    const enc = {
      ...f,
      name: await encryptText(f.name || "", key),
      trashed: await encryptText(f.trashed ? "y" : "n", key),
      // A mark this browser keeps (decryptVaultIntoState), never sent.
      tampered: undefined,
    };
    cipherCache.folders.set(f.id, { sig, enc });
    folders.push(enc);
  }
  const notes = [];
  for (const live of state.notes) {
    const n = { ...live, tags: [...(live.tags || [])] };
    const sig = noteSig(n);
    sigs.notes.set(n.id, sig);
    const cached = cipherCache.notes.get(n.id);
    if (cached && cached.sig === sig) {
      notes.push(cached.enc);
      continue;
    }
    const tags = [];
    for (const t of n.tags) tags.push(await encryptText(t, key));
    const enc = {
      ...n,
      title: await encryptText(n.title || "", key),
      content: await encryptText(n.content || "", key),
      tags,
      // Encrypted, not a bare boolean: the object spread above would otherwise
      // carry `pinned: true` to the server in clear, handing it the list of
      // notes you care most about — metadata the vault is supposed to hide.
      // Single characters keep both states the same size by construction.
      // ('true'/'false' happen to encrypt to equal lengths too, because 4 and 5
      // bytes fall in the same base64 quantum, but that is luck rather than a
      // property to rely on — 'y'/'n' is equal-length for any encoding.)
      pinned: await encryptText(n.pinned ? "y" : "n", key),
      trashed: await encryptText(n.trashed ? "y" : "n", key),
      // Always set, so the object spread above can never carry it in clear.
      conflict: n.conflict
        ? await encryptText(JSON.stringify(n.conflict), key)
        : undefined,
      // A mark this browser keeps (decryptVaultIntoState), never sent.
      tampered: undefined,
      isEncrypted: true,
    };
    cipherCache.notes.set(n.id, { sig, enc });
    notes.push(enc);
  }
  // Library = every declared tag plus every tag actually in use, so a vault
  // written by an older version gains its library on first save here.
  const library = new Set(state.tagLibrary || []);
  state.notes.forEach((n) => (n.tags || []).forEach((t) => library.add(t)));
  const tags = [];
  for (const t of [...library].sort((a, b) => a.localeCompare(b))) {
    sigs.tags.add(t);
    let enc = cipherCache.tags.get(t);
    if (!enc) {
      enc = await encryptText(t, key);
      cipherCache.tags.set(t, enc);
    }
    tags.push(enc);
  }
  // Records that left the vault leave the cache with it.
  for (const id of [...cipherCache.notes.keys()]) if (!sigs.notes.has(id)) cipherCache.notes.delete(id);
  for (const id of [...cipherCache.folders.keys()]) if (!sigs.folders.has(id)) cipherCache.folders.delete(id);
  for (const t of [...cipherCache.tags.keys()]) if (!sigs.tags.has(t)) cipherCache.tags.delete(t);
  return { folders, notes, tags, sigs };
}

// ─── PERSISTENCE ───────────────────────────────────
// The passphrase token on a request, once this tab holds one (or one is passed:
// an unlock trying the token of what was typed). A set-up vault answers nothing
// without it (server.js, WHO MAY ASK).
function authHeaders(token = state.writeToken, extra = {}) {
  return token ? { ...extra, Authorization: "Bearer " + token } : { ...extra };
}

// A refusal of the passphrase token, with the server's own words: LOCKED_OUT (429,
// too many wrong passphrases from this address, retryAfter seconds) or
// WRONG_PASSPHRASE (401, retryAfter set when this failure started a wait).
class TokenRefused extends Error {
  constructor(res, data) {
    super(res.status === 429 ? "LOCKED_OUT" : "WRONG_PASSPHRASE");
    const header = Number(res.headers.get("Retry-After"));
    this.retryAfter = Number((data && data.retryAfter) || header) || 0;
  }
}

// "4 minutes", "3 hours", "12 days": how long a wait is, in the largest whole unit.
function waitWords(seconds) {
  const units = [
    [365 * 86400, "year"],
    [30 * 86400, "month"],
    [86400, "day"],
    [3600, "hour"],
    [60, "minute"],
    [1, "second"],
  ];
  for (const [size, name] of units) {
    if (seconds >= size) {
      const n = Math.ceil(seconds / size - 0.05);
      return `${n} ${name}${n === 1 ? "" : "s"}`;
    }
  }
  return "1 second";
}

// What the server says before any passphrase: whether a vault is set up here, and
// its key settings, to derive the key and the token from what is typed. Throws on
// any failure so each caller decides what unreachable means.
async function loadVaultStatus() {
  const res = await fetch(apiPath("api/kdf"), { cache: "no-store" });
  if (!res.ok) throw new Error("HTTP " + res.status);
  const data = await res.json();
  state.vaultSetUp = !!data.setUp;
  state.kdf = data.kdf || null;
  state.storeLoaded = true;
  return data;
}

// GET the vault and hold it as-is (still encrypted) in state.rawStore until a
// key exists. Throws on any failure so each caller decides what unreachable
// means, and TokenRefused when the server refuses the token. Shared by the first
// run (the starter vault, which needs no token) and by every unlock: what a
// returning user decrypts must be what the server holds NOW, never a snapshot.
async function loadRawStore(token = state.writeToken) {
  // no-store: the answer must come from the server, never from the HTTP cache.
  const res = await fetch(apiPath("api/store"), {
    cache: "no-store",
    headers: authHeaders(token),
  });
  if (res.status === 401 || res.status === 429) {
    throw new TokenRefused(res, await res.json().catch(() => null));
  }
  if (!res.ok) throw new Error("HTTP " + res.status);
  const data = await res.json();
  // The state this read returned; the next save says it was built on it. A server
  // older than the revision guard sends none, and saves then go without If-Match.
  setEtag(res.headers.get("ETag"));
  state.rawStore = data;
  state.schemaVersion = data.schemaVersion || 1;
  state.kdf = data.kdf || null;
  if (data.folders && data.folders.length) state.folders = data.folders;
  if (data.notes && data.notes.length) state.notes = data.notes;
  state.authVerifier = data.authVerifier || null;
  state.vaultSetUp = !!data.authVerifier;
  state.storeLoaded = true;
  // A vault with no verifier is the plaintext seed; anything else is
  // ciphertext until decryptVaultIntoState says otherwise.
  state.vaultPlain = !data.authVerifier;
  return data;
}

// Restore saved tree open/collapse state, once the vault's folders are in state
// (the starter vault on a first run, the vault itself at unlock). Ids from OTHER
// vaults are pruned: this browser may have opened several vaults, and a saved list
// full of dead ids used to leave a brand-new vault entirely collapsed, because the
// default-open rule only fired when no saved state existed at all. If nothing in
// the saved list belongs to this vault, treat it as a first run and open everything.
function restoreOpenFolders() {
  const openAll = () =>
    state.folders.forEach((f) => state.openFolderIds.add(f.id));
  const savedOpenFolders = localStorage.getItem("lucid-open-folders");
  if (savedOpenFolders !== null) {
    try {
      const mine = new Set(state.folders.map((f) => f.id));
      const kept = JSON.parse(savedOpenFolders).filter((id) => mine.has(id));
      if (kept.length) state.openFolderIds = new Set(kept);
      else openAll();
    } catch (e) {
      openAll();
    }
  } else {
    openAll();
  }
}

// What the lock card needs at page load: whether a vault is set up, and its key
// settings. A set-up vault itself comes only at unlock, with the passphrase
// (server.js, WHO MAY ASK); a first run reads the starter vault it begins from.
async function fetchStore() {
  try {
    await loadVaultStatus();
    if (!state.vaultSetUp) {
      await loadRawStore();
      restoreOpenFolders();
    }

    // S-13: which tags are open is a list of tag names, which are content, so it is
    // kept in memory only. Both copies older versions stored are removed: the one in
    // localStorage, and the one in sessionStorage, which the browser writes to disk
    // as well (to restore sessions).
    localStorage.removeItem("lucid-open-tags");
    sessionStorage.removeItem("lucid-open-tags");

    // No selection here: at this point the notes are still ciphertext, so the
    // trashed flag cannot be read (it is an encrypted 'y'/'n'). The first LIVE
    // note is chosen by selectFirstLiveNote() once the vault is decrypted.
    await preloadDecryptedTitles();
    renderAll();
    updateLockScreenUI();
  } catch (err) {
    // J-10: an unreachable store must NEVER present as first-run. Before this
    // flag existed, a transient GET failure left authVerifier null and the lock
    // screen offered "Initialize LucID" over an EXISTING vault — and a new
    // passphrase typed there would have re-keyed and emptied it on the next
    // successful save. Fail closed into an explicit unreachable mode instead.
    state.storeLoaded = false;
    console.warn("fetchStore failed:", err);
    showSave("Vault could not be loaded from the server", "error");
    updateLockScreenUI();
  }
}

// Top-level so both fetchStore() and the DOMContentLoaded init can call it.
// The single gate for the lock card: it decides what the button says and whether
// it can be pressed, in every state. Enter routes through the same gate, so the
// old guard messages (empty field, missing confirm, mismatch) are unreachable by
// construction and no longer exist.
let refusalTimer = null;
// How long the refused field keeps its danger edge: as long as the name on the
// card races and rewinds (THE LOCK MARK); with reduced motion, nothing moves, so
// one --motion-slow beat.
function refusalHoldMs() {
  if (!lockReduced()) return LOCK_REFUSE_MS;
  const raw = getComputedStyle(document.documentElement)
    .getPropertyValue("--motion-slow")
    .trim();
  const n = parseFloat(raw);
  if (!Number.isFinite(n)) return 350;
  return raw.endsWith("ms") ? n : n * 1000;
}

function refreshLockGate() {
  const lockInput = document.getElementById("lock-passphrase");
  const lockConfirmInput = document.getElementById("lock-passphrase-confirm");
  const lockBtn = document.getElementById("lock-unlock-btn");
  const lockError = document.getElementById("lock-error");
  if (!lockBtn) return;
  const v1 = lockInput ? lockInput.value : "";
  const v2 = lockConfirmInput ? lockConfirmInput.value : "";
  if (lockError) lockError.classList.add("hidden");

  // Server unreachable: Retry is always pressable, nothing to validate.
  if (!state.storeLoaded) {
    if (lockBtn) lockBtn.disabled = false;
    return;
  }

  // Existing vault: one field, and correctness cannot be known until it is
  // tried. The only honest gate is "something was typed".
  if (state.vaultSetUp) {
    if (lockInput)
      lockInput.classList.remove("is-matched", "is-mismatch", "is-refused");
    if (lockBtn) {
      lockBtn.textContent = "Unlock";
      lockBtn.disabled = !v1;
      lockBtn.classList.toggle("is-ready", !!v1);
    }
    return;
  }

  // First run: the two fields carry the state by glow, the button carries
  // readiness. Enter goes through this same gate, so no message is needed to
  // say what the colours already say.
  const setGlow = (cls, onlyConfirm) => {
    // The name on the card answers a new match or mismatch (THE LOCK MARK).
    lockMarkGlow(cls);
    [lockInput, lockConfirmInput].forEach((el) => {
      if (!el) return;
      el.classList.remove("is-matched", "is-mismatch", "is-refused");
      if (!cls) return;
      // A match belongs to the PAIR, so both fields carry it. A mismatch belongs to
      // the confirm field alone: the first field is the reference and is never the
      // thing that is wrong, so painting it red was one problem shown twice.
      if (!onlyConfirm || el === lockConfirmInput) el.classList.add(cls);
    });
  };
  const setBtn = (label, ready) => {
    if (!lockBtn) return;
    lockBtn.textContent = label;
    lockBtn.disabled = !ready;
    lockBtn.classList.toggle("is-ready", ready);
  };

  if (!v1 || !v2) {
    setGlow(null);
    setBtn("Next", false);
    return;
  }
  if (v1 === v2) {
    setGlow("is-matched");
    setBtn("Continue", true);
    return;
  }
  if (v1.startsWith(v2)) {
    setGlow(null);
    setBtn("Next", false);
    return;
  }
  setGlow("is-mismatch", true);
  setBtn("Next", false);
}

// True while a new install's lock screen offers its backups instead of the
// passphrase fields.
let lockRestoring = false;

// The lock card's one status line: where you are, or what went wrong. One line,
// ever (cut short with the whole text in its tooltip), so the card never grows.
function setLockStatus(icon, text, bad) {
  const statusIcon = document.getElementById("lock-status-icon");
  const statusText = document.getElementById("lock-status-text");
  const lockStatus = document.getElementById("lock-status");
  if (statusIcon) statusIcon.innerHTML = ICONS[icon] || "";
  if (statusText) statusText.textContent = text;
  if (lockStatus) {
    lockStatus.classList.toggle("bad", !!bad);
    lockStatus.title = text;
  }
}
const LOCK_RESTORE_STATUS = ["driverRefresh", "Restore your vault from a backup"];

function updateLockScreenUI() {
  const lockInputs = document.getElementById("lock-inputs");
  const lockConfirmInput = document.getElementById("lock-passphrase-confirm");
  const lockBtn = document.getElementById("lock-unlock-btn");
  const lockFooter = document.getElementById("lock-footer");
  const setStatus = setLockStatus;

  // Restoring from a backup is a first-run choice: a vault that exists, or a
  // server that does not answer, ends it.
  const lockCard = document.querySelector(".lock-card");
  const restoreToggle = document.getElementById("lock-restore-toggle");
  const firstRun = state.storeLoaded && !state.vaultSetUp;
  if (!firstRun) lockRestoring = false;
  if (lockCard) lockCard.classList.toggle("is-restoring", lockRestoring);
  if (restoreToggle) {
    restoreToggle.classList.toggle("hidden", !firstRun);
    restoreToggle.textContent = lockRestoring
      ? "Set a new passphrase instead"
      : "Restore from a backup instead";
  }

  // J-10: server unreachable. Neither Unlock nor Initialize is offerable because
  // we do not know which is true, so the passphrase field is hidden entirely:
  // Retry re-fetches the vault, it does not test a passphrase, and showing an
  // input here implied otherwise.
  if (!state.storeLoaded) {
    setStatus("heartSlash", "Server unreachable", true);
    if (lockInputs) lockInputs.classList.add("hidden");
    if (lockFooter) lockFooter.classList.add("hidden");
    if (lockBtn) {
      lockBtn.textContent = "Retry";
      lockBtn.disabled = false;
    }
    return;
  }

  if (lockInputs) lockInputs.classList.remove("hidden");

  if (!state.vaultSetUp) {
    if (lockCard) lockCard.classList.add("is-onboarding");
    // First run: the footer's warning belongs here, where the irreversible
    // choice is actually made.
    if (lockRestoring) setStatus(...LOCK_RESTORE_STATUS, false);
    else
      setStatus(
        "passwordCheck",
        "Set a passphrase to initialize your LucID",
        false,
      );
    if (lockConfirmInput) lockConfirmInput.classList.remove("hidden");
    if (lockFooter) lockFooter.classList.remove("hidden");
  } else {
    if (lockCard) lockCard.classList.remove("is-onboarding");
    setStatus("lock", "Vault locked", false);
    if (lockConfirmInput) lockConfirmInput.classList.add("hidden");
    if (lockFooter) lockFooter.classList.add("hidden");
  }
  refreshLockGate();
}

// ─── THE LOCK MARK ───────────────────────────────────────────────────────────
// The logo on the lock card: the symbol (the Sealed cell: the left wall and floor
// are Luc's half, the right wall and roof yours) beside the name as five letter
// cells in JetBrains Mono. Each state moves them its own way, and every motion
// lands on the logo at rest. A cell is either its letter or scrambling: base64
// characters (the alphabet the server stores notes in) at its own pace and
// brightness. Designed and approved in design/lock-motion (rounds 01 to 05).
//
//   lock screen arrives      drop      one line descends through the name; the halves join
//   first run arrives        rise      one line climbs; the halves join
//   locking                  seal      two lines close in on the c; the halves join
//   waiting                  rain      letters fall into cipher and back, each on its own clock
//   typing                   flicker   the name holds still; one letter flickers per key
//   verifying                lockstep  all five cycle together on one even tick
//   wrong passphrase         rewind    the cipher races in the danger colour, a line runs back;
//                                      your half flashes the danger colour
//   confirm does not match   stutter   u and I break into red cipher; your half flickers red
//   passphrases match        click     all five letters and both halves flash
//   creating the vault       interlock alternate letters written down and up at once; the
//                                      cell turns once, like a key; the card's words seal
//   restore from a backup    recover   letters land one at a time; the halves re-seal
//   unlock                   open      two lines part from the c; the halves part; then the
//                                      gold line sweeps the lock away (styles.css)
//
// One requestAnimationFrame clock drives it and stops when nothing moves; a hidden
// tab gets no frames; the waiting rain stops whenever the lock screen is gone.
// With reduced motion none of it moves: the name and the symbol are still.
// STANDARDS records it as the one motion run by script (section 7).
const LOCK_CIPHER = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/=";
const lockPick = () => LOCK_CIPHER[(Math.random() * LOCK_CIPHER.length) | 0];
const lockRnd = (a, b) => a + Math.random() * (b - a);
const lockShuffle = (a) => {
  for (let i = a.length - 1; i > 0; i--) {
    const j = (Math.random() * (i + 1)) | 0;
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};
const lockPct = (y) => `${(y * 100).toFixed(2)}%`;
// The curves are the stylesheet's own tokens, read on first use (the stylesheet
// is applied by then).
const lockEase = {
  read(name, fallback) {
    const key = "_" + name;
    if (!this[key])
      this[key] =
        getComputedStyle(document.documentElement).getPropertyValue(name).trim() || fallback;
    return this[key];
  },
  get out() {
    return this.read("--ease-standard", "ease-out");
  },
  get inout() {
    return this.read("--ease-sweep", "ease-in-out");
  },
};

const lockMarkLive = new Set();
let lockMarkFrame = 0;
function lockMarkTick(now) {
  lockMarkFrame = 0;
  for (const m of lockMarkLive) if (!m.step(now)) lockMarkLive.delete(m);
  if (lockMarkLive.size) lockMarkFrame = requestAnimationFrame(lockMarkTick);
}
function lockMarkWake(m) {
  lockMarkLive.add(m);
  if (!lockMarkFrame) lockMarkFrame = requestAnimationFrame(lockMarkTick);
}
const lockMeasure = document.createElement("canvas").getContext("2d");
const lockSpan = (cls, text = "") => {
  const el = document.createElement("span");
  el.className = cls;
  el.setAttribute("aria-hidden", "true");
  if (text) el.textContent = text;
  return el;
};

class LockMark {
  constructor(host, word = "LucID", accentFrom = 3) {
    this.host = host;
    this.rm = false;
    this.jobs = [];
    host.textContent = "";
    host.classList.add("dmark");
    host.setAttribute("role", "img");
    host.setAttribute("aria-label", word);
    this.cells = [...word].map((ch, i) => {
      const el = lockSpan(i >= accentFrom ? "cell id" : "cell");
      const g = lockSpan("glyph", ch);
      const ink = lockSpan("ink", ch);
      const tk = lockSpan("tick");
      el.append(g, ink, tk);
      host.appendChild(el);
      return { el, g, ink, tk, final: ch, on: false, next: 0, rate: 0, until: 0, flash: 0, steady: false, wipes: [] };
    });
    this.v1 = lockSpan("dscan");
    this.v2 = lockSpan("dscan");
    this.h = lockSpan("hscan");
    host.append(this.v1, this.v2, this.h);
    this.band = [0.08, 0.92];
  }
  // Capitals `cap` px tall, unless the name would be wider than maxW. Each cell is
  // as wide as its own letter. The font must be loaded first.
  fit(cap, maxW) {
    lockMeasure.font = `500 100px "JetBrains Mono"`;
    const m = lockMeasure.measureText("LID");
    const capR = m.actualBoundingBoxAscent / 100 || 0.73;
    const asc = (m.fontBoundingBoxAscent ?? 80) / 100;
    const desc = (m.fontBoundingBoxDescent ?? 20) / 100;
    const ws = this.cells.map((c) => lockMeasure.measureText(c.final).width / 100);
    const total = ws.reduce((a, b) => a + b, 0);
    const adv = [...LOCK_CIPHER].map((ch) => [ch, lockMeasure.measureText(ch).width / 100]);
    const narrow = [...adv].sort((a, b) => a[1] - b[1]).slice(0, 10).map(([ch]) => ch).join("");
    this.cells.forEach((c, i) => {
      const fits = adv.filter(([, w]) => w <= ws[i] * 1.12).map(([ch]) => ch).join("");
      c.pool = fits.length >= 10 ? fits : narrow;
    });
    let fs = cap / capR;
    if (total * fs > maxW) fs = maxW / total;
    this.host.style.fontSize = `${fs.toFixed(2)}px`;
    // The line box is 1em: centre the capitals in it. A line crossing down or up
    // travels from just above the capitals to the foot of the box; the upright
    // lines stand as tall as the capitals.
    const baseline = (1 - (asc + desc)) / 2 + asc;
    const shift = (0.5 - (baseline - capR / 2)).toFixed(4);
    this.band = [Math.max(0, baseline - capR - 0.05), Math.min(1, baseline + 0.14)];
    this.cells.forEach((c, i) => {
      c.el.style.width = `${ws[i].toFixed(4)}em`;
      c.el.style.translate = `0 ${shift}em`;
    });
    for (const v of [this.v1, this.v2]) {
      v.style.translate = `-50% ${shift}em`;
      v.style.top = lockPct(this.band[0]);
      v.style.bottom = lockPct(1 - Math.min(1, baseline + 0.05));
    }
    this.h.style.translate = `0 ${shift}em`;
    return fs;
  }
  after(ms, fn, tag = "state") {
    this.jobs.push({ at: performance.now() + ms, fn, tag });
    lockMarkWake(this);
  }
  clear(tag) {
    this.jobs = tag ? this.jobs.filter((j) => j.tag !== tag) : [];
  }
  step(now) {
    if (this.jobs.length) {
      const due = this.jobs.filter((j) => j.at <= now).sort((a, b) => a.at - b.at);
      if (due.length) {
        this.jobs = this.jobs.filter((j) => j.at > now);
        for (const j of due) j.fn(now);
      }
    }
    let moving = false;
    for (const c of this.cells) {
      if (!c.on) continue;
      if (c.until && now >= c.until) {
        this.lock(c, c.flash);
        continue;
      }
      moving = true;
      if (now < c.next) continue;
      c.g.textContent = c.pool ? c.pool[(Math.random() * c.pool.length) | 0] : lockPick();
      if (c.steady) {
        c.g.style.opacity = "0.9";
        c.g.classList.remove("glint");
        c.next = now + c.rate;
        continue;
      }
      c.g.style.opacity = lockRnd(0.4, 1).toFixed(2);
      c.g.classList.toggle("glint", Math.random() < 0.05);
      if (Math.random() < 0.06) c.rate = lockRnd(35, 160);
      c.next = now + c.rate * (Math.random() < 0.04 ? 6 : lockRnd(0.6, 1.4));
    }
    return moving || this.jobs.length > 0;
  }
  unwipe(c) {
    for (const a of c.wipes) a.cancel();
    c.wipes = [];
    c.el.classList.remove("wiping");
  }
  lock(c, flash = 0) {
    this.unwipe(c);
    c.on = false;
    c.until = 0;
    c.steady = false;
    c.el.classList.remove("scr", "bad");
    c.g.classList.remove("glint");
    c.g.style.opacity = "";
    c.g.textContent = c.final;
    if (!flash || this.rm) return;
    // It lands bright and settles into its colour: strong when a line reads it.
    const beam = getComputedStyle(this.host).getPropertyValue("--beam").trim();
    const to = getComputedStyle(c.g).color;
    const glow = flash > 1 ? 0.35 : 0.18;
    c.g.animate(
      [{ color: beam, textShadow: `0 0 ${glow}em ${beam}` }, { color: to, textShadow: "0 0 0 transparent" }],
      { duration: flash > 1 ? 650 : 380, easing: lockEase.out },
    );
  }
  scramble(c, rate, until = 0, now = performance.now(), flash = 2, steady = false) {
    if (this.rm) return;
    this.unwipe(c);
    for (const a of c.g.getAnimations()) a.cancel();
    c.on = true;
    c.rate = rate;
    c.until = until;
    c.next = now;
    c.flash = flash;
    c.steady = steady;
    c.el.classList.add("scr");
    lockMarkWake(this);
  }
  // A line crosses one cell, down or up; on one side of it the letter, on the other
  // the cipher. `to` is what the cell holds when the line is through.
  wipe(c, dir, dur, to, { tick = false, tag = "state", easing = "linear" } = {}) {
    if (this.rm) {
      if (to === "letter") this.lock(c, 0);
      return;
    }
    if (!c.on) this.scramble(c, lockRnd(40, 110), 0, performance.now(), 0);
    else {
      this.unwipe(c);
      c.until = 0;
    }
    const [b0, b1] = this.band;
    const from = dir === "down" ? b0 : b1;
    const end = dir === "down" ? b1 : b0;
    const letterAbove = (dir === "down") === (to === "letter");
    const above = (y) => `inset(0 0 ${lockPct(1 - y)} 0)`;
    const below = (y) => `inset(${lockPct(y)} 0 0 0)`;
    const inkClip = letterAbove ? above : below;
    const glyphClip = letterAbove ? below : above;
    const o = { duration: dur, easing, fill: "both" };
    c.el.classList.add("wiping");
    c.wipes = [
      c.ink.animate([{ clipPath: inkClip(from) }, { clipPath: inkClip(end) }], o),
      c.g.animate([{ clipPath: glyphClip(from) }, { clipPath: glyphClip(end) }], o),
    ];
    if (tick)
      c.wipes.push(
        c.tk.animate(
          [{ top: lockPct(from), opacity: 0 }, { opacity: 1, offset: 0.15 }, { opacity: 1, offset: 0.85 }, { top: lockPct(end), opacity: 0 }],
          o,
        ),
      );
    this.after(dur, () => (to === "letter" ? this.lock(c, 1) : this.unwipe(c)), tag);
  }
  setReduced(on) {
    this.rm = on;
    if (on) this.reset();
  }
  reset() {
    this.clear();
    this.host.classList.remove("refused");
    for (const el of [this.v1, this.v2, this.h]) for (const a of el.getAnimations()) a.cancel();
    for (const c of this.cells) this.lock(c, 0);
  }
  lockAll() {
    for (const c of this.cells) this.lock(c, 0);
    return Promise.resolve();
  }
  scrambleAll(lo = 40, hi = 100) {
    const now = performance.now();
    for (const c of this.cells) this.scramble(c, lockRnd(lo, hi), 0, now);
  }
  cipherAll() {
    const now = performance.now();
    for (const c of this.cells) {
      if (c.on) {
        this.unwipe(c);
        c.until = 0;
      } else this.scramble(c, lockRnd(40, 90), 0, now);
    }
  }
  xs() {
    const W = this.host.clientWidth || 1;
    return this.cells.map((c) => (c.el.offsetLeft + c.el.offsetWidth / 2) / W);
  }
  // Upright lines cross the word; each letter lands when a line reaches it.
  lines(dur, lead, tag, paths, when) {
    if (this.rm) return this.lockAll();
    this.cipherAll();
    const xs = this.xs();
    for (const [el, a, b] of paths) {
      for (const an of el.getAnimations()) an.cancel();
      el.animate(
        [{ left: a, opacity: 0 }, { opacity: 1, offset: 0.1 }, { opacity: 1, offset: 0.88 }, { left: b, opacity: 0 }],
        { duration: dur, delay: lead, easing: "linear", fill: "backwards" },
      );
    }
    return new Promise((done) => {
      xs.forEach((x, i) =>
        this.after(lead + Math.max(0, Math.min(1, when(x))) * dur, () => this.lock(this.cells[i], 2), tag),
      );
      this.after(lead + dur, () => done(), tag);
    });
  }
  rewind(dur, lead = 0, tag = "state") {
    return this.lines(dur, lead, tag, [[this.v1, "103%", "-3%"]], (x) => (1.03 - x) / 1.06);
  }
  open(dur, lead = 0, tag = "state") {
    return this.lines(dur, lead, tag, [[this.v1, "50%", "-3%"], [this.v2, "50%", "103%"]], (x) => Math.abs(x - 0.5) / 0.53);
  }
  seal(dur, lead = 0, tag = "state") {
    return this.lines(dur, lead, tag, [[this.v1, "-3%", "50%"], [this.v2, "103%", "50%"]], (x) => (0.53 - Math.abs(x - 0.5)) / 0.53);
  }
  interlock(dur, lead = 0, tag = "state") {
    if (this.rm) return this.lockAll();
    this.cipherAll();
    return new Promise((done) => {
      this.after(lead, () => this.cells.forEach((c, i) => this.wipe(c, i % 2 ? "up" : "down", dur, "letter", { tick: true, tag, easing: lockEase.inout })), tag);
      this.after(lead + dur + 20, () => done(), tag);
    });
  }
  pour(dir, dur, lead = 0, tag = "state") {
    if (this.rm) return this.lockAll();
    this.cipherAll();
    const [b0, b1] = this.band;
    const from = dir === "down" ? b0 : b1;
    const end = dir === "down" ? b1 : b0;
    for (const a of this.h.getAnimations()) a.cancel();
    this.h.animate(
      [{ top: lockPct(from), opacity: 0 }, { opacity: 1, offset: 0.08 }, { opacity: 1, offset: 0.9 }, { top: lockPct(end), opacity: 0 }],
      { duration: dur, delay: lead, easing: lockEase.inout, fill: "backwards" },
    );
    return new Promise((done) => {
      this.after(lead, () => this.cells.forEach((c) => this.wipe(c, dir, dur, "letter", { tag, easing: lockEase.inout })), tag);
      this.after(lead + dur + 20, () => done(), tag);
    });
  }
  rain(spanMs, tag = "state") {
    if (this.rm) return this.lockAll();
    this.cipherAll();
    return new Promise((done) => {
      let end = 0;
      for (const c of this.cells) {
        const d = lockRnd(0, spanMs * 0.55);
        const dur = lockRnd(spanMs * 0.28, spanMs * 0.45);
        end = Math.max(end, d + dur);
        this.after(d, () => this.wipe(c, "down", dur, "letter", { tick: true, tag }), tag);
      }
      this.after(end + 30, () => done(), tag);
    });
  }
  fall(tag = "state") {
    let t = 0;
    let last = 0;
    for (const c of lockShuffle([...this.cells])) {
      t += lockRnd(120, 420);
      const dur = lockRnd(240, 420);
      last = t + dur;
      this.after(t, () => this.wipe(c, "down", dur, "cipher", { tick: true, tag }), tag);
    }
    return last;
  }
  recover(spanMs, tag = "state") {
    if (this.rm) return this.lockAll();
    this.cipherAll();
    return new Promise((done) => {
      lockShuffle([...this.cells]).forEach((c, k) =>
        this.after((spanMs * (k + lockRnd(0.2, 0.9))) / this.cells.length, () => this.lock(c, 2), tag),
      );
      this.after(spanMs + 40, () => done(), tag);
    });
  }
  arrive(dir = "down", lead = 220) {
    if (this.rm) return Promise.resolve();
    this.scrambleAll(40, 90);
    return this.pour(dir, dir === "down" ? 1150 : 1500, lead);
  }
  idle(delay = 0) {
    this.clear("idle");
    if (!this.rm) this.cycle(delay);
  }
  cycle(delay) {
    this.after(
      delay,
      () => {
        const t = this.fall("idle");
        this.after(
          t + lockRnd(2600, 5200),
          () => {
            const s = lockRnd(1000, 1400);
            this.rain(s, "idle");
            this.cycle(s + lockRnd(1800, 3200));
          },
          "idle",
        );
      },
      "idle",
    );
  }
  hush() {
    this.clear("idle");
    const now = performance.now();
    for (const c of this.cells)
      if (c.on && !c.el.classList.contains("bad") && (!c.until || c.until > now + 160)) {
        this.unwipe(c);
        c.until = now + lockRnd(0, 160);
        c.flash = 1;
      }
  }
  flick() {
    if (this.rm) return;
    const free = this.cells.filter((c) => !c.on);
    if (!free.length) return;
    const c = free[(Math.random() * free.length) | 0];
    const now = performance.now();
    this.scramble(c, 1000, now + lockRnd(80, 130), now, 0);
  }
  verify() {
    this.clear("idle");
    if (this.rm) return;
    const now = performance.now();
    for (const c of this.cells) this.scramble(c, 34, 0, now, 2, true);
  }
  async refuse() {
    this.clear("idle");
    if (this.rm) return;
    this.host.classList.add("refused");
    this.scrambleAll(22, 45);
    await new Promise((r) => this.after(420, r));
    await this.rewind(620, 0);
    this.host.classList.remove("refused");
  }
  stutter() {
    this.clear("idle");
    if (this.rm) return;
    const now = performance.now();
    for (const i of [1, 3]) {
      const c = this.cells[i];
      this.scramble(c, lockRnd(24, 40), now + 480, now, 1);
      c.el.classList.add("bad");
    }
    this.after(480, () => {
      for (const c of this.cells) if (!c.on) this.lock(c, 1);
    });
  }
  click() {
    this.clear("idle");
    if (this.rm) return;
    for (const c of this.cells) this.lock(c, 2);
  }
}

// The lock card's controller: one mark, the symbol's two halves, and the waiting
// rain's return after typing. Nothing runs while the lock screen is hidden.
const lockMark = {
  mark: null,
  seal: null,
  halves: null,
  resume: 0,
  busy: false,
  glow: null,
  sealed: null,
  wordsTimer: 0,
};
// The symbol's halves stand 26 of the cell's 150 units apart on the diagonal when
// open; only ever a moment of motion: at rest the cell is closed, the logo's form.
const LOCK_APART = { luc: "translate(-26px, 26px)", yours: "translate(26px, -26px)" };
const LOCK_REFUSE_MS = 1100; // the refusal's race and rewind (LockMark.refuse)
function lockReduced() {
  return matchMedia("(prefers-reduced-motion: reduce)").matches;
}
function lockScreenShown() {
  const s = document.getElementById("lock-screen");
  return !!s && !s.classList.contains("hidden");
}
// Sized from the card's real inside width, as the logo files lock the logo up
// (design/brand/09): the symbol exactly as tall as the capitals (the name's box
// centres its capitals, so centring the symbol on the box sets its top level with
// the tops of L, I and D and its foot on the baseline), three of its walls (0.56
// of its height) from the name. The whole is (the name in capitals + 1.56)
// capitals wide; the largest capitals that fit, up to 54 px (48 in a phone-sized
// card, and half the mark's box on a short screen). On a narrow phone the name
// gets smaller.
const LOCK_GAP = (3 * 28) / 150; // three walls of the 150 cell
function lockMarkSize() {
  const { mark, seal } = lockMark;
  const card = document.querySelector(".lock-card");
  const box = document.getElementById("lock-mark");
  if (!mark || !seal || !card || !box) return;
  const cs = getComputedStyle(card);
  const inside = card.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight) - 4;
  if (inside <= 0) return; // not laid out (hidden): sized when it shows
  const cap0 = Math.min(inside < 340 ? 48 : 54, box.clientHeight * 0.5);
  const total = Math.min(330, inside);
  mark.fit(cap0, 1e6);
  const nameCaps = mark.host.getBoundingClientRect().width / cap0;
  const cap = Math.min(cap0, total / (nameCaps + 1 + LOCK_GAP));
  mark.fit(cap, 1e6);
  Object.assign(seal.style, { width: `${cap}px`, height: `${cap}px`, marginRight: `${LOCK_GAP * cap}px` });
}
function lockSealStop() {
  if (!lockMark.halves) return;
  for (const h of Object.values(lockMark.halves)) h.getAnimations().forEach((a) => a.cancel());
  lockMark.seal.querySelector("svg").getAnimations().forEach((a) => a.cancel());
}
// Rest: closed, or open for the moment between unlocking and the sweep.
function lockSealSet(open) {
  lockSealStop();
  for (const [k, h] of Object.entries(lockMark.halves || {})) h.style.transform = open ? LOCK_APART[k] : "";
}
function lockSealMove(open, dur, delay = 0) {
  if (!lockMark.halves) return;
  const was = lockMark.halves.luc.style.transform !== "";
  lockSealSet(open);
  if (lockMark.mark.rm || was === open) return;
  for (const [k, h] of Object.entries(lockMark.halves))
    h.animate([{ transform: was ? LOCK_APART[k] : "none" }, { transform: open ? LOCK_APART[k] : "none" }], {
      duration: dur,
      delay,
      easing: lockEase.inout,
      fill: "backwards",
    });
}
// A half lands in a colour and settles back into its own.
function lockSealFlash(which, token, dur, delay = 0) {
  if (!lockMark.halves || lockMark.mark.rm) return;
  const colour = getComputedStyle(document.documentElement).getPropertyValue(token).trim();
  for (const k of which) {
    const h = lockMark.halves[k];
    h.animate([{ fill: colour }, { fill: colour, offset: 0.35 }, { fill: getComputedStyle(h).fill }], {
      duration: dur,
      delay,
      easing: lockEase.out,
    });
  }
}
// The closed cell makes one full turn, like a key, back to its own form.
function lockSealTurn(dur) {
  if (!lockMark.seal || lockMark.mark.rm) return;
  const svg = lockMark.seal.querySelector("svg");
  svg.getAnimations().forEach((a) => a.cancel());
  svg.animate([{ transform: "rotate(0turn)" }, { transform: "rotate(1turn)" }], { duration: dur, easing: lockEase.inout });
}
// The halves part a little and join again: re-sealed.
function lockSealReseal(dur) {
  lockSealSet(false);
  if (!lockMark.halves || lockMark.mark.rm) return;
  for (const [k, h] of Object.entries(lockMark.halves))
    h.animate([{ transform: "none" }, { transform: LOCK_APART[k], offset: 0.45 }, { transform: "none" }], {
      duration: dur,
      easing: lockEase.inout,
    });
}
// Built once the name's font is ready, so its letters are measured in it.
async function lockMarkInit() {
  const host = document.getElementById("lock-word");
  const seal = document.getElementById("lock-seal");
  if (!host || !seal || lockMark.mark) return;
  try {
    await document.fonts.load('500 1em "JetBrains Mono"');
  } catch (e) {
    /* the fallback font is measured instead */
  }
  lockMark.mark = new LockMark(host);
  lockMark.seal = seal;
  lockMark.halves = { luc: seal.querySelector(".seal-luc"), yours: seal.querySelector(".seal-yours") };
  lockMark.mark.setReduced(lockReduced());
  matchMedia("(prefers-reduced-motion: reduce)").addEventListener("change", (e) => {
    lockMark.mark.setReduced(e.matches);
    lockSealSet(false);
    if (!e.matches && lockScreenShown()) lockMark.mark.idle(600);
  });
  addEventListener("resize", () => {
    if (lockScreenShown()) lockMarkSize();
  });
  lockMarkSize();
}
// The card arrives: "drop" (a vault to unlock), "rise" (a first run) or "seal"
// (just locked). The halves come in from apart and join; then the rain.
async function lockMarkArrive(kind) {
  const { mark } = lockMark;
  if (!mark) return;
  clearTimeout(lockMark.resume);
  lockMark.busy = false;
  lockMark.glow = null;
  mark.reset();
  lockSealSet(false);
  lockMarkSize();
  if (mark.rm) return;
  lockSealSet(true);
  if (kind === "seal") {
    mark.scrambleAll(40, 90);
    lockSealMove(false, 560, 300);
    await mark.seal(560, 300);
  } else {
    lockSealMove(false, kind === "rise" ? 1200 : 900, 300);
    await mark.arrive(kind === "rise" ? "up" : "down");
  }
  if (lockScreenShown() && !lockMark.busy) mark.idle(2200);
}
// One keystroke: the rain stops, the name settles, one letter flickers; the rain
// returns 2.6 s after the last key.
function lockMarkTyping() {
  const { mark } = lockMark;
  if (!mark || lockMark.busy) return;
  clearTimeout(lockMark.resume);
  mark.hush();
  mark.flick();
  lockMark.resume = setTimeout(() => {
    if (lockScreenShown() && !lockMark.busy) mark.idle(0);
  }, 2600);
}
function lockMarkVerify() {
  if (!lockMark.mark) return;
  lockMark.busy = true;
  clearTimeout(lockMark.resume);
  lockMark.mark.verify();
}
// A refusal: resolves when the name has rewound (at once with reduced motion).
async function lockMarkRefuse() {
  if (!lockMark.mark) return;
  lockSealFlash(["yours"], "--danger", 1000);
  await lockMark.mark.refuse();
  lockMark.busy = false;
  if (lockScreenShown()) lockMark.mark.idle(2400);
}
// Anything else that ends a check without a verdict (a failure, a retry): the
// name lands where it is and the rain resumes.
function lockMarkSettle() {
  if (!lockMark.mark) return;
  lockMark.busy = false;
  lockMark.mark.hush();
  if (lockScreenShown()) lockMark.mark.idle(2400);
}
// The first run's two fields, from refreshLockGate: a new match or mismatch.
function lockMarkGlow(glow) {
  if (!lockMark.mark || glow === lockMark.glow) return;
  lockMark.glow = glow;
  if (lockMark.busy) return;
  if (glow === "is-matched") {
    lockMark.mark.click();
    lockSealFlash(["luc", "yours"], "--beam", 650);
  } else if (glow === "is-mismatch") {
    lockMark.mark.stutter();
    lockSealFlash(["yours"], "--danger", 480);
  }
}
// The key fits: the card's own motion before the sweep takes the lock away.
// Creating a vault: the interlock, the cell's turn, and the card's words sealed
// into cipher. Unlocking: the name opens and the halves part. Resolves at once
// with reduced motion.
async function lockMarkOpen(created) {
  const { mark } = lockMark;
  if (!mark || mark.rm) return;
  clearTimeout(lockMark.resume);
  mark.clear("idle");
  if (created) {
    lockSealTurn(700);
    lockSealFlash(["luc", "yours"], "--beam", 520, 640);
    await mark.interlock(620, 0);
    const texts = [
      document.getElementById("lock-status-text"),
      document.getElementById("lock-unlock-btn"),
      document.getElementById("lock-footer"),
    ].filter(Boolean);
    lockMark.sealed = texts.map((n) => [n, n.innerHTML]);
    const orig = texts.map((n) => n.textContent);
    for (let k = 1; k <= 8; k++) {
      await new Promise((r) => setTimeout(r, 45));
      texts.forEach((n, j) => {
        n.textContent = [...orig[j]].map((ch, i) => (ch === " " || i / orig[j].length > k / 8 ? ch : lockPick())).join("");
      });
    }
  } else {
    lockSealMove(true, 480);
    await mark.open(480, 0);
  }
}
// The card's words, sealed into cipher when the vault was created, come back
// for the next time the lock screen shows.
function lockMarkWordsBack() {
  clearTimeout(lockMark.wordsTimer);
  if (!lockMark.sealed) return;
  for (const [n, html] of lockMark.sealed) n.innerHTML = html;
  lockMark.sealed = null;
}
// The lock screen is going: the rain stops; the sealed words come back once the
// sweep has carried the screen away (or at once, if it is shown before that).
function lockMarkStop() {
  if (!lockMark.mark) return;
  clearTimeout(lockMark.resume);
  lockMark.mark.clear();
  lockMark.busy = false;
  clearTimeout(lockMark.wordsTimer);
  if (lockMark.sealed) lockMark.wordsTimer = setTimeout(lockMarkWordsBack, 1200);
}
// Restore from a backup, or back to a new passphrase: the name is recovered piece
// by piece, or built up again; the cell re-seals.
async function lockMarkRestore(restoring) {
  const { mark } = lockMark;
  if (!mark) return;
  clearTimeout(lockMark.resume);
  mark.clear();
  lockSealReseal(800);
  await (restoring ? mark.recover(900) : mark.pour("up", 1100));
  if (lockScreenShown() && !lockMark.busy) mark.idle(2400);
}

// Persist tree open/collapse state. Folder ids are opaque and may live in
// localStorage; tag names are USER CONTENT in plaintext (S-13) — the vault
// encrypts tags at rest precisely because taxonomy is content, so the open-tags
// set (state.openTagNames) stays in memory and is never written anywhere. It was
// kept in sessionStorage until 3.4.0, which the browser writes to disk too.
function saveTreeState() {
  try {
    localStorage.setItem(
      "lucid-open-folders",
      JSON.stringify([...state.openFolderIds]),
    );
  } catch (e) {}
}

// ─── SAVING ────────────────────────────────────────
// A save and a change arriving from elsewhere both rewrite the vault in memory,
// and each assumes the other is not halfway through it. They run one at a time,
// in the order they were asked for.
let syncChain = Promise.resolve();
function syncExclusive(task) {
  const run = syncChain.then(task, task);
  syncChain = run.then(
    () => {},
    () => {},
  );
  return run;
}

function saveStore() {
  return syncExclusive(saveStoreNow);
}

// ─── UNSAVED CHANGES ───────────────────────────────
// A save that did not reach the vault (the server down or out of reach, the
// connection gone) leaves this tab holding changes the vault lacks, and once that
// save has ended nothing else counts them as pending. So they are tracked here:
// the user is told once, in a dialog, to keep the tab open; the tab tries again
// every 30 s, and at once when its live stream gets through again (the server is
// back); and a desktop browser asks before the tab is closed. A save sends every
// change since the last one the vault took, so nothing typed meanwhile is left
// out. The dialog comes again only after a save has gone through and a later
// one fails.
const UNSAVED_RETRY_MS = 30000;
let unsavedRetryTimer = null;

function noteUnsaved() {
  if (!state.unsaved) {
    state.unsaved = true;
    showNoticeModal(
      "Not saved yet",
      "Your latest changes did not reach the vault, so for now they are only in this tab. Keep it open: LucID saves them by itself as soon as the server takes them.",
      { icon: "cloudCross" },
    );
  }
  if (!unsavedRetryTimer) {
    unsavedRetryTimer = setTimeout(() => {
      unsavedRetryTimer = null;
      if (state.unsaved && state.encryptionKey) requestSave();
    }, UNSAVED_RETRY_MS);
  }
}

// The vault took this tab's changes, or locking dropped them with the key.
function clearUnsaved() {
  clearTimeout(unsavedRetryTimer);
  unsavedRetryTimer = null;
  if (!state.unsaved) return;
  state.unsaved = false;
  closeNoticeModal();
}

// The server's ETag without its quotes: the name of one vault state, as the
// change stream uses it.
function bareEtag(etag) {
  return String(etag || "")
    .replace(/^W\//, "")
    .replace(/^"|"$/g, "");
}

// States this tab has held, newest last. A change from elsewhere that leads to
// one of them is old news: this tab already has everything that change carried.
const HELD_STATES_MAX = 32;
const heldStates = [];
function setEtag(etag) {
  state.etag = etag || null;
  const bare = bareEtag(etag);
  if (!bare) return;
  heldStates.push(bare);
  if (heldStates.length > HELD_STATES_MAX) heldStates.shift();
}

// The change list that turns the server's state (the sync base) into this tab's,
// in the shape PATCH /api/store takes (server.js listDelta): per list the records
// that are new or changed, the ids that are gone, and the order when it changed.
// Records this tab did not touch are not sent at all.
function buildChangeList(enc, base) {
  const delta = {};
  for (const key of ["folders", "notes"]) {
    const records = enc[key];
    const ids = records.map((r) => r.id);
    const kept = new Set(ids);
    const before = base.order[key];
    const d = {};
    const put = records.filter((r) => enc.sigs[key].get(r.id) !== base[key].get(r.id));
    const remove = before.filter((id) => !kept.has(id));
    if (put.length) d.put = put;
    if (remove.length) d.remove = remove;
    if (before.length !== ids.length || before.some((id, i) => id !== ids[i])) {
      d.order = ids;
    }
    if (Object.keys(d).length) delta[key] = d;
  }
  const tags = enc.sigs.tags;
  if (tags.size !== base.tags.size || [...tags].some((t) => !base.tags.has(t))) {
    delta.tags = enc.tags;
  }
  return delta;
}

// The same function as server.js applyListDelta, so a state rebuilt here from a
// change list is exactly the one the server wrote. Only remove deletes a record;
// one the order does not name is kept, on top.
function applyListDelta(list, d) {
  if (!d) return list;
  const byId = new Map(list.map((r) => [r.id, r]));
  for (const id of d.remove || []) byId.delete(id);
  const known = new Set(list.map((r) => r.id));
  const added = [];
  for (const r of d.put || []) {
    if (!known.has(r.id)) added.push(r.id);
    byId.set(r.id, r);
  }
  let ids;
  if (Array.isArray(d.order)) {
    const named = new Set(d.order);
    ids = [...added, ...list.map((r) => r.id)]
      .filter((id) => !named.has(id))
      .concat(d.order);
  } else {
    ids = [...added, ...list.map((r) => r.id)];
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

function applyVaultDelta(raw, delta) {
  const next = { ...raw };
  for (const key of ["folders", "notes"]) {
    if (delta[key]) next[key] = applyListDelta(raw[key] || [], delta[key]);
  }
  if (Array.isArray(delta.tags)) next.tags = delta.tags;
  if (delta.meta) Object.assign(next, delta.meta);
  return next;
}

// After a save is accepted, what this tab sent is what the server holds.
function baseFromSave(enc) {
  return {
    notes: enc.sigs.notes,
    folders: enc.sigs.folders,
    tags: enc.sigs.tags,
    order: {
      notes: enc.notes.map((r) => r.id),
      folders: enc.folders.map((r) => r.id),
    },
  };
}

async function saveStoreNow() {
  // Fail closed, twice: never write without a key, and never re-encrypt a
  // vault that is not plaintext in memory (a save inside the derive→decrypt
  // window did exactly that). Loud on purpose: the stack names the trigger.
  if (!state.vaultPlain) {
    console.error(
      "saveStore refused: in-memory vault is not plaintext",
      new Error().stack,
    );
    showSave("Sync skipped: vault not ready", "error");
    return false;
  }
  if (state.encryptionKey && !state.writeToken) {
    // The server refused this tab's token (below, 401): nothing is sent until a
    // lock and unlock, so no retry counts as a wrong passphrase.
    showSave(
      "Sync refused: the vault on the server takes another passphrase now. Lock and unlock; your changes stay here",
      "error",
    );
    noteUnsaved();
    return false;
  }
  if (!state.encryptionKey || !state.kdf || !state.writeToken) {
    console.warn("saveStore aborted: vault is locked.");
    showSave("Locked before changes could sync", "error"); // never silent (J-02)
    return false;
  }
  try {
    showSave("Syncing changes to vault", "saving");
    let mergeNote = "";
    // A save refused as stale (412) is merged with what the server holds now and
    // sent again. Twice is enough for anything short of another writer saving
    // continuously; past that the save fails visibly rather than looping.
    for (let attempt = 0; ; attempt++) {
      const enc = await encryptVaultFromState(state.encryptionKey);
      const headers = {
        "Content-Type": "application/json",
        Authorization: "Bearer " + state.writeToken,
      };
      if (state.etag) headers["If-Match"] = state.etag;
      const full = {
        schemaVersion: SCHEMA_VERSION,
        kdf: state.kdf,
        folders: enc.folders,
        notes: enc.notes,
        tags: enc.tags,
        authVerifier: state.authVerifier,
      };
      // Once the vault on the server is set up, a save sends only what changed
      // since the state it was built on. The first save of a new vault sends the
      // whole vault, because it is the one that sets the vault's key metadata.
      const changeList =
        state.rawStore &&
        state.rawStore.authVerifier &&
        state.syncBase &&
        state.syncBase.order &&
        state.etag
          ? buildChangeList(enc, state.syncBase)
          : null;
      const res = await fetch(apiPath("api/store"), {
        method: changeList ? "PATCH" : "POST",
        headers,
        body: JSON.stringify(changeList || full),
      });
      if (res.status === 401) {
        // The vault on the server has a different write token recorded: it was
        // replaced or set up again elsewhere. Retrying cannot change that, and
        // every retry would count as a wrong passphrase against this address
        // (server.js, WHO MAY ASK), so this tab stops sending the token: nothing
        // more is tried until a lock and unlock.
        console.error("saveStore refused: write token does not match the vault");
        state.writeToken = null;
        stopLiveSync();
        showSave(
          "Sync refused: the vault on the server takes another passphrase now. Lock and unlock; your changes stay here",
          "error",
        );
        noteUnsaved();
        return false;
      }
      if (res.status === 429) {
        // This address is waiting out wrong passphrases (server.js, WHO MAY ASK):
        // someone else's from the same network, or the owner's own. Nothing is
        // checked until the wait is over, so the save waits for the next one.
        const wait = Number(res.headers.get("Retry-After")) || 0;
        showSave(
          `Sync refused: too many wrong passphrases from this network${wait ? `, wait ${waitWords(wait)}` : ""}. Your changes stay here`,
          "error",
        );
        noteUnsaved();
        return false;
      }
      if (res.status === 428) {
        // The server requires If-Match and this page sent none: it was loaded
        // from a server older than the revision guard. Only a reload fixes that.
        showSave(
          "Sync refused: this page is older than the server. Copy any unsaved text, then reload",
          "error",
        );
        return false;
      }
      if (res.status === 412) {
        if (attempt >= 2) throw new Error("the vault kept changing while merging");
        const merged = await mergeServerChanges();
        if (merged.replaced) {
          showSave(
            "Sync refused: the vault on the server was replaced. Lock and unlock to load it; this tab's latest changes were not saved",
            "error",
          );
          return false;
        }
        mergeNote = merged.note;
        continue;
      }
      if (!res.ok) throw new Error("HTTP " + res.status);
      setEtag(res.headers.get("ETag"));
      state.syncBase = baseFromSave(enc);
      // Mirror what the server now holds. rawStore is what an unlock decrypts and
      // what a change from elsewhere is applied to, so it must never fall behind
      // this tab's last successful save.
      state.rawStore = changeList
        ? applyVaultDelta(state.rawStore, changeList)
        : full;
      showSave(mergeNote ? "Synced to vault. " + mergeNote : "Synced to vault", "");
      clearUnsaved();
      return true;
    }
  } catch (err) {
    console.error("saveStore failed:", err);
    showSave("Sync error: changes were not saved to the vault", "error");
    noteUnsaved();
    return false;
  }
}

// ─── MERGING ───────────────────────────────────────
// Changes made elsewhere (another tab, another device, a restore) reach this tab
// in two ways: live, as a change list on the event stream (see LIVE SYNC), or as
// a refused save (412), when a save was built on a state the server has since
// moved past. Either way they are merged with this tab's own changes, record by
// record, against the state both started from (state.syncBase). Only this browser
// can do it, because only it can read the records:
//   changed on one side only          that side's version
//   changed the same way on both      kept once
//   a note changed on both sides      merged field by field, and its text line
//                                     by line (mergeText). Where both changed the
//                                     same lines, this tab's text stays and the
//                                     other version is kept with the note until
//                                     the user chooses (the bar above the editor)
//   deleted on one side, edited on    the edit wins: losing an edit is worse
//   the other                         than undoing a delete
//   a folder changed on both          this tab's version
// A vault with a different key (re-initialised, or a different vault restored)
// is never merged into: that is reported, and nothing is written.
function mergeRecords(base, local, server, sigOf, resolve) {
  const localById = new Map(local.map((r) => [r.id, r]));
  const serverById = new Map(server.map((r) => [r.id, r]));
  let conflicts = 0;
  // True when the result holds something the server does not have yet, so the
  // caller knows a save is due.
  let localAhead = false;
  const decide = (id) => {
    const l = localById.get(id);
    const s = serverById.get(id);
    const b = base.get(id);
    const lSig = l ? sigOf(l) : undefined;
    const sSig = s ? sigOf(s) : undefined;
    if (sSig === b) {
      // The server did not touch it; whatever this tab did is still to be saved.
      if (lSig !== b) localAhead = true;
      return l || null;
    }
    if (lSig === b) return s || null; // only the server changed it
    if (lSig === sSig) return l || null; // the same change on both sides
    if (!l) return s; // deleted here, edited there
    localAhead = true;
    if (!s) return l; // deleted there, edited here
    const merged = resolve(b, l, s);
    if (merged.conflict) conflicts++;
    return merged.keep;
  };
  const fromElsewhere = []; // records new from elsewhere go on top, like any new record
  const rest = [];
  for (const l of local) {
    const keep = decide(l.id);
    if (keep) rest.push(keep);
  }
  for (const s of server) {
    if (localById.has(s.id)) continue;
    const keep = decide(s.id);
    if (keep) fromElsewhere.push(keep);
  }
  return { list: [...fromElsewhere, ...rest], conflicts, localAhead };
}

// A set merged against its common ancestor: removed on either side is removed,
// added on either side is added. Used for a note's tags and the tag library.
function mergeSet(base, local, server) {
  const b = new Set(base);
  const l = new Set(local);
  const s = new Set(server);
  const seen = new Set();
  const out = [];
  for (const item of [...local, ...server]) {
    if (seen.has(item)) continue;
    seen.add(item);
    if (b.has(item) ? l.has(item) && s.has(item) : l.has(item) || s.has(item)) {
      out.push(item);
    }
  }
  return out;
}

// ─── MERGING TEXT ──────────────────────────────────
// A three-way merge of a note's text, line by line, the way version control
// merges a file. Each side is compared with the text both started from; where
// only one side changed some lines, that change is taken; where both sides added
// lines at the same place, both additions are kept, this tab's first; where both
// changed the same lines differently, the merge does not guess and reports a
// clash instead (mergeNoteVersions keeps both versions for the user).
//
// diffLines is Myers' O(ND) diff: the hunks that turn a into b. A pair of texts
// that differ in more than DIFF_MAX_EDITS lines is treated as one changed block,
// which the merge then reports as a clash unless the other side left it alone.
const DIFF_MAX_EDITS = 1000;

function diffLines(a, b) {
  let start = 0;
  while (start < a.length && start < b.length && a[start] === b[start]) start++;
  let endA = a.length;
  let endB = b.length;
  while (endA > start && endB > start && a[endA - 1] === b[endB - 1]) {
    endA--;
    endB--;
  }
  const n = endA - start;
  const m = endB - start;
  if (!n && !m) return [];
  const whole = [{ oStart: start, oLen: n, sStart: start, sLen: m }];
  if (!n || !m) return whole;
  const max = n + m;
  const offset = max + 1;
  const v = new Int32Array(2 * max + 3);
  const trace = [];
  let found = -1;
  for (let d = 0; d <= Math.min(max, DIFF_MAX_EDITS) && found < 0; d++) {
    // The diagonals as they stood before step d, for backtracking.
    trace.push(v.slice(offset - d - 1, offset + d + 2));
    for (let k = -d; k <= d; k += 2) {
      let x =
        k === -d || (k !== d && v[offset + k - 1] < v[offset + k + 1])
          ? v[offset + k + 1]
          : v[offset + k - 1] + 1;
      let y = x - k;
      while (x < n && y < m && a[start + x] === b[start + y]) {
        x++;
        y++;
      }
      v[offset + k] = x;
      if (x >= n && y >= m) {
        found = d;
        break;
      }
    }
  }
  if (found < 0) return whole;
  const pairs = []; // matching lines, as [index in a, index in b], from the end
  let x = n;
  let y = m;
  for (let d = found; d > 0; d--) {
    const snap = trace[d];
    const at = (k) => snap[k + d + 1];
    const k = x - y;
    const prevK = k === -d || (k !== d && at(k - 1) < at(k + 1)) ? k + 1 : k - 1;
    const prevX = at(prevK);
    const prevY = prevX - prevK;
    while (x > prevX && y > prevY) {
      x--;
      y--;
      pairs.push([x, y]);
    }
    x = prevX;
    y = prevY;
  }
  while (x > 0 && y > 0) {
    x--;
    y--;
    pairs.push([x, y]);
  }
  pairs.reverse();
  const hunks = [];
  let ai = 0;
  let bi = 0;
  for (const [i, j] of pairs) {
    if (i > ai || j > bi) {
      hunks.push({ oStart: start + ai, oLen: i - ai, sStart: start + bi, sLen: j - bi });
    }
    ai = i + 1;
    bi = j + 1;
  }
  if (ai < n || bi < m) {
    hunks.push({ oStart: start + ai, oLen: n - ai, sStart: start + bi, sLen: m - bi });
  }
  return hunks;
}

function mergeText(base, local, server) {
  if (local === server) return { clean: true, text: local };
  if (local === base) return { clean: true, text: server };
  if (server === base) return { clean: true, text: local };
  const o = base.split("\n");
  const sides = { a: local.split("\n"), b: server.split("\n") };
  const hunks = [
    ...diffLines(o, sides.a).map((h) => ({ ...h, side: "a" })),
    ...diffLines(o, sides.b).map((h) => ({ ...h, side: "b" })),
  ].sort(
    (p, q) =>
      p.oStart - q.oStart ||
      (p.oLen ? 1 : 0) - (q.oLen ? 1 : 0) || // an insertion before a change at the same line
      (p.side === "a" ? 0 : 1) - (q.side === "a" ? 0 : 1),
  );
  const out = [];
  const append = (lines) => {
    for (const line of lines) out.push(line);
  };
  let pos = 0;
  let i = 0;
  while (i < hunks.length) {
    const group = [hunks[i]];
    const regionStart = hunks[i].oStart;
    let regionEnd = regionStart + hunks[i].oLen;
    i++;
    // Hunks that touch the same lines of the base belong together. Two pure
    // insertions at the same line do too, so they can be compared.
    while (i < hunks.length) {
      const h = hunks[i];
      const overlaps = h.oStart < regionEnd;
      const samePoint = !h.oLen && regionStart === regionEnd && h.oStart === regionStart;
      if (!overlaps && !samePoint) break;
      group.push(h);
      regionEnd = Math.max(regionEnd, h.oStart + h.oLen);
      i++;
    }
    append(o.slice(pos, regionStart));
    const textOf = (side) => {
      const hs = group.filter((h) => h.side === side);
      if (!hs.length) return o.slice(regionStart, regionEnd);
      const first = hs[0];
      const last = hs[hs.length - 1];
      return sides[side].slice(
        first.sStart - (first.oStart - regionStart),
        last.sStart + last.sLen + (regionEnd - (last.oStart + last.oLen)),
      );
    };
    const hasA = group.some((h) => h.side === "a");
    const hasB = group.some((h) => h.side === "b");
    if (hasA && hasB) {
      const ta = textOf("a");
      const tb = textOf("b");
      if (ta.length === tb.length && ta.every((line, j) => line === tb[j])) {
        append(ta);
      } else if (regionStart === regionEnd) {
        append(ta); // both added lines at the same place: keep both
        append(tb);
      } else {
        return { clean: false };
      }
    } else {
      append(textOf(hasA ? "a" : "b"));
    }
    pos = regionEnd;
  }
  append(o.slice(pos));
  return { clean: true, text: out.join("\n") };
}

// One note changed on both sides. Field by field: whichever side changed a field
// wins it, tags merge as a set, the text merges line by line. If the text clashes
// (both sides changed the same lines), this tab's text stays and the other
// version is kept on the note, encrypted with it, until the user picks one.
function mergeNoteVersions(baseSig, local, server) {
  const base = baseSig ? JSON.parse(baseSig) : {};
  const same = (x, y) =>
    canonicalJson(x === undefined ? null : x) === canonicalJson(y === undefined ? null : y);
  const pick = (field, norm = (v) => v) =>
    same(norm(local[field]), norm(base[field])) ? server[field] : local[field];
  const flag = (v) => !!v;
  const merged = { ...local };
  merged.folderId = pick("folderId");
  merged.pinned = !!pick("pinned", flag);
  merged.trashed = !!pick("trashed", flag);
  merged.tags = mergeSet(base.tags || [], local.tags || [], server.tags || []);
  merged.conflict = pick("conflict");
  merged.updatedAt =
    (local.updatedAt || "") >= (server.updatedAt || "") ? local.updatedAt : server.updatedAt;
  const text = mergeText(base.content || "", local.content || "", server.content || "");
  if (text.clean) {
    merged.content = text.text;
    merged.title = same(local.title, base.title)
      ? server.title
      : same(server.title, base.title)
        ? local.title
        : extractTitleFromContent(text.text);
    return { keep: merged, conflict: false };
  }
  merged.content = local.content;
  merged.title = local.title;
  merged.conflict = {
    title: server.title || "",
    content: server.content || "",
    updatedAt: server.updatedAt || new Date().toISOString(),
  };
  return { keep: merged, conflict: true };
}

function isSameVault(v) {
  return !!(
    v &&
    v.authVerifier === state.authVerifier &&
    v.kdf &&
    state.kdf &&
    v.kdf.salt === state.kdf.salt
  );
}

// Merges a server state into this tab: `data` is that state as the server holds
// it (ciphertext), `server` its plaintext, `etag` its name.
function mergeServerState(data, server, etag) {
  // Synchronous from here: nothing can change state between reading this tab's
  // records and replacing them. Anything typed but not yet committed is taken in
  // first, so it counts as this tab's change.
  commitEditorToNote(state.activeNoteId);
  const base = state.syncBase;
  const activeBefore = state.notes.find((n) => n.id === state.activeNoteId);
  const activeBeforeSig = activeBefore ? noteSig(activeBefore) : null;

  const notes = mergeRecords(base.notes, state.notes, server.notes, noteSig, mergeNoteVersions);
  const folders = mergeRecords(base.folders, state.folders, server.folders, folderSig, (b, l) => ({
    keep: l,
  }));
  const tags = mergeSet([...base.tags], state.tagLibrary || [], server.tags || []);

  state.notes = notes.list;
  state.folders = folders.list;
  state.tagLibrary = tags.sort((a, b) => a.localeCompare(b));
  // The server's vault is the new common ancestor, and its ciphertext is what an
  // untouched record is sent back as.
  adoptSyncBase(data, server);
  setEtag(etag);
  state.rawStore = data;
  const rehomed = adoptOrphanNotes(); // a note whose folder went elsewhere still needs a home
  absorbInUseTags();
  state.notes.forEach((n) => state.decryptedTitleCache.set(n.id, n.title || "Untitled"));
  retargetActiveAfterTrash();
  refreshAfterMerge(activeBefore, activeBeforeSig);

  const serverTags = new Set(server.tags || []);
  const tagsAhead =
    state.tagLibrary.length !== serverTags.size ||
    state.tagLibrary.some((t) => !serverTags.has(t));
  return {
    conflicts: notes.conflicts,
    localAhead: notes.localAhead || folders.localAhead || rehomed || tagsAhead,
  };
}

// Re-renders after a merge without disturbing the editor more than the merge did.
// The open note's text is patched in place (replaceEditorText), so the caret and
// the scroll position stay where they were; a full render would rewrite the
// textarea and throw the caret to the end mid-word.
function refreshAfterMerge(activeBefore, activeBeforeSig) {
  const activeAfter = state.notes.find((n) => n.id === state.activeNoteId);
  if (
    state.trashPreviewId ||
    !activeAfter ||
    !activeBefore ||
    activeAfter.id !== activeBefore.id
  ) {
    renderAll();
    return;
  }
  if (noteSig(activeAfter) !== activeBeforeSig) {
    if (state.conflictView === activeAfter.id) {
      renderActiveNote();
    } else {
      replaceEditorText(activeAfter.content || "");
      renderPreview(activeAfter.content || "");
      loadHeadings(activeAfter, activeAfter.content || "");
    }
    renderTOC();
    renderMetrics();
    renderTags();
  } else {
    // The open note is the same, but a note it links to may have been renamed,
    // trashed or deleted on the other device.
    redrawNoteLinks();
  }
  renderExplorer();
  renderLinkedFrom();
  renderTrashPanel();
  renderConflictBar();
}

// Replaces the editor's text with as small an edit as possible: only the part
// between the longest common start and end is rewritten, and the browser moves
// the caret and selection along with the text around it.
function replaceEditorText(text) {
  const ta = document.getElementById("markdown-textarea");
  if (!ta || ta.value === text) return;
  const old = ta.value;
  const max = Math.min(old.length, text.length);
  let start = 0;
  while (start < max && old.charCodeAt(start) === text.charCodeAt(start)) start++;
  let end = 0;
  while (
    end < max - start &&
    old.charCodeAt(old.length - 1 - end) === text.charCodeAt(text.length - 1 - end)
  ) {
    end++;
  }
  const scroll = ta.scrollTop;
  if (typeof ta.setRangeText === "function") {
    ta.setRangeText(text.slice(start, text.length - end), start, old.length - end, "preserve");
  } else {
    ta.value = text;
  }
  ta.scrollTop = scroll;
}

function mergeMessage(conflicts) {
  return conflicts
    ? `Changes from elsewhere were merged. ${conflicts} note${conflicts === 1 ? " was" : "s were"} changed on the same lines in two places. Both versions are kept: choose in the bar above the note`
    : "Changes from elsewhere were merged";
}

// Reads the whole vault from the server and merges it in. Used when a save is
// refused as stale, and when a change from elsewhere cannot be applied from what
// this tab holds.
async function mergeServerChanges() {
  const key = state.encryptionKey;
  if (!key || !state.syncBase) throw new Error("nothing to merge against");
  const res = await fetch(apiPath("api/store"), { cache: "no-store", headers: authHeaders() });
  if (!res.ok) throw new Error("HTTP " + res.status);
  const etag = res.headers.get("ETag") || null;
  const data = await res.json();
  if (!isSameVault(data)) return { replaced: true };
  const server = await decryptVaultIntoState(data, key);
  const merged = mergeServerState(data, server, etag);
  return { replaced: false, ...merged, note: mergeMessage(merged.conflicts) };
}

// ─── LIVE SYNC ─────────────────────────────────────
// While the vault is unlocked and the tab is visible, the tab holds one open
// connection to GET /api/events, and the server sends each change made elsewhere
// down it the moment the change lands (server.js liveStreams). Nothing polls. The
// tab connects when it unlocks or is shown, and disconnects when it locks or is
// hidden; a hidden tab catches up the moment it is shown again. After a lost
// connection it reconnects after a pause that doubles each time, up to 30 s, or at
// once when the browser reports the network back. Every connection names the
// state this tab holds, so the server sends exactly what it missed.
let liveSource = null;
let liveRetryTimer = null;
let liveRetryDelay = 1000;
const LIVE_RETRY_MAX_MS = 30000;

// What the live connection is doing, for the cloud badge and the cloud panel:
// "off" (locked, or not started), "connecting", "open", "retrying" (lost, and
// reconnecting by itself: scheduleLiveReconnect) or "paused" (the tab is hidden,
// and reconnects when shown). A drop the next try heals within a few seconds is
// not news; one that lasts shows on the badge until the connection is back.
let liveState = "off";
let liveDownSince = 0;
let liveShownTimer = null;
const LIVE_DOWN_SHOWN_MS = 5000;

function setLiveState(next) {
  if (next === liveState) return;
  liveState = next;
  clearTimeout(liveShownTimer);
  liveShownTimer = null;
  if (next === "retrying") {
    liveDownSince = Date.now();
    liveShownTimer = setTimeout(
      () => showSave(lastSave.message, lastSave.cls),
      LIVE_DOWN_SHOWN_MS,
    );
  }
  showSave(lastSave.message, lastSave.cls);
}

function liveDownShown() {
  return liveState === "retrying" && Date.now() - liveDownSince >= LIVE_DOWN_SHOWN_MS;
}

// The stream, read with fetch so it can carry the passphrase token (server.js, WHO
// MAY ASK): EventSource cannot send one. The server speaks Server-Sent Events as
// before: events of "event:" and "data:" lines, each ended by an empty line.
// onOpen once the server has accepted the stream, onEvent(type, data) for each
// event, and onError(status) once when it is refused (status: 401, 429, ...) or
// fails or ends (status 0). close() ends it without onError.
function openEventStream(url, headers, { onOpen, onEvent, onError }) {
  const ctrl = new AbortController();
  let closed = false;
  const fail = (status, res) => {
    if (closed) return;
    closed = true;
    onError(status, res);
  };
  (async () => {
    let res;
    try {
      res = await fetch(url, {
        headers: { ...headers, Accept: "text/event-stream" },
        cache: "no-store",
        signal: ctrl.signal,
      });
    } catch (err) {
      return fail(0);
    }
    if (!res.ok || !res.body) return fail(res.status, res);
    if (closed) return;
    onOpen();
    const reader = res.body.pipeThrough(new TextDecoderStream()).getReader();
    let buffer = "";
    let type = "message";
    let data = [];
    try {
      for (;;) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += value;
        let nl;
        while ((nl = buffer.indexOf("\n")) >= 0) {
          const line = buffer.slice(0, nl).replace(/\r$/, "");
          buffer = buffer.slice(nl + 1);
          if (line === "") {
            if (data.length && !closed) onEvent(type, data.join("\n"));
            type = "message";
            data = [];
            continue;
          }
          if (line.startsWith(":")) continue; // the server's keepalive comment
          const colon = line.indexOf(":");
          const field = colon < 0 ? line : line.slice(0, colon);
          let val = colon < 0 ? "" : line.slice(colon + 1);
          if (val.startsWith(" ")) val = val.slice(1);
          if (field === "event") type = val;
          else if (field === "data") data.push(val);
          // "id" and "retry" are EventSource's own bookkeeping: this tab names the
          // state it holds on every connection (?since=), and reconnects on its own
          // schedule (scheduleLiveReconnect).
        }
      }
    } catch (err) {
      // Ended by close(), or the connection broke.
    }
    fail(0);
  })();
  return {
    close() {
      closed = true;
      ctrl.abort();
    },
  };
}

function startLiveSync() {
  if (liveSource || !state.encryptionKey || !state.writeToken) return;
  if (document.visibilityState === "hidden") return;
  clearTimeout(liveRetryTimer);
  liveRetryTimer = null;
  const since = bareEtag(state.etag);
  // Reconnected from here rather than by the browser, so every new request names
  // the state this tab holds now, not the one it held when it first connected.
  const stream = openEventStream(
    apiPath("api/events") + (since ? "?since=" + encodeURIComponent(since) : ""),
    authHeaders(),
    {
      onOpen: () => {
        liveRetryDelay = 1000;
        setLiveState("open");
        // The server answers again: changes a failed save left here go now.
        if (state.unsaved) requestSave();
      },
      onEvent: (type, data) => {
        if (type === "change") {
          let change;
          try {
            change = JSON.parse(data);
          } catch (err) {
            return;
          }
          syncExclusive(() => applyServerChange(change)).catch((err) => {
            console.error("Applying a change from elsewhere failed:", err);
            showSave("Sync error: a change made elsewhere could not be applied", "error");
          });
        } else if (type === "backup") {
          // Off-site health: sent when the stream opens and whenever it changes.
          try {
            applyOffsiteStatus(JSON.parse(data));
          } catch (err) {
            // A malformed status changes nothing.
          }
        }
      },
      onError: (status, res) => {
        if (liveSource === stream) liveSource = null;
        if (status === 401) {
          // This tab's passphrase no longer opens the vault on the server: it was
          // replaced or set up again elsewhere. Retrying would only count wrong
          // passphrases against this address (server.js, WHO MAY ASK).
          vaultReplacedElsewhere();
          return;
        }
        setLiveState("retrying");
        // Too many wrong passphrases from this network: wait it out, as told.
        const wait = status === 429 && res ? Number(res.headers.get("Retry-After")) || 0 : 0;
        scheduleLiveReconnect(wait * 1000);
      },
    },
  );
  liveSource = stream;
  // A reconnect stays "retrying" until it is through, so the badge does not
  // clear on an attempt that fails again.
  if (liveState !== "retrying") setLiveState("connecting");
}

// `atLeast`: the server asked for a wait (Retry-After), which the next try keeps.
function scheduleLiveReconnect(atLeast = 0) {
  if (liveRetryTimer || !state.encryptionKey) return;
  if (document.visibilityState === "hidden") return; // being shown reconnects
  if (navigator.onLine === false) return; // the online event reconnects
  liveRetryTimer = setTimeout(() => {
    liveRetryTimer = null;
    startLiveSync();
  }, Math.max(liveRetryDelay, atLeast));
  liveRetryDelay = Math.min(liveRetryDelay * 2, LIVE_RETRY_MAX_MS);
}

function stopLiveSync() {
  clearTimeout(liveRetryTimer);
  liveRetryTimer = null;
  if (liveSource) {
    liveSource.close();
    liveSource = null;
  }
  setLiveState(document.visibilityState === "hidden" ? "paused" : "off");
}

function vaultReplacedElsewhere() {
  stopLiveSync();
  showSave(
    "Sync stopped: the vault on the server was replaced. Lock and unlock to load it",
    "error",
  );
}

// The plaintext of the state a change list leads to. Only the records it carries
// are decrypted. Every other record is unchanged since the sync base, and the
// base's signature of a record is that record's plaintext. Returns null when the
// base cannot account for a record; the caller then reads the whole vault.
async function plainFromChange(data, change) {
  const base = state.syncBase;
  const fresh = await decryptVaultIntoState(
    {
      folders: (change.folders && change.folders.put) || [],
      notes: (change.notes && change.notes.put) || [],
      tags: data.tags || [],
    },
    state.encryptionKey,
  );
  const rebuild = (list, decrypted, sigs) => {
    const byId = new Map(decrypted.map((r) => [r.id, r]));
    const out = [];
    for (const r of list || []) {
      const plain = byId.get(r.id) || (sigs.has(r.id) ? JSON.parse(sigs.get(r.id)) : null);
      if (!plain) return null;
      out.push(plain);
    }
    return out;
  };
  const folders = rebuild(data.folders, fresh.folders, base.folders);
  const notes = rebuild(data.notes, fresh.notes, base.notes);
  if (!folders || !notes) return null;
  return { folders, notes, tags: fresh.tags };
}

// One change from the stream. Applied from what this tab holds when it starts at
// this tab's state; ignored when it leads to a state this tab already has or has
// moved past; otherwise this tab missed something and reads the whole vault.
async function applyServerChange(change) {
  if (!state.encryptionKey || !state.vaultPlain || !state.syncBase) return;
  const current = bareEtag(state.etag);
  if (!change || !change.to || change.to === current) return;
  if (change.from === current && !change.full) {
    if (change.meta && !isSameVault(change.meta)) {
      vaultReplacedElsewhere();
      return;
    }
    const data = state.rawStore ? applyVaultDelta(state.rawStore, change) : null;
    const server = data ? await plainFromChange(data, change) : null;
    if (server) {
      const merged = mergeServerState(data, server, '"' + change.to + '"');
      if (merged.localAhead) requestSave();
      return;
    }
  } else if (heldStates.includes(change.to)) {
    return;
  }
  const merged = await mergeServerChanges();
  if (merged.replaced) {
    vaultReplacedElsewhere();
    return;
  }
  if (merged.localAhead) requestSave();
}

// ─── CHANGED ON THE SAME LINES IN TWO PLACES ───────
// Such a note keeps this tab's text and carries the other version (note.conflict,
// encrypted with the note) until the user chooses. The bar above the editor says
// so and offers the ways out. Nothing is decided for the user, and nothing is lost
// meanwhile: the other version travels with the note to every device.
function conflictedActiveNote() {
  if (state.trashPreviewId) return null;
  const note = state.notes.find((n) => n.id === state.activeNoteId);
  return note && !note.trashed && note.conflict ? note : null;
}

function formatWhen(iso) {
  const d = new Date(iso);
  return Number.isNaN(d.getTime())
    ? ""
    : d.toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });
}

function renderConflictBar() {
  const bar = document.getElementById("conflict-bar");
  if (!bar) return;
  const note = conflictedActiveNote();
  if (!note) {
    state.conflictView = null;
    bar.classList.add("hidden");
    bar.textContent = "";
    return;
  }
  const id = note.id;
  const showingOther = state.conflictView === id;
  const when = formatWhen(note.conflict.updatedAt);
  const text = document.createElement("span");
  text.className = "conflict-bar-text";
  text.textContent = showingOther
    ? `You are looking at the other version${when ? ", saved " + when : ""}. It is read-only.`
    : `This note was also changed in another tab or on another device${when ? " (" + when + ")" : ""}, on the same lines as here. You are looking at your version.`;
  const button = (label, action) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "conflict-bar-btn";
    b.textContent = label;
    b.addEventListener("click", () => action(id));
    return b;
  };
  bar.replaceChildren(
    text,
    button(showingOther ? "Back to mine" : "Show the other version", toggleConflictView),
    button("Use the other version", useOtherVersion),
    button("Keep mine", keepMyVersion),
  );
  bar.classList.remove("hidden");
  sizeToContent(bar, "--bar-h");
}

// Each action first saves what this tab typed, so the editor never shows
// anything else while an edit is unsaved.
async function toggleConflictView(id) {
  await flushPendingSave();
  state.conflictView = state.conflictView === id ? null : id;
  renderActiveNote();
  renderTOC();
  renderMetrics();
  renderConflictBar();
}

async function useOtherVersion(id) {
  await flushPendingSave();
  const note = state.notes.find((n) => n.id === id);
  if (!note || !note.conflict) return;
  note.content = note.conflict.content || "";
  note.title = note.conflict.title || extractTitleFromContent(note.content);
  delete note.conflict;
  note.updatedAt = new Date().toISOString();
  state.conflictView = null;
  state.decryptedTitleCache.set(note.id, note.title || "Untitled");
  renderAll();
  requestSave();
}

async function keepMyVersion(id) {
  await flushPendingSave();
  const note = state.notes.find((n) => n.id === id);
  if (!note || !note.conflict) return;
  delete note.conflict;
  note.updatedAt = new Date().toISOString();
  state.conflictView = null;
  renderAll();
  requestSave();
}

// ─── COALESCED PERSISTENCE ─────────────────────────
// Mutations render first and persist behind. One vault write in flight, at
// most one queued: a burst of N operations costs at most two writes — the one
// already flying plus one final write carrying the end state. Callers that
// need the outcome (import) await the returned promise; mutation handlers
// fire and forget, because the cloud badge is the truth of persistence.
let saveInFlight = null;
let saveQueued = null;

function requestSave() {
  if (saveInFlight) {
    if (!saveQueued) {
      saveQueued = saveInFlight.then(() => {
        saveQueued = null;
        return requestSave();
      });
    }
    return saveQueued;
  }
  saveInFlight = saveStore().finally(() => {
    saveInFlight = null;
  });
  return saveInFlight;
}

function pendingSave() {
  return saveQueued || saveInFlight || null;
}

// Locking wipes the key and unload ends the page: neither may outrun a
// debounced edit nor a write already flying or queued.
async function drainSaves() {
  updateOwnSectionLinks();
  await flushPendingSave();
  const p = pendingSave();
  if (p) await p;
}

// Selection lives here, AFTER decryption, because "is this note trashed" is an
// encrypted flag: a deleted note must never become the editable active note
// (that rendered a trashed note in an editable pane with an empty tree, and
// autosave would have written to it).
// Runs on both entry paths, after decryption: complete the library, repair
// strandings, then select.
async function settleVaultOnEntry() {
  const purged = purgeCiphertextTags();
  absorbInUseTags();
  if (adoptOrphanNotes() || purged) await saveStore();
  selectFirstLiveNote();
}

// Repair for vaults already carrying the damage the vaultPlain guard now
// prevents: a tag that still reads ENC:… after decryption is a doubly
// encrypted remnant, never something a user typed. Drop it from the library
// and from every note; the caller saves if anything went.
function purgeCiphertextTags() {
  const isCipher = (t) => typeof t === "string" && t.startsWith("ENC:");
  let changed = false;
  const lib = state.tagLibrary || [];
  const cleanLib = lib.filter((t) => !isCipher(t));
  if (cleanLib.length !== lib.length) {
    state.tagLibrary = cleanLib;
    changed = true;
  }
  for (const n of state.notes) {
    const tags = n.tags || [];
    const clean = tags.filter((t) => !isCipher(t));
    if (clean.length !== tags.length) {
      n.tags = clean;
      changed = true;
    }
  }
  if (changed) console.warn("Purged doubly encrypted tag remnants from the vault.");
  return changed;
}

// Every tag found on a note joins the in-memory library. Without this, a tag
// that arrived with the vault (rather than being created this session) would
// vanish the moment its last carrier let it go — the payload union alone was
// not enough, because it never wrote back into state.
function absorbInUseTags() {
  const all = new Set(state.tagLibrary || []);
  state.notes.forEach((n) => (n.tags || []).forEach((t) => all.add(t)));
  state.tagLibrary = [...all].sort((a, b) => a.localeCompare(b));
}

// The note that was open when the page was last used, remembered per browser, so
// a new tab, a reload or a browser restart opens it again instead of the first
// note in the vault (which is the newest one, since new notes go on top). Only
// the id is stored: ids are random and describe nothing, the same reason the open
// folders may live in localStorage (saveTreeState). An id from another vault, or
// of a note deleted since, matches nothing and the first live note is used.
const OPEN_NOTE_KEY = "lucid-open-note";

function rememberOpenNote(id) {
  try {
    localStorage.setItem(OPEN_NOTE_KEY, id);
  } catch (e) {}
  // For the palette's "Recently used". The note being left was in use until now, so
  // it comes right after the one opened. The open note drawn again is no new use: a
  // command run on it stays on top.
  const left = recentUses().find((use) => use.startsWith("note:"));
  if (left === noteUse(id)) return;
  if (left) rememberUse(left);
  rememberUse(noteUse(id));
}

// What was used last, newest first, per browser: the notes opened and the commands
// run. A note is kept as its id and a command as its name, never a title or anything
// typed, for the reason given above.
const RECENT_KEY = "lucid-recent";
const RECENT_KEPT = 30;
const noteUse = (id) => `note:${id}`;
const commandUse = (label) => `command:${label}`;

function recentUses() {
  try {
    const kept = JSON.parse(localStorage.getItem(RECENT_KEY));
    return Array.isArray(kept) ? kept.filter((use) => typeof use === "string") : [];
  } catch (e) {
    return [];
  }
}

function rememberUse(use) {
  const uses = [use, ...recentUses().filter((other) => other !== use)];
  try {
    localStorage.setItem(RECENT_KEY, JSON.stringify(uses.slice(0, RECENT_KEPT)));
  } catch (e) {}
}

function rememberedOpenNoteId() {
  try {
    return localStorage.getItem(OPEN_NOTE_KEY);
  } catch (e) {
    return null;
  }
}

function selectFirstLiveNote() {
  const live = state.notes.filter((n) => !n.trashed);
  const current = live.find((n) => n.id === state.activeNoteId);
  const remembered = current
    ? null
    : live.find((n) => n.id === rememberedOpenNoteId());
  const pick = current || remembered || live[0] || null;
  state.activeNoteId = pick ? pick.id : null;
  state.activeFolderId = pick ? pick.folderId : null;
}

// After decryptVaultIntoState(), note titles in state are already plaintext.
// The cache is kept only so existing render call-sites keep working.
async function preloadDecryptedTitles() {
  for (const n of state.notes) {
    state.decryptedTitleCache.set(n.id, n.title || "Untitled");
  }
}

function extractTitleFromContent(content) {
  if (!content) return "Untitled";
  const lines = content.trim().split("\n");
  if (!lines.length) return "Untitled";
  const firstLine = noteLinksAsText(lines[0]).replace(/^[#\s*->]+/, "").trim();
  return firstLine.substring(0, 50) || "Untitled";
}

// J-01/J-02: copy the editor into the note it belongs to. Captured against a
// specific note id, so a note switch inside the debounce window can no longer
// write one note's text into another — or silently discard it.
function commitEditorToNote(noteId) {
  const note = state.notes.find((n) => n.id === noteId);
  const ta = document.getElementById("markdown-textarea");
  if (!note || !ta || ta.readOnly) return false;
  const rawContent = ta.value || "";
  const rawTitle = extractTitleFromContent(rawContent);
  if (note.content === rawContent && note.title === rawTitle) return false; // nothing changed
  note.title = rawTitle;
  note.content = rawContent;
  note.isEncrypted = true;
  note.updatedAt = new Date().toISOString();
  state.decryptedTitleCache.set(note.id, rawTitle);
  // In the same step, so no save ever holds a renamed heading with its old links.
  updateSectionLinks(note);
  return true;
}

function triggerAutoSave() {
  if (state.saveTimeout) clearTimeout(state.saveTimeout);
  if (!state.encryptionKey) return;
  const targetId = state.activeNoteId; // bind now, not when the timer fires
  state.pendingNoteId = targetId;
  showSave("Syncing changes to vault", "saving");
  state.saveTimeout = setTimeout(async () => {
    state.saveTimeout = null;
    commitEditorToNote(targetId);
    state.pendingNoteId = null;
    renderExplorer();
    renderTOC();
    requestSave();
  }, 500);
}

// Run any pending autosave immediately instead of waiting out the debounce.
// Called before switching notes, and when the tab is hidden or closed.
async function flushPendingSave() {
  if (!state.saveTimeout) return;
  clearTimeout(state.saveTimeout);
  state.saveTimeout = null;
  const targetId = state.pendingNoteId || state.activeNoteId;
  state.pendingNoteId = null;
  if (!state.encryptionKey) return;
  commitEditorToNote(targetId);
  await requestSave();
}

// The visible label is gone: three distinct glyphs carry the state, and the
// tooltip carries the detail. The text is kept in the DOM but visually hidden,
// because this element is an aria-live region and an icon swap alone announces
// nothing to a screen reader.
const SYNC_ICONS = {
  error: "cloudCross",
  saving: "cloudConnection",
  reconnecting: "cloudConnection",
  ok: "cloudConnection",
};
// While off-site backup is healthy, the cloud carries an accent line on its
// outline: the state, without motion. The line is drawn around the cloud once
// each time a copy lands in the bucket: the event. A failed save's glyph has no
// outline to trace, so it stays as it is.
const OFFSITE_TRACED_ICONS = {
  cloudConnection: "cloudConnectionTraced",
};

// The off-site status as the server last sent it on the live stream, or null
// while there is none (locked, or no stream yet).
let offsiteStatus = null;
let lastSave = { message: "", cls: "" };

function offsiteHealthy(s = offsiteStatus) {
  return !!(s && s.configured && s.lastOk && !s.lastError);
}

// The cloud panel's status view, while it is open (set in the footer wiring).
let cloudStatusHook = null;

// The cloud badge reports saves, the live connection and the off-site copy, and
// nothing else. A live connection lost for longer than LIVE_DOWN_SHOWN_MS shows
// over a good state until it is back; a failed save keeps its own glyph, which
// says more.
function showSave(message, cls) {
  lastSave = { message, cls };
  const el = document.getElementById("save-indicator");
  if (el) {
    const live = cls !== "error" && liveDownShown();
    const shown = live ? "reconnecting" : cls;
    const base = SYNC_ICONS[shown] || SYNC_ICONS.ok;
    const traced = !live && offsiteHealthy() && OFFSITE_TRACED_ICONS[base];
    const text =
      (message || "Synced to vault") +
      (live
        ? ". Live sync is reconnecting"
        : traced
          ? ". Off-site backup is up to date"
          : "");
    el.className = "sync-status-badge" + (shown ? " " + shown : "");
    el.title = text;
    el.setAttribute("aria-label", text);
    el.innerHTML = `${ICONS[traced || base]} <span class="visually-hidden">${escapeHtml(text)}</span>`;
  }
  if (cloudStatusHook) cloudStatusHook();
}

// A status from the live stream: the badge follows it, and a run that copied
// states draws the line around the cloud once. The cloud panel, when open,
// shows the same status.
let offsiteStatusHook = null;
function applyOffsiteStatus(status) {
  offsiteStatus = status;
  showSave(lastSave.message, lastSave.cls);
  if (status && status.copied > 0 && offsiteHealthy(status)) {
    const el = document.getElementById("save-indicator");
    if (el) el.classList.add("offsite-copied");
  }
  if (offsiteStatusHook) offsiteStatusHook(status);
}

// Container runtime. /health is the only runtime fact the browser can obtain,
// and it can only speak for the application container: reading the health of
// caddy or the DDNS updater would require mounting the Docker socket into the
// internet-facing process, which is not a trade this project will make.
function formatUptime(seconds) {
  const s = Math.max(0, Math.floor(Number(seconds) || 0));
  const d = Math.floor(s / 86400);
  const h = Math.floor((s % 86400) / 3600);
  const m = Math.floor((s % 3600) / 60);
  if (d) return `${d}d ${h}h`;
  if (h) return `${h}h ${m}m`;
  if (m) return `${m}m`;
  return `${s}s`;
}

async function updateRuntimeIndicator() {
  const el = document.getElementById("runtime-indicator");
  if (!el) return;
  // The server panel's head repeats the title (paintServerHead), so a touch
  // screen, which shows no tooltip, reads it there.
  const set = (cls, msg) => {
    el.className = "runtime-badge" + (cls ? " " + cls : "");
    el.title = msg;
    el.setAttribute("aria-label", msg);
    const vh = el.querySelector(".visually-hidden");
    if (vh) vh.textContent = msg;
  };
  try {
    const res = await fetch(apiPath("health"));
    if (!res.ok) throw new Error(`health ${res.status}`);
    const data = await res.json();
    const healthy = data && data.status === "healthy";
    const uptime = formatUptime(data && data.uptime);
    set(
      healthy ? "" : "error",
      `Server ${healthy ? "healthy" : "reporting " + String(data && data.status)}, running ${uptime}`,
    );
  } catch (err) {
    set("error", "Server unreachable");
  }
}

// ─── RENDERERS ─────────────────────────────────────
// The three views over the same notes, as data rather than as branches. Module
// scope on purpose: the mode toggle, the keyboard handler and every renderer
// need the same list, and when this was three separate `if (mode === 'folders')`
// chains the third view was missed by four of them — edits and searches went on
// rendering the tag tree into a hidden container while the pinned list sat
// stale. A fourth view is now a row here, not another branch in five places.
const EXPLORER_MODES = {
  folders: { btn: "btn-mode-folders", tree: "folder-tree", render: renderTree },
  tags: { btn: "btn-mode-tags", tree: "tag-tree", render: renderTagTree },
  pinned: {
    btn: "btn-mode-pinned",
    tree: "pinned-tree",
    render: renderPinnedTree,
  },
};

// Show the container belonging to the active mode, hide the other two, and
// render it. The single entry point for "the note list changed".
// Search is its own view, not a filter applied to three others. While a query is
// live the explorer shows ONE flat list of matches: no folder headers, no tag
// groups, no pinned scaffolding to read around. Clearing the search puts the
// previous view back untouched, because the mode was never changed.
function noteMatchesQuery(n, q) {
  if (n.trashed) return false;
  const title = state.decryptedTitleCache.get(n.id) || n.title || "";
  return (
    (title && title.toLowerCase().includes(q)) ||
    (n.tags && n.tags.some((t) => t.toLowerCase().includes(q))) ||
    (typeof n.content === "string" &&
      !n.content.startsWith("ENC:") &&
      noteLinksAsText(n.content).toLowerCase().includes(q))
  );
}

function renderSearchResults() {
  const mode = EXPLORER_MODES[state.explorerMode];
  const container = document.getElementById(mode.tree);
  if (!container) return;
  const q = state.searchQuery.trim().toLowerCase();
  container.innerHTML = "";
  container.setAttribute("role", "tree");
  container.setAttribute("aria-label", "Search results");

  const hits = state.notes.filter((n) => noteMatchesQuery(n, q));
  if (!hits.length) {
    container.innerHTML =
      '<div class="empty-state empty-state-pane">No notes match</div>';
    return;
  }

  hits.forEach((note) => {
    const noteEl = document.createElement("div");
    noteEl.className =
      "tree-note" + (note.id === state.activeNoteId ? " active" : "");
    noteEl.setAttribute("role", "treeitem");
    noteEl.setAttribute(
      "aria-selected",
      String(note.id === state.activeNoteId),
    );
    noteEl.tabIndex = -1;
    noteEl.dataset.treeId = "note:" + note.id;

    let displayTitle = state.decryptedTitleCache.get(note.id);
    if (!displayTitle || displayTitle.startsWith("ENC:")) {
      displayTitle =
        note.title && !note.title.startsWith("ENC:")
          ? note.title
          : "Untitled Note";
    }
    noteEl.innerHTML =
      `${ICONS.note} <span>${escapeHtml(displayTitle)}</span>` +
      (note.pinned
        ? `<span class="pin-marker" aria-hidden="true">${ICONS[PIN_GLYPH]}</span>`
        : "");
    addRowMoreButton(noteEl, "Note Actions");

    noteEl.addEventListener("click", async (e) => {
      e.stopPropagation();
      await flushPendingSave();
      state.trashPreviewId = null;
      state.activeNoteId = note.id;
      state.activeFolderId = note.folderId;
      renderAll();
    });
    noteEl.addEventListener("contextmenu", (e) => {
      e.preventDefault();
      showTreeContextMenu(e.clientX, e.clientY, noteContextItems(note));
    });
    container.appendChild(noteEl);
  });

  updateTreeRoving(container);
}

// What the explorer drew last ("search" while a query is live), for its motion: the
// same view drawn again settles its rows, another view slides its list in.
let explorerShown = null;
function renderExplorer() {
  if (!EXPLORER_MODES[state.explorerMode]) state.explorerMode = "folders";
  const active = state.explorerMode;
  const searching = !!state.searchQuery.trim();
  const shown = searching ? "search" : active;
  const tree = document.getElementById(EXPLORER_MODES[active].tree);
  const order = Object.keys(EXPLORER_MODES);
  const before =
    tree && !searching && explorerShown === shown ? rowPlaces(tree) : null;
  const dir =
    !searching && EXPLORER_MODES[explorerShown] && explorerShown !== active
      ? Math.sign(order.indexOf(active) - order.indexOf(explorerShown))
      : 0;
  Object.entries(EXPLORER_MODES).forEach(([name, m]) => {
    const btn = document.getElementById(m.btn);
    const tree = document.getElementById(m.tree);
    if (btn) {
      btn.classList.toggle("active", name === active);
      btn.setAttribute("aria-pressed", String(name === active));
    }
    if (tree) tree.classList.toggle("hidden", name !== active);
  });
  if (searching) renderSearchResults();
  else EXPLORER_MODES[active].render();
  if (tree && before) settleRows(tree, before);
  else if (tree && dir) slideListIn(tree, dir);
  placeThumb(
    document.querySelector(".explorer-toolbar-pill"),
    ".explorer-pill-btn",
    dir !== 0,
  );
  explorerShown = shown;
}

function renderAll() {
  renderExplorer();
  renderActiveNote();
  renderTOC();
  renderLinkedFrom();
  renderMetrics();
  renderTags();
  renderTrashPanel();
  renderConflictBar();
  updateVaultShield();
}

// Move focus onto a row that has just been rendered, so the keyboard lands where
// the user's attention already is and focus is not left sitting on the button that
// created the thing.
function focusTreeItem(treeId) {
  const el = document.querySelector(`[data-tree-id="${treeId}"]`);
  if (!el) return;
  const container = el.closest('[role="tree"]');
  if (container) updateTreeRoving(container);
  el.tabIndex = 0;
  el.focus();
}

// Cleanup for a finished drag. It is called by the DROP handler, and not left to
// `dragend`, because dragend is unreachable after a successful drop: the drop calls
// renderAll(), which rebuilds the tree and destroys the very element the drag
// started on, so the browser has nothing left to fire dragend at. Measured on a
// live session: 20 dragstarts, 18 drops, 2 dragends — the two being the drags that
// were abandoned without dropping. Cleanup therefore has to belong to the path that
// actually runs, not to the one that only runs when the user changes their mind.
function clearDragState() {
  state.dragNoteId = null;
  document
    .querySelectorAll(".tree-note.dragging")
    .forEach((el) => el.classList.remove("dragging"));
  document
    .querySelectorAll(".tree-folder-header.drop-target")
    .forEach((el) => el.classList.remove("drop-target"));
}

// ─── PIXELS INTO REM ──────────────────────────────
// A browser measures in pixels; what is written back is in rem. 1rem is the text
// size set in that browser: 16px unless its owner chose another, so it is asked
// for, never assumed.
function remPx() {
  return parseFloat(getComputedStyle(document.documentElement).fontSize);
}
function toRem(px) {
  return px / remPx() + "rem";
}

// J-09: group heights are MEASURED, not hand-computed. The old (n*36+12)px
// formula assumed 36px per row while the CSS row actually costs ~37.5px, so
// folders clipped their tail from the 10th note. scrollHeight is the truth;
// converted to rem so the stored value stays relational.
function sizeTreeGroups(container) {
  container.querySelectorAll(".tree-notes:not(.collapsed)").forEach((el) => {
    el.style.maxHeight = toRem(el.scrollHeight);
  });
}

// ─── MOTION ───────────────────────────────────────
// The motions started here take their times and curves from styles.css's tokens,
// so CSS and script stay one system (planning/MOTION.md). Reduced motion keeps
// what is shown and drops every movement.
function reducedMotion() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}
function motionToken(name) {
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim();
}
function motionMs(name) {
  const v = motionToken(name);
  return v.endsWith("ms") ? parseFloat(v) : parseFloat(v) * 1000;
}

// Rows revealed under what was touched drop in from above, one after another, in
// the order they are read: the first DROP_ROWS of them, the rest with the group.
// `after` holds them back (ms), as when the rows around must first make room.
const DROP_ROWS = 8;
function dropRowsIn(rows, after = 0) {
  if (reducedMotion()) return;
  const duration = motionMs("--motion-base");
  const step = motionMs("--motion-step");
  const easing = motionToken("--ease-standard");
  [...rows].slice(0, DROP_ROWS).forEach((el, i) =>
    el.animate(
      [
        { opacity: 0, transform: "translateY(-0.375rem)" },
        { opacity: 1, transform: "none" },
      ],
      { duration, delay: after + i * step, easing, fill: "backwards" },
    ),
  );
}

// A panel that opens to its content's height (styles.css: the trash panel, the
// conflict bar): the height its children take, kept in a custom property that its
// max-height, and so its opening, moves to. The children are measured, not the
// panel, whose own padding may still be on its way in; CSS adds the padding.
function sizeToContent(el, prop) {
  if (!el || el.hidden || el.classList.contains("hidden")) return;
  const boxes = [...el.children]
    .filter((k) => !k.hidden)
    .map((k) => k.getBoundingClientRect());
  if (!boxes.length) return;
  const top = Math.min(...boxes.map((b) => b.top));
  const bottom = Math.max(...boxes.map((b) => b.bottom));
  el.style.setProperty(prop, toRem(bottom - top));
}

// A folder or tag opened or closed where it is, not by building the tree again:
// the group's height moves between 0 and its measured height (styles.css,
// .tree-notes), the chevron turns, and the first rows drop in. A rebuild would
// draw the group already at its end, leaving nothing to move. A second click
// mid-motion takes over from wherever the height is.
function setGroupOpen(header, group, open) {
  header.classList.toggle("open", open);
  header.setAttribute("aria-expanded", String(open));
  group.getAnimations({ subtree: true }).forEach((a) => {
    if (!(a instanceof CSSTransition)) a.cancel();
  });
  if (open) {
    group.classList.remove("collapsed");
    group.style.maxHeight = toRem(group.scrollHeight);
    dropRowsIn(group.querySelectorAll(":scope > .tree-note"));
  } else {
    group.style.maxHeight = "0";
    group.classList.add("collapsed");
  }
  const tree = header.closest('[role="tree"]');
  if (tree) updateTreeRoving(tree);
}

// The rows a tree shows, by id, with where each one sits and where its folder (or
// tag) sits: read before the tree is built again, so what moved can slide from
// where it was (settleRows).
function rowPlaces(tree) {
  const places = new Map();
  tree.querySelectorAll("[data-tree-id]").forEach((row) => {
    if (!isTreeItemVisible(row)) return;
    const wrap = row.closest(".tree-folder");
    places.set(row.dataset.treeId, {
      top: row.getBoundingClientRect().top,
      wrapTop: wrap ? wrap.getBoundingClientRect().top : 0,
    });
  });
  return places;
}

// After a rebuild of the same view (a note added, moved, deleted or renamed, or a
// change from another device): what moved slides from its old place to its new
// one, and a new row drops in where it landed once the rows around have made room.
// A folder that moved slides whole, its header and its notes together: its notes
// alone would start outside their group, which clips them (overflow, for folding),
// and blink in. Inside a folder, a row slides only by how it moved within it. Many
// new rows at once are a different list, not an edit, and simply appear.
function settleRows(tree, before) {
  if (reducedMotion() || !before.size) return;
  const duration = motionMs("--motion-base");
  const easing = motionToken("--ease-standard");
  const slide = (el, dy) => {
    if (Math.abs(dy) < 1) return;
    el.animate([{ transform: `translateY(${dy}px)` }, { transform: "none" }], {
      duration,
      easing,
    });
  };
  const fresh = [];
  tree.querySelectorAll("[data-tree-id]").forEach((row) => {
    if (!isTreeItemVisible(row)) return;
    const was = before.get(row.dataset.treeId);
    if (!was) {
      fresh.push(row);
      return;
    }
    const top = row.getBoundingClientRect().top;
    const wrap = row.closest(".tree-folder");
    if (!wrap) {
      slide(row, was.top - top);
      return;
    }
    const head = wrap.querySelector(":scope > [data-tree-id]");
    const headWas = head && before.get(head.dataset.treeId);
    const wrapDy = headWas ? headWas.wrapTop - wrap.getBoundingClientRect().top : 0;
    if (row === head) slide(wrap, wrapDy);
    else slide(row, was.top - top - wrapDy);
  });
  if (fresh.length && fresh.length <= 3)
    dropRowsIn(fresh, motionMs("--motion-fast"));
}

// Folders, Tags, Pinned: the new view's list comes in from the side of the button
// that was chosen, in the order the buttons stand.
function slideListIn(tree, dir) {
  if (reducedMotion()) return;
  tree.getAnimations().forEach((a) => a.cancel());
  tree.animate(
    [
      { opacity: 0, transform: `translateX(${dir * 0.75}rem)` },
      { opacity: 1, transform: "none" },
    ],
    { duration: motionMs("--motion-base"), easing: motionToken("--ease-standard") },
  );
}

// The pressed-in mark of a row of choices (the explorer's views, the view tabs):
// one element under the buttons (styles.css, .choice-thumb) that slides to the
// chosen one, so the choice is seen moving rather than one button going out and
// another lighting up. Its first placing, and every resize, put it in place at once.
function placeThumb(group, buttonSelector, animate) {
  if (!group) return;
  const thumb = group.querySelector(":scope > .choice-thumb");
  if (!thumb) return;
  const on = group.querySelector(`:scope > ${buttonSelector}.active`);
  thumb.classList.toggle("is-off", !on);
  if (!on) return;
  thumb.classList.toggle("no-motion", !animate || !thumb.dataset.placed);
  thumb.style.setProperty("--thumb-x", toRem(on.offsetLeft));
  thumb.style.setProperty("--thumb-w", toRem(on.offsetWidth));
  thumb.dataset.placed = "y";
}
function watchThumb(group, buttonSelector) {
  if (!group || !window.ResizeObserver) return;
  new ResizeObserver(() => placeThumb(group, buttonSelector, false)).observe(group);
}

// A whole area changing its layout: Editor / Split / Preview, a side pane, the
// theme. One view transition: data-morph and its details on <html> name the panes
// for its length (styles.css, MORPHS), the page is laid out once, and what moves
// is a picture of each pane, clipped by its box, never stretched. Without view
// transitions, or with reduced motion, the change happens at once. A second morph
// mid-way takes over; only the last one clears the names.
let morphCount = 0;
function morph(kind, details, update) {
  if (!document.startViewTransition || reducedMotion()) {
    update();
    return;
  }
  // A menu, panel or scrim on its way out as the morph starts (a theme picked
  // from its menu closes the menu first) finishes going now, or it would be in
  // the picture of the page before and leave a second time on the page after.
  document
    .querySelectorAll(
      ".context-menu, .server-panel, .note-card, .palette, .menu-scrim, .pane-scrim",
    )
    .forEach((el) => el.getAnimations().forEach((a) => a.finish()));
  const root = document.documentElement;
  const mine = ++morphCount;
  const clear = () => {
    if (mine !== morphCount) return;
    Object.keys(root.dataset)
      .filter((k) => k.startsWith("morph"))
      .forEach((k) => delete root.dataset[k]);
  };
  clear();
  root.dataset.morph = kind;
  Object.entries(details).forEach(([k, v]) => {
    root.dataset["morph" + k[0].toUpperCase() + k.slice(1)] = v;
  });
  document.startViewTransition(update).finished.then(clear, clear);
}

// Which panes a view shows, for its morph: a pane in both views stays and reshapes,
// one only in the new view comes in, one only in the old leaves.
const VIEW_PANES = {
  editor: ["editor"],
  preview: ["preview"],
  "split-horizontal": ["editor", "preview"],
  "split-vertical": ["editor", "preview"],
};
function morphView(from, to, update) {
  const was = VIEW_PANES[from] || [];
  const now = VIEW_PANES[to] || [];
  const role = (p) =>
    was.includes(p) && now.includes(p)
      ? "stay"
      : now.includes(p)
        ? "in"
        : was.includes(p)
          ? "out"
          : "none";
  const axis = from === "split-vertical" || to === "split-vertical" ? "y" : "x";
  morph("view", { editor: role("editor"), preview: role("preview"), axis }, update);
}

// The note on screen changes with the tree's direction (morph "note"): further
// down the list, the old note leaves upward and the new one comes from below;
// further up, the other way; with no order between them (a note from elsewhere),
// one fades into the other. The new note is in place at once, the old one only a
// picture on its way out, and clicks pass through to the page meanwhile.
function noteSwapDir(fromId, toId) {
  const tree = document.getElementById(
    (EXPLORER_MODES[state.explorerMode] || EXPLORER_MODES.folders).tree,
  );
  if (!tree || !fromId || !toId) return "none";
  const ids = [...tree.querySelectorAll(".tree-note")].map((r) => r.dataset.treeId);
  const a = ids.indexOf("note:" + fromId);
  const b = ids.indexOf("note:" + toId);
  if (a < 0 || b < 0 || a === b) return "none";
  return b > a ? "down" : "up";
}

// Another note opened from a tree: the highlight moves between rows where they
// are, and everything but the explorer renders as renderAll does (renderSelection),
// through the note morph when it can run. Rebuilding the trees for a change of one
// class would cut short a folder still opening. While a search is live its list is
// rebuilt as before.
function renderAfterSelect() {
  if (state.searchQuery.trim()) {
    renderAll();
    return;
  }
  // On a phone the note is picked in the drawer, which lies over the editor; the
  // morph's pictures would be drawn over the drawer as it slides away. There the
  // drawer itself uncovers the note, which settles in with its own entrance.
  const from = shownNoteKey;
  if (
    from &&
    from !== state.activeNoteId &&
    document.startViewTransition &&
    !reducedMotion() &&
    !isCompactLayout()
  ) {
    const dir = noteSwapDir(from, state.activeNoteId);
    // The morph carries the change, so the note's own entrance must not play
    // inside it as well (renderActiveNote plays it for a change it sees).
    shownNoteKey = state.activeNoteId;
    morph("note", { dir }, renderSelection);
    return;
  }
  renderSelection();
}

function renderSelection() {
  Object.values(EXPLORER_MODES).forEach((m) => {
    const tree = document.getElementById(m.tree);
    if (!tree) return;
    tree.querySelectorAll(".tree-note").forEach((row) => {
      const on = row.dataset.treeId === "note:" + state.activeNoteId;
      row.classList.toggle("active", on);
      row.setAttribute("aria-selected", String(on));
    });
    tree
      .querySelectorAll('.tree-folder-header[data-tree-id^="folder:"]')
      .forEach((h) =>
        h.classList.toggle(
          "active",
          h.dataset.treeId === "folder:" + state.activeFolderId,
        ),
      );
    updateTreeRoving(tree);
  });
  renderActiveNote();
  renderTOC();
  renderLinkedFrom();
  renderMetrics();
  renderTags();
  renderTrashPanel();
  renderConflictBar();
  updateVaultShield();
}

function renderTree() {
  const container = document.getElementById("folder-tree");
  if (!container) return;
  container.innerHTML = "";
  container.setAttribute("role", "tree");
  container.setAttribute("aria-label", "Folders");
  state.folders
    .filter((f) => !f.trashed)
    .forEach((folder) => {
      const folderNotes = state.notes.filter(
        (n) => !n.trashed && n.folderId === folder.id,
      );

      const isOpen = state.openFolderIds.has(folder.id);
      const isActive = state.activeFolderId === folder.id;

      const wrapper = document.createElement("div");
      wrapper.className = "tree-folder";

      const header = document.createElement("div");
      header.className =
        "tree-folder-header" +
        (isActive ? " active" : "") +
        (isOpen ? " open" : "");
      header.setAttribute("role", "treeitem");
      // An empty folder has nothing to expand and nothing to count: no caret, no
      // badge, and the closed glyph regardless of stored open state. The state is
      // still remembered — it simply has nothing to paint until a note arrives.
      const isEmpty = folderNotes.length === 0;
      if (isEmpty) header.removeAttribute("aria-expanded");
      else header.setAttribute("aria-expanded", String(isOpen));
      header.tabIndex = -1;
      header.dataset.treeId = "folder:" + folder.id;

      // One chevron, turned by CSS while the folder is open (.open .tree-caret).
      const caretHtml = isEmpty
        ? '<span class="tree-caret-blank" aria-hidden="true"></span>'
        : ICONS.chevron;
      const folderIconHtml =
        isOpen && !isEmpty ? ICONS.folderOpen : ICONS.folderClosed;
      const countHtml = isEmpty
        ? ""
        : `<span class="count-badge">${folderNotes.length}</span>`;
      header.innerHTML = `${caretHtml}${folderIconHtml} <span>${escapeHtml(folder.name)}</span>${countHtml}`;
      addRowMoreButton(header, "Folder Actions");

      // Opened and closed in place (setGroupOpen), so the group can move.
      header.addEventListener("click", () => {
        state.activeFolderId = folder.id;
        const open = !state.openFolderIds.has(folder.id);
        if (open) state.openFolderIds.add(folder.id);
        else state.openFolderIds.delete(folder.id);
        saveTreeState();
        container
          .querySelectorAll(".tree-folder-header.active")
          .forEach((h) => h.classList.remove("active"));
        header.classList.add("active");
        header.classList.toggle("open", open);
        // An empty folder has nothing to open: only its remembered state changes.
        if (isEmpty) return;
        const glyph = header.children[1];
        if (glyph) glyph.outerHTML = open ? ICONS.folderOpen : ICONS.folderClosed;
        setGroupOpen(header, notesContainer, open);
      });

      // Drop target: a note dragged onto this folder header moves into it.
      header.addEventListener("dragover", (e) => {
        if (!state.dragNoteId) return;
        const dragged = state.notes.find((n) => n.id === state.dragNoteId);
        if (!dragged || (!dragged.trashed && dragged.folderId === folder.id))
          return;
        e.preventDefault(); // without this the drop never fires
        e.dataTransfer.dropEffect = "move";
        header.classList.add("drop-target");
      });

      header.addEventListener("dragleave", () =>
        header.classList.remove("drop-target"),
      );

      header.addEventListener("drop", async (e) => {
        e.preventDefault();
        const noteId = state.dragNoteId;
        clearDragState();
        if (!noteId) return;
        const note = state.notes.find((n) => n.id === noteId);
        if (!note || (!note.trashed && note.folderId === folder.id)) return;
        await flushPendingSave(); // never lose the in-flight edit
        note.folderId = folder.id;
        note.trashed = false; // dragging out of the trash restores
        note.updatedAt = new Date().toISOString();
        state.openFolderIds.add(folder.id); // reveal where it landed
        saveTreeState();
        renderAll();
        requestSave();
      });

      // Right-click context menu for Folder
      header.addEventListener("contextmenu", (e) => {
        e.preventDefault();
        const hasNotes = state.notes.some(
          (n) => n.folderId === folder.id && !n.trashed,
        );
        const items = [
          {
            label: "New Note",
            icon: ICONS.noteAdd,
            action: () => createNoteInFolder(folder.id),
          },
        ];
        if (hasNotes) {
          items.push({
            label: "Download (.zip)",
            icon: ICONS.box,
            action: () => downloadFolder(folder),
          });
        }
        items.push(
          { divider: true },
          {
            label: "Rename",
            icon: ICONS.edit,
            action: () => renameFolder(folder),
          },
          { divider: true },
          {
            label: "Delete",
            icon: ICONS.folderCross,
            danger: true,
            action: () => trashFolder(folder),
          },
        );
        showTreeContextMenu(e.clientX, e.clientY, items);
      });

      wrapper.appendChild(header);

      const notesContainer = document.createElement("div");
      notesContainer.className = "tree-notes" + (isOpen ? "" : " collapsed");
      notesContainer.setAttribute("role", "group");
      if (!isOpen) notesContainer.style.maxHeight = "0"; // open groups sized by sizeTreeGroups()

      folderNotes.forEach((note) => {
        const noteEl = document.createElement("div");
        noteEl.className =
          "tree-note" + (note.id === state.activeNoteId ? " active" : "");
        noteEl.setAttribute("role", "treeitem");
        noteEl.setAttribute(
          "aria-selected",
          String(note.id === state.activeNoteId),
        );
        noteEl.tabIndex = -1;
        noteEl.dataset.treeId = "note:" + note.id;

        let displayTitle = state.decryptedTitleCache.get(note.id);
        if (!displayTitle || displayTitle.startsWith("ENC:")) {
          displayTitle =
            note.title && !note.title.startsWith("ENC:")
              ? note.title
              : "Untitled Note";
        }

        noteEl.innerHTML =
          `${ICONS.note} <span>${escapeHtml(displayTitle)}</span>` +
          (note.pinned
            ? `<span class="pin-marker" aria-hidden="true">${ICONS[PIN_GLYPH]}</span>`
            : "");
        addRowMoreButton(noteEl, "Note Actions");

        noteEl.draggable = true;

        noteEl.addEventListener("dragstart", (e) => {
          state.dragNoteId = note.id;
          e.dataTransfer.effectAllowed = "move";
          e.dataTransfer.setData("text/plain", note.id);
          noteEl.classList.add("dragging");
        });

        // Only reached when a drag is abandoned without dropping on a folder.
        noteEl.addEventListener("dragend", clearDragState);

        noteEl.addEventListener("click", async (e) => {
          e.stopPropagation();
          await flushPendingSave(); // J-02: never drop the previous note's edits
          state.trashPreviewId = null; // any live selection leaves the trash preview
          state.activeNoteId = note.id;
          state.activeFolderId = note.folderId;
          renderAfterSelect();
        });

        // Right-click context menu for Note
        noteEl.addEventListener("contextmenu", (e) => {
          e.preventDefault();
          showTreeContextMenu(e.clientX, e.clientY, noteContextItems(note));
        });

        notesContainer.appendChild(noteEl);
      });

      wrapper.appendChild(notesContainer);
      container.appendChild(wrapper);
    });
  sizeTreeGroups(container);
  updateTreeRoving(container);
}

// ─── EXPANDABLE NESTED TAG TREE IN TAG VIEW ──────
// Pinned view: a flat list of pinned notes. No folder headers and no grouping —
// only notes can be pinned, so there is no hierarchy to show and nothing to expand.
function renderPinnedTree() {
  const container = document.getElementById("pinned-tree");
  if (!container) return;
  container.innerHTML = "";
  container.setAttribute("role", "tree");
  container.setAttribute("aria-label", "Pinned notes");
  const matching = state.notes.filter((n) => n.pinned && !n.trashed);
  if (!matching.length) {
    container.innerHTML =
      '<div class="empty-state empty-state-pane">Nothing pinned yet. Right-click a note to pin it.</div>';
    return;
  }

  matching.forEach((note) => {
    const noteEl = document.createElement("div");
    noteEl.className =
      "tree-note" + (note.id === state.activeNoteId ? " active" : "");
    noteEl.setAttribute("role", "treeitem");
    noteEl.setAttribute(
      "aria-selected",
      String(note.id === state.activeNoteId),
    );
    noteEl.tabIndex = -1;
    noteEl.dataset.treeId = "note:" + note.id;

    let displayTitle = state.decryptedTitleCache.get(note.id);
    if (!displayTitle || displayTitle.startsWith("ENC:")) {
      displayTitle =
        note.title && !note.title.startsWith("ENC:")
          ? note.title
          : "Untitled Note";
    }
    noteEl.innerHTML =
      `${ICONS.note} <span>${escapeHtml(displayTitle)}</span>` +
      `<span class="pin-marker" aria-hidden="true">${ICONS[PIN_GLYPH]}</span>`;
    addRowMoreButton(noteEl, "Note Actions");

    noteEl.addEventListener("click", async (e) => {
      e.stopPropagation();
      await flushPendingSave();
      state.trashPreviewId = null; // any live selection leaves the trash preview
      state.activeNoteId = note.id;
      state.activeFolderId = note.folderId;
      renderAfterSelect();
    });

    noteEl.addEventListener("contextmenu", (e) => {
      e.preventDefault();
      showTreeContextMenu(e.clientX, e.clientY, noteContextItems(note));
    });

    container.appendChild(noteEl);
  });

  updateTreeRoving(container);
}

function renderTagTree() {
  const container = document.getElementById("tag-tree");
  if (!container) return;
  container.innerHTML = "";
  container.setAttribute("role", "tree");
  container.setAttribute("aria-label", "Tags");

  const tagMap = new Map();
  state.notes
    .filter((n) => !n.trashed)
    .forEach((n) => {
      (n.tags || []).forEach((t) => {
        const list = tagMap.get(t) || [];
        list.push(n);
        tagMap.set(t, list);
      });
    });

  if (!tagMap.size) {
    container.innerHTML =
      '<div class="empty-state empty-state-pane">No tags yet. Right-click a note to add one.</div>';
    return;
  }

  Array.from(tagMap.entries())
    .sort((a, b) => a[0].localeCompare(b[0]))
    .forEach(([tag, tagNotes]) => {
      const isOpen = state.openTagNames.has(tag);
      const wrapper = document.createElement("div");
      wrapper.className = "tree-folder";

      const header = document.createElement("div");
      header.className = "tree-folder-header" + (isOpen ? " open" : "");
      header.setAttribute("role", "treeitem");
      header.setAttribute("aria-expanded", String(isOpen));
      header.tabIndex = -1;
      header.dataset.treeId = "tag:" + tag;
      header.innerHTML = `${ICONS.chevron}${ICONS.tag} <span>#${escapeHtml(tag)}</span><span class="count-badge">${tagNotes.length}</span>`;
      addRowMoreButton(header, "Tag Actions");

      // Opened and closed in place, as a folder is (setGroupOpen).
      header.addEventListener("click", () => {
        const open = !state.openTagNames.has(tag);
        if (open) state.openTagNames.add(tag);
        else state.openTagNames.delete(tag);
        saveTreeState();
        setGroupOpen(header, notesContainer, open);
      });

      header.addEventListener("contextmenu", (e) => {
        e.preventDefault();
        showTreeContextMenu(e.clientX, e.clientY, [
          {
            label: `Rename Tag #${tag}`,
            icon: ICONS.edit,
            action: () => renameTagGlobal(tag),
          },
          {
            label: `Remove Tag #${tag}`,
            icon: ICONS.tagCross,
            danger: true,
            action: () => removeTagGlobal(tag),
          },
        ]);
      });

      wrapper.appendChild(header);

      const notesContainer = document.createElement("div");
      notesContainer.className = "tree-notes" + (isOpen ? "" : " collapsed");
      notesContainer.setAttribute("role", "group");
      if (!isOpen) notesContainer.style.maxHeight = "0"; // open groups sized by sizeTreeGroups()

      tagNotes.forEach((note) => {
        const noteEl = document.createElement("div");
        noteEl.className =
          "tree-note" + (note.id === state.activeNoteId ? " active" : "");
        noteEl.setAttribute("role", "treeitem");
        noteEl.setAttribute(
          "aria-selected",
          String(note.id === state.activeNoteId),
        );
        noteEl.tabIndex = -1;
        noteEl.dataset.treeId = "note:" + note.id;

        let displayTitle = state.decryptedTitleCache.get(note.id);
        if (!displayTitle || displayTitle.startsWith("ENC:")) {
          displayTitle =
            note.title && !note.title.startsWith("ENC:")
              ? note.title
              : "Untitled Note";
        }

        noteEl.innerHTML = `${ICONS.note} <span>${escapeHtml(displayTitle)}</span>`;
        addRowMoreButton(noteEl, "Note Actions");

        noteEl.addEventListener("click", async (e) => {
          e.stopPropagation();
          await flushPendingSave(); // J-02: never drop the previous note's edits
          state.trashPreviewId = null; // any live selection leaves the trash preview
          state.activeNoteId = note.id;
          state.activeFolderId = note.folderId;
          renderAfterSelect();
        });

        noteEl.addEventListener("contextmenu", (e) => {
          e.preventDefault();
          showTreeContextMenu(e.clientX, e.clientY, noteContextItems(note));
        });

        notesContainer.appendChild(noteEl);
      });

      wrapper.appendChild(notesContainer);
      container.appendChild(wrapper);
    });
  sizeTreeGroups(container);
  updateTreeRoving(container);
}

// ─── TREE KEYBOARD NAVIGATION + ARIA ROVING TABINDEX ───────────────
function isTreeItemVisible(el) {
  return (
    !!el && el.offsetParent !== null && !el.closest(".tree-notes.collapsed")
  );
}
function updateTreeRoving(container) {
  const all = [...container.querySelectorAll('[role="treeitem"]')];
  const items = all.filter(isTreeItemVisible);
  if (!items.length) return;
  all.forEach((i) => {
    i.tabIndex = -1;
  });
  let cur = state.treeFocusId
    ? items.find((i) => i.dataset.treeId === state.treeFocusId)
    : null;
  if (!cur) cur = container.querySelector(".tree-note.active");
  if (!cur || !isTreeItemVisible(cur)) cur = items[0];
  cur.tabIndex = 0;
}
function refocusTree(container) {
  const all = [...container.querySelectorAll('[role="treeitem"]')];
  let el = state.treeFocusId
    ? all.find(
        (i) => i.dataset.treeId === state.treeFocusId && isTreeItemVisible(i),
      )
    : null;
  if (!el) el = all.find((i) => i.tabIndex === 0 && isTreeItemVisible(i));
  if (el) {
    all.forEach((i) => (i.tabIndex = -1));
    el.tabIndex = 0;
    el.focus();
  }
}
function initTreeKeyboard() {
  // Driven off EXPLORER_MODES so a view cannot be given rows, roving tabindex and
  // role="tree" and then be left without arrow keys, which is what happened to the
  // pinned view while this was a hand-written list of two ids. The trash list is
  // not an explorer mode (it lives in its own panel above the footer) but its
  // rows join the same wiring.
  [...Object.values(EXPLORER_MODES).map((m) => m.tree), "trash-list"].forEach(
    (id) => {
      const container = document.getElementById(id);
      if (!container) return;
      container.addEventListener("keydown", (e) => {
        const items = [
          ...container.querySelectorAll('[role="treeitem"]'),
        ].filter(isTreeItemVisible);
        const cur = document.activeElement;
        const idx = items.indexOf(cur);
        if (idx < 0) return;
        const isFolder = cur.classList.contains("tree-folder-header");
        const move = (el) => {
          if (!el) return;
          items.forEach((i) => (i.tabIndex = -1));
          el.tabIndex = 0;
          el.focus();
          state.treeFocusId = el.dataset.treeId;
        };
        const activate = () => {
          state.treeFocusId = cur.dataset.treeId;
          cur.click();
          requestAnimationFrame(() => refocusTree(container));
        };
        switch (e.key) {
          case "ArrowDown":
            e.preventDefault();
            move(items[Math.min(idx + 1, items.length - 1)]);
            break;
          case "ArrowUp":
            e.preventDefault();
            move(items[Math.max(idx - 1, 0)]);
            break;
          case "Home":
            e.preventDefault();
            move(items[0]);
            break;
          case "End":
            e.preventDefault();
            move(items[items.length - 1]);
            break;
          case "Enter":
          case " ":
            e.preventDefault();
            activate();
            break;
          case "ArrowRight":
            if (isFolder) {
              e.preventDefault();
              if (cur.getAttribute("aria-expanded") === "false") activate();
              else move(items[idx + 1]);
            }
            break;
          case "ArrowLeft":
            e.preventDefault();
            if (isFolder && cur.getAttribute("aria-expanded") === "true")
              activate();
            else {
              for (let j = idx - 1; j >= 0; j--) {
                if (items[j].classList.contains("tree-folder-header")) {
                  move(items[j]);
                  break;
                }
              }
            }
            break;
        }
      });
    },
  );
}

// ─── RIGHT-CLICK CONTEXT MENU SYSTEM ───────────────
// Where the last menu opened — submenus (the tag picker) reuse it so they land
// on the same anchor instead of guessing.
let lastMenuX = 0;
let lastMenuY = 0;

let activeSubmenuEl = null;

let closeServerPanelHook = null; // set once the footer wiring exists

// Phones: the note tree is a drawer and every menu rises as a bottom sheet. Only
// on a touch screen (pointer: coarse), so a desktop browser at any width keeps
// exactly its own layout. The same query strings as the matching @media blocks
// in styles.css (PHONE AND TABLET).
const COMPACT_MQ =
  "(max-width: 40rem) and (pointer: coarse), (max-height: 30rem) and (pointer: coarse)";
const INSPECTOR_DRAWER_MQ = "(max-width: 60rem) and (pointer: coarse)";
const TOUCH_MQ = "(pointer: coarse)";
function isCompactLayout() {
  return window.matchMedia(COMPACT_MQ).matches;
}
function isTouchPointer() {
  return window.matchMedia(TOUCH_MQ).matches;
}

// The heading a bottom sheet shows: the note, folder or setting its menu acts
// on. Set by whatever opened the menu (see initPhoneLayout), read once by the
// next showTreeContextMenu, and kept while that menu re-renders in place.
let nextMenuTitle = "";

// options (the editor's menu sets both; every other menu none):
//   twoColumns  on a touch screen its entries sit in two columns (styles.css,
//               THE EDITOR'S MENU ON A TOUCH SCREEN)
//   moreCue     on a touch screen, where it still runs past its room, it shows
//               there is more (fitMoreCue)
function showTreeContextMenu(x, y, items, options = {}) {
  lastMenuX = x;
  lastMenuY = y;
  const menu = document.getElementById("tree-context-menu");
  if (!menu) return;
  const asSheet = isCompactLayout();
  const wasOpen = !menu.classList.contains("hidden");
  const sheetTitle = asSheet
    ? nextMenuTitle || (wasOpen && menu.dataset.sheetTitle) || ""
    : "";
  nextMenuTitle = "";
  menu.classList.remove("import-summary"); // any real menu replaces a lingering summary
  if (closeServerPanelHook) closeServerPanelHook(); // one floating panel at a time
  menu.innerHTML = "";
  closeSubmenu();
  menu.classList.toggle("as-sheet", asSheet);
  // One element serves every menu: what the last one set goes first.
  menu.classList.toggle("two-columns", !!options.twoColumns);
  menu.classList.remove("has-more", "more-at-end");
  menu.style.maxHeight = "";
  menu.scrollTop = 0;
  if (options.moreCue) menu.dataset.moreCue = "1";
  else delete menu.dataset.moreCue;
  if (asSheet) {
    menu.dataset.sheetTitle = sheetTitle;
    if (sheetTitle) {
      const head = document.createElement("div");
      head.className = "context-menu-title";
      head.textContent = sheetTitle;
      menu.appendChild(head);
    }
  } else delete menu.dataset.sheetTitle;

  items.forEach((item) => {
    if (item.divider) {
      const div = document.createElement("div");
      div.className = "context-menu-divider";
      menu.appendChild(div);
      return;
    }
    // No action, no submenu = a statement, not a control. Rendered as a div
    // so keyboard and screen-reader users are never offered a button that
    // does nothing (clicks still bubble to the document-level dismiss).
    const isStatic = !item.action && !item.submenuItems;
    const btn = document.createElement(isStatic ? "div" : "button");
    btn.className =
      "context-menu-item" +
      (isStatic ? " is-static" : "") +
      (item.danger ? " danger" : "") +
      (item.active ? " active" : "") +
      (item.submenuItems ? " has-submenu" : "");
    if (item.title) btn.title = item.title;

    // Leading icon = an action's affordance; trailing icon = an outcome read
    // at the end of the line. Status rows use iconTrailing.
    let labelHtml;
    if (asSheet || (item.showNote && item.title)) {
      // A sheet has no hover, so a row's tooltip is written under its label.
      // A desktop row writes it too when the note is the row's value (the
      // font menu's current fonts), which a tooltip would hide.
      // Classes, not style= (the CSP refuses inline style attributes).
      const note = item.title
        ? `<small class="menu-note">${escapeHtml(item.title)}</small>`
        : "";
      const label = `<span class="menu-label">${escapeHtml(item.label)}${note}</span>`;
      labelHtml = item.iconTrailing
        ? label + (item.icon || "")
        : (item.icon || "") + label;
    } else {
      // No style= on the label: the CSP refuses inline style attributes, so
      // one written here only logged a violation per row and never applied.
      labelHtml = item.iconTrailing
        ? `<span>${escapeHtml(item.label)}</span>` + (item.icon || "")
        : (item.icon || "") + `<span>${escapeHtml(item.label)}</span>`;
    }
    if (item.submenuItems) {
      labelHtml += ICONS.chevron;
      if (asSheet) btn.setAttribute("aria-expanded", "false");
    }
    btn.innerHTML = labelHtml;

    if (asSheet) {
      // No hover on a touch screen: a second list opens on tap (below).
    } else if (item.submenuItems) {
      let hoverTimer = null;
      btn.addEventListener("mouseenter", () => {
        hoverTimer = setTimeout(() => {
          openSubmenuForItem(btn, item.submenuItems);
        }, 150);
      });
      btn.addEventListener("mouseleave", () => {
        if (hoverTimer) clearTimeout(hoverTimer);
      });
    } else {
      btn.addEventListener("mouseenter", () => {
        closeSubmenu();
      });
    }

    if (!isStatic) {
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        if (item.submenuItems) {
          if (asSheet) toggleSheetGroup(btn, item.submenuItems);
          else openSubmenuForItem(btn, item.submenuItems);
          return;
        }
        if (!item.keepOpen) closeContextMenu();
        if (item.action) item.action();
      });
    }
    menu.appendChild(btn);
  });

  // In two columns, an entry left alone in its row (the last of an odd group)
  // takes the whole row, so its words never wrap beside an empty column.
  if (options.twoColumns) {
    let run = [];
    const endRun = () => {
      if (run.length % 2) run[run.length - 1].classList.add("fills-row");
      run = [];
    };
    for (const el of menu.children) {
      if (el.classList.contains("context-menu-item")) run.push(el);
      else endRun();
    }
    endRun();
  }

  menu.classList.remove("hidden");
  if (asSheet) {
    // Placed by .as-sheet in styles.css: along the bottom edge, under the thumb.
    menu.style.left = "";
    menu.style.top = "";
    fitMoreCue(menu);
    return;
  }
  const menuWidth = menu.offsetWidth;
  const menuHeight = menu.offsetHeight;

  // On a touch screen it keeps to what the on-screen keyboard leaves visible
  // (THE VISIBLE AREA): on an iPad the page keeps its full height under the
  // keyboard, so the window's own height would put the menu's end under it.
  const vv = isTouchPointer() && window.visualViewport;
  const areaTop = vv ? vv.offsetTop : 0;
  const areaBottom = vv ? vv.offsetTop + vv.height : window.innerHeight;

  let posX = x;
  let posY = y;

  if (posX + menuWidth > window.innerWidth - 8) {
    posX = Math.max(8, window.innerWidth - menuWidth - 8);
  }
  if (posY + menuHeight > areaBottom - 8) {
    posY = Math.max(areaTop + 8, posY - menuHeight);
  }

  menu.style.left = posX + "px";
  menu.style.top = posY + "px";
  // It grows from the corner nearest the click (ENTRANCES AND EXITS,
  // styles.css): the top, or the bottom when it had to open upward.
  menu.style.transformOrigin =
    (posY < y ? "bottom" : "top") + " " + (posX < x ? "right" : "left");
  fitMoreCue(menu);
}

// A menu that still runs past its room shows there is more, and takes a finger
// there. Along its bottom edge a button the menu's width and a tap target tall
// (styles.css, .menu-more-cue) fades the next entries out under a chevron
// pointing down; a tap scrolls down a page. Once the list is scrolled down, the
// same button along its top edge, chevron up, scrolls back a page. Each shows
// only while there is more its way. The buttons lie over what is under them,
// so a tap on one never reaches the entry behind it, and the menu is cut so
// the bottom one starts right under the last whole entry: no entry in view is
// partly covered. Only for a menu that asks (moreCue) and on a touch screen: a
// desktop shows its scrollbar. Measured from the layout, never from the screen,
// so the sheet's rise (ENTRANCES AND EXITS) cannot skew it, and again when the
// keyboard comes or goes (initVisibleArea).
function fitMoreCue(menu) {
  menu.querySelectorAll(":scope > .menu-more-cue").forEach((b) => b.remove());
  menu.classList.remove("has-more");
  menu.onscroll = null;
  menu.style.maxHeight = "";
  if (!menu.dataset.moreCue || !isTouchPointer()) return;
  if (menu.scrollHeight <= menu.clientHeight + 1) return;
  menu.scrollTop = 0;
  const cs = getComputedStyle(menu);
  const padTop = parseFloat(cs.paddingTop);
  const padBottom = parseFloat(cs.paddingBottom);
  const borders =
    parseFloat(cs.borderTopWidth) + parseFloat(cs.borderBottomWidth);
  const gap = parseFloat(cs.rowGap) || 0;
  const rows = [...menu.querySelectorAll(":scope > .context-menu-item")];
  // A button is as tall as an entry: the tap target (styles.css).
  const tap = parseFloat(getComputedStyle(rows[0]).minHeight) || 44;
  // Measured from the menu's top padding edge. In the room the menu has, the
  // bottom button would start at bandTop; the cut ends the menu one gap and a
  // button below the last entry that ends above it, so the menu only shrinks.
  const bandTop = menu.clientHeight - padBottom - tap;
  let last = 0;
  rows.forEach((row) => {
    const bottom = row.offsetTop + row.offsetHeight;
    if (bottom <= bandTop) last = Math.max(last, bottom);
  });
  if (last)
    menu.style.maxHeight = last + gap + tap + padBottom + borders + "px";

  // A page: what lies between the two buttons, so the entry the bottom button
  // covered comes into view just under the top one. At least an entry, so a
  // tap always moves on a menu with room for little more than its buttons.
  const page = () =>
    Math.max(tap, menu.clientHeight - padTop - padBottom - 2 * tap);
  const behavior = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ? "auto"
    : "smooth";
  const make = (dir, label) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "menu-more-cue " + dir;
    // Out of the tab order: the keyboard walks the entries, and the menu
    // scrolls to each by itself. A screen reader can still press it.
    b.tabIndex = -1;
    b.setAttribute("aria-label", label);
    // Each spans the menu's padding on its edge (the room a sheet keeps for
    // the home indicator), so its chevron sits clear of it, and the padding
    // at the sides, so it reaches both side edges.
    b.style.setProperty("--menu-pad-top", padTop + "px");
    b.style.setProperty("--menu-pad-bottom", padBottom + "px");
    b.style.setProperty("--menu-pad-x", cs.paddingLeft);
    b.innerHTML = ICONS.chevronOpen;
    b.addEventListener("click", (e) => {
      e.stopPropagation(); // not the document's click, which closes the menu
      menu.scrollBy({ top: dir === "down" ? page() : -page(), behavior });
    });
    return b;
  };
  const up = make("up", "Show the entries above");
  const down = make("down", "Show more entries");
  menu.prepend(up);
  menu.appendChild(down);
  menu.classList.add("has-more");
  // A button with nothing more its way is disabled: unseen, untouchable, and
  // skipped by a screen reader.
  const update = () => {
    up.disabled = menu.scrollTop <= 1;
    down.disabled =
      menu.scrollTop + menu.clientHeight >= menu.scrollHeight - 1;
  };
  menu.onscroll = update;
  update();
}

function openSubmenuForItem(parentBtn, subItems) {
  closeSubmenu();
  const rect = parentBtn.getBoundingClientRect();
  const subMenu = document.createElement("div");
  subMenu.className = "context-menu sub-context-menu";
  subMenu.id = "tree-context-submenu";

  subItems.forEach((item) => {
    const btn = document.createElement("button");
    btn.className = "context-menu-item" + (item.active ? " active" : "");
    btn.innerHTML = (item.icon || "") + `<span>${escapeHtml(item.label)}</span>`;
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      closeContextMenu();
      if (item.action) item.action();
    });
    subMenu.appendChild(btn);
  });

  document.body.appendChild(subMenu);
  activeSubmenuEl = subMenu;

  const subWidth = subMenu.offsetWidth || 140;
  const subHeight = subMenu.offsetHeight || 180;
  const left = Math.min(rect.right + 4, window.innerWidth - subWidth - 8);
  const top = Math.min(rect.top, window.innerHeight - subHeight - 8);
  subMenu.style.left = left + "px";
  subMenu.style.top = top + "px";
}

// A bottom sheet has no room beside it: an entry's second list (the Catppuccin
// flavours, the folders to move to) opens right under the entry instead, its
// caret swapped from lin-arrow-right-1 to lin-arrow-down, the way a folder opens
// in the tree. Tapping the entry again closes it.
function toggleSheetGroup(parentBtn, subItems) {
  const caret = parentBtn.querySelector(".tree-caret");
  const open = parentBtn.nextElementSibling;
  if (open && open.classList.contains("context-menu-group")) {
    open.remove();
    parentBtn.setAttribute("aria-expanded", "false");
    if (caret) caret.outerHTML = ICONS.chevron;
    return;
  }
  const group = document.createElement("div");
  group.className = "context-menu-group";
  group.setAttribute("role", "group");
  subItems.forEach((item) => {
    const btn = document.createElement("button");
    btn.className = "context-menu-item" + (item.active ? " active" : "");
    btn.innerHTML =
      (item.icon || "") +
      `<span class="menu-label">${escapeHtml(item.label)}</span>`;
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      closeContextMenu();
      if (item.action) item.action();
    });
    group.appendChild(btn);
  });
  parentBtn.after(group);
  parentBtn.setAttribute("aria-expanded", "true");
  if (caret) caret.outerHTML = ICONS.chevronOpen;
}

function closeSubmenu() {
  if (activeSubmenuEl) {
    activeSubmenuEl.remove();
    activeSubmenuEl = null;
  }
}

function closeContextMenu() {
  closeSubmenu();
  const menu = document.getElementById("tree-context-menu");
  if (menu) {
    menu.classList.add("hidden");
    menu.classList.remove("import-summary");
  }
}

document.addEventListener("click", closeContextMenu);

// A floating menu (a tablet's) closes when the screen turns: its button moves
// with the new layout, so the menu would point at nothing or run off the
// screen's edge. A tap on the button opens it again beside it. A sheet stays
// open: it sits along the bottom edge either way, and fitMoreCue measures it
// again. The screen's own turn, not the page's shape, which an on-screen
// keyboard changes as well.
function closeFloatingMenuOnTurn() {
  const menu = document.getElementById("tree-context-menu");
  if (menu && !menu.classList.contains("hidden") && !menu.classList.contains("as-sheet"))
    closeContextMenu();
}
if (screen.orientation && screen.orientation.addEventListener)
  screen.orientation.addEventListener("change", closeFloatingMenuOnTurn);
else window.addEventListener("orientationchange", closeFloatingMenuOnTurn);

// A touch screen's way into a row's right-click menu: a "..." button at the end
// of the row that raises the very contextmenu event the row already answers, so
// every view keeps one menu definition. Only built on a touch screen: a desktop
// row stays exactly as it was (initPhoneLayout re-renders if the pointer changes).
function addRowMoreButton(row, label) {
  if (!isTouchPointer()) return;
  const btn = document.createElement("button");
  btn.type = "button";
  btn.className = "row-more";
  // Out of the tab order: the tree's roving focus and its arrow keys already
  // serve the keyboard, and a second stop per row would break that rhythm.
  btn.tabIndex = -1;
  btn.title = label;
  btn.setAttribute("aria-label", label);
  btn.innerHTML = ICONS.more;
  btn.addEventListener("click", (e) => {
    // Not the row's own click (open the note, fold the folder), and not the
    // document's (which would close the menu this opens).
    e.stopPropagation();
    const r = btn.getBoundingClientRect();
    row.dispatchEvent(
      new MouseEvent("contextmenu", {
        bubbles: true,
        cancelable: true,
        clientX: r.left,
        clientY: r.bottom,
      }),
    );
  });
  row.appendChild(btn);
}

// Context menu actions
// A note is only reachable through a LIVE folder, so every creation path must
// resolve to one. Without this a note could be filed into a trashed folder (or
// none at all) and existed in the vault while being invisible in every view.
function liveFolderId() {
  const live = state.folders.filter((f) => !f.trashed);
  const active = live.find((f) => f.id === state.activeFolderId);
  return (active || live[0] || null)?.id || null;
}

// No live folder anywhere: recreate General, the same convention the trash
// restore path uses when a note's folder is gone for good.
function ensureLiveFolderId() {
  const existing = liveFolderId();
  if (existing) return existing;
  const folder = {
    id: newId("f"),
    name: "General",
    parentId: null,
    trashed: false,
  };
  state.folders.push(folder);
  state.activeFolderId = folder.id;
  state.openFolderIds.add(folder.id);
  return folder.id;
}

// Repair for vaults that already contain stranded notes (a note filed into a
// folder that was trashed or permanently deleted): give them a live home so
// they stop being invisible. Trashed notes are left alone — their folderId is
// the restore memory.
function adoptOrphanNotes() {
  const liveIds = new Set(
    state.folders.filter((f) => !f.trashed).map((f) => f.id),
  );
  const orphans = state.notes.filter(
    (n) => !n.trashed && !liveIds.has(n.folderId),
  );
  if (!orphans.length) return false;
  const home = ensureLiveFolderId();
  orphans.forEach((n) => {
    n.folderId = home;
  });
  return true;
}

async function createNoteInFolder(folderId) {
  const liveIds = new Set(
    state.folders.filter((f) => !f.trashed).map((f) => f.id),
  );
  if (!liveIds.has(folderId)) folderId = ensureLiveFolderId();
  const newNote = {
    id: newId("n"),
    folderId,
    title: "New Note",
    content: "# New Note\n\nStart writing here...",
    isEncrypted: !!state.encryptionKey,
    tags: [],
    pinned: false,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
  state.notes.unshift(newNote);
  state.activeNoteId = newNote.id;
  state.activeFolderId = folderId;
  state.openFolderIds.add(folderId);
  saveTreeState();
  state.decryptedTitleCache.set(newNote.id, "New Note");
  renderAll();
  requestSave();
}

async function renameFolder(folder) {
  const name = await showPromptModal(
    "Rename Folder",
    "Enter new folder name:",
    folder.name,
    { placeholder: "Folder name" },
  );
  if (!name || name === folder.name) return;
  folder.name = name;
  renderAll();
  requestSave();
}

// ─── TRASH ─────────────────────────────────────────
// Soft delete (decided 2026-08-02): Delete moves things here with NO confirm —
// the trash IS the undo. The only hard deletes are the per-item "Delete
// permanently" and "Empty Trash", both behind the confirm modal, and emptying is
// manual only. A note's folderId doubles as its restore memory; restoring a note
// whose folder is also in the trash brings the folder back but leaves the
// folder's OTHER trashed notes where they are — they still point at it, so
// restoring them later drops them straight back in. Trash state rides in the
// vault encrypted (like pinned), so it follows the user across devices and the
// server never learns what is kept versus discarded.

function firstLiveFolder() {
  return state.folders.find((f) => !f.trashed) || null;
}

function retargetActiveAfterTrash() {
  const live = state.notes.filter((n) => !n.trashed);
  if (!live.find((n) => n.id === state.activeNoteId)) {
    state.activeNoteId = live.length ? live[0].id : null;
    const flf = firstLiveFolder();
    state.activeFolderId = live.length ? live[0].folderId : flf ? flf.id : null;
  }
}

async function trashFolder(folder) {
  await flushPendingSave();
  folder.trashed = true;
  state.notes.forEach((n) => {
    if (n.folderId === folder.id && !n.trashed) {
      n.trashed = true;
      n.updatedAt = new Date().toISOString();
    }
  });
  retargetActiveAfterTrash();
  renderAll();
  requestSave();
}

async function restoreFolder(folder) {
  folder.trashed = false; // back to the root tree; its notes stay in the trash until restored themselves
  renderAll();
  requestSave();
}

async function permaDeleteFolder(folder) {
  const ok = await showConfirmModal(
    "Delete Permanently",
    `Permanently delete folder "${folder.name}"? This cannot be undone.`,
  );
  if (!ok) return;
  state.folders = state.folders.filter((f) => f.id !== folder.id);
  renderAll();
  requestSave();
}

async function renameNote(note) {
  const currentTitle =
    state.decryptedTitleCache.get(note.id) || "Untitled Note";
  const newTitle = await showPromptModal(
    "Rename Note",
    "Enter new title:",
    currentTitle,
    { placeholder: "Note title", icon: "note" },
  );
  if (!newTitle || newTitle === currentTitle) return;

  const content = note.content || ""; // already plaintext in state
  const lines = content.split("\n");
  if (lines.length > 0 && lines[0].startsWith("#")) {
    lines[0] = "# " + newTitle;
  } else {
    lines.unshift("# " + newTitle);
  }
  const updatedContent = lines.join("\n");

  note.title = newTitle;
  note.content = updatedContent;
  state.decryptedTitleCache.set(note.id, newTitle);
  renderAll();
  requestSave();
}

// The name of anything that leaves LucID as a file: plain letters, digits, spaces
// and . _ - only, so it reads the same on every system and in every ZIP program.
// Accents come off through Unicode's own decomposition (å is a + a ring), so there
// is no table per language to keep. Quotes and brackets go, other symbols become a
// dash, and what has no plain form (ø, ß, Cyrillic, emoji) is left out.
function plainFileName(name, fallback) {
  const plain = String(name || "")
    .normalize("NFKD")
    .replace(/[\u0300-\u036f"'`*()[\]{}]/g, "")
    .replace(/[!-,/:-@\\^|~\u2010-\u2015\u2044]/g, "-")
    .replace(/[^A-Za-z0-9 ._-]/g, "")
    .replace(/-{2,}/g, "-")
    .replace(/ {2,}/g, " ")
    .replace(/^[ .-]+|[ .-]+$/g, "");
  return plain || fallback;
}

// The Markdown download, the PDF, the Word file and the folder ZIP share it.
function noteFileName(note) {
  return plainFileName(note && note.title, "note");
}

// One name per note for files that end up in the same folder. Compared without
// case, because Windows and macOS see "Plan.md" and "plan.md" as one file.
function uniqueNoteFileNames(notes) {
  const taken = new Set();
  const names = new Map();
  for (const note of notes) {
    const base = noteFileName(note);
    let name = base;
    for (let i = 2; taken.has(name.toLowerCase()); i++) name = `${base}-${i}`;
    taken.add(name.toLowerCase());
    names.set(note.id, `${name}.md`);
  }
  return names;
}

// Print, and the PDF: the rendered note through the browser's own print dialog,
// which also saves a PDF (on a desktop and on Android "Save as PDF" as the
// printer, on an iPhone the print options' share button). The @media print block
// does the layout. While the dialog is open the page's title is the note's file
// name, because the dialog suggests the title as the PDF's name.
function printNote(note) {
  if (!note) return;
  if (state.activeNoteId !== note.id) {
    state.activeNoteId = note.id;
    renderAll();
  }
  const prev = document.title;
  document.title = noteFileName(note);
  window.addEventListener("afterprint", () => { document.title = prev; }, { once: true });
  window.print();
}

// Download's choices, in the top bar's menu and as the note menu's submenu.
function downloadMenuItems(note) {
  return [
    {
      label: "Markdown (.md)",
      icon: ICONS.documentText1,
      action: () => downloadNote(note),
    },
    {
      label: "PDF (.pdf)",
      icon: ICONS.documentSketch,
      action: () => printNote(note),
    },
    {
      label: "Word (.docx)",
      icon: ICONS.documentFavorite,
      action: () => downloadNoteDocx(note),
    },
  ];
}

function downloadNote(note) {
  if (!note) return;
  const content = noteLinksAsWords(note.content || "");
  const filename = `${noteFileName(note)}.md`;
  const blob = new Blob([content], { type: "text/markdown;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

// ─── WORD EXPORT (.docx) ─────
// A real Word file, made in the browser like the Markdown and the PDF, so the
// note never leaves it unencrypted. The `docx` library (vendor/docx, from the
// npm package via scripts/vendor.js) writes the file; this converter walks the
// tokens marked already makes for the preview and maps each onto Word's own
// pieces: headings as Heading 1–6, lists as Word lists with their levels,
// checklists as ☑ / ☐, tables with a header row, quotes with a bar, code in
// Consolas with its indentation, links as links. Images become their alt text.
// The 1.1 MB library is fetched on the first Word download, never with the page.
let docxLibPromise = null;
function loadDocxLib() {
  if (window.docx) return Promise.resolve(window.docx);
  if (!docxLibPromise) {
    docxLibPromise = new Promise((resolve, reject) => {
      const s = document.createElement("script");
      s.src = "vendor/docx/docx.iife.js";
      s.onload = () => (window.docx ? resolve(window.docx) : reject(new Error("docx did not load")));
      s.onerror = () => reject(new Error("could not fetch vendor/docx/docx.iife.js"));
      document.head.appendChild(s);
    }).catch((e) => {
      docxLibPromise = null; // a failed fetch can be tried again
      throw e;
    });
  }
  return docxLibPromise;
}

async function markdownToDocxBlob(md, title, docx) {
  const {
    Document, Packer, Paragraph, TextRun, HeadingLevel, ExternalHyperlink,
    Table, TableRow, TableCell, WidthType, BorderStyle, ShadingType,
    AlignmentType, LevelFormat,
  } = docx;
  const MONO = "Consolas";
  const HEADINGS = [null, HeadingLevel.HEADING_1, HeadingLevel.HEADING_2, HeadingLevel.HEADING_3,
    HeadingLevel.HEADING_4, HeadingLevel.HEADING_5, HeadingLevel.HEADING_6];
  const ALIGN = { left: AlignmentType.LEFT, center: AlignmentType.CENTER, right: AlignmentType.RIGHT };
  let listInstance = 0;

  const decode = (s) => String(s ?? "")
    .replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&");
  const stripTags = (html) => decode(String(html).replace(/<[^>]*>/g, ""));
  const run = (text, fmt) => new TextRun({ text, bold: fmt.bold, italics: fmt.italics,
    strike: fmt.strike, ...(fmt.link ? { style: "Hyperlink" } : {}) });

  // Inline tokens to runs; `fmt` carries bold / italics / strike / link down the tree.
  function inline(tokens, fmt = {}) {
    const out = [];
    for (const t of tokens || []) {
      switch (t.type) {
        case "strong": out.push(...inline(t.tokens, { ...fmt, bold: true })); break;
        case "em": out.push(...inline(t.tokens, { ...fmt, italics: true })); break;
        case "del": out.push(...inline(t.tokens, { ...fmt, strike: true })); break;
        case "codespan":
          out.push(new TextRun({ text: decode(t.text), font: MONO, bold: fmt.bold, italics: fmt.italics,
            shading: { type: ShadingType.CLEAR, color: "auto", fill: "EEEEEE" } }));
          break;
        case "br": out.push(new TextRun({ text: "", break: 1 })); break;
        case "link": {
          const kids = inline(t.tokens, { ...fmt, link: true });
          out.push(new ExternalHyperlink({ link: t.href,
            children: kids.length ? kids : [new TextRun({ text: t.href, style: "Hyperlink" })] }));
          break;
        }
        case "image": out.push(new TextRun({ text: `[${t.text || "image"}]`, italics: true })); break;
        case "html": { const s = stripTags(t.text); if (s) out.push(run(s, fmt)); break; }
        case "text": case "escape":
          if (t.tokens && t.tokens.length) out.push(...inline(t.tokens, fmt));
          else out.push(run(decode(t.text), fmt));
          break;
        default:
          if (t.tokens) out.push(...inline(t.tokens, fmt));
          else if (t.text) out.push(run(decode(t.text), fmt));
      }
    }
    return out;
  }

  const quote = (ctx) => (!ctx.quote && !ctx.indent ? {} : {
    indent: { left: ctx.indent || 0 },
    ...(ctx.quote ? { border: { left: { style: BorderStyle.SINGLE, size: 18, color: "BBBBBB", space: 8 } } } : {}),
  });

  // Block tokens to paragraphs and tables; `indent` is in twips (1/1440 inch).
  function blocks(tokens, ctx = {}) {
    const out = [];
    for (const t of tokens || []) {
      switch (t.type) {
        case "space": case "def": break;
        case "heading":
          out.push(new Paragraph({ heading: HEADINGS[t.depth], children: inline(t.tokens) }));
          break;
        case "paragraph": case "text":
          out.push(new Paragraph({ children: inline(t.tokens || [{ type: "text", text: t.text }]), ...quote(ctx) }));
          break;
        case "code": {
          const lines = String(t.text).split("\n");
          lines.forEach((line, i) => out.push(new Paragraph({
            children: [new TextRun({ text: line || " ", font: MONO, size: 19 })],
            shading: { type: ShadingType.CLEAR, color: "auto", fill: "F3F3F3" },
            spacing: { before: i === 0 ? 120 : 0, after: i === lines.length - 1 ? 120 : 0, line: 260 },
            indent: { left: (ctx.indent || 0) + 120, right: 120 },
          })));
          break;
        }
        case "blockquote":
          out.push(...blocks(t.tokens, { ...ctx, quote: true, indent: (ctx.indent || 0) + 480 }));
          break;
        case "list": out.push(...list(t, 0, ctx)); break;
        case "table": out.push(table(t), new Paragraph({ children: [] })); break;
        case "hr":
          out.push(new Paragraph({ children: [],
            border: { bottom: { style: BorderStyle.SINGLE, size: 6, color: "999999", space: 1 } } }));
          break;
        case "html": {
          const s = stripTags(t.text).trim();
          if (s) out.push(new Paragraph({ children: [new TextRun(s)], ...quote(ctx) }));
          break;
        }
        default:
          if (t.tokens) out.push(...blocks(t.tokens, ctx));
      }
    }
    return out;
  }

  // Word's own list levels, so they stay lists when edited in Word. Each ordered
  // list is its own instance and restarts at 1.
  function list(t, level, ctx) {
    const out = [];
    const instance = t.ordered ? ++listInstance : 0;
    for (const item of t.items) {
      let first = true;
      for (const child of item.tokens) {
        if (child.type === "list") { out.push(...list(child, level + 1, ctx)); continue; }
        if (child.type === "space") continue;
        if (first && (child.type === "text" || child.type === "paragraph")) {
          const runs = inline(child.tokens || [{ type: "text", text: child.text }]);
          if (item.task) runs.unshift(new TextRun({ text: item.checked ? "☑ " : "☐ " }));
          out.push(new Paragraph({
            children: runs,
            spacing: { after: 40 },
            ...(t.ordered
              ? { numbering: { reference: "lucid-ordered", level: Math.min(level, 8), instance } }
              : { numbering: { reference: "lucid-bullet", level: Math.min(level, 8) } }),
          }));
          first = false;
        } else {
          out.push(...blocks([child], { ...ctx, indent: 720 * (level + 1) }));
        }
      }
    }
    return out;
  }

  function table(t) {
    const cols = t.header.length;
    const cell = (c, i, head) => new TableCell({
      children: [new Paragraph({ alignment: ALIGN[t.align[i]] || AlignmentType.LEFT, spacing: { after: 0 },
        children: inline(c.tokens, head ? { bold: true } : {}) })],
      ...(head ? { shading: { type: ShadingType.CLEAR, color: "auto", fill: "E8E8E8" } } : {}),
      margins: { top: 60, bottom: 60, left: 100, right: 100 },
    });
    return new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      columnWidths: Array(cols).fill(Math.floor(9000 / cols)),
      rows: [
        new TableRow({ tableHeader: true, children: t.header.map((c, i) => cell(c, i, true)) }),
        ...t.rows.map((r) => new TableRow({ children: r.map((c, i) => cell(c, i, false)) })),
      ],
    });
  }

  const levels = (ordered) => Array.from({ length: 9 }, (_, l) => ({
    level: l,
    format: ordered ? [LevelFormat.DECIMAL, LevelFormat.LOWER_LETTER, LevelFormat.LOWER_ROMAN][l % 3] : LevelFormat.BULLET,
    text: ordered ? `%${l + 1}.` : ["•", "◦", "▪"][l % 3],
    alignment: AlignmentType.LEFT,
    style: { paragraph: { indent: { left: 720 * (l + 1), hanging: 360 } } },
  }));

  const doc = new Document({
    title, creator: "LucID",
    styles: {
      default: {
        document: { run: { font: "Calibri", size: 22 }, paragraph: { spacing: { after: 140, line: 276 } } },
        heading1: { paragraph: { spacing: { before: 360, after: 120 } } },
        heading2: { paragraph: { spacing: { before: 300, after: 100 } } },
        heading3: { paragraph: { spacing: { before: 240, after: 80 } } },
      },
    },
    numbering: { config: [
      { reference: "lucid-bullet", levels: levels(false) },
      { reference: "lucid-ordered", levels: levels(true) },
    ] },
    sections: [{ children: blocks(marked.lexer(md)) }],
  });
  return Packer.toBlob(doc);
}

async function downloadNoteDocx(note) {
  if (!note) return;
  let blob;
  try {
    const docx = await loadDocxLib();
    blob = await markdownToDocxBlob(
      noteLinksAsWords(note.content || ""),
      note.title || "Untitled",
      docx,
    );
  } catch (e) {
    showNoticeModal("Word file not made", `The Word file could not be made: ${e.message || e}.`);
    return;
  }
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${noteFileName(note)}.docx`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

function crc32(str) {
  const bytes = new TextEncoder().encode(str);
  let crc = -1;
  for (let i = 0; i < bytes.length; i++) {
    crc ^= bytes[i];
    for (let j = 0; j < 8; j++) {
      crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0);
    }
  }
  return (crc ^ -1) >>> 0;
}

function createZipBlob(files) {
  const encoder = new TextEncoder();
  const parts = [];
  const centralDir = [];
  let offset = 0;

  files.forEach((file) => {
    const nameBytes = encoder.encode(file.name);
    const dataBytes = encoder.encode(file.content);
    const crc = crc32(file.content);
    const size = dataBytes.length;

    const header = new Uint8Array(30 + nameBytes.length);
    const view = new DataView(header.buffer);
    view.setUint32(0, 0x04034b50, true);
    view.setUint16(4, 20, true);
    view.setUint16(6, 0, true);
    view.setUint16(8, 0, true);
    view.setUint16(10, 0, true);
    view.setUint16(12, 0, true);
    view.setUint32(14, crc, true);
    view.setUint32(18, size, true);
    view.setUint32(22, size, true);
    view.setUint16(26, nameBytes.length, true);
    view.setUint16(28, 0, true);
    header.set(nameBytes, 30);

    parts.push(header, dataBytes);

    const cd = new Uint8Array(46 + nameBytes.length);
    const cdView = new DataView(cd.buffer);
    cdView.setUint32(0, 0x02014b50, true);
    cdView.setUint16(4, 20, true);
    cdView.setUint16(6, 20, true);
    cdView.setUint16(8, 0, true);
    cdView.setUint16(10, 0, true);
    cdView.setUint16(12, 0, true);
    cdView.setUint16(14, 0, true);
    cdView.setUint32(16, crc, true);
    cdView.setUint32(20, size, true);
    cdView.setUint32(24, size, true);
    cdView.setUint16(28, nameBytes.length, true);
    cdView.setUint16(30, 0, true);
    cdView.setUint16(32, 0, true);
    cdView.setUint16(34, 0, true);
    cdView.setUint16(36, 0, true);
    cdView.setUint32(38, 0, true);
    cdView.setUint32(42, offset, true);
    cd.set(nameBytes, 46);

    centralDir.push(cd);
    offset += header.length + dataBytes.length;
  });

  const cdStart = offset;
  let cdSize = 0;
  centralDir.forEach((cd) => {
    parts.push(cd);
    cdSize += cd.length;
  });

  const eocd = new Uint8Array(22);
  const eocdView = new DataView(eocd.buffer);
  eocdView.setUint32(0, 0x06054b50, true);
  eocdView.setUint16(4, 0, true);
  eocdView.setUint16(6, 0, true);
  eocdView.setUint16(8, files.length, true);
  eocdView.setUint16(10, files.length, true);
  eocdView.setUint32(12, cdSize, true);
  eocdView.setUint32(16, cdStart, true);
  eocdView.setUint16(20, 0, true);

  parts.push(eocd);
  return new Blob(parts, { type: "application/zip" });
}

function downloadFolder(folder) {
  if (!folder) return;
  const folderNotes = state.notes.filter(
    (n) => n.folderId === folder.id && !n.trashed,
  );
  if (folderNotes.length === 0) return;

  // A link to a note that is in the ZIP becomes a link to its file, so it works in
  // any other Markdown app; a link to a note outside it keeps its words only.
  const names = uniqueNoteFileNames(folderNotes);
  const hrefFor = (id, key) =>
    names.has(id) && names.get(id).replace(/ /g, "%20") + sectionAnchor(id, key);
  const files = folderNotes.map((note) => ({
    name: names.get(note.id),
    content: noteLinksAsWords(note.content || "", hrefFor),
  }));

  const zipBlob = createZipBlob(files);
  const filename = `${plainFileName(folder.name, "folder")}.zip`;

  const url = URL.createObjectURL(zipBlob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

// Touch screens only: a note into a live folder, the same steps as dropping it on
// that folder's header (the drop handler in renderTree), for a finger that cannot
// drag.
async function moveNoteToFolder(note, folderId) {
  await flushPendingSave(); // never lose the in-flight edit
  note.folderId = folderId;
  note.trashed = false;
  note.updatedAt = new Date().toISOString();
  state.openFolderIds.add(folderId); // reveal where it landed
  saveTreeState();
  renderAll();
  requestSave();
}

// The right-click menu for a note, identical in every view. Items reflect state
// rather than listing both halves of a toggle: a pinned note offers Unpin, an
// unpinned note offers Pin. A touch screen cannot drag a note onto a folder, so
// there the menu also offers the move itself.
function noteContextItems(note) {
  const moveTargets = isTouchPointer()
    ? state.folders.filter((f) => !f.trashed && f.id !== note.folderId)
    : [];
  return [
    {
      label: note.pinned ? "Unpin" : "Pin",
      icon: note.pinned ? ICONS.pinRemove : ICONS.pinAdd,
      action: () => togglePin(note),
    },
    {
      label: "Tags…",
      icon: ICONS.tag,
      keepOpen: true,
      action: () => openTagMenu(note, lastMenuX, lastMenuY),
    },
    ...(moveTargets.length
      ? [
          {
            label: "Move to",
            icon: ICONS.folderOpen,
            submenuItems: moveTargets.map((f) => ({
              label: f.name,
              icon: ICONS.folderClosed,
              action: () => moveNoteToFolder(note, f.id),
            })),
          },
        ]
      : []),
    { divider: true },
    {
      label: "Download",
      icon: ICONS.documentDownload,
      submenuItems: downloadMenuItems(note),
    },
    {
      label: "Print",
      icon: ICONS.printer,
      action: () => printNote(note),
    },
    { divider: true },
    {
      label: "Rename",
      icon: ICONS.edit,
      action: () => renameNote(note),
    },
    { divider: true },
    {
      label: "Delete",
      icon: ICONS.noteRemove,
      danger: true,
      action: () => trashNote(note),
    },
  ];
}

// ─── TAGS ──────────────────────────────────────────
// One normalizer, one mutation path, one picker. A tag is an attribute a note
// carries, so the UI shows the vault's vocabulary and lets you toggle
// membership; typing is reserved for genuinely NEW tags, which is the only way
// a typo can no longer silently mint a near-duplicate.

const TAG_MAX_LENGTH = 32;

function normalizeTag(raw) {
  return String(raw || "")
    .replace(/^#/, "")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase()
    .slice(0, TAG_MAX_LENGTH);
}

// The vault's tag vocabulary: the declared library UNION every tag in use.
// A tag survives losing its last carrier — that is what makes it re-appliable
// instead of forcing the user to retype a tag they already created.
function tagVocabulary() {
  const all = new Set(state.tagLibrary || []);
  state.notes.forEach((n) => {
    if (n.trashed) return;
    (n.tags || []).forEach((t) => all.add(t));
  });
  return [...all].sort((a, b) => a.localeCompare(b));
}

// The single tag mutation for a note: on -> off, off -> on.
async function toggleTagOnNote(note, tag) {
  const clean = normalizeTag(tag);
  if (!clean) return;
  note.tags = note.tags || [];
  // Applying a tag also declares it: the library is how it stays re-appliable
  // after it loses its last carrier.
  if (!(state.tagLibrary || []).includes(clean)) state.tagLibrary.push(clean);
  note.tags = note.tags.includes(clean)
    ? note.tags.filter((t) => t !== clean)
    : [...note.tags, clean];
  note.updatedAt = new Date().toISOString();
  renderTags();
  renderExplorer();
  requestSave();
}

// The picker: vocabulary with ticks on the note's own tags, click to toggle,
// menu stays open for multi-tagging, plus one entry to create a new tag.
function openTagMenu(note, x, y) {
  const items = tagVocabulary().map((tag) => ({
    label: "#" + tag,
    // Two visible states, because this is a membership list and not a
    // one-of-many choice: on = applied to this note, off = in your library and
    // available to apply. Clicking flips it.
    icon: (note.tags || []).includes(tag) ? ICONS.toggleOn : ICONS.toggleOff,
    keepOpen: true,
    action: async () => {
      await toggleTagOnNote(note, tag);
      openTagMenu(note, x, y); // refresh the ticks in place
    },
  }));
  if (items.length) items.push({ divider: true });
  items.push({
    label: "New tag…",
    icon: ICONS.tag,
    action: async () => {
      const input = await showPromptModal(
        "New Tag",
        "Name the new tag (without #):",
        "",
        { placeholder: "Tag name", icon: "tag" },
      );
      if (input === null) return;
      const clean = normalizeTag(input);
      if (!clean) return;
      // Declare it even if the note already carries it: creating a tag adds it
      // to the vault's library, which is what keeps it re-appliable later.
      if (!(state.tagLibrary || []).includes(clean))
        state.tagLibrary.push(clean);
      if ((note.tags || []).includes(clean)) {
        requestSave();
        return;
      }
      await toggleTagOnNote(note, clean);
    },
  });
  showTreeContextMenu(x, y, items);
}

async function togglePin(note) {
  note.pinned = !note.pinned;
  note.updatedAt = new Date().toISOString();
  renderAll();
  requestSave();
}

async function trashNote(note) {
  await flushPendingSave();
  note.trashed = true;
  note.updatedAt = new Date().toISOString();
  retargetActiveAfterTrash();
  renderAll();
  requestSave();
}

async function restoreNote(note) {
  const home = state.folders.find((f) => f.id === note.folderId);
  if (home && home.trashed) {
    home.trashed = false; // the folder returns; its other trashed notes stay put
  } else if (!home) {
    let target = firstLiveFolder(); // original folder was permanently deleted
    if (!target) {
      target = {
        id: newId("f"),
        name: "General",
        parentId: null,
        trashed: false,
      };
      state.folders.push(target);
    }
    note.folderId = target.id;
  }
  note.trashed = false;
  note.updatedAt = new Date().toISOString();
  // Restoring the previewed note opens it LIVE, in the user's own view mode.
  if (state.trashPreviewId === note.id) state.trashPreviewId = null;
  state.activeNoteId = note.id;
  state.activeFolderId = note.folderId;
  state.openFolderIds.add(note.folderId);
  saveTreeState();
  renderAll();
  requestSave();
}

async function permaDeleteNote(note) {
  const ok = await showConfirmModal(
    "Delete Permanently",
    `Permanently delete this note? ${linkedFromWarning([note])}This cannot be undone.`,
  );
  if (!ok) return;
  state.notes = state.notes.filter((n) => n.id !== note.id);
  state.decryptedTitleCache.delete(note.id); // J-08: don't retain a decrypted title after delete
  renderAll();
  requestSave();
}

// Returns true when the trash was actually emptied, so the caller can retire
// the panel: once it is empty there is nothing left to act on in it.
async function emptyTrash() {
  const nf = state.folders.filter((f) => f.trashed).length;
  const nn = state.notes.filter((n) => n.trashed).length;
  if (!nf && !nn) return false;
  const ok = await showConfirmModal(
    "Empty Trash",
    `Permanently delete ${nn} note(s) and ${nf} folder(s)? ${linkedFromWarning(state.notes.filter((n) => n.trashed))}This cannot be undone.`,
  );
  if (!ok) return false;
  state.notes
    .filter((n) => n.trashed)
    .forEach((n) => state.decryptedTitleCache.delete(n.id));
  state.notes = state.notes.filter((n) => !n.trashed);
  state.folders = state.folders.filter((f) => !f.trashed);
  renderAll();
  requestSave();
  return true;
}

// The panel above the trash row: trashed folders first, then notes. Rows join the
// shared tree keyboard wiring; notes are draggable — dropping one on a live
// folder header restores it into that folder.
function renderTrashPanel() {
  const list = document.getElementById("trash-list");
  if (!list) return;
  const tf = state.folders.filter((f) => f.trashed);
  const tn = state.notes.filter((n) => n.trashed);
  // The touch-only Empty Trash button exists only while there is something to empty.
  const emptyBtn = document.getElementById("btn-trash-empty");
  if (emptyBtn) emptyBtn.hidden = !tf.length && !tn.length;
  list.innerHTML = "";
  const panel = document.getElementById("trash-panel");
  if (!tf.length && !tn.length) {
    list.innerHTML = '<div class="empty-state">Trash is empty</div>';
    sizeToContent(panel, "--panel-h");
    return;
  }
  tf.forEach((folder) => {
    const el = document.createElement("div");
    el.className = "tree-note";
    el.setAttribute("role", "treeitem");
    el.tabIndex = -1;
    el.dataset.treeId = "trash-folder:" + folder.id;
    el.innerHTML = `${ICONS.folderCross} <span>${escapeHtml(folder.name)}</span>`;
    addRowMoreButton(el, "Restore or Delete");
    el.addEventListener("contextmenu", (e) => {
      e.preventDefault();
      showTreeContextMenu(e.clientX, e.clientY, [
        {
          label: "Restore Folder",
          icon: ICONS.folderOpen,
          action: () => restoreFolder(folder),
        },
        { divider: true },
        {
          label: "Delete Permanently",
          icon: ICONS.trash,
          danger: true,
          action: () => permaDeleteFolder(folder),
        },
      ]);
    });
    list.appendChild(el);
  });
  tn.forEach((note) => {
    const el = document.createElement("div");
    el.className = "tree-note";
    el.setAttribute("role", "treeitem");
    el.tabIndex = -1;
    el.dataset.treeId = "trash-note:" + note.id;
    if (note.id === state.trashPreviewId) el.classList.add("active");
    let title = state.decryptedTitleCache.get(note.id);
    if (!title || title.startsWith("ENC:")) {
      title =
        note.title && !note.title.startsWith("ENC:")
          ? note.title
          : "Untitled Note";
    }
    el.innerHTML = `${ICONS.noteRemove} <span>${escapeHtml(title)}</span>`;
    addRowMoreButton(el, "Restore or Delete");
    el.draggable = true;
    el.addEventListener("dragstart", (e) => {
      state.dragNoteId = note.id;
      e.dataTransfer.effectAllowed = "move";
      e.dataTransfer.setData("text/plain", note.id);
      el.classList.add("dragging");
    });
    el.addEventListener("dragend", clearDragState);
    // Selecting a trashed note previews it read-only in the center pane, so it
    // can be identified before restoring. No edit path opens.
    el.addEventListener("click", (e) => {
      e.stopPropagation();
      state.trashPreviewId = note.id;
      renderAll();
    });
    el.addEventListener("contextmenu", (e) => {
      e.preventDefault();
      showTreeContextMenu(e.clientX, e.clientY, [
        {
          label: "Restore Note",
          icon: ICONS.note,
          action: () => restoreNote(note),
        },
        { divider: true },
        {
          label: "Delete Permanently",
          icon: ICONS.trash,
          danger: true,
          action: () => permaDeleteNote(note),
        },
      ]);
    });
    list.appendChild(el);
  });
  updateTreeRoving(list);
  sizeToContent(panel, "--panel-h");
}

async function renameTagGlobal(oldTag) {
  const input = await showPromptModal(
    "Rename Tag",
    `Rename tag #${oldTag} to:`,
    oldTag,
    { placeholder: "Tag name", icon: "tag" },
  );
  if (input === null) return;
  // J-11: normalize BEFORE validating — an input of "#" must not collapse into
  // an empty tag written onto every carrier. One normalizer for every path.
  const clean = normalizeTag(input);
  if (!clean || clean === oldTag) return;
  state.notes.forEach((n) => {
    if (!n.tags || !n.tags.includes(oldTag)) return; // library renamed below
    // Set-dedupe: renaming #a to #b on a note that already has #b must not
    // leave ['b','b'] behind.
    n.tags = [...new Set(n.tags.map((t) => (t === oldTag ? clean : t)))];
    n.updatedAt = new Date().toISOString();
  });
  // The library follows the rename, or the old name would linger as a ghost.
  state.tagLibrary = [
    ...new Set((state.tagLibrary || []).map((t) => (t === oldTag ? clean : t))),
  ];
  renderAll();
  requestSave(); // immediate render; the write coalesces behind (one idiom)
}

async function removeTagGlobal(tag) {
  const ok = await showConfirmModal(
    "Delete Tag",
    `Delete tag #${tag} from the vault? It is removed from every note and from your tag list.`,
  );
  if (!ok) return;
  state.notes.forEach((n) => {
    if (n.tags) n.tags = n.tags.filter((t) => t !== tag);
  });
  // This is the one action that destroys a tag: it leaves the library too.
  state.tagLibrary = (state.tagLibrary || []).filter((t) => t !== tag);
  renderAll();
  requestSave();
}

// A note put on screen settles in from the top (ENTRANCES AND EXITS, styles.css).
// Only when it is a different note: a save, a sync or a re-render of the same
// note never moves it. The class goes once the motion ends, so switching between
// editor and preview does not play it again.
let shownNoteKey = null;
function replayNoteEntrance() {
  ["markdown-textarea", "markdown-preview"].forEach((id) => {
    const el = document.getElementById(id);
    if (!el) return;
    if (!el.dataset.entranceWired) {
      el.dataset.entranceWired = "y";
      el.addEventListener("animationend", (e) => {
        if (e.target === el) el.classList.remove("note-enter");
      });
    }
    el.classList.remove("note-enter");
    void el.offsetWidth; // restyle without it, so the motion starts over
    el.classList.add("note-enter");
  });
}

// The vault opening: the explorer's rows come in top to bottom, in the order
// they are read, and the open note settles in. Only the first rows in view are
// numbered; the rest arrive with the last of them. The class goes when they are
// all in, so a later re-render of the tree draws its rows still.
const ENTRANCE_ROWS = 12;
function playVaultEntrance() {
  const app = document.getElementById("app");
  if (!app) return;
  const rows = [
    ...app.querySelectorAll("#sidebar-left :is(.tree-folder-header, .tree-note)"),
  ].filter((el) => el.offsetParent !== null);
  rows
    .slice(0, ENTRANCE_ROWS)
    .forEach((el, i) => el.style.setProperty("--entrance-order", i));
  app.classList.add("is-entering");
  replayNoteEntrance();
  const arriving = app
    .getAnimations({ subtree: true })
    .filter((a) => a.animationName === "enter-from-above");
  Promise.all(arriving.map((a) => a.finished.catch(() => {}))).then(() =>
    app.classList.remove("is-entering"),
  );
}

// Not async: the vault is decrypted into memory on unlock, so this reads plaintext
// straight out of state. It awaited a per-note decrypt before that boundary moved,
// and the leftover keyword advertised an ordering guarantee its one caller does not
// take and does not need.
function renderActiveNote() {
  const textarea = document.getElementById("markdown-textarea");
  const preview = document.getElementById("markdown-preview");
  const splitContainer = document.getElementById("editor-split");

  const shownKey = state.trashPreviewId || state.activeNoteId || "";
  if (shownKey !== shownNoteKey) {
    if (shownNoteKey !== null) replayNoteEntrance();
    shownNoteKey = shownKey;
  }

  // Leaving a note's other version (see below): the editor is editable again
  // unless the note being rendered decides otherwise.
  if (textarea.classList && textarea.classList.contains("showing-other")) {
    textarea.classList.remove("showing-other");
    textarea.readOnly = false;
  }

  // Trash preview: a selected trashed note renders READ-ONLY in the preview pane
  // so it can be identified before restoring - the editor never loads it, so no
  // edit path exists. The user's own view mode (including split orientation) is
  // NEVER overwritten by this: it stays in state.viewMode and localStorage, and
  // leaving the preview simply re-applies it.
  const tp = state.trashPreviewId
    ? state.notes.find((n) => n.id === state.trashPreviewId && n.trashed)
    : null;
  if (state.trashPreviewId && !tp) state.trashPreviewId = null; // restored or purged meanwhile
  if (tp) {
    splitContainer.className = "editor-split mode-preview trash-preview";
    document
      .querySelectorAll(".view-tab")
      .forEach((t) => t.classList.remove("active"));
    const tabPreview = document.getElementById("tab-mode-preview");
    if (tabPreview) tabPreview.classList.add("active");
    placeThumb(document.querySelector(".view-tabs"), ".view-tab", true);
    renderPreview(tp.content || "");
    return;
  }
  if (splitContainer.classList.contains("trash-preview")) {
    // Leaving the trash preview: re-apply the persisted mode - it never changed.
    setViewMode(state.viewMode);
  }

  // A trashed note is never the editable active note, whatever route set the id:
  // the trash preview above is the only way a deleted note reaches the screen.
  const active = state.notes.find((n) => n.id === state.activeNoteId);
  const note = active && !active.trashed ? active : null;

  if (!note) {
    textarea.value = "";
    preview.innerHTML =
      '<div class="empty-state empty-state-pane">Select or create a note to start writing</div>';
    return;
  }
  rememberOpenNote(note.id);

  const content = note.content || ""; // plaintext in state after unlock

  // A note stored without encryption was not written by LucID
  // (decryptVaultIntoState): its text is not shown, and it is read-only.
  if (note.tampered) {
    textarea.value = "";
    textarea.readOnly = true;
    preview.innerHTML =
      '<div class="empty-state locked-note">This note was stored without encryption, so LucID did not write it: something else put it in your vault. Its text is not shown, and it is read-only. Delete it, or restore an earlier state of the vault.</div>';
    return;
  }

  // S-05 guard: if anything here is still ciphertext, decryption failed for this
  // note. Show it as a locked, READ-ONLY state — never place it in the editor,
  // where autosave would encrypt the placeholder over the real content.
  if (typeof content === "string" && content.startsWith("ENC:")) {
    textarea.value = "";
    textarea.readOnly = true;
    preview.innerHTML =
      '<div class="empty-state locked-note">This note could not be decrypted with the current passphrase. It is shown read-only so its stored content is not overwritten.</div>';
    return;
  }
  // A note changed on the same lines in two places can show its other version
  // instead of this tab's text. Read-only, so nothing typed can land in it.
  if (
    state.conflictView &&
    (state.conflictView !== note.id || !note.conflict)
  ) {
    state.conflictView = null;
  }
  const showingOther = state.conflictView === note.id;
  const shown = showingOther ? note.conflict.content || "" : content;
  textarea.readOnly = showingOther;
  if (showingOther && textarea.classList) textarea.classList.add("showing-other");

  textarea.value = shown;
  renderPreview(shown);
  loadHeadings(note, shown);
}

function renderPreview(md) {
  const preview = document.getElementById("markdown-preview");
  closeNoteCard(); // the link it stands at is about to be drawn anew
  openHeadings = [];
  if (!md || !md.trim()) {
    preview.innerHTML =
      '<div class="empty-state empty-state-preview">Preview will appear here…</div>';
    return;
  }
  // S-04: never inject raw marked output. Note content is untrusted input — it can
  // arrive from a restored vault, a synced file, or an unauthenticated API write.
  // Sanitize BEFORE it touches innerHTML; highlight AFTER, on the cleaned DOM.
  preview.innerHTML = sanitizeHtml(marked.parse(md));
  preview.querySelectorAll("pre code").forEach((block) => {
    hljs.highlightElement(block);
  });
  addCodeCopyButtons(preview);
  openHeadings = headingsIn(preview); // before its links are drawn with today's names
  drawNoteLinks(preview);
}

// A copy control per fenced block. Built with createElement and our own icon
// constants AFTER sanitising, so nothing here can carry note content into markup.
function addCodeCopyButtons(scope) {
  scope.querySelectorAll("pre").forEach((pre) => {
    if (pre.querySelector(".code-copy")) return;
    const code = pre.querySelector("code");
    if (!code) return;
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "code-copy";
    btn.title = "Copy Code";
    btn.setAttribute("aria-label", "Copy Code");
    btn.innerHTML = ICONS.copy;
    btn.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(code.textContent);
        btn.innerHTML = ICONS.tickSquare;
        btn.classList.add("done");
        btn.title = "Copied";
        setTimeout(() => {
          btn.innerHTML = ICONS.copy;
          btn.classList.remove("done");
          btn.title = "Copy Code";
        }, 1400);
      } catch (err) {
        console.warn("Clipboard write refused:", err);
        showSave("Clipboard unavailable in this browser", "error");
      }
    });
    pre.appendChild(btn);
  });
}

function renderTOC() {
  const container = document.getElementById("toc-container");
  const headings = document.querySelectorAll(
    "#markdown-preview h1, #markdown-preview h2, #markdown-preview h3",
  );
  if (!headings.length) {
    container.innerHTML = '<div class="empty-state">No headings</div>';
    return;
  }
  container.innerHTML = "";
  headings.forEach((h) => {
    const item = document.createElement("div");
    const level = h.tagName.toLowerCase();
    item.className = "toc-item toc-" + level;
    item.textContent = h.textContent;
    item.addEventListener("click", () =>
      h.scrollIntoView({ behavior: "smooth", block: "center" }),
    );
    container.appendChild(item);
  });
}

// The inspector follows whatever the center pane shows: the trash preview when
// one is open (read-only, identification only), otherwise the active note.
function displayedNote() {
  if (state.trashPreviewId) {
    const tp = state.notes.find(
      (n) => n.id === state.trashPreviewId && n.trashed,
    );
    if (tp) return tp;
  }
  return state.notes.find((n) => n.id === state.activeNoteId);
}

function renderTags() {
  const container = document.getElementById("tags-container");
  const note = displayedNote();
  if (!note || !note.tags || !note.tags.length) {
    container.innerHTML = '<div class="empty-state">No tags</div>';
    return;
  }
  container.innerHTML = "";
  const readOnly = !!note.trashed; // trashed notes are not editable, tags included
  note.tags.forEach((tag, idx) => {
    const chip = document.createElement("span");
    chip.className = "tag-chip";
    chip.innerHTML =
      `#${escapeHtml(tag)}` +
      (readOnly
        ? ""
        : ` <button type="button" class="tag-del-btn" title="Remove Tag">×</button>`);

    const del = chip.querySelector(".tag-del-btn");
    if (del) {
      del.setAttribute("aria-label", `Remove Tag #${tag}`);
      del.addEventListener("click", (e) => {
        e.stopPropagation();
        toggleTagOnNote(note, tag); // one mutation path for every tag change
        if (e.detail) return;
        // By keyboard: the cross went with its tag, so the next one takes the focus.
        const left = container.querySelectorAll(".tag-del-btn");
        (left[Math.min(idx, left.length - 1)] || document.getElementById("btn-add-tag")).focus();
      });
    }

    container.appendChild(chip);
  });
}

function renderMetrics() {
  const shown = displayedNote();
  const text =
    (shown && shown.trashed
      ? shown.content
      : document.getElementById("markdown-textarea").value) || "";
  const words = text.trim() ? text.trim().split(/\s+/).length : 0;
  document.getElementById("val-words").textContent = words.toLocaleString();
  document.getElementById("val-chars").textContent =
    text.length.toLocaleString();
  document.getElementById("val-lines").textContent = text
    ? text.split("\n").length.toLocaleString()
    : "0";
}

// An indicator must be able to say something other than "fine". The one condition
// this badge can truthfully detect is Web Crypto being unavailable (plain HTTP to
// an IP) — the same condition the unlock path reports as SECURE_CONTEXT_REQUIRED.
// ── VAULT POSTURE ─────────────────────────────────
// The deleted E2EE badge reported whether crypto.subtle exists. That can only be
// true where the badge lived: reaching the app requires deriveKey(), which throws
// SECURE_CONTEXT_REQUIRED without it, so the badge's false state was unreachable
// and its role="status" announced a value with one possible value. The honest
// report of that failure already lives on the lock screen, where it blocks entry.
//
// What DOES vary while you are inside is how long the key will sit in memory, and
// nothing reported it. The lock button carries that in its own glyph now.
const AUTOLOCK_HARD_CEILING_MIN = 60;
const VAULT_SHIELD_WARN_MS = 60000; // one 15s sweep, with room to spare
let idleLastActivity = Date.now();

function autolockSoftMin() {
  const raw = parseFloat(localStorage.getItem("lucid-autolock-min"));
  return Number.isFinite(raw) ? raw : 5; // default 5 min
}
function getAutolockMs() {
  const soft = autolockSoftMin();
  const eff =
    soft > 0
      ? Math.min(soft, AUTOLOCK_HARD_CEILING_MIN)
      : AUTOLOCK_HARD_CEILING_MIN;
  return eff * 60 * 1000;
}

function updateVaultShield() {
  const btn = document.getElementById("btn-lock-vault");
  if (!btn) return;
  const glyph = btn.querySelector(".lock-glyph");
  const soft = autolockSoftMin();
  const left = getAutolockMs() - (Date.now() - idleLastActivity);

  let mark, icon;
  let msg = `Lock Vault (auto-locks after ${getAutolockMs() / 60000} idle minutes)`;
  if (state.encryptionKey && left <= VAULT_SHIELD_WARN_MS) {
    mark = "warn";
    icon = ICONS.shieldCross;
    msg = "Locking in under a minute. Move or type to stay, or click to lock now.";
  } else if (soft > 0) {
    mark = "armed";
    icon = ICONS.shieldSecurity;
  } else {
    mark = "open";
    icon = ICONS.shield;
  }

  btn.classList.toggle("is-warning", mark === "warn");
  btn.title = msg;
  btn.setAttribute("aria-label", msg);
  // Repaint only on a real change: this runs every 15 seconds.
  if (glyph && glyph.dataset.mark !== mark) {
    glyph.dataset.mark = mark;
    glyph.innerHTML = icon;
  }
}

function escapeHtml(str) {
  const div = document.createElement("div");
  div.textContent = str;
  return div.innerHTML;
}

// ─── HTML SANITIZER (S-04) ─────────────────────────
// Rendered markdown is untrusted. DOMPurify strips <script>, event handlers
// (on*), and javascript:/data: URLs. Fails CLOSED: if the vendored library is
// missing, we escape rather than render, so a load failure can never downgrade
// us to injecting raw HTML.
const SANITIZE_CONFIG = {
  USE_PROFILES: { html: true },
  FORBID_TAGS: [
    "script",
    "style",
    "iframe",
    "object",
    "embed",
    "form",
    "input",
    "button",
    "base",
    "meta",
  ],
  FORBID_ATTR: ["style", "formaction", "srcdoc", "ping"],
  ALLOW_DATA_ATTR: false,
};

function sanitizeHtml(dirty) {
  if (typeof DOMPurify === "undefined" || !DOMPurify.sanitize) {
    console.error("DOMPurify missing — refusing to render unsanitized HTML.");
    return escapeHtml(String(dirty));
  }
  return DOMPurify.sanitize(dirty, SANITIZE_CONFIG);
}

// Any link surviving sanitization opens safely (no window.opener access).
if (typeof DOMPurify !== "undefined" && DOMPurify.addHook) {
  DOMPurify.addHook("afterSanitizeAttributes", (node) => {
    if (node.tagName === "A" && node.hasAttribute("href")) {
      node.setAttribute("target", "_blank");
      node.setAttribute("rel", "noopener noreferrer");
    }
  });
}

// ─── HORIZONTAL SIDEBAR RESIZERS ───────────────────
function initSidebarResizers() {
  const leftResizer = document.getElementById("resizer-left");
  const rightResizer = document.getElementById("resizer-right");
  const leftPane = document.getElementById("sidebar-left");
  const rightPane = document.getElementById("sidebar-right");

  const root = document.documentElement;
  // The cursor's place, kept within the pane's own min-width and max-width (rem, as
  // styles.css has them).
  const within = (px, min, max) =>
    Math.max(min * remPx(), Math.min(max * remPx(), px));
  const savedLeft = localStorage.getItem("lucid-left-width");
  const savedRight = localStorage.getItem("lucid-right-width");
  if (savedLeft) root.style.setProperty("--left-w", toRem(savedLeft));
  if (savedRight) root.style.setProperty("--right-w", toRem(savedRight));

  if (leftResizer && leftPane) {
    let dragging = false;
    leftResizer.addEventListener("mousedown", (e) => {
      e.preventDefault();
      dragging = true;
      leftResizer.classList.add("resizing");
      document.body.style.cursor = "col-resize";
      document.body.style.userSelect = "none";
    });
    window.addEventListener("mousemove", (e) => {
      if (!dragging) return;
      const newWidth = within(e.clientX, 15, 30); // .left-pane
      root.style.setProperty("--left-w", toRem(newWidth));
      localStorage.setItem("lucid-left-width", newWidth);
    });
    window.addEventListener("mouseup", () => {
      if (dragging) {
        dragging = false;
        leftResizer.classList.remove("resizing");
        document.body.style.cursor = "";
        document.body.style.userSelect = "";
      }
    });
  }

  if (rightResizer && rightPane) {
    let dragging = false;
    rightResizer.addEventListener("mousedown", (e) => {
      e.preventDefault();
      dragging = true;
      rightResizer.classList.add("resizing");
      document.body.style.cursor = "col-resize";
      document.body.style.userSelect = "none";
    });
    window.addEventListener("mousemove", (e) => {
      if (!dragging) return;
      const newWidth = within(window.innerWidth - e.clientX, 12, 25); // .right-pane
      root.style.setProperty("--right-w", toRem(newWidth));
      localStorage.setItem("lucid-right-width", newWidth);
    });
    window.addEventListener("mouseup", () => {
      if (dragging) {
        dragging = false;
        rightResizer.classList.remove("resizing");
        document.body.style.cursor = "";
        document.body.style.userSelect = "";
      }
    });
  }
}

// ─── SPLIT HANDLE DRAG (DYNAMIC RESIZING FOR BOTH VERTICAL AND HORIZONTAL SPLITS) ──────
function initSplitHandle() {
  const handle = document.getElementById("split-handle");
  const split = document.getElementById("editor-split");
  const editorPane = split.querySelector(".editor-pane");
  const previewPane = split.querySelector(".preview-pane");
  let dragging = false;

  if (!handle) return;
  handle.addEventListener("mousedown", (e) => {
    e.preventDefault();
    dragging = true;
    const isHorizontal = state.viewMode === "split-horizontal";
    document.body.style.cursor = isHorizontal ? "col-resize" : "row-resize";
    document.body.style.userSelect = "none";
  });

  window.addEventListener("mousemove", (e) => {
    if (!dragging) return;
    const rect = split.getBoundingClientRect();
    if (state.viewMode === "split-horizontal") {
      const x = e.clientX - rect.left;
      const pct = Math.max(15, Math.min(85, (x / rect.width) * 100));
      split.style.setProperty("--split-pct", pct + "%");
    } else if (state.viewMode === "split-vertical") {
      const y = e.clientY - rect.top;
      const pct = Math.max(15, Math.min(85, (y / rect.height) * 100));
      split.style.setProperty("--split-pct", pct + "%");
    }
  });

  window.addEventListener("mouseup", () => {
    if (dragging) {
      dragging = false;
      document.body.style.cursor = "";
      document.body.style.userSelect = "";
    }
  });
}

// ─── VIEW MODE TABS WITH OPTION A ICONSAX SVGS ──────
// Module scope, not inside the init closure: renderActiveNote re-applies the
// persisted mode when leaving the trash preview. Choosing a view tab is itself
// an explicit exit from the trash preview - the pane then belongs to the LIVE
// active note again, in the mode the user just chose.
// The state changes at once; the screen follows, through a morph when the view
// was chosen by hand (animate), at once when it is restored at start.
function setViewMode(mode, { animate = false } = {}) {
  const tabEditor = document.getElementById("tab-mode-editor");
  const tabSplit = document.getElementById("tab-mode-split");
  const tabPreview = document.getElementById("tab-mode-preview");
  const splitContainer = document.getElementById("editor-split");
  const wasTrashPreview = state.trashPreviewId !== null;
  const from = state.viewMode;
  state.trashPreviewId = null;
  state.viewMode = mode;
  localStorage.setItem("lucid-view-mode", mode);

  const apply = () => {
    [tabEditor, tabSplit, tabPreview].forEach(
      (t) => t && t.classList.remove("active"),
    );
    splitContainer.className = "editor-split mode-" + mode;

    const iconSpan = tabSplit
      ? tabSplit.querySelector(".split-tab-icon")
      : null;
    // What a click does next: in the split, it turns it.
    if (tabSplit)
      tabSplit.title =
        {
          "split-horizontal": "Split View (click for top and bottom)",
          "split-vertical": "Split View (click for side by side)",
        }[mode] || "Split View";

    if (mode === "editor") {
      tabEditor && tabEditor.classList.add("active");
      if (iconSpan) iconSpan.innerHTML = ICONS.gridMixed;
    } else if (mode.startsWith("split")) {
      tabSplit && tabSplit.classList.add("active");
      if (iconSpan) {
        // One glyph, turned: lin-grid-9's centre line is vertical for two columns and
        // horizontal (rotated) for two rows, so the icon IS the layout it produces.
        iconSpan.innerHTML =
          mode === "split-horizontal"
            ? ICONS.gridSplit
            : ICONS.gridSplit.replace(
                'class="icon-svg"',
                'class="icon-svg turn-90"',
              );
      }
    } else if (mode === "preview") {
      tabPreview && tabPreview.classList.add("active");
      if (iconSpan) iconSpan.innerHTML = ICONS.gridMixed;
    }

    if (wasTrashPreview) {
      renderActiveNote();
      renderTOC();
      renderTags();
      renderMetrics();
    }
    placeThumb(document.querySelector(".view-tabs"), ".view-tab", animate);
  };

  if (animate && from && from !== mode) morphView(from, mode, apply);
  else apply();
}

function initViewModeTabs() {
  const tabEditor = document.getElementById("tab-mode-editor");
  const tabSplit = document.getElementById("tab-mode-split");
  const tabPreview = document.getElementById("tab-mode-preview");

  const byHand = { animate: true };
  if (tabEditor)
    tabEditor.addEventListener("click", () => setViewMode("editor", byHand));

  if (tabSplit) {
    tabSplit.addEventListener("click", () => {
      if (state.viewMode === "split-horizontal") {
        setViewMode("split-vertical", byHand);
      } else {
        setViewMode("split-horizontal", byHand);
      }
    });
  }

  if (tabPreview)
    tabPreview.addEventListener("click", () => setViewMode("preview", byHand));
  watchThumb(document.querySelector(".view-tabs"), ".view-tab");
  watchThumb(
    document.querySelector(".explorer-toolbar-pill"),
    ".explorer-pill-btn",
  );

  // First-run default: split with preview ON, stacked top/bottom (works on any screen width).
  const savedMode =
    localStorage.getItem("lucid-view-mode") || DEFAULT_VIEW_MODE;
  setViewMode(savedMode === "split" ? DEFAULT_VIEW_MODE : savedMode);
}

// The installed app's window (its title bar on a desktop, the status bar on a
// phone) takes its colour from a theme-color tag; without one it keeps the
// manifest's, Dusk Ember's, whatever the theme. Only the installed app gets the
// tag: in a browser tab it would tint the browser's own bar on a phone. The
// colour is the theme's surface, that of the top bar and the sidebar header right
// under the title bar. It is read from the token, not from a painted element,
// whose background is still mid-transition just after a theme switch; a 1x1
// canvas turns the token's oklch() into the plain rgb() every browser accepts.
function syncWindowColor() {
  const installed =
    window.matchMedia("(display-mode: standalone)").matches ||
    window.navigator.standalone === true;
  if (!installed) return;
  const token = getComputedStyle(document.body)
    .getPropertyValue("--bg-surface")
    .trim();
  if (!token) return;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 1;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  ctx.fillStyle = token;
  ctx.fillRect(0, 0, 1, 1);
  const [r, g, b] = ctx.getImageData(0, 0, 1, 1).data;
  let meta = document.querySelector('meta[name="theme-color"]');
  if (!meta) {
    meta = document.createElement("meta");
    meta.name = "theme-color";
    document.head.appendChild(meta);
  }
  meta.content = `rgb(${r}, ${g}, ${b})`;
}

// ─── SEAMLESS GLOWING SUN / MOON THEME TOGGLE ──────
function applyTheme(themeId) {
  document.body.setAttribute("data-theme", themeId);
  document.documentElement.setAttribute("data-theme", themeId);
  localStorage.setItem("lucid-theme", themeId);
  syncWindowColor();

  // Swap the highlight.js code theme to match the app theme
  const hljsTheme = document.getElementById("hljs-theme");
  if (hljsTheme) {
    const t = THEMES.find((x) => x.id === themeId);
    hljsTheme.href = `vendor/hljs-styles/${(t && t.hljs) || "github-dark"}.min.css`;
  }
}

// A theme picked from the menu: the new colours cross-fade over the old (morph
// "look"). Only colours change, so the two pictures line up. A font or a text
// size changes at once: every line moves, and a cross-fade would show each line
// twice. The theme restored at start is applied at once (applyTheme).
function pickTheme(themeId) {
  morph("look", {}, () => applyTheme(themeId));
}

// Three themes, one mechanism — mirrors the font-set picker exactly: a table,
// a footer button, a menu, localStorage, unknown values fall back to default.
// Listed light to dark, which is how the eye reads a brightness scale.
const THEMES = [
  {
    id: "catppuccin-latte",
    label: "Catppuccin Latte",
    icon: "pet",
    hljs: "github",
  },
  { id: "warm-linen", label: "Warm Linen", icon: "sun", hljs: "github" },
  {
    id: "amber-hour",
    label: "Amber Hour",
    icon: "sunFog",
    hljs: "github-dark",
  },
  {
    id: "catppuccin-frappe",
    label: "Catppuccin Frappé",
    icon: "pet",
    hljs: "github-dark",
  },
  {
    id: "catppuccin-macchiato",
    label: "Catppuccin Macchiato",
    icon: "pet",
    hljs: "github-dark",
  },
  { id: "dusk-ember", label: "Dusk Ember", icon: "moon", hljs: "github-dark" },
  {
    id: "catppuccin-mocha",
    label: "Catppuccin Mocha",
    icon: "pet",
    hljs: "github-dark",
  },
  {
    id: "dracula-official",
    label: "Dracula",
    icon: "ghost",
    hljs: "github-dark",
  },
];
const DEFAULT_THEME = "dusk-ember";

function initThemePicker() {
  const btn = document.getElementById("btn-theme");
  if (!btn) return;
  const saved = localStorage.getItem("lucid-theme");
  applyTheme(THEMES.some((t) => t.id === saved) ? saved : DEFAULT_THEME);
  btn.addEventListener("click", (e) => {
    e.stopPropagation();
    const current = localStorage.getItem("lucid-theme") || DEFAULT_THEME;
    const rect = btn.getBoundingClientRect();

    const catppuccinFlavors = [
      { id: "catppuccin-latte", label: "Latte (Light)" },
      { id: "catppuccin-frappe", label: "Frappé (Dark)" },
      { id: "catppuccin-macchiato", label: "Macchiato (Dark)" },
      { id: "catppuccin-mocha", label: "Mocha (Dark)" },
    ];
    const isCatppuccinActive = catppuccinFlavors.some((f) => f.id === current);

    const items = [
      {
        label: "Warm Linen",
        active: current === "warm-linen",
        icon: ICONS.sun,
        action: () => pickTheme("warm-linen"),
      },
      {
        label: "Amber Hour",
        active: current === "amber-hour",
        icon: ICONS.sunFog,
        action: () => pickTheme("amber-hour"),
      },
      {
        label: "Dusk Ember",
        active: current === "dusk-ember",
        icon: ICONS.moon,
        action: () => pickTheme("dusk-ember"),
      },
      {
        label: "Dracula",
        active: current === "dracula-official",
        icon: ICONS.ghost,
        action: () => pickTheme("dracula-official"),
      },
      { divider: true },
      {
        label: "Catppuccin",
        active: isCatppuccinActive,
        icon: ICONS.pet,
        submenuItems: catppuccinFlavors.map((f) => ({
          label: f.label,
          active: f.id === current,
          action: () => pickTheme(f.id),
        })),
      },
    ];
    showTreeContextMenu(rect.left, rect.top, items);
  });
}

// ─── FONT PICKER: THREE ROLES ──────────────────────
// Each role is its own choice, a UI preference exactly like the theme: stored
// in localStorage, applied as an attribute that swaps the role's font token
// (FONT ROLES in styles.css). The interface sets the sidebar, menus and labels;
// reading, the note text and headings in the preview; code, the editor and code
// blocks. The first of each list is the default: Geist, IBM Plex Serif and
// Geist Mono share one x-height, so out of the box the three sit on one line.
// Browsers download only the chosen fonts' files.
const FONT_ROLES = [
  {
    role: "ui",
    label: "Interface",
    attr: "data-font-ui",
    key: "lucid-font-ui",
    icon: ICONS.monitor,
    fonts: [
      { id: "geist", label: "Geist" },
      { id: "plex", label: "IBM Plex Sans" },
      { id: "source", label: "Source Sans 3" },
      { id: "inter", label: "Inter" },
      { id: "atkinson", label: "Atkinson Hyperlegible Next" },
      { id: "nunito", label: "Nunito" },
      { id: "slab", label: "Roboto Slab" },
      { id: "inconsolata", label: "Inconsolata" },
      { id: "cascadia", label: "Cascadia Code" },
    ],
  },
  {
    role: "reading",
    label: "Reading",
    attr: "data-font-reading",
    key: "lucid-font-reading",
    icon: ICONS.book1,
    fonts: [
      { id: "plex-serif", label: "IBM Plex Serif" },
      { id: "source-serif", label: "Source Serif 4" },
      { id: "literata", label: "Literata" },
      { id: "lora", label: "Lora" },
      { id: "atkinson", label: "Atkinson Hyperlegible Next" },
      { id: "interface", label: "Same as interface" },
    ],
  },
  {
    role: "code",
    label: "Code",
    attr: "data-font-code",
    key: "lucid-font-code",
    icon: ICONS.command,
    fonts: [
      { id: "geist-mono", label: "Geist Mono" },
      { id: "plex-mono", label: "IBM Plex Mono" },
      { id: "source-code", label: "Source Code Pro" },
      { id: "jetbrains", label: "JetBrains Mono" },
      { id: "atkinson-mono", label: "Atkinson Hyperlegible Mono" },
      { id: "cascadia", label: "Cascadia Code" },
      { id: "inconsolata", label: "Inconsolata" },
    ],
  },
];

// Before 3.3.0 one choice set two fonts (lucid-fontset). Its interface and
// code fonts carry over once, so nobody's fonts change on update beyond the
// new reading font.
const LEGACY_FONT_SETS = {
  geist: ["geist", "geist-mono"],
  plex: ["plex", "plex-mono"],
  source: ["source", "source-code"],
  inter: ["inter", "jetbrains"],
  terminal: ["inconsolata", "inconsolata"],
  cascadia: ["cascadia", "cascadia"],
  nunito: ["nunito", "jetbrains"],
  slab: ["slab", "source-code"],
};

function migrateLegacyFontSet() {
  const legacy = LEGACY_FONT_SETS[localStorage.getItem("lucid-fontset")];
  if (legacy) {
    if (!localStorage.getItem("lucid-font-ui"))
      localStorage.setItem("lucid-font-ui", legacy[0]);
    if (!localStorage.getItem("lucid-font-code"))
      localStorage.setItem("lucid-font-code", legacy[1]);
  }
  localStorage.removeItem("lucid-fontset");
}

function currentFont(role) {
  const stored = localStorage.getItem(role.key);
  return role.fonts.some((f) => f.id === stored) ? stored : role.fonts[0].id;
}

function applyFont(role, id) {
  if (!role.fonts.some((f) => f.id === id)) id = role.fonts[0].id;
  document.documentElement.setAttribute(role.attr, id);
  document.body.setAttribute(role.attr, id);
  localStorage.setItem(role.key, id);
}

function initFontPicker() {
  migrateLegacyFontSet();
  FONT_ROLES.forEach((role) => applyFont(role, currentFont(role)));
  const btn = document.getElementById("btn-fontset");
  if (!btn) return;
  btn.addEventListener("click", (e) => {
    e.stopPropagation();
    const rect = btn.getBoundingClientRect();
    nextMenuTitle = "Fonts";
    // One row per role, its fonts a second list (beside it on a desktop,
    // unfolding under it on a touch screen), as the theme menu's Catppuccin
    // flavours. The chosen font carries the font button's T; the others keep
    // its room, so the names line up. The row's note names the role's current
    // font, on a desktop too, and the first font of each list, the default,
    // says so.
    const items = FONT_ROLES.map((role) => {
      const current = currentFont(role);
      return {
        label: role.label,
        title: role.fonts.find((f) => f.id === current).label,
        showNote: true,
        icon: role.icon,
        submenuItems: role.fonts.map((f, i) => ({
          label: i === 0 ? `${f.label} (Default)` : f.label,
          active: f.id === current,
          icon:
            f.id === current
              ? ICONS.text
              : '<span class="menu-icon-blank"></span>',
          action: () => applyFont(role, f.id),
        })),
      };
    });
    showTreeContextMenu(rect.left, rect.top, items);
  });
}

// ─── FONT SIZE PICKER (lin-computing diagonal stepper) ──────
// Default is 16px (1rem), the size body text is read at most comfortably.
const FONT_SIZE_PRESETS = [
  { id: "sm", scale: "0.8125rem", label: "Compact (0.8125rem)" },
  { id: "base", scale: "1rem", label: "Default (1rem)" },
  { id: "lg", scale: "1.125rem", label: "Large (1.125rem)" },
  { id: "xl", scale: "1.3125rem", label: "Extra Large (1.3125rem)" },
];
const DEFAULT_FONT_SIZE = "base";

function applyFontSize(presetId) {
  const p =
    FONT_SIZE_PRESETS.find((s) => s.id === presetId) || FONT_SIZE_PRESETS[1];
  document.documentElement.style.setProperty("--editor-font-size", p.scale);
  document.body.style.setProperty("--editor-font-size", p.scale);
  localStorage.setItem("lucid-fontsize", p.id);
}

function initFontSizePicker() {
  applyFontSize(localStorage.getItem("lucid-fontsize") || DEFAULT_FONT_SIZE);
  const btn = document.getElementById("btn-fontsize");
  if (!btn) return;

  btn.addEventListener("click", (e) => {
    e.stopPropagation();
    const rect = btn.getBoundingClientRect();
    // A finger cannot aim at half of a glyph, and no tooltip says what a half
    // did: on a touch screen the sizes are a menu, the current one marked, as
    // the auto-lock's durations are.
    if (isTouchPointer()) {
      const current = localStorage.getItem("lucid-fontsize") || DEFAULT_FONT_SIZE;
      const glyph = btn.querySelector("svg");
      // The sheet's heading: what this sets, not the button's label, which
      // explains the desktop's diagonal halves.
      nextMenuTitle = "Note text size";
      showTreeContextMenu(
        rect.left,
        rect.top,
        FONT_SIZE_PRESETS.map((p) => ({
          label: p.label.replace(/\s*\(.*\)$/, ""),
          active: p.id === current,
          icon:
            p.id === current && glyph
              ? glyph.outerHTML
              : '<span class="menu-icon-blank"></span>',
          action: () => applyFontSize(p.id),
        })),
      );
      return;
    }
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    // Diagonal split math: (x / width + y / height) < 1.0 -> Top-Left Zone (-), else Bottom-Right Zone (+)
    const isMinus = x / rect.width + y / rect.height < 1.0;

    const currentId =
      localStorage.getItem("lucid-fontsize") || DEFAULT_FONT_SIZE;
    let idx = FONT_SIZE_PRESETS.findIndex((p) => p.id === currentId);
    if (idx === -1) idx = 1;

    if (isMinus) {
      idx = Math.max(0, idx - 1);
    } else {
      idx = Math.min(FONT_SIZE_PRESETS.length - 1, idx + 1);
    }

    applyFontSize(FONT_SIZE_PRESETS[idx].id);
    if (typeof showSave === "function") {
      showSave(`Font Size: ${FONT_SIZE_PRESETS[idx].label}`);
    }
  });
}

// ─── BI-DIRECTIONAL SYNCHRONIZED SCROLLING & CURSOR TRACKING ───
let isSyncingScroll = null; // 'editor' | 'preview' | null
let syncScrollTimer = null;

function initSynchronizedScrolling() {
  const textarea = document.getElementById("markdown-textarea");
  const preview = document.getElementById("markdown-preview");
  if (!textarea || !preview) return;

  function handleEditorScroll() {
    if (isSyncingScroll === "preview") return;
    const maxTa = textarea.scrollHeight - textarea.clientHeight;
    if (maxTa <= 0) return;

    isSyncingScroll = "editor";
    const ratio = textarea.scrollTop / maxTa;
    const maxPv = preview.scrollHeight - preview.clientHeight;
    if (maxPv > 0) {
      preview.scrollTop = ratio * maxPv;
    }

    clearTimeout(syncScrollTimer);
    syncScrollTimer = setTimeout(() => {
      if (isSyncingScroll === "editor") isSyncingScroll = null;
    }, 60);
  }

  function handlePreviewScroll() {
    if (isSyncingScroll === "editor") return;
    const maxPv = preview.scrollHeight - preview.clientHeight;
    if (maxPv <= 0) return;

    isSyncingScroll = "preview";
    const ratio = preview.scrollTop / maxPv;
    const maxTa = textarea.scrollHeight - textarea.clientHeight;
    if (maxTa > 0) {
      textarea.scrollTop = ratio * maxTa;
    }

    clearTimeout(syncScrollTimer);
    syncScrollTimer = setTimeout(() => {
      if (isSyncingScroll === "preview") isSyncingScroll = null;
    }, 60);
  }

  textarea.addEventListener("scroll", handleEditorScroll, { passive: true });
  preview.addEventListener("scroll", handlePreviewScroll, { passive: true });

  function syncCursorToPreview() {
    if (isSyncingScroll) return;
    const val = textarea.value;
    const selStart = textarea.selectionStart || 0;
    const linesBefore = val.slice(0, selStart).split("\n").length;
    const totalLines = val.split("\n").length;
    if (totalLines <= 1) return;

    const lineRatio = (linesBefore - 1) / (totalLines - 1);
    const maxPv = preview.scrollHeight - preview.clientHeight;
    if (maxPv > 0) {
      isSyncingScroll = "editor";
      preview.scrollTo({
        top: lineRatio * maxPv,
        behavior: "smooth",
      });
      clearTimeout(syncScrollTimer);
      syncScrollTimer = setTimeout(() => {
        if (isSyncingScroll === "editor") isSyncingScroll = null;
      }, 150);
    }
  }

  textarea.addEventListener("keyup", (e) => {
    if (
      [
        "ArrowUp",
        "ArrowDown",
        "ArrowLeft",
        "ArrowRight",
        "PageUp",
        "PageDown",
        "Home",
        "End",
        "Enter",
      ].includes(e.key)
    ) {
      syncCursorToPreview();
    }
  });
  textarea.addEventListener("click", syncCursorToPreview);
}

// ─── NOTE LINKS ────────────────────────────────────
// A link to another note is ordinary Markdown inside the note's own text, so it is
// encrypted with it and the server never learns which notes are connected:
//   [Weekly Sync](#n-1f0c…)        words chosen by the writer; they stay
//   [Weekly Sync](#n-1f0c…-a91e)   made from the note's title; follows a rename
// The target is the note's ID, because a title is a first line: it changes while
// you type and two notes can share one. The four characters after it are a mark of
// the title the link was made with. Edit the words by hand and the mark no longer
// fits them, so the edited words win.
//
// A link to a section of a note ends in the section's key (headingsIn):
//   [Roadmap: Risks](#n-1f0c…-a91e-s5d41402a)     made from both names
//   [the risks](#n-1f0c…-s5d41402a)               words chosen by the writer
const NOTE_LINK_HREF =
  /^#(n-[0-9a-z]+)(?:-([0-9a-f]{4}))?(?:-s([0-9a-f]{8}(?:-\d+)?))?$/i;
const NOTE_LINK_MD =
  /\[((?:\\.|[^[\]\\])*)\]\(#(n-[0-9a-z]+)(?:-([0-9a-f]{4}))?(?:-s([0-9a-f]{8}(?:-\d+)?))?\)/gi;

function noteTitle(note) {
  return state.decryptedTitleCache.get(note.id) || note.title || "Untitled";
}

function noteLinkMark(title) {
  return checksum(title).slice(-4);
}

function checksum(text) {
  return crc32(text).toString(16).padStart(8, "0");
}

// What a link made from the names says now, or null when its words are the writer's
// own, or its note is gone: then the words as written are all there is.
function noteLinkNames({ id, mark, key, words }) {
  const target = state.notes.find((n) => n.id === id);
  if (!target || (words && mark !== noteLinkMark(words))) return null;
  const title = noteTitle(target);
  if (!key) return { title, name: "" };
  // "Title: Section". Either can hold ": " too, so the section is the part its key
  // was made from.
  let at = words.indexOf(": ");
  while (at >= 0 && checksum(words.slice(at + 2)) !== key.slice(0, 8))
    at = words.indexOf(": ", at + 1);
  if (at >= 0) return { title, name: words.slice(at + 2) };
  const section = findSection(target, key);
  return { title, name: section ? section.name : "" };
}

function noteLinkWords(link) {
  const names = noteLinkNames(link);
  if (!names) return link.words || "Untitled";
  return names.name ? `${names.title}: ${names.name}` : names.title;
}

function escapeLinkWords(words) {
  return words.replace(/[\\`*_[\]<>~&|]/g, "\\$&");
}

// The Markdown for a link to `note`, or to a section of it: over `words` when some
// were selected.
function noteLinkMarkdown(note, section, words) {
  const key = section ? `-s${section.key}` : "";
  const own = (words || "").replace(/\s*\n\s*/g, " ").trim();
  if (own) {
    const safe = own.replace(/(\\.)|([[\]])/g, (m, kept) => kept || `\\${m}`);
    return `[${safe}](#${note.id}${key})`;
  }
  const names = noteTitle(note) + (section ? `: ${section.name}` : "");
  return `[${escapeLinkWords(names)}](#${note.id}-${noteLinkMark(names)}${key})`;
}

// Note links rewritten as `write` says; every other character stays as it is.
function replaceNoteLinks(md, write) {
  if (!md.includes("](#n-")) return md;
  return md.replace(NOTE_LINK_MD, (whole, raw, id, mark, key) => {
    const plain = raw.replace(/\\([!-/:-@[-`{-~])/g, "$1");
    const link = { id, mark, key, words: plain };
    return write({ ...link, whole, raw, plain, words: noteLinkWords(link) });
  });
}

// For search and titles: the words only, so an ID can never match a search.
function noteLinksAsText(md) {
  return replaceNoteLinks(md, (l) => l.words);
}

// For anything that leaves LucID, where an ID means nothing: the words, or a link
// to whatever `hrefFor` gives for that note and section.
function noteLinksAsWords(md, hrefFor) {
  return replaceNoteLinks(md, (l) => {
    const words = l.words === l.plain ? l.raw : escapeLinkWords(l.words);
    const href = hrefFor && hrefFor(l.id, l.key);
    return href ? `[${words}](${href})` : words;
  });
}

// ─── Sections
// A section is a heading and what follows it, down to the next heading of its own
// level or a higher one. What a note begins with is its title, so a heading there is
// no section. Markdown gives a heading no ID. Its key is a checksum of its words, and
// where a note has the same words more than once, which of them it is. They are read
// from the rendered note, so a # in a code block is never taken for a heading.
let openHeadings = []; // the ones on screen, with their elements (renderPreview)
const sectionsRead = new Map(); // of other notes: id -> { text, sections }

function headingsIn(root) {
  const seen = new Map();
  return [...root.children]
    .filter((el, i) => i > 0 && /^H[1-6]$/.test(el.tagName))
    .map((el) => {
      const name = el.textContent.replace(/\s+/g, " ").trim();
      const sum = checksum(name);
      const nth = (seen.get(sum) || 0) + 1;
      seen.set(sum, nth);
      const key = nth > 1 ? `${sum}-${nth}` : sum;
      return { el, name, level: Number(el.tagName[1]), key };
    });
}

// A note as it is now: what is in the editor may not have reached the note yet.
function noteText(note) {
  const textarea = document.getElementById("markdown-textarea");
  return note === displayedNote() && !note.trashed
    ? textarea.value
    : note.content || "";
}

// Rendered, but not part of the page: nothing in it loads or runs.
function renderAside(md) {
  const page = document.createElement("template");
  page.innerHTML = sanitizeHtml(marked.parse(md));
  return page.content;
}

function noteSections(note) {
  if (note.tampered) return [];
  const text = noteText(note);
  const read = sectionsRead.get(note.id);
  if (read && read.text === text) return read.sections;
  const sections = headingsIn(renderAside(text))
    .filter((h) => h.name) // "## " with nothing after it yet
    .map(({ name, level, key }) => ({ name, level, key }));
  sectionsRead.set(note.id, { text, sections });
  return sections;
}

function findSection(note, key) {
  return noteSections(note).find((s) => s.key === key);
}

// What a section holds, without its heading; with no key, the note without its title.
function sectionContent(note, key) {
  const page = renderAside(noteText(note));
  const content = document.createDocumentFragment();
  let level = 0;
  let node = page.firstChild;
  if (key) {
    const heading = headingsIn(page).find((h) => h.key === key);
    if (!heading) return content;
    level = heading.level;
    node = heading.el.nextSibling;
  } else if (page.firstElementChild && /^H[1-6]$/.test(page.firstElementChild.tagName)) {
    page.firstElementChild.remove();
    node = page.firstChild;
  }
  while (node && !(/^H[1-6]$/.test(node.nodeName) && Number(node.nodeName[1]) <= level)) {
    const next = node.nextSibling;
    content.append(node);
    node = next;
  }
  return content;
}

// Where the headings of its sections stand in a note's text.
function headingPlaces(md) {
  const tokens = marked.lexer(md);
  const blocks = tokens.filter((t) => t.type !== "space");
  // One element for each block, so a heading's place among them is its block's.
  const page = document.createElement("template");
  page.innerHTML = sanitizeHtml(
    blocks
      .map((t) => (t.type === "heading" ? marked.parser([t]) : "<p></p>"))
      .join(""),
  );
  const starts = new Map();
  tokens.reduce((at, t) => (starts.set(t, at), at + t.raw.length), 0);
  const places = [...page.content.children];
  return headingsIn(page.content).map(({ el, key }) => {
    const block = blocks[places.indexOf(el)];
    const start = starts.get(block);
    return { key, start, end: start + block.raw.trimEnd().length };
  });
}

// A section as other Markdown apps address it, after the file's name: the heading in
// small letters, its spaces as dashes, and a number when it is not the first.
function sectionAnchor(id, key) {
  const note = key && state.notes.find((n) => n.id === id);
  const section = note && findSection(note, key);
  if (!section) return "";
  const slug = section.name
    .toLowerCase()
    .replace(/[^\p{L}\p{M}\p{N}_\- ]/gu, "")
    .replace(/ /g, "-");
  const nth = Number(key.split("-")[1] || 1);
  return `#${encodeURIComponent(slug)}${nth > 1 ? `-${nth - 1}` : ""}`;
}

// ─── Renamed headings
// A key is made from the heading's words, so a link would lose a heading that is
// renamed. Each heading of the open note is therefore followed through every edit,
// and when the text is saved, the links to the renamed ones are rewritten in the same
// step. Per heading: its words and key now, the key the links in other notes have
// (`from`), and the key the links in this note have (`own`). No key: written since, so
// nothing links to it yet. `gone`: the headings taken out since, each with the ones it
// stood `beside`. Cut and pasted elsewhere, or brought back with Ctrl+Z, a heading gets
// its links again.
let tracked = { id: "", text: "", list: [], gone: [] };

function loadHeadings(note, text) {
  if (tracked.id === note.id && tracked.text === text) return; // only drawn again
  const list = openHeadings.map(({ name, key }) => {
    const linked = name ? key : null;
    return { name, key, from: linked, own: linked };
  });
  tracked = { id: note.id, text, list, gone: [] };
}

function forgetHeadings() {
  tracked = { id: "", text: "", list: [], gone: [] };
  openHeadings = [];
  sectionsRead.clear();
}

// How many items two lists have in common from their start, or from their end.
function inCommon(a, b, most, same, fromEnd) {
  const at = (list, i) => list[fromEnd ? list.length - 1 - i : i];
  let n = 0;
  while (n < most && same(at(a, n), at(b, n))) n++;
  return n;
}

// One edit changes one place, so the headings before and after it are the same ones.
// A single heading between them, before as well as after, is the same one renamed.
// Several are not paired up, and neither is one where whole lines were replaced by
// others: those are new headings, and a link must never lead to a guess.
function trackHeadings(textarea) {
  const before = tracked.text;
  const after = textarea.value;
  tracked.text = after;
  const was = tracked.list;
  const now = openHeadings;
  const shorter = Math.min(was.length, now.length);
  const sameName = (a, b) => a.name === b.name;
  let top = inCommon(was, now, shorter, sameName);
  if (top === was.length && top === now.length) return; // none of them was touched

  // What the edit took out and put in. The cursor stands where it ended, which tells
  // it from the same text beside it.
  const sameChar = (a, b) => a === b;
  const short = Math.min(before.length, after.length);
  const rest = inCommon(
    before, after, Math.min(short, after.length - textarea.selectionEnd), sameChar, true,
  );
  const start = inCommon(before, after, short - rest, sameChar);
  const taken = before.slice(start, before.length - rest);
  const put = after.slice(start, after.length - rest);

  let end = inCommon(was, now, shorter, sameName, true);
  if (top + end > shorter) {
    // The same words stand twice in a row: the edit's place says which is which.
    const above = headingPlaces(before).filter((p) => p.end <= start).length;
    top = Math.min(top, above);
    end = Math.min(end, shorter - top);
  }
  const renamed =
    was.length - top - end === 1 &&
    now.length - top - end === 1 &&
    !(put && taken.includes("\n"));
  const added = [];
  tracked.list = now.map(({ name, key }, i) => {
    const same =
      i < top
        ? was[i]
        : i >= now.length - end
          ? was[i - now.length + was.length]
          : renamed
            ? was[top]
            : null;
    const h = { name, key, from: same && same.from, own: same && same.own };
    if (!same && name) added.unshift(h);
    return h;
  });
  if (renamed) return;
  was.slice(top, was.length - end).forEach((h) => {
    if (h.from || h.own) tracked.gone.push(Object.assign(h, { beside: was }));
  });
  // A heading that is there at once with all its words was pasted or brought back: it
  // is the last one taken out with these words, or the one they were split off from.
  added.forEach((h) => {
    const i = tracked.gone.findLastIndex((g) => g.name === h.name);
    const old =
      i >= 0
        ? tracked.gone.splice(i, 1)[0]
        : tracked.list.find(
            (o) =>
              !o.name && (sameWords(o.from, h.key) || sameWords(o.own, h.key)),
          );
    if (!old) return;
    h.from = old.from;
    h.own = old.own;
    old.from = old.own = null;
  });
}

// Whether two keys are of headings with the same words, whichever of them it is.
function sameWords(a, b) {
  return !!a && !!b && a.slice(0, 8) === b.slice(0, 8);
}

// The headings renamed since the links were last brought up to date, by the key those
// links have. `links` is "from" or "own"; from here on they count as up to date.
function takeRenamed(links) {
  const renamed = new Map();
  const named = tracked.list.filter((h) => h.name);
  // The links to a heading that was taken out, or emptied to be written anew, wait for
  // it. Where others have the same words they must not pass to one of those, so they
  // get a key of their own meanwhile, "-0" and a number: no heading ever has that.
  const wait = (h) => {
    const key = h[links];
    if (!key || key.includes("-0")) return;
    if (!named.some((o) => sameWords(o.key, key))) return;
    h[links] = `${key.slice(0, 8)}-0${Math.floor(Math.random() * 1e6)}`;
    renamed.set(key, { key: h[links] });
  };
  tracked.gone.forEach((h) => {
    const others = h.beside.filter((o) => o !== h && o.name);
    if (others.some((o) => sameWords(o.key, h[links]))) wait(h);
  });
  tracked.list.forEach((h) => {
    if (!h.name) return wait(h);
    const key = h[links];
    h[links] = h.key;
    if (key && key !== h.key) renamed.set(key, h);
  });
  // The only one with its words was taken out, and they were written again since: the
  // links lead there now.
  const keys = new Set(named.map((h) => h.key));
  tracked.gone = tracked.gone.filter((h) => {
    if (keys.has(h[links])) h[links] = null;
    return h.from || h.own;
  });
  return renamed;
}

function withRenamed(md, id, renamed) {
  return replaceNoteLinks(md, (l) => {
    const heading = l.id === id && l.key && renamed.get(l.key);
    if (!heading) return l.whole;
    const link = { id, mark: l.mark, key: l.key, words: l.plain };
    if (heading.name && noteLinkNames(link))
      return noteLinkMarkdown(state.notes.find((n) => n.id === id), heading);
    return l.whole.replace(/-s[0-9a-f]{8}(-\d+)?\)$/i, `-s${heading.key})`);
  });
}

// In the other notes, when the open one is saved. They keep their own time of change:
// it is LucID that edits them here, not the writer.
function updateSectionLinks(note) {
  if (tracked.id !== note.id) return;
  const renamed = takeRenamed("from");
  if (!renamed.size) return;
  let changed = false;
  state.notes.forEach((n) => {
    if (n.id === note.id || n.tampered) return;
    const before = n.content || "";
    const content = withRenamed(before, note.id, renamed);
    if (n.conflict)
      n.conflict.content = withRenamed(n.conflict.content || "", note.id, renamed);
    if (content === before) return;
    if (n.title === extractTitleFromContent(before)) {
      n.title = extractTitleFromContent(content);
      state.decryptedTitleCache.set(n.id, n.title);
    }
    n.content = content;
    changed = true;
  });
  if (changed) renderLinkedFrom();
}

// In the open note itself, once its editor is left: rewriting the text under the
// writer's hands would take the cursor, or Ctrl+Z, away from them.
function updateOwnSectionLinks() {
  const textarea = document.getElementById("markdown-textarea");
  if (!textarea || textarea.readOnly || tracked.id !== state.activeNoteId) return;
  const renamed = takeRenamed("own");
  if (!renamed.size) return;
  const text = withRenamed(textarea.value, tracked.id, renamed);
  if (text === textarea.value) return;
  replaceEditorText(text);
  textarea.dispatchEvent(new Event("input", { bubbles: true }));
  closeNoteList();
}

// The live notes that link to any of `ids`.
function notesLinkingTo(ids) {
  return state.notes.filter(
    (n) =>
      !n.trashed &&
      !n.tampered &&
      !ids.includes(n.id) &&
      ids.some((id) => (n.content || "").includes(`](#${id}`)),
  );
}

// What a delete dialog adds when other notes link to what is about to go.
function linkedFromWarning(notes) {
  const from = notesLinkingTo(notes.map((n) => n.id));
  if (!from.length) return "";
  const names = from.slice(0, 3).map(noteTitle);
  if (from.length > 3) names.push(`${from.length - 3} more`);
  const list =
    names.length > 1
      ? `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`
      : names[0];
  const what =
    notes.length === 1
      ? `“${noteTitle(notes[0])}” is linked from`
      : "Some of them are linked from";
  const many = from.length > 1;
  return `${what} ${from.length} note${many ? "s" : ""}: ${list}. The words stay, the links stop working. `;
}

// Turns the note links of a rendered note into LucID's own. They lose their href:
// the address must never carry a note's ID into the browser's history or a new tab.
// What each link was written with is kept here and not in the page, so it can be
// drawn again when its target is renamed, deleted or restored elsewhere.
const noteLinkSource = new WeakMap();
// Between a note and its section. The colon is there for a copy, a print and a screen
// reader; on screen the chevron stands for it.
const SECTION_CHEVRON = ICONS.chevron.replace("tree-caret", "section-chevron");
const SECTION_MARK = `<span class="section-colon">: </span>${SECTION_CHEVRON}`;
function drawNoteLinks(scope) {
  scope.querySelectorAll('a[href^="#n-"]').forEach((a) => {
    const m = NOTE_LINK_HREF.exec(a.getAttribute("href"));
    if (!m) return;
    noteLinkSource.set(a, {
      id: m[1],
      mark: m[2],
      key: m[3],
      words: a.textContent.trim(),
      html: a.innerHTML,
    });
    ["href", "target", "rel"].forEach((name) => a.removeAttribute(name));
    a.setAttribute("role", "link");
    a.tabIndex = 0;
  });
  scope.querySelectorAll('a[role="link"]').forEach((a) => {
    const link = noteLinkSource.get(a);
    if (!link) return;
    const target = state.notes.find((n) => n.id === link.id);
    const names = noteLinkNames(link);
    const words = noteLinkWords(link);
    const lost = target && link.key && !findSection(target, link.key);
    a.className =
      "note-link" +
      (!target ? " is-gone" : target.trashed ? " is-trashed" : "") +
      (lost ? " is-lost" : "");
    a.title = !target
      ? "This note was deleted"
      : target.trashed
        ? "This note is in the trash"
        : "";
    // link.html is this note's own text, already sanitized with the rest of it.
    a.innerHTML =
      (target ? ICONS[target.trashed ? "trash" : "note"] : "") +
      (names && names.name
        ? escapeHtml(names.title) + SECTION_MARK + escapeHtml(names.name)
        : words === link.words
          ? link.html
          : escapeHtml(words));
  });
}

function redrawNoteLinks() {
  const preview = document.getElementById("markdown-preview");
  if (preview) drawNoteLinks(preview);
  checkNoteCard();
}

// ─── The way back
// Following a link leaves a trail: where each step was read from, and how far down.
// The browser's own back and forward (a mouse button, Android's gesture) walk the
// same trail. The address stays the same for every step, and the trail is only in
// this tab's memory, so it is gone on lock.
let noteTrail = { key: "", steps: [], at: 0 };

function trailStep(note) {
  const top = (id) => document.getElementById(id)?.scrollTop || 0;
  return {
    id: note.id,
    text: top("markdown-textarea"),
    preview: top("markdown-preview"),
  };
}

function clearNoteTrail() {
  noteTrail = { key: "", steps: [], at: 0 };
  renderNoteBack();
}

// At `step` of the trail, at the section with `key`, or at the top.
function openNote(note, step, key) {
  if (note.trashed) {
    state.trashPreviewId = note.id;
    renderAll();
  } else {
    const folderShown = state.openFolderIds.has(note.folderId);
    state.trashPreviewId = null;
    state.activeNoteId = note.id;
    state.activeFolderId = note.folderId;
    if (folderShown) {
      renderAfterSelect();
    } else {
      state.openFolderIds.add(note.folderId);
      saveTreeState();
      renderAll();
    }
  }
  // After the note is drawn, which a morph does a moment later.
  requestAnimationFrame(() =>
    requestAnimationFrame(() => {
      const shown = displayedNote();
      if (!shown || shown.id !== note.id) return;
      const scroll = (id, top) => {
        const el = document.getElementById(id);
        if (el) el.scrollTop = top;
      };
      scroll("markdown-textarea", step ? step.text : 0);
      scroll("markdown-preview", step ? step.preview : 0);
      if (key) showSection(key, "instant");
    }),
  );
}

// Brings a section of the note on screen to the top, and draws a line once under its
// heading: near the end of a note the top is out of its reach. With only the editor
// on screen, its text is brought there.
function showSection(key, behavior) {
  const preview = document.getElementById("markdown-preview");
  const textarea = document.getElementById("markdown-textarea");
  const heading = openHeadings.find((h) => h.key === key);
  if (!heading) return;
  const room = 1.5 * remPx();
  if (preview.offsetParent === null) {
    const place = headingPlaces(textarea.value).find((p) => p.key === key);
    if (!place) return;
    const line = caretPoint(textarea, place.start).y;
    textarea.scrollTop += line - textarea.getBoundingClientRect().top - room;
    return;
  }
  // The preview leads; beside it, the editor follows (initSynchronizedScrolling).
  isSyncingScroll = "preview";
  clearTimeout(syncScrollTimer);
  syncScrollTimer = setTimeout(() => (isSyncingScroll = null), 150);
  const { el } = heading;
  preview.scrollTo({
    top:
      preview.scrollTop +
      el.getBoundingClientRect().top -
      preview.getBoundingClientRect().top -
      room,
    behavior,
  });
  el.classList.remove("is-landed");
  void el.offsetWidth; // a second time in a row, the line is drawn again
  el.classList.add("is-landed");
  el.onanimationend = (e) => {
    if (e.animationName === "landed-out") el.classList.remove("is-landed");
  };
}

async function followNoteLink(id, key) {
  const from = displayedNote();
  if (from && from.id === id) {
    if (key) showSection(key, reducedMotion() ? "instant" : "smooth");
    return;
  }
  const step = from && trailStep(from);
  await flushPendingSave(); // never lose the in-flight edit
  const target = state.notes.find((n) => n.id === id);
  if (!target) {
    showNoticeModal(
      "Note Not Found",
      "The note this link points to was deleted. If you restore an earlier state of the vault that still has it, the link works again.",
      { icon: "note" },
    );
    return;
  }
  if (step) {
    if (!noteTrail.key) {
      noteTrail.key = newId("trail");
      history.replaceState({ trail: noteTrail.key, at: 0 }, "");
    }
    noteTrail.steps.length = noteTrail.at;
    noteTrail.steps.push(step, { id, text: 0, preview: 0 });
    noteTrail.at += 1;
    history.pushState({ trail: noteTrail.key, at: noteTrail.at }, "");
  }
  openNote(target, null, key);
}

// The step the back button leads to: only while the note a link led to is still the
// one on screen, and only if the note it came from still exists.
function noteBackTarget() {
  const here = noteTrail.steps[noteTrail.at];
  const back = noteTrail.steps[noteTrail.at - 1];
  const shown = displayedNote();
  if (!here || !back || !shown || shown.id !== here.id) return null;
  return state.notes.find((n) => n.id === back.id) || null;
}

function renderNoteBack() {
  const target = state.encryptionKey ? noteBackTarget() : null;
  ["btn-note-back", "btn-note-back-row"].forEach((id) => {
    const btn = document.getElementById(id);
    if (!btn) return;
    btn.classList.toggle("hidden", !target);
    if (!target) return;
    const title = noteTitle(target);
    btn.querySelector(".note-back-name").textContent = title;
    btn.setAttribute("aria-label", `Back to ${title}`);
  });
}

// ─── Linked from
// The live notes that link to the one on screen, each with the text around its link.
function renderLinkedFrom() {
  renderNoteBack();
  const container = document.getElementById("linked-from-container");
  if (!container) return;
  const note = displayedNote();
  const from = note ? notesLinkingTo([note.id]) : [];
  if (!from.length) {
    container.innerHTML = '<div class="empty-state">No notes link here</div>';
    return;
  }
  container.innerHTML = "";
  from.forEach((n) => {
    const row = document.createElement("button");
    row.type = "button";
    row.className = "toc-item linked-from-item";
    row.innerHTML = `${ICONS.note}<span class="linked-from-text"><span class="linked-from-name"></span><span class="linked-from-line"></span></span>`;
    row.querySelector(".linked-from-name").textContent = noteTitle(n);
    row.querySelector(".linked-from-line").textContent = linkContext(n, note.id);
    row.addEventListener("click", () => followNoteLink(n.id));
    container.appendChild(row);
  });
}

// The line a link sits on, as plain words, cut so the link's own words are in view.
function linkContext(note, id) {
  const line = (note.content || "")
    .split("\n")
    .find((l) => l.includes(`](#${id}`));
  if (!line) return "";
  const plain = (s) =>
    noteLinksAsText(s)
      .replace(/^[\s#>*-]+(\[[ x]\]\s*)?/i, "")
      .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
      .replace(/\*\*|~~|`/g, "");
  const before = plain(line.slice(0, line.lastIndexOf("[", line.indexOf(`](#${id}`))));
  const text = plain(line);
  if (before.length <= 24) return text;
  return "…" + text.slice(text.indexOf(" ", before.length - 24) + 1);
}

function initNoteLinks() {
  const preview = document.getElementById("markdown-preview");
  const linkAt = (e) => {
    const a = e.target.closest && e.target.closest('a[role="link"]');
    return a && noteLinkSource.get(a);
  };
  // In the card as in the preview: a note it shows can have links too.
  [preview, document.getElementById("note-card")].forEach((scope) => {
    const follow = (link) => {
      closeNoteCard();
      followNoteLink(link.id, link.key);
    };
    scope.addEventListener("click", (e) => {
      const link = linkAt(e);
      if (link) follow(link);
    });
    scope.addEventListener("keydown", (e) => {
      const link = e.key === "Enter" && linkAt(e);
      if (!link) return;
      e.preventDefault();
      follow(link);
    });
  });
  initNoteCard(preview, linkAt);
  document
    .getElementById("markdown-textarea")
    .addEventListener("blur", updateOwnSectionLinks);
  ["btn-note-back", "btn-note-back-row"].forEach((id) => {
    const btn = document.getElementById(id);
    if (!btn) return;
    btn.querySelector(".note-back-icon").innerHTML = ICONS.chevron;
    btn.addEventListener("click", () => history.back());
  });
  window.addEventListener("popstate", async (e) => {
    const s = e.state;
    if (!s || !noteTrail.key || s.trail !== noteTrail.key) return;
    const shown = displayedNote();
    const here = noteTrail.steps[noteTrail.at];
    if (shown && here && shown.id === here.id)
      noteTrail.steps[noteTrail.at] = trailStep(shown);
    noteTrail.at = s.at;
    const step = noteTrail.steps[s.at];
    await flushPendingSave();
    const target = step && state.notes.find((n) => n.id === step.id);
    if (target) openNote(target, step);
    else renderNoteBack();
  });
}

// ─── The card
// A mouse that rests on a link, or the focus on it, opens a card with what it leads
// to: the section, or the note. It stays while the mouse is on the link or on the
// card, which scrolls and has working links. A finger cannot rest on a link, so a tap
// just follows it.
const CARD_OPENS_AFTER = 350; // so a mouse passing by opens nothing
const CARD_CLOSES_AFTER = 200; // time to get from the link into the card
let closeNoteCard = () => {};
let checkNoteCard = () => {};

function initNoteCard(preview, linkAt) {
  const card = document.getElementById("note-card");
  const head = card.querySelector(".note-card-head");
  const body = card.querySelector(".note-card-body");
  let shown = null; // the card's link while it is open, its note, and the text read
  let over = null; // the link under the mouse
  let mouse = null; // where the mouse was last seen
  let opening = 0;
  let closing = 0;
  let emptying = 0;

  const empty = () => {
    head.replaceChildren();
    body.replaceChildren();
  };

  // `now`: the vault is locking, so what it says goes at once. Otherwise it goes once
  // the card has faded.
  closeNoteCard = (now) => {
    clearTimeout(opening);
    clearTimeout(closing);
    if (shown) {
      shown = null;
      card.classList.add("hidden");
      emptying = setTimeout(empty, 300);
    }
    if (!now) return;
    clearTimeout(emptying);
    empty();
    card.getAnimations().forEach((a) => a.finish());
  };
  const closeSoon = () => {
    clearTimeout(closing);
    if (shown) closing = setTimeout(() => closeNoteCard(), CARD_CLOSES_AFTER);
  };

  // After a change from another device.
  checkNoteCard = () => {
    if (!shown) return;
    const note = state.notes.find((n) => n.id === shown.id);
    if (!note || note.trashed || noteText(note) !== shown.text) closeNoteCard();
  };

  const fitFade = () =>
    card.classList.toggle(
      "has-more",
      body.scrollTop + body.clientHeight < body.scrollHeight - 1,
    );

  function fill(note, link) {
    const names = noteLinkNames(link);
    const section = link.key && findSection(note, link.key);
    const name = section ? section.name : names && names.name;
    const title = escapeHtml(noteTitle(note));
    head.innerHTML =
      ICONS.note +
      (name
        ? `<span>${title}</span>${SECTION_MARK}<b>${escapeHtml(name)}</b>`
        : `<b>${title}</b>`);
    const lost = link.key && !section;
    if (!lost) body.replaceChildren(sectionContent(note, link.key));
    const says = lost
      ? "This section is no longer in the note. The link opens the note at its top."
      : body.textContent.trim() || body.querySelector("img, hr, table")
        ? ""
        : section
          ? "Nothing is written under this heading yet."
          : "Nothing is written in this note yet.";
    if (says) body.innerHTML = `<p class="note-card-says">${says}</p>`;
    body.querySelectorAll("pre code").forEach((b) => hljs.highlightElement(b));
    drawNoteLinks(body);
  }

  // Under the link, or over it where there is more room.
  function place(a, y) {
    const edge = remPx();
    const gap = edge / 2;
    // A link that wraps has a box on each line: the one the mouse is on.
    const boxes = [...a.getClientRects()];
    const at = boxes.find((b) => y >= b.top && y <= b.bottom) || boxes[0];
    const under = window.innerHeight - at.bottom - gap - edge;
    const above = at.top - gap - edge;
    card.style.maxHeight = "";
    const below = card.offsetHeight <= under || under >= above;
    const room = below ? under : above;
    if (card.offsetHeight > room) card.style.maxHeight = toRem(room);
    const left = Math.max(
      edge,
      Math.min(at.left, window.innerWidth - card.offsetWidth - edge),
    );
    card.style.left = toRem(left);
    card.style.top = below ? toRem(at.bottom + gap) : "auto";
    card.style.bottom = below ? "auto" : toRem(window.innerHeight - at.top + gap);
    // It grows out of the link (ENTRANCES AND EXITS, styles.css).
    card.style.transformOrigin = `${toRem(at.left + 1.5 * edge - left)} ${below ? "top" : "bottom"}`;
  }

  function open(a) {
    const link = noteLinkSource.get(a);
    const note = link && state.notes.find((n) => n.id === link.id);
    if (!note || note.trashed || note.tampered || !a.isConnected) return;
    if (document.querySelector(".context-menu:not(.hidden)")) return;
    closeNoteCard();
    clearTimeout(emptying);
    fill(note, link);
    shown = { a, id: note.id, text: noteText(note) };
    card.classList.remove("hidden");
    place(a, mouse ? mouse.y : -1);
    body.scrollTop = 0;
    fitFade();
  }
  const openSoon = (a) => {
    clearTimeout(opening);
    opening = setTimeout(() => open(a), CARD_OPENS_AFTER);
  };

  preview.addEventListener("pointermove", (e) => {
    if (e.pointerType !== "mouse" || e.buttons) return;
    // The page scrolling under a mouse at rest is not the mouse moving.
    if (mouse && mouse.x === e.clientX && mouse.y === e.clientY) return;
    mouse = { x: e.clientX, y: e.clientY };
    const a = linkAt(e) ? e.target.closest('a[role="link"]') : null;
    if (a === over) return;
    over = a;
    clearTimeout(opening);
    if (a && shown && shown.a === a) {
      clearTimeout(closing); // back from the card
      return;
    }
    closeSoon();
    if (a) openSoon(a);
  });
  preview.addEventListener("pointerleave", () => {
    over = null;
    clearTimeout(opening);
    closeSoon();
  });
  card.addEventListener("pointerenter", () => clearTimeout(closing));
  // With a button held, the mouse is selecting text.
  card.addEventListener("pointerleave", (e) => e.buttons || closeSoon());
  document.addEventListener("pointerup", (e) => {
    if (shown && !card.contains(e.target) && e.target !== shown.a) closeSoon();
  });
  document.addEventListener(
    "pointerdown",
    (e) => card.contains(e.target) || closeNoteCard(),
    true,
  );

  preview.addEventListener("focusin", (e) => {
    const a = e.target;
    if (!noteLinkSource.has(a) || !a.matches(":focus-visible")) return;
    mouse = null;
    openSoon(a);
  });
  preview.addEventListener(
    "focusout",
    () => card.matches(":hover") || closeNoteCard(),
  );

  // The link moves away from under the card. Coming to a link by keyboard scrolls
  // too, just before its card opens.
  preview.addEventListener(
    "scroll",
    () => {
      over = null;
      if (shown) closeNoteCard();
      else if (mouse) clearTimeout(opening);
    },
    { passive: true },
  );
  window.addEventListener("resize", () => closeNoteCard());
  body.addEventListener("scroll", fitFade, { passive: true });
  document.addEventListener(
    "keydown",
    (e) => {
      if (e.key !== "Escape" || !shown) return;
      e.preventDefault();
      e.stopPropagation();
      closeNoteCard();
    },
    true,
  );
}

// ─── EDITOR FORMATTING CONTEXT MENU & SHORTCUTS ───
// Replaces part of the editor's text the way typing does, so Ctrl+Z takes it back.
// setRangeText cannot: it empties the browser's undo history. execCommand is marked
// deprecated, but MDN names exactly this as the use that has no replacement yet; a
// browser without it falls back. select: "select" the new text, or "end" after it.
function editText(textarea, text, start, end, select = "end") {
  if (textarea.readOnly || textarea.disabled) return false;
  textarea.focus();
  textarea.setSelectionRange(start, end);
  const done =
    start === end && !text
      ? true
      : document.activeElement === textarea &&
        document.execCommand(text ? "insertText" : "delete", false, text);
  if (!done) {
    textarea.setRangeText(text, start, end, "end");
    textarea.dispatchEvent(new Event("input", { bubbles: true }));
  }
  if (select === "select")
    textarea.setSelectionRange(start, start + text.length);
  return true;
}

let editorMenuItems = () => []; // set by initEditorFormatting

function initEditorFormatting() {
  const textarea = document.getElementById("markdown-textarea");
  if (!textarea) return;

  function wrapSelection(before, after, placeholder = "") {
    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const val = textarea.value;
    const selected = val.slice(start, end);

    if (selected) {
      if (
        selected.startsWith(before) &&
        selected.endsWith(after) &&
        selected.length >= before.length + after.length
      ) {
        const unwrapped = selected.slice(
          before.length,
          selected.length - after.length,
        );
        editText(textarea, unwrapped, start, end, "select");
      } else {
        editText(textarea, `${before}${selected}${after}`, start, end, "select");
      }
    } else {
      const textToInsert = placeholder || "text";
      if (!editText(textarea, `${before}${textToInsert}${after}`, start, end))
        return;
      textarea.setSelectionRange(
        start + before.length,
        start + before.length + textToInsert.length,
      );
    }
  }

  function toggleHeading() {
    const val = textarea.value;
    const start = textarea.selectionStart;

    const lineStart = val.lastIndexOf("\n", start - 1) + 1;
    let lineEnd = val.indexOf("\n", start);
    if (lineEnd === -1) lineEnd = val.length;

    const line = val.slice(lineStart, lineEnd);
    let newLine = "";

    if (line.startsWith("# ")) {
      newLine = "## " + line.slice(2);
    } else if (line.startsWith("## ")) {
      newLine = "### " + line.slice(3);
    } else if (line.startsWith("### ")) {
      newLine = line.slice(4);
    } else {
      newLine = "# " + line;
    }

    editText(textarea, newLine, lineStart, lineEnd, "select");
  }

  function prefixLines(prefix) {
    const val = textarea.value;
    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;

    const lineStart = val.lastIndexOf("\n", start - 1) + 1;
    let lineEnd = val.indexOf("\n", end);
    if (lineEnd === -1) lineEnd = val.length;

    const lines = val.slice(lineStart, lineEnd).split("\n");
    const allPrefixed = lines.every((l) => l.startsWith(prefix));
    const newLines = lines.map((l) =>
      allPrefixed
        ? l.slice(prefix.length)
        : prefix + l.replace(/^#+\s*|^>\s*|^-\s*(\[\s*\]\s*)?/, ""),
    );
    const replacement = newLines.join("\n");

    editText(textarea, replacement, lineStart, lineEnd, "select");
  }

  function insertText(text) {
    editText(textarea, text, textarea.selectionStart, textarea.selectionEnd);
  }

  function insertTable() {
    insertText(
      `\n| Header 1 | Header 2 |\n| :--- | :--- |\n| Cell 1 | Cell 2 |\n| Cell 3 | Cell 4 |\n`,
    );
  }

  function removeFormatting() {
    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const val = textarea.value;

    if (start !== end) {
      let selected = val.slice(start, end);
      selected = selected
        .replace(/```[\s\S]*?```/g, (m) => m.slice(3, -3).trim())
        .replace(/~~(.*?)~~/g, "$1")
        .replace(/\*\*(.*?)\*\*/g, "$1")
        .replace(/\*(.*?)\*/g, "$1")
        .replace(/<u>(.*?)<\/u>/gi, "$1")
        .replace(/`(.*?)`/g, "$1")
        .replace(/^#+\s*/gm, "")
        .replace(/^>\s*/gm, "")
        .replace(/^-\s*(\[\s*\]\s*)?/gm, "");
      editText(textarea, selected, start, end, "select");
    } else {
      const lineStart = val.lastIndexOf("\n", start - 1) + 1;
      let lineEnd = val.indexOf("\n", start);
      if (lineEnd === -1) lineEnd = val.length;
      const line = val.slice(lineStart, lineEnd);
      const cleaned = line
        .replace(/~~(.*?)~~/g, "$1")
        .replace(/\*\*(.*?)\*\*/g, "$1")
        .replace(/\*(.*?)\*/g, "$1")
        .replace(/<u>(.*?)<\/u>/gi, "$1")
        .replace(/`(.*?)`/g, "$1")
        .replace(/^#+\s*/, "")
        .replace(/^>\s*/, "")
        .replace(/^-\s*(\[\s*\]\s*)?/, "");
      editText(textarea, cleaned, lineStart, lineEnd, "select");
    }
  }

  textarea.addEventListener("keydown", (e) => {
    const isMac = navigator.platform.toUpperCase().indexOf("MAC") >= 0;
    const ctrlCmd = isMac ? e.metaKey : e.ctrlKey;
    if (!ctrlCmd) return;

    const key = e.key.toLowerCase();
    if (key === "b") {
      e.preventDefault();
      wrapSelection("**", "**", "bold text");
    } else if (key === "i") {
      e.preventDefault();
      wrapSelection("*", "*", "italic text");
    } else if (key === "u") {
      e.preventDefault();
      wrapSelection("<u>", "</u>", "underlined text");
    }
  });

  // The editor's own menu, and the palette's "At the cursor": one table for both.
  editorMenuItems = () => {
    return [
      {
        label: "Cut",
        icon: ICONS.scissor2,
        action: () => {
          textarea.focus();
          document.execCommand("cut");
        },
      },
      {
        label: "Copy",
        icon: ICONS.documentCopy,
        action: () => {
          textarea.focus();
          document.execCommand("copy");
        },
      },
      {
        label: "Paste",
        icon: ICONS.document,
        action: async () => {
          textarea.focus();
          try {
            const text = await navigator.clipboard.readText();
            if (text) insertText(text);
          } catch (err) {
            document.execCommand("paste");
          }
        },
      },
      { divider: true },
      {
        label: "Bold",
        keys: "b",
        icon: ICONS.textBold,
        action: () => wrapSelection("**", "**", "bold text"),
      },
      {
        label: "Italic",
        keys: "i",
        icon: ICONS.textItalic,
        action: () => wrapSelection("*", "*", "italic text"),
      },
      {
        label: "Underline",
        keys: "u",
        icon: ICONS.textUnderline,
        action: () => wrapSelection("<u>", "</u>", "underlined text"),
      },
      {
        label: "Strikethrough",
        icon: ICONS.textStrikethrough,
        action: () => wrapSelection("~~", "~~", "strikethrough text"),
      },
      {
        label: "Heading",
        icon: ICONS.smallcaps,
        action: () => toggleHeading(),
      },
      { divider: true },
      {
        label: "Link",
        icon: ICONS.link,
        action: () => openPalette({ linkOnly: true }),
      },
      {
        label: "Inline Code",
        icon: ICONS.code,
        action: () => wrapSelection("`", "`", "code"),
      },
      {
        label: "Code Block",
        icon: ICONS.documentCode,
        action: () => wrapSelection("\n```js\n", "\n```\n", "// code block"),
      },
      {
        label: "Blockquote",
        icon: ICONS.quoteDownSquare,
        action: () => prefixLines("> "),
      },
      {
        label: "Table",
        icon: ICONS.grid2,
        action: () => insertTable(),
      },
      {
        label: "Horizontal Rule",
        icon: ICONS.minus,
        action: () => insertText("\n---\n"),
      },
      { divider: true },
      {
        label: "Bullet List",
        icon: ICONS.task,
        action: () => prefixLines("- "),
      },
      {
        label: "Checklist",
        icon: ICONS.clipboardTick,
        action: () => prefixLines("- [ ] "),
      },
      { divider: true },
      {
        label: "Remove Formatting",
        icon: ICONS.eraser1,
        action: () => removeFormatting(),
      },
    ];
  };

  textarea.addEventListener("contextmenu", (e) => {
    e.preventDefault();
    // On a touch screen: two columns, and a cue where those still run past
    // the room (showTreeContextMenu). A right-click on a desktop is unchanged.
    // What is picked here counts for the palette's "Recently used" as well.
    const items = editorMenuItems().map((item) =>
      item.action
        ? {
            ...item,
            action: () => {
              rememberUse(commandUse(item.label));
              item.action();
            },
          }
        : item,
    );
    showTreeContextMenu(e.clientX, e.clientY, items, {
      twoColumns: true,
      moreCue: true,
    });
  });
}

// ─── PICKING A NOTE TO LINK ────────────────────────
// Shared by the list at the cursor ([[) and the command palette.

// The editor can take text right now: a live note is open and its editor is on screen.
function editorWritable() {
  const textarea = document.getElementById("markdown-textarea");
  const note = displayedNote();
  return !!(
    note &&
    !note.trashed &&
    !textarea.readOnly &&
    textarea.offsetParent !== null
  );
}

// Lower case without accents, so "kop" finds "Köplista".
function foldText(s) {
  return s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
}

function matchRank(label, query) {
  const at = foldText(label).indexOf(foldText(query));
  if (at < 0) return -1;
  return at === 0 ? 0 : /[^\p{L}\p{N}]/u.test(label[at - 1] || "") ? 1 : 2;
}

// Live notes for a query: titles that begin with it first, then words that do, then
// the rest; the last changed first within each. No query: the last changed. With
// `uses` (recentUses), the last opened come before the last changed.
function findNotes(query, limit, uses = []) {
  const here = displayedNote();
  return state.notes
    .filter((n) => !n.trashed && !n.tampered && !(here && n.id === here.id))
    .map((note) => ({ note, rank: matchRank(noteTitle(note), query) }))
    .filter((hit) => hit.rank >= 0)
    .sort(
      (a, b) =>
        a.rank - b.rank ||
        usePlace(uses, noteUse(a.note.id)) - usePlace(uses, noteUse(b.note.id)) ||
        String(b.note.updatedAt).localeCompare(String(a.note.updatedAt)),
    )
    .slice(0, limit)
    .map((hit) => hit.note);
}

// How recently something was used: 0 for the last thing, and the same place behind
// them all for whatever is not in the list.
function usePlace(uses, use) {
  const at = uses.indexOf(use);
  return at < 0 ? uses.length : at;
}

function folderName(folderId) {
  const folder = state.folders.find((f) => f.id === folderId && !f.trashed);
  return folder ? folder.name : "";
}

// A row of either list. The label is a note's title, so it goes in as text, with the
// part that matches the query in bold.
function pickRow(item, query, id) {
  const row = document.createElement("div");
  row.className = "pick-row";
  row.id = id;
  row.setAttribute("role", "option");
  row.innerHTML = `${item.icon}<span class="pick-name"></span><span class="pick-side"></span>`;
  const name = row.querySelector(".pick-name");
  const at = query ? foldText(item.label).indexOf(foldText(query)) : -1;
  if (at < 0 || foldText(item.label).length !== item.label.length) {
    name.textContent = item.label;
  } else {
    const hit = document.createElement("b");
    hit.textContent = item.label.slice(at, at + query.length);
    name.append(item.label.slice(0, at), hit, item.label.slice(at + query.length));
  }
  row.querySelector(".pick-side").textContent = item.side || "";
  if (item.indent) row.classList.add(`indent-${item.indent}`);
  if (item.more) {
    const more = document.createElement("button");
    more.type = "button";
    more.className = "pick-more";
    more.tabIndex = -1;
    more.title = "Pick a Section";
    more.setAttribute("aria-label", `Pick a section of ${item.label}`);
    more.innerHTML = SECTION_CHEVRON;
    // The field keeps the focus, and with it a phone its keyboard.
    more.addEventListener("mousedown", (e) => e.preventDefault());
    more.addEventListener("click", (e) => {
      e.stopPropagation();
      item.more();
    });
    row.appendChild(more);
  }
  return row;
}

// A line of a list that is no choice.
function pickLine(className, text) {
  const line = document.createElement("div");
  line.className = className;
  line.textContent = text;
  return line;
}

function noteRow(note, run) {
  return {
    label: noteTitle(note),
    side: folderName(note.folderId),
    icon: ICONS.note,
    note,
    run: () => run(note),
  };
}

// "New note" at the end of a list: made in the folder of the open note and not
// opened, so the writing goes on where it was.
function newNoteRow(title, run) {
  const here = displayedNote();
  const folder =
    here && folderName(here.folderId) ? here.folderId : liveFolderId();
  return {
    label: `New note “${title}”`,
    side: folderName(folder),
    icon: ICONS.noteAdd,
    divider: true,
    run: () => {
      const folderId = folder || ensureLiveFolderId();
      const now = new Date().toISOString();
      const content = `# ${title}\n\n`;
      const note = {
        id: newId("n"),
        folderId,
        title: extractTitleFromContent(content),
        content,
        isEncrypted: !!state.encryptionKey,
        tags: [],
        pinned: false,
        createdAt: now,
        updatedAt: now,
      };
      state.notes.unshift(note);
      state.decryptedTitleCache.set(note.id, note.title);
      renderExplorer();
      requestSave();
      run(note);
    },
  };
}

// The sections of a note: in its order and stepped in by level, or those that match
// `query`, the best first.
function sectionRows(note, query, run) {
  const sections = noteSections(note);
  const highest = Math.min(...sections.map((s) => s.level));
  return sections
    .map((section) => ({ section, rank: matchRank(section.name, query) }))
    .filter((hit) => hit.rank >= 0)
    .sort((a, b) => a.rank - b.rank)
    .map(({ section }) => ({
      label: section.name,
      icon: "",
      indent: query ? 0 : Math.min(3, section.level - highest),
      note,
      section,
      run: () => run(note, section),
    }));
}

// "road#mile": a # after a note's name asks for that note's sections. The note is the
// one that was picked when the # was typed, or the first that fits, and stays the same
// while the rest is typed. A # that belongs to a title ("C# notes") finds that title
// first. `uses` as in findNotes.
function sectionAsker(uses = () => []) {
  let last = { query: "", note: null }; // what was picked, before this letter
  let held = null; // { head, note } from the # on
  return {
    picked: (query, note) => (last = { query, note }),
    hold: (head, note) => (held = { head, note }),
    reset: () => {
      last = { query: "", note: null };
      held = null;
    },
    // { note, query } once sections are asked for, otherwise null.
    read(query) {
      if (held && !query.startsWith(held.head + "#")) held = null;
      const at = query.lastIndexOf("#");
      if (!held && at > 0 && !findNotes(query, 1).length) {
        const head = query.slice(0, at);
        const name = head.trim();
        const note =
          (last.query === name && last.note) || findNotes(name, 1, uses())[0];
        if (note) held = { head, note };
      }
      return (
        held && { note: held.note, query: query.slice(held.head.length + 1).trim() }
      );
    },
  };
}

// In place of rows, when none of a note's sections can be shown.
function noSections({ note }) {
  const none = !noteSections(note).length;
  return pickLine("empty-state", none ? "No headings in this note" : "Nothing matches");
}

// Puts a link to `note`, or to a section of it, where the cursor is, over the selected
// words if there are any.
function linkNoteHere(note, section) {
  const textarea = document.getElementById("markdown-textarea");
  const { selectionStart: start, selectionEnd: end, value } = textarea;
  const words = value.slice(start, end);
  editText(textarea, noteLinkMarkdown(note, section, words), start, end);
}

// ─── The list at the cursor
// Typing [[ and a few letters. Nothing is picked before a letter is typed, so Enter
// after a bare [[ is still a new line, and code never opens it.
let closeNoteList = () => {};

// Where a position in the textarea is on the screen: a hidden copy of the textarea
// with the same text and type, measured at that character.
function caretPoint(textarea, position) {
  const style = getComputedStyle(textarea);
  const copy = document.createElement("div");
  [
    "fontFamily", "fontSize", "fontWeight", "lineHeight", "letterSpacing",
    "paddingTop", "paddingRight", "paddingBottom", "paddingLeft",
    "borderTopWidth", "borderRightWidth", "borderBottomWidth", "borderLeftWidth",
    "tabSize", "textIndent", "overflowWrap", "wordBreak",
  ].forEach((name) => (copy.style[name] = style[name]));
  copy.className = "caret-copy";
  copy.style.width = textarea.clientWidth + "px";
  copy.textContent = textarea.value.slice(0, position);
  const mark = document.createElement("span");
  mark.textContent = "\u200b";
  copy.appendChild(mark);
  document.body.appendChild(copy);
  const box = textarea.getBoundingClientRect();
  const point = {
    x: box.left + mark.offsetLeft - textarea.scrollLeft,
    y: box.top + mark.offsetTop - textarea.scrollTop,
    height: mark.offsetHeight,
  };
  copy.remove();
  return point;
}

function initNoteList() {
  const textarea = document.getElementById("markdown-textarea");
  const list = document.getElementById("note-list");
  if (!textarea || !list) return;
  let from = -1; // where the [[ starts, while the list is open
  let dismissed = -1; // the [[ whose list was closed with Escape
  let items = [];
  let picked = -1;
  let query = "";
  const asker = sectionAsker();

  const isOpen = () => from >= 0;
  closeNoteList = () => {
    from = -1;
    items = [];
    asker.reset();
    list.classList.add("hidden");
    textarea.removeAttribute("aria-activedescendant");
  };

  function select(i) {
    picked = i;
    list.querySelectorAll(".pick-row").forEach((row, n) => {
      row.classList.toggle("selected", n === i);
      row.setAttribute("aria-selected", String(n === i));
      if (n === i) row.scrollIntoView({ block: "nearest" });
    });
    const { note, section } = items[i] || {};
    if (!section) asker.picked(query, note);
    // It keeps its place, so the list does not change size from row to row.
    const hint = list.querySelector(".pick-hint");
    if (hint) hint.classList.toggle("is-off", !note || !noteSections(note).length);
    if (i < 0) textarea.removeAttribute("aria-activedescendant");
    else textarea.setAttribute("aria-activedescendant", `note-list-${i}`);
  }

  function choose(i) {
    const item = items[i];
    if (!item) return;
    // The link replaces the [[ and what was typed after it.
    textarea.setSelectionRange(from, textarea.selectionEnd);
    closeNoteList();
    item.run();
  }

  // The link must not take "[[road" for words to keep, so it is made without them.
  const put = (note, section) =>
    editText(
      textarea,
      noteLinkMarkdown(note, section),
      textarea.selectionStart,
      textarea.selectionEnd,
    );

  function place() {
    const point = caretPoint(textarea, from);
    const vv = window.visualViewport;
    const top = vv ? vv.offsetTop : 0;
    const bottom = top + (vv ? vv.height : window.innerHeight);
    const gap = 6;
    const height = list.offsetHeight;
    const below = point.y + point.height + gap;
    const y =
      below + height <= bottom - gap
        ? below
        : Math.max(top + gap, point.y - height - gap);
    const x = Math.min(point.x, window.innerWidth - list.offsetWidth - gap);
    list.style.left = toRem(Math.max(gap, x));
    list.style.top = toRem(y);
  }

  function update() {
    const end = textarea.selectionEnd;
    const before = textarea.value.slice(0, end);
    const typed =
      textarea.selectionStart === end &&
      /\[\[([^\s[\]\n][^[\]\n]{0,119})?$/.exec(before);
    const start = typed ? typed.index : -1;
    if (start !== dismissed) dismissed = -1;
    const inCode =
      typed && (before.match(/^\s*(```|~~~)/gm) || []).length % 2 === 1;
    if (!typed || inCode || dismissed === start) {
      if (isOpen()) closeNoteList();
      return;
    }
    query = (typed[1] || "").trim();
    from = start;
    const asked = asker.read(query);
    if (asked) {
      items = sectionRows(asked.note, asked.query, put);
    } else {
      items = findNotes(query, 6).map((n) => noteRow(n, put));
      if (query) items.push(newNoteRow(query, put));
      if (!items.length) {
        closeNoteList();
        return;
      }
    }
    list.innerHTML = "";
    if (asked) {
      list.appendChild(pickLine("pick-group", noteTitle(asked.note)));
      if (!items.length) list.appendChild(noSections(asked));
    }
    items.forEach((item, i) => {
      const row = pickRow(item, asked ? asked.query : query, `note-list-${i}`);
      if (item.divider && i) row.classList.add("divided");
      row.addEventListener("click", (e) => {
        e.stopPropagation();
        choose(i);
      });
      list.appendChild(row);
    });
    if (query && items.some((i) => i.note && !i.section && noteSections(i.note).length)) {
      const hint = pickLine("pick-hint", "");
      hint.innerHTML = "Type <b>#</b> to pick one of its sections";
      list.appendChild(hint);
    }
    list.classList.remove("hidden");
    list.scrollTop = 0;
    select(query && items.length ? 0 : -1);
    place();
  }

  textarea.addEventListener("input", update);
  textarea.addEventListener("scroll", () => isOpen() && place());
  textarea.addEventListener("blur", closeNoteList);
  // A click on a row must not take the focus, and with it the keyboard, away.
  list.addEventListener("pointerdown", (e) => e.preventDefault());
  list.addEventListener("mousedown", (e) => e.preventDefault());
  document.addEventListener("click", () => isOpen() && closeNoteList());
  textarea.addEventListener("keydown", (e) => {
    if (!isOpen() || e.isComposing) return;
    const step = { ArrowDown: 1, ArrowUp: -1 }[e.key];
    if (step && items.length) {
      e.preventDefault();
      const next = picked < 0 && step < 0 ? items.length - 1 : picked + step;
      select((next + items.length) % items.length);
    } else if ((e.key === "Enter" || e.key === "Tab") && picked >= 0) {
      e.preventDefault();
      choose(picked);
    } else if (e.key === "Escape") {
      e.preventDefault();
      e.stopPropagation();
      dismissed = from;
      closeNoteList();
    } else if (/^(ArrowLeft|ArrowRight|Home|End|PageUp|PageDown)$/.test(e.key)) {
      closeNoteList();
    }
  });
}

// ─── THE COMMAND PALETTE ───────────────────────────
// Ctrl+K (⌘K on a Mac): one field for a note, a command or a web address. The Link
// entry of the editor's menu opens the same field for links only, on a phone as a
// sheet from the bottom.
const IS_MAC = /mac|iphone|ipad/i.test(navigator.platform);
const PALETTE_KEY_STORE = "lucid-palette-key";
const PALETTE_KEY_DEFAULT = {
  ctrl: !IS_MAC,
  meta: IS_MAC,
  alt: false,
  shift: false,
  key: "k",
};
let paletteKey = PALETTE_KEY_DEFAULT;

// { ctrl, meta, alt, shift, key } as the keys are written on this kind of computer.
function keyLabel(k) {
  const name = k.key.length === 1 ? k.key.toUpperCase() : k.key;
  if (IS_MAC)
    return (
      (k.ctrl ? "⌃" : "") +
      (k.alt ? "⌥" : "") +
      (k.shift ? "⇧" : "") +
      (k.meta ? "⌘" : "") +
      name
    );
  return [k.ctrl && "Ctrl", k.meta && "Win", k.alt && "Alt", k.shift && "Shift", name]
    .filter(Boolean)
    .join("+");
}

const appKeyLabel = (key) => keyLabel({ ctrl: !IS_MAC, meta: IS_MAC, key });

function pressedKey(e) {
  // With Alt held a Mac reports the character it would type (˚ for K), so the name
  // is taken from the key itself.
  const plain = /^(Key|Digit)(.)$/.exec(e.code || "");
  const key = e.altKey && plain ? plain[2].toLowerCase() : e.key;
  return {
    ctrl: e.ctrlKey,
    meta: e.metaKey,
    alt: e.altKey,
    shift: e.shiftKey,
    key: key.length === 1 ? key.toLowerCase() : key,
  };
}

function isPaletteKey(e) {
  if (!e.key) return false;
  const k = pressedKey(e);
  return ["ctrl", "meta", "alt", "shift", "key"].every(
    (part) => k[part] === paletteKey[part],
  );
}

// Why a key cannot be the palette's, or "" when it can.
const TAKEN_KEYS = {
  b: "Bold", i: "Italic", u: "Underline", s: "Save",
  c: "Copy", v: "Paste", x: "Cut", a: "Select All", z: "Undo", y: "Redo",
};
function keyRefusal(k) {
  const functionKey = /^F([1-9]|1[0-9]|2[0-4])$/.test(k.key);
  if (!functionKey && k.key.length !== 1)
    return "Use a letter, a digit or an F key.";
  if (!functionKey && !k.ctrl && !k.meta)
    return `Add ${IS_MAC ? "⌘ or ⌃" : "Ctrl"}, or the key could not be used for writing.`;
  if (!IS_MAC && k.ctrl && k.alt)
    return "Ctrl+Alt is AltGr on many keyboards, which types characters.";
  const taken = !k.alt && (IS_MAC ? k.meta : k.ctrl) && TAKEN_KEYS[k.key];
  if (taken && (!k.shift || k.key === "z"))
    return `${keyLabel(k)} is already ${k.shift ? "Redo" : taken}.`;
  return "";
}

function loadPaletteKey() {
  try {
    const k = JSON.parse(localStorage.getItem(PALETTE_KEY_STORE));
    if (k && typeof k.key === "string" && !keyRefusal(k)) paletteKey = k;
  } catch (e) {
    // Unreadable: the default stays.
  }
  showPaletteKey();
}

// The footer's button carries the key in its tooltip, whichever key is set.
function showPaletteKey() {
  const btn = document.getElementById("btn-palette");
  if (!btn) return;
  const label = `Command Palette (${keyLabel(paletteKey)})`;
  btn.title = label;
  btn.setAttribute("aria-label", label);
}

// "lucid.app/x" as well as "https://…"; anything else is not a web address.
function webAddress(text) {
  if (/^(https?:\/\/|mailto:)\S+$/i.test(text)) return text;
  if (/^[\w-]+(\.[\w-]+)*\.[a-z]{2,}(:\d+)?([/?#]\S*)?$/i.test(text))
    return `https://${text}`;
  return "";
}

function linkAddressHere(address, shown) {
  const textarea = document.getElementById("markdown-textarea");
  const { selectionStart: start, selectionEnd: end, value } = textarea;
  const words = value.slice(start, end) || shown;
  const href = address.replace(/[()\s<>]/g, encodeURIComponent)
    .replace(/\(/g, "%28")
    .replace(/\)/g, "%29");
  if (!editText(textarea, `[${words}](${href})`, start, end)) return;
  // Without selected words the address stands in for them, selected, so the next
  // letter typed replaces it.
  if (start === end)
    textarea.setSelectionRange(start + 1, start + 1 + words.length);
}

function pressButton(id) {
  const btn = document.getElementById(id);
  if (btn) btn.click();
}

function lucidCommands() {
  const note = displayedNote();
  const live = note && !note.trashed && !note.tampered ? note : null;
  const svg = (id) => {
    const icon = document.querySelector(`#${id} svg`);
    return icon ? icon.outerHTML : ICONS.keyboard;
  };
  const button = (label, id) => ({
    label,
    icon: svg(id),
    run: () => pressButton(id),
  });
  return [
    { ...button("New Note", "btn-new-note"), icon: ICONS.noteAdd },
    button("New Folder", "btn-new-folder"),
    button("Search Notes", "btn-toggle-search"),
    button("Show the Editor", "tab-mode-editor"),
    button("Show the Split View", "tab-mode-split"),
    button("Show the Preview", "tab-mode-preview"),
    ...(live
      ? downloadMenuItems(live).map((d) => ({
          label: `Download as ${d.label}`,
          icon: d.icon,
          run: d.action,
        }))
      : []),
    button("Lock the Vault", "btn-lock-vault"),
    {
      label: "Change This Shortcut",
      side: keyLabel(paletteKey),
      icon: ICONS.keyboard,
      run: openShortcutDialog,
    },
  ];
}

let closePalette = () => {};
let openPalette = () => {};

function initPalette() {
  const palette = document.getElementById("palette");
  const input = document.getElementById("palette-input");
  const list = document.getElementById("palette-list");
  const foot = document.getElementById("palette-foot");
  if (!palette || !input || !list || !foot) return;
  loadPaletteKey();

  let linkOnly = false;
  let rows = []; // the items on screen, in order, without their group names
  let picked = 0;
  let releaseFocus = null;
  const asker = sectionAsker(recentUses);
  const isOpen = () => !palette.classList.contains("hidden");

  // "Recently used": the last notes opened and commands run, as far as they can be
  // used right now. Not the open note, a deleted one, or formatting with no editor on
  // screen.
  const RECENT_SHOWN = 5;
  const RECENT_ENOUGH = 3;
  function recentRows(uses, commands, open) {
    const notes = new Map(
      findNotes("", state.notes.length).map((n) => [noteUse(n.id), n]),
    );
    return uses
      .map((use) =>
        notes.has(use)
          ? noteRow(notes.get(use), open)
          : commands.find((c) => c.use === use),
      )
      .filter(Boolean)
      .slice(0, RECENT_SHOWN);
  }

  function groups(query) {
    const writable = editorWritable();
    const address = writable && webAddress(query);
    // "https://…" can only be an address. "plan.md" may be one too, but is more
    // likely a note's name, so the notes come first.
    const surely = address && /^(https?:|mailto:|www\.)/i.test(query);
    const webLink = address
      ? [
          {
            label: query,
            side: "Web link",
            icon: ICONS.link,
            run: () => linkAddressHere(address, query),
          },
        ]
      : [];
    const out = [];
    const add = (name, items) => items.length && out.push({ name, items });
    const open = (n, section) => followNoteLink(n.id, section && section.key);
    const asked = !surely && asker.read(query);
    if (asked) {
      const items = sectionRows(asked.note, asked.query, linkOnly ? linkNoteHere : open);
      if (linkOnly && !asked.query && items.length) {
        items[0].divider = true;
        items.unshift({
          label: "The whole note",
          icon: "",
          note: asked.note,
          run: () => linkNoteHere(asked.note),
        });
      }
      out.push({
        name: noteTitle(asked.note),
        items,
        query: asked.query,
        none: items.length ? null : noSections(asked),
      });
      add("At the cursor", webLink);
      return out;
    }
    if (surely) add("At the cursor", webLink);

    if (linkOnly) {
      // The chevron at a row's end asks for its sections, as typing the # does.
      const withSections = (row) =>
        noteSections(row.note).length
          ? { ...row, more: () => askSections(row.note) }
          : row;
      add(
        query ? "Notes" : "Last changed",
        findNotes(query, 8).map((n) => withSections(noteRow(n, linkNoteHere))),
      );
      if (!surely) add("At the cursor", webLink);
      if (query && !surely) add("", [newNoteRow(query, linkNoteHere)]);
      return out;
    }

    const formatting = writable
      ? editorMenuItems()
          .filter((i) => i.label && !/^(Cut|Copy|Paste)$/.test(i.label))
          .map((i) => ({
            label: i.label === "Link" ? "Link…" : i.label,
            icon: i.icon,
            side: i.keys ? appKeyLabel(i.keys) : "",
            use: commandUse(i.label),
            run: i.action,
          }))
      : [];
    // Not remembered: what the first list always shows, and Lock, which would be on
    // top after every unlock, one Enter away.
    const lucid = lucidCommands().map((i) =>
      /^(New Note|Change This Shortcut|Lock the Vault)$/.test(i.label)
        ? i
        : { ...i, use: commandUse(i.label) },
    );
    const uses = recentUses();
    if (!query) {
      const recent = recentRows(uses, [...formatting, ...lucid], open);
      add("Recently used", recent);
      // Until there is some history: the last changed notes, and a few commands that
      // show what the palette does, one fewer once "Recently used" takes its own room,
      // so the whole list stays in view.
      if (recent.length < RECENT_ENOUGH) {
        const fresh = (i) =>
          !recent.some((r) => (i.note ? r.note === i.note : r.use === i.use));
        add(
          "Last changed",
          findNotes("", 8)
            .map((n) => noteRow(n, open))
            .filter(fresh)
            .slice(0, RECENT_ENOUGH - recent.length),
        );
        add(
          "At the cursor",
          formatting
            .filter((i) => /^(Bold|Italic|Table)$/.test(i.label) && fresh(i))
            .slice(0, recent.length ? 2 : 3),
        );
      }
      add(
        "LucID",
        lucid.filter((i) => /^(New Note|Change This Shortcut)$/.test(i.label)),
      );
      return out;
    }
    const matching = (items) =>
      items
        .map((item) => ({ item, rank: matchRank(item.label, query) }))
        .filter((hit) => hit.rank >= 0)
        .sort(
          (a, b) =>
            a.rank - b.rank || usePlace(uses, a.item.use) - usePlace(uses, b.item.use),
        )
        .map((hit) => hit.item);
    add("At the cursor", matching(formatting));
    add("LucID", matching(lucid));
    add("Notes", findNotes(query, 8, uses).map((n) => noteRow(n, open)));
    if (!surely) add("At the cursor", webLink);
    return out;
  }

  function select(i) {
    picked = i;
    list.querySelectorAll(".pick-row").forEach((row, n) => {
      row.classList.toggle("selected", n === i);
      row.setAttribute("aria-selected", String(n === i));
      if (n === i) row.scrollIntoView({ block: "nearest" });
    });
    if (rows[i]) input.setAttribute("aria-activedescendant", `palette-row-${i}`);
    else input.removeAttribute("aria-activedescendant");
    const { note, section } = rows[i] || {};
    if (!section) asker.picked(input.value.trim(), note);
  }

  function askSections(note) {
    asker.hold(noteTitle(note), note);
    input.value = `${noteTitle(note)}#`;
    render();
    input.focus();
  }

  function render() {
    const query = input.value.trim();
    list.innerHTML = "";
    rows = [];
    groups(query).forEach((group) => {
      if (group.name) {
        const name = document.createElement("div");
        name.className = "pick-group";
        name.textContent = group.name;
        list.appendChild(name);
      }
      if (group.none) list.appendChild(group.none);
      group.items.forEach((item) => {
        const i = rows.push(item) - 1;
        const row = pickRow(item, group.query ?? query, `palette-row-${i}`);
        if (item.divider && i) row.classList.add("divided");
        row.addEventListener("click", () => run(i, false));
        row.addEventListener("pointermove", () => i !== picked && select(i));
        list.appendChild(row);
      });
    });
    if (!list.children.length)
      list.appendChild(pickLine("empty-state", "Nothing matches"));
    select(0);
  }

  function run(i, linkIt) {
    const item = rows[i];
    if (!item) return;
    if (linkIt && !(item.note && editorWritable())) return;
    closePalette();
    if (item.use) rememberUse(item.use); // a command; a note counts as it opens
    if (linkIt) linkNoteHere(item.note, item.section);
    else item.run();
  }

  openPalette = (opts = {}) => {
    if (isOpen() || !state.encryptionKey) return;
    closeContextMenu();
    closeNoteList();
    if (closeServerPanelHook) closeServerPanelHook();
    linkOnly = !!opts.linkOnly;
    palette.classList.toggle("link-only", linkOnly);
    document.getElementById("palette-icon").innerHTML =
      ICONS[linkOnly ? "link" : "keyboard"];
    const what = linkOnly
      ? "A note’s name, or a web address"
      : "A note, a command, or a web address";
    palette.setAttribute("aria-label", linkOnly ? "Link" : "Command Palette");
    input.placeholder = what;
    input.setAttribute("aria-label", what);
    // Each key with what it does, set apart by space.
    const keys = linkOnly
      ? [["Enter", "Link Here"]]
      : [["Enter", "Run or Open"]];
    if (!linkOnly && editorWritable())
      keys.push([appKeyLabel("Enter"), "Link Here"]);
    keys.push(["#", "Sections of a Note"], ["Esc", "Close"]);
    foot.replaceChildren(
      ...keys.map(([key, does]) => {
        const item = document.createElement("span");
        const name = document.createElement("b");
        name.textContent = key;
        item.append(name, ` ${does}`);
        return item;
      }),
    );
    input.value = "";
    asker.reset();
    closeNoteCard();
    releaseFocus = trapFocus(palette);
    // Shown before it is filled: filling makes the browser settle the styles, and a
    // menu this was opened from has to leave in the same step (see closePalette).
    palette.classList.remove("hidden");
    render();
    input.focus();
  };

  closePalette = () => {
    if (!isOpen()) return;
    // The focus goes back first and the palette hides last. Moving the focus makes
    // the browser settle the styles, and a dialog this command opens has to be part
    // of the same step for the dimming to pass from one to the other.
    if (releaseFocus) releaseFocus();
    releaseFocus = null;
    asker.reset();
    // Opened from the editor's menu, whose row is gone by now: back to the writing.
    if (linkOnly && !isTouchPointer())
      document.getElementById("markdown-textarea").focus();
    palette.classList.add("hidden");
  };

  const button = document.getElementById("btn-palette");
  if (button) button.addEventListener("click", () => openPalette());
  input.addEventListener("input", render);
  palette.addEventListener("click", (e) => {
    if (e.target === palette) closePalette();
  });
  palette.addEventListener("keydown", (e) => {
    if (e.isComposing) return;
    const step = { ArrowDown: 1, ArrowUp: -1 }[e.key];
    if (step && rows.length) {
      e.preventDefault();
      select((picked + step + rows.length) % rows.length);
    } else if (e.key === "Enter") {
      e.preventDefault();
      e.stopPropagation();
      run(picked, IS_MAC ? e.metaKey : e.ctrlKey);
    } else if (e.key === "Escape") {
      e.preventDefault();
      e.stopPropagation();
      closePalette();
    }
  });

  document.addEventListener("keydown", (e) => {
    if (!isPaletteKey(e) || !state.encryptionKey) return;
    if (document.querySelector(".modal-backdrop:not(.hidden)")) return;
    e.preventDefault();
    if (isOpen()) closePalette();
    else if (!e.repeat) openPalette();
  });
}

// "Palette Shortcut": press the keys you want. What the browser or the system keeps
// for itself never arrives here, so it cannot be chosen by mistake. Kept per browser,
// like the theme, because a Mac and a PC want different keys.
function openShortcutDialog() {
  const modal = document.getElementById("modal-shortcut");
  const box = document.getElementById("shortcut-keys");
  const note = document.getElementById("shortcut-note");
  const save = document.getElementById("shortcut-btn-save");
  const cancel = document.getElementById("shortcut-btn-cancel");
  const reset = document.getElementById("shortcut-btn-reset");
  if (!modal || !box) return;
  document.getElementById("modal-shortcut-icon").innerHTML =
    ICONS.keyboard.replace("icon-svg", "modal-prompt-svg icon-svg");
  let chosen = paletteKey;

  function show(k, refusal) {
    box.textContent = keyLabel(k);
    note.textContent = refusal || "These keys reach LucID in this browser.";
    note.classList.toggle("is-refused", !!refusal);
    save.disabled = !!refusal;
    if (!refusal) chosen = k;
  }
  function close() {
    modal.classList.add("hidden");
    box.removeEventListener("keydown", onKeys);
    modal.removeEventListener("keydown", onEscape);
    save.onclick = cancel.onclick = reset.onclick = null;
    releaseFocus();
  }
  function onKeys(e) {
    if (e.key === "Tab" || e.key === "Escape") return;
    if (/^(Control|Shift|Alt|AltGraph|Meta|Dead|Process)$/.test(e.key)) return;
    e.preventDefault();
    e.stopPropagation();
    const k = pressedKey(e);
    show(k, keyRefusal(k));
  }
  function onEscape(e) {
    if (e.key !== "Escape") return;
    e.preventDefault();
    e.stopPropagation();
    close();
  }

  show(paletteKey, "");
  note.textContent = "Press the keys you want.";
  reset.textContent = `Back to ${keyLabel(PALETTE_KEY_DEFAULT)}`;
  modal.classList.remove("hidden");
  const releaseFocus = trapFocus(modal);
  box.addEventListener("keydown", onKeys);
  modal.addEventListener("keydown", onEscape);
  cancel.onclick = close;
  save.onclick = () => {
    paletteKey = chosen;
    localStorage.setItem(PALETTE_KEY_STORE, JSON.stringify(chosen));
    showPaletteKey();
    close();
  };
  reset.onclick = () => {
    paletteKey = PALETTE_KEY_DEFAULT;
    localStorage.removeItem(PALETTE_KEY_STORE);
    showPaletteKey();
    close();
  };
  box.focus();
}

// ─── EXPLORER MODE PILL TOGGLE (Folders / Tags / Pinned) ─
function initExplorerModeToggle() {
  const pinBtn = document.getElementById("btn-mode-pinned");
  if (pinBtn) pinBtn.innerHTML = ICONS[PIN_GLYPH];

  Object.entries(EXPLORER_MODES).forEach(([name, m]) => {
    const btn = document.getElementById(m.btn);
    if (btn)
      btn.addEventListener("click", () => {
        state.explorerMode = name;
        renderExplorer();
      });
  });

  renderExplorer();
}
// ─── THE VISIBLE AREA (touch screens) ─────
// What a phone leaves visible: the screen down to the top of its on-screen
// keyboard and the keyboard's suggestion bar. iOS reports it only through
// visualViewport, because its page keeps its full height under the keyboard;
// Android shrinks the page as well (interactive-widget=resizes-content) and
// reports the same. Overlays on a touch screen live inside it (styles.css, THE
// VISIBLE AREA): --vv-top and --vv-height are that area in the page, --vv-bottom
// what lies under it. A desktop never sets them.
function initVisibleArea() {
  const vv = window.visualViewport;
  if (!vv) return;
  const root = document.documentElement;
  const touch = window.matchMedia(TOUCH_MQ);
  const apply = () => {
    if (!touch.matches) return;
    const under = Math.max(0, root.clientHeight - vv.offsetTop - vv.height);
    root.style.setProperty("--vv-top", toRem(vv.offsetTop));
    root.style.setProperty("--vv-height", toRem(vv.height));
    root.style.setProperty("--vv-bottom", toRem(under));
    requestAnimationFrame(keepFieldInView);
  };
  vv.addEventListener("resize", apply);
  vv.addEventListener("scroll", apply);
  touch.addEventListener("change", apply);
  document.addEventListener("focusin", () => requestAnimationFrame(keepFieldInView));
  // An open menu that shows there is more (fitMoreCue) is measured again for
  // its new room once the keyboard has come or gone. After apply, so the sheet
  // already has the new room when it is measured.
  vv.addEventListener("resize", () => {
    const menu = document.getElementById("tree-context-menu");
    if (menu && menu.dataset.moreCue && !menu.classList.contains("hidden"))
      requestAnimationFrame(() => fitMoreCue(menu));
  });
  apply();
}

// A focused field in an overlay stays in the visible area: its overlay scrolls
// (never the page). On the lock screen the field's main button comes into view
// with it (Unlock under the passphrase, Find Backups under the storage fields);
// in a sheet that row stays pinned along the bottom (styles.css), so the field
// is kept above it. Touch screens only.
function keepFieldInView() {
  const field = document.activeElement;
  if (!field || !field.matches || !field.matches("input, textarea")) return;
  if (!isTouchPointer()) return;
  const box = field.closest(".modal-card, .server-panel, .lock-screen");
  if (!box) return;
  // What scrolls: the overlay itself, or a view inside it that scrolls on its
  // own (the storage form in a tablet's floating cloud panel).
  let scroller = field.parentElement;
  while (scroller && scroller !== box) {
    const oy = getComputedStyle(scroller).overflowY;
    if ((oy === "auto" || oy === "scroll") && scroller.scrollHeight > scroller.clientHeight) break;
    scroller = scroller.parentElement;
  }
  if (!scroller) scroller = box;
  const vv = window.visualViewport;
  const margin = 8;
  const pinned = box.querySelector(".modal-actions");
  const isPinned = pinned && getComputedStyle(pinned).position === "sticky";
  const form = field.closest("form");
  const main = isPinned
    ? null
    : (form && form.querySelector('button[type="submit"]')) ||
      (field.closest(".lock-card") && document.getElementById("lock-unlock-btn"));
  // Measured again after each step: a pinned row settles into place only after
  // the scroll that moves it, so one step can land short of it.
  for (let step = 0; step < 3; step++) {
    const area = scroller.getBoundingClientRect();
    const top = Math.max(vv ? vv.offsetTop : 0, area.top) + margin;
    let bottom = Math.min(vv ? vv.offsetTop + vv.height : window.innerHeight, area.bottom) - margin;
    if (isPinned) bottom = Math.min(bottom, pinned.getBoundingClientRect().top - margin);
    const f = field.getBoundingClientRect();
    let want = f.bottom;
    if (main && main.getClientRects().length) want = Math.max(want, main.getBoundingClientRect().bottom);
    let delta = want > bottom ? want - bottom : 0;
    if (f.top - delta < top) delta = f.top - top; // the field itself comes first
    if (Math.abs(delta) <= 0.5) break;
    const before = scroller.scrollTop;
    scroller.scrollTop += delta;
    if (scroller.scrollTop === before) break; // at the end of its scroll
  }
}

// ─── PHONE AND TABLET: DRAWERS, SHEETS, THE NOTE MENU ─────
// Touch screens only (COMPACT_MQ, INSPECTOR_DRAWER_MQ): a desktop browser never
// matches them, whatever its width. The desktop wiring stays the one source of
// each pane's state: .collapsed on the pane, .hidden on its docked expand button.
// In the drawer layouts (styles.css, PHONE AND TABLET) those same classes mean
// "drawer closed", so this adds only what a drawer needs: a closed start, a scrim
// and Escape that close it, a close once a note is picked, focus that follows it,
// and touch ways into the menus a right-click opens elsewhere.
function initPhoneLayout() {
  const left = document.getElementById("sidebar-left");
  const right = document.getElementById("sidebar-right");
  const expandLeft = document.getElementById("btn-expand-left");
  const collapseLeft = document.getElementById("btn-toggle-left");
  const expandRight = document.getElementById("btn-expand-right");
  const collapseRight = document.getElementById("btn-toggle-right");
  if (!left || !right || !expandLeft || !collapseLeft || !expandRight || !collapseRight)
    return;

  const compact = window.matchMedia(COMPACT_MQ);
  const inspectorDrawer = window.matchMedia(INSPECTOR_DRAWER_MQ);
  const touch = window.matchMedia(TOUCH_MQ);
  const leftIsDrawer = () => compact.matches;
  const rightIsDrawer = () => inspectorDrawer.matches;
  const leftOpen = () => !left.classList.contains("collapsed");
  const rightOpen = () => !right.classList.contains("collapsed");

  // The same two class changes the desktop buttons make. Not a synthetic click:
  // that would also reach the document's close-on-click-elsewhere handlers.
  const setLeft = (open) => {
    left.classList.toggle("collapsed", !open);
    expandLeft.classList.toggle("hidden", open);
  };
  const setRight = (open) => {
    right.classList.toggle("collapsed", !open);
    expandRight.classList.toggle("hidden", open);
  };

  // A phone held sideways (styles.css, FOOTER FOLD): the footer folds into the
  // Trash row and its chevron raises it over the tree. It folds again whenever
  // the drawer closes, however it closed, so the drawer always opens on the tree.
  const footerFold = document.getElementById("btn-footer-fold");
  const setFooterOpen = (open) => {
    left.classList.toggle("footer-open", open);
    if (!footerFold) return;
    const label = open ? "Hide Settings and Status" : "Show Settings and Status";
    footerFold.setAttribute("aria-expanded", String(open));
    footerFold.setAttribute("aria-label", label);
    footerFold.title = label;
  };
  if (footerFold) {
    footerFold.addEventListener("click", () =>
      setFooterOpen(!left.classList.contains("footer-open")),
    );
  }
  new MutationObserver(() => {
    if (left.classList.contains("collapsed") && left.classList.contains("footer-open"))
      setFooterOpen(false);
  }).observe(left, { attributes: true, attributeFilter: ["class"] });
  // Below 25rem the Inspector's bar button gives way (styles.css sets this flag
  // in the same rule) and the Inspector opens from the note's "..." menu, so
  // that is where focus goes back to as its drawer closes.
  const topBar = document.querySelector(".center-pane > .top-bar");
  const inspectorInMenu = () =>
    !!topBar &&
    getComputedStyle(topBar).getPropertyValue("--inspector-in-menu").trim() === "1";
  const rightReturn = () =>
    (inspectorInMenu() && document.getElementById("btn-note-actions")) || expandRight;

  // A drawer starts closed: a phone opens on the note. Whatever the wide layout
  // had comes back when the screen widens again (a tablet turned), because it
  // was remembered on the way in.
  let wideLeftOpen = leftOpen();
  let wideRightOpen = rightOpen();
  const applyLeftLayout = () => {
    if (leftIsDrawer()) {
      wideLeftOpen = leftOpen();
      setLeft(false);
    } else setLeft(wideLeftOpen);
  };
  const applyRightLayout = () => {
    if (rightIsDrawer()) {
      wideRightOpen = rightOpen();
      setRight(false);
    } else setRight(wideRightOpen);
  };
  if (leftIsDrawer()) applyLeftLayout();
  if (rightIsDrawer()) applyRightLayout();
  compact.addEventListener("change", applyLeftLayout);
  inspectorDrawer.addEventListener("change", applyRightLayout);

  // The rows' "..." buttons exist only on a touch screen: a device that switches
  // its pointer (a tablet given a mouse) gets its rows built again to match.
  touch.addEventListener("change", () => {
    const app = document.getElementById("app");
    if (app && !app.classList.contains("hidden")) renderAll();
  });

  // Focus goes into a drawer as it opens and back to its button as it closes.
  expandLeft.addEventListener("click", () => {
    if (leftIsDrawer()) collapseLeft.focus({ preventScroll: true });
  });
  collapseLeft.addEventListener("click", () => {
    if (leftIsDrawer()) expandLeft.focus({ preventScroll: true });
  });
  expandRight.addEventListener("click", () => {
    if (rightIsDrawer()) collapseRight.focus({ preventScroll: true });
  });
  collapseRight.addEventListener("click", () => {
    if (rightIsDrawer()) rightReturn().focus({ preventScroll: true });
  });

  const closeDrawers = () => {
    let back = null;
    if (rightIsDrawer() && rightOpen()) {
      setRight(false);
      back = rightReturn();
    }
    if (leftIsDrawer() && leftOpen()) {
      setLeft(false);
      back = expandLeft;
    }
    if (back) back.focus({ preventScroll: true });
  };
  const paneScrim = document.getElementById("pane-scrim");
  if (paneScrim)
    paneScrim.addEventListener("click", (e) => {
      e.stopPropagation(); // a dismissal, not a click on whatever lies beneath
      closeDrawers();
    });
  const menuScrim = document.getElementById("menu-scrim");
  if (menuScrim)
    menuScrim.addEventListener("click", (e) => {
      e.stopPropagation();
      closeContextMenu();
      if (closeServerPanelHook) closeServerPanelHook();
    });

  // A touch screen with a keyboard (a tablet): Escape closes the topmost thing, a
  // sheet, then a badge's panel (cloud or server) as a sheet, then a drawer. Dialogs and the search
  // field handle their own Escape first. Nothing here acts on a desktop.
  document.addEventListener("keydown", (e) => {
    if (e.key !== "Escape" || e.defaultPrevented) return;
    if (!leftIsDrawer() && !rightIsDrawer()) return;
    const lock = document.getElementById("lock-screen");
    if (lock && !lock.classList.contains("hidden")) return;
    if (document.querySelector(".modal-backdrop:not(.hidden)")) return;
    const menu = document.getElementById("tree-context-menu");
    if (menu && menu.classList.contains("as-sheet") && !menu.classList.contains("hidden")) {
      closeContextMenu();
      return;
    }
    const panel = document.getElementById("server-panel");
    if (panel && panel.classList.contains("as-sheet") && !panel.classList.contains("hidden")) {
      if (closeServerPanelHook) closeServerPanelHook();
      return;
    }
    if (e.target.closest && e.target.closest("#explorer-search")) return;
    closeDrawers();
  });

  // Picking a note (or making one) in the tree drawer shows it: the drawer gets
  // out of the way. Capture phase, because the rows stop their own clicks.
  left.addEventListener(
    "click",
    (e) => {
      if (!leftIsDrawer() || !leftOpen() || !e.target.closest) return;
      if (e.target.closest(".row-more")) return;
      const row = e.target.closest(".tree-note");
      const pickedNote =
        row && !(row.dataset.treeId || "").startsWith("trash-folder:");
      if (pickedNote || e.target.closest("#btn-new-note")) setLeft(false);
    },
    true,
  );
  // The same when a menu entry opens a different note (New Note in a folder's
  // menu, Restore Note in the trash): the drawer steps aside to show it.
  const menuEl = document.getElementById("tree-context-menu");
  if (menuEl)
    menuEl.addEventListener(
      "click",
      () => {
        const before = state.activeNoteId;
        setTimeout(() => {
          if (leftIsDrawer() && leftOpen() && state.activeNoteId !== before)
            setLeft(false);
        }, 0);
      },
      true,
    );
  // A heading picked in the inspector drawer is scrolled to: show it.
  right.addEventListener("click", (e) => {
    if (rightIsDrawer() && e.target.closest && e.target.closest(".toc-item"))
      setRight(false);
  });

  // A bottom sheet names what it acts on: the row a menu was opened from, or
  // the setting whose button opened it. Read by the next showTreeContextMenu;
  // cleared after this event either way, so it never lands on a later menu.
  const forgetTitleSoon = () =>
    setTimeout(() => {
      nextMenuTitle = "";
    }, 0);
  document.addEventListener(
    "contextmenu",
    (e) => {
      if (!isCompactLayout()) return;
      const row =
        e.target.closest && e.target.closest(".tree-note, .tree-folder-header");
      const name = row && row.querySelector(":scope > span:not([class])");
      nextMenuTitle = name ? name.textContent.trim() : "";
      forgetTitleSoon();
    },
    true,
  );
  document.addEventListener(
    "click",
    (e) => {
      if (!isCompactLayout()) return;
      const pref = e.target.closest && e.target.closest(".footer-pref-btn");
      if (!pref) return;
      nextMenuTitle = pref.getAttribute("aria-label") || "";
      forgetTitleSoon();
    },
    true,
  );

  // The editor's menu, for a finger: a phone never sends the right-click that
  // opens it on a desktop. Its button sends the editor that same event, so its
  // entries are the desktop's own and can never drift apart. Tapping the button
  // takes focus from the editor, but the editor keeps its selection, and every
  // entry focuses it again before it acts.
  const editorActions = document.getElementById("btn-editor-actions");
  const editor = document.getElementById("markdown-textarea");
  const openEditorMenu = (from) => {
    const r = from.getBoundingClientRect();
    editor.dispatchEvent(
      new MouseEvent("contextmenu", {
        bubbles: true,
        cancelable: true,
        clientX: r.left,
        clientY: r.bottom,
      }),
    );
  };
  if (editorActions && editor)
    editorActions.addEventListener("click", (e) => {
      e.stopPropagation();
      openEditorMenu(editorActions);
    });

  // The open note's own menu, in the top bar wherever the tree is a drawer: what
  // its row's right-click offers. A previewed trashed note offers what its trash
  // row offers instead. Focus mode is not offered: it is for desktops only (its
  // bar button is hidden on every touch screen, styles.css).
  const noteActions = document.getElementById("btn-note-actions");
  if (noteActions)
    noteActions.addEventListener("click", (e) => {
      e.stopPropagation();
      const trashed = state.trashPreviewId
        ? state.notes.find((n) => n.id === state.trashPreviewId && n.trashed)
        : null;
      const live = state.notes.find(
        (n) => n.id === state.activeNoteId && !n.trashed,
      );
      const note = trashed || live;
      let items;
      if (trashed)
        // The same two entries as the trashed note's row (renderTrashPanel).
        items = [
          {
            label: "Restore Note",
            icon: ICONS.note,
            action: () => restoreNote(trashed),
          },
          { divider: true },
          {
            label: "Delete Permanently",
            icon: ICONS.trash,
            danger: true,
            action: () => permaDeleteNote(trashed),
          },
        ];
      else if (live) items = noteContextItems(live);
      else
        items = [
          {
            label: "New Note",
            icon: ICONS.noteAdd,
            action: () => createNoteInFolder(ensureLiveFolderId()),
          },
        ];
      // What a narrow phone's bar has no room for (styles.css hides it there)
      // opens from here, first: the Inspector, wherever its button would show,
      // then the editor's own menu, wherever the editor shows.
      const lead = [];
      if (
        inspectorInMenu() &&
        !expandRight.classList.contains("hidden") &&
        !document.body.classList.contains("focus-mode")
      )
        lead.push({
          label: "Inspector",
          icon: expandRight.querySelector("svg").outerHTML,
          action: () => {
            setRight(true);
            if (rightIsDrawer()) collapseRight.focus({ preventScroll: true });
          },
        });
      const split = document.getElementById("editor-split");
      if (
        live &&
        !trashed &&
        editorActions &&
        editor &&
        split &&
        !split.classList.contains("mode-preview") &&
        getComputedStyle(editorActions).display === "none"
      )
        lead.push({
          label: "Editor Actions",
          icon: ICONS.text,
          action: () => openEditorMenu(noteActions),
        });
      if (lead.length) items.unshift(...lead, { divider: true });
      nextMenuTitle = note
        ? state.decryptedTitleCache.get(note.id) || note.title || "Untitled Note"
        : "";
      const r = noteActions.getBoundingClientRect();
      showTreeContextMenu(r.left, r.bottom, items);
    });

  // Empty Trash, for a finger: the same confirm and the same emptying as the
  // trash row's right-click menu, then the row's own toggle retires the panel.
  const emptyBtn = document.getElementById("btn-trash-empty");
  const trashRow = document.getElementById("btn-mode-trash");
  if (emptyBtn && trashRow)
    emptyBtn.addEventListener("click", async (e) => {
      e.stopPropagation();
      if (await emptyTrash()) trashRow.click();
    });

  // The split divider, for a finger: its drag (initSplitHandle) listens for the
  // mouse only. A touch on it is handed over as the mouse events that drag
  // expects, so it moves exactly as it does under a mouse. That drag puts the
  // divider where the pointer is; a finger grabs it up to half a --tap-target
  // beside the line, so the hand-over keeps that offset and the divider moves
  // with the finger instead of jumping under it.
  const splitHandle = document.getElementById("split-handle");
  if (splitHandle)
    splitHandle.addEventListener("pointerdown", (e) => {
      if (e.pointerType === "mouse" || !e.isPrimary) return;
      e.preventDefault();
      const line = splitHandle.getBoundingClientRect();
      const dx = e.clientX - (line.left + line.width / 2);
      const dy = e.clientY - (line.top + line.height / 2);
      const relay = (target, type, p) =>
        target.dispatchEvent(
          new MouseEvent(type, {
            bubbles: true,
            cancelable: true,
            clientX: p.clientX - dx,
            clientY: p.clientY - dy,
          }),
        );
      relay(splitHandle, "mousedown", e);
      const move = (p) => {
        if (p.pointerId === e.pointerId) relay(window, "mousemove", p);
      };
      const end = (p) => {
        if (p.pointerId !== e.pointerId) return;
        relay(window, "mouseup", p);
        window.removeEventListener("pointermove", move);
        window.removeEventListener("pointerup", end);
        window.removeEventListener("pointercancel", end);
      };
      window.addEventListener("pointermove", move);
      window.addEventListener("pointerup", end);
      window.addEventListener("pointercancel", end);
    });

  // The lock card's status line is one line, cut short when long, with the whole
  // message in its tooltip (setLockStatus): a touch screen shows no tooltip.
  // There, a tap on a line that is cut lays the whole message over the card's
  // fields, the way the restore view lies over them, so the card keeps its size.
  // A tap on the message, or the next status, takes it away.
  const lockStatus = document.getElementById("lock-status");
  const lockStatusText = document.getElementById("lock-status-text");
  const lockStage = document.querySelector(".lock-card .lock-stage");
  if (lockStatus && lockStatusText && lockStage) {
    const closeFull = () => {
      const full = lockStage.querySelector(".lock-status-full");
      if (full) full.remove();
    };
    new MutationObserver(closeFull).observe(lockStatusText, {
      childList: true,
      characterData: true,
      subtree: true,
    });
    lockStatus.addEventListener("click", () => {
      if (!isTouchPointer()) return;
      if (lockStage.querySelector(".lock-status-full")) return closeFull();
      if (lockStatusText.scrollWidth <= lockStatusText.clientWidth + 1) return;
      const full = document.createElement("div");
      full.className = "lock-status-full" + (lockStatus.classList.contains("bad") ? " bad" : "");
      full.textContent = lockStatusText.textContent;
      full.addEventListener("click", closeFull);
      lockStage.appendChild(full);
    });
  }
}
// ─── REPOSITORY / UPDATE INDICATOR ─────────────────
// Two requests, once per page load, held in memory. Nothing polls and nothing
// refetches on render: unauthenticated api.github.com allows 60 requests per
// hour per IP, and a tooltip is not worth spending that on repeatedly.
//
// The release channel is authoritative for "is there something newer": a
// GitHub Release exists only after a version was actually cut and published,
// whereas a git tag exists the moment it is pushed, before the image that
// carries it has finished building. Commit distance comes from /compare, which
// accepts tag and branch names directly, so the version string the build
// already reports about itself is the only identifier needed.
const GH_REPO = "Arelius-D/LucID";
const GH_API = `https://api.github.com/repos/${GH_REPO}`;

async function ghJson(url) {
  const res = await fetch(url);
  if (!res.ok) {
    const e = new Error(`GitHub API ${res.status}`);
    e.status = res.status;
    throw e;
  }
  return res.json();
}

async function checkVersionAndUpdateIndicator() {
  const githubLink = document.querySelector(".footer-github-link");
  if (!githubLink) return;

  let currentVersion = "3.13.0-dev";
  try {
    const res = await fetch(apiPath("api/version"));
    if (res.ok) {
      const data = await res.json();
      if (data.version) currentVersion = data.version;
    }
  } catch (e) {
    console.warn("Could not fetch local version:", e);
  }

  // The channel comes from the version string, which is the build's own claim
  // about itself. It was previously guessed from hostname and port, so any dev
  // image reached through a reverse proxy reported itself as "production".
  const channel = describeChannel(currentVersion);
  const isPreRelease = channel !== "release";
  const branch = isPreRelease ? "dev" : "main";
  const base = `LucID v${currentVersion}${isPreRelease ? ` (${channel})` : ""}`;

  const setLabel = (msg) => {
    githubLink.setAttribute("title", msg);
    githubLink.setAttribute("aria-label", msg);
  };
  // Neutral until the remote answers. Claiming currency before asking is an
  // assertion the app has no basis for, and it used to survive every failure.
  setLabel(`${base}. Checking for updates`);

  // Request 1: the latest published release.
  let release = null;
  try {
    release = await ghJson(`${GH_API}/releases/latest`);
  } catch (err) {
    // 404 means no Release has been published, which is a fact worth stating.
    // Anything else is a failed check and must not be reported as either.
    console.warn("Release lookup failed:", err);
    setLabel(
      err.status === 404
        ? `${base}. No releases published yet`
        : `${base}. Could not check for updates`,
    );
    return;
  }

  const latest = String(release.tag_name || "").replace(/^v/, "");
  if (!latest) {
    setLabel(`${base}. Could not check for updates`);
    return;
  }

  const published = release.published_at
    ? new Date(release.published_at).toLocaleDateString(undefined, {
        day: "numeric",
        month: "short",
        year: "numeric",
      })
    : null;

  // Request 2: how far the tracked branch has moved past that release. /compare
  // takes refs by name, so no build metadata has to be injected to ask this.
  let ahead = null;
  try {
    const cmp = await ghJson(`${GH_API}/compare/v${latest}...${branch}`);
    if (typeof cmp.ahead_by === "number") ahead = cmp.ahead_by;
  } catch (err) {
    console.warn("Compare lookup failed:", err); // optional detail, not fatal
  }
  const trail = ahead
    ? `. ${ahead} commit${ahead === 1 ? "" : "s"} on ${branch} since v${latest}`
    : "";

  if (compareVersions(latest, currentVersion) > 0) {
    githubLink.classList.add("update-available");
    githubLink.href =
      release.html_url ||
      `https://github.com/${GH_REPO}/releases/tag/v${latest}`;
    setLabel(
      `${base}. Update available: v${latest}${published ? " (" + published + ")" : ""}`,
    );
    return;
  }

  githubLink.classList.remove("update-available");
  githubLink.href = `https://github.com/${GH_REPO}`;
  setLabel(
    isPreRelease
      ? `${base}. Latest release: v${latest}${published ? " (" + published + ")" : ""}${trail}`
      : `${base}, up to date${trail}`,
  );
}

const CHANNEL_LABELS = {
  dev: "dev build",
  rc: "release candidate",
  beta: "beta",
  alpha: "alpha",
};

function describeChannel(version) {
  const suffix = (String(version).split("-")[1] || "")
    .toLowerCase()
    .replace(/[^a-z]/g, "");
  if (!suffix) return "release";
  return CHANNEL_LABELS[suffix] || "pre-release";
}

// Numeric core first. When cores are equal, a build carrying a pre-release
// suffix (2.0.0-dev) ranks BELOW the plain release (2.0.0), per semver. The
// previous implementation mapped "0-dev" to NaN and silently returned "equal".
function compareVersions(v1, v2) {
  const parse = (v) => {
    const [core, pre = ""] = String(v).split("-", 2);
    const nums = core.split(".").map((n) => parseInt(n, 10) || 0);
    return { nums, pre };
  };
  const a = parse(v1);
  const b = parse(v2);
  for (let i = 0; i < Math.max(a.nums.length, b.nums.length); i++) {
    const n1 = a.nums[i] || 0;
    const n2 = b.nums[i] || 0;
    if (n1 > n2) return 1;
    if (n1 < n2) return -1;
  }
  if (!a.pre && b.pre) return 1;
  if (a.pre && !b.pre) return -1;
  return 0;
}

// ─── FAILURE VISIBILITY & EXIT SAFETY (J-01 / J-06) ─
// Async failures previously surfaced only in the console: the user saw a frozen
// or half-rendered UI with no signal. Now anything unhandled is shown.
function reportFatal(what, err) {
  console.error(what, err);
  showSave(
    what + ": " + ((err && err.message) || err || "unknown error"),
    "error",
  );
}
window.addEventListener("error", (e) =>
  reportFatal("Unexpected error", e.error || e.message),
);
window.addEventListener("unhandledrejection", (e) =>
  reportFatal("Unexpected error", e.reason),
);

// Tab hidden / navigating away: run the pending save now rather than losing it
// to the debounce window. visibilitychange still permits async work. A hidden tab
// also lets go of its live connection, and takes it up again when shown: it then
// gets everything it missed in one change.
document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "hidden") {
    drainSaves();
    stopLiveSync();
  } else {
    startLiveSync();
  }
});
window.addEventListener("online", () => {
  liveRetryDelay = 1000;
  startLiveSync();
});
window.addEventListener("pagehide", () => {
  drainSaves();
});

// Encryption + upload cannot complete synchronously in beforeunload, so if a
// save is still pending we ask the browser to confirm rather than lose the text.
window.addEventListener("beforeunload", (e) => {
  if (state.saveTimeout || pendingSave() || state.unsaved) {
    e.preventDefault();
    e.returnValue = "";
    return "";
  }
});

// ─── INITIALIZATION ────────────────────────────────
document.addEventListener("DOMContentLoaded", async () => {
  marked.setOptions({
    breaks: true,
    gfm: true,
  });
  // Task lists: marked emits <input type="checkbox">, which the sanitizer forbids
  // (S-04), so the boxes were silently stripped and task lists rendered as plain
  // bullets. Rendering them as a themed span keeps the feature without letting
  // form controls into rendered markdown — no sanitizer relaxation.
  marked.use({
    renderer: {
      checkbox({ checked }) {
        return `<span class="task-check${checked ? " on" : ""}" role="img" aria-label="${checked ? "done" : "to do"}"></span>`;
      },
    },
  });

  document.getElementById("app").classList.add("hidden");
  initVisibleArea(); // before the lock screen takes a passphrase
  secretField(document.getElementById("lock-passphrase"));
  secretField(document.getElementById("lock-passphrase-confirm"));
  // The saved theme is already on the page (the inline script in index.html):
  // colour the installed app's window now, not after the first server request.
  syncWindowColor();

  await fetchStore();
  initSidebarResizers();
  initSplitHandle();
  initViewModeTabs();
  initTreeKeyboard();
  initThemePicker();
  initFontPicker();
  initFontSizePicker();
  initSynchronizedScrolling();
  initEditorFormatting();
  initNoteLinks();
  initNoteList();
  initPalette();
  initExplorerModeToggle();
  checkVersionAndUpdateIndicator();
  updateRuntimeIndicator();
  setInterval(updateRuntimeIndicator, 60000);

  // Sidebar toggles with docked button in top-bar-left (left sidebar expanded by default)
  const sidebarLeft = document.getElementById("sidebar-left");
  const btnExpandLeft = document.getElementById("btn-expand-left");
  const btnToggleLeft = document.getElementById("btn-toggle-left");

  // On a desktop a pane slides whole to its edge and the editor takes the room
  // (morph); a drawer on a touch screen has its own motion (PHONE AND TABLET).
  const morphPane = (side, open, drawerMq, update) => {
    if (window.matchMedia(drawerMq).matches) update();
    else morph("panes", { [side]: open ? "in" : "out" }, update);
  };

  if (btnToggleLeft && sidebarLeft && btnExpandLeft) {
    btnToggleLeft.addEventListener("click", () =>
      morphPane("left", false, COMPACT_MQ, () => {
        sidebarLeft.classList.add("collapsed");
        btnExpandLeft.classList.remove("hidden");
      }),
    );
    btnExpandLeft.addEventListener("click", () =>
      morphPane("left", true, COMPACT_MQ, () => {
        sidebarLeft.classList.remove("collapsed");
        btnExpandLeft.classList.add("hidden");
      }),
    );
  }

  // Inspector toggle mirrors the left sidebar: an in-panel collapse button, and
  // a docked expand button in top-bar-right that only shows while collapsed.
  const sidebarRight = document.getElementById("sidebar-right");
  const btnToggleRight = document.getElementById("btn-toggle-right"); // in-panel collapse
  const btnExpandRight = document.getElementById("btn-expand-right"); // docked expand
  if (sidebarRight && btnToggleRight && btnExpandRight) {
    const syncRight = () =>
      btnExpandRight.classList.toggle(
        "hidden",
        !sidebarRight.classList.contains("collapsed"),
      );
    btnToggleRight.addEventListener("click", () =>
      morphPane("right", false, INSPECTOR_DRAWER_MQ, () => {
        sidebarRight.classList.add("collapsed");
        syncRight();
      }),
    );
    btnExpandRight.addEventListener("click", () =>
      morphPane("right", true, INSPECTOR_DRAWER_MQ, () => {
        sidebarRight.classList.remove("collapsed");
        syncRight();
      }),
    );
    syncRight(); // collapsed by default → expand button visible on load
  }

  // ── Trash row: click toggles the panel above it; right-click offers Empty ──
  const trashBtn = document.getElementById("btn-mode-trash");
  const trashPanel = document.getElementById("trash-panel");
  if (trashBtn && trashPanel) {
    // The lid opens whenever the can is "in use": panel open, or a live note
    // hovering over the row mid-drag. Same closed/open glyph convention as
    // folders; the open glyph is lin-trash-open, derived from lin-trash.
    const trashIcon = document.getElementById("trash-row-icon");
    const syncTrashIcon = () => {
      const open =
        !trashPanel.hasAttribute("hidden") ||
        trashBtn.classList.contains("drop-target");
      if (trashIcon) trashIcon.innerHTML = open ? ICONS.trashOpen : ICONS.trash;
    };
    // Retire the panel: hidden, lid closed, any trashed-note preview ended.
    const closeTrashPanel = () => {
      if (trashPanel.hasAttribute("hidden")) return;
      trashPanel.setAttribute("hidden", "");
      trashBtn.classList.remove("open");
      trashBtn.setAttribute("aria-expanded", "false");
      if (state.trashPreviewId) {
        state.trashPreviewId = null;
        renderAll();
      }
      syncTrashIcon();
    };
    trashBtn.addEventListener("click", () => {
      const opening = trashPanel.hasAttribute("hidden");
      if (opening) trashPanel.removeAttribute("hidden");
      else trashPanel.setAttribute("hidden", "");
      trashBtn.classList.toggle("open", opening);
      trashBtn.setAttribute("aria-expanded", String(opening));
      if (opening) renderTrashPanel();
      // Closing the panel while previewing a trashed note ends the preview; the
      // user's persisted view mode re-applies via renderActiveNote.
      if (!opening && state.trashPreviewId) {
        state.trashPreviewId = null;
        renderAll();
      }
      syncTrashIcon();
    });
    trashBtn.addEventListener("contextmenu", (e) => {
      e.preventDefault();
      const n =
        state.folders.filter((f) => f.trashed).length +
        state.notes.filter((x) => x.trashed).length;
      if (!n) return;
      showTreeContextMenu(e.clientX, e.clientY, [
        {
          label: "Empty Trash",
          icon: ICONS.trash,
          danger: true,
          // An emptied trash has nothing left to show or act on: close it.
          action: async () => {
            if (await emptyTrash()) closeTrashPanel();
          },
        },
      ]);
    });
    // Drag a LIVE note onto the row to delete it — the counterpart of dragging
    // a trashed note onto a folder to restore it. Row fills with --bg-drop and
    // the lid opens while the note hovers, mirroring the folder drop convention.
    trashBtn.addEventListener("dragover", (e) => {
      if (!state.dragNoteId) return;
      const dragged = state.notes.find((n) => n.id === state.dragNoteId);
      if (!dragged || dragged.trashed) return;
      e.preventDefault();
      e.dataTransfer.dropEffect = "move";
      trashBtn.classList.add("drop-target");
      syncTrashIcon();
    });
    trashBtn.addEventListener("dragleave", () => {
      trashBtn.classList.remove("drop-target");
      syncTrashIcon();
    });
    trashBtn.addEventListener("drop", async (e) => {
      e.preventDefault();
      const noteId = state.dragNoteId;
      clearDragState();
      trashBtn.classList.remove("drop-target");
      syncTrashIcon();
      const note = state.notes.find((n) => n.id === noteId);
      if (!note || note.trashed) return;
      await trashNote(note);
      syncTrashIcon();
    });
  }

  // Set by the import engine below; called once the vault is open, to report
  // an import that the tab did not survive.
  let reportInterruptedImport = () => {};

  // ── Import Engine: Multi-format client-side conversion & import ──
  const importBtn = document.getElementById("btn-import-drop");
  const fileInput = document.getElementById("file-import-input");
  if (importBtn && fileInput) {
    const importIcon = document.getElementById("import-row-icon");
    const importLabel = document.getElementById("import-row-label");

    let importStateTimer = null;
    // One clock for the whole aftermath: the glyph label and the summary
    // popover reset together, so the two can never disagree about being done.
    const IMPORT_SUMMARY_DISMISS_MS = 8000;
    const setImportState = (mode, count = 0, msg = "") => {
      if (importStateTimer) {
        clearTimeout(importStateTimer);
        importStateTimer = null;
      }
      importBtn.classList.remove("drop-over", "is-importing", "is-error");
      if (mode === "importing") {
        importBtn.classList.add("is-importing");
        if (importIcon) importIcon.innerHTML = ICONS.documentUpload;
        if (importLabel) importLabel.textContent = "Importing...";
      } else if (mode === "error") {
        if (msg) showSave(msg, "error");
        if (importIcon) importIcon.innerHTML = ICONS.documentUpload;
        if (importLabel) importLabel.textContent = "Import";
      } else if (mode === "success") {
        if (importIcon) importIcon.innerHTML = ICONS.documentDone;
        if (importLabel)
          importLabel.textContent = `Imported ${count} Note${count === 1 ? "" : "s"}`;
        importStateTimer = setTimeout(
          () => setImportState("idle"),
          IMPORT_SUMMARY_DISMISS_MS,
        );
      } else {
        if (importIcon) importIcon.innerHTML = ICONS.documentUpload;
        if (importLabel) importLabel.textContent = "Import";
      }
    };

    // ── Document converter: anydoc (WebAssembly) ──
    // Word, PowerPoint, PDF and CSV. Each file is converted in its own worker
    // (anydoc-worker.js), terminated as soon as it answers, so no conversion's
    // memory outlives its file and the page stays responsive meanwhile. The
    // 6.7 MB converter is only fetched when such a file is imported, never
    // with the page, and comes unchanged from the npm package via
    // scripts/vendor.js. CSV gets the separator and the text encoding detected
    // from the file itself, not from the browser's locale.
    const ANYDOC_FORMAT = {
      doc: "doc",
      docx: "docx",
      pptx: "pptx",
      pdf: "pdf",
      csv: "csv",
    };
    // anydoc's error codes, mapped to the reason the import summary shows.
    const ANYDOC_SKIP = {
      encrypted: "encrypted",
      needsOcr: "needsOcr",
      malformed: "damaged",
      missingPart: "damaged",
      resourceLimit: "tooLarge",
      unsupported: "unsupported",
    };
    // Resolves with the Markdown, or rejects with anydoc's error code on
    // `code`, or with `load: true` when the worker itself could not start.
    const convertWithAnydoc = (bytes, format) =>
      new Promise((resolve, reject) => {
        let worker;
        try {
          worker = new Worker("anydoc-worker.js", { type: "module" });
        } catch (e) {
          reject(Object.assign(new Error(String(e)), { load: true }));
          return;
        }
        worker.onmessage = ({ data }) => {
          worker.terminate();
          if (data.error) {
            reject(Object.assign(new Error(data.error.message), { code: data.error.code }));
          } else {
            resolve(data.markdown);
          }
        };
        worker.onerror = (e) => {
          worker.terminate();
          reject(Object.assign(new Error(e.message || "worker failed"), { load: true }));
        };
        worker.postMessage({ bytes: bytes.buffer, format }, [bytes.buffer]);
      });

    // ── HTML: inert parse, strip, then turndown + GFM ──
    // An HTML file is untrusted: it can point at images, stylesheets,
    // scripts, frames and trackers on any server. DOMParser builds an inert
    // document (no script runs, nothing is fetched). Everything that never
    // shows as text, or that could load something when the note is opened,
    // is removed, and every attribute except a few that carry no address is
    // dropped. Links survive only as absolute http(s) or mailto addresses,
    // which the browser follows on a click and never by itself.
    const HTML_DROP = [
      "head", "title", "script", "style", "noscript", "template",
      "img", "picture", "source", "track", "video", "audio",
      "iframe", "frame", "frameset", "object", "embed", "applet",
      "link", "meta", "base", "svg", "canvas", "map", "area",
      "form", "input", "button", "select", "option", "textarea",
    ].join(",");
    // The encoding the way a browser picks it, with no locale guess: a BOM,
    // else the charset a <meta> declares in the first 1024 bytes, else UTF-8
    // when the bytes are valid UTF-8, else windows-1252.
    const decodeHtmlBytes = (bytes) => {
      if (bytes[0] === 0xef && bytes[1] === 0xbb && bytes[2] === 0xbf)
        return new TextDecoder("utf-8").decode(bytes);
      if (bytes[0] === 0xff && bytes[1] === 0xfe)
        return new TextDecoder("utf-16le").decode(bytes);
      if (bytes[0] === 0xfe && bytes[1] === 0xff)
        return new TextDecoder("utf-16be").decode(bytes);
      const head = new TextDecoder("windows-1252").decode(bytes.subarray(0, 1024));
      const declared = head.match(/<meta[^>]*charset\s*=\s*["']?\s*([\w.:-]+)/i);
      if (declared) {
        try {
          return new TextDecoder(declared[1]).decode(bytes);
        } catch (e) {
          // an unknown label counts as no declaration
        }
      }
      try {
        return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
      } catch (e) {
        return new TextDecoder("windows-1252").decode(bytes);
      }
    };
    const htmlToMarkdown = (bytes) => {
      const doc = new DOMParser().parseFromString(decodeHtmlBytes(bytes), "text/html");
      doc.querySelectorAll(HTML_DROP).forEach((el) => el.remove());
      doc.body.querySelectorAll("*").forEach((el) => {
        for (const attr of [...el.attributes]) {
          if (attr.name === "class" && el.tagName === "CODE") {
            // A code block keeps only its language, which the highlighter reads.
            const lang = attr.value.match(/\blanguage-[\w+#-]+/);
            if (lang) el.setAttribute("class", lang[0]);
            else el.removeAttribute("class");
            continue;
          }
          const keep =
            attr.name === "colspan" ||
            attr.name === "rowspan" ||
            attr.name === "align" ||
            (attr.name === "href" &&
              el.tagName === "A" &&
              /^(https?:|mailto:)/i.test(attr.value.trim()));
          if (!keep) el.removeAttribute(attr.name);
        }
      });
      // turndown writes a code block only for <pre><code>. A bare <pre> (mail
      // archives, plain-text reports, ASCII tables) would come out as normal
      // text, its aligned columns collapsed, so its content is wrapped in a
      // plain-text <code> first.
      doc.body.querySelectorAll("pre").forEach((pre) => {
        if (pre.firstChild && pre.firstChild.nodeName === "CODE") return;
        const code = doc.createElement("code");
        code.className = "language-plaintext";
        while (pre.firstChild) code.appendChild(pre.firstChild);
        pre.appendChild(code);
      });
      const service = new window.TurndownService({
        headingStyle: "atx",
        codeBlockStyle: "fenced",
      });
      service.use(window.turndownPluginGfm.gfm);
      return service.turndown(doc.body);
    };

    const convertFileToMarkdown = async (file) => {
      const ext = file.name.includes(".")
        ? file.name.split(".").pop().toLowerCase()
        : "";
      let rawMd = "";
      let title = file.name.replace(/\.[^/.]+$/, "");

      const supported = [
        "md",
        "txt",
        "markdown",
        "docx",
        "doc",
        "pptx",
        "pdf",
        "html",
        "htm",
        "xml",
        "csv",
        "json",
      ];
      if (ext && !supported.includes(ext)) {
        return { skipped: "unsupported" };
      }

      try {
        if (ANYDOC_FORMAT[ext]) {
          const bytes = new Uint8Array(await file.arrayBuffer());
          try {
            rawMd = await convertWithAnydoc(bytes, ANYDOC_FORMAT[ext]);
          } catch (convErr) {
            if (convErr && convErr.load) {
              console.warn("Document converter failed to load:", convErr);
              return { skipped: "converterUnavailable" };
            }
            console.warn("Document conversion failed:", file.name, convErr);
            return { skipped: ANYDOC_SKIP[convErr && convErr.code] || "unreadable" };
          }
        } else if (["html", "htm"].includes(ext)) {
          if (!window.TurndownService || !window.turndownPluginGfm) {
            return { skipped: "converterUnavailable" };
          }
          rawMd = htmlToMarkdown(new Uint8Array(await file.arrayBuffer()));
        } else if (ext === "xml") {
          const htmlText = await file.text();
          if (window.TurndownService) {
            const turndownService = new window.TurndownService({
              headingStyle: "atx",
            });
            rawMd = turndownService.turndown(htmlText);
          } else {
            rawMd = htmlText;
          }
        } else if (ext === "json") {
          const jsonText = await file.text();
          try {
            const parsed = JSON.parse(jsonText);
            rawMd = "```json\n" + JSON.stringify(parsed, null, 2) + "\n```";
          } catch (e) {
            rawMd = jsonText;
          }
        } else {
          rawMd = await file.text();
        }
      } catch (fileErr) {
        console.warn("Error converting file:", file.name, fileErr);
        return { skipped: "unreadable" };
      }

      if (!rawMd || !rawMd.trim()) return { skipped: "empty" };

      // Extract H1 title if present in Markdown. The title is shown as text
      // in the tree, so Markdown inside the heading is unwrapped: a heading
      // written as **Title** used to appear with its asterisks.
      const h1Match = rawMd.match(/^#\s+(.+)$/m);
      if (h1Match && h1Match[1].trim()) {
        const plain = h1Match[1]
          .replace(/(\*\*|__)(?=\S)(.+?)(?<=\S)\1/g, "$2")
          .replace(/(^|\W)([*_])(?=\S)(.+?)(?<=\S)\2(?=\W|$)/g, "$1$3")
          .replace(/\\([!-/:-@[-`{-~])/g, "$1")
          .replace(/\s+/g, " ")
          .trim();
        if (plain) title = plain;
      }

      return { title, markdown: rawMd };
    };

    // ── Post-import summary popover ──
    // Built from the context-menu family so it inherits the one dismissal rule
    // every menu already obeys: the next click anywhere else closes it. It
    // answers, at the moment the batch lands, what got in, what did not, and
    // where — and can move the whole batch if the destination was wrong. A
    // full-success summary also fades on its own; anything skipped or unsynced
    // stays until the user moves on.
    // The glyph carries the outcome, the tooltip carries the detail — the
    // same split the footer badges use. Row text is the filename, nothing else.
    const IMPORT_STATUS_LABELS = {
      unsupported: "unsupported file type",
      empty: "empty file",
      unreadable: "unreadable file",
      encrypted: "password-protected file",
      needsOcr: "scanned pages with no text to extract",
      damaged: "damaged or incomplete file",
      tooLarge: "file too large or complex to convert",
      converterUnavailable: "the document converter could not load",
      tabStopped:
        "the browser tab stopped while converting this file; the files imported before it were saved",
    };
    let summaryTimer = null;
    // Reading is not dismissing: once the pointer enters the popover, the
    // full-success fade is off — an engaged user closes it by acting, or by
    // clicking anywhere else, never by a timer mid-read.
    const summaryMenuEl = document.getElementById("tree-context-menu");
    if (summaryMenuEl) {
      summaryMenuEl.addEventListener("mouseenter", () => {
        if (!summaryMenuEl.classList.contains("import-summary")) return;
        if (summaryTimer) {
          clearTimeout(summaryTimer);
          summaryTimer = null;
        }
      });
    }

    const moveImportedBatch = async (destId, importedIds) => {
      // The destination can be gone by click time (another device, whole-vault
      // replace) — same guard idiom as createNoteInFolder.
      const live = new Set(
        state.folders.filter((f) => !f.trashed).map((f) => f.id),
      );
      if (!live.has(destId)) destId = ensureLiveFolderId();
      const ids = new Set(importedIds);
      state.notes.forEach((n) => {
        if (ids.has(n.id) && !n.trashed) n.folderId = destId;
      });
      state.activeFolderId = destId;
      state.openFolderIds.add(destId);
      saveTreeState();
      renderAll();
      requestSave();
    };

    const showImportSummary = (outcomes, importedIds, targetFolderId, saveOk) => {
      if (summaryTimer) {
        clearTimeout(summaryTimer);
        summaryTimer = null;
      }
      const importedCount = importedIds.length;
      const skippedCount = outcomes.length - importedCount;
      // No header, no counts, no folder name: the user picked the files, each
      // row shows its own outcome, the actions below handle "where", and a
      // failed vault write is the sync badge's story to tell.
      const items = [
        ...outcomes.map((o) => ({
          label: o.name,
          icon: o.status === "imported" ? ICONS.tickCircle : ICONS.slash,
          iconTrailing: true,
          title:
            o.status === "imported"
              ? ""
              : IMPORT_STATUS_LABELS[o.status] || o.status,
          action: null,
        })),
      ];
      if (importedCount > 0 || skippedCount > 0) {
        items.push({ divider: true });
      }
      if (skippedCount > 0) {
        // Retry = a fresh pick. A skipped file fails for a deterministic
        // reason, so the only honest retry is the OS chooser the import
        // button already opens.
        items.push({
          label: "Choose files again…",
          icon: ICONS.refresh,
          action: () => fileInput.click(),
        });
      }
      if (importedCount > 0) {
        const destinations = state.folders.filter(
          (f) => !f.trashed && f.id !== targetFolderId,
        );
        if (destinations.length) {
          items.push({
            label: "Move all to",
            icon: ICONS.folderOpen,
            submenuItems: destinations.map((f) => ({
              label: f.name,
              action: () => moveImportedBatch(f.id, importedIds),
            })),
          });
        }
        items.push({
          label: "New folder…",
          icon: ICONS.folderAdd,
          action: async () => {
            const name = await showPromptModal(
              "New Folder",
              "Enter a name for the new folder:",
              "",
              { placeholder: "Folder name" },
            );
            if (!name || !name.trim()) return; // cancelled: nothing was created
            const folder = { id: newId("f"), name: name.trim(), parentId: null };
            state.folders.push(folder);
            await moveImportedBatch(folder.id, importedIds);
          },
        });
      }
      const r = importBtn.getBoundingClientRect();
      showTreeContextMenu(r.left, r.top - 8, items);
      const menu = document.getElementById("tree-context-menu");
      if (menu) menu.classList.add("import-summary");
      if (saveOk && skippedCount === 0 && importedCount > 0) {
        summaryTimer = setTimeout(() => {
          const m = document.getElementById("tree-context-menu");
          if (m && m.classList.contains("import-summary")) closeContextMenu();
        }, IMPORT_SUMMARY_DISMISS_MS);
      }
    };

    // A conversion that takes the whole tab down (the browser kills a page
    // that runs out of memory) leaves no error behind to catch. So the file's
    // name and size are written to this tab's session before conversion and
    // removed after it. sessionStorage lives in the browser, not the page, so
    // it survives the crash; if the tab is reloaded with the mark still there,
    // the import summary names the file once the vault is open again.
    const IMPORT_MARK = "lucid-import-in-progress";
    const markImportInProgress = (file) => {
      try {
        sessionStorage.setItem(IMPORT_MARK, JSON.stringify({ name: file.name, size: file.size }));
      } catch (e) {
        // storage unavailable: the import still runs, only the report is lost
      }
    };
    const clearImportInProgress = () => {
      try {
        sessionStorage.removeItem(IMPORT_MARK);
      } catch (e) {}
    };
    reportInterruptedImport = () => {
      let mark = null;
      try {
        mark = JSON.parse(sessionStorage.getItem(IMPORT_MARK) || "null");
      } catch (e) {}
      clearImportInProgress();
      if (!mark || !mark.name) return;
      showImportSummary([{ name: mark.name, status: "tabStopped" }], [], null, true);
    };

    let isImportingInProgress = false;
    const processImportFiles = async (files) => {
      if (!files || !files.length || isImportingInProgress) return;
      isImportingInProgress = true;
      setImportState("importing");
      const outcomes = []; // { name, status } per file, in drop order
      const importedIds = [];
      const targetFolderId = ensureLiveFolderId();
      let saveOk = true;
      try {
        for (const file of files) {
          markImportInProgress(file);
          try {
            const res = await convertFileToMarkdown(file);
            if (res && res.markdown) {
              const now = new Date().toISOString();
              const noteId = newId("n");
              const noteRecord = {
                id: noteId,
                folderId: targetFolderId,
                title: res.title,
                content: res.markdown,
                isEncrypted: !!state.encryptionKey,
                tags: [],
                pinned: false,
                trashed: false,
                createdAt: now,
                updatedAt: now,
              };
              state.notes.unshift(noteRecord);
              state.decryptedTitleCache.set(noteId, res.title);
              if (importedIds.length === 0) {
                state.activeNoteId = noteId;
                state.activeFolderId = targetFolderId;
              }
              importedIds.push(noteId);
              outcomes.push({ name: file.name, status: "imported" });
              // Saved file by file rather than once per batch: if a later file
              // takes the tab down, every note converted before it is already
              // in the vault. false = converted fine, vault write failed.
              if (!(await requestSave())) saveOk = false;
            } else {
              outcomes.push({
                name: file.name,
                status: (res && res.skipped) || "empty",
              });
            }
          } catch (itemErr) {
            console.warn("Skipped file:", file.name, itemErr);
            outcomes.push({ name: file.name, status: "unreadable" });
          }
          clearImportInProgress();
        }
        if (importedIds.length > 0) {
          try {
            renderAll();
          } catch (rErr) {}
          setImportState(
            saveOk ? "success" : "error",
            importedIds.length,
            saveOk ? "" : "Import not synced: the vault write failed",
          );
        } else {
          showSave("Empty or unparseable import file", "error");
          setImportState("idle");
        }
        showImportSummary(outcomes, importedIds, targetFolderId, saveOk);
      } catch (err) {
        console.error("Import error:", err);
        showSave("Import error: could not parse file", "error");
        setImportState("idle");
      } finally {
        isImportingInProgress = false;
      }
    };

    importBtn.addEventListener("click", () => {
      fileInput.click();
    });

    fileInput.addEventListener("change", (e) => {
      const files = Array.from(e.target.files || []);
      if (files.length) {
        processImportFiles(files);
      }
      fileInput.value = "";
    });

    importBtn.addEventListener("dragover", (e) => {
      e.preventDefault();
      e.stopPropagation();
      if (e.dataTransfer) e.dataTransfer.dropEffect = "copy";
      importBtn.classList.add("drop-over");
    });
    importBtn.addEventListener("dragleave", (e) => {
      e.preventDefault();
      e.stopPropagation();
      importBtn.classList.remove("drop-over");
    });
    importBtn.addEventListener("drop", (e) => {
      e.preventDefault();
      e.stopPropagation();
      importBtn.classList.remove("drop-over");
      const files = Array.from(e.dataTransfer.files || []);
      if (files.length) {
        processImportFiles(files);
      }
    });

    // Prevent default browser file navigation when files are dragged into window
    window.addEventListener("dragover", (e) => {
      try {
        if (e.dataTransfer && e.dataTransfer.types) {
          const types = Array.from(e.dataTransfer.types || []);
          if (types.includes("Files")) e.preventDefault();
        }
      } catch (err) {}
    });
    window.addEventListener("drop", (e) => {
      try {
        if (e.dataTransfer && e.dataTransfer.types) {
          const types = Array.from(e.dataTransfer.types || []);
          if (types.includes("Files")) e.preventDefault();
        }
      } catch (err) {}
    });
  }

  // EXPANDABLE SEARCH BELOW EXPLORER HEADER ROW
  const btnSearch = document.getElementById("btn-toggle-search");
  const headerRow = document.getElementById("tree-header-row");
  const btnSearchClose = document.getElementById("btn-search-close");
  const searchInput = document.getElementById("search-input");

  if (btnSearch && headerRow && searchInput) {
    const openSearch = () => {
      headerRow.classList.add("searching");
      searchInput.focus();
    };
    const closeSearch = () => {
      headerRow.classList.remove("searching");
      state.searchQuery = "";
      searchInput.value = "";
      renderAll();
    };

    btnSearch.addEventListener("click", () => {
      if (headerRow.classList.contains("searching")) closeSearch();
      else openSearch();
    });

    if (btnSearchClose) btnSearchClose.addEventListener("click", closeSearch);

    // Clicking outside the search box closes it. Previously only the X, the toggle
    // button and Escape did, so clicking away left the toolbar hidden behind a
    // search field the user had already finished with.
    document.addEventListener("click", (e) => {
      if (!headerRow.classList.contains("searching")) return;
      if (headerRow.contains(e.target)) return;
      closeSearch();
    });

    searchInput.addEventListener("blur", () => {
      if (!searchInput.value.trim()) headerRow.classList.remove("searching");
    });

    searchInput.addEventListener("keydown", (e) => {
      if (e.key === "Escape") closeSearch();
    });

    searchInput.addEventListener("input", (e) => {
      state.searchQuery = e.target.value;
      renderExplorer();
    });
  }

  // Interactive Tag Add Button
  // Download: the active note as Markdown (.md), a PDF or a Word file (.docx),
  // from a menu under the button (downloadMenuItems).
  const btnDownload = document.getElementById("btn-download");
  if (btnDownload) {
    btnDownload.addEventListener("click", (e) => {
      e.stopPropagation();
      const note = state.notes.find((n) => n.id === state.activeNoteId);
      if (!note) return;
      nextMenuTitle =
        state.decryptedTitleCache.get(note.id) || note.title || "Untitled Note";
      const r = btnDownload.getBoundingClientRect();
      showTreeContextMenu(r.left, r.bottom, downloadMenuItems(note));
    });
  }

  // Print: always the rendered note, never the editor (printNote).
  const btnPrint = document.getElementById("btn-print");
  if (btnPrint)
    btnPrint.addEventListener("click", () =>
      printNote(state.notes.find((n) => n.id === state.activeNoteId)),
    );

  // Focus mode: real fullscreen via the Fullscreen API, with both side panes out
  // of the way. Desktops only: on a touch screen the panes are drawers already,
  // and an iPhone cannot take a page full screen at all (styles.css hides the
  // button). The class and the button state follow the fullscreenchange EVENT,
  // not the click, because Escape and the browser's own exit are outside our
  // control and would otherwise leave the UI lying about where it is.
  const btnFocus = document.getElementById("btn-focus");
  if (btnFocus) {
    btnFocus.addEventListener("click", async () => {
      try {
        if (document.fullscreenElement) await document.exitFullscreen();
        else await document.documentElement.requestFullscreen();
      } catch (err) {
        // In a dialog of its own: the cloud badge reports saves and sync, never
        // this.
        console.warn("Fullscreen refused:", err);
        showNoticeModal("Focus Mode", "This browser does not allow full screen here.");
      }
    });
    document.addEventListener("fullscreenchange", () => {
      const on = !!document.fullscreenElement;
      document.body.classList.toggle("focus-mode", on);
      btnFocus.classList.toggle("active", on);
      btnFocus.setAttribute("aria-pressed", String(on));
      btnFocus.title = on ? "Leave Focus Mode" : "Focus Mode (full screen)";
      btnFocus.setAttribute("aria-label", btnFocus.title);
    });
  }

  const btnAddTag = document.getElementById("btn-add-tag");
  if (btnAddTag) {
    btnAddTag.addEventListener("click", (e) => {
      // stopPropagation matters: without it this click reaches the document
      // handler that closes menus, and the picker would open and vanish in the
      // same tick (same reason the theme/font/auto-lock buttons stop it).
      e.stopPropagation();
      if (state.trashPreviewId) return; // trash preview is read-only, tags included
      const note = state.notes.find((n) => n.id === state.activeNoteId);
      if (!note) return;
      const rect = btnAddTag.getBoundingClientRect();
      openTagMenu(note, rect.left, rect.bottom);
    });
  }

  // Live editing with auto-save
  document
    .getElementById("markdown-textarea")
    .addEventListener("input", (e) => {
      renderPreview(e.target.value);
      trackHeadings(e.target);
      renderTOC();
      renderMetrics();
      triggerAutoSave();
    });

  // New note button
  document.getElementById("btn-new-note").addEventListener("click", () => {
    // Always creates: with no live folder, one is made. The old version picked
    // state.activeFolderId unchecked, so a note could land in a trashed folder
    // and never appear in the tree, and with no folders it silently did nothing.
    createNoteInFolder(ensureLiveFolderId());
  });

  // New folder button
  document
    .getElementById("btn-new-folder")
    .addEventListener("click", async () => {
      const name = await showPromptModal(
        "New Folder",
        "Enter a name for the new folder:",
        "",
        { placeholder: "Folder name" },
      );
      if (!name || !name.trim()) return;
      const folder = { id: newId("f"), name: name.trim(), parentId: null };
      state.folders.push(folder);
      state.activeFolderId = folder.id;
      state.openFolderIds.add(folder.id);
      saveTreeState();
      renderAll();
      focusTreeItem("folder:" + folder.id);
      requestSave();
    });

  // MANDATORY E2EE LOCK SCREEN & CRYPTOGRAPHIC PASSPHRASE VALIDATION
  const lockScreen = document.getElementById("lock-screen");
  let lockInput = document.getElementById("lock-passphrase");
  let lockConfirmInput = document.getElementById("lock-passphrase-confirm");
  const lockBtn = document.getElementById("lock-unlock-btn");
  const lockError = document.getElementById("lock-error");

  updateLockScreenUI();

  // Once the vault is open and the card has left the screen, its fields give way to
  // fresh ones. Left in its hidden field the passphrase was there for any script to
  // read. Emptying the field is not enough: Chrome remembers what was typed into it,
  // took the next field that closed (the command palette's) for a login, and offered
  // to save the passphrase with the palette's words as the name.
  function forgetPassphrase() {
    const leaving = lockScreen.getAnimations().map((a) => a.finished);
    Promise.allSettled(leaving).then(() => {
      // Locked again before the card was gone: lockVault has emptied the fields.
      if (!lockScreen.classList.contains("hidden")) return;
      [lockInput, lockConfirmInput] = [lockInput, lockConfirmInput].map((old) => {
        if (!old) return old;
        const fresh = old.cloneNode();
        fresh.value = "";
        old.replaceWith(fresh);
        listenToLockField(fresh);
        return fresh;
      });
      // Storage keys typed there go too. The form is built anew each time it opens.
      if (lockRestore) lockRestore.textContent = "";
    });
  }

  async function unlockVault() {
    // J-10: in unreachable mode the button reads Retry — attempt the fetch again.
    if (!state.storeLoaded) {
      lockBtn.textContent = "Retrying…";
      lockBtn.disabled = true;
      await fetchStore();
      updateLockScreenUI();
      // The server answered: the card it should have been arrives.
      if (state.storeLoaded) lockMarkArrive(state.vaultSetUp ? "drop" : "rise");
      return;
    }
    const pass = lockInput ? lockInput.value : "";

    lockBtn.textContent = !state.vaultSetUp
      ? "Creating Vault…"
      : "Verifying Passphrase…";
    lockBtn.disabled = true;
    lockError.classList.add("hidden");
    // The name cycles in lockstep while the key is derived and checked.
    lockMarkVerify();

    // A passphrase refused: by the server (its token, counted there: server.js,
    // WHO MAY ASK), or by the check value. `err` is the server's TokenRefused, or
    // null. The name races in the danger colour and rewinds, your half of the
    // symbol flashes the danger colour (THE LOCK MARK). A wait the server set is
    // said on the card's status line, where the card says what went wrong without
    // growing (setLockStatus).
    const refusePassphrase = (err) => {
      lockMarkRefuse();
      if (lockInput) {
        // Clear the field, then say refused twice over in one gesture: the
        // edge turns danger while the name on the card rewinds.
        lockInput.value = "";
        lockInput.classList.remove("is-mismatch", "is-matched", "is-refused");
        // Gate FIRST: it repaints the button for the now-empty field and it
        // also strips these classes, so adding them after it is the only
        // order that survives.
        refreshLockGate();
        lockInput.classList.add("is-refused");
        // A timer, not animationend: with reduced motion there is no
        // animation to end, and a throttled background tab never fires it
        // either. The hold is the rewind's own length (refusalHoldMs).
        clearTimeout(refusalTimer);
        refusalTimer = setTimeout(() => {
          lockInput.classList.remove("is-refused");
        }, refusalHoldMs());
        lockInput.focus();
      }
      const wait = err && err.retryAfter ? waitWords(err.retryAfter) : "";
      const words = !wait
        ? "Wrong passphrase"
        : err.message === "LOCKED_OUT"
          ? `Too many wrong passphrases: try again in ${wait}`
          : `Wrong passphrase: next try in ${wait}`;
      if (wait) setLockStatus("lock", words, true);
      // The words, for assistive tech only (with reduced motion, a visible
      // line: styles.css): the visible line would cost a row of height on
      // every failure. After the gate, which hides this line on every
      // repaint; before it, the words were hidden the moment they were set.
      lockError.textContent = words;
      lockError.classList.remove("hidden");
      lockError.classList.add("visually-hidden");
      lockBtn.textContent = "Unlock";
      lockBtn.disabled = false;
      state.encryptionKey = null;
    };

    try {
      // First-time setup mints fresh per-vault KDF params (random salt).
      let isSetup = !state.vaultSetUp;
      if (!isSetup) {
        // Ask the server again before deriving anything: the vault behind this
        // tab may have been set up afresh or restored meanwhile, and its key
        // settings with it.
        try {
          await loadVaultStatus();
        } catch (e) {
          throw new Error("SERVER_UNREACHABLE");
        }
        isSetup = !state.vaultSetUp;
        if (isSetup) {
          lockMarkSettle();
          updateLockScreenUI();
          return;
        }
      }
      // A new vault always gets key settings made here, whatever the server sent:
      // a hostile server could otherwise serve weak ones (1 iteration) and receive
      // a check value that gives the passphrase away almost at once. A vault that
      // exists is opened only with settings at least as strong as LucID makes.
      if (isSetup) state.kdf = newKdfParams();
      else if (!kdfAllowed(state.kdf)) throw new Error("KDF_REFUSED");
      // Two full PBKDF2 passes, started together.
      const [derived, writeAuthKey] = await Promise.all([
        deriveKey(pass, state.kdf),
        deriveWriteAuthKey(pass, state.kdf),
      ]);
      const token = await writeAuthToken(writeAuthKey);

      if (!isSetup) {
        // The vault comes only with the token of what was typed: a wrong
        // passphrase is refused by the server, and counted there. Always read
        // fresh here, never a copy from before: every 2.x decrypted a page-load
        // copy, so a lock and unlock in the same tab rewound the vault, and the
        // next autosave wrote the rewound vault over the server.
        try {
          await loadRawStore(token);
        } catch (e) {
          if (e instanceof TokenRefused) {
            refusePassphrase(e);
            return;
          }
          throw new Error("SERVER_UNREACHABLE");
        }
        restoreOpenFolders();
        // STRICT PASSPHRASE VERIFICATION: the server took the token, and the check
        // value must still decrypt to the sentinel exactly, so a server that
        // accepts any token still gets nothing opened.
        const check = await tryDecryptText(state.authVerifier, derived);
        if (check !== AUTH_MAGIC_SENTINEL) {
          refusePassphrase(null);
          return;
        }
      }

      // Past the passphrase check (or minting a new vault): every save from here
      // on carries this token.
      state.writeToken = token;

      if (isSetup) {
        // First setup: state.folders/notes currently hold the plaintext seed data,
        // so mint the sentinel and write the whole vault out encrypted.
        // The seed's tag library is plaintext as well, but loadRawStore never
        // moves it into state, so the first save rebuilt the library from tags on
        // notes alone and dropped #ideas, which the seed attaches to nothing.
        state.tagLibrary =
          state.rawStore && Array.isArray(state.rawStore.tags)
            ? [...state.rawStore.tags]
            : [];
        state.authVerifier = await encryptText(AUTH_MAGIC_SENTINEL, derived);
        state.vaultSetUp = true;
        state.encryptionKey = derived;
        state.vaultPlain = true; // the seed is plaintext by construction
        // The server holds the plaintext seed: that is the merge base, and none
        // of it is ciphertext to reuse, so the first save encrypts everything.
        adoptSyncBase(state.rawStore || {}, {
          folders: state.folders,
          notes: state.notes,
          tags: state.tagLibrary,
        });
        await saveStore();
      } else {
        // Returning user: decrypt the stored vault into memory as plaintext.
        state.encryptionKey = derived;
        const src = state.rawStore || {
          folders: state.folders,
          notes: state.notes,
        };
        const plain = await decryptVaultIntoState(src, derived);
        state.folders = plain.folders;
        state.notes = plain.notes;
        state.tagLibrary = plain.tags;
        adoptSyncBase(src, plain);
        state.vaultPlain = true;
        // J-12: refresh the title cache from the now-PLAINTEXT notes. fetchStore
        // primed it before unlock, when every title was still ciphertext, and
        // nothing re-primed it here — so the cache held ENC: strings for the whole
        // session and each renderer quietly fell back to note.title to cover it.
        // The old session-restore path did this; the passphrase path did not.
        await preloadDecryptedTitles();
      }
      await settleVaultOnEntry();

      // The key fits: the card plays its own motion (the vault created, or the
      // name opening), then the gold line sweeps the lock screen away (styles.css).
      await lockMarkOpen(isSetup);
      lockMarkStop();

      // The keys stay in this page's memory only (SESSION KEYS, S-03), and the
      // passphrase itself is not kept.
      lockScreen.classList.add("hidden");
      forgetPassphrase();
      document.getElementById("app").classList.remove("hidden");
      updateVaultShield();
      renderAll();
      playVaultEntrance();
      reportInterruptedImport();
      startLiveSync();
    } catch (err) {
      if (err && err.message === "SECURE_CONTEXT_REQUIRED") {
        lockError.textContent =
          "Web Crypto E2EE requires HTTPS or localhost. Plain HTTP to an IP address blocks browser encryption.";
      } else if (err && err.message === "SERVER_UNREACHABLE") {
        lockError.textContent =
          "Server unreachable. The vault could not be reloaded, so nothing was unlocked. Try again.";
      } else if (err && err.message === "KDF_REFUSED") {
        lockError.textContent =
          "This vault's key settings are weaker than LucID makes, so it was not unlocked and your passphrase was not used.";
      } else {
        lockError.textContent = "Authentication error. Access denied.";
      }
      lockMarkSettle();
      lockError.classList.remove("hidden");
      lockBtn.textContent = !state.vaultSetUp ? "Next" : "Unlock";
      lockBtn.disabled = !state.vaultSetUp;
    }
  }

  // Each key: the name settles and one letter flickers (THE LOCK MARK); then the
  // gate, whose match or mismatch the name answers.
  function listenToLockField(el) {
    el.addEventListener("input", lockMarkTyping);
    el.addEventListener("input", refreshLockGate);
    el.addEventListener("keydown", (e) => {
      if (e.key === "Enter" && !lockBtn.disabled) unlockVault();
    });
    el.addEventListener("keydown", capsCheck);
    el.addEventListener("keyup", capsCheck);
  }
  [lockInput, lockConfirmInput].forEach((el) => el && listenToLockField(el));

  if (lockBtn) lockBtn.addEventListener("click", unlockVault);

  // ── First run: restore from a backup instead of starting a new vault ──
  // Where the backups are: this server's own history first, when it holds a
  // vault (the vault's file was lost, its history was not), so no storage is
  // needed to bring it back. Otherwise the place this server already copies to,
  // or the S3 settings the vault was backed up with, tested by the server before
  // it keeps them. Then that place's states, newest first. The one chosen becomes
  // the vault, and the card asks for that vault's passphrase.
  //
  // All of it happens inside the first-run frame (.lock-stage): the restore view
  // lies over the space the passphrase fields, message row, button and warning
  // keep, so the card never changes size or moves. Progress and failures go to
  // the status line, as everything else on this card does.
  const lockRestore = document.getElementById("lock-restore");
  const lockRestoreToggle = document.getElementById("lock-restore-toggle");
  const restoreStatus = (text, bad) =>
    setLockStatus(LOCK_RESTORE_STATUS[0], text || LOCK_RESTORE_STATUS[1], !!bad);
  // from: "local" for this server's history, "offsite" for the bucket's.
  const restoreChosen = async (s, list, from) => {
    for (const b of list.querySelectorAll("button")) b.disabled = true;
    restoreStatus(`Restoring revision ${s.rev}…`);
    try {
      await backupRequest("POST", "api/backup/restore", { from, rev: s.rev });
      lockRestoring = false;
      await fetchStore(); // the vault exists now: the card turns to unlocking it
      if (state.vaultSetUp) {
        setLockStatus("lock", "Vault restored: enter its passphrase", false);
        lockMarkArrive("drop"); // the lock of the vault that now exists
      }
      if (lockInput) lockInput.focus();
    } catch (err) {
      restoreStatus(err.message, true);
      for (const b of list.querySelectorAll("button")) b.disabled = false;
    }
  };
  // A vault file picked on this device: the vault it holds becomes this server's,
  // and the card turns to unlocking it.
  const restoreFromFile = () =>
    pickVaultFile(
      async (vault, name) => {
        restoreStatus(`Restoring ${name}…`);
        try {
          await backupRequest("POST", "api/backup/import", vault);
          lockRestoring = false;
          await fetchStore();
          if (state.vaultSetUp) {
            setLockStatus("lock", "Vault restored: enter its passphrase", false);
            lockMarkArrive("drop");
          }
          if (lockInput) lockInput.focus();
        } catch (err) {
          restoreStatus(err.message, true);
        }
      },
      (message) => restoreStatus(message, true),
    );
  const lockRestoreGlyph = (icon, label, onPick) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "icon-btn";
    btn.title = label;
    btn.setAttribute("aria-label", label);
    btn.innerHTML = ICONS[icon];
    btn.addEventListener("click", () => {
      restoreStatus();
      onPick();
    });
    return btn;
  };
  // The line above a list of states or the storage form: where they are, then the
  // file glyph (a vault file from this device), and the storage glyph that leads to
  // other storage (left out where there is no other to choose).
  const lockRestoreHead = (text, title, onOther) => {
    const head = document.createElement("div");
    head.className = "lock-restore-where";
    const where = document.createElement("span");
    where.textContent = text;
    where.title = title;
    head.appendChild(where);
    const glyphs = document.createElement("div");
    glyphs.className = "lock-restore-glyphs";
    glyphs.appendChild(lockRestoreGlyph("directboxReceive", "Restore from a File", restoreFromFile));
    if (onOther) glyphs.appendChild(lockRestoreGlyph("driver2", "Use Other Storage", onOther));
    head.appendChild(glyphs);
    return head;
  };
  // This server's own history, newest first, in the same list as the bucket's.
  // Its storage glyph leads to the bucket this server copies to, or else to the
  // storage form.
  const lockServerList = (states) => {
    const view = document.createElement("div");
    view.className = "lock-restore-list";
    const list = document.createElement("div");
    list.className = "backup-state-list";
    for (const s of states)
      list.appendChild(
        s.unclaimed
          ? buildBackupStateRow(s, UNCLAIMED_STATE)
          : buildBackupStateRow(s, "", () => restoreChosen(s, list, "local")),
      );
    view.append(
      lockRestoreHead("This server", "The history this server keeps of its vault", () =>
        renderLockRestore("bucket"),
      ),
      list,
    );
    return view;
  };
  // The bucket's states, newest first, in a list of fixed height that scrolls:
  // three states or three hundred, the card stays as it is. The line above names
  // the bucket, and its storage glyph goes back to the form.
  const lockRestoreList = (target) => {
    const view = document.createElement("div");
    view.className = "lock-restore-list";
    const head = lockRestoreHead(
      offsiteWhere(target),
      `Bucket ${target.bucket}, folder ${target.prefix}/, at ${target.endpoint}`,
      target.source !== "installer" ? () => renderLockRestore("form") : null,
    );
    const list = document.createElement("div");
    list.className = "backup-state-list";
    list.textContent = "Reading backups…";
    view.append(head, list);
    backupRequest("GET", "api/backup/states")
      .then((data) => {
        list.textContent = "";
        if (data.offsiteError) throw new Error(data.offsiteReason || data.offsiteError);
        const states = data.offsite || [];
        if (!states.length) list.append("No backups there yet");
        for (const s of states)
          list.appendChild(
            s.unclaimed
              ? buildBackupStateRow(s, UNCLAIMED_STATE)
              : buildBackupStateRow(s, "", () => restoreChosen(s, list, "offsite")),
          );
        const newest = list.querySelector("button");
        if (newest) newest.focus();
      })
      .catch((err) => {
        list.textContent = "";
        restoreStatus(err.message, true);
      });
    return view;
  };
  // The storage form, read top to bottom inside the first-run frame: the settings
  // most never need (region, folder) folded into one line on top, with the file
  // glyph at its right where every restore view has it, then two rows of fields
  // where the passphrase fields are, then Find Backups. The chevron opens that line
  // into their two fields in the same space, so nothing below it moves.
  // Fields carry the card's own style: centred, the placeholder as their label.
  // Filled from data/offsite.env when the host's owner left the settings there, so
  // finding the backups is one press.
  const LOCK_STORAGE_ROWS = [
    ["endpoint", "bucket"],
    ["accessKeyId", "secretAccessKey"],
  ];
  const LOCK_STORAGE_MORE = ["region", "prefix"];
  const LOCK_STORAGE_WIDE = new Set(["endpoint"]); // twice its neighbour's width
  const OFFSITE_FIELD = Object.fromEntries(OFFSITE_FIELDS.map((f) => [f.name, f]));
  const lockRestoreForm = (target, preset) => {
    const view = document.createElement("form");
    view.className = "lock-restore-form";
    view.noValidate = true; // the server tests the settings and says what is wrong
    const inputs = {};
    const field = (name) => {
      const f = OFFSITE_FIELD[name];
      const input = document.createElement("input");
      input.id = "offsite-" + name;
      input.className = "lock-input" + (LOCK_STORAGE_WIDE.has(name) ? " is-wide" : "");
      input.type = f.type || "text";
      input.autocomplete = "off";
      if (f.masked) secretField(input, true);
      input.spellcheck = false;
      input.autocapitalize = "off"; // as in buildOffsiteFields
      input.setAttribute("autocorrect", "off");
      input.setAttribute("aria-label", f.label);
      if (f.secret) {
        input.placeholder = target
          ? "Unchanged"
          : preset && preset.keys[name]
            ? `From ${preset.file}`
            : f.label;
      } else {
        input.placeholder = f.label;
        input.value = (target ? f.from(target) : preset && preset.values[name]) || "";
      }
      inputs[name] = input;
      if (!f.masked) return input;
      // The secret gets the passphrase field's reveal eye.
      const wrap = document.createElement("div");
      wrap.className = "lock-input-wrap has-reveal";
      const reveal = document.createElement("button");
      reveal.type = "button";
      reveal.className = "lock-reveal";
      reveal.innerHTML = `<span class="icon-eye">${ICONS.eye}</span><span class="icon-eye-slash">${ICONS.eyeSlash}</span>`;
      const label = (shown) => {
        const text = shown ? "Hide Secret" : "Show Secret";
        reveal.title = text;
        reveal.setAttribute("aria-label", text);
      };
      label(false);
      reveal.addEventListener("click", () => {
        const show = reveal.classList.toggle("revealed");
        showSecret(input, show);
        label(show);
        input.focus();
      });
      wrap.append(input, reveal);
      return wrap;
    };
    const row = (names) => {
      const r = document.createElement("div");
      r.className = "lock-row";
      for (const name of names) r.appendChild(field(name));
      return r;
    };
    const group = document.createElement("div");
    group.className = "lock-inputs-group";
    for (const names of LOCK_STORAGE_ROWS) group.appendChild(row(names));
    const slot = document.createElement("div");
    slot.className = "lock-msg-slot";
    const submit = document.createElement("button");
    submit.type = "submit";
    submit.className = "lock-btn";
    submit.textContent = "Find Backups";
    // The optional settings: one quiet line saying what they are now, and in its
    // place, once opened, their two fields.
    const more = document.createElement("div");
    more.className = "lock-restore-more";
    const toggle = document.createElement("button");
    toggle.type = "button";
    toggle.className = "lock-more-toggle";
    const summary = document.createElement("span");
    const moreRow = row(LOCK_STORAGE_MORE);
    const describe = () => {
      summary.textContent = `Region: ${inputs.region.value.trim() || "auto"}, folder: ${inputs.prefix.value.trim() || "lucid"}`;
    };
    const setOpen = (open) => {
      more.classList.toggle("is-open", open);
      toggle.innerHTML = open ? ICONS.chevronOpen : ICONS.chevron;
      toggle.appendChild(summary);
      toggle.setAttribute("aria-expanded", String(open));
      const text = open ? "Hide Region and Folder" : "Change Region or Folder";
      toggle.title = text;
      toggle.setAttribute("aria-label", text);
      describe();
    };
    toggle.addEventListener("click", () => {
      const open = !more.classList.contains("is-open");
      setOpen(open);
      if (open) inputs.region.focus();
    });
    setOpen(false);
    more.append(
      toggle,
      moreRow,
      lockRestoreGlyph("directboxReceive", "Restore from a File", restoreFromFile),
    );
    view.append(more, group, slot, submit);
    // A new attempt starts clean: typing clears the last failure from the status line.
    view.addEventListener("input", () => {
      describe();
      restoreStatus();
    });
    view.addEventListener("submit", async (e) => {
      e.preventDefault();
      submit.disabled = true;
      submit.textContent = "Testing…";
      restoreStatus();
      try {
        const values = {};
        for (const [name, input] of Object.entries(inputs)) values[name] = input.value.trim();
        await backupRequest("POST", "api/backup/target", values);
        renderLockRestore("bucket");
      } catch (err) {
        restoreStatus(err.message, true);
        submit.disabled = false;
        submit.textContent = "Find Backups";
      }
    });
    return view;
  };
  // Which view opens: "auto" is this server's history when it holds a vault,
  // else the bucket this server copies to, else the storage form. "bucket"
  // starts at the bucket; "form" asks for other storage.
  async function renderLockRestore(view = "auto") {
    if (!lockRestore) return;
    if (view === "auto") {
      let local = [];
      try {
        local = (await backupRequest("GET", "api/backup/states?from=local")).local || [];
      } catch (err) {
        local = []; // the bucket or the form below says what is wrong
      }
      if (local.some((s) => !s.unclaimed)) {
        lockRestore.textContent = "";
        lockRestore.appendChild(lockServerList(local));
        const newest = lockRestore.querySelector(".backup-state-list button");
        if (newest) newest.focus();
        return;
      }
    }
    let offsite = null;
    try {
      offsite = (await backupRequest("GET", "api/backup")).offsite;
    } catch (err) {
      restoreStatus(err.message, true);
    }
    const target = offsite && offsite.target;
    const listing = target && offsite.configured && view !== "form";
    const formTarget = target && target.source !== "installer" ? target : null;
    const preset = listing || formTarget ? null : await loadOffsitePreset();
    lockRestore.textContent = "";
    lockRestore.appendChild(listing ? lockRestoreList(target) : lockRestoreForm(formTarget, preset));
    if (listing) return; // the list focuses its newest state when it arrives
    // Everything already filled in from offsite.env: Enter is the one press.
    const ready =
      preset &&
      preset.values.endpoint &&
      preset.values.bucket &&
      preset.keys.accessKeyId &&
      preset.keys.secretAccessKey;
    const focus = ready
      ? lockRestore.querySelector("button[type=submit]")
      : lockRestore.querySelector("input");
    if (focus) focus.focus();
  }
  if (lockRestoreToggle) {
    lockRestoreToggle.addEventListener("click", () => {
      lockRestoring = !lockRestoring;
      updateLockScreenUI();
      lockMarkRestore(lockRestoring); // the name recovers, the cell re-seals
      if (lockRestoring) renderLockRestore();
      else if (lockInput) lockInput.focus();
    });
  }

  // Show/hide passphrase toggle (eye ↔ eye-slash). Every lock hides it again.
  const lockReveal = document.getElementById("lock-reveal-btn");
  function revealPassphrase(show) {
    showSecret(lockInput, show);
    lockReveal.classList.toggle("revealed", show);
    const label = show ? "Hide Passphrase" : "Show Passphrase";
    lockReveal.title = label;
    lockReveal.setAttribute("aria-label", label);
  }
  if (lockReveal && lockInput) {
    lockReveal.addEventListener("click", () => {
      revealPassphrase(!lockReveal.classList.contains("revealed"));
      lockInput.focus();
    });
  }

  // Caps Lock heads-up. Listened for on the DOCUMENT, not just the field: the
  // key is usually pressed before anyone clicks into the box, and a field-only
  // listener showed nothing until the first character was typed. Mouse events
  // carry the modifier state too, so clicking in with Caps already on reports it
  // immediately. Only KeyboardEvent and MouseEvent expose getModifierState, which
  // is why focus events cannot be used for this.
  const lockCaps = document.getElementById("lock-capslock");
  function capsCheck(e) {
    if (!lockCaps || !e.getModifierState) return;
    if (lockScreen && lockScreen.classList.contains("hidden")) return;
    lockCaps.classList.toggle("hidden", !e.getModifierState("CapsLock"));
  }
  document.addEventListener("keydown", capsCheck);
  document.addEventListener("keyup", capsCheck);
  document.addEventListener("mousedown", capsCheck);

  // ── Vault lock: shared routine for the manual button AND idle auto-lock ──
  async function lockVault() {
    stopLiveSync(); // nothing from elsewhere is merged into a vault that is locking
    applyOffsiteStatus(null); // the next unlock's stream sends it afresh
    await drainSaves(); // J-02 + coalescer: neither a debounced edit nor a flying write may outrun the lock
    clearUnsaved(); // what a failed save left here goes with the key
    // The keys were only ever in memory (SESSION KEYS, S-03): dropping them is the lock.
    state.encryptionKey = null;
    state.writeToken = null;
    state.vaultPlain = false; // nothing may be written until the next decrypt
    // The snapshot is stale from here on; unlock re-reads it from the server.
    // Nulled so nothing can decrypt an old copy by accident.
    state.rawStore = null;
    // The ciphertext cache and the merge base both carry plaintext signatures:
    // they go with the key.
    clearSyncCaches();
    state.syncBase = null;
    state.conflictView = null;
    closePalette();
    closeNoteList();
    closeNoteCard(true);
    forgetHeadings();
    clearNoteTrail(); // the titles and IDs of the way back go with the key
    lockMarkWordsBack(); // the card's own words, before it shows
    document.getElementById("app").classList.add("hidden");
    lockScreen.classList.remove("hidden");
    lockInput.value = lockConfirmInput.value = "";
    revealPassphrase(false); // or the next one would show as it is typed
    if (lockError) {
      lockError.classList.add("hidden");
      lockError.classList.remove("visually-hidden");
    }
    updateLockScreenUI();
    lockBtn.disabled = false;
    lockMarkArrive("seal"); // two lines close on the c; the halves join
  }
  const lockVaultBtn = document.getElementById("btn-lock-vault");
  if (lockVaultBtn) {
    lockVaultBtn.addEventListener("click", (e) => {
      e.preventDefault();
      lockVault();
    });
  }

  // ── Idle auto-lock ──
  // Soft timeout is user-chosen (Off/5/15/30 min, default 5); a fixed 60-min
  // hard ceiling always locks even when soft is Off. Only in-tab activity counts.
  const markActivity = () => {
    idleLastActivity = Date.now();
  };
  ["mousemove", "mousedown", "keydown", "scroll", "touchstart"].forEach((evt) =>
    document.addEventListener(evt, markActivity, { passive: true }),
  );
  setInterval(() => {
    if (!state.encryptionKey) return; // only while unlocked
    if (Date.now() - idleLastActivity >= getAutolockMs()) {
      lockVault();
      return;
    }
    updateVaultShield(); // the warning mark has to be able to appear on its own
  }, 15000);

  // ── Auto-lock timeout picker (footer) ──
  const AUTOLOCK_OPTIONS = [
    { min: 0, label: "Off (60 minutes)" },
    { min: 5, label: "5 minutes" },
    { min: 15, label: "15 minutes" },
    { min: 30, label: "30 minutes" },
  ];
  const btnAutolock = document.getElementById("btn-autolock");
  function autolockLabel() {
    const soft = autolockSoftMin();
    if (soft <= 0)
      return `Auto-Lock (off, ${AUTOLOCK_HARD_CEILING_MIN} minutes at most)`;
    return soft < 1
      ? `Auto-Lock (${Math.round(soft * 60)} seconds)`
      : `Auto-Lock (${soft} minutes)`;
  }
  if (btnAutolock) {
    const syncAutolockLabel = () => {
      btnAutolock.title = autolockLabel();
      btnAutolock.setAttribute("aria-label", autolockLabel());
    };
    syncAutolockLabel();
    btnAutolock.addEventListener("click", (e) => {
      e.stopPropagation();
      const current = autolockSoftMin();
      const rect = btnAutolock.getBoundingClientRect();
      const items = AUTOLOCK_OPTIONS.map((o) => ({
        label: o.label,
        // Same marking rule as the theme and font menus: colour says which one is
        // current. These entries are durations and have no glyph of their own.
        active: o.min === current,
        icon:
          o.min === current
            ? ICONS.watchStatus
            : '<span class="menu-icon-blank"></span>',
        action: () => {
          localStorage.setItem("lucid-autolock-min", String(o.min));
          idleLastActivity = Date.now();
          syncAutolockLabel();
          updateVaultShield();
        },
      }));
      showTreeContextMenu(rect.left, rect.top, items);
    });
  }

  // The footer's two status badges each open their own panel, in one place
  // (#server-panel), anchored on its badge like every other floating panel: no
  // backdrop, no title, no close control. The next click anywhere else dismisses
  // it, and any real menu replaces it. On a phone it rises as a bottom sheet.
  //
  //   cloud badge   the cloud panel: saving, live sync and the off-site copy. Its
  //                 head is one row, the off-site status on the left and the
  //                 controls on the right (off-site storage, restore, force
  //                 sync); its view says in words what the badge shows. Storage
  //                 and restore each open a view in its place, and give it back
  //                 when pressed again.
  //   server badge  the server panel: the server's health and uptime in the
  //                 head, and its request log, polled every 2 s while open (the
  //                 server leaves those polls out of the log itself). Every save
  //                 and every live connection opening and closing is a line.
  const syncBadge = document.getElementById("save-indicator");
  const runtimeEl = document.getElementById("runtime-indicator");
  const serverPanel = document.getElementById("server-panel");
  if (syncBadge && serverPanel) {
    let logPollTimer = null;
    let panelKind = null; // "cloud" | "server" while open
    let serverView = "status";
    let lastOffsite = null;
    // The first status read after the cloud panel opens. The storage view shows
    // what is connected, so it waits for this; the other views do not.
    let statusLoaded = Promise.resolve();
    const closeServerPanel = () => {
      if (logPollTimer) {
        clearInterval(logPollTimer);
        logPollTimer = null;
      }
      panelKind = null;
      serverPanel.classList.add("hidden");
    };
    closeServerPanelHook = closeServerPanel;
    const renderServerLog = async () => {
      const logEl = serverPanel.querySelector(".server-log");
      if (!logEl) return;
      try {
        const res = await fetch(apiPath("api/log"), { cache: "no-store", headers: authHeaders() });
        if (!res.ok) throw new Error("HTTP " + res.status);
        const data = await res.json();
        // Follow the tail only while the user is already at the bottom.
        const atBottom =
          logEl.scrollHeight - logEl.scrollTop - logEl.clientHeight < 8;
        logEl.textContent =
          (data.lines || []).join("\n") ||
          "No requests logged since the server started.";
        if (atBottom) logEl.scrollTop = logEl.scrollHeight;
      } catch (e) {
        logEl.textContent = "Log unavailable: server unreachable.";
      }
    };
    // The head's status line (offsiteStatusLine). Painted at once from what the
    // live stream last sent, read afresh when the panel opens, and kept current
    // by the stream from then on: no polling.
    const paintBackupStatus = (offsite) => {
      const el = serverPanel.querySelector(".server-backup-line");
      if (!el) return;
      const line = offsiteStatusLine(offsite);
      el.textContent = line.text;
      el.title = line.detail;
      el.classList.toggle("error", line.bad);
      // A touch screen shows no tooltip: what it adds is written under the line
      // (the element exists only there, see buildCloudHead), and the panel is
      // measured again when that changes, as it is for a long status.
      const more = serverPanel.querySelector(".server-backup-detail");
      const said = line.detail !== line.text ? line.detail : "";
      if (more && more.textContent !== said) {
        more.textContent = said;
        if (!serverPanel.classList.contains("hidden")) placeServerPanel();
      }
    };
    const renderBackupStatus = async () => {
      try {
        const res = await fetch(apiPath("api/backup"), { cache: "no-store", headers: authHeaders() });
        if (!res.ok) throw new Error("HTTP " + res.status);
        lastOffsite = (await res.json()).offsite;
        paintBackupStatus(lastOffsite);
      } catch (e) {
        const el = serverPanel.querySelector(".server-backup-line");
        if (!el) return;
        el.textContent = "Off-site backup: status unavailable";
        el.title = el.textContent;
        el.classList.add("error");
        const more = serverPanel.querySelector(".server-backup-detail");
        if (more) more.textContent = "";
      }
    };
    offsiteStatusHook = (status) => {
      if (!status || panelKind !== "cloud" || serverPanel.classList.contains("hidden"))
        return;
      lastOffsite = status;
      paintBackupStatus(status);
    };
    // The cloud panel's own view: what the cloud badge shows, in words, one line
    // each. The last save, then the live connection that brings in changes made
    // elsewhere. Painted again whenever the badge changes (showSave).
    const liveSyncLine = () => {
      if (liveState === "open")
        return { text: "Live sync: connected, changes made elsewhere arrive as they land", bad: false };
      if (liveState === "retrying")
        return {
          text: `Live sync: lost at ${new Date(liveDownSince).toLocaleTimeString()}, reconnecting by itself`,
          bad: liveDownShown(),
        };
      if (liveState === "connecting") return { text: "Live sync: connecting", bad: false };
      return { text: "Live sync: off", bad: false };
    };
    const paintCloudStatus = () => {
      const view = serverPanel.querySelector(".cloud-status");
      if (!view) return;
      view.textContent = "";
      for (const line of [
        { text: lastSave.message || "Synced to vault", bad: lastSave.cls === "error" },
        liveSyncLine(),
      ]) {
        const p = document.createElement("p");
        p.textContent = line.text;
        if (line.bad) p.className = "error";
        view.appendChild(p);
      }
    };
    cloudStatusHook = () => {
      if (panelKind === "cloud" && !serverPanel.classList.contains("hidden"))
        paintCloudStatus();
    };
    // The server panel's head: the server badge's own words, kept current with it.
    const paintServerHead = () => {
      const el = serverPanel.querySelector(".server-health-line");
      if (!el || !runtimeEl) return;
      el.textContent = runtimeEl.title;
      el.classList.toggle("error", runtimeEl.classList.contains("error"));
    };
    if (runtimeEl)
      new MutationObserver(paintServerHead).observe(runtimeEl, {
        attributes: true,
        attributeFilter: ["title", "class"],
      });
    // Anchored to its control and clamped on screen like every menu — but
    // BOTTOM-anchored: the badge sits at the screen's foot, and the log
    // grows while the panel is open. With the bottom edge pinned just
    // above the badge, growth goes upward; the height cap is the space
    // between badge and viewport top, past which the view scrolls instead
    // of the panel leaving the window. Terminal viewport: the panel freezes
    // at the size its view opened with (content, clamped by the cap). New
    // lines scroll within — the window never grows in any direction, and
    // the scrollback stays reachable. A new view measures afresh.
    const placeServerPanel = () => {
      // Phones: a bottom sheet (styles.css .as-sheet), its height capped at most
      // of the screen and frozen the same way, so the log still scrolls inside it
      // rather than growing it. A desktop never takes this branch.
      const asSheet = isCompactLayout();
      serverPanel.classList.toggle("as-sheet", asSheet);
      if (asSheet) {
        // Of the visible area (initVisibleArea): the room above the keyboard
        // when one is up, which iOS does not take from innerHeight.
        const vv = window.visualViewport;
        serverPanel.style.left = "";
        serverPanel.style.top = "";
        serverPanel.style.bottom = "";
        serverPanel.style.maxHeight =
          Math.floor((vv ? vv.height : window.innerHeight) * 0.85) + "px";
        serverPanel.style.height = "";
        serverPanel.style.height = serverPanel.offsetHeight + "px";
        return;
      }
      const anchor = panelKind === "server" && runtimeEl ? runtimeEl : syncBadge;
      const r = anchor.getBoundingClientRect();
      const w = serverPanel.offsetWidth;
      let posX = r.left;
      if (posX + w > window.innerWidth - 8)
        posX = Math.max(8, window.innerWidth - w - 8);
      // On a touch screen (a tablet) the panel keeps to the visible area
      // (initVisibleArea): an iPad's keyboard covers the badge it rises from.
      // Without touch these are the badge's own numbers, as they always were.
      const vv = window.visualViewport;
      const fit = vv && isTouchPointer();
      const foot = fit ? Math.min(r.top - 8, vv.offsetTop + vv.height - 8) : r.top - 8;
      const pageBottom = fit ? document.documentElement.clientHeight : window.innerHeight;
      serverPanel.style.left = posX + "px";
      serverPanel.style.top = "auto";
      serverPanel.style.bottom = pageBottom - foot + "px";
      serverPanel.style.maxHeight = foot - (fit ? vv.offsetTop : 0) - 8 + "px";
      serverPanel.style.height = "";
      serverPanel.style.height = serverPanel.offsetHeight + "px";
    };

    // A panel open on a touch screen while the screen changes size (a phone
    // turned, the keyboard coming up under the storage fields) is measured
    // again, or it keeps the height it opened with and runs off the top of the
    // screen or under the keyboard. Only on a touch screen: a desktop's panel
    // keeps the size it opened with, as it always has. iOS reports its keyboard
    // only to visualViewport, never as a window resize.
    const replaceSheet = () => {
      if (
        !serverPanel.classList.contains("hidden") &&
        (serverPanel.classList.contains("as-sheet") || isTouchPointer())
      )
        placeServerPanel();
    };
    window.addEventListener("resize", replaceSheet);
    if (window.visualViewport) window.visualViewport.addEventListener("resize", replaceSheet);

    // A message in a panel view, and the panel measured again around it: the
    // panel grows to fit what it says instead of scrolling it out of sight.
    const panelSays = (el, text, tone) => {
      showBackupResult(el, text, tone);
      placeServerPanel();
    };

    // Off-site storage: the fields and one row under them, a failure's words on
    // the left and the buttons on the right. Connecting needs no words when it
    // works: the panel goes back to its status, the status line names the
    // bucket, and the cloud badge gains its line.
    const buildConnectView = (preset) => {
      const t = lastOffsite && lastOffsite.target;
      const view = document.createElement("form");
      view.className = "server-panel-view backup-form";
      view.noValidate = true; // the server tests the settings and says what is wrong
      if (t && t.source === "installer") {
        const fixed = document.createElement("p");
        fixed.className = "backup-note";
        fixed.textContent = `Set by the installer: ${offsiteWhere(t)}, folder ${t.prefix}/. Change it in .env next to docker-compose.yml, then run docker compose up -d.`;
        view.appendChild(fixed);
        return view;
      }
      const { fields, values } = buildOffsiteFields(t, preset);
      const actions = document.createElement("div");
      actions.className = "modal-actions backup-actions";
      const result = document.createElement("p");
      result.className = "backup-result";
      result.setAttribute("role", "status");
      actions.appendChild(result);
      if (t) {
        const disconnect = document.createElement("button");
        disconnect.type = "button";
        disconnect.className = "btn-modal-secondary";
        disconnect.textContent = "Disconnect";
        disconnect.addEventListener("click", async () => {
          const ok = await showConfirmModal(
            "Disconnect Storage",
            `Stop copying saves to ${offsiteWhere(t)}? The copies already there stay.`,
            { confirmLabel: "Disconnect", icon: "driver2" },
          );
          if (!ok) return;
          try {
            await backupRequest("DELETE", "api/backup/target");
            await renderBackupStatus();
            setServerView("status");
          } catch (err) {
            panelSays(result, err.message, "error");
          }
        });
        actions.appendChild(disconnect);
      }
      const submit = document.createElement("button");
      submit.type = "submit";
      submit.className = "btn-modal-primary";
      submit.textContent = "Connect";
      actions.appendChild(submit);
      view.append(fields, actions);
      view.addEventListener("submit", async (e) => {
        e.preventDefault();
        submit.disabled = true;
        submit.textContent = "Testing…";
        panelSays(result, "", "");
        try {
          await backupRequest("POST", "api/backup/target", values());
          await renderBackupStatus();
          setServerView("status");
        } catch (err) {
          panelSays(result, err.message, "error");
          submit.disabled = false;
          submit.textContent = "Connect";
        }
      });
      return view;
    };

    // The states a restore can bring back: this server's history and the bucket's,
    // one row per revision, newest first. Only a state that is not on this server
    // says where it is: it is fetched from the bucket first.
    const loadStates = async (list, result) => {
      try {
        const data = await backupRequest("GET", "api/backup/states");
        const byRev = new Map();
        for (const s of data.local || [])
          byRev.set(s.rev, { ...s, here: true, there: false });
        for (const s of data.offsite || []) {
          const known = byRev.get(s.rev);
          if (known) known.there = true;
          else byRev.set(s.rev, { ...s, here: false, there: true, live: false });
        }
        const states = [...byRev.values()].sort((a, b) => b.rev - a.rev);
        list.textContent = "";
        if (data.offsiteError) {
          const warn = document.createElement("p");
          warn.className = "backup-result error";
          warn.textContent = data.offsiteReason || data.offsiteError;
          list.appendChild(warn);
        }
        if (!states.length) list.append("No states yet");
        // The newest state with the live vault's content is the current one; an
        // older one with the same content (what a restore brought back) is the same.
        let liveShown = false;
        for (const s of states) {
          if (s.live) {
            list.appendChild(buildBackupStateRow(s, liveShown ? "same as current" : "current"));
            liveShown = true;
          } else if (s.unclaimed) {
            list.appendChild(buildBackupStateRow(s, UNCLAIMED_STATE));
          } else {
            list.appendChild(
              buildBackupStateRow(s, s.here ? "" : "off-site only", () => confirmAndRestore(s, list, result)),
            );
          }
        }
      } catch (err) {
        list.textContent = err.message;
      }
      placeServerPanel();
    };
    // A restore that works says nothing either: the list comes back with the
    // restore on top as the current state, and the open note shows it.
    const confirmAndRestore = async (s, list, result) => {
      const ok = await showConfirmModal(
        `Restore Revision ${s.rev}`,
        `Return the vault to how it was on ${formatStateTime(s.writtenAt)} (${backupStateWhat(s)})? The current vault is kept, so this can be undone.`,
        { confirmLabel: "Restore", icon: "driverRefresh", tone: "primary" },
      );
      if (!ok) return;
      for (const b of list.querySelectorAll("button")) b.disabled = true;
      panelSays(result, `Restoring revision ${s.rev}…`, "");
      try {
        // Typing not yet saved is saved first, so it is part of the state the
        // restore replaces, not carried on top of the restored one.
        await flushPendingSave();
        const pending = pendingSave();
        if (pending) await pending;
        await backupRequest("POST", "api/backup/restore", {
          from: s.here ? "local" : "offsite",
          rev: s.rev,
        });
        showBackupResult(result, "", "");
      } catch (err) {
        showBackupResult(result, err.message, "error");
      }
      loadStates(list, result);
    };
    // The vault as one file. Downloading saves first, so the file holds what was
    // just typed. Restoring a file with the same vault works as any restore: the
    // list comes back with it on top. A file holding a different vault locks this
    // tab once it is in, and the card asks for that vault's passphrase.
    const downloadVault = async (result) => {
      showBackupResult(result, "", "");
      try {
        await flushPendingSave();
        const pending = pendingSave();
        if (pending) await pending;
        const headers = {};
        if (state.writeToken) headers.Authorization = "Bearer " + state.writeToken;
        let res;
        try {
          res = await fetch(apiPath("api/backup/export"), { headers, cache: "no-store" });
        } catch (err) {
          throw new Error("Server unreachable");
        }
        if (!res.ok) {
          const data = await res.json().catch(() => ({}));
          throw new Error(data.message || `Server refused (HTTP ${res.status})`);
        }
        // Named by this device's date, the day the person sees, not the server's.
        const d = new Date();
        const day = [d.getFullYear(), d.getMonth() + 1, d.getDate()]
          .map((n) => String(n).padStart(2, "0"))
          .join("-");
        const url = URL.createObjectURL(await res.blob());
        const a = document.createElement("a");
        a.href = url;
        a.download = `lucid-${day}.lucid`;
        // The link's click is not a click elsewhere: the panel stays open.
        a.addEventListener("click", (e) => e.stopPropagation());
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
      } catch (err) {
        panelSays(result, err.message, "error");
      }
    };
    const restoreVaultFile = (list, result) =>
      pickVaultFile(
        async (vault, name) => {
          const other = !isSameVault(vault);
          const what = backupStateWhat({
            notes: vault.notes.length,
            folders: (vault.folders || []).length,
          });
          const ok = await showConfirmModal(
            "Restore from a File",
            `Replace the vault with the one in ${name} (${what})? The current vault is kept, so this can be undone.` +
              (other ? " It is a different vault: you unlock it with its own passphrase." : ""),
            { confirmLabel: "Restore", icon: "directboxReceive", tone: "primary" },
          );
          if (!ok) return;
          for (const b of list.querySelectorAll("button")) b.disabled = true;
          panelSays(result, `Restoring ${name}…`, "");
          try {
            // Typing not yet saved is saved first, so it is part of the vault the
            // file replaces, and can be gone back to.
            await flushPendingSave();
            const pending = pendingSave();
            if (pending) await pending;
            await backupRequest("POST", "api/backup/import", vault);
          } catch (err) {
            showBackupResult(result, err.message, "error");
            loadStates(list, result);
            return;
          }
          if (other) {
            closeServerPanel();
            await lockVault();
            setLockStatus("lock", "Vault restored: enter its passphrase", false);
            return;
          }
          showBackupResult(result, "", "");
          loadStates(list, result);
        },
        (message) => panelSays(result, message, "error"),
      );
    // One of the view's actions: a row like a menu's, its glyph and its words.
    const panelAction = (icon, label, onPick) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "context-menu-item";
      btn.innerHTML = `${ICONS[icon]}<span>${escapeHtml(label)}</span>`;
      btn.addEventListener("click", onPick);
      return btn;
    };
    const buildRestoreView = () => {
      const view = document.createElement("div");
      view.className = "server-panel-view backup-form";
      const result = document.createElement("p");
      result.className = "backup-result";
      result.setAttribute("role", "status");
      const list = document.createElement("div");
      list.className = "backup-state-list";
      list.textContent = "Reading states…";
      const actions = document.createElement("div");
      actions.append(
        panelAction("directboxSend", "Download the Vault", () => downloadVault(result)),
        panelAction("directboxReceive", "Restore from a File", () => restoreVaultFile(list, result)),
      );
      const divider = document.createElement("div");
      divider.className = "context-menu-divider";
      view.append(actions, divider, result, list);
      loadStates(list, result);
      return view;
    };
    const buildLogView = () => {
      const logEl = document.createElement("pre");
      logEl.className = "server-panel-view server-log";
      return logEl;
    };
    const buildStatusView = () => {
      const view = document.createElement("div");
      view.className = "server-panel-view cloud-status";
      view.setAttribute("role", "status");
      return view;
    };
    const SERVER_VIEWS = {
      status: buildStatusView,
      connect: buildConnectView,
      restore: buildRestoreView,
      log: buildLogView,
    };
    // The cloud panel's controls, in order: a view's control opens that view and,
    // pressed again, gives the status back. Force sync leaves the panel open, so
    // the status shows the save it forces: as a flush it is nearly obsolete
    // (typing debounces, structural ops save instantly, lock and unload drain,
    // Ctrl+S remains), but it is a retry lever a person can reach after a failed
    // write, without waiting for the automatic one.
    const CLOUD_PANEL_CONTROLS = [
      { view: "connect", icon: "driver2", label: "Off-Site Storage" },
      { view: "restore", icon: "driverRefresh", label: "Restore a Saved State" },
      {
        icon: "cloudChange",
        label: "Force Sync",
        action: () => {
          flushPendingSave();
          requestSave();
        },
      },
    ];
    const setServerView = async (view) => {
      serverView = view;
      for (const b of serverPanel.querySelectorAll(".server-panel-controls [data-view]"))
        b.setAttribute("aria-pressed", String(b.dataset.view === view));
      // The storage view shows the storage connected now, or else what
      // data/offsite.env holds.
      let preset = null;
      if (view === "connect") {
        await statusLoaded;
        if (!(lastOffsite && lastOffsite.target)) preset = await loadOffsitePreset();
      }
      // The control pressed last wins: a view still waiting is not put in over it.
      if (serverView !== view) return;
      const next = SERVER_VIEWS[view](preset);
      const old = serverPanel.querySelector(".server-panel-view");
      if (old) old.replaceWith(next);
      else serverPanel.appendChild(next);
      if (view === "log") await renderServerLog();
      if (view === "status") paintCloudStatus();
      placeServerPanel();
      if (view === "log") next.scrollTop = next.scrollHeight;
      else {
        const first = next.querySelector("input");
        if (first) first.focus();
      }
    };
    const buildCloudHead = (head) => {
      const backupLine = document.createElement("div");
      backupLine.className = "server-backup-line";
      head.appendChild(backupLine);
      const controls = document.createElement("div");
      controls.className = "server-panel-controls";
      for (const c of CLOUD_PANEL_CONTROLS) {
        const btn = document.createElement("button");
        btn.className = "icon-btn";
        btn.type = "button";
        btn.title = c.label;
        btn.setAttribute("aria-label", c.label);
        btn.innerHTML = ICONS[c.icon];
        if (c.view) {
          btn.dataset.view = c.view;
          btn.setAttribute("aria-pressed", "false");
          btn.addEventListener("click", () =>
            setServerView(serverView === c.view ? "status" : c.view),
          );
        } else {
          btn.addEventListener("click", c.action);
        }
        controls.appendChild(btn);
      }
      head.appendChild(controls);
      if (isTouchPointer()) {
        // Under the head's row (styles.css): why a copy fails, which a desktop
        // reads in the status line's tooltip.
        const more = document.createElement("div");
        more.className = "server-backup-detail";
        head.appendChild(more);
      }
    };
    const openPanel = async (kind) => {
      closeContextMenu(); // one floating panel at a time, like the menus
      if (logPollTimer) {
        clearInterval(logPollTimer);
        logPollTimer = null;
      }
      panelKind = kind;
      serverPanel.innerHTML = "";
      serverPanel.dataset.kind = kind;
      const head = document.createElement("div");
      head.className = "server-panel-head";
      if (kind === "server") {
        const health = document.createElement("div");
        health.className = "server-health-line";
        health.setAttribute("role", "status");
        head.appendChild(health);
      } else buildCloudHead(head);
      serverPanel.appendChild(head);
      // A sheet before it shows, so it rises from the bottom edge rather than
      // growing like the desktop panel (ENTRANCES AND EXITS, styles.css).
      serverPanel.classList.toggle("as-sheet", isCompactLayout());
      serverPanel.classList.remove("hidden");
      if (kind === "server") {
        // The head says what the badge says now, then what the server answers
        // when asked again; the log is there at once and polls from then on.
        paintServerHead();
        updateRuntimeIndicator();
        await setServerView("log");
        // Closed or switched while the log was on its way: no poll for a panel
        // nobody sees.
        if (panelKind !== "server" || serverPanel.classList.contains("hidden") || logPollTimer)
          return;
        logPollTimer = setInterval(renderServerLog, 2000);
        return;
      }
      // The status and the controls are there at once. The status line shows
      // what the live stream last sent, then what the server says now; the panel
      // is measured again then, because a long status wraps.
      if (offsiteStatus) paintBackupStatus((lastOffsite = offsiteStatus));
      statusLoaded = renderBackupStatus();
      setServerView("status");
      await statusLoaded;
      if (panelKind === "cloud" && !serverPanel.classList.contains("hidden"))
        placeServerPanel();
    };
    // A badge opens its panel, closes it when pressed again, and takes the place
    // over from the other badge's panel.
    const togglePanel = (kind) => {
      if (!serverPanel.classList.contains("hidden") && panelKind === kind) closeServerPanel();
      else openPanel(kind);
    };
    for (const [badge, kind] of [
      [syncBadge, "cloud"],
      [runtimeEl, "server"],
    ]) {
      if (!badge) continue;
      badge.addEventListener("click", (e) => {
        e.stopPropagation();
        togglePanel(kind);
      });
      badge.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          e.stopPropagation();
          togglePanel(kind);
        }
      });
    }
    serverPanel.addEventListener("click", (e) => e.stopPropagation());
    // A dialog the panel opened (disconnect, restore) is part of its work, so a
    // click in it does not count as a click elsewhere.
    document.addEventListener("click", (e) => {
      if (e.target.closest && e.target.closest(".modal-backdrop")) return;
      closeServerPanel();
    });
  }

  // After every desktop control is wired: its listeners run after theirs.
  initPhoneLayout();

  // Every page load starts locked: the keys exist only in a page's memory.
  removeLegacySessionKeys();
  lockScreen.classList.remove("hidden");
  updateLockScreenUI();
  // The lock mark is built once its font is ready; then the card arrives: the
  // lock drops into place, or a first run rises.
  lockMarkInit().then(() => {
    if (lockScreenShown())
      lockMarkArrive(state.storeLoaded && !state.vaultSetUp ? "rise" : "drop");
  });

  document.addEventListener("keydown", (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key === "s") {
      e.preventDefault();
      triggerAutoSave();
    }
  });
});
