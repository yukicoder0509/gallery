# Gallery — Product Requirements Document

**Version 1.1 — Reading modes, folder path display.** Builds on `PRD_v1.0_Upload_Browse_Folders.md` (same product, same persona, same data model). This version is scoped to artwork-viewing UX and folder-location awareness only.

## 1. Overview

Two operational improvements requested after using the v1.0 MVP:

1. Artwork detail currently has one fixed way to move through a multi-page artwork. Add a horizontal (paged) mode and a vertical (continuous scroll) mode, user-selectable, aiming for a reading experience comparable to Pixiv's viewer.
2. The v1.0 UI intentionally collapsed folder location down to a single truncated label to save space on mobile. That's too little — the user should always be able to tell exactly where an artwork lives, and where they're choosing to file it.

No schema or migration changes. This is UI/interaction work on top of the existing `artworks`/`folders` data.

## 2. Goals (v1.1)

- Two artwork inspection modes — horizontal (paged) and vertical (continuous scroll) — switchable via a single global toggle.
- Horizontal mode: tap-zone navigation, 1:1 finger-tracked swipe with rubber-band bounce at the first/last page, pinch-to-zoom with correct pan-vs-navigate gesture arbitration.
- Vertical mode: lazy-loaded continuous scroll through all pages.
- Desktop parity without gestures: click left/right thirds, arrow-key navigation.
- Tappable folder path reveal on the artwork detail page.
- Full folder path shown in every folder picker (upload form, move dialog).

## 3. Non-goals (v1.1)

- Per-artwork reading-mode override — the toggle is global only, not saved per artwork.
- RTL / manga-style reversed reading order (left = previous, right = next, always).
- Any change to the gallery grid — cards stay exactly as in v1.0 (single folder tag, no path).
- Any schema, migration, or data-model change.

## 4. User Stories

### Epic E — Reading modes

**E1. Toggle reading mode**
As the user, I want a persistent icon in the artwork detail toolbar to switch between horizontal and vertical modes, so that I can read multi-page artworks the way I prefer.
- Acceptance: toggle is visible whenever an artwork has more than one page; hidden for single-image artworks; selection is stored in `localStorage` and applies to every artwork opened afterward, with no per-artwork override.

**E2. Horizontal mode — tap navigation**
As the user, I want to tap the left or right third of the image to move to the previous/next page, and tap the middle third to toggle the surrounding chrome, so that I can navigate one-handed.
- Acceptance: three invisible tap zones over the image; left = previous page, right = next page, middle = show/hide title, description, source link, and folder label.

**E3. Horizontal mode — drag/swipe with rubber-band**
As the user, I want the image to follow my finger when I swipe, and bounce back at the first or last page, so that navigation feels like a native photo app.
- Acceptance: image translates 1:1 with touch during drag; releasing past a threshold advances/returns with an easing animation; releasing short of the threshold, or dragging past the first/last page, snaps back with a rubber-band animation; the swipe container uses `overscroll-behavior-x: none` and `touch-action: pan-y` so Safari's edge-swipe-back gesture and native overscroll bounce never fire during the drag.

**E4. Horizontal mode — pinch-to-zoom**
As the user, I want to pinch-zoom into a page to inspect detail.
- Acceptance: pinch zooms the current page only; while zoomed in, single-finger drag pans the image instead of navigating; the page must return to its default zoom level (double-tap or pinch back out) before swipe-to-navigate re-engages.

**E5. Vertical mode — continuous scroll**
As the user, I want all pages stacked and scrollable top to bottom, so that I can read a sequence continuously without tapping through it.
- Acceptance: pages render in `page_index` order; each image lazy-loads as it approaches the viewport rather than all loading up front; a correctly-sized placeholder (using the image's stored `width`/`height`) holds its place to avoid layout shift while loading.

**E6. Desktop navigation**
As the user, I want to navigate with clicks and arrow keys on desktop, so the reader works well without touch.
- Acceptance: clicking the left/right thirds behaves like the mobile tap zones; left/right arrow keys move to the previous/next page; no drag-to-pan or swipe gesture exists for mouse input — desktop is click- and keyboard-only.

### Epic F — File path display

**F1. Reveal ancestor folders on the detail page**
As the user, I want to tap the folder label on an artwork's detail page to see its full location, so that I know exactly where it's filed without leaving the page.
- Acceptance: the folder label shows its current truncated/short form by default (unchanged from v1.0); tapping it opens a popover/sheet listing every ancestor folder from root down to the artwork's folder, each rendered as a tappable link that navigates to that folder's view. Artworks with no folder show an explicit "Unfiled" label rather than nothing.

**F2. Full path in folder pickers**
As the user, I want folder selection (on upload, and when moving an artwork) to show each option's full path, not just its name, so I can tell apart same-named folders in different branches.
- Acceptance: the folder picker shows the complete path for every option (e.g. "Sketches / Character studies"). Long paths are truncated from the front (path prefix), keeping the folder's own name fully visible, since that's the most identifying part. Implemented as a custom combobox/listbox rather than a native `<select>`, since native option elements can't be styled or truncated.

## 5. Technical notes

- Reading-mode preference: single `localStorage` key (e.g. `gallery:reading-mode`), read on mount. No server-side persistence — this remains a single-user app.
- Horizontal reader: custom touch/pointer-event component (translateX tracking, ease-out snap animation on release). `overscroll-behavior-x: none` + `touch-action: pan-y` on the container to suppress Safari's native swipe-back and bounce; verify on an actual iOS device, since Safari's gesture-suppression behavior has been inconsistent across versions.
- Pinch-to-zoom: no existing dependency covers this — decide whether to hand-roll (pointer-distance tracking) or bring in a small gesture library before implementation starts.
- Folder picker: replaces the plain `<select>` used in the v1.0 upload/move UI with a custom combobox. Requires `lib/folders.ts` to expose full path strings per folder (e.g. a `listFoldersWithPaths()` query returning each folder plus its resolved ancestor chain), not just folder names.

## 6. Success criteria

- Switching reading modes is instant — no reload, no visible flash.
- Horizontal mode gestures feel comparable to a native photo app (1:1 tracking, no jank) tested on a real mobile device.
- No accidental browser back-navigation or page-level bounce while swiping through an artwork on iOS Safari.
- At a glance, the user can tell which folder an artwork lives in, and can reach the full path in one tap.

## 7. Open questions

- Should the ancestor-folder popover (F1) also let the user move the artwork directly from that view, or stay navigation-only for v1.1, with "move" remaining a separate action?
- Confirm the combobox for F2 is worth building now versus a simpler stopgap (e.g. plain `<select>` with path truncated in the middle) if time is tight — flagging since it's the one piece of new, non-trivial UI infrastructure in this version.
