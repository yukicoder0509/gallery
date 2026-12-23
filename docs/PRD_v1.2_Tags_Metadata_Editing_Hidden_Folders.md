# Gallery — Product Requirements Document

**Version 1.2 — Tags, metadata editing, hidden folders.** Builds on `PRD_v1.0_Upload_Browse_Folders.md` and `PRD_v1.1_Reading_Modes_Path_Display.md` (same product, same persona). This version adds three independent, user-requested capabilities on top of the working v1.0/v1.1 gallery.

## 1. Overview

Three gaps identified after using v1.0/v1.1 day to day:

1. Tags exist in the schema (`tags`, `artwork_tags`) but were never exposed in the UI — the user wants to actually tag artworks.
2. Metadata is currently write-once: title/description/source can be set on upload but never corrected afterward short of deleting and re-uploading.
3. The folder tree is one flat list with no way to keep rarely-browsed or "junk drawer" folders out of the way without deleting them.

Unlike v1.1, this version **does** require a schema change (a `hidden` flag on `folders`) and starts using the existing `tags`/`artwork_tags` tables for the first time.

## 2. Goals (v1.2)

- Tag artworks with one or more free-form tags, on upload and from the detail page; view and remove tags on the detail page.
- A dedicated place to manage all tags: see every tag that exists, rename or delete one, and browse everything filed under it.
- Edit an artwork's title, description, source URL, and source type after upload, without re-uploading.
- Mark any folder as hidden; hidden folders (and their contents) are excluded from default browsing.
- A single "show hidden folders" switch that reveals them everywhere when turned on.

## 3. Non-goals (v1.2)

- Merging two tags into one — renaming a tag to a name that already exists is blocked with an error, not merged. Revisit if near-duplicate tags actually become a problem in practice.
- Tag-based filtering *within* the main gallery grid (e.g. clickable tag chips on artwork cards, or a filter control on `/`) — Epic J's per-tag browse view covers "see everything with this tag" for now; a grid-level filter UI can come later if needed.
- Namespaced/structured tags (e.g. `artist:`, `character:` prefixes) surfaced in the UI — the `namespace` column exists in the schema but this version treats all user-created tags as one flat namespace.
- Editing images themselves: replacing a page's file, reordering pages, or adding/removing pages from an existing artwork. Still deferred to a future version, same as v1.0.
- Bulk tag or metadata editing across multiple artworks at once.
- Hiding individual artworks (independent of their folder) — only whole folders can be hidden in this version.
- Any auth/permissions layer around hidden folders — "hidden" means *decluttered from default view*, not access-controlled or private. This remains a single-user app with no auth.

## 4. User Stories

### Epic G — Tags

**G1. Add tags to an artwork**
As the user, I want to add one or more tags to an artwork from its detail page, so that I can categorize it and find related pieces later.
- Acceptance: detail page has a tag editor (visible in the same area as the folder picker); typing a name and pressing Enter/comma adds it as a chip; existing tag names are suggested via autocomplete as the user types; a name with no existing match creates a new `tags` row on save; each artwork can have any number of tags, with no duplicates.

**G2. Remove a tag from an artwork**
As the user, I want to remove a tag I no longer want on an artwork, so my tagging stays accurate.
- Acceptance: each tag chip has a remove control; removing it deletes only the `artwork_tags` row — the `tags` row itself is left in place even if no artwork references it anymore, since it may be reused later.

**G3. Tag on upload**
As the user, I want to add tags while uploading a new artwork, so I don't have to reopen it afterward just to tag it.
- Acceptance: the upload form includes the same tag editor as the detail page; tags entered there are created/assigned as part of the same submit that creates the artwork.

**G4. See an artwork's tags**
As the user, I want to see an artwork's tags on its detail page at a glance, so I know how it's categorized without opening an edit mode.
- Acceptance: tags render as a chip list on the detail page whenever the artwork has at least one; no chips shown (not even an empty state) when it has none, matching the existing minimal-metadata pattern (e.g. how `description` is only rendered when present).

### Epic H — Metadata editing

**H1. Edit artwork metadata**
As the user, I want to edit an artwork's title, description, source URL, and source type after upload, so I can fix typos or fill in details I skipped originally.
- Acceptance: an "Edit" action (overflow menu on the detail page, alongside move/delete) opens a form pre-filled with the artwork's current title, description, source URL, and source type; saving updates the `artworks` row and the detail page reflects the new values immediately with no reload.

**H2. Validate edits the same way as upload**
As the user, I want the same validation editing that I get uploading, so I can't save an artwork with an empty title.
- Acceptance: title remains required (matching A1's upload validation); description, source URL, and source type stay optional; an empty title blocks save with the same readable error style used on the upload form.

**H3. Cancel an edit without side effects**
As the user, I want to back out of an edit without saving, so exploring the form doesn't risk changing anything.
- Acceptance: a cancel/close control discards in-progress form changes and returns to the normal detail view; nothing is written until the user explicitly saves.

### Epic I — Hidden folders

**I1. Hide a folder**
As the user, I want to mark a folder as hidden, so folders I rarely browse stop cluttering my folder tree and the gallery grid by default.
- Acceptance: folder actions (overflow menu on `/folders/[id]`, and the equivalent control in the sidebar tree) include a "Hide folder" toggle; hidden state is a boolean column on `folders`; hiding a folder hides its entire subtree (subfolders don't need to be individually marked hidden to disappear from default view).

**I2. Hidden folders excluded by default**
As the user, I want hidden folders and the artworks inside them to be absent from the sidebar tree and the gallery grid by default, so my everyday view only shows what I actually browse.
- Acceptance: the sidebar folder tree omits hidden folders/subtrees; the home gallery grid (`folderId` omitted) does not include artworks whose folder, or any ancestor folder, is hidden — unless "show hidden folders" is on.

**I3. "Show hidden folders" switch**
As the user, I want a single switch to reveal everything when I need to, without permanently unhiding folders one by one.
- Acceptance: a "Show hidden folders" toggle lives in the folder sidebar/drawer; when on, hidden folders appear in the tree (visually marked — e.g. a muted label or eye-slash icon), their artworks appear in the grid/folder views again, and they become selectable again in the upload/move-artwork folder picker (F2, from v1.1) — the toggle is the single source of truth for hidden-folder visibility everywhere in the app, not just browsing; the switch is always off when the site is opened or reloaded; its state is held in memory only, so it lasts across in-app navigation but is never persisted.

**I4. Unhide a folder**
As the user, I want to unhide a folder I previously hid, so I can bring it back into normal view permanently.
- Acceptance: the same toggle used to hide a folder (I1) unhides it; unhiding takes effect immediately regardless of the current "show hidden folders" switch state.

### Epic J — Tag management

**J1. View all tags**
As the user, I want to see every tag I've created in one place, so I can review my tagging and spot ones worth cleaning up.
- Acceptance: a `/tags` page lists every tag alphabetically, each showing its name and how many artworks currently have it; tags with zero artworks still appear — nothing gets auto-deleted just for being unused.

**J2. Rename a tag**
As the user, I want to rename a tag, so I can fix a typo or reword it without removing and re-adding it on every artwork that has it.
- Acceptance: each tag row has a rename control; saving updates the `tags.name` column directly, so every artwork tagged with it shows the new name immediately, with no per-artwork changes needed; if the new name collides with an existing tag, the rename is blocked with a readable error rather than merging the two (see non-goals).

**J3. Delete a tag**
As the user, I want to delete a tag I no longer use, so my tag list stays relevant.
- Acceptance: each tag row has a delete control behind a confirmation prompt (irreversible, and removes it from every artwork that has it); deleting a tag removes its `tags` row, which cascades to remove the associated `artwork_tags` rows via the existing `ON DELETE CASCADE`; the artworks themselves and their other tags are untouched.

**J4. Browse artworks by tag**
As the user, I want to see which artworks have a given tag, so I can judge whether it's worth keeping, renaming, or deleting, and find related pieces along the way.
- Acceptance: each tag on the `/tags` page links to a filtered view showing only artworks that have it, using the same grid/cards as the home page; this is the only tag-based browsing entry point in this version (see non-goals) — there's no filter control on the main gallery grid itself.

## 5. Data model

Changes required (none of v1.0/v1.1 needed schema changes; this version does):

- `folders.hidden boolean not null default false` — new column. Generated via `drizzle-kit generate` into `drizzle/`, applied via `npm run db:migrate`, same flow as the rest of the schema (see `lib/schema.ts`).
- `tags(id, name, namespace)` and `artwork_tags(artwork_id, tag_id)` — already defined in `lib/schema.ts`, unused until now. `namespace` is `NOT NULL` with no default in the current schema; this version needs to either give it a default value (e.g. `'general'`) at the application layer when creating tags, or add a DB-level default — see open questions.
- No changes to `artworks` or `images` — metadata editing (Epic H) only updates existing columns (`title`, `description`, `source_url`, `source_type`).
- No schema changes for tag management (Epic J) either — it's read/write access to the same `tags`/`artwork_tags` tables Epic G already introduced, just at the tag level instead of the artwork level.

## 6. Technical notes

- **Tags:** new `lib/tags.ts` (already anticipated in `docs/File_Structure.md`) exposing something like `listTags(): Promise<Tag[]>` (for autocomplete), `setArtworkTags(artworkId, tagNames: string[]): Promise<void>` (replaces the artwork's full tag set in one call — upsert any new tag names, diff `artwork_tags` rows) rather than granular add/remove endpoints, to keep the editor's save action a single round trip.
- **Tag editor UI:** new `components/TagList.tsx` (also anticipated in `docs/File_Structure.md`) — chip input with autocomplete against `listTags()`, reused by both the upload form and the artwork edit form from Epic H.
- **Metadata editing:** likely reuses the existing upload form's field layout (title/description/source URL/source type) minus the file picker, either as a shared sub-component or a straightforward duplication given how small that field set is. New server action, e.g. `updateArtworkMetadataAction` in `actions/artwork.ts`, alongside the existing `moveArtworkAction`/`deleteArtworkAction`.
- **Hidden folders:** rather than a per-query `includeHidden` option, `lib/folders.ts` and `lib/artworks.ts` return the raw `hidden` flag on every folder (and `listFoldersWithPaths()` additionally resolves it through ancestors, so a folder under a hidden parent reports `hidden: true` even if its own flag is `false`). Filtering by the "show hidden folders" toggle happens client-side — in `AppShell`/`FolderTree` (sidebar), `FolderView` (subfolder chips), and `FolderCombobox` (upload/move picker) — since the toggle is client-only state the server can't see. The exception is `GalleryGrid` (home and tag grids): `listArtworks()` is limited, so filtering its result client-side could leave the grid empty when the most recent artworks are all hidden. Those pages instead query twice, with and without `excludeHidden`, and `GalleryGrid` picks a list based on the toggle. `FolderCombobox` still always keeps the *currently selected* folder visible even when hidden and the toggle is off, so an artwork's existing folder never disappears from its own picker.
- **"Show hidden folders" state:** a small client-side hook analogous to `lib/readingMode.ts`'s `useReadingMode()` (same `useSyncExternalStore` pattern, but backed by an in-memory variable instead of `localStorage`), e.g. `useShowHiddenFolders()`.
- **Tag management:** extends `lib/tags.ts` with `listTagsWithCounts(): Promise<(Tag & { artworkCount: number })[]>` (a single grouped-count query against `artwork_tags`, for J1), `renameTag(id, name): Promise<void>` (J2 — lets the `tags.name` unique constraint surface the collision case rather than checking for it separately beforehand), and `deleteTag(id): Promise<void>` (J3 — a plain delete; cascade handles `artwork_tags`). `lib/artworks.ts`'s `listArtworks()` gains a `tagId` filter option alongside its existing `folderId` one, reusing the same query shape for J4. New `actions/tags.ts` for `renameTagAction`/`deleteTagAction`, parallel to how folder mutations live in `actions/artwork.ts` rather than `lib/folders.ts`.
- **Tag management routes:** `app/tags/page.tsx` (J1–J3: the list, with inline rename/delete) and `app/tags/[id]/page.tsx` (J4: filtered artwork grid, reusing `ArtworkCard`/the same grid layout as `/`). Reachable via a "Tags" link in the folder sidebar/drawer, alongside the existing folder tree.

## 7. Success criteria

- Tags round-trip correctly: adding, removing, and re-opening the artwork all reflect the same tag set; retyping an existing tag name never creates a duplicate `tags` row.
- Renaming or deleting a tag from the management page is reflected everywhere that tag was shown — artwork detail pages, autocomplete suggestions, the tag list itself — with no stale references left behind.
- Editing metadata never touches images, folder assignment, or tags — only the edited fields change.
- With "show hidden folders" off, a hidden folder and everything in its subtree is completely absent from the sidebar and grid; turning the switch on reveals it instantly with no reload.
- No data is ever lost by hiding a folder — hiding/unhiding is fully reversible and never deletes or reassigns artworks.

## 8. Open questions

- Should tags support namespaces (e.g. `artist:`, `character:`) in this version's UI, or is a single flat namespace (with `namespace` defaulted internally, e.g. to `'general'`) enough for now?
- If a hidden folder is linked to directly (e.g. `/folders/[id]` from an old bookmark, or via the F1 ancestor popover from v1.1) while "show hidden folders" is off, should the page render normally, or should it respect the hidden state somehow (e.g. a banner noting it's hidden)?
- Does hiding a parent folder need to independently set `hidden = true` on every descendant, or is subtree-hiding purely a query-time behavior (ancestor lookup at read time, no cascading writes)? The latter is simpler and avoids write fan-out on hide/unhide, but means a subfolder's own `hidden` flag doesn't necessarily reflect whether it's currently visible.
